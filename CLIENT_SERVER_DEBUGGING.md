# Debugging Client-Server Boundary Error

## The Problem

You're encountering a Next.js client-server boundary error when trying to create a guest user:

```
Error: Attempted to call createGuestUser() from the server but createGuestUser is on the client. 
It's not possible to invoke a client function from the server
```

This error occurs when server-side code (authentication handler) tries to call a function that's been marked as client-side only.

## Root Cause

The issue stems from our migration to localStorage. The file `/lib/db/local-storage.ts` has `'use client'` directive at the top, making all its functions client-only. However, the authentication flow in `/api/auth/guest` runs on the server and needs to call `createGuestUser()`.

## How to Debug This Issue

### 1. Identify the Call Chain

Start by tracing where the error originates:

```
/api/auth/guest (server route)
  → auth.ts (server-side auth config)
    → createGuestUser() (client-side function) ❌
```

### 2. Check Key Files

**File 1: `/lib/db/local-storage.ts`**
- Look for: `'use client'` directive at the top
- This makes ALL functions in this file client-only
- localStorage only works in the browser

**File 2: `/lib/db/queries.ts`**
- This re-exports from `local-storage.ts`
- Inherits the client-only restriction

**File 3: `/app/(auth)/auth.ts`**
- Contains authentication configuration
- Runs on the server
- Tries to call `createGuestUser()` in the guest provider

**File 4: `/app/(chat)/api/auth/guest/route.ts`**
- API route that triggers the auth flow
- Always runs on the server

### 3. Understanding the Conflict

- **Server-side**: Authentication happens on the server for security
- **Client-side**: localStorage only exists in the browser
- **The Gap**: Server code can't access browser APIs

## The Solution

You need a hybrid approach that handles both server and client contexts:

### Option 1: Dual Implementation (Recommended)

Create separate implementations for server and client:

**Step 1**: Create `/lib/db/server-queries.ts`
```typescript
// Server-side implementation using cookies or JWT
import { cookies } from 'next/headers';
import { generateUUID } from '../utils';

export async function createGuestUser() {
  const guestUser = {
    id: generateUUID(),
    email: `guest-${Date.now()}`,
  };
  
  // Store in a secure HTTP-only cookie instead of localStorage
  cookies().set('guest-user', JSON.stringify(guestUser), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7 // 1 week
  });
  
  return [guestUser];
}

// Implement other server-needed functions similarly
export async function getUser(email: string) {
  // For guest users, check cookie
  const guestCookie = cookies().get('guest-user');
  if (guestCookie) {
    const user = JSON.parse(guestCookie.value);
    if (user.email === email) {
      return [user];
    }
  }
  return [];
}
```

**Step 2**: Update `/lib/db/queries.ts`
```typescript
// Conditionally export based on environment
if (typeof window === 'undefined') {
  // Server-side
  module.exports = require('./server-queries');
} else {
  // Client-side
  module.exports = require('./local-storage');
}
```

### Option 2: Remove Guest Authentication

If guest users aren't critical:

**Step 1**: Remove guest provider from `/app/(auth)/auth.ts`
```typescript
// Remove or comment out the guest provider
providers: [
  // Remove this:
  // {
  //   id: 'guest',
  //   name: 'Guest',
  //   type: 'credentials',
  //   authorize: async () => { ... }
  // }
]
```

**Step 2**: Update UI to remove guest login option

### Option 3: Use API Routes as Bridge

Create API endpoints that the client can call:

**Step 1**: Create `/app/api/users/guest/route.ts`
```typescript
import { NextResponse } from 'next/server';
import { generateUUID } from '@/lib/utils';

export async function POST() {
  const guestUser = {
    id: generateUUID(),
    email: `guest-${Date.now()}`,
  };
  
  const response = NextResponse.json(guestUser);
  response.cookies.set('guest-user', JSON.stringify(guestUser), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
  });
  
  return response;
}
```

**Step 2**: Modify auth flow to use the API

## Quick Fix (Temporary)

For immediate resolution, remove the `'use client'` directive from `/lib/db/local-storage.ts` and handle the localStorage checks:

```typescript
// Remove: 'use client';

// Add safety checks
function getStorageData<T>(key: string): T[] {
  if (typeof window === 'undefined') {
    // Return empty array on server
    return [];
  }
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : [];
}

function setStorageData<T>(key: string, data: T[]): void {
  if (typeof window === 'undefined') {
    // Do nothing on server
    return;
  }
  localStorage.setItem(key, JSON.stringify(data));
}
```

**Note**: This approach means server-side operations won't actually persist data.

## Testing Your Fix

1. **Clear your browser storage**: DevTools → Application → Clear Storage
2. **Restart the dev server**: `npm run dev`
3. **Test guest login**: Click "Continue as Guest"
4. **Verify data persistence**: Check if chat data persists after refresh

## Prevention Tips

1. **Separate concerns**: Keep server-only code in separate files from client-only code
2. **Use environment checks**: Always check `typeof window !== 'undefined'` before using browser APIs
3. **Document boundaries**: Clearly mark which functions are server/client with comments
4. **Consider hybrid storage**: Use cookies for auth, localStorage for UI state

## Related Files to Review

- `/app/(auth)/auth.ts` - Authentication configuration
- `/lib/db/queries.ts` - Database query exports
- `/lib/db/local-storage.ts` - Client-side storage implementation
- `/app/(chat)/api/auth/guest/route.ts` - Guest authentication endpoint

## Summary

The core issue is that localStorage (browser-only) can't be accessed from server-side authentication code. The solution requires either:
1. Creating a dual implementation (server uses cookies, client uses localStorage)
2. Removing features that require server-side storage access
3. Building API bridges between client and server

Choose based on your application's requirements for guest user support and data persistence.