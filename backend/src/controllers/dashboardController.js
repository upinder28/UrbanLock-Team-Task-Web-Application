import User from "../models/User.js";
import Team from "../models/Team.js";
import Task from "../models/Task.js";
import Meeting from "../models/Meeting.js";
import Activity from "../models/Activity.js";
import Comment from "../models/Comment.js";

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

// View any member's dashboard data (admin/sub_admin + any approved user viewing teammates)
export const getMemberDashboard = async (req, res) => {
  try {
    const targetId = req.params.userId;
    const viewer = req.user;

    // Any approved user can view — but only admins can edit (enforced at frontend + other routes)
    const target = await User.findById(targetId).select("-password");
    if (!target || target.approvalStatus !== "approved") {
      return res.status(404).json({ success: false, message: "Member not found." });
    }

    const now = new Date();
    const taskFilter = { assignedTo: targetId };

    const [
      totalTasks, completedTasks, inProgressTasks, pendingTasks, overdueTasks,
      myTasks, upcomingMeetings, recentActivities, recentComments
    ] = await Promise.all([
      Task.countDocuments(taskFilter),
      Task.countDocuments({ ...taskFilter, status: { $in: ["resolved", "closed"] } }),
      Task.countDocuments({ ...taskFilter, status: "in_progress" }),
      Task.countDocuments({ ...taskFilter, status: { $in: ["open", "assigned", "waiting"] } }),
      Task.countDocuments({ ...taskFilter, status: { $nin: ["resolved", "closed"] }, dueDate: { $lt: now } }),
      Task.find(taskFilter)
        .populate("createdBy", "name")
        .sort({ dueDate: 1 })
        .limit(50),
      Meeting.find({ participants: targetId, date: { $gte: now }, status: "scheduled" })
        .populate("participants", "name email profileImage color")
        .sort({ date: 1 }).limit(10),
      Activity.find({ user: targetId })
        .populate("user", "name email profileImage color")
        .sort({ createdAt: -1 }).limit(20),
      Comment.find({ author: targetId })
        .populate("author", "name email profileImage color")
        .sort({ createdAt: -1 }).limit(10)
    ]);

    res.json({
      success: true,
      member: {
        id: target._id,
        name: target.name,
        email: target.email,
        role: target.role,
        profileImage: target.profileImage,
        color: target.color,
        isActive: target.isActive,
        createdAt: target.createdAt
      },
      stats: { totalTasks, completedTasks, inProgressTasks, pendingTasks, overdueTasks },
      myTasks,
      upcomingMeetings,
      recentActivities,
      recentComments
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get all members overview for admin dashboard
export const getMembersOverview = async (req, res) => {
  try {
    const members = await User.find({
      approvalStatus: "approved",
      isActive: true,
      role: { $ne: "main_admin" }
    }).select("-password").sort({ name: 1 });

    const now = new Date();

    const membersWithStats = await Promise.all(
      members.map(async (m) => {
        const taskFilter = { assignedTo: m._id };
        const [total, completed, inProgress, pending, overdue] = await Promise.all([
          Task.countDocuments(taskFilter),
          Task.countDocuments({ ...taskFilter, status: { $in: ["resolved", "closed"] } }),
          Task.countDocuments({ ...taskFilter, status: "in_progress" }),
          Task.countDocuments({ ...taskFilter, status: { $in: ["open", "assigned", "waiting"] } }),
          Task.countDocuments({ ...taskFilter, status: { $nin: ["resolved", "closed"] }, dueDate: { $lt: now } })
        ]);

        const lastActivity = await Activity.findOne({ user: m._id }).sort({ createdAt: -1 });

        return {
          id: m._id,
          name: m.name,
          email: m.email,
          role: m.role,
          profileImage: m.profileImage,
          color: m.color,
          isActive: m.isActive,
          createdAt: m.createdAt,
          taskStats: { total, completed, inProgress, pending, overdue },
          lastActivity: lastActivity?.createdAt || null,
          workflowStatus: inProgress > 0 ? "In Progress" : pending > 0 ? "Pending" : completed === total && total > 0 ? "Completed" : "No Tasks"
        };
      })
    );

    res.json({ success: true, members: membersWithStats });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
