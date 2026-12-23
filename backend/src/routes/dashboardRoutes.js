import express from "express";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { getDashboardStats, getMemberDashboard, getMembersOverview } from "../controllers/dashboardController.js";

const router = express.Router();
router.use(protect);

router.get("/", getDashboardStats);
// Any approved user can view member dashboards (read-only for members, editable for admins)
router.get("/members-overview", authorize("main_admin", "sub_admin"), getMembersOverview);
router.get("/member/:userId", getMemberDashboard);

export default router;
