'use client';

import { useEffect, useState } from 'react';
import { notFound } from 'next/navigation';
import { Chat } from '@/components/chat';
import { DataStreamHandler } from '@/components/data-stream-handler';
import { getChatById, getMessagesByChatId } from '@/lib/db/queries';
import { convertToUIMessages } from '@/lib/utils';
import type { Session } from 'next-auth';
import type { Chat as ChatType } from '@/lib/db/schema';
import type { ChatMessage } from '@/lib/types';

interface ChatLoaderProps {
  id: string;
  session: Session;
  chatModel: string;
  autoResume?: boolean;
}

export function ChatLoader({ id, session, chatModel, autoResume = false }: ChatLoaderProps) {
  const [chat, setChat] = useState<ChatType | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [notFoundError, setNotFoundError] = useState(false);

  useEffect(() => {
    async function loadChatData() {
      try {
        // Load chat from localStorage
        const chatData = await getChatById({ id });
        
        if (!chatData) {
          setNotFoundError(true);
          setIsLoading(false);
          return;
        }

        // Check visibility permissions
        if (chatData.visibility === 'private') {
          if (!session.user || session.user.id !== chatData.userId) {
            setNotFoundError(true);
            setIsLoading(false);
            return;
          }
        }

        // Load messages from localStorage
        const messagesFromDb = await getMessagesByChatId({ id });
        const uiMessages = convertToUIMessages(messagesFromDb);

        setChat(chatData);
        setMessages(uiMessages);
        setIsLoading(false);
      } catch (error) {
        console.error('Error loading chat:', error);
        setNotFoundError(true);
        setIsLoading(false);
      }
    }

    loadChatData();
  }, [id, session]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-pulse text-muted-foreground">Loading chat...</div>
      </div>
    );
  }

  if (notFoundError || !chat) {
    notFound();
  }

  return (
    <>
      <Chat
        id={chat.id}
        initialMessages={messages}
        initialChatModel={chatModel}
        initialVisibilityType={chat.visibility}
        isReadonly={session?.user?.id !== chat.userId}
        session={session}
        autoResume={autoResume}
      />
      <DataStreamHandler />
    </>
  );
}