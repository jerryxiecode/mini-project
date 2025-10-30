# Quick Start Guide

Get the Follow-up Generator running in under 5 minutes!

## Step 1: Prerequisites

- Node.js 18+
- pnpm (install with `npm install -g pnpm`)
- Redis (Docker recommended) or local Redis installation
- OpenAI API key

## Step 2: Clone and Install

```bash
cd min-project
pnpm install
```

## Step 3: Configure Environment

Create `services/server/.env`:

```bash
cp services/server/env.example services/server/.env
```

Edit `services/server/.env` and add your OpenAI API key.

## Step 4: Start Redis

**With Docker (recommended):**
```bash
docker-compose up -d redis
```

**Without Docker:**
```bash
redis-server
```

## Step 5: Build and Run

```bash
# Build shared package
pnpm --filter @min-project/shared build

# Start everything
pnpm dev
```

This starts:
- Backend server at http://localhost:3000
- Reviewer app at http://localhost:5173
- Participant app at http://localhost:5174

## Step 6: Test It Out

1. Open http://localhost:5174 in a browser
2. Open http://localhost:5173 in another browser window
3. Type in the Reviewer: "latency, retry logic, error states"
4. Click Send
5. Watch the Participant receive and speak the generated questions!

## Need Help?

- See [README.md](./README.md) for full documentation
- See [ACCEPTANCE_TEST.md](./ACCEPTANCE_TEST.md) for detailed testing
- Check [docs/architecture.puml](./docs/architecture.puml) for system design

## Troubleshooting

**"Cannot find module" errors:**
```bash
pnpm install
pnpm --filter @min-project/shared build
```

**Redis connection errors:**
- Make sure Redis is running: `redis-cli ping` should return `PONG`
- Check Redis URL in `.env` file

**OpenAI API errors:**
- Verify your API key in `services/server/.env`
- Check your OpenAI account has credits

**Port already in use:**
- Kill processes on ports 3000, 5173, or 5174
- Or modify ports in `vite.config.ts` and `services/server/src/index.ts`
