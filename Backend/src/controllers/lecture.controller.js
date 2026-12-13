import Lecture from "../models/lecture.model.js";
import LectureMessage from "../models/lectureMessage.model.js";
import User from "../models/user.js";
import { generateLiveKitToken, getLiveKitUrl } from "../services/liveKitService.js";
import { runCustomCode } from "../services/judge0Service.js";
import { getIO } from "../socket/index.js";

// Helper to check if user is host or admin
const isUserHostOrAdmin = (lecture, user) => {
  if (!lecture || !user) return false;
  if (user.role === "admin") return true;
  const instructorId = lecture.instructor?._id || lecture.instructor;
  return instructorId && instructorId.toString() === user._id.toString();
};

// Helper to check if user is presenter, host, or admin
const isUserPresenterOrHost = (lecture, user) => {
  if (!lecture || !user) return false;
  if (isUserHostOrAdmin(lecture, user)) return true;
  const presenterId = lecture.presenter?._id || lecture.presenter;
  return presenterId && presenterId.toString() === user._id.toString();
};

// Create a new lecture
export const createLecture = async (req, res) => {
  try {
    const { title, description, scheduledStartTime, maxParticipants } = req.body;

    if (!title || title.trim().length < 3) {
      return res.status(400).json({
        success: false,
        message: "Title must be at least 3 characters long",
      });
    }

    const lecture = await Lecture.create({
      title: title.trim(),
      description: description?.trim() || "",
      instructor: req.user._id,
      presenter: req.user._id, // Initial presenter is creator
      scheduledStartTime: scheduledStartTime ? new Date(scheduledStartTime) : null,
      maxParticipants: maxParticipants ? Number(maxParticipants) : 100,
      status: scheduledStartTime && new Date(scheduledStartTime) > new Date() ? "scheduled" : "live",
      activeTab: "whiteboard",
    });

    const populatedLecture = await Lecture.findById(lecture._id)
      .populate("instructor", "firstName lastName emailId profilePic role")
      .populate("presenter", "firstName lastName emailId profilePic role");

    return res.status(201).json({
      success: true,
      message: "Lecture created successfully",
      lecture: populatedLecture,
    });
  } catch (error) {
    console.error("Create lecture error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to create lecture",
    });
  }
};

// Get list of lectures (active, scheduled, past)
export const getLectures = async (req, res) => {
  try {
    const { status } = req.query;
    const filter = {};
    if (status) {
      filter.status = status;
    }

    const lectures = await Lecture.find(filter)
      .populate("instructor", "firstName lastName emailId profilePic role")
      .populate("presenter", "firstName lastName emailId profilePic role")
      .sort({ createdAt: -1 })
      .limit(50);

    return res.status(200).json({
      success: true,
      lectures,
    });
  } catch (error) {
    console.error("Get lectures error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch lectures",
    });
  }
};

// Get lecture by ID
export const getLectureById = async (req, res) => {
  try {
    const { id } = req.params;

    const lecture = await Lecture.findById(id)
      .populate("instructor", "firstName lastName emailId profilePic role")
      .populate("presenter", "firstName lastName emailId profilePic role");

    if (!lecture) {
      return res.status(404).json({
        success: false,
        message: "Lecture not found",
      });
    }

    // Default presenter to instructor if not set
    if (!lecture.presenter && lecture.instructor) {
      lecture.presenter = lecture.instructor;
    }

    const isHost = isUserHostOrAdmin(lecture, req.user);
    const isPresenter = isUserPresenterOrHost(lecture, req.user);

    return res.status(200).json({
      success: true,
      lecture,
      isHost,
      isPresenter,
    });
  } catch (error) {
    console.error("Get lecture by id error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch lecture details",
    });
  }
};

// Generate LiveKit Access Token for joining
export const getJoinToken = async (req, res) => {
  try {
    const { id } = req.params;

    const lecture = await Lecture.findById(id)
      .populate("instructor", "firstName lastName emailId profilePic role")
      .populate("presenter", "firstName lastName emailId profilePic role");

    if (!lecture) {
      return res.status(404).json({
        success: false,
        message: "Lecture not found",
      });
    }

    if (lecture.status === "ended") {
      return res.status(400).json({
        success: false,
        message: "This lecture has already ended",
      });
    }

    // Auto-update scheduled to live when host joins
    if (lecture.status === "scheduled") {
      lecture.status = "live";
      lecture.startedAt = new Date();
      await lecture.save();
    }

    const isHost = isUserHostOrAdmin(lecture, req.user);
    const isPresenter =
      (lecture.presenter && lecture.presenter._id.toString() === req.user._id.toString()) ||
      (!lecture.presenter && isHost);

    const participantName =
      `${req.user.firstName || ""} ${req.user.lastName || ""}`.trim() ||
      req.user.emailId ||
      "Participant";

    const token = await generateLiveKitToken({
      roomName: lecture._id.toString(),
      participantIdentity: req.user._id.toString(),
      participantName,
      isHost,
    });

    const liveKitUrl = getLiveKitUrl();

    return res.status(200).json({
      success: true,
      token,
      serverUrl: liveKitUrl,
      isHost,
      isPresenter,
      lecture: {
        _id: lecture._id,
        title: lecture.title,
        description: lecture.description,
        instructor: lecture.instructor,
        presenter: lecture.presenter || lecture.instructor,
        activeTab: lecture.activeTab || "whiteboard",
        sharedPdf: lecture.sharedPdf || null,
        ideState: lecture.ideState || null,
        status: lecture.status,
      },
    });
  } catch (error) {
    console.error("Get join token error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to generate lecture access token",
    });
  }
};

// End a lecture (host or admin only)
export const endLecture = async (req, res) => {
  try {
    const { id } = req.params;

    const lecture = await Lecture.findById(id);
    if (!lecture) {
      return res.status(404).json({
        success: false,
        message: "Lecture not found",
      });
    }

    if (!isUserHostOrAdmin(lecture, req.user)) {
      return res.status(403).json({
        success: false,
        message: "Only the instructor or admin can end this lecture",
      });
    }

    lecture.status = "ended";
    lecture.endedAt = new Date();
    await lecture.save();

    // Broadcast over Socket.IO if active
    const io = getIO();
    if (io) {
      io.to(id).emit("lecture:ended", {
        message: "The lecture has been ended by the host.",
        endedAt: lecture.endedAt,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Lecture ended successfully",
      lecture,
    });
  } catch (error) {
    console.error("End lecture error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to end lecture",
    });
  }
};

// ----------------------------------------------------------------------
// SINGLE PRESENTER MANAGEMENT (Atomic update preventing race conditions)
// ----------------------------------------------------------------------

export const assignPresenter = async (req, res) => {
  try {
    const { id } = req.params;
    const { presenterId } = req.body;

    if (!presenterId) {
      return res.status(400).json({
        success: false,
        message: "Target presenter ID is required",
      });
    }

    const lecture = await Lecture.findById(id);
    if (!lecture) {
      return res.status(404).json({ success: false, message: "Lecture not found" });
    }

    if (!isUserHostOrAdmin(lecture, req.user)) {
      return res.status(403).json({
        success: false,
        message: "Only the lecture host can assign a presenter",
      });
    }

    const targetUser = await User.findById(presenterId).select(
      "_id firstName lastName emailId profilePic role"
    );
    if (!targetUser) {
      return res.status(404).json({ success: false, message: "Presenter user not found" });
    }

    // Atomic update preventing simultaneous conflicting presenters
    const updatedLecture = await Lecture.findOneAndUpdate(
      { _id: id },
      { presenter: targetUser._id },
      { new: true }
    )
      .populate("instructor", "firstName lastName emailId profilePic role")
      .populate("presenter", "firstName lastName emailId profilePic role");

    const io = getIO();
    if (io) {
      io.to(id).emit("lecture:presenter:changed", {
        presenter: updatedLecture.presenter,
        presenterId: updatedLecture.presenter?._id,
        assignedBy: req.user._id,
      });
    }

    return res.status(200).json({
      success: true,
      message: `${targetUser.firstName || "User"} is now the active presenter`,
      presenter: updatedLecture.presenter,
    });
  } catch (error) {
    console.error("Assign presenter error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to assign presenter",
    });
  }
};

export const revokePresenter = async (req, res) => {
  try {
    const { id } = req.params;

    const lecture = await Lecture.findById(id);
    if (!lecture) {
      return res.status(404).json({ success: false, message: "Lecture not found" });
    }

    if (!isUserHostOrAdmin(lecture, req.user)) {
      return res.status(403).json({
        success: false,
        message: "Only the lecture host can revoke presenter status",
      });
    }

    // Revoke and reset back to instructor
    const updatedLecture = await Lecture.findOneAndUpdate(
      { _id: id },
      { presenter: lecture.instructor },
      { new: true }
    )
      .populate("instructor", "firstName lastName emailId profilePic role")
      .populate("presenter", "firstName lastName emailId profilePic role");

    const io = getIO();
    if (io) {
      io.to(id).emit("lecture:presenter:changed", {
        presenter: updatedLecture.presenter,
        presenterId: updatedLecture.presenter?._id,
        revoked: true,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Presenter status reverted to host",
      presenter: updatedLecture.presenter,
    });
  } catch (error) {
    console.error("Revoke presenter error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to revoke presenter",
    });
  }
};

// ----------------------------------------------------------------------
// CLASSROOM CONTENT SWITCHING
// ----------------------------------------------------------------------

export const changeActiveTab = async (req, res) => {
  try {
    const { id } = req.params;
    const { tab } = req.body;

    const validTabs = ["video", "whiteboard", "pdf", "ide", "screen"];
    if (!validTabs.includes(tab)) {
      return res.status(400).json({ success: false, message: "Invalid presentation tab" });
    }

    const lecture = await Lecture.findById(id);
    if (!lecture) {
      return res.status(404).json({ success: false, message: "Lecture not found" });
    }

    if (!isUserPresenterOrHost(lecture, req.user)) {
      return res.status(403).json({
        success: false,
        message: "Only the active presenter or host can switch presentation mode",
      });
    }

    lecture.activeTab = tab;
    await lecture.save();

    const io = getIO();
    if (io) {
      io.to(id).emit("lecture:tab:changed", { activeTab: tab });
    }

    return res.status(200).json({
      success: true,
      activeTab: tab,
    });
  } catch (error) {
    console.error("Change tab error:", error);
    return res.status(500).json({ success: false, message: "Failed to switch tab" });
  }
};

// ----------------------------------------------------------------------
// PDF PRESENTATION
// ----------------------------------------------------------------------

export const uploadPdf = async (req, res) => {
  try {
    const { id } = req.params;

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload a valid PDF document",
      });
    }

    const lecture = await Lecture.findById(id);
    if (!lecture) {
      return res.status(404).json({ success: false, message: "Lecture not found" });
    }

    if (!isUserPresenterOrHost(lecture, req.user)) {
      return res.status(403).json({
        success: false,
        message: "Only the active presenter can share a PDF presentation",
      });
    }

    const relativeUrl = `/uploads/${req.file.filename}`;
    const totalPages = req.body.totalPages ? Number(req.body.totalPages) : 1;

    lecture.sharedPdf = {
      url: relativeUrl,
      originalName: req.file.originalname,
      totalPages: totalPages > 0 ? totalPages : 1,
      currentPage: 1,
      zoom: 1,
      uploadedBy: req.user._id,
    };
    lecture.activeTab = "pdf";
    await lecture.save();

    const io = getIO();
    if (io) {
      io.to(id).emit("lecture:pdf:shared", { sharedPdf: lecture.sharedPdf });
      io.to(id).emit("lecture:tab:changed", { activeTab: "pdf" });
    }

    return res.status(200).json({
      success: true,
      message: "PDF uploaded and shared",
      sharedPdf: lecture.sharedPdf,
    });
  } catch (error) {
    console.error("Upload PDF error:", error);
    return res.status(500).json({ success: false, message: "Failed to share PDF" });
  }
};

export const updatePdfPage = async (req, res) => {
  try {
    const { id } = req.params;
    const { page, zoom } = req.body;

    const lecture = await Lecture.findById(id);
    if (!lecture) {
      return res.status(404).json({ success: false, message: "Lecture not found" });
    }

    if (!isUserPresenterOrHost(lecture, req.user)) {
      return res.status(403).json({
        success: false,
        message: "Only the active presenter can navigate the presentation",
      });
    }

    if (!lecture.sharedPdf) {
      return res.status(400).json({ success: false, message: "No PDF is currently shared" });
    }

    if (page !== undefined) lecture.sharedPdf.currentPage = Number(page);
    if (zoom !== undefined) lecture.sharedPdf.zoom = Number(zoom);
    await lecture.save();

    const io = getIO();
    if (io) {
      io.to(id).emit("lecture:pdf:page", {
        currentPage: lecture.sharedPdf.currentPage,
        zoom: lecture.sharedPdf.zoom,
      });
    }

    return res.status(200).json({
      success: true,
      currentPage: lecture.sharedPdf.currentPage,
      zoom: lecture.sharedPdf.zoom,
    });
  } catch (error) {
    console.error("Update PDF page error:", error);
    return res.status(500).json({ success: false, message: "Failed to update PDF page" });
  }
};

export const stopPdfSharing = async (req, res) => {
  try {
    const { id } = req.params;

    const lecture = await Lecture.findById(id);
    if (!lecture) {
      return res.status(404).json({ success: false, message: "Lecture not found" });
    }

    if (!isUserPresenterOrHost(lecture, req.user)) {
      return res.status(403).json({
        success: false,
        message: "Only the active presenter can stop PDF sharing",
      });
    }

    lecture.sharedPdf = null;
    lecture.activeTab = "whiteboard";
    await lecture.save();

    const io = getIO();
    if (io) {
      io.to(id).emit("lecture:pdf:stop");
      io.to(id).emit("lecture:tab:changed", { activeTab: "whiteboard" });
    }

    return res.status(200).json({
      success: true,
      message: "PDF presentation stopped",
    });
  } catch (error) {
    console.error("Stop PDF error:", error);
    return res.status(500).json({ success: false, message: "Failed to stop PDF" });
  }
};

// ----------------------------------------------------------------------
// PERSISTENT CLASSROOM CHAT
// ----------------------------------------------------------------------

export const getLectureChat = async (req, res) => {
  try {
    const { id } = req.params;

    const messages = await LectureMessage.find({ lecture: id })
      .sort({ createdAt: 1 })
      .limit(100);

    return res.status(200).json({
      success: true,
      messages: messages.map((m) => ({
        id: m._id,
        user: {
          _id: m.sender,
          name: m.senderName,
          profilePic: m.senderProfilePic,
        },
        text: m.text,
        timestamp: m.createdAt,
      })),
    });
  } catch (error) {
    console.error("Get lecture chat error:", error);
    return res.status(500).json({ success: false, message: "Failed to load chat history" });
  }
};

export const postLectureChat = async (req, res) => {
  try {
    const { id } = req.params;
    const { text } = req.body;

    if (!text || typeof text !== "string" || !text.trim()) {
      return res.status(400).json({ success: false, message: "Message text is required" });
    }

    const sanitizedText = text.trim().slice(0, 1000);
    const senderName =
      `${req.user.firstName || ""} ${req.user.lastName || ""}`.trim() ||
      req.user.emailId ||
      "Participant";

    const msg = await LectureMessage.create({
      lecture: id,
      sender: req.user._id,
      senderName,
      senderProfilePic: req.user.profilePic || "",
      text: sanitizedText,
    });

    const messageData = {
      id: msg._id,
      user: {
        _id: req.user._id,
        name: senderName,
        profilePic: req.user.profilePic || "",
      },
      text: sanitizedText,
      timestamp: msg.createdAt,
    };

    const io = getIO();
    if (io) {
      io.to(id).emit("chat:message", messageData);
    }

    return res.status(201).json({
      success: true,
      message: messageData,
    });
  } catch (error) {
    console.error("Post chat error:", error);
    return res.status(500).json({ success: false, message: "Failed to send chat message" });
  }
};

// ----------------------------------------------------------------------
// LIVE COLLABORATIVE MONACO IDE & EXECUTION
// ----------------------------------------------------------------------

export const runIdeCode = async (req, res) => {
  try {
    const { id } = req.params;
    const { language_id, source_code, stdin, language } = req.body;

    if (!source_code) {
      return res.status(400).json({ success: false, message: "Source code is required" });
    }

    const lecture = await Lecture.findById(id);
    if (!lecture) {
      return res.status(404).json({ success: false, message: "Lecture not found" });
    }

    if (!isUserPresenterOrHost(lecture, req.user)) {
      return res.status(403).json({
        success: false,
        message: "Only the active presenter or host can execute code for the classroom",
      });
    }

    const io = getIO();
    if (io) {
      io.to(id).emit("lecture:ide:running", { isRunning: true });
    }

    let executionResult;
    try {
      executionResult = await runCustomCode({
        language_id: language_id || 63,
        source_code,
        stdin: stdin || "",
      });
    } catch (judgeErr) {
      console.warn("Judge0 external execution error, using sandbox fallback:", judgeErr.message);
      // Resilient fallback for JavaScript if Judge0 API key is unconfigured or rate limited
      if (Number(language_id) === 63 || language === "javascript") {
        try {
          const logs = [];
          const customConsole = {
            log: (...args) => logs.push(args.map((a) => (typeof a === "object" ? JSON.stringify(a) : String(a))).join(" ")),
            error: (...args) => logs.push("[ERROR] " + args.join(" ")),
            warn: (...args) => logs.push("[WARN] " + args.join(" ")),
          };
          const fn = new Function("console", source_code);
          fn(customConsole);
          executionResult = {
            stdout: logs.join("\n") || "(No output)",
            stderr: null,
            compile_output: null,
            time: "0.01s",
          };
        } catch (evalErr) {
          executionResult = {
            stdout: null,
            stderr: evalErr.message,
            compile_output: null,
            time: "0.00s",
          };
        }
      } else {
        executionResult = {
          stdout: null,
          stderr: `Execution Service Error: ${judgeErr.message}`,
          compile_output: null,
          time: null,
        };
      }
    }

    const outputStr =
      executionResult.stderr ||
      executionResult.compile_output ||
      executionResult.stdout ||
      "(Program exited with no output)";

    // Update lecture ideState in DB
    lecture.ideState = {
      language: language || "javascript",
      languageId: Number(language_id) || 63,
      code: source_code,
      stdin: stdin || "",
      output: outputStr,
      isRunning: false,
    };
    await lecture.save();

    if (io) {
      io.to(id).emit("lecture:ide:output", {
        result: executionResult,
        output: outputStr,
        isRunning: false,
      });
    }

    return res.status(200).json({
      success: true,
      result: executionResult,
      output: outputStr,
    });
  } catch (error) {
    console.error("Run IDE code error:", error);
    const io = getIO();
    if (io) {
      io.to(req.params.id).emit("lecture:ide:output", {
        result: { stderr: error.message },
        output: `Error: ${error.message}`,
        isRunning: false,
      });
    }
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const updateIdeState = async (req, res) => {
  try {
    const { id } = req.params;
    const { code, language, languageId, stdin } = req.body;

    const lecture = await Lecture.findById(id);
    if (!lecture) {
      return res.status(404).json({ success: false, message: "Lecture not found" });
    }

    if (!isUserPresenterOrHost(lecture, req.user)) {
      return res.status(403).json({
        success: false,
        message: "Only the active presenter can edit the classroom IDE code",
      });
    }

    if (code !== undefined) lecture.ideState.code = code;
    if (language) lecture.ideState.language = language;
    if (languageId) lecture.ideState.languageId = Number(languageId);
    if (stdin !== undefined) lecture.ideState.stdin = stdin;

    await lecture.save();

    const io = getIO();
    if (io) {
      io.to(id).emit("lecture:ide:code", {
        code: lecture.ideState.code,
        language: lecture.ideState.language,
        languageId: lecture.ideState.languageId,
        stdin: lecture.ideState.stdin,
      });
    }

    return res.status(200).json({
      success: true,
      ideState: lecture.ideState,
    });
  } catch (error) {
    console.error("Update IDE state error:", error);
    return res.status(500).json({ success: false, message: "Failed to update code state" });
  }
};
