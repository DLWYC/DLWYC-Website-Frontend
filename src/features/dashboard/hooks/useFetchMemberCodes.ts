import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { api } from "@/config/api";

export type TicketStatus = "Used" | "Not Used";

export interface MemberRecord {
  _id: string;
  userName: string;
  code: string;
  status: TicketStatus;
  usageTime: string | null;
}

interface RawCode {
  _id: string;
  code: string;
  status: TicketStatus;
  usageTime: string | null;
  user: { _id: string; fullName: string } | null;
}

interface CodesResponse {
  message: string;
  data: {
    _id: string;
    codes: RawCode[];
  };
}

const selectRows = (res: CodesResponse): MemberRecord[] => {
  const codes = res?.data?.codes;
  if (!Array.isArray(codes)) return [];

  return codes.map((c) => ({
    _id: c._id,
    userName: c.user?.fullName ?? "—",
    code: c.code,
    status: c.status,
    usageTime: c.usageTime,
  }));
};

export function useFetchMemberCodes(eventId: string) {
  return useQuery({
    queryKey: ["member-codes", eventId],
    queryFn: async ({ signal }) => {
      const res = await api.get(
        `/events/member-codes?eventID=${encodeURIComponent(eventId)}`,
        { signal },
      );
      return res.data as CodesResponse;
    },
    enabled: Boolean(eventId),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
    gcTime: 5 * 60_000,
    refetchOnWindowFocus: false,
    select: selectRows,
  });
}
