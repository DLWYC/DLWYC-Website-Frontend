import { api } from "@/config/api";
import { useQuery, useQueryClient } from "@tanstack/react-query";

export interface EventOption {
  _id: string;
  name: string;
}

export interface PaymentVerifyResponse {
  success?: boolean | string;
  status?: string;
  pending?: boolean;
  reason?: string;
  family?: unknown;
}

export function useFetchAllEvents() {
  return useQuery({
    queryKey: ["allEvents"],
    queryFn: async () => {
      const res = await api.get("/events/all-events");
      return res.data;
    },
    staleTime: 60_000,
    gcTime: 5 * 60_000,
  });
}

export function useGetSingleEventData(eventId: string) {
  const queryClient = useQueryClient();

  return useQuery({
    queryKey: ["event", eventId],
    queryFn: async () => {
      const cachedData = queryClient.getQueryData<{ events: any[] }>([
        "allEvents",
      ]);
      let eventList = cachedData?.events;

      if (!eventList) {
        const res = await api.get("/events/all-events");
        queryClient.setQueryData(["allEvents"], res.data);
        eventList = res?.data?.events || res?.data?.event || [];
      }

      const singleEvent = eventList?.find(
        (event: any) => event._id === eventId,
      );

      if (!singleEvent) {
        throw new Error("Event Not Found");
      }

      return singleEvent;
    },
    initialData: () => {
      const allEvent = queryClient.getQueryData<{ events: any[] }>([
        "allEvents",
      ]);
      return allEvent?.events?.find((event: any) => event._id === eventId);
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
}

export function useGetUserRegisteredEvents() {
  return useQuery({
    queryKey: ["userRegisteredEvents"],
    queryFn: async () => {
      const registeredEvents = await api.get("/events/userRegisteredEvents");
      return registeredEvents.data?.events ?? [];
    },
    staleTime: 60_000,
    gcTime: 5 * 60_000,
  });
}

export function usePaymentWebHook(reference: string) {
  const queryClient = useQueryClient();

  return useQuery<PaymentVerifyResponse>({
    queryKey: ["transactionStatus", reference],
    queryFn: async () => {
      const res = await api.get(`/events/verify-payment/${encodeURIComponent(reference)}`);
      const data = res.data as PaymentVerifyResponse;
      if (data?.success && !data?.pending) {
        queryClient.invalidateQueries({ queryKey: ["userRegisteredEvents"] });
        queryClient.invalidateQueries({ queryKey: ["allEvents"] });
        queryClient.invalidateQueries({ queryKey: ["userDashboardStats"] });
        queryClient.invalidateQueries({ queryKey: ["my-family"] });
        queryClient.invalidateQueries({ queryKey: ["my-room"] });
      }
      return data;
    },
    enabled: Boolean(reference),
    retry: false,
    staleTime: Infinity,
  });
}
