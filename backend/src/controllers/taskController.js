import Task from "../models/Task.js";
import Team from "../models/Team.js";
import User from "../models/User.js";
import { createNotification, logActivity } from "../utils/notify.js";
import { getIO } from "../socket/index.js";

const emitTaskEvent = (event, payload) => { try { getIO().emit(event, payload); } catch {} };

const populateTask = (query) =>
  query
    .populate("assignedTo", "name email profileImage color")
    .populate("createdBy", "name email")
    .populate("team", "name");

export const createTask = async (req, res) => {
  try {
    const { title, description, team, assignedTo, priority, status, startDate, dueDate } = req.body;
    if (!title?.trim()) return res.status(400).json({ success: false, message: "Task title is required." });

    const task = await Task.create({
      title: title.trim(),
      description: description?.trim() || "",
      team: team || null,
      assignedTo: assignedTo || null,
      createdBy: req.user._id,
      priority: priority || "medium",
      status: status || (assignedTo ? "assigned" : "open"),
      startDate: startDate || null,
      dueDate: dueDate || null
    });

    if (assignedTo && String(assignedTo) !== String(req.user._id)) {
      await createNotification({
        recipient: assignedTo,
        type: "task_assigned",
        title: "New Task Assigned",
        message: `You have been assigned: ${task.title}`,
        relatedId: task._id
      });
    }

    await logActivity({ user: req.user._id, action: "Created task", entity: "Task", entityId: task._id, detail: task.title });

    const populated = await populateTask(Task.findById(task._id));
    emitTaskEvent("task_created", populated);
    res.status(201).json({ success: true, message: "Task created.", task: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getTasks = async (req, res) => {
  try {
    const { status, priority, team, search, page = 1, limit = 50 } = req.query;
    let filter = {};

    if (req.user.role === "member") {
      filter.assignedTo = req.user._id;
    } else if (req.user.role === "sub_admin") {
      const myTeams = await Team.find({ $or: [{ subAdmin: req.user._id }, { members: req.user._id }] }).select("_id");
      const teamIds = myTeams.map((t) => t._id);
      filter.$or = [{ assignedTo: req.user._id }, { team: { $in: teamIds } }, { createdBy: req.user._id }];
    }

    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (team) filter.team = team;
    if (search) filter.title = { $regex: search, $options: "i" };

    const skip = (Number(page) - 1) * Number(limit);
    const [tasks, total] = await Promise.all([
      populateTask(Task.find(filter).sort({ createdAt: -1 }).skip(skip).limit(Number(limit))),
      Task.countDocuments(filter)
    ]);

    res.json({ success: true, tasks, total, page: Number(page), pages: Math.ceil(total / Number(limit)) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getTask = async (req, res) => {
  try {
    const task = await populateTask(Task.findById(req.params.id));
    if (!task) return res.status(404).json({ success: false, message: "Task not found." });
    res.json({ success: true, task });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ success: false, message: "Task not found." });

    if (req.user.role === "member") {
      if (String(task.assignedTo) !== String(req.user._id)) {
        return res.status(403).json({ success: false, message: "Not authorized." });
      }
      const allowed = ["status"];
      Object.keys(req.body).forEach((k) => { if (allowed.includes(k)) task[k] = req.body[k]; });
    } else {
      const { title, description, team, assignedTo, priority, status, startDate, dueDate } = req.body;
      if (title?.trim()) task.title = title.trim();
      if (description !== undefined) task.description = description.trim();
      if (team !== undefined) task.team = team || null;
      if (priority) task.priority = priority;
      if (status) task.status = status;
      if (startDate !== undefined) task.startDate = startDate || null;
      if (dueDate !== undefined) task.dueDate = dueDate || null;

      if (assignedTo !== undefined && String(assignedTo) !== String(task.assignedTo)) {
        task.assignedTo = assignedTo || null;
        if (assignedTo) {
          await createNotification({
            recipient: assignedTo,
            type: "task_assigned",
            title: "Task Assigned",
            message: `You have been assigned: ${task.title}`,
            relatedId: task._id
          });
        }
      }
    }

    await task.save();
    await logActivity({ user: req.user._id, action: "Updated task", entity: "Task", entityId: task._id, detail: task.title });

    const populated = await populateTask(Task.findById(task._id));
    emitTaskEvent("task_updated", populated);
    res.json({ success: true, message: "Task updated.", task: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteTask = async (req, res) => {
  try {
    if (req.user.role === "member") {
      return res.status(403).json({ success: false, message: "Not authorized to delete tasks." });
    }
    const task = await Task.findByIdAndDelete(req.params.id);
    if (!task) return res.status(404).json({ success: false, message: "Task not found." });
    await logActivity({ user: req.user._id, action: "Deleted task", entity: "Task", entityId: task._id, detail: task.title });
    emitTaskEvent("task_deleted", { _id: req.params.id });
    res.json({ success: true, message: "Task deleted." });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getTaskStats = async (req, res) => {
  try {
    let filter = {};
    if (req.user.role === "member") filter.assignedTo = req.user._id;

    const [total, open, assigned, in_progress, waiting, resolved, closed] = await Promise.all([
      Task.countDocuments(filter),
      Task.countDocuments({ ...filter, status: "open" }),
      Task.countDocuments({ ...filter, status: "assigned" }),
      Task.countDocuments({ ...filter, status: "in_progress" }),
      Task.countDocuments({ ...filter, status: "waiting" }),
      Task.countDocuments({ ...filter, status: "resolved" }),
      Task.countDocuments({ ...filter, status: "closed" })
    ]);

    res.json({ success: true, stats: { total, open, assigned, in_progress, waiting, resolved, closed } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
