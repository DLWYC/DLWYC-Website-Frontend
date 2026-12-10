import axios from "axios";
import { config } from "@/config/index";

const ADMIN_TOKEN_KEY = "admin_token";

export const getStoredAdminToken = (): string | null => {
  if (typeof window === "undefined") return null;
  const token = window.localStorage.getItem(ADMIN_TOKEN_KEY);
  if (!token || token === "null" || token === "undefined") return null;
  return token;
};

export const setAdminToken = (token: string | null) => {
  if (typeof window === "undefined") return;
  if (token) {
    window.localStorage.setItem(ADMIN_TOKEN_KEY, token);
  } else {
    window.localStorage.removeItem(ADMIN_TOKEN_KEY);
  }
};

export const adminApi = axios.create({
  baseURL: config.baseURL,
  withCredentials: true,
  timeout: 20_000,
});

adminApi.interceptors.request.use((reqConfig) => {
  const token = getStoredAdminToken();
  if (token && reqConfig.headers) {
    reqConfig.headers["Authorization"] = `Bearer ${token}`;
  }
  return reqConfig;
});

adminApi.interceptors.response.use(
  (res) => res,
  (error) => {
    const status = error?.response?.status;
    const url = error?.config?.url || "";
    if (
      status === 401 &&
      !url.includes("/admin/login") &&
      typeof window !== "undefined" &&
      window.location.pathname !== "/admin/login"
    ) {
      setAdminToken(null);
      window.location.href = "/admin/login";
    }
    return Promise.reject(error);
  },
);
