import express from "express";
import userMiddleware from "../middleware/userMiddleware.js";
import { mentorChat } from "../controllers/mentorChatController.js";

const mentorChatRouter = express.Router();

mentorChatRouter.post("/chat", userMiddleware, mentorChat);

export default mentorChatRouter;
