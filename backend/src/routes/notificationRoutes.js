import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { getNotifications, markRead, markAllRead } from "../controllers/notificationController.js";

const router = express.Router();
router.use(protect);

router.get("/", getNotifications);
router.patch("/read-all", markAllRead);
router.patch("/:id/read", markRead);

export default router;
