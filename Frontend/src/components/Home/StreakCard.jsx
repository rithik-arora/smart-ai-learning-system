import { Flame, Trophy } from "lucide-react";

const StreakCard = ({ currentStreak = 0, longestStreak = 0, loading = false }) => {
  return (
    <div className="group relative bg-black/40 backdrop-blur-sm border border-purple-500/30 rounded-xl p-6 hover:border-purple-400 transition-all duration-500 hover:scale-105 hover:shadow-[0_0_30px_rgba(128,0,128,0.2)]">
      <div className="absolute inset-0 bg-gradient-to-r from-purple-500/0 via-purple-500/5 to-purple-500/0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 rounded-xl"></div>
      <div className="relative">
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <Flame size={18} className="text-orange-400" />
          Daily Streak
        </h3>

        {loading ? (
          <p className="text-sm text-purple-300">Loading streak...</p>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-black/60 border border-purple-500/20 rounded-lg p-3">
              <p className="text-xs text-purple-300 mb-1">Current</p>
              <p className="text-xl font-bold text-orange-400">{currentStreak} 🔥</p>
            </div>
            <div className="bg-black/60 border border-purple-500/20 rounded-lg p-3">
              <p className="text-xs text-purple-300 mb-1">Longest</p>
              <p className="text-xl font-bold text-yellow-400 flex items-center gap-1">
                {longestStreak}
                <Trophy size={14} />
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default StreakCard;
