import express from "express";
import userMiddleware from "../middleware/userMiddleware.js";
import adminMiddleware from "../middleware/adminMiddleware.js";
import {
  getAllContests,
  getContest,
  createContest,
  updateContest,
  deleteContest,
  registerForContest,
  getContestProblems,
  getContestLeaderboard,
  getContestSubmissions,
  getMyContests,
  getContestParticipants,
  getContestStats,
  getContestProblem,
  runContestCode,
  submitContestCode,
} from "../controllers/contest.js";

const contestRouter = express.Router();

// Specific user routes (MUST come before /:id)
contestRouter.get("/user/my-contests", userMiddleware, getMyContests);

// Public routes
contestRouter.get("/", getAllContests);
contestRouter.get("/:id", getContest);
contestRouter.get("/:id/leaderboard", getContestLeaderboard);
contestRouter.get("/:id/participants", getContestParticipants);
contestRouter.get("/:id/stats", getContestStats);

// User protected routes
contestRouter.get("/:id/problems", userMiddleware, getContestProblems);
contestRouter.post("/:id/register", userMiddleware, registerForContest);
contestRouter.get("/:contestId/problems/:problemId", userMiddleware, getContestProblem);
contestRouter.post("/:contestId/problems/:problemId/run", userMiddleware, runContestCode);
contestRouter.post("/submit/:contestId/problems/:problemId/submit", userMiddleware, submitContestCode);
contestRouter.get("/:contestId/problems/:problemId/submissions", userMiddleware, getContestSubmissions);

// Admin protected routes
contestRouter.post("/", userMiddleware, adminMiddleware, createContest);
contestRouter.put("/:id", userMiddleware, adminMiddleware, updateContest);
contestRouter.delete("/:id", userMiddleware, adminMiddleware, deleteContest);

export default contestRouter;
