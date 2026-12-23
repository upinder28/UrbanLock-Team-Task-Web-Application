import { createRequire } from "module";
const require = createRequire(import.meta.url);
const webpush = require("web-push");
import PushSubscription from "../models/PushSubscription.js";

let vapidSet = false;

const ensureVapid = () => {
  if (vapidSet) return;
  const { VAPID_EMAIL, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY } = process.env;
  if (!VAPID_EMAIL || !VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) return;
  webpush.setVapidDetails(VAPID_EMAIL, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
  vapidSet = true;
};

export const sendPushToUser = async (userId, payload) => {
  try {
    ensureVapid();
    if (!vapidSet) return;
    const subs = await PushSubscription.find({ user: userId });
    const data = JSON.stringify(payload);
    await Promise.allSettled(
      subs.map((s) =>
        webpush.sendNotification(s.subscription, data).catch(async (err) => {
          if (err.statusCode === 410 || err.statusCode === 404) {
            await PushSubscription.deleteOne({ _id: s._id });
          }
        })
      )
    );
  } catch (e) {
    console.error("Push error:", e.message);
  }
};
