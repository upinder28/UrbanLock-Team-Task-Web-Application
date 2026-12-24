import User from "../models/User.js";
import Task from "../models/Task.js";
import bcrypt from "bcryptjs";
import { sendEmail } from "../utils/emailNotify.js";

const safeUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  approvalStatus: user.approvalStatus,
  color: user.color,
  profileImage: user.profileImage,
  isActive: user.isActive,
  notificationPrefs: user.notificationPrefs,
  createdAt: user.createdAt
});

// CREATE SUB-ADMIN
export const createSubAdmin = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({ success: false, message: "Name, email and password are required." });
    }
    if (password.length < 8) {
      return res.status(400).json({ success: false, message: "Password must contain at least 8 characters." });
    }
    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) return res.status(409).json({ success: false, message: "Email already registered." });

    const hashedPassword = await bcrypt.hash(password, 12);
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: "sub_admin",
      approvalStatus: "approved",
      createdBy: req.user._id
    });

    res.status(201).json({ success: true, message: "Sub-Admin created successfully.", user: safeUser(user) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET SUB-ADMINS
export const getSubAdmins = async (req, res) => {
  try {
    const users = await User.find({ role: "sub_admin" }).select("-password").sort({ createdAt: -1 });
    res.json({ success: true, users: users.map(safeUser) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// UPDATE SUB-ADMIN
export const updateSubAdmin = async (req, res) => {
  try {
    const { name, email, password, isActive } = req.body;
    const user = await User.findOne({ _id: req.params.id, role: "sub_admin" });
    if (!user) return res.status(404).json({ success: false, message: "Sub-Admin not found." });

    if (email) {
      const normalizedEmail = email.trim().toLowerCase();
      const duplicate = await User.findOne({ email: normalizedEmail, _id: { $ne: user._id } });
      if (duplicate) return res.status(409).json({ success: false, message: "Email already registered." });
      user.email = normalizedEmail;
    }
    if (name?.trim()) user.name = name.trim();
    if (password) {
      if (password.length < 8) return res.status(400).json({ success: false, message: "Password must contain at least 8 characters." });
      user.password = await bcrypt.hash(password, 12);
    }
    if (typeof isActive === "boolean") user.isActive = isActive;

    await user.save();
    res.json({ success: true, message: "Sub-Admin updated successfully.", user: safeUser(user) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET ALL APPROVED MEMBERS (for task/meeting assignment)
export const getMembers = async (req, res) => {
  try {
    const users = await User.find({ approvalStatus: "approved", role: { $ne: "main_admin" } })
      .select("-password")
      .sort({ name: 1 });
    res.json({ success: true, users: users.map(safeUser) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// TOGGLE ANY USER ACTIVE STATUS (admin only)
export const toggleUserActive = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: "User not found." });
    if (user.role === "main_admin") return res.status(403).json({ success: false, message: "Cannot modify Main Admin." });
    user.isActive = !user.isActive;
    await user.save();
    res.json({ success: true, message: "User status updated.", user: safeUser(user) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ADMIN: UPDATE ANY MEMBER
export const updateMember = async (req, res) => {
  try {
    const { name, email, role, isActive, color } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: "User not found." });
    if (user.role === "main_admin") return res.status(403).json({ success: false, message: "Cannot modify Main Admin." });

    if (email) {
      const normalizedEmail = email.trim().toLowerCase();
      const duplicate = await User.findOne({ email: normalizedEmail, _id: { $ne: user._id } });
      if (duplicate) return res.status(409).json({ success: false, message: "Email already registered." });
      user.email = normalizedEmail;
    }
    if (name?.trim()) user.name = name.trim();
    if (role && ["sub_admin", "member"].includes(role)) user.role = role;
    if (typeof isActive === "boolean") user.isActive = isActive;
    if (color) user.color = color;

    await user.save();
    res.json({ success: true, message: "Member updated.", user: safeUser(user) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ADMIN: DELETE ANY MEMBER
export const deleteMember = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: "User not found." });
    if (user.role === "main_admin") return res.status(403).json({ success: false, message: "Cannot delete Main Admin." });

    // Unassign their tasks instead of deleting
    await Task.updateMany({ assignedTo: user._id }, { $set: { assignedTo: null, status: "open" } });
    await user.deleteOne();

    res.json({ success: true, message: "Member deleted." });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateNotificationPrefs = async (req, res) => {
  try {
    const { taskAssigned, taskCompleted, meetingScheduled, commentAdded, overdueTask } = req.body;
    const prefs = {};
    if (typeof taskAssigned === "boolean") prefs["notificationPrefs.taskAssigned"] = taskAssigned;
    if (typeof taskCompleted === "boolean") prefs["notificationPrefs.taskCompleted"] = taskCompleted;
    if (typeof meetingScheduled === "boolean") prefs["notificationPrefs.meetingScheduled"] = meetingScheduled;
    if (typeof commentAdded === "boolean") prefs["notificationPrefs.commentAdded"] = commentAdded;
    if (typeof overdueTask === "boolean") prefs["notificationPrefs.overdueTask"] = overdueTask;

    const user = await User.findByIdAndUpdate(req.user._id, { $set: prefs }, { new: true }).select("-password");
    res.json({ success: true, message: "Preferences saved.", notificationPrefs: user.notificationPrefs });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateMyProfile = async (req, res) => {
  try {
    const { name, currentPassword, newPassword } = req.body;
    if (name !== undefined) {
      if (!name.trim()) return res.status(400).json({ success: false, message: "Name cannot be empty." });
      req.user.name = name.trim();
    }
    if (req.file) req.user.profileImage = `/uploads/profiles/${req.file.filename}`;
    if (req.body.removePhoto === "true" || req.body.removePhoto === true) req.user.profileImage = null;
    if (newPassword) {
      if (newPassword.length < 8) return res.status(400).json({ success: false, message: "Password must be at least 8 characters." });
      const fullUser = await User.findById(req.user._id).select("+password");
      if (currentPassword) {
        const match = await bcrypt.compare(currentPassword, fullUser.password);
        if (!match) return res.status(400).json({ success: false, message: "Current password is incorrect." });
      }
      req.user.password = await bcrypt.hash(newPassword, 12);
      // Email: password changed
      await sendEmail({
        to: req.user.email,
        subject: "🔒 Password Changed — UrbanLock",
        html: `
          <div style="font-family:Arial,sans-serif;max-width:500px;margin:auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden">
            <div style="background:#1e3a5f;padding:24px;text-align:center">
              <h2 style="color:white;margin:0">🔒 UrbanLock</h2>
            </div>
            <div style="padding:24px">
              <p>Hi <strong>${req.user.name}</strong>,</p>
              <p>Your password was just changed successfully.</p>
              <p style="color:#ef4444">If you did not do this, contact your admin immediately.</p>
            </div>
            <div style="background:#f8fafc;padding:16px;text-align:center;font-size:12px;color:#94a3b8">UrbanLock — Enterprise Team Management</div>
          </div>
        `
      });
    }
    await req.user.save();
    res.json({ success: true, message: "Profile updated successfully.", user: safeUser(req.user) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
