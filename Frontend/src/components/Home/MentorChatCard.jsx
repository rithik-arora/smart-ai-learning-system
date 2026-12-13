import { useState, useRef, useEffect } from "react";
import { Bot, Send, User, Loader } from "lucide-react";
import axiosClient from "../../Utils/axiosClient";

const MentorChatCard = ({ userId }) => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const buttonRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    console.log("Send button clicked!", { input, loading });
    
    const trimmed = input.trim();
    if (!trimmed || loading) {
      console.log("Returning - no input or loading");
      return;
    }

    const userMessage = { role: "user", content: trimmed };
    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setInput("");
    setLoading(true);

    try {
      const { data } = await axiosClient.post("/api/ai/chat", {
        message: trimmed,
        userId: userId || null,
      });

      const aiText = data?.reply || data?.message || "I could not generate a response.";
      setMessages([...nextMessages, { role: "assistant", content: aiText }]);
    } catch (error) {
      console.error("API Error:", error);
      const errorText = error?.response?.data?.message || error.message || "Failed to get mentor response.";
      setMessages([...nextMessages, { role: "assistant", content: errorText }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="group relative bg-black/40 backdrop-blur-sm border border-purple-500/30 rounded-xl p-6 hover:border-purple-400 transition-all duration-500 hover:shadow-[0_0_30px_rgba(128,0,128,0.2)]">
      {/* Remove the absolute div that might block clicks */}
      <div className="relative z-10">
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <Bot size={18} className="text-purple-300" />
          AI Mentor
        </h3>

        <div className="h-52 overflow-y-auto bg-black/60 border border-purple-500/20 rounded-lg p-3 space-y-3">
          {messages.length === 0 ? (
            <p className="text-sm text-purple-300/80">
              Ask for DSA hints, approach guidance, or learning tips.
            </p>
          ) : (
            messages.map((msg, idx) => (
              <div
                key={idx}
                className={`text-sm p-2 rounded-lg border ${
                  msg.role === "user"
                    ? "bg-purple-500/10 border-purple-500/30 text-purple-100"
                    : "bg-black/70 border-purple-500/20 text-gray-200"
                }`}
              >
                <p className="text-xs mb-1 flex items-center gap-1 opacity-80">
                  {msg.role === "user" ? <User size={12} /> : <Bot size={12} />}
                  {msg.role === "user" ? "You" : "Mentor"}
                </p>
                <p className="whitespace-pre-wrap break-words">{msg.content}</p>
              </div>
            ))
          )}
          {loading && (
            <div className="text-sm text-purple-300 flex items-center gap-2">
              <Loader size={14} className="animate-spin" />
              Mentor is thinking...
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="mt-3 flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !loading && input.trim()) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Ask your coding question..."
            className="flex-1 bg-black/60 border border-purple-500/30 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-purple-400 focus:ring-1 focus:ring-purple-500/50 placeholder-purple-300/50"
            disabled={loading}
          />
          <button
            ref={buttonRef}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              e.preventDefault();
              console.log("Button clicked via onClick");
              handleSend();
            }}
            disabled={loading || !input.trim()}
            style={{ 
              cursor: loading || !input.trim() ? 'not-allowed' : 'pointer',
              position: 'relative',
              zIndex: 20
            }}
            className={`px-4 rounded-lg text-sm font-medium transition-all duration-300 ${
              loading || !input.trim()
                ? "bg-purple-500/20 text-purple-300 opacity-50"
                : "bg-gradient-to-r from-purple-600 to-purple-400 text-white hover:from-purple-500 hover:to-purple-300 hover:shadow-[0_0_15px_rgba(128,0,128,0.4)] active:scale-95"
            }`}
          >
            <span className="flex items-center gap-1">
              <Send size={14} />
              Send
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default MentorChatCard;