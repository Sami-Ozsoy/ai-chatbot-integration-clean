'use client';

import { getChatsByUserId } from '@/lib/db/queries';

export async function getClientHistory(userId: string, limit: number, startingAfter?: string | null, endingBefore?: string | null) {
  // This runs on the client and accesses localStorage directly
  const chats = await getChatsByUserId({
    id: userId,
    limit,
    startingAfter: startingAfter ?? null,
    endingBefore: endingBefore ?? null,
  });
  
  return chats;
}