import mongoose, { Schema } from "mongoose";

const lectureMessageSchema = new Schema(
  {
    lecture: {
      type: Schema.Types.ObjectId,
      ref: "lecture",
      required: true,
      index: true,
    },
    sender: {
      type: Schema.Types.ObjectId,
      ref: "user",
      required: true,
    },
    senderName: {
      type: String,
      required: true,
      trim: true,
    },
    senderProfilePic: {
      type: String,
      default: "",
    },
    text: {
      type: String,
      required: true,
      trim: true,
      maxLength: 1000,
    },
  },
  { timestamps: true }
);

lectureMessageSchema.index({ lecture: 1, createdAt: 1 });

const LectureMessage = mongoose.model("lectureMessage", lectureMessageSchema);
export default LectureMessage;

