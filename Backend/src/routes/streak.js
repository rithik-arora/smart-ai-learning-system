import express from "express";
import userMiddleware from "../middleware/userMiddleware.js";
import { getMyStreak } from "../controllers/streakController.js";

const streakRouter = express.Router();

streakRouter.get("/me", userMiddleware, getMyStreak);

export default streakRouter;
