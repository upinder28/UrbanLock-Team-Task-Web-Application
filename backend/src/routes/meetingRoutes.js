import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { createMeeting, getMeetings, getMeeting, updateMeeting, deleteMeeting } from "../controllers/meetingController.js";

const router = express.Router();
router.use(protect);

router.get("/", getMeetings);
router.get("/:id", getMeeting);
router.post("/", createMeeting);
router.patch("/:id", updateMeeting);
router.delete("/:id", deleteMeeting);

export default router;
