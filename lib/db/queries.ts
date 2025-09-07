// Note: This file now uses localStorage instead of server-only PostgreSQL
// All operations are client-side and ephemeral

export {
  getUser,
  createUser,
  createGuestUser,
  saveChat,
  deleteChatById,
  getChatsByUserId,
  getChatById,
  saveMessages,
  getMessagesByChatId,
  getMessageById,
  deleteMessagesByChatIdAfterTimestamp,
  saveDocument,
  getDocumentsById,
  getDocumentById,
  deleteDocumentsByIdAfterTimestamp,
  saveSuggestions,
  getSuggestionsByDocumentId,
  updateChatVisiblityById,
  getMessageCountByUserId,
  createStreamId,
  getStreamIdsByChatId,
} from './local-storage';
