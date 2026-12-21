import { useEffect, useRef } from "react";
import { io } from "socket.io-client";

let socket = null;

export const getSocket = () => socket;

export const useSocket = (userId) => {
  const connected = useRef(false);

  useEffect(() => {
    if (!userId || connected.current) return;

    socket = io(import.meta.env.VITE_SOCKET_URL || "http://localhost:5000", { withCredentials: true });
    socket.emit("join", userId);
    connected.current = true;

    return () => {
      socket?.disconnect();
      socket = null;
      connected.current = false;
    };
  }, [userId]);
};
