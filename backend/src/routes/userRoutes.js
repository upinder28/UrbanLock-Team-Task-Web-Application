import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

import {
  createSubAdmin,
  getSubAdmins,
  updateSubAdmin,
  updateMyProfile,
  updateNotificationPrefs,
  getMembers,
  toggleUserActive,
  updateMember,
  deleteMember
} from "../controllers/userController.js";

import { protect, authorize } from "../middleware/authMiddleware.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();

const uploadDirectory = path.resolve(__dirname, "../../../uploads/profiles");
fs.mkdirSync(uploadDirectory, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => { cb(null, uploadDirectory); },
  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    cb(null, `profile-${req.user._id}-${Date.now()}${extension}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) {
      return cb(new Error("Only JPG, PNG and WEBP images are allowed."));
    }
    cb(null, true);
  }
});

router.use(protect);

router.post("/sub-admins", authorize("main_admin"), createSubAdmin);
router.get("/sub-admins", authorize("main_admin"), getSubAdmins);
router.patch("/sub-admins/:id", authorize("main_admin"), updateSubAdmin);

// All approved users can list members (for task/meeting assignment, teammate viewing)
router.get("/members", getMembers);

router.patch("/:id/toggle-active", authorize("main_admin"), toggleUserActive);
router.patch("/:id/update", authorize("main_admin"), updateMember);
router.delete("/:id", authorize("main_admin"), deleteMember);

router.patch("/profile", upload.single("profileImage"), updateMyProfile);
router.patch("/notification-prefs", updateNotificationPrefs);

export default router;
