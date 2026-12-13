import { MessageCircle } from "lucide-react";

const ChatFloatingButton = ({ onClick }) => {
  return (
    <button
      onClick={onClick}
      className="fixed bottom-6 right-6 z-50 rounded-full p-4 bg-gradient-to-r from-purple-600 to-purple-400 text-white shadow-[0_0_25px_rgba(128,0,128,0.45)] hover:from-purple-500 hover:to-purple-300 transition-all duration-300 hover:scale-105"
      aria-label="Open AI Mentor Chat"
    >
      <MessageCircle size={22} />
    </button>
  );
};

export default ChatFloatingButton;
