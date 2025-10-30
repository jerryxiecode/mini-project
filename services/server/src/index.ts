import Fastify from 'fastify';
import cors from '@fastify/cors';
import { Server as SocketIOServer } from 'socket.io';
import Redis from 'ioredis';
import OpenAI from 'openai';
import { config } from 'dotenv';
import {
  ClientToServerEvents,
  ServerToClientEvents,
  FollowUpPayload,
  AgentQuestions,
  ReconnectRequest,
} from '@min-project/shared';

// Extended socket types for reconnect handler
interface ExtendedClientToServerEvents extends ClientToServerEvents {
  'reconnect:request': (data: ReconnectRequest) => void;
}

// Load .env file
config();

// Start server
async function start() {
  const fastify = Fastify({ logger: true });
  const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');
  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  // Rate limiting and deduplication
  const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
  const RATE_LIMIT_WINDOW = 60000; // 1 minute
  const RATE_LIMIT_MAX = 10;

  // CORS configuration
  await fastify.register(cors, {
    origin: ['http://localhost:5173', 'http://localhost:5174'],
    credentials: true,
  });

  // Health endpoint
  fastify.get('/health', async () => {
    return { ok: true };
  });

  function checkRateLimit(clientId: string): boolean {
    const now = Date.now();
    const record = rateLimitMap.get(clientId);

    if (!record || now > record.resetAt) {
      rateLimitMap.set(clientId, { count: 1, resetAt: now + RATE_LIMIT_WINDOW });
      return true;
    }

    if (record.count >= RATE_LIMIT_MAX) {
      return false;
    }

    record.count++;
    return true;
  }

  async function generateQuestions(items: string[]): Promise<string> {
    const prompt = `You are a polite assistant helping to clarify technical concepts. Given the following list of items: ${items.join(', ')}, generate 2-4 concise, polite clarifying questions that help the listener better understand these topics. Format the response as a single natural sentence or short paragraph that incorporates the questions smoothly.`;

    try {
      const response = await openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content:
              'You are a helpful assistant that creates polite, concise clarifying questions from lists of technical items.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        max_tokens: 150,
        temperature: 0.7,
      });

      return response.choices[0]?.message?.content || 'Could you help me clarify these items?';
    } catch (error) {
      fastify.log.error('OpenAI API error:', error);
      return `Sorry to circle back — could you help me clarify ${items.join(', ')}?`;
    }
  }

  // Socket.IO server
  const io = new SocketIOServer<ExtendedClientToServerEvents, ServerToClientEvents>(fastify.server, {
    cors: {
      origin: ['http://localhost:5173', 'http://localhost:5174'],
      credentials: true,
    },
  });

  io.on('connection', (socket) => {
    fastify.log.info(`Client connected: ${socket.id}`);

    // Store the last stream ID for this client
    const clientId = socket.id;

    socket.on('followup:create', async (payload: FollowUpPayload) => {
      // Validation
      if (!payload.items || payload.items.length === 0) {
        fastify.log.warn('Empty items list rejected');
        return;
      }

      if (payload.items.length > 8) {
        fastify.log.warn('Too many items rejected');
        return;
      }

      const totalChars = payload.items.join('').length;
      if (totalChars > 300) {
        fastify.log.warn('Character limit exceeded');
        return;
      }

      // Rate limiting
      if (!checkRateLimit(clientId)) {
        fastify.log.warn(`Rate limit exceeded for ${clientId}`);
        return;
      }

      // Deduplication check
      const itemsKey = `dedup:${payload.items.sort().join(',')}`;
      const recent = await redis.get(itemsKey);
      if (recent) {
        fastify.log.info('Duplicate request ignored');
        return;
      }

      // Set deduplication key (expire in 5 minutes)
      await redis.setex(itemsKey, 300, '1');

      try {
        // Store in followups stream
        const followupStreamId = await redis.xadd('followups:stream', '*', 'items', JSON.stringify(payload.items), 'createdAt', payload.createdAt.toString());

        // Generate questions using OpenAI
        const questionText = await generateQuestions(payload.items);

        const questionsPayload: AgentQuestions = {
          text: questionText,
          createdAt: Date.now(),
        };

        // Store in questions stream
        const questionStreamId = await redis.xadd('questions:stream', '*', 'text', questionsPayload.text, 'createdAt', questionsPayload.createdAt.toString());
        questionsPayload.streamId = questionStreamId;

        // Publish via Pub/Sub
        await redis.publish('questions:live', JSON.stringify(questionsPayload));

        // Emit to all connected clients
        io.emit('agent:questions', questionsPayload);

        fastify.log.info(`Generated and broadcast question: ${questionText}`);
      } catch (error) {
        fastify.log.error('Error processing followup:', error);
      }
    });

    socket.on('reconnect:request', async (data: { lastStreamId: string }) => {
      try {
        const { lastStreamId } = data;
        if (!lastStreamId) return;

        // Read missed messages from Redis Stream
        const result = await redis.xread('STREAMS', 'questions:stream', lastStreamId);
        
        if (result && Array.isArray(result) && result.length > 0) {
          // Parse Redis Stream result structure
          const [, streamMessages] = result[0] as [string, any[]];
          const replayQuestions: AgentQuestions[] = [];

          if (streamMessages && Array.isArray(streamMessages)) {
            for (const message of streamMessages) {
              if (Array.isArray(message) && message.length >= 2) {
                const [streamId, fields] = message;
                // Parse fields array [key1, value1, key2, value2, ...]
                const fieldMap: Record<string, string> = {};
                for (let i = 0; i < fields.length; i += 2) {
                  fieldMap[fields[i]] = fields[i + 1];
                }
                
                const questionData: AgentQuestions = {
                  text: fieldMap['text'] || '',
                  createdAt: parseInt(fieldMap['createdAt'] || '0'),
                  streamId: streamId as string,
                };
                replayQuestions.push(questionData);
              }
            }
          }

          // Emit replayed messages to this client
          if (replayQuestions.length > 0) {
            socket.emit('replay:questions', replayQuestions);
            fastify.log.info(`Replayed ${replayQuestions.length} messages to ${clientId}`);
          }
        }
      } catch (error) {
        fastify.log.error('Error replaying messages:', error);
      }
    });

    socket.on('disconnect', () => {
      fastify.log.info(`Client disconnected: ${socket.id}`);
    });
  });

  // Subscribe to Redis Pub/Sub
  redis.on('message', (channel, message) => {
    if (channel === 'questions:live') {
      // Already handled by direct emit above
    }
  });

  const PORT = 3000;
  const HOST = '0.0.0.0';

  fastify.listen({ port: PORT, host: HOST }, (err, address) => {
    if (err) {
      fastify.log.error(err);
      process.exit(1);
    }
    fastify.log.info(`Server listening on ${address}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
