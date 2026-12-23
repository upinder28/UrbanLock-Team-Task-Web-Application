import axios from "axios";

export const SERVER_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace("/api", "");
export const imgUrl = (path) => path ? `${SERVER_URL}${path}` : null;

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  withCredentials: true
});

export default api;
