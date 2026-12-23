import { useEffect } from "react";
import api from "../services/api";

export function usePushNotifications(user) {
  useEffect(() => {
    if (!user) return;
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) return;

    const register = async () => {
      try {
        const { data } = await api.get("/push/vapid-key");
        const publicKey = data.publicKey;

        const reg = await navigator.serviceWorker.register("/sw.js");
        await navigator.serviceWorker.ready;

        const existing = await reg.pushManager.getSubscription();
        if (existing) {
          await api.post("/push/subscribe", { subscription: existing });
          return;
        }

        const permission = await Notification.requestPermission();
        if (permission !== "granted") {
          console.info("Push notifications blocked by user.");
          return;
        }

        const sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey),
        });

        await api.post("/push/subscribe", { subscription: sub });
      } catch (e) {
        console.warn("Push setup failed:", e.message);
      }
    };

    register();
  }, [user?._id]);
}

function urlBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  return Uint8Array.from([...rawData].map((c) => c.charCodeAt(0)));
}
