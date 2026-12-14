import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { BedDouble, CheckCircle2, Home, Sprout } from "lucide-react";
import { toast } from "react-toastify";
import {
  useAdminEvents,
  useAdminStats,
  useFamiliesSummary,
  useHostelsSummary,
  useSeedFamilies,
  useSeedHostels,
} from "@/features/admin/hooks/useAdminQueries";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const Route = createFileRoute("/admin/seeding")({
  component: AdminSeedingPage,
});

function AdminSeedingPage() {
  const { data: stats } = useAdminStats();
  const { data: eventsData } = useAdminEvents({ page: 1, limit: 50 });
  const events = eventsData?.events ?? [];

  const [selectedEventId, setSelectedEventId] = useState<string>("");

  useEffect(() => {
    if (!selectedEventId) {
      if (stats?.campEventId) {
        setSelectedEventId(stats.campEventId);
      } else if (events.length > 0) {
        setSelectedEventId(events[0]._id);
      }
    }
  }, [selectedEventId, stats?.campEventId, events]);

  const hostelSummary = useHostelsSummary(selectedEventId);
  const familySummary = useFamiliesSummary(selectedEventId);
  const seedHostels = useSeedHostels();
  const seedFamilies = useSeedFamilies();

  const handleSeedHostels = async () => {
    if (!selectedEventId) return toast.error("Please select an event first");
    try {
      await seedHostels.mutateAsync(selectedEventId);
      toast.success("Hostel rooms seeded successfully");
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to seed hostels");
    }
  };

  const handleSeedFamilies = async () => {
    if (!selectedEventId) return toast.error("Please select an event first");
    try {
      await seedFamilies.mutateAsync(selectedEventId);
      toast.success("Families seeded successfully");
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to seed families");
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Hostels & Families Seeding
          </h1>
          <p className="font-grotesk text-sm text-muted-foreground">
            Initialize hostel rooms and camp families idempotently for a camp
            event.
          </p>
        </div>

        <div className="w-full sm:w-72">
          <Select value={selectedEventId} onValueChange={setSelectedEventId}>
            <SelectTrigger className="rounded-full bg-white">
              <SelectValue placeholder="Select Camp Event" />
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

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Hostels Seeding Card */}
        <section className="flex flex-col justify-between rounded-3xl border border-black/5 bg-white p-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary-main/10 text-primary-main">
                <BedDouble className="h-5 w-5" />
              </span>
              {hostelSummary.data?.summary.seeded && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 font-grotesk text-xs font-medium text-emerald-800">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Seeded
                </span>
              )}
            </div>

            <div>
              <h2 className="text-xl font-semibold">Hostel Rooms</h2>
              <p className="mt-1 font-grotesk text-sm text-muted-foreground">
                Seeds all 58 Male rooms (Primate Henry Ndukuba, Archbishop
                Michael Fape, Bishop Olusola Odedeji, Bishop Peter Awelewa
                Floors) and 8 Female rooms (Mrs Lydia Odedeji Hostel), preserving
                all 9 RESERVED rooms.
              </p>
            </div>

            {hostelSummary.data?.summary && (
              <dl className="grid grid-cols-2 gap-3 rounded-2xl bg-[#f9fafb] p-4 text-sm">
                <div>
                  <dt className="font-grotesk text-xs text-muted-foreground">
                    Total Rooms
                  </dt>
                  <dd className="font-semibold">
                    {hostelSummary.data.summary.totalRooms} (
                    {hostelSummary.data.summary.maleRooms}M /{" "}
                    {hostelSummary.data.summary.femaleRooms}F)
                  </dd>
                </div>
                <div>
                  <dt className="font-grotesk text-xs text-muted-foreground">
                    Reserved Rooms
                  </dt>
                  <dd className="font-semibold">
                    {hostelSummary.data.summary.reservedRooms}
                  </dd>
                </div>
                <div>
                  <dt className="font-grotesk text-xs text-muted-foreground">
                    Occupied Beds
                  </dt>
                  <dd className="font-semibold">
                    {hostelSummary.data.summary.occupiedBeds} /{" "}
                    {hostelSummary.data.summary.totalCapacity}
                  </dd>
                </div>
                <div>
                  <dt className="font-grotesk text-xs text-muted-foreground">
                    Available Rooms
                  </dt>
                  <dd className="font-semibold">
                    {hostelSummary.data.summary.availableRooms}
                  </dd>
                </div>
              </dl>
            )}
          </div>

          <button
            type="button"
            onClick={handleSeedHostels}
            disabled={!selectedEventId || seedHostels.isPending}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary py-3 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-50"
          >
            <Sprout className="h-4 w-4" />
            {seedHostels.isPending ? "Seeding Hostels..." : "Seed Hostels"}
          </button>
        </section>

        {/* Families Seeding Card */}
        <section className="flex flex-col justify-between rounded-3xl border border-black/5 bg-white p-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary-main/10 text-primary-main">
                <Home className="h-5 w-5" />
              </span>
              {familySummary.data?.seeded && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 font-grotesk text-xs font-medium text-emerald-800">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Seeded
                </span>
              )}
            </div>

            <div>
              <h2 className="text-xl font-semibold">Camp Families</h2>
              <p className="mt-1 font-grotesk text-sm text-muted-foreground">
                Seeds the 12 camp families for the selected event so campers can
                be allocated into families.
              </p>
            </div>

            {familySummary.data && (
              <dl className="grid grid-cols-2 gap-3 rounded-2xl bg-[#f9fafb] p-4 text-sm">
                <div>
                  <dt className="font-grotesk text-xs text-muted-foreground">
                    Families Seeded
                  </dt>
                  <dd className="font-semibold">
                    {familySummary.data.totalFamilies}
                  </dd>
                </div>
                <div>
                  <dt className="font-grotesk text-xs text-muted-foreground">
                    Assigned Members
                  </dt>
                  <dd className="font-semibold">
                    {familySummary.data.totalMembers}
                  </dd>
                </div>
              </dl>
            )}
          </div>

          <button
            type="button"
            onClick={handleSeedFamilies}
            disabled={!selectedEventId || seedFamilies.isPending}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary py-3 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-50"
          >
            <Sprout className="h-4 w-4" />
            {seedFamilies.isPending ? "Seeding Families..." : "Seed Families"}
          </button>
        </section>
      </div>
    </div>
  );
}
