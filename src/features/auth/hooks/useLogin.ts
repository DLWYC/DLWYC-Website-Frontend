import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { api, setAccessToken } from "@/config/api";
import { fetchUserQueryOptions } from "./useAuthUser";
import { toast } from "react-toastify";

function getSafeRedirect(target?: string): string {
  if (target && target.startsWith("/") && !target.startsWith("//")) {
    return target;
  }
  return "/dashboard";
}

export function useLogin(redirectTo?: string) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (credentials: Record<string, string>) => {
      const res = await api.post("/auth/login", credentials);
      setAccessToken(res?.data?.token ?? null);
      return res.data;
    },
    onSuccess: async (res) => {
      // window.localStorage.setItem("token", res?.token ?? "");
      // Warm authUser cache before navigating so dashboard beforeLoad has zero extra waterfall
      await queryClient
        .fetchQuery({ ...fetchUserQueryOptions(), staleTime: 0 })
        .catch(() => null);
      navigate({ to: getSafeRedirect(redirectTo) });
      toast.success(res?.message || "Logged in successfully");
    },
    onError: (error: any) => {
      const msg =
        error?.response?.data?.error ||
        error?.response?.data?.message ||
        "Login failed. Please check your credentials.";
      toast.error(`Login Failed: ${msg}`);
    },
  });
}
