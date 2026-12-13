import { Bot, Loader, Send, User, X } from "lucide-react";

const ChatPopup = ({
  isOpen,
  onClose,
  messages,
  input,
  onInputChange,
  onSend,
  loading,
}) => {
  return (
    <>
      <div
        className={`fixed inset-0 bg-black/40 z-40 transition-opacity duration-300 ${
          isOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        onClick={onClose}
      />
      <div
        className={`fixed top-0 right-0 h-full w-full sm:w-[420px] bg-black/95 border-l border-purple-500/30 z-50 backdrop-blur-md transform transition-transform duration-300 ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="h-full flex flex-col">
          <div className="p-4 border-b border-purple-500/30 flex items-center justify-between">
            <h3 className="text-white font-semibold flex items-center gap-2">
              <Bot size={18} className="text-purple-300" />
              AI Mentor
            </h3>
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-gray-300 hover:text-white hover:bg-purple-500/20 transition-all"
              aria-label="Close chat"
            >
              <X size={18} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.length === 0 ? (
              <p className="text-sm text-purple-300/80">
                Ask for DSA hints, strategies, or learning guidance.
              </p>
            ) : (
              messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`text-sm p-3 rounded-lg border ${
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
          </div>

          <div className="p-4 border-t border-purple-500/30 flex gap-2">
            <input
              value={input}
              onChange={(e) => onInputChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") onSend();
              }}
              placeholder="Ask your coding question..."
              className="flex-1 bg-black/60 border border-purple-500/30 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-purple-400"
            />
<button
  type="button"
  onClick={(e) => {
    e.preventDefault();
    e.stopPropagation();
    console.log("ChatPopup send button clicked");
    onSend();
  }}
  disabled={loading || !input?.trim()}
  className={`px-4 rounded-lg text-sm font-medium transition-all duration-300 ${
    loading || !input?.trim()
      ? "bg-purple-500/20 text-purple-300 opacity-50"
      : "bg-gradient-to-r from-purple-600 to-purple-400 text-white hover:from-purple-500 hover:to-purple-300 hover:shadow-[0_0_15px_rgba(128,0,128,0.4)] active:scale-95 cursor-pointer"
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
    </>
  );
};

export default ChatPopup;
