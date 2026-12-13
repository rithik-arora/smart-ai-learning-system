import express from "express";
import userMiddleware from "../middleware/userMiddleware.js";
import { runCode, submitCode } from "../controllers/userSubmmission.js";
import { runCustomTestCase } from "../controllers/customRunController.js";
import { submitLimiter, runLimiter } from "../middleware/rateLimiter.js";

const submitRouter = express.Router();

submitRouter.post("/submit/:id", userMiddleware, submitLimiter, submitCode);
submitRouter.post("/run/:id", userMiddleware, runLimiter, runCode);
submitRouter.post("/custom-run", userMiddleware, runLimiter, runCustomTestCase);

export default submitRouter;
