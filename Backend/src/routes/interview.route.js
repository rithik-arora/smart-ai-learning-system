import express from "express";
import userMiddleware from "../middleware/userMiddleware.js";
import { upload } from "../middleware/multer.js";
import { analyzeResume, finishInterview, generateQuestion, getInterviewReport, getMyInterviews, submitAnswer } from "../controllers/interview.controller.js";

const interviewRouter = express.Router();

interviewRouter.post("/resume", userMiddleware, upload.single("resume"), analyzeResume);
interviewRouter.post("/generate-questions", userMiddleware, generateQuestion);
interviewRouter.post("/submit-answer", userMiddleware, submitAnswer);
interviewRouter.post("/finish", userMiddleware, finishInterview);

interviewRouter.get("/get-interview", userMiddleware, getMyInterviews);
interviewRouter.get("/report/:id", userMiddleware, getInterviewReport);

export default interviewRouter;
