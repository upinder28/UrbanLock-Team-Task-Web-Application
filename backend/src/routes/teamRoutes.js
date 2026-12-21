import express from "express";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { createTeam, getTeams, getTeam, updateTeam, deleteTeam } from "../controllers/teamController.js";

const router = express.Router();
router.use(protect);

router.get("/", getTeams);
router.get("/:id", getTeam);
router.post("/", authorize("main_admin", "sub_admin"), createTeam);
router.patch("/:id", authorize("main_admin", "sub_admin"), updateTeam);
router.delete("/:id", authorize("main_admin"), deleteTeam);

export default router;
