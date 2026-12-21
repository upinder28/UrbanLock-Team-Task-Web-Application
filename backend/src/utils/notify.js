import Notification from "../models/Notification.js";
import Activity from "../models/Activity.js";
import { getIO } from "../socket/index.js";

export const createNotification = async ({ recipient, type, title, message, link = "", relatedId = null }) => {
  const notification = await Notification.create({ recipient, type, title, message, link, relatedId });
  try {
    getIO().to(String(recipient)).emit("notification", notification);
  } catch {}
  return notification;
};

export const logActivity = async ({ user, action, entity = "", entityId = null, detail = "" }) => {
  return Activity.create({ user, action, entity, entityId, detail });
};
