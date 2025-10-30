# OpenAI API Usage

## Configuration

The application uses OpenAI's Chat Completions API with the following configuration:

### Model
- **Model**: `gpt-3.5-turbo`
- **Reason**: Cost-effective, fast, and sufficient for generating polite clarifying questions

### System Prompt
```
You are a helpful assistant that creates polite, concise clarifying questions 
from lists of technical items.
```

The system prompt establishes the personality and output format for question generation.

### User Prompt Template
```
You are a polite assistant helping to clarify technical concepts. 
Given the following list of items: {items}, generate 2-4 concise, polite 
clarifying questions that help the listener better understand these topics. 
Format the response as a single natural sentence or short paragraph that 
incorporates the questions smoothly.
```

## API Parameters

```typescript
{
  model: 'gpt-3.5-turbo',
  messages: [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt }
  ],
  max_tokens: 150,
  temperature: 0.7
}
```

### Parameter Explanations

- **max_tokens**: 150 - Limits response length to ensure concise questions
- **temperature**: 0.7 - Balances creativity and consistency
- **model**: gpt-3.5-turbo - Optimized for chat completions

## Rate Limits & Costs

### Rate Limits
- Open AI rate limits apply based on your API tier
- The application implements client-side rate limiting (10 requests/min)
- No additional server-side rate limiting for OpenAI calls

### Estimated Costs
- Input: ~50-100 tokens per request
- Output: ~50-100 tokens per response
- Model: gpt-3.5-turbo ($0.0015/1K input, $0.002/1K output)
- Estimated cost: ~$0.0002 per request

### Token Usage
- Each request includes ~50 tokens for system + user prompts
- Response limited to 150 tokens maximum
- Typical response: 50-100 tokens

## Error Handling

### Fallback Behavior
If the OpenAI API call fails, the application uses a fallback template:

```
"Sorry to circle back — could you help me clarify {items}?"
```

This ensures the application continues to function even if:
- API key is invalid
- Rate limits are exceeded
- Network errors occur
- OpenAI service is unavailable

### Error Logging
All errors are logged on the server with details:
```typescript
fastify.log.error('OpenAI API error:', error);
```

## Best Practices

### Token Management
1. Keep prompts concise
2. Limit max_tokens to 150 for brevity
3. Use gpt-3.5-turbo for cost efficiency

### Prompts
1. Clear system prompt establishes role
2. User prompt includes specific instructions
3. Format requirements specified in prompt

### Error Recovery
1. Graceful fallback on API failure
2. Continue serving users without API dependency
3. Log all errors for monitoring

## Usage Examples

### Example Input
Items: `["latency", "retry logic", "error states"]`

### Example Output (GPT-3.5)
```
"Sorry to circle back — could you help me clarify how we should handle 
latency, what retry logic should look like, and how we manage error states?"
```

### Fallback Output
```
"Sorry to circle back — could you help me clarify latency, retry logic, error states?"
```

## Monitoring

To monitor OpenAI usage:
1. Check OpenAI dashboard for usage statistics
2. Review server logs for error patterns
3. Monitor response quality and adjust prompts if needed

## Optimization Tips

1. **Cache common requests**: Store frequently used question templates
2. **Adjust temperature**: Lower (0.3) for consistency, higher (0.9) for variety
3. **Tune max_tokens**: Adjust based on desired response length
4. **Use more specific prompts**: Include more context for better results

## Security

- API key stored in `.env` file (not committed to git)
- Server-side only API calls (never exposed to frontend)
- Input validation before API calls (prevent abuse)
- Rate limiting on client requests (10/min)
