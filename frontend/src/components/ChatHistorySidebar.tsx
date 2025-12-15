import React, { useEffect, useState } from 'react';
import { conversationApi, ConversationListItem } from '../services/api';
import { MessageSquare, Plus, Trash2, Archive } from 'lucide-react';

interface ChatHistorySidebarProps {
  currentConversationId?: string;
  onSelectConversation: (conversationId: string) => void;
  onNewConversation: () => void;
}

export const ChatHistorySidebar: React.FC<ChatHistorySidebarProps> = ({
  currentConversationId,
  onSelectConversation,
  onNewConversation,
}) => {
  const [conversations, setConversations] = useState<ConversationListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadConversations = async () => {
    try {
      setLoading(true);
      const data = await conversationApi.getAll();
      setConversations(data);
      setError(null);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to load conversations');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConversations();
  }, []);

  const handleDelete = async (conversationId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm('Are you sure you want to delete this conversation?')) {
      try {
        await conversationApi.delete(conversationId);
        await loadConversations();
        if (currentConversationId === conversationId) {
          onNewConversation();
        }
      } catch (err) {
        console.error('Failed to delete conversation:', err);
      }
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className="w-64 bg-gray-50 border-r border-gray-200 flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <button
          onClick={onNewConversation}
          className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus size={20} />
          New Chat
        </button>
      </div>

      {/* Conversations List */}
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="p-4 text-center text-gray-500">Loading...</div>
        ) : error ? (
          <div className="p-4 text-center text-red-500">{error}</div>
        ) : conversations.length === 0 ? (
          <div className="p-4 text-center text-gray-500">
            No conversations yet. Start a new chat!
          </div>
        ) : (
          <div className="py-2">
            {conversations.map((conv) => (
              <div
                key={conv._id}
                onClick={() => onSelectConversation(conv._id)}
                className={`mx-2 mb-2 p-3 rounded-lg cursor-pointer transition-colors group ${
                  currentConversationId === conv._id
                    ? 'bg-blue-100 border-blue-300'
                    : 'bg-white hover:bg-gray-100 border-gray-200'
                } border`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <MessageSquare size={16} className="text-gray-500 flex-shrink-0" />
                      <h3 className="font-medium text-sm text-gray-900 truncate">
                        {conv.title}
                      </h3>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      {conv.message_count} messages • {formatDate(conv.updated_at)}
                    </p>
                    {conv.last_message_preview && (
                      <p className="text-xs text-gray-400 mt-1 truncate">
                        {conv.last_message_preview}
                      </p>
                    )}
                  </div>
                  <button
                    onClick={(e) => handleDelete(conv._id, e)}
                    className="opacity-0 group-hover:opacity-100 transition-opacity text-red-500 hover:text-red-700"
                    title="Delete conversation"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
