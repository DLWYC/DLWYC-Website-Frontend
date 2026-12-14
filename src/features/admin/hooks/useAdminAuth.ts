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

export const fetchAdminQueryOptions = () =>
  queryOptions({
    queryKey: ["admin-me"],
    queryFn: async (): Promise<AdminUser | null> => {
      if (!getStoredAdminToken()) {
        // Still attempt cookie-based auth in case httpOnly cookie is present
        try {
          const res = await adminApi.get("/admin/me");
          return res.data?.admin ?? null;
        } catch {
          return null;
        }
      }
      try {
        const res = await adminApi.get("/admin/me");
        return res.data?.admin ?? null;
      } catch {
        setAdminToken(null);
        return null;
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
      qc.removeQueries({ queryKey: ["admin-me"] });
      if (typeof window !== "undefined") {
        window.location.href = "/admin/login";
      }
    },
  });
}
