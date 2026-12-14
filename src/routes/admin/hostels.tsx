import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { BedDouble, Building2, Lock, Users } from "lucide-react";
import {
  useAdminEvents,
  useAdminHostelDetail,
  useAdminStats,
  useHostelsSummary,
} from "@/features/admin/hooks/useAdminQueries";
import { MemberCard } from "@/components/Cards/MemberCard";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/admin/hostels")({
  component: AdminHostelsPage,
});

function AdminHostelsPage() {
  const { data: stats } = useAdminStats();
  const { data: eventsData } = useAdminEvents({ page: 1, limit: 50 });
  const events = eventsData?.events ?? [];

  const [selectedEventId, setSelectedEventId] = useState("");
  const [genderFilter, setGenderFilter] = useState<"ALL" | "Male" | "Female">(
    "ALL",
  );
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedEventId) {
      if (stats?.campEventId) {
        setSelectedEventId(stats.campEventId);
      } else if (events.length > 0) {
        setSelectedEventId(events[0]._id);
      }
    }
  }, [selectedEventId, stats?.campEventId, events]);

  const hostelsQuery = useHostelsSummary(selectedEventId);
  const allRooms = hostelsQuery.data?.rooms ?? [];
  const filteredRooms =
    genderFilter === "ALL"
      ? allRooms
      : allRooms.filter((r) => r.gender === genderFilter);

  useEffect(() => {
    if (filteredRooms.length > 0 && !selectedRoomId) {
      setSelectedRoomId(filteredRooms[0]._id);
    }
  }, [filteredRooms, selectedRoomId]);

  const detailQuery = useAdminHostelDetail(selectedRoomId);

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Hostel Rooms & Occupants
          </h1>
          <p className="font-grotesk text-sm text-muted-foreground">
            Inspect Male & Female hostel rooms, capacities, reserved rooms, and
            occupants.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
          <Select
            value={genderFilter}
            onValueChange={(v: "ALL" | "Male" | "Female") => {
              setGenderFilter(v);
              setSelectedRoomId(null);
            }}
          >
            <SelectTrigger className="w-full rounded-full bg-white sm:w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Hostels</SelectItem>
              <SelectItem value="Male">Male Hostel</SelectItem>
              <SelectItem value="Female">Female Hostel</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={selectedEventId}
            onValueChange={(val) => {
              setSelectedEventId(val);
              setSelectedRoomId(null);
            }}
          >
            <SelectTrigger className="w-full rounded-full bg-white sm:w-56">
              <SelectValue placeholder="Select Event" />
            </SelectTrigger>
            <SelectContent>
              {events.map((ev) => (
                <SelectItem key={ev._id} value={ev._id}>
                  {ev.eventTitle}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </header>

      {hostelsQuery.isLoading ? (
        <div className="grid gap-4 lg:grid-cols-3">
          <Skeleton className="h-96 rounded-3xl" />
          <Skeleton className="h-96 rounded-3xl lg:col-span-2" />
        </div>
      ) : filteredRooms.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-black/10 bg-white p-10 text-center text-sm text-muted-foreground">
          No hostel rooms found. Seed hostels on the Seeding page first.
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-3">
          {/* Room List */}
          <aside className="max-h-[75vh] space-y-2 overflow-y-auto rounded-3xl border border-black/5 bg-white p-4">
            <h2 className="px-2 font-grotesk text-xs uppercase tracking-wide text-muted-foreground">
              Rooms ({filteredRooms.length})
            </h2>
            <div className="space-y-1.5">
              {filteredRooms.map((room) => {
                const active = room._id === selectedRoomId;
                return (
                  <button
                    key={room._id}
                    type="button"
                    onClick={() => setSelectedRoomId(room._id)}
                    className={`flex w-full items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5 text-left text-sm transition-colors ${
                      active ? "bg-primary text-white" : "hover:bg-primary-main/10"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">{room.roomName}</p>
                      <p
                        className={`truncate font-grotesk text-[11px] ${
                          active ? "text-white/60" : "text-muted-foreground"
                        }`}
                      >
                        {room.gender} · {room.floor || room.hostelName}
                      </p>
                    </div>
                    {room.status === "RESERVED" ? (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 font-grotesk text-[11px] font-medium text-amber-800">
                        <Lock className="h-3 w-3" />
                        Reserved
                      </span>
                    ) : (
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 font-grotesk text-xs ${
                          active
                            ? "bg-white text-primary"
                            : "bg-black/5 text-muted-foreground"
                        }`}
                      >
                        {room.occupiedCount}/{room.capacity}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Room Detail + Occupants */}
          <section className="space-y-4 lg:col-span-2">
            {detailQuery.isLoading || !detailQuery.data ? (
              <div className="space-y-4 rounded-3xl border border-black/5 bg-white p-6">
                <Skeleton className="h-24 rounded-2xl" />
                <div className="grid gap-3 sm:grid-cols-2">
                  {[0, 1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-36 rounded-3xl" />
                  ))}
                </div>
              </div>
            ) : (
              <>
                <div className="rounded-2xl bg-primary p-5 text-white sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-grotesk text-xs text-white/70">
                        {detailQuery.data.room.hostelName} ·{" "}
                        {detailQuery.data.room.floor || "Ground Floor"}
                        {detailQuery.data.room.direction
                          ? ` · ${detailQuery.data.room.direction} Wing`
                          : ""}
                      </p>
                      <h2 className="mt-1 flex items-center gap-2 text-2xl font-semibold">
                        <Building2 className="h-5 w-5 text-white/90" />
                        {detailQuery.data.room.roomName}
                      </h2>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1.5 font-grotesk text-xs">
                        <BedDouble className="h-3.5 w-3.5" />
                        {detailQuery.data.room.occupiedCount} /{" "}
                        {detailQuery.data.room.capacity} beds
                      </span>
                      <span
                        className={`rounded-full px-3 py-1.5 font-grotesk text-xs font-medium ${
                          detailQuery.data.room.status === "RESERVED"
                            ? "bg-amber-200 text-amber-950"
                            : detailQuery.data.room.status === "FULL"
                              ? "bg-red-200 text-red-950"
                              : "bg-emerald-200 text-emerald-950"
                        }`}
                      >
                        {detailQuery.data.room.status}
                      </span>
                    </div>
                  </div>
                </div>

                {detailQuery.data.room.status === "RESERVED" ? (
                  <div className="rounded-3xl border border-amber-200 bg-amber-50 p-8 text-center text-sm text-amber-900">
                    This room is marked as <strong>RESERVED</strong> and is
                    excluded from camper allocation.
                    {detailQuery.data.room.note
                      ? ` (${detailQuery.data.room.note})`
                      : ""}
                  </div>
                ) : detailQuery.data.members.length === 0 ? (
                  <div className="flex flex-col items-center justify-center gap-2 rounded-3xl border border-dashed border-black/10 bg-white p-10 text-center text-sm text-muted-foreground">
                    <Users className="h-6 w-6 opacity-40" />
                    No campers allocated to this room yet.
                  </div>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {detailQuery.data.members.map((member) => (
                      <MemberCard key={member._id} member={member} />
                    ))}
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
