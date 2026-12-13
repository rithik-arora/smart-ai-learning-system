import mongoose from "mongoose";
import { GoogleGenerativeAI } from "@google/generative-ai";
import Chat from "../models/chat.js";

const mentorSystemPrompt =
  "You are a coding mentor helping users with DSA, problem solving, and learning guidance.";

export const mentorChat = async (req, res) => {
  try {
    const { message, userId } = req.body || {};
    const resolvedUserId = userId || req.user?._id?.toString();
    console.log("[mentorChat] Incoming request", {
      bodyUserId: userId,
      authUserId: req.user?._id?.toString(),
      hasMessage: !!message?.trim(),
    });

    if (!message?.trim() || !resolvedUserId) {
      return res.status(400).json({
        success: false,
        message: "message and userId are required",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(resolvedUserId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid userId",
      });
    }

    if (!process.env.GEMINI_API_KEY) {
      console.error("[mentorChat] GEMINI_API_KEY is missing");
      return res.status(500).json({
        success: false,
        message: "AI service is not configured",
      });
    }

    const existingChat = await Chat.findOne({ userId: resolvedUserId });
    const history = (existingChat?.messages || [])
      .slice(-10)
      .map((m) => `${m.role}: ${m.content}`)
      .join("\n");
    console.log("[mentorChat] Loaded history messages:", existingChat?.messages?.length || 0);

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
      systemInstruction: mentorSystemPrompt,
    });

    const prompt = history
      ? `Conversation so far:\n${history}\n\nUser: ${message}`
      : `User: ${message}`;

    const result = await model.generateContent(prompt);
    const aiResponse = result?.response?.text?.() || "I could not generate a response right now.";
    console.log("[mentorChat] AI response generated", { responseLength: aiResponse.length });

    const updatedChat = await Chat.findOneAndUpdate(
      { userId: resolvedUserId },
      {
        $push: {
          messages: {
            $each: [
              { role: "user", content: message },
              { role: "assistant", content: aiResponse },
            ],
            $slice: -50,
          },
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    console.log("[mentorChat] Chat persisted", { totalMessages: updatedChat?.messages?.length || 0 });

    return res.status(200).json({
      success: true,
      reply: aiResponse,
      messages: updatedChat.messages,
    });
  } catch (error) {
    console.error("[mentorChat] error:", {
      message: error.message,
      stack: error.stack,
      status: error.status,
    });
    return res.status(500).json({
      success: false,
      message: "Failed to process mentor chat",
    });
  }
};
