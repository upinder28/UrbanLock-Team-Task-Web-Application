import Activity from "../models/Activity.js";

export const getActivities = async (req, res) => {
  try {
    const filter = req.user.role === "member" ? { user: req.user._id } : {};
    const activities = await Activity.find(filter)
      .populate("user", "name email profileImage color")
      .sort({ createdAt: -1 })
      .limit(50);
    res.json({ success: true, activities });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
