import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { adminApi, getStoredAdminToken, setAdminToken } from "../api/adminApi";

export type AdminUser = {
  _id: string;
  fullName: string;
  email: string;
  role: string;
};

const ADMIN_USER_CACHE_KEY = "admin_user_cache";

function getCachedAdminUser(): AdminUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(ADMIN_USER_CACHE_KEY);
    return raw ? (JSON.parse(raw) as AdminUser) : null;
  } catch {
    return null;
  }
}

function setCachedAdminUser(admin: AdminUser | null) {
  if (typeof window === "undefined") return;
  try {
    if (admin) {
      window.localStorage.setItem(ADMIN_USER_CACHE_KEY, JSON.stringify(admin));
    } else {
      window.localStorage.removeItem(ADMIN_USER_CACHE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export const fetchAdminQueryOptions = () =>
  queryOptions({
    queryKey: ["admin-me"],
    queryFn: async (): Promise<AdminUser | null> => {
      const token = getStoredAdminToken();
      if (!token) {
        // Still attempt cookie-based auth in case httpOnly cookie is present
        try {
          const res = await adminApi.get("/admin/me", { timeout: 6000 });
          const admin = res.data?.admin ?? null;
          setCachedAdminUser(admin);
          return admin;
        } catch {
          return null;
        }
      }
      try {
        const res = await adminApi.get("/admin/me", { timeout: 6000 });
        const admin = res.data?.admin ?? null;
        setCachedAdminUser(admin);
        return admin;
      } catch (err: any) {
        // Only invalidate session on explicit 401/403; allow offline/3G fallback
        const status = err?.response?.status;
        if (status === 401 || status === 403) {
          setAdminToken(null);
          setCachedAdminUser(null);
          return null;
        }
        return getCachedAdminUser();
      }
    },
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

export function useAdminAuth() {
  return useQuery(fetchAdminQueryOptions());
}

export function useAdminLogin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { email: string; password: string }) => {
      const res = await adminApi.post("/admin/login", payload);
      return res.data as { token: string; admin: AdminUser; message: string };
    },
    onSuccess: (data) => {
      setAdminToken(data.token);
      setCachedAdminUser(data.admin);
      qc.setQueryData(["admin-me"], data.admin);
    },
  });
}

export function useAdminLogout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      await adminApi.post("/admin/logout");
    },
    onSettled: () => {
      setAdminToken(null);
      setCachedAdminUser(null);
      qc.removeQueries({ queryKey: ["admin-me"] });
      if (typeof window !== "undefined") {
        window.location.href = "/admin/login";
      }
    },
  });
}
