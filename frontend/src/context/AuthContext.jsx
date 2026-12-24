import { createContext, useContext, useState, useEffect, useCallback } from "react";
import api from "../services/api";
import { useSocket } from "../hooks/useSocket";

const AuthContext = createContext(null);

const STORAGE_KEY = "urbanlock_user";
const THEME_KEY = "urbanlock_theme";

export const AuthProvider = ({ children }) => {
  const cached = (() => { try { return JSON.parse(localStorage.getItem(STORAGE_KEY)); } catch { return null; } })();
  const [user, setUser] = useState(cached);
  const [loading, setLoading] = useState(true);
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem(THEME_KEY) === "dark");

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", darkMode ? "dark" : "light");
    localStorage.setItem(THEME_KEY, darkMode ? "dark" : "light");
  }, [darkMode]);

  const toggleDark = () => setDarkMode((v) => !v);

  const setAndCache = (u) => {
    setUser(u);
    if (u) localStorage.setItem(STORAGE_KEY, JSON.stringify(u));
    else localStorage.removeItem(STORAGE_KEY);
  };

  const fetchMe = useCallback(async () => {
    try {
      const { data } = await api.get("/auth/me");
      if (data.success) setAndCache(data.user);
      else setAndCache(null);
    } catch {
      setAndCache(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchMe(); }, [fetchMe]);

  const login = async (email, password) => {
    const { data } = await api.post("/auth/login", { email, password });
    if (data.success) {
      setAndCache(data.user);
      if (data.token) localStorage.setItem("urbanlock_token", data.token);
    }
    return data;
  };

  const logout = async () => {
    await api.post("/auth/logout");
    setAndCache(null);
    localStorage.removeItem("urbanlock_token");
  };

  const updateUser = (updated) => {
    setUser((prev) => {
      const next = { ...prev, ...updated };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  };

  useSocket(user?.id);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, updateUser, fetchMe, darkMode, toggleDark }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
