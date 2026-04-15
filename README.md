# AI Chat Backend

A Node.js/TypeScript backend for an AI-powered chat platform with runtime-configurable feature flags, clean architecture, and SSE streaming support.

## Architecture

```
Request → Middleware Chain → Controller → Service → Strategy → Repository → DB/AI → Response
```

### Design Patterns

| Pattern                  | Usage                                                                               |
| ------------------------ | ----------------------------------------------------------------------------------- |
| **Dependency Injection** | Manual constructor injection via `container.ts` composition root                    |
| **Service**              | Business logic orchestration in `ChatService`                                       |
| **Repository**           | Database access abstraction via `ChatRepository`                                    |
| **Singleton**            | PrismaClient, Logger, FeatureFlagService                                            |
| **Strategy**             | Feature-flag-driven behavior: completion (streaming/JSON), history (full/truncated) |

### Middleware Chain (strict order)

```
1. requestId → 2. logging → 3. express.json()
   ↓ (protected /api routes)
4. appCheck → 5. auth → 6. featureFlagSnapshot → 7. clientType
   ↓ (route-specific)
8. validation → 9. rateLimit → 10. controller
   ↓
11. errorMiddleware (last)
```

## Quick Start

```bash
# 1. Start PostgreSQL
docker compose up -d postgres

# 2. Install dependencies
npm install

# 3. Configure environment
cp .env.example .env
cp feature-flags.example.json feature-flags.json
# Edit .env: set LLM_PROVIDER=mock (no API key needed)
#        or: set LLM_PROVIDER=openai and add your OPENAI_API_KEY

# 4. Setup database
npx prisma generate
npx prisma migrate dev --name init
npx prisma db seed

# 5. Start development server
npm run dev
```

## Pre-generated Test Tokens

These tokens work with the default `JWT_SECRET=dev-secret-do-not-use-in-production`:

**User Token** (user@appnation.com, expires 2027):

```
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJmNmU1ZDRjMy1iMmExLTRmMGUtOWQ4Yy03YjZhNWY0ZTNkMmMiLCJlbWFpbCI6InVzZXJAYXBwbmF0aW9uLmNvbSIsInJvbGUiOiJ1c2VyIiwiaWF0IjoxNzc2Mjc2NDc0LCJleHAiOjE4MDc4MTI0NzR9.31Dqxl3TAoiuIN3qjkbJZttKpFuhE5qU2BqyfYCEoPw
```

**Admin Token** (admin@appnation.com, expires 2027):

```
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJhMWIyYzNkNC1lNWY2LTRhN2ItOGM5ZC0wZTFmMmEzYjRjNWQiLCJlbWFpbCI6ImFkbWluQGFwcG5hdGlvbi5jb20iLCJyb2xlIjoiYWRtaW4iLCJpYXQiOjE3NzYyNzY0ODAsImV4cCI6MTgwNzgxMjQ4MH0.laEfhGwHUKF-qUODWlHvOlpZzy9JFMkTHFPw4mJwuVk
```

> **Note:** Generate fresh tokens with `npm run jwt:generate -- --user` or `npm run jwt:generate -- --admin`

## API Reference

A Postman collection is included at [`appnation-case-api-collection.json`](./appnation-case-api-collection.json) with all endpoints pre-configured (tokens, headers, sample body). Import it into Postman to get started quickly.

Set these headers for all protected endpoints:

```bash
APP_CHECK="x-firebase-app-check: mock-app-check-token-for-dev"
AUTH="Authorization: Bearer <TOKEN>"
CLIENT="x-client-type: web"
```

### Health Check

```bash
curl http://localhost:3000/health
```

### GET /api/chats — List user's chats

```bash
curl -H "$AUTH" -H "$APP_CHECK" -H "$CLIENT" \
  http://localhost:3000/api/chats

# With pagination
curl -H "$AUTH" -H "$APP_CHECK" -H "$CLIENT" \
  "http://localhost:3000/api/chats?limit=10&cursor=<nextCursor>"
```

Response:

```json
{
  "data": [
    {
      "id": "uuid",
      "title": "Weather Discussion",
      "createdAt": "ISO",
      "updatedAt": "ISO",
      "lastMessageAt": "ISO",
      "lastMessagePreview": {
        "role": "assistant",
        "content": "London is currently 15°C...",
        "createdAt": "ISO"
      }
    }
  ],
  "pagination": { "limit": 20, "hasMore": false, "nextCursor": null }
}
```

### GET /api/chats/:chatId/history — Message history

```bash
curl -H "$AUTH" -H "$APP_CHECK" -H "$CLIENT" \
  http://localhost:3000/api/chats/11111111-1111-4111-8111-111111111111/history
```

Response includes `meta.historyMode: "full" | "truncated"` based on `CHAT_HISTORY_ENABLED` flag.

### POST /api/chats/:chatId/completion — AI completion

**JSON mode** (when `STREAMING_ENABLED=false`):

```bash
curl -X POST -H "$AUTH" -H "$APP_CHECK" -H "$CLIENT" \
  -H "Content-Type: application/json" \
  -d '{"message":"What is the weather in Istanbul?"}' \
  http://localhost:3000/api/chats/11111111-1111-4111-8111-111111111111/completion
```

**SSE streaming mode** (when `STREAMING_ENABLED=true`, default):

```bash
curl -N -X POST -H "$AUTH" -H "$APP_CHECK" -H "$CLIENT" \
  -H "Content-Type: application/json" \
  -d '{"message":"What is the weather in Istanbul?"}' \
  http://localhost:3000/api/chats/11111111-1111-4111-8111-111111111111/completion
```

SSE events: `start`, `thinking`, `chunk`, `tool_execution`, `done`, `error`

### POST /api/internal/feature-flags/reload — Reload flags (admin only)

```bash
curl -X POST -H "$ADMIN_AUTH" -H "$APP_CHECK" \
  http://localhost:3000/api/internal/feature-flags/reload
```

## Feature Flags

Runtime-configurable flags with priority: **defaults < env vars < feature-flags.json**

| Flag                     | Type    | Default | Description                         |
| ------------------------ | ------- | ------- | ----------------------------------- |
| `STREAMING_ENABLED`      | boolean | `true`  | SSE streaming vs JSON response      |
| `PAGINATION_LIMIT`       | number  | `20`    | Max items per page (10-100)         |
| `AI_TOOLS_ENABLED`       | boolean | `false` | Enable mock tool calling (weather)  |
| `CHAT_HISTORY_ENABLED`   | boolean | `true`  | Full history vs truncated (last N)  |
| `RATE_LIMIT_PER_MINUTE`  | number  | `60`    | Per-user, per-route rate limit      |
| `HISTORY_FALLBACK_LIMIT` | number  | `10`    | Messages returned in truncated mode |

### Try it: Runtime flag switching

```bash
# 1. Edit feature-flags.json
echo '{"STREAMING_ENABLED": false, "AI_TOOLS_ENABLED": true}' > feature-flags.json

# 2. Reload (admin only)
curl -X POST -H "$ADMIN_AUTH" -H "$APP_CHECK" \
  http://localhost:3000/api/internal/feature-flags/reload

# 3. Now completion returns JSON with tool results instead of SSE
curl -X POST -H "$AUTH" -H "$APP_CHECK" -H "$CLIENT" \
  -H "Content-Type: application/json" \
  -d '{"message":"What is the weather in Istanbul?"}' \
  http://localhost:3000/api/chats/11111111-1111-4111-8111-111111111111/completion
```

## LLM Provider Configuration

The backend supports real LLM integration via [Vercel AI SDK](https://sdk.vercel.ai/) with three provider modes:

### OpenAI (Cloud)

```bash
# .env
LLM_PROVIDER=openai
OPENAI_API_KEY=sk-your-key-here
LLM_MODEL=gpt-5.4-nano          # optional, defaults to gpt-5.4-nano
LLM_TEMPERATURE=0.2
LLM_MAX_TOKENS=1000
```

### Ollama (Local)

```bash
# 1. Start Ollama via Docker
docker compose up ollama -d

# 2. Pull a model
docker exec -it appnation-case-ollama-1 ollama pull qwen3.5:4b

# 3. Configure .env
LLM_PROVIDER=ollama
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=qwen3.5:4b
LLM_TEMPERATURE=0.2
LLM_MAX_TOKENS=1000
```

### Mock (Offline/Testing)

```bash
# .env
LLM_PROVIDER=mock
```

No API keys or external services needed. Returns deterministic responses with simulated streaming delays. Useful for development, testing, and CI.

### Environment Variables

| Variable          | Required    | Default                  | Description                           |
| ----------------- | ----------- | ------------------------ | ------------------------------------- |
| `LLM_PROVIDER`    | No          | `openai`                 | `openai`, `ollama`, or `mock`         |
| `LLM_MODEL`       | No          | per-provider             | Override model name                   |
| `OPENAI_API_KEY`  | When openai | —                        | OpenAI API key                        |
| `OLLAMA_BASE_URL` | No          | `http://localhost:11434` | Ollama server URL                     |
| `OLLAMA_MODEL`    | No          | `qwen3.5:4b`             | Default Ollama model                  |
| `LLM_TEMPERATURE` | No          | `0.2`                    | Generation temperature (0-2)          |
| `LLM_MAX_TOKENS`  | No          | `1000`                   | Max tokens per response               |

### AI Tools

Enable tool calling (e.g., weather lookup) via the `AI_TOOLS_ENABLED` feature flag. The `getCurrentWeather` tool returns mock weather data for supported cities.

## Testing

```bash
npm test              # Run all tests
npm run test:watch    # Watch mode
```

Test coverage includes:

- **FeatureFlagService** — defaults, env/JSON overrides, priority, validation, reload, malformed JSON handling
- **Auth middleware** — valid/expired/missing/malformed tokens
- **Rate limiter** — under/over limit, headers, 429 responses
- **Strategy factories** — correct strategy selection per flag
- **MockAiProvider** — completion, tool execution, streaming events

## Project Structure

```
src/
  app/
    app.ts              # Express setup, middleware wiring
    server.ts           # Entry point, graceful shutdown
    routes.ts           # Health check
    container.ts        # DI composition root
  config/
    env.ts              # Zod-validated env vars
    featureFlags.ts     # FeatureFlagService singleton
    featureFlag.*.ts    # Types, defaults
  core/
    errors.ts           # AppError hierarchy
    logger.ts           # Pino singleton
    types.ts            # Shared types
    utils.ts            # Utilities
  infrastructure/
    db/prismaClient.ts  # Prisma singleton
    ai/
      aiProvider.ts        # AiProvider interface
      vercelAiProvider.ts  # Vercel AI SDK implementation (OpenAI/Ollama)
      mockAiProvider.ts    # Mock implementation (testing/offline)
      tools/               # Weather tool
  middlewares/          # All middleware (11 files)
  modules/
    chat/
      chat.controller.ts
      chat.service.ts
      chat.repository.ts
      chat.validators.ts
      chat.types.ts
      chat.routes.ts
      strategies/       # Completion + History strategies & factories
    internal/
      internal.controller.ts
      internal.routes.ts
  types/
    express.d.ts        # Express augmentation
prisma/
  schema.prisma
  seed.ts
scripts/
  generate-jwt.ts       # JWT token generator
```

## Design Decisions & Tradeoffs

| Decision                          | Tradeoff                                                                                             | Production Alternative                                               |
| --------------------------------- | ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| **Cursor pagination by `id`**     | Ordering by `lastMessageAt` but cursoring by `id` can produce inconsistent pages if chats interleave | Opaque composite cursor (`lastMessageAt` + `id`) for stable ordering |
| **In-memory rate limiter**        | State lost on restart, single-process only                                                           | Redis-based distributed rate limiter                                 |
| **`req`/`res` passed to service** | Breaks pure service abstraction                                                                      | Acceptable pragmatic tradeoff for SSE streaming                      |
| **Vercel AI SDK provider**        | Requires API key or local Ollama                                                                     | MockAiProvider still available for testing                           |
| **Mock Firebase App Check**       | Simple token comparison                                                                              | Firebase Admin SDK verification                                      |
| **Manual DI**                     | More boilerplate than a framework                                                                    | Acceptable for this scale; `container.ts` keeps it clean             |

## Available Scripts

| Script                                    | Description                      |
| ----------------------------------------- | -------------------------------- |
| `npm run dev`                             | Start dev server with hot reload |
| `npm run build`                           | Compile TypeScript               |
| `npm start`                               | Run compiled output              |
| `npm test`                                | Run tests                        |
| `npm run test:watch`                      | Run tests in watch mode          |
| `npm run db:migrate`                      | Run Prisma migrations            |
| `npm run db:seed`                         | Seed database                    |
| `npm run db:reset`                        | Reset database                   |
| `npm run jwt:generate -- --user\|--admin` | Generate JWT tokens              |
