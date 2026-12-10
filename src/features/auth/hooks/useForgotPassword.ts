import { useMutation } from "@tanstack/react-query";
import { api } from "@/config/api";
import { toast } from "react-toastify";

export function useForgotPassword() {
  return useMutation({
    mutationFn: async (credentials: Record<string, string>) => {
      const res = await api.post("/auth/forgotPassword", credentials);
      return res.data;
    },
    onError: (error: any) => {
      const msg =
        error?.response?.data?.error ||
        error?.response?.data?.message ||
        "Failed to send password reset link.";
      toast.error(msg);
    },
  });
}
