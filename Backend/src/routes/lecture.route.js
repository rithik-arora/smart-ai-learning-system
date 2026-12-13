import express from "express";
import userMiddleware from "../middleware/userMiddleware.js";
import { uploadPdfFile } from "../middleware/multer.js";
import {
  createLecture,
  getLectures,
  getLectureById,
  getJoinToken,
  endLecture,
  assignPresenter,
  revokePresenter,
  changeActiveTab,
  uploadPdf,
  updatePdfPage,
  stopPdfSharing,
  getLectureChat,
  postLectureChat,
  runIdeCode,
  updateIdeState,
} from "../controllers/lecture.controller.js";

const router = express.Router();

// General lecture endpoints
router.get("/", userMiddleware, getLectures);
router.post("/create", userMiddleware, createLecture);
router.get("/:id", userMiddleware, getLectureById);
router.get("/:id/token", userMiddleware, getJoinToken);
router.post("/:id/end", userMiddleware, endLecture);

// Presenter management
router.post("/:id/presenter/assign", userMiddleware, assignPresenter);
router.post("/:id/presenter/revoke", userMiddleware, revokePresenter);

// Mode switching
router.post("/:id/tab", userMiddleware, changeActiveTab);

// PDF sharing
router.post("/:id/pdf", userMiddleware, uploadPdfFile.single("pdf"), uploadPdf);
router.post("/:id/pdf/page", userMiddleware, updatePdfPage);
router.post("/:id/pdf/stop", userMiddleware, stopPdfSharing);

// Persistent chat
router.get("/:id/chat", userMiddleware, getLectureChat);
router.post("/:id/chat", userMiddleware, postLectureChat);

// Live IDE & Execution
router.post("/:id/ide/run", userMiddleware, runIdeCode);
router.post("/:id/ide/state", userMiddleware, updateIdeState);

export default router;
