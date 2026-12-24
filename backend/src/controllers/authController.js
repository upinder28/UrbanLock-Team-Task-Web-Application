
import User from "../models/User.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { getIO } from "../socket/index.js";

const createToken = (userId) => {
  return jwt.sign(
    { id: userId },
    process.env.JWT_SECRET,
    { expiresIn: "30d" }
  );
};

const setCookie = (res, token) => {
  res.cookie("urbanlock_token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    maxAge: 30 * 24 * 60 * 60 * 1000
  });
};

const safeUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  approvalStatus: user.approvalStatus,
  color: user.color,
  profileImage: user.profileImage,
  isActive: user.isActive
});

// MEMBER SIGNUP REQUEST
export const signup = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "All fields are required."
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters."
      });
    }

    const existingUser = await User.findOne({
      email: email.toLowerCase()
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email already registered."
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      role: "member",
      approvalStatus: "pending"
    });

    res.status(201).json({
      success: true,
      message: "Signup request submitted. Wait for admin approval.",
      user: safeUser(user)
    });

    // notify admin — save to DB + real-time socket
    try {
      const admin = await User.findOne({ role: "main_admin" });
      if (admin) {
        const { createNotification } = await import("../utils/notify.js");
        await createNotification({
          recipient: admin._id,
          type: "approval",
          title: "New Signup Request",
          message: `${user.name} (${user.email}) has requested to join.`,
          relatedId: user._id
        });
        getIO().to(String(admin._id)).emit("new_signup_request", { name: user.name, email: user.email });
      }
    } catch {}

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// LOGIN
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required."
      });
    }

    const user = await User.findOne({
      email: email.toLowerCase()
    }).select("+password");

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password."
      });
    }

    if (user.approvalStatus === "pending") {
      return res.status(403).json({
        success: false,
        message: "Your signup request is waiting for admin approval."
      });
    }

    if (user.approvalStatus === "rejected") {
      return res.status(403).json({
        success: false,
        message: "Your signup request was rejected."
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "Your account is currently disabled."
      });
    }

    const token = createToken(user._id);
    setCookie(res, token);

    res.json({
      success: true,
      message: "Login successful.",
      token,
      user: safeUser(user)
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// CURRENT LOGGED-IN USER
export const getMe = async (req, res) => {
  res.json({
    success: true,
    user: safeUser(req.user)
  });
};

// LOGOUT
export const logout = (req, res) => {
  res.clearCookie("urbanlock_token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax"
  });

  res.json({
    success: true,
    message: "Logged out successfully."
  });
};

// VIEW SIGNUP REQUESTS (ADMIN)
export const getPendingUsers = async (req, res) => {
  try {
    const users = await User.find({
      approvalStatus: "pending"
    }).select("-password");

    res.json({
      success: true,
      users
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// APPROVE OR REJECT USER (ADMIN)
export const updateUserApproval = async (req, res) => {
  try {
    const { status, role, color } = req.body;

    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid approval status."
      });
    }

    if (role && !["sub_admin", "member"].includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Invalid role."
      });
    }

    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found."
      });
    }

    if (user.role === "main_admin") {
      return res.status(403).json({
        success: false,
        message: "Main Admin cannot be modified here."
      });
    }

    user.approvalStatus = status;

    if (status === "approved") {
      user.role = role || "member";
      if (color) user.color = color;
    }

    await user.save();

    res.json({
      success: true,
      message: `User ${status} successfully.`,
      user: safeUser(user)
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// VIEW ALL USERS (ADMIN)
export const getAllUsers = async (req, res) => {
  try {
    const users = await User.find()
      .select("-password")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      users
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ success: false, message: "Email is required." });

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(404).json({ success: false, message: "No account found with this email." });

    // No email sent — just confirm account exists, frontend will show new password form
    res.json({ success: true, message: "Account found. Set your new password.", name: user.name });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const resetPassword = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: "Email and password are required." });
    }
    if (password.length < 8) {
      return res.status(400).json({ success: false, message: "Password must be at least 8 characters." });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(404).json({ success: false, message: "Account not found." });

    user.password = await bcrypt.hash(password, 12);
    await user.save();

    res.json({ success: true, message: "Password reset successful. You can now login." });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};