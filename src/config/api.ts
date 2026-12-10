import axios from "axios";
import type {
  AxiosInstance,
  AxiosRequestConfig,
  InternalAxiosRequestConfig,
} from "axios";
import { config } from "../config/index";

interface CustomAxiosRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

const TOKEN_STORAGE_KEY = "token";

const isValidTokenString = (value: unknown): value is string =>
  typeof value === "string" &&
  value.trim().length > 0 &&
  value !== "null" &&
  value !== "undefined";

export const getStoredAccessToken = (): string | null => {
  if (typeof window === "undefined") return null;
  const stored = window.localStorage.getItem(TOKEN_STORAGE_KEY);
  if (!isValidTokenString(stored)) {
    if (stored !== null) {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
    return null;
  }
  return stored;
};

const axiosBaseConfig: AxiosRequestConfig = {
  baseURL: config.baseURL,
  withCredentials: true,
  timeout: 20_000,
};

export const api: AxiosInstance = axios.create(axiosBaseConfig);
const refreshApi: AxiosInstance = axios.create(axiosBaseConfig);

// Hydrate memory token from storage on module init so reloads keep Bearer auth working
let runtimeAccessToken: string | null = getStoredAccessToken();

/**
 * Commits the access token to memory, defaults, and storage (or clears all three).
 */
export const setAccessToken = (token: string | null) => {
  if (isValidTokenString(token)) {
    runtimeAccessToken = token;
    api.defaults.headers.common["Authorization"] = `Bearer ${token}`;
    if (typeof window !== "undefined") {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    }
  } else {
    runtimeAccessToken = null;
    delete api.defaults.headers.common["Authorization"];
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  }
};

// Synchronously attach valid Bearer token without ever sending "Bearer null"
api.interceptors.request.use((reqConfig) => {
  const token = runtimeAccessToken ?? getStoredAccessToken();
  if (isValidTokenString(token) && reqConfig.headers) {
    reqConfig.headers["Authorization"] = `Bearer ${token}`;
  } else if (reqConfig.headers) {
    delete reqConfig.headers["Authorization"];
  }
  return reqConfig;
});

const setupResponseInterceptors = (
  mainInstance: AxiosInstance,
  fallbackInstance: AxiosInstance,
) => {
  let isRefreshing = false;
  let failedQueue: Array<{
    resolve: (token: string | null) => void;
    reject: (reason?: unknown) => void;
  }> = [];

  const processQueue = (
    error: unknown = null,
    token: string | null = null,
  ) => {
    failedQueue.forEach((promise) => {
      if (error) {
        promise.reject(error);
      } else {
        promise.resolve(token);
      }
    });
    failedQueue = [];
  };

  mainInstance.interceptors.response.use(
    (response) => response,
    async (error) => {
      const originalRequest = error.config as CustomAxiosRequestConfig | undefined;
      const serverResponse = error.response?.data;
      const statusCode = error.response?.status;
      const errorCode = serverResponse?.code;
      const errorMessage = String(serverResponse?.message || "").toLowerCase();

      const requestUrl = originalRequest?.url || "";
      const isAuthEndpoint =
        requestUrl.includes("/auth/login") ||
        requestUrl.includes("/auth/signup") ||
        requestUrl.includes("/auth/forgotPassword") ||
        requestUrl.includes("/auth/resetPassword") ||
        requestUrl.includes("/auth/google");

      // Match both explicit 401 expiry and DLWYC-API's 403 ("Invalid Token") from middlewares/authentication.js
      const isTokenExpired =
        !isAuthEndpoint &&
        ((statusCode === 401 &&
          (errorCode === "AUTH_TOKEN_EXPIRED" ||
            errorMessage.includes("expired"))) ||
          (statusCode === 403 && errorMessage.includes("invalid token")));

      if (isTokenExpired && originalRequest && !originalRequest._retry) {
        if (
          requestUrl.includes("/auth/refresh-token") ||
          requestUrl.includes("/auth/logout")
        ) {
          handleLogout();
          return Promise.reject(error);
        }

        originalRequest._retry = true;

        if (isRefreshing) {
          return new Promise<string | null>((resolve, reject) => {
            failedQueue.push({ resolve, reject });
          })
            .then((newToken) => {
              if (originalRequest.headers) {
                if (isValidTokenString(newToken)) {
                  originalRequest.headers["Authorization"] = `Bearer ${newToken}`;
                } else {
                  delete originalRequest.headers["Authorization"];
                }
              }
              return mainInstance(originalRequest);
            })
            .catch((err) => Promise.reject(err));
        }

        isRefreshing = true;

        try {
          const response = await fallbackInstance.post("/auth/refresh-token");
          const newAccessToken =
            response.data?.token || response.data?.accessToken || null;

          if (isValidTokenString(newAccessToken)) {
            setAccessToken(newAccessToken);
            if (originalRequest.headers) {
              originalRequest.headers["Authorization"] = `Bearer ${newAccessToken}`;
            }
          } else {
            // Backend refresh-token sets httpOnly cookie; clear stale Bearer token so cookie wins
            setAccessToken(null);
            if (originalRequest.headers) {
              delete originalRequest.headers["Authorization"];
            }
          }

          processQueue(null, newAccessToken);
          isRefreshing = false;
          return mainInstance(originalRequest);
        } catch (refreshError) {
          isRefreshing = false;
          processQueue(refreshError, null);
          handleLogout();
          return Promise.reject(refreshError);
        }
      }

      return Promise.reject(error);
    },
  );
};

setupResponseInterceptors(api, refreshApi);

export const handleLogout = async (): Promise<void> => {
  try {
    await refreshApi.post("/auth/logout");
  } catch (error) {
    console.error(
      "[Auth System] Structural logout routine cookie clearing failed:",
      error,
    );
  } finally {
    setAccessToken(null);
    if (
      typeof window !== "undefined" &&
      window.location.pathname !== "/login"
    ) {
      window.location.href = "/login";
    }
  }
};
