import axios from "axios";

export const SERVER_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace("/api", "");
export const imgUrl = (path) => path ? `${SERVER_URL}${path}` : null;

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  withCredentials: true
});

// Attach token from localStorage on every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("urbanlock_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default api;
