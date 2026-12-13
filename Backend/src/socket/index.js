import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import User from "../models/user.js";
import Lecture from "../models/lecture.model.js";
import LectureMessage from "../models/lectureMessage.model.js";
import { runCustomCode } from "../services/judge0Service.js";

let ioInstance = null;

// In-memory store for active lecture rooms
// roomWhiteboard: lectureId -> Map<elementId, elementData>
const roomWhiteboards = new Map();
// roomParticipants: lectureId -> Map<socketId, participantData>
const roomParticipants = new Map();

function parseCookies(cookieHeader) {
  if (!cookieHeader) return {};
  return cookieHeader.split(";").reduce((res, item) => {
    const [key, val] = item.trim().split("=");
    if (key && val) {
      res[key] = decodeURIComponent(val);
    }
    return res;
  }, {});
}

export const initSocket = (httpServer) => {
  const io = new Server(httpServer, {
    cors: {
      origin: (origin, callback) => callback(null, true),
      credentials: true,
    },
    pingTimeout: 30000,
    pingInterval: 10000,
  });

  ioInstance = io;

  // Socket authentication middleware (resilient with graceful guest fallback)
  io.use(async (socket, next) => {
    try {
      const cookies = parseCookies(socket.handshake.headers?.cookie);
      const token = socket.handshake.auth?.token || cookies.token;

      if (!token) {
        socket.user = {
          _id: socket.handshake.auth?.userId || `user_${socket.id.slice(0, 8)}`,
          name: socket.handshake.auth?.userName || "Participant",
          email: "",
          role: "user",
          profilePic: "",
        };
        return next();
      }

      try {
        const decoded = jwt.verify(token, process.env.JWT_KEY);
        if (decoded?._id) {
          const user = await User.findById(decoded._id).select(
            "_id firstName lastName emailId role profilePic"
          );
          if (user) {
            socket.user = {
              _id: user._id.toString(),
              name: `${user.firstName || ""} ${user.lastName || ""}`.trim() || "Participant",
              email: user.emailId,
              role: user.role,
              profilePic: user.profilePic || "",
            };
            return next();
          }
        }
      } catch (jwtErr) {
        // Token might be a LiveKit token or expired; continue with auth metadata
      }

      socket.user = {
        _id: socket.handshake.auth?.userId || `user_${socket.id.slice(0, 8)}`,
        name: socket.handshake.auth?.userName || "Participant",
        email: "",
        role: "user",
        profilePic: "",
      };
      next();
    } catch (err) {
      console.warn("Socket auth warning:", err.message);
      socket.user = {
        _id: `user_${socket.id.slice(0, 8)}`,
        name: "Participant",
        email: "",
        role: "user",
        profilePic: "",
      };
      next();
    }
  });

  io.on("connection", (socket) => {
    console.log(`🔌 Socket connected: ${socket.id} (${socket.user?.name})`);

    // Join a lecture room
    socket.on("join-room", async ({ lectureId }) => {
      if (!lectureId) return;

      socket.join(lectureId);
      socket.lectureId = lectureId;

      if (!roomParticipants.has(lectureId)) {
        roomParticipants.set(lectureId, new Map());
      }
      const participantsMap = roomParticipants.get(lectureId);
      participantsMap.set(socket.id, {
        socketId: socket.id,
        user: socket.user,
        joinedAt: new Date(),
      });

      // Hydrate lecture state from DB
      let lectureDoc = null;
      try {
        lectureDoc = await Lecture.findById(lectureId)
          .populate("instructor", "firstName lastName emailId profilePic role")
          .populate("presenter", "firstName lastName emailId profilePic role");
      } catch (dbErr) {
        console.error("Error loading lecture state:", dbErr);
      }

      // Hydrate whiteboard elements if not in memory
      if (!roomWhiteboards.has(lectureId)) {
        const elementMap = new Map();
        if (lectureDoc?.whiteboardElements && Array.isArray(lectureDoc.whiteboardElements)) {
          for (const el of lectureDoc.whiteboardElements) {
            if (el && el.id) {
              elementMap.set(el.id, el);
            }
          }
        }
        roomWhiteboards.set(lectureId, elementMap);
      }

      const currentElements = Array.from(roomWhiteboards.get(lectureId).values());
      const currentParticipants = Array.from(participantsMap.values()).map((p) => ({
        socketId: p.socketId,
        user: p.user,
      }));

      // Send complete room state to the newly joined client
      socket.emit("room-state", {
        lectureId,
        elements: currentElements,
        participants: currentParticipants.map((p) => p.user),
        peerParticipants: currentParticipants.filter((p) => p.socketId !== socket.id),
        participantCount: participantsMap.size,
        instructor: lectureDoc?.instructor || null,
        presenter: lectureDoc?.presenter || lectureDoc?.instructor || null,
        activeTab: lectureDoc?.activeTab || "whiteboard",
        sharedPdf: lectureDoc?.sharedPdf || null,
        ideState: lectureDoc?.ideState || null,
      });

      // Notify others in the room
      socket.to(lectureId).emit("participant-joined", {
        socketId: socket.id,
        user: socket.user,
        participantCount: participantsMap.size,
      });

      console.log(
        `👤 ${socket.user?.name} joined lecture ${lectureId}. Total in room: ${participantsMap.size}`
      );
    });

    // ------------------------------------------------------------------
    // WebRTC Peer-to-Peer Signaling Relays (Mesh Audio / Video)
    // ------------------------------------------------------------------
    socket.on("webrtc:offer", ({ to, offer }) => {
      if (to && offer) {
        io.to(to).emit("webrtc:offer", {
          from: socket.id,
          user: socket.user,
          offer,
        });
      }
    });

    socket.on("webrtc:answer", ({ to, answer }) => {
      if (to && answer) {
        io.to(to).emit("webrtc:answer", {
          from: socket.id,
          answer,
        });
      }
    });

    socket.on("webrtc:ice-candidate", ({ to, candidate }) => {
      if (to && candidate) {
        io.to(to).emit("webrtc:ice-candidate", {
          from: socket.id,
          candidate,
        });
      }
    });

    socket.on("peer:media-state", ({ lectureId, isMicOn, isCamOn, isScreenSharing }) => {
      if (lectureId) {
        socket.to(lectureId).emit("peer:media-state", {
          socketId: socket.id,
          user: socket.user,
          isMicOn,
          isCamOn,
          isScreenSharing,
        });
      }
    });

    // ------------------------------------------------------------------
    // Single Presenter Management
    // ------------------------------------------------------------------
    socket.on("lecture:presenter:assign", async ({ lectureId, presenterId }) => {
      if (!lectureId || !presenterId) return;

      try {
        const lecture = await Lecture.findById(lectureId);
        if (!lecture) return;

        const isHost =
          lecture.instructor?.toString() === socket.user?._id ||
          socket.user?.role === "admin";

        if (!isHost) {
          return socket.emit("error", { message: "Only host can assign presenter" });
        }

        const targetUser = await User.findById(presenterId).select(
          "_id firstName lastName emailId profilePic role"
        );
        if (!targetUser) return;

        // Atomic update preventing dual presenters
        const updated = await Lecture.findOneAndUpdate(
          { _id: lectureId },
          { presenter: targetUser._id },
          { new: true }
        ).populate("presenter", "firstName lastName emailId profilePic role");

        io.to(lectureId).emit("lecture:presenter:changed", {
          presenter: updated.presenter,
          presenterId: updated.presenter?._id,
        });
      } catch (err) {
        console.error("Socket assign presenter error:", err);
      }
    });

    socket.on("lecture:presenter:revoke", async ({ lectureId }) => {
      if (!lectureId) return;

      try {
        const lecture = await Lecture.findById(lectureId);
        if (!lecture) return;

        const isHost =
          lecture.instructor?.toString() === socket.user?._id ||
          socket.user?.role === "admin";

        if (!isHost) {
          return socket.emit("error", { message: "Only host can revoke presenter" });
        }

        const updated = await Lecture.findOneAndUpdate(
          { _id: lectureId },
          { presenter: lecture.instructor },
          { new: true }
        ).populate("presenter", "firstName lastName emailId profilePic role");

        io.to(lectureId).emit("lecture:presenter:changed", {
          presenter: updated.presenter,
          presenterId: updated.presenter?._id,
          revoked: true,
        });
      } catch (err) {
        console.error("Socket revoke presenter error:", err);
      }
    });

    // ------------------------------------------------------------------
    // Active Presentation Tab Sync (Video, Whiteboard, PDF, IDE, Screen)
    // ------------------------------------------------------------------
    socket.on("lecture:tab:change", async ({ lectureId, tab }) => {
      if (!lectureId || !tab) return;

      try {
        await Lecture.findByIdAndUpdate(lectureId, { activeTab: tab });
        io.to(lectureId).emit("lecture:tab:changed", { activeTab: tab });
      } catch (err) {
        console.error("Socket tab change error:", err);
      }
    });

    // ------------------------------------------------------------------
    // PDF Presentation Real-Time Navigation
    // ------------------------------------------------------------------
    socket.on("lecture:pdf:page", async ({ lectureId, page, zoom }) => {
      if (!lectureId) return;

      try {
        const updateFields = {};
        if (page !== undefined) updateFields["sharedPdf.currentPage"] = Number(page);
        if (zoom !== undefined) updateFields["sharedPdf.zoom"] = Number(zoom);

        await Lecture.findByIdAndUpdate(lectureId, updateFields);
        socket.to(lectureId).emit("lecture:pdf:page", {
          currentPage: Number(page),
          zoom: Number(zoom || 1),
        });
      } catch (err) {
        console.error("Socket PDF page update error:", err);
      }
    });

    socket.on("lecture:pdf:stop", async ({ lectureId }) => {
      if (!lectureId) return;

      try {
        await Lecture.findByIdAndUpdate(lectureId, {
          sharedPdf: null,
          activeTab: "whiteboard",
        });
        io.to(lectureId).emit("lecture:pdf:stop");
        io.to(lectureId).emit("lecture:tab:changed", { activeTab: "whiteboard" });
      } catch (err) {
        console.error("Socket PDF stop error:", err);
      }
    });

    // ------------------------------------------------------------------
    // Collaborative Live IDE Sync & Execution
    // ------------------------------------------------------------------
    socket.on("lecture:ide:code", async ({ lectureId, code, language, languageId, stdin }) => {
      if (!lectureId) return;

      // Broadcast changes immediately to attendees
      socket.to(lectureId).emit("lecture:ide:code", {
        code,
        language,
        languageId,
        stdin,
      });

      // Update in database
      try {
        const update = {};
        if (code !== undefined) update["ideState.code"] = code;
        if (language) update["ideState.language"] = language;
        if (languageId) update["ideState.languageId"] = Number(languageId);
        if (stdin !== undefined) update["ideState.stdin"] = stdin;
        await Lecture.findByIdAndUpdate(lectureId, update);
      } catch (err) {
        console.error("Socket IDE code save error:", err);
      }
    });

    socket.on("lecture:ide:run", async ({ lectureId, language_id, source_code, stdin, language }) => {
      if (!lectureId || !source_code) return;

      io.to(lectureId).emit("lecture:ide:running", { isRunning: true });

      let result;
      try {
        result = await runCustomCode({
          language_id: language_id || 63,
          source_code,
          stdin: stdin || "",
        });
      } catch (judgeErr) {
        console.warn("Judge0 socket run warning:", judgeErr.message);
        if (Number(language_id) === 63 || language === "javascript") {
          try {
            const logs = [];
            const customConsole = {
              log: (...args) =>
                logs.push(args.map((a) => (typeof a === "object" ? JSON.stringify(a) : String(a))).join(" ")),
              error: (...args) => logs.push("[ERROR] " + args.join(" ")),
              warn: (...args) => logs.push("[WARN] " + args.join(" ")),
            };
            const fn = new Function("console", source_code);
            fn(customConsole);
            result = {
              stdout: logs.join("\n") || "(No output)",
              stderr: null,
              compile_output: null,
              time: "0.01s",
            };
          } catch (evalErr) {
            result = {
              stdout: null,
              stderr: evalErr.message,
              compile_output: null,
              time: "0.00s",
            };
          }
        } else {
          result = {
            stdout: null,
            stderr: `Execution Service Error: ${judgeErr.message}`,
            compile_output: null,
            time: null,
          };
        }
      }

      const outputStr =
        result.stderr || result.compile_output || result.stdout || "(Program finished with no output)";

      try {
        await Lecture.findByIdAndUpdate(lectureId, {
          "ideState.output": outputStr,
          "ideState.isRunning": false,
          "ideState.code": source_code,
        });
      } catch (dbErr) {
        console.error("Socket IDE output save error:", dbErr);
      }

      io.to(lectureId).emit("lecture:ide:output", {
        result,
        output: outputStr,
        isRunning: false,
      });
    });

    // ------------------------------------------------------------------
    // Whiteboard Incremental Element Updates & Clear
    // ------------------------------------------------------------------
    socket.on("whiteboard:update", ({ lectureId, elements }) => {
      if (!lectureId || !Array.isArray(elements)) return;

      const elementMap = roomWhiteboards.get(lectureId) || new Map();
      roomWhiteboards.set(lectureId, elementMap);

      for (const el of elements) {
        if (!el || !el.id) continue;
        const existing = elementMap.get(el.id);
        if (!existing || (el.version !== undefined && el.version >= (existing.version || 0))) {
          elementMap.set(el.id, el);
        }
      }

      socket.to(lectureId).emit("whiteboard:update", { elements });
    });

    socket.on("whiteboard:clear", async ({ lectureId }) => {
      if (!lectureId) return;

      if (roomWhiteboards.has(lectureId)) {
        roomWhiteboards.get(lectureId).clear();
      }

      socket.to(lectureId).emit("whiteboard:clear");
      socket.emit("whiteboard:clear");

      try {
        await Lecture.findByIdAndUpdate(lectureId, { whiteboardElements: [] });
      } catch (err) {
        console.error("Failed to clear whiteboard in DB:", err);
      }
    });

    // ------------------------------------------------------------------
    // In-Lecture Chat Message (Persisted to MongoDB)
    // ------------------------------------------------------------------
    socket.on("chat:message", async ({ lectureId, text }) => {
      if (!lectureId || !text || typeof text !== "string") return;

      const sanitizedText = text.trim().slice(0, 1000);
      if (!sanitizedText) return;

      const senderId =
        socket.user?._id && !socket.user._id.startsWith("user_")
          ? socket.user._id
          : null;

      let msgDoc = null;
      if (senderId) {
        try {
          msgDoc = await LectureMessage.create({
            lecture: lectureId,
            sender: senderId,
            senderName: socket.user.name || "Participant",
            senderProfilePic: socket.user.profilePic || "",
            text: sanitizedText,
          });
        } catch (dbErr) {
          console.error("Error saving chat message to DB:", dbErr);
        }
      }

      const messageData = {
        id: msgDoc?._id?.toString() || `${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        user: socket.user,
        text: sanitizedText,
        timestamp: msgDoc?.createdAt?.toISOString() || new Date().toISOString(),
      };

      io.to(lectureId).emit("chat:message", messageData);
    });

    // ------------------------------------------------------------------
    // Host Ending the Lecture
    // ------------------------------------------------------------------
    socket.on("lecture:end", async ({ lectureId }) => {
      if (!lectureId) return;

      try {
        const lecture = await Lecture.findById(lectureId);
        if (!lecture) return;

        const isHost = lecture.instructor.toString() === socket.user?._id;
        const isAdmin = socket.user?.role === "admin";

        if (!isHost && !isAdmin) {
          return socket.emit("error", { message: "Only host can end the lecture" });
        }

        const elementMap = roomWhiteboards.get(lectureId);
        const finalElements = elementMap ? Array.from(elementMap.values()) : [];

        lecture.status = "ended";
        lecture.endedAt = new Date();
        lecture.whiteboardElements = finalElements;
        await lecture.save();

        io.to(lectureId).emit("lecture:ended", {
          message: "The lecture has been ended by the host.",
          endedAt: lecture.endedAt,
        });

        roomWhiteboards.delete(lectureId);
        roomParticipants.delete(lectureId);
      } catch (err) {
        console.error("Error ending lecture:", err);
      }
    });

    // ------------------------------------------------------------------
    // Disconnect Handling
    // ------------------------------------------------------------------
    socket.on("disconnect", async () => {
      const lectureId = socket.lectureId;
      if (lectureId && roomParticipants.has(lectureId)) {
        const participantsMap = roomParticipants.get(lectureId);
        participantsMap.delete(socket.id);

        socket.to(lectureId).emit("participant-left", {
          socketId: socket.id,
          user: socket.user,
          participantCount: participantsMap.size,
        });

        // Check if the disconnected user was the active presenter
        try {
          const lecture = await Lecture.findById(lectureId);
          if (
            lecture &&
            lecture.presenter &&
            lecture.presenter.toString() === socket.user?._id
          ) {
            // Revert presenter to instructor if presenter disconnected
            lecture.presenter = lecture.instructor;
            await lecture.save();
            const populated = await Lecture.findById(lectureId).populate(
              "presenter",
              "firstName lastName emailId profilePic role"
            );
            io.to(lectureId).emit("lecture:presenter:changed", {
              presenter: populated.presenter,
              presenterId: populated.presenter?._id,
              disconnected: true,
            });
          }
        } catch (presErr) {
          console.error("Error updating presenter on disconnect:", presErr);
        }

        if (participantsMap.size === 0) {
          const elementMap = roomWhiteboards.get(lectureId);
          if (elementMap && elementMap.size > 0) {
            Lecture.findByIdAndUpdate(lectureId, {
              whiteboardElements: Array.from(elementMap.values()),
            }).catch((e) =>
              console.error("Error saving whiteboard on empty room:", e)
            );
          }
        }
      }
      console.log(`❌ Socket disconnected: ${socket.id}`);
    });
  });

  return io;
};

export const getIO = () => ioInstance;
