import { api } from "@/config/api";
import { useQuery } from "@tanstack/react-query";

export type Roommate = {
  _id?: string;
  fullName?: string;
  archdeaconry?: string;
  family?: string;
  phone?: string;
  bedNumber?: number;
  profilePicture?: string;
};

export type Room = {
  hostelName: string;
  block?: string;
  direction?: string | null;
  floor?: number | string;
  roomNumber?: number | string;
  bedNumber?: number;
  capacity?: number;
  occupiedCount?: number;
  roommates: Roommate[];
};

/* Flip to false once your backend endpoint exists */
const USE_MOCK = false;

async function fetchRealRoom(): Promise<Room | null> {
  try {
    const res = await api.get("/room/me");
    console.log("Room Details: ", res)
    return res.data?.data ?? res.data ?? null;
  } catch (err: any) {
    if (err?.response?.status === 404) return null;
    throw err;
  }
}

/* Test UI states: add ?state=error | notfound | alone | partial | slow */
async function fetchMockRoom(): Promise<Room | null> {
  const state = new URLSearchParams(window.location.search).get("state");
  await new Promise((r) => setTimeout(r, state === "slow" ? 6000 : 150));
  if (state === "error") throw new Error("Mock error");
  if (state === "notfound") return null;

  const mates: Roommate[] = [
    {
      _id: "1",
      fullName: "Ngozi Eze",
      archdeaconry: "Lagos Island",
      family: "Eagle Family",
      phone: "+234 801 234 5678",
      bedNumber: 1,
    },
    {
      _id: "2",
      fullName: "Halima Musa",
      archdeaconry: "Badagry",
      family: "Lion Family",
      phone: "+234 802 345 6789",
      bedNumber: 2,
    },
    {
      _id: "3",
      fullName: "Bisi Adeyemi",
      archdeaconry: "Ikorodu",
      family: "Eagle Family",
      bedNumber: 4,
    },
    {
      _id: "4",
      fullName: "Chidinma Obi",
      archdeaconry: "Ikeja",
      family: "Dove Family",
      phone: "+234 803 456 7890",
      bedNumber: 5,
    },
  ];

  if (state === "partial")
    return {
      hostelName: "Grace Hall",
      block: "Block B",
      floor: 2,
      bedNumber: 3,
      capacity: 6,
      roommates: mates,
    };

  return {
    hostelName: "Grace Hall",
    block: "Block B",
    floor: 2,
    roomNumber: 14,
    bedNumber: 3,
    capacity: 6,
    roommates: state === "alone" ? [] : mates,
  };
}

export function useGetMyRoom() {
  return useQuery<Room | null>({
    queryKey: ["my-room"],
    queryFn: USE_MOCK ? fetchMockRoom : fetchRealRoom,
    staleTime: 5 * 60 * 1000,
    retry: USE_MOCK ? false : 1,
  });
}
