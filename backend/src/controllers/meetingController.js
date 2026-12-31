import Meeting from "../models/Meeting.js";
import User from "../models/User.js";
import { createNotification, logActivity } from "../utils/notify.js";
import { getIO } from "../socket/index.js";
import { sendMeetingEmail } from "../utils/emailNotify.js";

const emitMeetingEvent = (event, payload) => { try { getIO().emit(event, payload); } catch {} };

const populateMeeting = (query) =>
  query
    .populate("participants", "name email profileImage color")
    .populate("createdBy", "name email")
    .populate("team", "name")
    .populate("minutes.actionItems.assignedTo", "name email");

export const createMeeting = async (req, res) => {
  try {
    const { title, description, date, location, meetingLink, participants, team } = req.body;
    if (!title?.trim() || !date) return res.status(400).json({ success: false, message: "Title and date are required." });

    const meeting = await Meeting.create({
      title: title.trim(),
      description: description?.trim() || "",
      date,
      location: location?.trim() || "",
      meetingLink: meetingLink?.trim() || "",
      participants: participants || [],
      team: team || null,
      createdBy: req.user._id
    });

    if (participants?.length) {
      const participantUsers = await User.find({ _id: { $in: participants } }).select("name email");
      await Promise.all(
        participants
          .filter((p) => String(p) !== String(req.user._id))
          .map(async (p) => {
            await createNotification({
              recipient: p,
              type: "meeting",
              title: "Meeting Scheduled",
              message: `You are invited to: ${meeting.title}`,
              relatedId: meeting._id
            });
            const pu = participantUsers.find((u) => String(u._id) === String(p));
            if (pu?.email) {
              sendMeetingEmail({
                toEmail: pu.email,
                toName: pu.name,
                meetingTitle: meeting.title,
                date: meeting.date ? new Date(meeting.date).toDateString() : null,
                link: `${process.env.FRONTEND_URL || "https://urban-lock-team-task-web-applicatio.vercel.app"}/meetings`
              }).catch(() => {});
            }
          })
      );
    }

    await logActivity({ user: req.user._id, action: "Scheduled meeting", entity: "Meeting", entityId: meeting._id, detail: meeting.title });

    // notify admin if scheduled by sub_admin or member
    if (req.user.role !== "main_admin") {
      const admin = await User.findOne({ role: "main_admin" });
      if (admin) {
        await createNotification({
          recipient: admin._id,
          type: "meeting",
          title: "New Meeting Scheduled",
          message: `${req.user.name} scheduled: ${meeting.title}`,
          relatedId: meeting._id
        });
      }
    }

    const populated = await populateMeeting(Meeting.findById(meeting._id));
    emitMeetingEvent("meeting_created", populated);
    res.status(201).json({ success: true, message: "Meeting scheduled.", meeting: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getMeetings = async (req, res) => {
  try {
    let filter = {};
    if (req.user.role === "member") filter.participants = req.user._id;
    else if (req.user.role === "sub_admin") {
      filter.$or = [{ createdBy: req.user._id }, { participants: req.user._id }];
    }

    const meetings = await populateMeeting(Meeting.find(filter).sort({ date: 1 }));
    res.json({ success: true, meetings });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getMeeting = async (req, res) => {
  try {
    const meeting = await populateMeeting(Meeting.findById(req.params.id));
    if (!meeting) return res.status(404).json({ success: false, message: "Meeting not found." });
    res.json({ success: true, meeting });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateMeeting = async (req, res) => {
  try {
    const meeting = await Meeting.findById(req.params.id);
    if (!meeting) return res.status(404).json({ success: false, message: "Meeting not found." });

    if (req.user.role === "member") return res.status(403).json({ success: false, message: "Not authorized." });

    const { title, description, date, location, meetingLink, participants, team, status, minutes } = req.body;
    if (title?.trim()) meeting.title = title.trim();
    if (description !== undefined) meeting.description = description.trim();
    if (date) meeting.date = date;
    if (location !== undefined) meeting.location = location.trim();
    if (meetingLink !== undefined) meeting.meetingLink = meetingLink.trim();
    if (participants !== undefined) meeting.participants = participants;
    if (team !== undefined) meeting.team = team || null;
    if (status) meeting.status = status;
    if (minutes) meeting.minutes = { ...meeting.minutes.toObject?.() || meeting.minutes, ...minutes };

    await meeting.save();
    await logActivity({ user: req.user._id, action: "Updated meeting", entity: "Meeting", entityId: meeting._id, detail: meeting.title });

    const populated = await populateMeeting(Meeting.findById(meeting._id));
    emitMeetingEvent("meeting_updated", populated);
    res.json({ success: true, message: "Meeting updated.", meeting: populated });

    // Email participants after response (non-blocking)
    if (meeting.participants?.length) {
      User.find({ _id: { $in: meeting.participants } }).select("name email").then((participantUsers) => {
        meeting.participants
          .filter((p) => String(p) !== String(req.user._id))
          .forEach((p) => {
            const pu = participantUsers.find((u) => String(u._id) === String(p));
            if (pu?.email) {
              sendMeetingEmail({
                toEmail: pu.email,
                toName: pu.name,
                meetingTitle: meeting.title,
                date: meeting.date ? new Date(meeting.date).toDateString() : null,
                link: `${process.env.FRONTEND_URL || "https://urban-lock-team-task-web-applicatio.vercel.app"}/meetings`
              }).catch((err) => console.warn("Meeting email failed:", err.message));
            }
          });
      }).catch((err) => console.warn("Meeting email fetch failed:", err.message));
    }
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteMeeting = async (req, res) => {
  try {
    const meeting = await Meeting.findByIdAndDelete(req.params.id);
    if (!meeting) return res.status(404).json({ success: false, message: "Meeting not found." });
    emitMeetingEvent("meeting_deleted", { _id: req.params.id });
    res.json({ success: true, message: "Meeting deleted." });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
