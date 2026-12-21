
import User from "../models/User.js";
import bcrypt from "bcryptjs";

const safeUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  approvalStatus: user.approvalStatus,
  color: user.color,
  profileImage: user.profileImage,
  isActive: user.isActive,
  createdAt: user.createdAt
});

// CREATE SUB-ADMIN
export const createSubAdmin = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, email and password are required."
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters."
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existing = await User.findOne({ email: normalizedEmail });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: "Email already registered."
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: "sub_admin",
      approvalStatus: "approved",
      createdBy: req.user._id
    });

    res.status(201).json({
      success: true,
      message: "Sub-Admin created successfully.",
      user: safeUser(user)
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// GET SUB-ADMINS
export const getSubAdmins = async (req, res) => {
  try {
    const users = await User.find({ role: "sub_admin" })
      .select("-password")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      users: users.map(safeUser)
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// UPDATE SUB-ADMIN
export const updateSubAdmin = async (req, res) => {
  try {
    const { name, email, password, isActive } = req.body;

    const user = await User.findOne({
      _id: req.params.id,
      role: "sub_admin"
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Sub-Admin not found."
      });
    }

    if (email) {
      const normalizedEmail = email.trim().toLowerCase();

      const duplicate = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: user._id }
      });

      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: "Email already registered."
        });
      }

      user.email = normalizedEmail;
    }

    if (name?.trim()) user.name = name.trim();

    if (password) {
      if (password.length < 8) {
        return res.status(400).json({
          success: false,
          message: "Password must contain at least 8 characters."
        });
      }

      user.password = await bcrypt.hash(password, 12);
    }

    if (typeof isActive === "boolean") {
      user.isActive = isActive;
    }

    await user.save();

    res.json({
      success: true,
      message: "Sub-Admin updated successfully.",
      user: safeUser(user)
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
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
export const updateMyProfile = async (req, res) => {
  try {
    const { name, currentPassword, newPassword } = req.body;

    if (name !== undefined) {
      if (!name.trim()) {
        return res.status(400).json({ success: false, message: "Name cannot be empty." });
      }
      req.user.name = name.trim();
    }

    if (req.file) {
      req.user.profileImage = `/uploads/profiles/${req.file.filename}`;
    }

    if (newPassword) {
      if (newPassword.length < 8) {
        return res.status(400).json({ success: false, message: "Password must be at least 8 characters." });
      }
      const fullUser = await User.findById(req.user._id).select("+password");
      if (currentPassword) {
        const match = await bcrypt.compare(currentPassword, fullUser.password);
        if (!match) return res.status(400).json({ success: false, message: "Current password is incorrect." });
      }
      req.user.password = await bcrypt.hash(newPassword, 12);
    }

    await req.user.save();

    res.json({
      success: true,
      message: "Profile updated successfully.",
      user: safeUser(req.user)
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
