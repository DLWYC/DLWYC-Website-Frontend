import axios from "axios";
import { config } from "@/config/index";

const REG_UNIT_TOKEN_KEY = "reg_unit_token";

export const getStoredRegUnitToken = (): string | null => {
  if (typeof window === "undefined") return null;
  const token = window.localStorage.getItem(REG_UNIT_TOKEN_KEY);
  if (!token || token === "null" || token === "undefined") return null;
  return token;
};

export const setRegUnitToken = (token: string | null) => {
  if (typeof window === "undefined") return;
  if (token) {
    window.localStorage.setItem(REG_UNIT_TOKEN_KEY, token);
  } else {
    window.localStorage.removeItem(REG_UNIT_TOKEN_KEY);
  }
};

export const regUnitApi = axios.create({
  baseURL: config.baseURL,
  withCredentials: true,
  timeout: 20_000,
});

regUnitApi.interceptors.request.use((reqConfig) => {
  const token = getStoredRegUnitToken();
  if (token && reqConfig.headers) {
    reqConfig.headers["Authorization"] = `Bearer ${token}`;
  }
  return reqConfig;
});

regUnitApi.interceptors.response.use(
  (res) => res,
  (error) => {
    const status = error?.response?.status;
    const url = error?.config?.url || "";
    if (
      status === 401 &&
      !url.includes("/registration-unit/login") &&
      typeof window !== "undefined" &&
      window.location.pathname !== "/registration-unit/login"
    ) {
      setRegUnitToken(null);
      window.location.href = "/registration-unit/login";
    }
    return Promise.reject(error);
  },
);
