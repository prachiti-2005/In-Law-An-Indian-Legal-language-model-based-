import { api } from '../contexts/AuthContext';

export interface Message {
  role: string;
  content: string;
  timestamp: string;
  sources?: string[];
  retrieval_score?: number;
  used_rag?: boolean;
}

export interface Conversation {
  _id: string;
  user_id: string;
  title: string;
  messages: Message[];
  created_at: string;
  updated_at: string;
  is_archived: boolean;
}

export interface ConversationListItem {
  _id: string;
  title: string;
  created_at: string;
  updated_at: string;
  message_count: number;
  last_message_preview?: string;
}

// Conversation API
export const conversationApi = {
  // Create a new conversation
  create: async (title?: string): Promise<Conversation> => {
    const response = await api.post('/conversations/', { title });
    return response.data;
  },

  // Get all conversations
  getAll: async (includeArchived: boolean = false): Promise<ConversationListItem[]> => {
    const response = await api.get('/conversations/', {
      params: { include_archived: includeArchived }
    });
    return response.data;
  },

  // Get a specific conversation
  get: async (conversationId: string): Promise<Conversation> => {
    const response = await api.get(`/conversations/${conversationId}`);
    return response.data;
  },

  // Send a message in a conversation
  sendMessage: async (conversationId: string, question: string): Promise<Conversation> => {
    const response = await api.post(`/conversations/${conversationId}/messages`, {
      question
    });
    return response.data;
  },

  // Update conversation (title, archive status)
  update: async (conversationId: string, data: { title?: string; is_archived?: boolean }): Promise<Conversation> => {
    const response = await api.patch(`/conversations/${conversationId}`, data);
    return response.data;
  },

  // Delete a conversation
  delete: async (conversationId: string): Promise<void> => {
    await api.delete(`/conversations/${conversationId}`);
  },

  // Summarize a conversation
  summarize: async (conversationId: string): Promise<{ summary: string }> => {
    const response = await api.post(`/conversations/${conversationId}/summarize`);
    return response.data;
  }
  ,
  // Upload documents for RAG indexing
  uploadDocuments: async (files: File[]) => {
    const form = new FormData()
    files.forEach((f) => form.append('files', f))
    const response = await api.post('/documents/upload', form, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
    return response.data
  }
  ,
  uploadDocumentsInline: async (files: File[]) => {
    const form = new FormData()
    files.forEach((f) => form.append('files', f))
    const response = await api.post('/documents/upload_inline', form, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
    return response.data
  },
  askWithContext: async (question: string, context: string) => {
    // Using a separator to pack question + context into the existing QuestionRequest shape
    const separator = '__CONTEXT__SEP__'
    const combined = `${question}${separator}${context}`
    const response = await api.post('/ask-with-context', { question: combined })
    return response.data
  }
};

// Legacy API for backward compatibility (non-authenticated)
export const legacyApi = {
  askQuestion: async (question: string) => {
    const response = await api.post('/ask', { question });
    return response.data;
  }
};
