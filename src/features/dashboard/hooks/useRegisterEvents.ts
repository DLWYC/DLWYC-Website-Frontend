import { api } from "@/config/api";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";

export function useVerifyCode() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      eventId,
      code,
    }: {
      eventId: string;
      code: string;
    }) => {
      const token = localStorage.getItem("token");
      const res = await api.post(
        "/events/verify-code",
        { eventId, code },
        {
          headers: {
            authorization: `Bearer ${token}`,
          },
        },
      );
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["userRegisteredEvents"] });
      queryClient.invalidateQueries({ queryKey: ["allEvents"] });
      queryClient.invalidateQueries({ queryKey: ["userDashboardStats"] });
      queryClient.invalidateQueries({ queryKey: ["my-family"] });
      queryClient.invalidateQueries({ queryKey: ["my-room"] });
    },
    onError: (error: any) => {
      const msg =
        error?.response?.data?.error ||
        error?.response?.data?.message ||
        "Code verification failed";
      toast.error(`Error: ${msg}`);
    },
  });
}

export function useFreeEventRegistration(eventId: string | undefined) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      if (!eventId) throw new Error("Missing event ID");
      const token = localStorage.getItem("token");
      const res = await api.post(
        "/events/free",
        { eventId },
        {
          headers: {
            authorization: `Bearer ${token}`,
          },
        },
      );
      return res.data;
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["userRegisteredEvents"] });
      queryClient.invalidateQueries({ queryKey: ["allEvents"] });
      queryClient.invalidateQueries({ queryKey: ["userDashboardStats"] });
      queryClient.invalidateQueries({ queryKey: ["my-family"] });
      queryClient.invalidateQueries({ queryKey: ["my-room"] });
      toast.success(`Success: ${data?.message ?? "Registered"}`);
    },
    onError: (error: any) => {
      const msg =
        error?.response?.data?.error ||
        error?.response?.data?.message ||
        "Registration failed";
      toast.error(msg);
    },
  });
}

export function useInitalizePaymentTransaction() {
  return useMutation({
    mutationFn: async (paymentRequest: {
      email: string;
      amount: number;
      reference: string;
      eventId: string;
      amountOfPeople: number;
      fullName: string;
      eventTitle: string;
      eventDate: string;
      eventTime: string;
      eventLocation: string;
    }) => {
      const token = localStorage.getItem("token");
      const res = await api.post(
        "/events/initializeTransaction",
        paymentRequest,
        {
          headers: {
            authorization: `Bearer ${token}`,
          },
        },
      );
      return res.data;
    },
    onSuccess: (response: {
      data?: { data?: { authorization_url?: string } };
    }) => {
      const authUrl = response?.data?.data?.authorization_url;
      if (authUrl) {
        window.location.href = authUrl;
      }
    },
    onError: (error: any) => {
      const msg =
        error?.response?.data?.error ||
        error?.response?.data?.message ||
        "Payment initialization failed";
      toast.error(msg);
    },
  });
}
