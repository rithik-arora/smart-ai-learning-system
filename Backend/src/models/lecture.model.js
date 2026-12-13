import mongoose, { Schema } from "mongoose";

const lectureSchema = new Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    minLength: 3,
    maxLength: 100,
  },
  description: {
    type: String,
    default: "",
    maxLength: 500,
  },
  instructor: {
    type: Schema.Types.ObjectId,
    ref: "user",
    required: true,
  },
  status: {
    type: String,
    enum: ["scheduled", "live", "ended"],
    default: "live",
  },
  scheduledStartTime: {
    type: Date,
    default: null,
  },
  startedAt: {
    type: Date,
    default: Date.now,
  },
  endedAt: {
    type: Date,
    default: null,
  },
  maxParticipants: {
    type: Number,
    default: 100,
  },
  presenter: {
    type: Schema.Types.ObjectId,
    ref: "user",
    default: null,
  },
  activeTab: {
    type: String,
    enum: ["video", "whiteboard", "pdf", "ide", "screen"],
    default: "whiteboard",
  },
  sharedPdf: {
    url: { type: String, default: null },
    originalName: { type: String, default: null },
    totalPages: { type: Number, default: 1 },
    currentPage: { type: Number, default: 1 },
    zoom: { type: Number, default: 1 },
    uploadedBy: { type: Schema.Types.ObjectId, ref: "user", default: null },
  },
  ideState: {
    language: { type: String, default: "javascript" },
    languageId: { type: Number, default: 63 },
    code: {
      type: String,
      default: '// Interactive Classroom Live IDE\nconsole.log("Hello from live code session!");\n',
    },
    stdin: { type: String, default: "" },
    output: { type: String, default: "" },
    isRunning: { type: Boolean, default: false },
  },
  whiteboardElements: {
    type: Array,
    default: [],
  },
}, { timestamps: true });

lectureSchema.index({ status: 1, createdAt: -1 });
lectureSchema.index({ instructor: 1 });

const Lecture = mongoose.model("lecture", lectureSchema);
export default Lecture;

