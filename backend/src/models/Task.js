import mongoose from "mongoose";

const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: "" },
    team: { type: mongoose.Schema.Types.ObjectId, ref: "Team", default: null },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    priority: {
      type: String,
      enum: ["low", "medium", "high", "urgent"],
      default: "medium"
    },
    status: {
      type: String,
      enum: ["open", "assigned", "in_progress", "waiting", "resolved", "closed"],
      default: "open"
    },
    startDate: { type: Date, default: null },
    dueDate: { type: Date, default: null },
    attachments: [{ type: String }]
  },
  { timestamps: true }
);

export default mongoose.model("Task", taskSchema);
