# Acceptance Test

This document describes the happy path acceptance test for the Follow-up Generator application.

## Prerequisites

Before running the test, ensure:
1. Redis is running on localhost:6379
2. All environment variables are set in `services/server/.env`
3. Node.js 18+ and pnpm are installed

## Test Steps

### 1. Start All Services

```bash
# Terminal 1: Start Redis (if not using Docker)
redis-server

# Or with Docker:
docker-compose up -d redis

# Terminal 2: Build shared package
pnpm --filter @min-project/shared build

# Terminal 3: Start all services
pnpm dev
```

Or start individually:
```bash
# Start backend
pnpm dev:server

# Start reviewer frontend
pnpm dev:reviewer

# Start participant frontend
pnpm dev:participant
```

### 2. Open Participant App

1. Navigate to http://localhost:5174
2. Wait for connection status to show "✓ Ready"
3. Participant should be in "waiting" state

**Expected Result**: Participant displays "Waiting for clarifying questions..."

### 3. Open Reviewer App

1. Navigate to http://localhost:5173
2. Reviewer should be ready to accept input

**Expected Result**: Reviewer shows mic button and text input

### 4. Send First Follow-up

**Option A: Using Voice Input**
1. Click the "🎤 Use Mic" button
2. Say: "latency, retry logic, error states"
3. Wait for speech recognition to complete
4. Click "Send"

**Option B: Using Text Input**
1. Type in the text area: "latency, retry logic, error states"
2. Click "Send"

**Expected Results**:
- Reviewer status shows "✓ Message sent successfully"
- Server logs show connection and processing
- Participant receives the generated question
- Participant displays the question in the feed
- Speech synthesis speaks the question aloud

The generated question should be polite and incorporate the items, for example:
> "Sorry to circle back — could you help me clarify latency, retry logic, and error states?"

### 5. Send Second Follow-up Quickly

1. In Reviewer, enter: "authentication, authorization, encryption"
2. Click "Send" quickly after the first message

**Expected Results**:
- Both messages are sent and processed
- Participant receives both questions in order
- Speech synthesis plays questions sequentially (no overlap)
- Questions appear in chronological order in the feed

### 6. Test Reconnection and Replay

1. Close the Participant browser tab/window
2. Send another follow-up from Reviewer (e.g., "testing, deployment, monitoring")
3. Wait a few seconds
4. Reopen the Participant app

**Expected Results**:
- Participant shows "🔄 Connecting..." then "✓ Ready"
- Participant automatically requests missed messages
- All missed questions appear in the feed (including the one sent while disconnected)
- Missed questions are spoken in order
- Questions are in correct chronological order

## Validation Checklist

- [ ] Participant connects automatically
- [ ] Reviewer can send items via voice or text
- [ ] Items are normalized (comma-separated)
- [ ] Server validates input (max 8 items, 300 chars)
- [ ] Rate limiting works (try sending 11+ requests quickly)
- [ ] Deduplication works (try sending the same list twice)
- [ ] OpenAI generates polite questions
- [ ] Questions are broadcast to all connected participants
- [ ] Questions are stored in Redis Streams
- [ ] Speech synthesis plays questions sequentially
- [ ] Reconnection fetches missed messages
- [ ] Message order is preserved on replay
- [ ] No duplicate questions displayed

## Error Scenarios to Test

### Empty List
- Send an empty message
- **Expected**: Alert shows "Please provide at least one item"

### Too Many Items
- Send 9 or more items
- **Expected**: Alert shows "Maximum 8 items allowed"

### Character Limit
- Send items totaling over 300 characters
- **Expected**: Alert shows "Total character length exceeds 300"

### Rate Limiting
- Send 10+ messages quickly within 1 minute
- **Expected**: 11th message is rejected (no alert, silently ignored)

### Duplicate Prevention
- Send the same list twice within 5 minutes
- **Expected**: Second message is ignored (duplicate deduped)

### OpenAI Failure (Optional)
- Disconnect internet or use invalid API key
- **Expected**: Fallback message format is used

## Performance Expectations

- Voice recognition: < 2 seconds
- Question generation: 2-5 seconds (OpenAI API)
- WebSocket delivery: < 100ms
- Reconnection: < 1 second
- Replay fetch: < 500ms

## Recording the Demo

1. Use screen recording software (e.g., QuickTime, OBS, or similar)
2. Record at least 60-90 seconds showing:
   - Participant connecting
   - Reviewer sending items
   - Participant receiving and speaking questions
   - Reconnection and message replay
3. Ensure all steps from the happy path are visible
4. Save the recording as a video file for submission

## Notes

- The application is local-only (no external hosting required)
- Redis persistence is recommended for reconnection testing
- OpenAI API key is required for question generation
- Browser must support Web Speech API for voice input
- Browser must support WebSocket for real-time communication
