import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    type: {
      type: String,
      enum: ["task_assigned", "task_updated", "comment", "reply", "mention", "meeting", "approval", "team_update"],
      required: true
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    isRead: { type: Boolean, default: false },
    link: { type: String, default: "" },
    relatedId: { type: mongoose.Schema.Types.ObjectId, default: null }
  },
  { timestamps: true }
);

export default mongoose.model("Notification", notificationSchema);
