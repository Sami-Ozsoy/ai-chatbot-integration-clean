# Migration from XAI to Google Generative AI & Local Storage

## Overview

This document details the comprehensive migration performed on the AI Chatbot application, transitioning from XAI's language models to Google Generative AI (Gemini) and replacing all cloud storage dependencies with local/ephemeral storage solutions.

## Motivation

The migration was driven by two primary objectives:
1. **Switch LLM Provider**: Move from XAI (Grok models) to Google Generative AI (Gemini models)
2. **Remove Cloud Dependencies**: Eliminate all cloud storage requirements (PostgreSQL, Vercel Blob, Redis) to create a fully ephemeral, locally-running application

## What Changed

### 1. Language Model Provider (XAI → Google AI)

**Before**: Used XAI's Grok models
- `grok-2-vision-1212` for chat
- `grok-3-mini-beta` for reasoning
- `grok-2-1212` for titles and artifacts

**After**: Using Google's Gemini models
- `gemini-2.5-flash` for chat, titles, and artifacts
- `gemini-2.5-pro` for reasoning

**File Modified**: `/lib/ai/providers.ts`

### 2. Database Layer (PostgreSQL → localStorage)

**Before**: Used PostgreSQL with Drizzle ORM for persistent storage
- Required `POSTGRES_URL` environment variable
- Used Drizzle for schema management and migrations

**After**: Browser localStorage for client-side persistence
- Created `/lib/db/local-storage.ts` with localStorage adapters
- Simplified `/lib/db/schema.ts` to pure TypeScript types
- Modified `/lib/db/queries.ts` to re-export from local-storage

**Impact**: All data is now ephemeral and browser-specific. Data persists across page refreshes but is isolated per browser/device.

### 3. File Storage (Vercel Blob → In-Memory)

**Before**: Used Vercel Blob storage service
- Required `BLOB_READ_WRITE_TOKEN`
- Files persisted in cloud storage

**After**: In-memory Map storage
- Files stored temporarily in server memory
- Lost on server restart
- Modified `/app/(chat)/api/files/upload/route.ts`

**Impact**: Uploaded files are only available during the current server session.

### 4. Stream Management (Redis → None)

**Before**: Used Redis for resumable streams
- Required `REDIS_URL`
- Allowed stream recovery after disconnections

**After**: Simple streaming without resumability
- Removed resumable-stream dependency
- Simplified `/app/(chat)/api/chat/route.ts`
- Updated `/app/(chat)/api/chat/[id]/stream/route.ts`

**Impact**: Streams cannot be resumed after disconnection, but the system is simpler and has no Redis dependency.

### 5. Telemetry (OpenTelemetry → None)

**Before**: Used Vercel's OpenTelemetry integration
- Had `instrumentation.ts` file
- Collected performance metrics

**After**: No telemetry
- Removed all OpenTelemetry packages
- Deleted `instrumentation.ts`

## Environment Variables

### Removed
- `XAI_API_KEY` - No longer using XAI
- `POSTGRES_URL` - No database needed
- `BLOB_READ_WRITE_TOKEN` - No Vercel Blob storage
- `REDIS_URL` - No Redis for streams

### Added
- `GOOGLE_GENERATIVE_AI_API_KEY` - Required for Google AI

### Kept
- `AUTH_SECRET` - Still needed for authentication

## Package Changes

### Added
- `@ai-sdk/google` (v2.0.4) - Google AI SDK

### Removed
- `@ai-sdk/xai` - XAI SDK
- `@vercel/otel`, `@opentelemetry/*` - Telemetry packages
- `@vercel/blob` - Blob storage
- `@vercel/postgres`, `postgres` - Database packages
- `drizzle-orm`, `drizzle-kit` - ORM packages
- `redis` - Redis client
- `resumable-stream` - Stream resumption

## Key Implementation Details

### Local Storage Adapter (`/lib/db/local-storage.ts`)

The new local storage adapter implements all database operations using browser localStorage:
- Uses JSON serialization for complex objects
- Maintains the same API interface as the original database queries
- Stores data with prefixed keys (e.g., `chat-app-users`, `chat-app-chats`)
- Handles relationships between entities in-memory

### Storage Keys
```javascript
STORAGE_KEYS = {
  USERS: 'chat-app-users',
  CHATS: 'chat-app-chats',
  MESSAGES: 'chat-app-messages',
  VOTES: 'chat-app-votes',
  DOCUMENTS: 'chat-app-documents',
  SUGGESTIONS: 'chat-app-suggestions',
  STREAMS: 'chat-app-streams',
}
```

## Limitations & Considerations

### Data Persistence
- **Browser-specific**: Data doesn't sync across devices
- **Storage limits**: localStorage has ~5-10MB limit
- **No backups**: Data can be lost if browser storage is cleared

### File Uploads
- **Temporary**: Files lost on server restart
- **Memory usage**: All files stored in server RAM
- **No CDN**: Files served directly from application server

### Scalability
- **Single instance**: Can't scale horizontally (no shared state)
- **Memory constraints**: File storage limited by server memory
- **No caching**: Each request processes independently

## Development Workflow

### Setup
1. Clone the repository
2. Copy `.env.example` to `.env`
3. Add your Google AI API key: `GOOGLE_GENERATIVE_AI_API_KEY=your-key-here`
4. Run `npm install --legacy-peer-deps`
5. Run `npm run dev`

### Testing
The application builds successfully with these changes:
```bash
npm run build --legacy-peer-deps
```

## Migration Rollback

If you need to revert these changes:
1. Restore the original `package.json` dependencies
2. Revert changes to `/lib/ai/providers.ts`
3. Restore original `/lib/db/queries.ts` implementation
4. Re-add database migration files
5. Restore environment variables
6. Run `npm install` to restore packages

## Benefits of This Architecture

1. **Simplicity**: No external service dependencies
2. **Cost**: Zero infrastructure costs
3. **Privacy**: All data stays local
4. **Development**: Easier local development setup
5. **Deployment**: Can run anywhere without database setup

## Trade-offs

1. **No persistence**: Data doesn't survive server restarts (for files) or browser clears (for chats)
2. **No sharing**: Can't share chats across devices
3. **Limited storage**: Browser storage limits apply
4. **No resumable streams**: Lost connections can't resume
5. **Single-user**: Effectively single-user per browser

## Future Considerations

If you need to add persistence back:
- Consider using IndexedDB for larger local storage
- Implement optional cloud sync
- Add export/import functionality for data backup
- Consider hybrid approach (local + optional cloud)

## Summary

This migration transforms the application from a cloud-dependent system to a fully local, ephemeral application. While this reduces complexity and eliminates infrastructure costs, it comes with trade-offs in terms of data persistence and multi-device access. The application is now ideal for personal use, development, or scenarios where data persistence isn't critical.