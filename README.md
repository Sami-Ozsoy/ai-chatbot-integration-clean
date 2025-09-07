<img alt="AI Chatbot with Report Generation" src="app/(chat)/opengraph-image.png" />

## Overview

This project is a Next.js AI chatbot with integrated long-running report generation. It uses the Vercel AI SDK for chat and tool calls, Google Gemini 2.5 for language models, Trigger.dev v4 for background workflows, and Server‑Sent Events (SSE) for live progress updates.

### Key capabilities

- Conversational chat with streaming and tool calling
- Generate structured artifacts (text, code, images, sheets)
- Background healthcare research report generation with live progress (SSE)
- Authentication with email/password and guest mode
- File uploads, document editing, and suggestions

## Tech stack

- **Framework**: Next.js App Router, React Server Components
- **AI**: Vercel AI SDK (`ai`), Google Gemini 2.5
- **Workflows**: Trigger.dev v4
- **Auth**: NextAuth (Credentials + Guest)
- **UI**: Tailwind CSS, shadcn/ui, Radix UI
- **Storage/Infra (optional)**: Supabase, R2-compatible object storage

## Getting started

### Prerequisites

- Node 18+ and pnpm
- API keys for Google Generative AI (and optionally Helicone for logging)

### Setup

1. Create a `.env` file with the variables below.
2. Install dependencies and start dev server:

```bash
pnpm install
pnpm dev
```

App runs on `http://localhost:3000`.

## Environment variables

Minimal required:

- `AUTH_SECRET`: NextAuth secret
- `GOOGLE_API_KEY`: Google Generative AI API key (AI SDK)

Common/optional:

- `GOOGLE_GENERATIVE_AI_API_KEY`: Google key used by some Trigger.dev tasks
- `HELICONE_API_KEY`: Enable Helicone proxy/logging for Google models
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Supabase (client features)
- `URL` or `NEXT_PUBLIC_BASE_URL`: Base URL for links in tasks
- `R2_ENDPOINT`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`: Object storage for HTML/PDF outputs
- `EXASEARCH_API_KEY`: Web research (exa)
- `SSE_POLL_INTERVAL_MS`: Report SSE poll interval (default 5000)
- `LOG_LEVEL`: `DEBUG`/`INFO`/`WARN`/`ERROR` (defaults to env-aware)
- `VERBOSE_DEBUG`: `true` to log summarized message details in chat API

Keep secrets out of version control.

## Scripts

- `pnpm dev`: Start Next.js in dev mode
- `pnpm build`: Build
- `pnpm start`: Start production server
- `pnpm lint`: ESLint + Biome lint (write)
- `pnpm format`: Biome format
- `pnpm test`: Run Playwright tests
- `pnpm trigger:dev`: Run Trigger.dev locally
- `pnpm trigger:deploy`: Deploy Trigger.dev tasks

## Core flows

### Chat

The chat endpoint streams assistant responses and can invoke tools like `createDocument`, `updateDocument`, `requestSuggestions`, `getWeather`, and `triggerReportGeneration`.

- Model provider is configured in `lib/ai/providers.ts` (Google Gemini 2.5 by default)
- Models are selected via `lib/ai/models.ts`

### Report generation

Long-running healthcare research reports are orchestrated with Trigger.dev tasks in `lib/trigger/*` and streamed to the UI via SSE.

- Orchestration and progress metadata in tasks such as `generateReport` and `generateReportTitle`
- SSE endpoint deduplicates updates and sends heartbeats to keep the connection alive

## API routes (selected)

- `POST /app/(chat)/api/chat/route.ts`: Chat streaming with tools
- `GET  /app/(chat)/api/chat/[id]/stream/route.ts`: Resume recent assistant message stream
- `GET  /app/api/reports/[reportId]/stream/route.ts`: SSE progress for reports
- `GET  /app/api/html/[filename]/route.ts`: Serve generated HTML report
- `POST /app/(chat)/api/files/upload/route.ts`: File upload
- `POST /app/(chat)/api/document/route.ts`: Document operations
- `GET  /app/(auth)/api/auth/[...nextauth]/route.ts`: NextAuth
- `POST /app/(auth)/api/auth/guest/route.ts`: Guest sign-in

Browse `app/(chat)/api/*` and `app/api/*` for the full set.

## Trigger.dev

- Config: `trigger.config.ts` — update `project` with your Trigger.dev project ID
- Tasks live under `lib/trigger/*` (e.g., `generateReport.ts`, `aiModel.ts`)
- Start the local worker:

```bash
pnpm trigger:dev
```

Deploy tasks when ready:

```bash
pnpm trigger:deploy
```

## Development notes

- Authentication: Credentials (email/password) and `guest` provider; see `app/(auth)/auth.ts`
- Supabase: Client is initialized in `lib/ai/supabase/client.ts` using public URL/anon key
- Logging: Controlled via `LOG_LEVEL` and `VERBOSE_DEBUG`

## License

MIT
