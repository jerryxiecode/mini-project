# 🧩 Mini-Project: Follow-up Generator

A real-time web application demonstrating modern architecture patterns with React, Node.js, Redis, WebSockets, and OpenAI.

## 🏗️ Architecture

This application consists of:

- **Frontend A (Reviewer)**: React + TypeScript app for speaking/typing items
- **Frontend B (Participant)**: React + TypeScript app that receives and speaks generated questions
- **Backend**: Node.js (Fastify) server with WebSocket support, Redis integration, and OpenAI API
- **Shared Types**: TypeScript package shared between frontend and backend
- **Redis**: Used for Streams, Pub/Sub, rate limiting, and deduplication

See [docs/architecture.puml](./docs/architecture.puml) for a detailed architecture diagram.

## 📋 Prerequisites

- Node.js 18+ (or use a node version manager)
- pnpm (recommended) or yarn/npm
- Redis (local or via Docker)
- OpenAI API key

## 🚀 Quick Start

### 1. Clone and Install

```bash
git clone <repository-url>
cd min-project
pnpm install
```

### 2. Set Up Environment

Create a `.env` file in `services/server/`:

```bash
cp services/server/env.example services/server/.env
```

Edit `services/server/.env` and add your OpenAI API key:

```
OPENAI_API_KEY=your_openai_api_key_here
REDIS_URL=redis://localhost:6379
```

### 3. Start Redis

**Option A: Using Docker (Recommended)**

```bash
docker-compose up -d redis
```

**Option B: Using Local Redis**

```bash
redis-server
```

### 4. Build Shared Package

```bash
pnpm --filter @min-project/shared build
```

### 5. Start All Services

**Option A: Start Everything Together**

```bash
pnpm dev
```

**Option B: Start Individually**

In separate terminals:

```bash
# Terminal 1: Backend Server
pnpm dev:server

# Terminal 2: Reviewer Frontend
pnpm dev:reviewer

# Terminal 3: Participant Frontend
pnpm dev:participant
```

### 6. Open Applications

- **Reviewer**: http://localhost:5173
- **Participant**: http://localhost:5174
- **API Health Check**: http://localhost:3000/health

## 🧪 Acceptance Test

1. **Start all services** (Redis, server, and both frontends)
2. **Open Participant** → Should auto-connect and show "✓ Ready"
3. **Open Reviewer** → Press Mic button and say: "latency, retry logic, error states"
4. **Server processes** → Calls OpenAI API and generates questions
5. **Participant displays** → Shows and speaks the generated clarifying questions
6. **Send a second list quickly** → Messages play in order, no overlap
7. **Close and reopen Participant** → Missed messages replay in correct order from Redis Stream

## 🎯 Features

### Frontend (Reviewer)

- 🎤 **Voice Input**: Browser Speech Recognition API
- ⌨️ **Text Input**: Fallback text input for items
- ✅ **Validation**: Client-side validation (max 8 items, 300 characters)
- 🚀 **Status**: Real-time sending/acknowledged states
- 🔄 **Normalization**: Automatic comma-separated item parsing

### Frontend (Participant)

- 🔴 **Realtime Updates**: WebSocket subscription for live questions
- 📱 **Question Feed**: Display all received questions
- 🔊 **Speech Synthesis**: Automatically speak questions without overlap
- 🔄 **Reconnection**: Request missed messages on reconnect
- 💾 **Stream Replay**: Fetch historical questions from Redis Streams

### Backend (Server)

- ⚡ **Fastify**: High-performance web framework
- 🔌 **WebSockets**: Real-time bidirectional communication
- 🗄️ **Redis Streams**: Ordered message storage and replay
- 📢 **Redis Pub/Sub**: Real-time message broadcasting
- 🛡️ **Rate Limiting**: 10 requests per minute per client
- 🔒 **Deduplication**: Prevent duplicate requests (5-minute window)
- 🤖 **OpenAI Integration**: Generate polite clarifying questions
- ✅ **Validation**: Reject empty lists, enforce limits

### OpenAI Usage

- **Model**: `gpt-3.5-turbo`
- **System Prompt**: Politeness-focused question generation
- **Max Tokens**: 150
- **Temperature**: 0.7
- **Fallback**: Graceful degradation if API fails

## 📦 Project Structure

```
min-project/
├── apps/
│   ├── reviewer/          # Reviewer frontend
│   └── participant/       # Participant frontend
├── services/
│   └── server/            # Backend API server
├── packages/
│   └── shared/            # Shared TypeScript types
├── docs/
│   └── architecture.puml  # System architecture diagram
├── docker-compose.yml     # Redis container setup
└── README.md             # This file
```

## 🔧 Development

### Build

```bash
pnpm build
```

### Clean

```bash
pnpm clean
```

### Type Checking

```bash
pnpm -r typecheck
```

## 📝 Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `OPENAI_API_KEY` | OpenAI API key (required) | - |
| `REDIS_URL` | Redis connection URL | `redis://localhost:6379` |

## 🎨 Tech Stack

- **Frontend**: React, TypeScript, Vite
- **Backend**: Node.js, Fastify, Socket.IO
- **Database**: Redis (Streams, Pub/Sub)
- **AI**: OpenAI GPT-3.5-turbo
- **Type Safety**: Shared TypeScript types
- **Build**: pnpm workspaces

## 📊 Architecture Diagram

The system architecture is documented in PlantUML format at `docs/architecture.puml`. The diagram illustrates:

- Frontend-Backend-Redis interactions
- Pub/Sub and Stream data flows
- WebSocket event flow between clients and server
- OpenAI API integration point

## 📚 Additional Documentation

- **[QUICK_START.md](./QUICK_START.md)** - Get up and running in 5 minutes
- **[ACCEPTANCE_TEST.md](./ACCEPTANCE_TEST.md)** - Detailed testing procedures
- **[OPENAI_USAGE.md](./OPENAI_USAGE.md)** - OpenAI API configuration and usage
- **[PROJECT_SUMMARY.md](./PROJECT_SUMMARY.md)** - High-level project overview

## 🤝 Contributing

This is a mini-project challenge submission. For questions or issues, please contact the project maintainers.

## 📄 License

This project is a coding challenge submission.

## 🙏 Acknowledgments

Built with modern web technologies and best practices for real-time applications.
