import User from "../models/user.js";

export const getMyStreak = async (req, res) => {
  try {
    const userId = req.user?._id;
    console.log("[streakController] getMyStreak called", { userId: userId?.toString?.() || null });
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const user = await User.findById(userId).select("currentStreak longestStreak lastActiveDate");
    if (!user) {
      console.warn("[streakController] user not found", { userId: userId?.toString?.() || userId });
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    console.log("[streakController] streak data fetched", {
      currentStreak: user.currentStreak,
      longestStreak: user.longestStreak,
      lastActiveDate: user.lastActiveDate
    });

    return res.status(200).json({
      success: true,
      currentStreak: user.currentStreak || 0,
      longestStreak: user.longestStreak || 0,
      lastActiveDate: user.lastActiveDate || null,
    });
  } catch (error) {
    console.error("getMyStreak error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch streak",
    });
  }
};
