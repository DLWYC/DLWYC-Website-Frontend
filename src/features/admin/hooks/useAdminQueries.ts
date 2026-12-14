import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { adminApi } from "../api/adminApi";

export type AdminStats = {
  campEventId: string | null;
  users: { total: number; male: number; female: number };
  events: { total: number; totalRegistrations: number; totalCapacity: number };
  families: { totalFamilies: number; assignedCampers: number };
  hostels: {
    totalRooms: number;
    availableRooms: number;
    reservedRooms: number;
    fullRooms: number;
    allocatableCapacity: number;
    occupiedBeds: number;
    assignedCampers: number;
  };
  archdeaconries: Array<{ name: string; count: number }>;
};

export type AdminCamper = {
  _id: string;
  uniqueID: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  profilePicture: string | null;
  gender: "Male" | "Female";
  profession: string;
  age: string;
  levelOfEducation?: string;
  roleInParish?: string;
  archdeaconry?: string;
  parish?: string;
  family?: string | null;
  createdAt?: string;
};

export type AdminEvent = {
  _id: string;
  eventTitle: string;
  eventDate: string;
  eventLocation: string;
  eventTime: string;
  eventDescription: string;
  eventType: "Paid" | "Free";
  eventPrice?: string;
  eventCapacity: number;
  registeredCount: number;
  hasFamilies: boolean;
};

export type EventRegistrant = {
  _id: string;
  fullName: string;
  uniqueID: string;
  profilePicture: string | null;
  archdeaconry: string | null;
  email: string;
  phoneNumber: string;
  gender: string;
  family: string | null;
  registrationCode: string | null;
  modeOfPayment: string | null;
  checkedInStatus: boolean;
  registerTime: string | null;
};

export function useAdminStats() {
  return useQuery<AdminStats>({
    queryKey: ["admin-stats"],
    queryFn: async () => {
      const res = await adminApi.get("/admin/stats");
      return res.data.data;
    },
    staleTime: 60 * 1000,
  });
}

export function useAdminUsers(params: {
  search: string;
  archdeaconry: string;
  page: number;
  limit?: number;
}) {
  return useQuery({
    queryKey: ["admin-users", params],
    queryFn: async () => {
      const res = await adminApi.get("/admin/users", { params });
      return res.data.data as {
        users: AdminCamper[];
        pagination: {
          page: number;
          limit: number;
          total: number;
          totalPages: number;
        };
        archdeaconries: string[];
      };
    },
    placeholderData: keepPreviousData,
    staleTime: 60 * 1000,
  });
}

export function useAdminEvents(params?: {
  search?: string;
  eventType?: string;
  page?: number;
  limit?: number;
}) {
  return useQuery({
    queryKey: ["admin-events", params],
    queryFn: async () => {
      const res = await adminApi.get("/admin/events", { params });
      return res.data.data as {
        events: AdminEvent[];
        pagination: {
          page: number;
          limit: number;
          total: number;
          totalPages: number;
        };
      };
    },
    placeholderData: keepPreviousData,
    staleTime: 60 * 1000,
  });
}

export function useCreateEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      eventTitle: string;
      eventDate: string;
      eventLocation: string;
      eventTime: string;
      eventDescription: string;
      eventType: "Paid" | "Free";
      eventPrice?: string;
      eventCapacity: number;
      hasFamilies: boolean;
    }) => {
      const res = await adminApi.post("/admin/events", payload);
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-events"] });
      qc.invalidateQueries({ queryKey: ["admin-stats"] });
    },
  });
}

export function useEventRegistrations(params: {
  eventId: string;
  search: string;
  page: number;
  limit?: number;
}) {
  return useQuery({
    queryKey: ["admin-event-registrations", params],
    queryFn: async () => {
      const res = await adminApi.get(
        `/admin/events/${params.eventId}/registrations`,
        {
          params: {
            search: params.search,
            page: params.page,
            limit: params.limit ?? 25,
          },
        },
      );
      return res.data.data as {
        event: AdminEvent;
        registrations: EventRegistrant[];
        pagination: {
          page: number;
          limit: number;
          total: number;
          totalPages: number;
        };
      };
    },
    placeholderData: keepPreviousData,
    staleTime: 30 * 1000,
  });
}

export async function downloadRegistrationsCsv(eventId?: string) {
  const url = eventId
    ? `/admin/events/${eventId}/export`
    : "/admin/events/export";
  const res = await adminApi.get(url, { responseType: "blob" });
  const blob = new Blob([res.data], { type: "text/csv;charset=utf-8;" });
  const objectUrl = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = objectUrl;
  a.download = eventId
    ? `event-${eventId}-registrations.csv`
    : "all-events-registrations.csv";
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(objectUrl);
}

export async function downloadFamilyMembersCsv(options: {
  eventId?: string;
  familyId?: string;
  familyName?: string;
}) {
  const { eventId, familyId, familyName } = options;
  const url = familyId
    ? `/admin/families/${familyId}/export`
    : "/admin/families/export";
  const res = await adminApi.get(url, {
    params: !familyId && eventId ? { eventId } : undefined,
    responseType: "blob",
  });
  const blob = new Blob([res.data], { type: "text/csv;charset=utf-8;" });
  const objectUrl = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = objectUrl;
  const safeName = (familyName || "camp-families")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  a.download = familyId
    ? `${safeName || `family-${familyId}`}-members.csv`
    : "camp-families-members.csv";
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(objectUrl);
}

export function useHostelsSummary(eventId?: string | null) {
  return useQuery({
    queryKey: ["admin-seed-hostels", eventId],
    enabled: Boolean(eventId),
    queryFn: async () => {
      const res = await adminApi.get("/admin/seed/hostels", {
        params: { eventId },
      });
      return res.data.data as {
        summary: {
          seeded: boolean;
          totalRooms: number;
          maleRooms: number;
          femaleRooms: number;
          reservedRooms: number;
          availableRooms: number;
          totalCapacity: number;
          occupiedBeds: number;
        };
        rooms: Array<{
          _id: string;
          hostelName: string;
          gender: "Male" | "Female";
          floor: string | null;
          direction: string | null;
          roomName: string;
          capacity: number;
          occupiedCount: number;
          status: "AVAILABLE" | "RESERVED" | "FULL";
        }>;
      };
    },
  });
}

export function useSeedHostels() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (eventId: string) => {
      const res = await adminApi.post("/admin/seed/hostels", { eventId });
      return res.data;
    },
    onSuccess: (_data, eventId) => {
      qc.invalidateQueries({ queryKey: ["admin-seed-hostels", eventId] });
      qc.invalidateQueries({ queryKey: ["admin-stats"] });
    },
  });
}

export function useFamiliesSummary(eventId?: string | null) {
  return useQuery({
    queryKey: ["admin-seed-families", eventId],
    enabled: Boolean(eventId),
    queryFn: async () => {
      const res = await adminApi.get("/admin/seed/families", {
        params: { eventId },
      });
      return res.data.data as {
        seeded: boolean;
        totalFamilies: number;
        totalMembers: number;
        families: Array<{
          _id: string;
          name: string;
          code: number;
          memberCount: number;
        }>;
      };
    },
  });
}

export function useSeedFamilies() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (eventId: string) => {
      const res = await adminApi.post("/admin/seed/families", { eventId });
      return res.data;
    },
    onSuccess: (_data, eventId) => {
      qc.invalidateQueries({ queryKey: ["admin-seed-families", eventId] });
      qc.invalidateQueries({ queryKey: ["admin-families", eventId] });
      qc.invalidateQueries({ queryKey: ["admin-stats"] });
    },
  });
}

export type AdminFamilyItem = {
  _id: string;
  name: string;
  code: number;
  color: string;
  memberCount: number;
  leader: { fullName: string; archdeaconry?: string; profilePicture?: string } | null;
  asstLeader: { fullName: string; archdeaconry?: string; profilePicture?: string } | null;
};

export type AdminMemberItem = {
  _id: string;
  fullName: string;
  archdeaconry: string;
  profilePicture: string;
  uniqueID?: string;
  gender?: string;
  phoneNumber?: string;
  bedNumber?: number | null;
};

export function useAdminFamilies(eventId?: string | null) {
  return useQuery<AdminFamilyItem[]>({
    queryKey: ["admin-families", eventId],
    enabled: Boolean(eventId),
    queryFn: async () => {
      const res = await adminApi.get("/admin/families", {
        params: { eventId },
      });
      return res.data.data;
    },
    staleTime: 60 * 1000,
  });
}

export function useAdminFamilyDetail(familyId?: string | null) {
  return useQuery({
    queryKey: ["admin-family-detail", familyId],
    enabled: Boolean(familyId),
    queryFn: async () => {
      const res = await adminApi.get(`/admin/families/${familyId}`);
      return res.data.data as {
        family: AdminFamilyItem & {
          ageBandCounts?: Record<string, number>;
          archdeaconryCounts?: Record<string, number>;
        };
        members: AdminMemberItem[];
      };
    },
    staleTime: 60 * 1000,
  });
}

export function useAdminHostelDetail(hostelId?: string | null) {
  return useQuery({
    queryKey: ["admin-hostel-detail", hostelId],
    enabled: Boolean(hostelId),
    queryFn: async () => {
      const res = await adminApi.get(`/admin/hostels/${hostelId}`);
      return res.data.data as {
        room: {
          _id: string;
          hostelName: string;
          gender: "Male" | "Female";
          floor: string | null;
          direction: string | null;
          roomName: string;
          capacity: number;
          occupiedCount: number;
          status: "AVAILABLE" | "RESERVED" | "FULL";
          note?: string | null;
        };
        members: AdminMemberItem[];
      };
    },
    staleTime: 30 * 1000,
  });
}
