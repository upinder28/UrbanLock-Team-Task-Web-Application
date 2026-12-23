import mongoose from "mongoose";

const commentSchema = new mongoose.Schema(
  {
    text: { type: String, required: true, trim: true },
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    task: { type: mongoose.Schema.Types.ObjectId, ref: "Task", default: null },
    meeting: { type: mongoose.Schema.Types.ObjectId, ref: "Meeting", default: null },
    content: { type: mongoose.Schema.Types.ObjectId, ref: "Content", default: null },
    parentComment: { type: mongoose.Schema.Types.ObjectId, ref: "Comment", default: null },
    mentions: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }]
  },
  { timestamps: true }
);

export default mongoose.model("Comment", commentSchema);
