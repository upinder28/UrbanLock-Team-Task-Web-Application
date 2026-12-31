import Task from "../models/Task.js";
import User from "../models/User.js";
import Notification from "../models/Notification.js";
import { createNotification } from "./notify.js";
import { sendEmail } from "./emailNotify.js";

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

    // --- Deadline reminder: tasks due tomorrow ---
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStart = new Date(tomorrow.setHours(0, 0, 0, 0));
    const tomorrowEnd = new Date(tomorrow.setHours(23, 59, 59, 999));

    const dueTomorrow = await Task.find({
      dueDate: { $gte: tomorrowStart, $lte: tomorrowEnd },
      status: { $nin: ["resolved", "closed"] },
      assignedTo: { $ne: null }
    }).populate("assignedTo", "name email");

    for (const task of dueTomorrow) {
      if (!task.assignedTo?.email) continue;
      // avoid duplicate reminder in last 20h
      const existing = await Notification.findOne({
        recipient: task.assignedTo._id,
        type: "task_assigned",
        relatedId: task._id,
        title: "Task Due Tomorrow",
        createdAt: { $gte: new Date(Date.now() - 20 * 60 * 60 * 1000) }
      });
      if (!existing) {
        await createNotification({
          recipient: task.assignedTo._id,
          type: "task_assigned",
          title: "Task Due Tomorrow",
          message: `"${task.title}" is due tomorrow!`,
          relatedId: task._id
        });
        await sendEmail({
          to: task.assignedTo.email,
          subject: `⏰ Task Due Tomorrow: ${task.title}`,
          html: `
            <div style="font-family:Arial,sans-serif;max-width:500px;margin:auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden">
              <div style="background:#1e3a5f;padding:24px;text-align:center">
                <h2 style="color:white;margin:0">🔒 UrbanLock</h2>
              </div>
              <div style="padding:24px">
                <p>Hi <strong>${task.assignedTo.name}</strong>,</p>
                <p>Reminder: your task is due <strong>tomorrow</strong>.</p>
                <div style="background:#fff7ed;border-left:4px solid #f97316;padding:16px;border-radius:8px;margin:16px 0">
                  <p style="margin:0;font-size:18px;font-weight:700;color:#1e3a5f">${task.title}</p>
                  <p style="margin:4px 0 0;color:#64748b;font-size:13px">Due: ${new Date(task.dueDate).toDateString()}</p>
                </div>
                <a href="${process.env.FRONTEND_URL || "https://urban-lock-team-task-web-applicatio.vercel.app"}/tasks" style="display:inline-block;background:#f97316;color:white;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600">View Task</a>
              </div>
              <div style="background:#f8fafc;padding:16px;text-align:center;font-size:12px;color:#94a3b8">UrbanLock — Enterprise Team Management</div>
            </div>
          `
        });
      }
    }
  } catch (err) {
    console.error("Overdue checker error:", err.message);
  }
};

// --- Daily summary email to admin (call once per day) ---
export const sendDailySummary = async () => {
  try {
    const admin = await User.findOne({ role: "main_admin" });
    if (!admin?.email) return;

    const now = new Date();
    const todayStart = new Date(now.setHours(0, 0, 0, 0));

    const [totalTasks, pendingTasks, completedToday, overdueCount, totalMembers] = await Promise.all([
      Task.countDocuments(),
      Task.countDocuments({ status: { $nin: ["resolved", "closed"] } }),
      Task.countDocuments({ status: { $in: ["resolved", "closed"] }, updatedAt: { $gte: todayStart } }),
      Task.countDocuments({ dueDate: { $lt: now }, status: { $nin: ["resolved", "closed"] } }),
      User.countDocuments({ role: "member", approvalStatus: "approved", isActive: true })
    ]);

    await sendEmail({
      to: admin.email,
      subject: `📊 UrbanLock Daily Summary — ${new Date().toDateString()}`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:500px;margin:auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden">
          <div style="background:#1e3a5f;padding:24px;text-align:center">
            <h2 style="color:white;margin:0">🔒 UrbanLock</h2>
            <p style="color:#94a3b8;margin:4px 0 0;font-size:14px">Daily Summary — ${new Date().toDateString()}</p>
          </div>
          <div style="padding:24px">
            <p>Hi <strong>${admin.name}</strong>, here's today's snapshot:</p>
            <table style="width:100%;border-collapse:collapse;margin-top:16px">
              <tr style="background:#f0f7ff">
                <td style="padding:12px;border-radius:8px 0 0 8px;font-weight:600;color:#1e3a5f">Total Tasks</td>
                <td style="padding:12px;text-align:right;font-size:20px;font-weight:700;color:#3B82F6">${totalTasks}</td>
              </tr>
              <tr>
                <td style="padding:12px;font-weight:600;color:#1e3a5f">Pending Tasks</td>
                <td style="padding:12px;text-align:right;font-size:20px;font-weight:700;color:#f97316">${pendingTasks}</td>
              </tr>
              <tr style="background:#f0fff4">
                <td style="padding:12px;border-radius:8px 0 0 8px;font-weight:600;color:#1e3a5f">Completed Today</td>
                <td style="padding:12px;text-align:right;font-size:20px;font-weight:700;color:#22c55e">${completedToday}</td>
              </tr>
              <tr>
                <td style="padding:12px;font-weight:600;color:#1e3a5f">Overdue Tasks</td>
                <td style="padding:12px;text-align:right;font-size:20px;font-weight:700;color:#ef4444">${overdueCount}</td>
              </tr>
              <tr style="background:#f0f7ff">
                <td style="padding:12px;border-radius:8px 0 0 8px;font-weight:600;color:#1e3a5f">Active Members</td>
                <td style="padding:12px;text-align:right;font-size:20px;font-weight:700;color:#8b5cf6">${totalMembers}</td>
              </tr>
            </table>
            <a href="${process.env.FRONTEND_URL || "https://urban-lock-team-task-web-applicatio.vercel.app"}/dashboard" style="display:inline-block;margin-top:20px;background:#1e3a5f;color:white;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600">Open Dashboard</a>
          </div>
          <div style="background:#f8fafc;padding:16px;text-align:center;font-size:12px;color:#94a3b8">UrbanLock — Enterprise Team Management</div>
        </div>
      `
    });
  } catch (err) {
    console.error("Daily summary error:", err.message);
  }
};
