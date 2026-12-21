import { useState, useEffect } from "react";
import api from "../services/api";
import { getSocket } from "./useSocket";

export const useNotifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [unread, setUnread] = useState(0);

  const fetchNotifs = async () => {
    try {
      const { data } = await api.get("/notifications");
      if (data.success) {
        setNotifications(data.notifications);
        setUnread(data.unread);
      }
    } catch {}
  };

  useEffect(() => {
    fetchNotifs();
    const interval = setInterval(fetchNotifs, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const handler = (notif) => {
      setNotifications((prev) => [notif, ...prev].slice(0, 50));
      setUnread((prev) => prev + 1);
    };

    socket.on("notification", handler);
    return () => socket.off("notification", handler);
  });

  const markAllRead = async () => {
    await api.patch("/notifications/read-all");
    setUnread(0);
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  return { notifications, unread, markAllRead, refetch: fetchNotifs };
};
