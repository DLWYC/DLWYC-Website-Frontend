import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { api, setAccessToken } from "@/config/api";
import { fetchUserQueryOptions } from "./useAuthUser";
import { toast } from "react-toastify";

interface RegisterCredentials {
  fullName: string;
  email: string;
  password: string;
  phoneNumber: string;
  gender: string;
  archdeaconry: string;
  parish: string;
  age: string;
  profilePicture?: string;
  profession: string;
}

export function useRegister() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (credentials: RegisterCredentials) => {
      const res = await api.post("/auth/signup", credentials);
      // Persist token if provided; otherwise clear stale token so httpOnly cookie authenticates
      setAccessToken(res?.data?.token ?? null);
      return res.data;
    },
    onSuccess: async (res) => {
      await queryClient
        .fetchQuery({ ...fetchUserQueryOptions(), staleTime: 0 })
        .catch(() => null);
      toast.success(res?.message ?? "Account created successfully!");
      navigate({ to: "/dashboard" });
    },
    onError: (error: any) => {
      const msg =
        error?.response?.data?.error?.error ||
        error?.response?.data?.errors?.error ||
        error?.response?.data?.message ||
        "Registration failed. Please try again.";
      toast.error(msg);
    },
  });
}
