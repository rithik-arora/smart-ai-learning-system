import { useState, useEffect, useRef } from 'react';
import axiosClient from '../../Utils/axiosClient';
import { X, Send, MessageSquare, Loader2 } from 'lucide-react';

const LectureChat = ({ lectureId, socket, currentUser, onClose, onNewMessage }) => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loadingHistory, setLoadingHistory] = useState(true);
  const messagesEndRef = useRef(null);

  // Fetch initial chat history
  useEffect(() => {
    let isMounted = true;
    const fetchChatHistory = async () => {
      try {
        setLoadingHistory(true);
        const res = await axiosClient.get(`/api/lectures/${lectureId}/chat`);
        if (isMounted && res.data?.success && Array.isArray(res.data.messages)) {
          setMessages(res.data.messages);
        }
      } catch (err) {
        console.error('Failed to load chat history:', err);
      } finally {
        if (isMounted) setLoadingHistory(false);
      }
    };

    if (lectureId) {
      fetchChatHistory();
    }

    return () => {
      isMounted = false;
    };
  }, [lectureId]);

  // Socket listener for new incoming chat messages
  useEffect(() => {
    if (!socket) return;

    const handleMessage = (msg) => {
      setMessages((prev) => {
        // Prevent duplicate message if already added
        if (prev.some((m) => m.id === msg.id)) return prev;
        return [...prev, msg];
      });

      if (onNewMessage) {
        onNewMessage(msg);
      }
    };

    socket.on('chat:message', handleMessage);

    return () => {
      socket.off('chat:message', handleMessage);
    };
  }, [socket, onNewMessage]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e) => {
    if (e) e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;

    setInput('');

    // Emit via socket for instant broadcast
    if (socket && socket.connected) {
      socket.emit('chat:message', {
        lectureId,
        text: trimmed,
      });
    } else {
      // HTTP fallback
      try {
        const res = await axiosClient.post(`/api/lectures/${lectureId}/chat`, {
          text: trimmed,
        });
        if (res.data?.success && res.data.message) {
          setMessages((prev) => [...prev, res.data.message]);
        }
      } catch (err) {
        console.error('Failed to send chat message:', err);
      }
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="w-80 sm:w-96 h-full bg-slate-900/95 border-l border-purple-900/40 backdrop-blur-xl flex flex-col z-30 shadow-2xl">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-purple-900/40">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-purple-400" />
          <h3 className="text-white font-semibold text-sm">Classroom Chat</h3>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded-lg text-purple-400 hover:text-white hover:bg-purple-800/30 transition"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-thin scrollbar-thumb-purple-800">
        {loadingHistory ? (
          <div className="flex flex-col items-center justify-center h-full text-purple-400 gap-2">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span className="text-xs">Loading chat history...</span>
          </div>
        ) : messages.length === 0 ? (
          <div className="text-center text-purple-400/60 text-xs py-8">
            No messages yet. Ask a question or share ideas!
          </div>
        ) : (
          messages.map((m) => {
            const senderId = m.user?._id || m.user?.id;
            const myId = currentUser?._id || currentUser?.id;
            const isMe = senderId === myId || (m.user?.email && m.user.email === currentUser?.email);

            return (
              <div
                key={m.id || m._id}
                className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
              >
                <div className="flex items-center gap-1 text-[10px] text-purple-300/70 mb-1 px-1">
                  <span>{isMe ? 'You' : m.user?.name || 'Participant'}</span>
                  {m.timestamp && (
                    <span className="text-purple-400/50">
                      • {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  )}
                </div>
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs sm:text-sm break-words shadow-md whitespace-pre-wrap ${
                    isMe
                      ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-br-none'
                      : 'bg-slate-800/90 text-slate-100 border border-purple-800/30 rounded-bl-none'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Box */}
      <div className="p-3 border-t border-purple-900/40 bg-slate-950/60">
        <div className="flex items-end gap-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a message... (Enter to send, Shift+Enter for new line)"
            rows={2}
            className="flex-1 bg-slate-800/80 border border-purple-800/40 rounded-xl px-3 py-2 text-xs sm:text-sm text-white placeholder-purple-400/50 focus:outline-none focus:border-purple-500 resize-none"
          />
          <button
            onClick={() => handleSend()}
            disabled={!input.trim()}
            className="p-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white disabled:opacity-40 transition shadow-md shadow-purple-600/30 flex-shrink-0"
            title="Send Message"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default LectureChat;
