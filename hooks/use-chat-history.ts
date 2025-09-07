'use client';

import { useEffect, useState } from 'react';
import { getChatsByUserId } from '@/lib/db/queries';
import type { Session } from 'next-auth';

interface ChatHistory {
  chats: Array<{
    id: string;
    createdAt: Date;
    title: string;
  }>;
  hasMore: boolean;
}

export function useChatHistory(session: Session | null, limit = 20) {
  const [chatHistory, setChatHistory] = useState<ChatHistory>({ chats: [], hasMore: false });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadHistory() {
      if (!session?.user?.id) {
        setChatHistory({ chats: [], hasMore: false });
        setIsLoading(false);
        return;
      }

      try {
        const result = await getChatsByUserId({
          id: session.user.id,
          limit,
          startingAfter: null,
          endingBefore: null,
        });
        
        setChatHistory(result);
      } catch (error) {
        console.error('Error loading chat history:', error);
        setChatHistory({ chats: [], hasMore: false });
      } finally {
        setIsLoading(false);
      }
    }

    loadHistory();
    
    // Re-load when localStorage changes
    const handleStorageChange = () => {
      loadHistory();
    };
    
    window.addEventListener('storage', handleStorageChange);
    
    // Also listen for custom events we'll dispatch when saving chats
    window.addEventListener('chatUpdated', handleStorageChange);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('chatUpdated', handleStorageChange);
    };
  }, [session, limit]);

  return { chatHistory, isLoading };
}