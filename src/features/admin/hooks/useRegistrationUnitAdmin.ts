import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adminApi } from "../api/adminApi";

export type RegUnitMemberRow = {
  _id: string;
  fullName: string;
  uniqueID: string;
  phoneNumber: string;
  isActive: boolean;
  lastLoginAt: string | null;
  loginCount: number;
  loginHistory: Array<{ loggedInAt: string }>;
  createdAt: string;
  totalCheckedIn: number;
  duplicateFlagsTriggered: number;
  methodBreakdown: {
    "QR Code": number;
    "Ticket ID": number;
    Manual: number;
  };
  recentCheckIns: Array<{
    _id: string;
    attendeeName: string;
    attendeeUniqueID: string;
    ticketId: string;
    eventTitle: string;
    method: "QR Code" | "Ticket ID" | "Manual";
    checkedInAt: string;
  }>;
};

export type LiveActivityItem = {
  _id: string;
  eventId: string;
  eventTitle: string;
  attendeeId: string;
  attendeeName: string;
  attendeeUniqueID: string;
  ticketId: string;
  officerId: string;
  officerUniqueID: string;
  officerName: string;
  method: "QR Code" | "Ticket ID" | "Manual";
  checkedInAt: string;
  isDuplicateAttempt: boolean;
};

export type DefaulterRow = {
  _id: string;
  eventId: string;
  eventTitle: string;
  attendeeId: string;
  attendeeName: string;
  attendeeUniqueID: string;
  ticketId: string;
  method: "QR Code" | "Ticket ID" | "Manual";
  originalCheckInAt: string | null;
  originalOfficerName: string;
  originalOfficerUniqueID: string;
  duplicateAttemptAt: string;
  attemptedByOfficerName: string;
  attemptedByOfficerUniqueID: string;
  timeDifferenceSeconds: number;
  possibleOutcome: string;
  status: "Open" | "Reviewed" | "Resolved";
  adminNote: string;
};

export function useAdminRegUnitMembers() {
  return useQuery({
    queryKey: ["admin-reg-unit-members"],
    queryFn: async () => {
      const res = await adminApi.get("/admin/registration-unit/members");
      return res.data.data as {
        members: RegUnitMemberRow[];
        summary: {
          totalMembers: number;
          activeMembers: number;
          totalCheckInsLogged: number;
        };
      };
    },
    refetchInterval: 8_000,
  });
}

export function useCreateRegUnitMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      fullName: string;
      uniqueID?: string;
      phoneNumber?: string;
    }) => {
      const res = await adminApi.post(
        "/admin/registration-unit/members",
        payload,
      );
      return res.data.data as {
        member: RegUnitMemberRow;
        generatedPassword: string;
      };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-reg-unit-members"] });
    },
  });
}

export function useRevealRegUnitPassword() {
  return useMutation({
    mutationFn: async ({ memberId, pin }: { memberId: string; pin: string }) => {
      const res = await adminApi.post(
        `/admin/registration-unit/members/${memberId}/reveal-password`,
        { pin },
      );
      return res.data.data as {
        _id: string;
        fullName: string;
        uniqueID: string;
        password: string;
      };
    },
  });
}

export function useToggleRegUnitStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      memberId,
      isActive,
    }: {
      memberId: string;
      isActive: boolean;
    }) => {
      const res = await adminApi.patch(
        `/admin/registration-unit/members/${memberId}/status`,
        { isActive },
      );
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-reg-unit-members"] });
    },
  });
}

export function useLiveCheckInActivity(params?: {
  officerId?: string;
  method?: string;
}) {
  return useQuery({
    queryKey: ["admin-live-checkin-activity", params],
    queryFn: async () => {
      const res = await adminApi.get("/admin/registration-unit/activity", {
        params,
      });
      return res.data.data as LiveActivityItem[];
    },
    refetchInterval: 5_000,
  });
}

export function useAdminDefaulters(status?: string) {
  return useQuery({
    queryKey: ["admin-defaulters", status],
    queryFn: async () => {
      const res = await adminApi.get("/admin/defaulters", {
        params: status && status !== "ALL" ? { status } : undefined,
      });
      return res.data.data as {
        defaulters: DefaulterRow[];
        counts: {
          open: number;
          reviewed: number;
          resolved: number;
          total: number;
        };
      };
    },
    refetchInterval: 8_000,
  });
}

export function useUpdateDefaulterStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      defaulterId,
      status,
      adminNote,
    }: {
      defaulterId: string;
      status: "Open" | "Reviewed" | "Resolved";
      adminNote?: string;
    }) => {
      const res = await adminApi.patch(`/admin/defaulters/${defaulterId}`, {
        status,
        adminNote,
      });
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-defaulters"] });
    },
  });
}
