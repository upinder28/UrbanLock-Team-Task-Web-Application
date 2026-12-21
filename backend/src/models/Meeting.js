import mongoose from "mongoose";

const actionItemSchema = new mongoose.Schema({
  description: { type: String, required: true },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  dueDate: { type: Date, default: null },
  done: { type: Boolean, default: false }
});

const meetingSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: "" },
    date: { type: Date, required: true },
    location: { type: String, trim: true, default: "" },
    meetingLink: { type: String, trim: true, default: "" },
    participants: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    team: { type: mongoose.Schema.Types.ObjectId, ref: "Team", default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    status: {
      type: String,
      enum: ["scheduled", "completed", "cancelled"],
      default: "scheduled"
    },
    minutes: {
      discussion: { type: String, default: "" },
      decisions: { type: String, default: "" },
      actionItems: [actionItemSchema]
    }
  },
  { timestamps: true }
);

export default mongoose.model("Meeting", meetingSchema);
