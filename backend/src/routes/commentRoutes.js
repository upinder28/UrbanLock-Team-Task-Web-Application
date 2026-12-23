import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { createComment, getComments, updateComment, deleteComment } from "../controllers/commentController.js";

const router = express.Router();
router.use(protect);

router.get("/", getComments);
router.post("/", createComment);
router.patch("/:id", updateComment);
router.delete("/:id", deleteComment);

export default router;
