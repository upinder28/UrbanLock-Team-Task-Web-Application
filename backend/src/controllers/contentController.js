import Content from "../models/Content.js";
import { logActivity } from "../utils/notify.js";

export const uploadContent = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: "File is required." });
    const { title, description, task, team } = req.body;
    if (!title?.trim()) return res.status(400).json({ success: false, message: "Title is required." });

    const content = await Content.create({
      title: title.trim(),
      description: description?.trim() || "",
      fileUrl: `/uploads/content/${req.file.filename}`,
      fileType: req.file.mimetype,
      fileName: req.file.originalname,
      fileSize: req.file.size,
      uploadedBy: req.user._id,
      task: task || null,
      team: team || null
    });

    await logActivity({ user: req.user._id, action: "Uploaded content", entity: "Content", entityId: content._id, detail: content.title });

    const populated = await Content.findById(content._id)
      .populate("uploadedBy", "name email profileImage")
      .populate("task", "title")
      .populate("team", "name");

    res.status(201).json({ success: true, message: "Content uploaded.", content: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getContents = async (req, res) => {
  try {
    const { task, team, search } = req.query;
    const filter = {};
    if (task) filter.task = task;
    if (team) filter.team = team;
    if (search) filter.title = { $regex: search, $options: "i" };

    const contents = await Content.find(filter)
      .populate("uploadedBy", "name email profileImage")
      .populate("task", "title")
      .populate("team", "name")
      .sort({ createdAt: -1 });

    res.json({ success: true, contents });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteContent = async (req, res) => {
  try {
    const content = await Content.findById(req.params.id);
    if (!content) return res.status(404).json({ success: false, message: "Content not found." });

    if (req.user.role === "member" && String(content.uploadedBy) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: "Not authorized." });
    }

    await content.deleteOne();
    res.json({ success: true, message: "Content deleted." });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
