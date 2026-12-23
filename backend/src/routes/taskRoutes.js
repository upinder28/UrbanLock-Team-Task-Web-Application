import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { createTask, getTasks, getTask, updateTask, deleteTask, getTaskStats, bulkAssignTask } from "../controllers/taskController.js";

const router = express.Router();
router.use(protect);

router.get("/stats", getTaskStats);
router.get("/", getTasks);
router.get("/:id", getTask);
router.post("/", createTask);
router.post("/bulk-assign", bulkAssignTask);
router.patch("/:id", updateTask);
router.delete("/:id", deleteTask);

export default router;
