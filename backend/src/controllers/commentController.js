import Comment from "../models/Comment.js";
import User from "../models/User.js";
import { createNotification, logActivity } from "../utils/notify.js";

const populateComment = (query) =>
  query
    .populate("author", "name email profileImage color")
    .populate("parentComment")
    .populate("mentions", "name email");

export const createComment = async (req, res) => {
  try {
    const { text, task, content, meeting, parentComment, mentions } = req.body;
    if (!text?.trim()) return res.status(400).json({ success: false, message: "Comment text is required." });

    const comment = await Comment.create({
      text: text.trim(),
      author: req.user._id,
      task: task || null,
      content: content || null,
      meeting: meeting || null,
      parentComment: parentComment || null,
      mentions: mentions || []
    });

    if (mentions?.length) {
      await Promise.all(
        mentions
          .filter((m) => String(m) !== String(req.user._id))
          .map((m) =>
            createNotification({
              recipient: m,
              type: "mention",
              title: "You were mentioned",
              message: `${req.user.name} mentioned you in a comment.`,
              relatedId: comment._id
            })
          )
      );
    }

    if (req.user.role === "member") {
      const admin = await User.findOne({ role: "main_admin" });
      if (admin) {
        await createNotification({
          recipient: admin._id,
          type: "comment",
          title: "New Discussion Post",
          message: `${req.user.name} posted a comment.`,
          relatedId: comment._id
        });
      }
    }

    await logActivity({ user: req.user._id, action: "Added comment", entity: "Comment", entityId: comment._id });

    const populated = await populateComment(Comment.findById(comment._id));
    res.status(201).json({ success: true, message: "Comment added.", comment: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getComments = async (req, res) => {
  try {
    const { task, content, meeting } = req.query;
    const filter = {};
    if (task) filter.task = task;
    if (content) filter.content = content;
    if (meeting) filter.meeting = meeting;

    const comments = await populateComment(Comment.find(filter).sort({ createdAt: 1 }));
    res.json({ success: true, comments });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateComment = async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) return res.status(404).json({ success: false, message: "Comment not found." });

    if (String(comment.author) !== String(req.user._id) && req.user.role === "member") {
      return res.status(403).json({ success: false, message: "Not authorized." });
    }

    const { text } = req.body;
    if (!text?.trim()) return res.status(400).json({ success: false, message: "Comment text is required." });
    comment.text = text.trim();
    await comment.save();

    const populated = await populateComment(Comment.findById(comment._id));
    res.json({ success: true, message: "Comment updated.", comment: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteComment = async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) return res.status(404).json({ success: false, message: "Comment not found." });

    if (String(comment.author) !== String(req.user._id) && req.user.role === "member") {
      return res.status(403).json({ success: false, message: "Not authorized." });
    }

    await comment.deleteOne();
    res.json({ success: true, message: "Comment deleted." });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
