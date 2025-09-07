# Remove Voting Feature - Implementation Guide

## Overview
This guide provides detailed instructions for completely removing the voting (upvote/downvote) feature from the AI chatbot application. The voting feature is currently causing 404 errors because it attempts to access localStorage from server-side API routes, which is impossible after the migration from PostgreSQL to localStorage.

## Background
- The application was migrated from a PostgreSQL database to browser localStorage for data persistence
- Vote API endpoints (`/api/vote`) are server-side routes that cannot access browser localStorage
- This causes 404 errors when the frontend tries to fetch or update votes
- The cleanest solution is to remove the voting feature entirely

## Implementation Steps

### Step 1: Delete the Vote API Route
**File:** `app/(chat)/api/vote/route.ts`
- **Action:** Delete this file entirely
- **Why:** This server-side route cannot access localStorage and is the source of the 404 errors

### Step 2: Simplify Message Actions Component
**File:** `components/message-actions.tsx`

**Current functionality:**
- Copy button (keep this)
- Upvote button (remove)
- Downvote button (remove)

**Changes to make:**
1. Remove the import for Vote type:
   ```typescript
   // DELETE THIS LINE:
   import type { Vote } from '@/lib/db/schema';
   ```

2. Remove the vote prop from the component interface:
   ```typescript
   // BEFORE:
   export function PureMessageActions({
     chatId,
     message,
     vote,  // <-- REMOVE THIS
     isLoading,
   }: {
     chatId: string;
     message: ChatMessage;
     vote: Vote | undefined;  // <-- REMOVE THIS
     isLoading: boolean;
   })
   
   // AFTER:
   export function PureMessageActions({
     chatId,
     message,
     isLoading,
   }: {
     chatId: string;
     message: ChatMessage;
     isLoading: boolean;
   })
   ```

3. Remove the upvote button (lines ~66-117):
   - Delete the entire `<Tooltip>` block containing the upvote button
   - This includes the Button with `data-testid="message-upvote"`

4. Remove the downvote button (lines ~119-165):
   - Delete the entire `<Tooltip>` block containing the downvote button
   - This includes the Button with `data-testid="message-downvote"`

5. Remove imports for voting icons:
   ```typescript
   // CHANGE THIS:
   import { CopyIcon, ThumbDownIcon, ThumbUpIcon } from './icons';
   // TO THIS:
   import { CopyIcon } from './icons';
   ```

6. Remove the mutate import from SWR (if not used elsewhere):
   ```typescript
   // Check if this is still needed:
   import { useSWRConfig } from 'swr';
   ```

**Result:** The component should only have the Copy button remaining.

### Step 3: Update Message Component
**File:** `components/message.tsx`

1. Remove Vote type import (line ~5):
   ```typescript
   // DELETE THIS LINE:
   import type { Vote } from '@/lib/db/schema';
   ```

2. Remove vote prop from PurePreviewMessage interface (lines ~30, ~39):
   ```typescript
   // BEFORE:
   const PurePreviewMessage = ({
     chatId,
     message,
     vote,  // <-- REMOVE
     isLoading,
     ...
   }: {
     chatId: string;
     message: ChatMessage;
     vote: Vote | undefined;  // <-- REMOVE
     isLoading: boolean;
     ...
   })
   ```

3. Update MessageActions component usage (around line ~360-366):
   ```typescript
   // BEFORE:
   <MessageActions
     key={`action-${message.id}`}
     chatId={chatId}
     message={message}
     vote={vote}  // <-- REMOVE THIS LINE
     isLoading={isLoading}
   />
   
   // AFTER:
   <MessageActions
     key={`action-${message.id}`}
     chatId={chatId}
     message={message}
     isLoading={isLoading}
   />
   ```

4. Update the memo comparison function (around line ~383):
   ```typescript
   // REMOVE THIS LINE:
   if (!equal(prevProps.vote, nextProps.vote)) return false;
   ```

### Step 4: Update Messages Component
**File:** `components/messages.tsx`

1. Remove Vote type import (line ~4):
   ```typescript
   // DELETE THIS LINE:
   import type { Vote } from '@/lib/db/schema';
   ```

2. Remove votes prop from MessagesProps interface (line ~15):
   ```typescript
   // BEFORE:
   interface MessagesProps {
     chatId: string;
     status: UseChatHelpers<ChatMessage>['status'];
     votes: Array<Vote> | undefined;  // <-- REMOVE
     messages: ChatMessage[];
     ...
   }
   
   // AFTER:
   interface MessagesProps {
     chatId: string;
     status: UseChatHelpers<ChatMessage>['status'];
     messages: ChatMessage[];
     ...
   }
   ```

3. Remove votes from PureMessages function parameters (line ~26):
   ```typescript
   // BEFORE:
   function PureMessages({
     chatId,
     status,
     votes,  // <-- REMOVE
     messages,
     ...
   })
   
   // AFTER:
   function PureMessages({
     chatId,
     status,
     messages,
     ...
   })
   ```

4. Remove vote lookup logic when rendering PreviewMessage (lines ~58-62):
   ```typescript
   // BEFORE:
   <PreviewMessage
     key={message.id}
     chatId={chatId}
     message={message}
     isLoading={status === 'streaming' && messages.length - 1 === index}
     vote={
       votes
         ? votes.find((vote) => vote.messageId === message.id)
         : undefined
     }
     setMessages={setMessages}
     regenerate={regenerate}
     isReadonly={isReadonly}
     requiresScrollPadding={hasSentMessage && index === messages.length - 1}
   />
   
   // AFTER:
   <PreviewMessage
     key={message.id}
     chatId={chatId}
     message={message}
     isLoading={status === 'streaming' && messages.length - 1 === index}
     setMessages={setMessages}
     regenerate={regenerate}
     isReadonly={isReadonly}
     requiresScrollPadding={hasSentMessage && index === messages.length - 1}
   />
   ```

5. Update memo comparison (line ~92):
   ```typescript
   // REMOVE THIS LINE:
   if (!equal(prevProps.votes, nextProps.votes)) return false;
   ```

### Step 5: Update Chat Component
**File:** `components/chat.tsx`

1. Remove the useSWR hook for votes (lines ~127-130):
   ```typescript
   // DELETE THESE LINES:
   const { data: votes } = useSWR<Array<Vote>>(
     messages.length >= 2 ? `/api/vote?chatId=${id}` : null,
     fetcher,
   );
   ```

2. Remove Vote type import if present:
   ```typescript
   // Check and remove if exists:
   import type { Vote } from '@/lib/db/schema';
   ```

3. Update Messages component usage (remove votes prop):
   ```typescript
   // Look for where Messages component is used and remove votes prop
   // BEFORE:
   <Messages
     chatId={id}
     status={status}
     votes={votes}  // <-- REMOVE
     messages={messages}
     ...
   />
   
   // AFTER:
   <Messages
     chatId={id}
     status={status}
     messages={messages}
     ...
   />
   ```

### Step 6: Clean Up Database Layer
**File:** `lib/db/queries.ts`

Remove vote-related exports (lines ~16-17):
```typescript
// BEFORE:
export {
  getUser,
  createUser,
  ...
  voteMessage,  // <-- REMOVE
  getVotesByChatId,  // <-- REMOVE
  ...
} from './local-storage';
```

**File:** `lib/db/local-storage.ts`

1. Remove VOTES from STORAGE_KEYS (around line ~11):
   ```typescript
   // BEFORE:
   const STORAGE_KEYS = {
     USERS: 'chat-app-users',
     CHATS: 'chat-app-chats',
     MESSAGES: 'chat-app-messages',
     VOTES: 'chat-app-votes',  // <-- REMOVE
     DOCUMENTS: 'chat-app-documents',
     SUGGESTIONS: 'chat-app-suggestions',
     STREAMS: 'chat-app-streams',
   } as const;
   ```

2. Remove voteMessage function (around lines ~240-258):
   ```typescript
   // DELETE THE ENTIRE FUNCTION:
   export async function voteMessage({...}) { ... }
   ```

3. Remove getVotesByChatId function (around lines ~260-263):
   ```typescript
   // DELETE THE ENTIRE FUNCTION:
   export async function getVotesByChatId({...}) { ... }
   ```

**File:** `lib/db/schema.ts`

Remove the Vote type definition:
```typescript
// Look for and remove:
export interface Vote {
  chatId: string;
  messageId: string;
  isUpvoted: boolean;
}
```

### Step 7: Clean Up Icons (Optional)
**File:** `components/icons.tsx`

If ThumbUpIcon and ThumbDownIcon are not used elsewhere in the application:
1. Search for other usages of `ThumbUpIcon` and `ThumbDownIcon`
2. If not used, remove both icon components (around lines ~783-815)

### Step 8: Clean Up Error Types
**File:** `lib/errors.ts`

Search for any vote-related error types:
1. Look for errors with 'vote' in the error code
2. Remove any vote-specific error handling

### Step 9: Clean Up Tests
**Files:** 
- `tests/pages/chat.ts`
- `tests/e2e/chat.test.ts`

Remove any test cases related to voting functionality:
1. Search for test cases that mention "vote", "upvote", or "downvote"
2. Remove or comment out these test cases
3. Remove any test utilities or helpers specific to voting

## Verification Steps

After implementing all changes:

1. **Build the application:**
   ```bash
   npm run build
   ```
   Ensure there are no TypeScript errors or build failures.

2. **Run the application:**
   ```bash
   npm run dev
   ```

3. **Test the chat interface:**
   - Start a new conversation
   - Verify messages display correctly
   - Verify the copy button still works
   - Confirm no 404 errors in the browser console or network tab
   - Check that message actions only show the copy button

4. **Check the browser console:**
   - Should see no errors about `/api/vote` 404s
   - Should see no TypeScript/React errors about missing props

5. **Run tests:**
   ```bash
   npm test
   ```
   Ensure all remaining tests pass.

## Expected Outcome

After completing these changes:
- No more 404 errors for `/api/vote` endpoints
- Cleaner, simpler codebase
- Messages will only have a "Copy" action button
- All voting-related code and UI elements will be removed
- The application will continue to function normally without voting

## Rollback Plan

If you need to restore voting functionality in the future:
1. This would require implementing client-side voting with localStorage
2. Create new client-side hooks for vote management
3. Update components to use the client-side voting system
4. This is a separate feature that would need proper design and implementation

## Notes for Future Development

The voting feature was removed because:
1. It was incompatible with the localStorage-based architecture
2. Server-side API routes cannot access browser localStorage
3. The feature was causing persistent 404 errors
4. Removing it simplifies the codebase significantly

If voting is needed in the future, it should be implemented as a fully client-side feature or with a proper backend database.