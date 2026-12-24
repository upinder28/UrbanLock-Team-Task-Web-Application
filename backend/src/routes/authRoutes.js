
import express from "express";

import {
  signup,
  login,
  logout,
  getMe,
  getPendingUsers,
  updateUserApproval,
  getAllUsers,
  forgotPassword,
  resetPassword
} from "../controllers/authController.js";

import {
  protect,
  authorize
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/signup", signup);
router.post("/login", login);
router.post("/logout", logout);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);

router.get("/me", protect, getMe);

router.get(
  "/pending",
  protect,
  authorize("main_admin"),
  getPendingUsers
);

router.patch(
  "/approve/:id",
  protect,
  authorize("main_admin"),
  updateUserApproval
);

router.get(
  "/users",
  protect,
  authorize("main_admin"),
  getAllUsers
);

export default router;
