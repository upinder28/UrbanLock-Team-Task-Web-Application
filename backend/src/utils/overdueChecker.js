import Task from "../models/Task.js";
import User from "../models/User.js";
import Notification from "../models/Notification.js";
import { createNotification } from "./notify.js";

export const checkOverdueTasks = async () => {
  try {
    const now = new Date();

    // find tasks that are overdue and not yet completed
    const overdueTasks = await Task.find({
      dueDate: { $lt: now },
      status: { $nin: ["resolved", "closed"] },
      assignedTo: { $ne: null }
    }).populate("assignedTo", "name email");

    if (overdueTasks.length === 0) return;

    const admin = await User.findOne({ role: "main_admin" });
    if (!admin) return;

    for (const task of overdueTasks) {
      // avoid duplicate overdue notifications — check if one sent in last 24h
      const existing = await Notification.findOne({
        recipient: admin._id,
        type: "task_updated",
        relatedId: task._id,
        title: "Overdue Task",
        createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
      });

      if (!existing) {
        await createNotification({
          recipient: admin._id,
          type: "task_updated",
          title: "Overdue Task",
          message: `"${task.title}" assigned to ${task.assignedTo?.name} is overdue.`,
          relatedId: task._id
        });
      }
    }
  } catch (err) {
    console.error("Overdue checker error:", err.message);
  }
};
