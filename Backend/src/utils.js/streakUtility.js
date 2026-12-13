import User from "../models/user.js";

const getUtcDateOnly = (value = new Date()) =>
  new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()));

export const updateUserStreak = async (userId) => {
  console.log("[streak] updateUserStreak called", { userId: userId?.toString?.() || userId });
  if (!userId) return null;

  const user = await User.findById(userId);
  if (!user) {
    console.warn("[streak] user not found for streak update");
    return null;
  }

  const today = getUtcDateOnly(new Date());
  const lastActive = user.lastActiveDate ? getUtcDateOnly(new Date(user.lastActiveDate)) : null;
  console.log("[streak] current user streak state", {
    currentStreak: user.currentStreak,
    longestStreak: user.longestStreak,
    lastActiveDate: user.lastActiveDate
  });

  if (!lastActive) {
    user.currentStreak = 1;
    user.longestStreak = Math.max(user.longestStreak || 0, 1);
    user.lastActiveDate = today;
    await user.save();
    console.log("[streak] initialized streak for user", {
      currentStreak: user.currentStreak,
      longestStreak: user.longestStreak,
      lastActiveDate: user.lastActiveDate
    });
    return user;
  }

  const diffDays = Math.floor((today - lastActive) / (1000 * 60 * 60 * 24));
  console.log("[streak] date diff computed", {
    today,
    lastActive,
    diffDays
  });

  if (diffDays === 0) {
    console.log("[streak] same day activity, streak unchanged");
    return user;
  }

  if (diffDays === 1) {
    user.currentStreak = (user.currentStreak || 0) + 1;
  } else {
    user.currentStreak = 1;
  }

  user.longestStreak = Math.max(user.longestStreak || 0, user.currentStreak || 0);
  user.lastActiveDate = today;
  await user.save();
  console.log("[streak] streak saved", {
    currentStreak: user.currentStreak,
    longestStreak: user.longestStreak,
    lastActiveDate: user.lastActiveDate
  });
  return user;
};
