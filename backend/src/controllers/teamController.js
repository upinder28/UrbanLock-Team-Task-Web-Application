import Team from "../models/Team.js";
import User from "../models/User.js";
import { logActivity } from "../utils/notify.js";

const populateTeam = (query) =>
  query
    .populate("subAdmin", "name email profileImage color")
    .populate("members", "name email profileImage color")
    .populate("createdBy", "name email");

export const createTeam = async (req, res) => {
  try {
    const { name, description, subAdmin, members } = req.body;
    if (!name?.trim()) return res.status(400).json({ success: false, message: "Team name is required." });

    const team = await Team.create({
      name: name.trim(),
      description: description?.trim() || "",
      subAdmin: subAdmin || null,
      members: members || [],
      createdBy: req.user._id
    });

    await logActivity({ user: req.user._id, action: "Created team", entity: "Team", entityId: team._id, detail: team.name });

    const populated = await populateTeam(Team.findById(team._id));
    res.status(201).json({ success: true, message: "Team created.", team: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getTeams = async (req, res) => {
  try {
    let filter = {};
    if (req.user.role === "sub_admin") {
      filter = { $or: [{ subAdmin: req.user._id }, { members: req.user._id }] };
    } else if (req.user.role === "member") {
      filter = { members: req.user._id };
    }

    const teams = await populateTeam(Team.find(filter).sort({ createdAt: -1 }));
    res.json({ success: true, teams });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getTeam = async (req, res) => {
  try {
    const team = await populateTeam(Team.findById(req.params.id));
    if (!team) return res.status(404).json({ success: false, message: "Team not found." });
    res.json({ success: true, team });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateTeam = async (req, res) => {
  try {
    const { name, description, subAdmin, members, isActive } = req.body;
    const team = await Team.findById(req.params.id);
    if (!team) return res.status(404).json({ success: false, message: "Team not found." });

    if (req.user.role === "sub_admin" && String(team.subAdmin) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: "Not authorized." });
    }

    if (name?.trim()) team.name = name.trim();
    if (description !== undefined) team.description = description.trim();
    if (subAdmin !== undefined) team.subAdmin = subAdmin || null;
    if (members !== undefined) team.members = members;
    if (typeof isActive === "boolean") team.isActive = isActive;

    await team.save();
    await logActivity({ user: req.user._id, action: "Updated team", entity: "Team", entityId: team._id, detail: team.name });

    const populated = await populateTeam(Team.findById(team._id));
    res.json({ success: true, message: "Team updated.", team: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteTeam = async (req, res) => {
  try {
    const team = await Team.findByIdAndDelete(req.params.id);
    if (!team) return res.status(404).json({ success: false, message: "Team not found." });
    await logActivity({ user: req.user._id, action: "Deleted team", entity: "Team", entityId: team._id, detail: team.name });
    res.json({ success: true, message: "Team deleted." });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
