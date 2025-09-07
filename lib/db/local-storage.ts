import type { Chat, User, DBMessage, Document, Suggestion } from './schema';
import type { ArtifactKind } from '@/components/artifact';
import type { VisibilityType } from '@/components/visibility-selector';
import { generateUUID } from '../utils';

// Storage keys
const STORAGE_KEYS = {
  USERS: 'chat-app-users',
  CHATS: 'chat-app-chats',
  MESSAGES: 'chat-app-messages',
  DOCUMENTS: 'chat-app-documents',
  SUGGESTIONS: 'chat-app-suggestions',
  STREAMS: 'chat-app-streams',
} as const;

// Helper functions for localStorage operations
function getStorageData<T>(key: string): T[] {
  if (typeof window === 'undefined') return [];
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : [];
}

function setStorageData<T>(key: string, data: T[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(key, JSON.stringify(data));
}

function addStorageItem<T extends { id: string }>(key: string, item: T): void {
  const items = getStorageData<T>(key);
  items.push(item);
  setStorageData(key, items);
}

function updateStorageItem<T extends { id: string }>(
  key: string,
  id: string,
  updater: (item: T) => T
): void {
  const items = getStorageData<T>(key);
  const index = items.findIndex(item => item.id === id);
  if (index !== -1) {
    items[index] = updater(items[index]);
    setStorageData(key, items);
  }
}

function deleteStorageItem<T extends { id: string }>(key: string, id: string): void {
  const items = getStorageData<T>(key);
  const filtered = items.filter(item => item.id !== id);
  setStorageData(key, filtered);
}

// User operations
export async function getUser(email: string): Promise<User[]> {
  const users = getStorageData<User>(STORAGE_KEYS.USERS);
  return users.filter(user => user.email === email);
}

export async function createUser(email: string, password: string) {
  const user: User = {
    id: generateUUID(),
    email,
    password,
  };
  addStorageItem(STORAGE_KEYS.USERS, user);
  return user;
}

export async function createGuestUser() {
  const user: User = {
    id: generateUUID(),
    email: `guest-${Date.now()}`,
    password: generateUUID(),
  };
  addStorageItem(STORAGE_KEYS.USERS, user);
  return [{ id: user.id, email: user.email }];
}

// Chat operations
export async function saveChat({
  id,
  userId,
  title,
  visibility,
}: {
  id: string;
  userId: string;
  title: string;
  visibility: VisibilityType;
}) {
  const chat: Chat = {
    id,
    createdAt: new Date(),
    userId,
    title,
    visibility,
  };
  addStorageItem(STORAGE_KEYS.CHATS, chat);
  return chat;
}

export async function deleteChatById({ id }: { id: string }) {
  // Delete related messages
  const messages = getStorageData<DBMessage>(STORAGE_KEYS.MESSAGES);
  
  const filteredMessages = messages.filter(m => m.chatId !== id);
  setStorageData(STORAGE_KEYS.MESSAGES, filteredMessages);
  
  const streams = getStorageData<{ id: string; chatId: string }>(STORAGE_KEYS.STREAMS);
  const filteredStreams = streams.filter(s => s.chatId !== id);
  setStorageData(STORAGE_KEYS.STREAMS, filteredStreams);
  
  const chats = getStorageData<Chat>(STORAGE_KEYS.CHATS);
  const chatToDelete = chats.find(c => c.id === id);
  deleteStorageItem(STORAGE_KEYS.CHATS, id);
  
  return chatToDelete;
}

export async function getChatsByUserId({
  id,
  limit,
  startingAfter,
  endingBefore,
}: {
  id: string;
  limit: number;
  startingAfter: string | null;
  endingBefore: string | null;
}) {
  const chats = getStorageData<Chat>(STORAGE_KEYS.CHATS);
  let userChats = chats
    .filter(chat => chat.userId === id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  if (startingAfter) {
    const startChat = userChats.find(c => c.id === startingAfter);
    if (startChat) {
      const startDate = new Date(startChat.createdAt).getTime();
      userChats = userChats.filter(c => new Date(c.createdAt).getTime() > startDate);
    }
  }

  if (endingBefore) {
    const endChat = userChats.find(c => c.id === endingBefore);
    if (endChat) {
      const endDate = new Date(endChat.createdAt).getTime();
      userChats = userChats.filter(c => new Date(c.createdAt).getTime() < endDate);
    }
  }

  const hasMore = userChats.length > limit;
  return {
    chats: userChats.slice(0, limit),
    hasMore,
  };
}

export async function getChatById({ id }: { id: string }) {
  const chats = getStorageData<Chat>(STORAGE_KEYS.CHATS);
  return chats.find(chat => chat.id === id);
}

// Message operations
export async function saveMessages({ messages }: { messages: DBMessage[] }) {
  if (messages.length === 0) return messages;
  
  const existingMessages = getStorageData<DBMessage>(STORAGE_KEYS.MESSAGES);
  
  // Get the chat ID from the first message
  const chatId = messages[0].chatId;
  
  // Remove all existing messages for this chat
  const otherMessages = existingMessages.filter(m => m.chatId !== chatId);
  
  // Combine other messages with new messages for this chat
  const allMessages = [...otherMessages, ...messages];
  
  setStorageData(STORAGE_KEYS.MESSAGES, allMessages);
  
  return messages;
}

export async function getMessagesByChatId({ id }: { id: string }) {
  const messages = getStorageData<DBMessage>(STORAGE_KEYS.MESSAGES);
  return messages
    .filter(message => message.chatId === id)
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
}

export async function getMessageById({ id }: { id: string }) {
  const messages = getStorageData<DBMessage>(STORAGE_KEYS.MESSAGES);
  return messages.filter(message => message.id === id);
}

export async function deleteMessagesByChatIdAfterTimestamp({
  chatId,
  timestamp,
}: {
  chatId: string;
  timestamp: Date;
}) {
  const messages = getStorageData<DBMessage>(STORAGE_KEYS.MESSAGES);
  
  const messagesToDelete = messages.filter(
    m => m.chatId === chatId && new Date(m.createdAt) >= timestamp
  );
  
  const filteredMessages = messages.filter(
    m => !(m.chatId === chatId && new Date(m.createdAt) >= timestamp)
  );
  setStorageData(STORAGE_KEYS.MESSAGES, filteredMessages);
  
  return messagesToDelete;
}


// Document operations
export async function saveDocument({
  id,
  title,
  kind,
  content,
  userId,
}: {
  id: string;
  title: string;
  kind: ArtifactKind;
  content: string;
  userId: string;
}) {
  const document: Document = {
    id,
    title,
    kind,
    content,
    userId,
    createdAt: new Date(),
  };
  addStorageItem(STORAGE_KEYS.DOCUMENTS, document);
  return [document];
}

export async function getDocumentsById({ id }: { id: string }) {
  const documents = getStorageData<Document>(STORAGE_KEYS.DOCUMENTS);
  return documents
    .filter(doc => doc.id === id)
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
}

export async function getDocumentById({ id }: { id: string }) {
  const documents = getStorageData<Document>(STORAGE_KEYS.DOCUMENTS);
  return documents
    .filter(doc => doc.id === id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
}

export async function deleteDocumentsByIdAfterTimestamp({
  id,
  timestamp,
}: {
  id: string;
  timestamp: Date;
}) {
  const documents = getStorageData<Document>(STORAGE_KEYS.DOCUMENTS);
  const suggestions = getStorageData<Suggestion>(STORAGE_KEYS.SUGGESTIONS);
  
  const filteredSuggestions = suggestions.filter(
    s => !(s.documentId === id && new Date(s.documentCreatedAt) > timestamp)
  );
  setStorageData(STORAGE_KEYS.SUGGESTIONS, filteredSuggestions);
  
  const deletedDocs = documents.filter(
    d => d.id === id && new Date(d.createdAt) > timestamp
  );
  
  const filteredDocuments = documents.filter(
    d => !(d.id === id && new Date(d.createdAt) > timestamp)
  );
  setStorageData(STORAGE_KEYS.DOCUMENTS, filteredDocuments);
  
  return deletedDocs;
}

// Suggestion operations
export async function saveSuggestions({ suggestions }: { suggestions: Suggestion[] }) {
  const existingSuggestions = getStorageData<Suggestion>(STORAGE_KEYS.SUGGESTIONS);
  setStorageData(STORAGE_KEYS.SUGGESTIONS, [...existingSuggestions, ...suggestions]);
  return suggestions;
}

export async function getSuggestionsByDocumentId({ documentId }: { documentId: string }) {
  const suggestions = getStorageData<Suggestion>(STORAGE_KEYS.SUGGESTIONS);
  return suggestions.filter(s => s.documentId === documentId);
}

// Visibility operations
export async function updateChatVisiblityById({
  chatId,
  visibility,
}: {
  chatId: string;
  visibility: 'private' | 'public';
}) {
  const chats = getStorageData<Chat>(STORAGE_KEYS.CHATS);
  const chatIndex = chats.findIndex(c => c.id === chatId);
  if (chatIndex !== -1) {
    chats[chatIndex].visibility = visibility;
    setStorageData(STORAGE_KEYS.CHATS, chats);
  }
  return { success: true };
}

// Message count operations
export async function getMessageCountByUserId({
  id,
  differenceInHours,
}: {
  id: string;
  differenceInHours: number;
}) {
  const cutoffTime = Date.now() - differenceInHours * 60 * 60 * 1000;
  const messages = getStorageData<DBMessage>(STORAGE_KEYS.MESSAGES);
  const chats = getStorageData<Chat>(STORAGE_KEYS.CHATS);
  
  const userChatIds = chats.filter(c => c.userId === id).map(c => c.id);
  const count = messages.filter(
    m =>
      userChatIds.includes(m.chatId) &&
      new Date(m.createdAt).getTime() >= cutoffTime &&
      m.role === 'user'
  ).length;
  
  return count;
}

// Stream operations
export async function createStreamId({
  streamId,
  chatId,
}: {
  streamId: string;
  chatId: string;
}) {
  const stream = {
    id: streamId,
    chatId,
    createdAt: new Date(),
  };
  addStorageItem(STORAGE_KEYS.STREAMS, stream);
}

export async function getStreamIdsByChatId({ chatId }: { chatId: string }) {
  const streams = getStorageData<{ id: string; chatId: string; createdAt: Date }>(
    STORAGE_KEYS.STREAMS
  );
  return streams
    .filter(s => s.chatId === chatId)
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    .map(s => s.id);
}