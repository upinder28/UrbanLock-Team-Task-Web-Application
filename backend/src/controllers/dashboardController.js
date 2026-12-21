import User from "../models/User.js";
import Team from "../models/Team.js";
import Task from "../models/Task.js";
import Meeting from "../models/Meeting.js";
import Activity from "../models/Activity.js";

export const getDashboardStats = async (req, res) => {
  try {
    const role = req.user.role;
    const now = new Date();

    if (role === "main_admin") {
      const [totalUsers, totalSubAdmins, totalMembers, pendingApprovals, totalTeams,
        totalTasks, completedTasks, inProgressTasks, pendingTasks,
        upcomingMeetings, recentActivities] = await Promise.all([
        User.countDocuments({ role: { $ne: "main_admin" } }),
        User.countDocuments({ role: "sub_admin" }),
        User.countDocuments({ role: "member" }),
        User.countDocuments({ approvalStatus: "pending" }),
        Team.countDocuments(),
        Task.countDocuments(),
        Task.countDocuments({ status: { $in: ["resolved", "closed"] } }),
        Task.countDocuments({ status: "in_progress" }),
        Task.countDocuments({ status: { $in: ["open", "assigned", "waiting"] } }),
        Meeting.find({ date: { $gte: now }, status: "scheduled" })
          .populate("participants", "name email profileImage color")
          .sort({ date: 1 }).limit(5),
        Activity.find().populate("user", "name email profileImage color").sort({ createdAt: -1 }).limit(10)
      ]);

      return res.json({
        success: true,
        stats: { totalUsers, totalSubAdmins, totalMembers, pendingApprovals, totalTeams, totalTasks, completedTasks, inProgressTasks, pendingTasks },
        upcomingMeetings,
        recentActivities
      });
    }

    if (role === "sub_admin") {
      const myTeams = await Team.find({ $or: [{ subAdmin: req.user._id }, { members: req.user._id }] }).select("_id");
      const teamIds = myTeams.map((t) => t._id);
      const taskFilter = { $or: [{ assignedTo: req.user._id }, { team: { $in: teamIds } }] };

      const [totalTeams, totalTasks, completedTasks, inProgressTasks, pendingTasks, upcomingMeetings, recentActivities] = await Promise.all([
        Team.countDocuments({ $or: [{ subAdmin: req.user._id }, { members: req.user._id }] }),
        Task.countDocuments(taskFilter),
        Task.countDocuments({ ...taskFilter, status: { $in: ["resolved", "closed"] } }),
        Task.countDocuments({ ...taskFilter, status: "in_progress" }),
        Task.countDocuments({ ...taskFilter, status: { $in: ["open", "assigned", "waiting"] } }),
        Meeting.find({ $or: [{ createdBy: req.user._id }, { participants: req.user._id }], date: { $gte: now }, status: "scheduled" })
          .populate("participants", "name email profileImage color")
          .sort({ date: 1 }).limit(5),
        Activity.find({ user: req.user._id }).populate("user", "name email profileImage color").sort({ createdAt: -1 }).limit(10)
      ]);

      return res.json({
        success: true,
        stats: { totalTeams, totalTasks, completedTasks, inProgressTasks, pendingTasks },
        upcomingMeetings,
        recentActivities
      });
    }

    // member
    const taskFilter = { assignedTo: req.user._id };
    const [totalTasks, completedTasks, inProgressTasks, pendingTasks, upcomingMeetings, recentActivities, myTasks] = await Promise.all([
      Task.countDocuments(taskFilter),
      Task.countDocuments({ ...taskFilter, status: { $in: ["resolved", "closed"] } }),
      Task.countDocuments({ ...taskFilter, status: "in_progress" }),
      Task.countDocuments({ ...taskFilter, status: { $in: ["open", "assigned", "waiting"] } }),
      Meeting.find({ participants: req.user._id, date: { $gte: now }, status: "scheduled" })
        .populate("participants", "name email profileImage color")
        .sort({ date: 1 }).limit(5),
      Activity.find({ user: req.user._id }).populate("user", "name email profileImage color").sort({ createdAt: -1 }).limit(10),
      Task.find(taskFilter).sort({ dueDate: 1 }).limit(10)
    ]);

    res.json({
      success: true,
      stats: { totalTasks, completedTasks, inProgressTasks, pendingTasks },
      upcomingMeetings,
      recentActivities,
      myTasks
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
