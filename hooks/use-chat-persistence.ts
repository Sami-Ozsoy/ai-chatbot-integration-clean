'use client';

import { useEffect, useCallback } from 'react';
import { saveChat, saveMessages, getChatById } from '@/lib/db/queries';
import type { UIMessage } from '@/lib/types';
import type { VisibilityType } from '@/components/visibility-selector';
import type { Session } from 'next-auth';
import { generateUUID } from '@/lib/utils';

interface UseChatPersistenceProps {
  id: string;
  messages: UIMessage[];
  visibilityType: VisibilityType;
  session: Session | null;
}

export function useChatPersistence({
  id,
  messages,
  visibilityType,
  session,
}: UseChatPersistenceProps) {
  // Save chat metadata when first user message is sent
  const saveChatMetadata = useCallback(async () => {
    if (!session?.user?.id || messages.length === 0) return;
    
    // Check if chat already exists
    const existingChat = await getChatById({ id });
    if (existingChat) return;
    
    // Get the first user message for the title
    const firstUserMessage = messages.find(m => m.role === 'user');
    if (!firstUserMessage) return;
    
    // Extract text content for title
    const textContent = firstUserMessage.parts
      .filter(part => part.type === 'text')
      .map(part => part.text)
      .join(' ')
      .slice(0, 100);
    
    const title = textContent || 'New Chat';
    
    // Save chat metadata
    await saveChat({
      id,
      userId: session.user.id,
      title,
      visibility: visibilityType,
    });
    
    // Dispatch event to update history
    window.dispatchEvent(new Event('chatUpdated'));
  }, [id, messages, visibilityType, session]);
  
  // Save messages to localStorage
  const saveMessagesToStorage = useCallback(async () => {
    if (messages.length === 0) return;
    
    const dbMessages = messages.map(message => ({
      id: message.id || generateUUID(),
      chatId: id,
      role: message.role as 'user' | 'assistant',
      parts: message.parts,
      attachments: [],
      createdAt: new Date(),
    }));
    
    await saveMessages({ messages: dbMessages });
  }, [id, messages]);
  
  // Save chat metadata when first user message appears
  useEffect(() => {
    const hasUserMessage = messages.some(m => m.role === 'user');
    if (hasUserMessage) {
      saveChatMetadata();
    }
  }, [messages, saveChatMetadata]);
  
  // Save messages with simple debouncing
  useEffect(() => {
    if (messages.length === 0) return;
    
    // Simple debounce to batch rapid updates during streaming
    const timer = setTimeout(() => {
      saveMessagesToStorage();
    }, 500);
    
    return () => clearTimeout(timer);
  }, [messages, saveMessagesToStorage]);
  
  return {
    saveChatMetadata,
    saveMessagesToStorage,
  };
}