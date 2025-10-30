import { useState, useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { ServerToClientEvents, AgentQuestions, ReconnectRequest } from '@min-project/shared';
import './App.css';

interface ClientToServerEvents {
  'reconnect:request': (data: ReconnectRequest) => void;
}

type SocketType = Socket<ServerToClientEvents, ClientToServerEvents>;

function App() {
  const [socket, setSocket] = useState<SocketType | null>(null);
  const [questions, setQuestions] = useState<AgentQuestions[]>([]);
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'disconnected'>('connecting');
  const lastStreamIdRef = useRef<string | null>(null);
  const isSpeakingRef = useRef(false);
  const speechQueueRef = useRef<AgentQuestions[]>([]);

  useEffect(() => {
    const newSocket: SocketType = io('http://localhost:3000', {
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
    });

    newSocket.on('connect', () => {
      setConnectionStatus('connected');
      // Request missed messages
      if (lastStreamIdRef.current) {
        newSocket.emit('reconnect:request', { lastStreamId: lastStreamIdRef.current });
      }
    });

    newSocket.on('reconnect', () => {
      setConnectionStatus('connected');
      // Request missed messages after reconnection
      if (lastStreamIdRef.current) {
        newSocket.emit('reconnect:request', { lastStreamId: lastStreamIdRef.current });
      }
    });

    newSocket.on('disconnect', () => {
      setConnectionStatus('disconnected');
    });

    newSocket.on('agent:questions', (data: AgentQuestions) => {
      setQuestions(prev => [...prev, data]);
      if (data.streamId) {
        lastStreamIdRef.current = data.streamId;
      }
      // Add to speech queue
      speechQueueRef.current.push(data);
      processSpeechQueue();
    });

    newSocket.on('replay:questions', (data: AgentQuestions[]) => {
      setQuestions(prev => [...data, ...prev]);
      speechQueueRef.current = [...data, ...speechQueueRef.current];
      processSpeechQueue();
    });

    setSocket(newSocket);

    return () => {
      newSocket.close();
    };
  }, []);

  const processSpeechQueue = () => {
    if (isSpeakingRef.current || speechQueueRef.current.length === 0) {
      return;
    }

    const nextQuestion = speechQueueRef.current.shift();
    if (!nextQuestion) return;

    isSpeakingRef.current = true;
    const utterance = new SpeechSynthesisUtterance(nextQuestion.text);
    
    utterance.onend = () => {
      isSpeakingRef.current = false;
      setTimeout(() => processSpeechQueue(), 100);
    };

    utterance.onerror = () => {
      isSpeakingRef.current = false;
      setTimeout(() => processSpeechQueue(), 100);
    };

    speechSynthesis.speak(utterance);
  };

  return (
    <div className="app">
      <div className="container">
        <h1>🎧 Participant</h1>
        
        <div className={`status-badge ${connectionStatus}`}>
          {connectionStatus === 'connecting' && '🔄 Connecting...'}
          {connectionStatus === 'connected' && '✓ Ready'}
          {connectionStatus === 'disconnected' && '⚠ Disconnected'}
        </div>

        <div className="questions-container">
          {questions.length === 0 ? (
            <div className="empty-state">
              <p>Waiting for clarifying questions...</p>
            </div>
          ) : (
            <div className="questions-list">
              {questions.map((q, idx) => (
                <div key={idx} className="question-card">
                  <p className="question-text">{q.text}</p>
                  <span className="question-time">
                    {new Date(q.createdAt).toLocaleTimeString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="info">
          <p>💡 Listening for follow-up questions</p>
          <p className="hint">Questions will be spoken automatically</p>
        </div>
      </div>
    </div>
  );
}

export default App;
