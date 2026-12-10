import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Crown, Shield, Users } from "lucide-react";
import {
  useAdminEvents,
  useAdminFamilies,
  useAdminFamilyDetail,
  useAdminStats,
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

export const Route = createFileRoute("/admin/families")({
  component: AdminFamiliesPage,
});

function AdminFamiliesPage() {
  const { data: stats } = useAdminStats();
  const { data: eventsData } = useAdminEvents({ page: 1, limit: 50 });
  const events = eventsData?.events ?? [];

  const [selectedEventId, setSelectedEventId] = useState("");
  const [selectedFamilyId, setSelectedFamilyId] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedEventId) {
      if (stats?.campEventId) {
        setSelectedEventId(stats.campEventId);
      } else if (events.length > 0) {
        setSelectedEventId(events[0]._id);
      }
    }
  }, [selectedEventId, stats?.campEventId, events]);

  const familiesQuery = useAdminFamilies(selectedEventId);
  const families = familiesQuery.data ?? [];

  useEffect(() => {
    if (families.length > 0 && !selectedFamilyId) {
      setSelectedFamilyId(families[0]._id);
    }
  }, [families, selectedFamilyId]);

  const detailQuery = useAdminFamilyDetail(selectedFamilyId);

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Camp Families
          </h1>
          <p className="font-grotesk text-sm text-muted-foreground">
            Inspect each family, its leadership, and all allocated members.
          </p>
        </div>

        <div className="w-full sm:w-72">
          <Select
            value={selectedEventId}
            onValueChange={(val) => {
              setSelectedEventId(val);
              setSelectedFamilyId(null);
            }}
          >
            <SelectTrigger className="rounded-full bg-white">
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

      {familiesQuery.isLoading ? (
        <div className="grid gap-4 lg:grid-cols-3">
          <Skeleton className="h-96 rounded-3xl" />
          <Skeleton className="h-96 rounded-3xl lg:col-span-2" />
        </div>
      ) : families.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-black/10 bg-white p-10 text-center text-sm text-muted-foreground">
          No families found for this event. Seed families on the Seeding page
          first.
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-3">
          {/* Family List */}
          <aside className="space-y-2.5 rounded-3xl border border-black/5 bg-white p-4">
            <h2 className="px-2 font-grotesk text-xs uppercase tracking-wide text-muted-foreground">
              All Families ({families.length})
            </h2>
            <div className="space-y-1.5">
              {families.map((fam) => {
                const active = fam._id === selectedFamilyId;
                return (
                  <button
                    key={fam._id}
                    type="button"
                    onClick={() => setSelectedFamilyId(fam._id)}
                    className={`flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 text-left text-sm transition-colors ${
                      active
                        ? "bg-[#0b0b0b] text-white"
                        : "hover:bg-black/5"
                    }`}
                  >
                    <span className="truncate font-medium">{fam.name}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 font-grotesk text-xs ${
                        active
                          ? "bg-[#b6f23a] text-black"
                          : "bg-black/5 text-muted-foreground"
                      }`}
                    >
                      {fam.memberCount}
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Family Detail + Members */}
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
                <div className="rounded-3xl bg-[#0b0b0b] p-6 text-white">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-grotesk text-xs text-white/60">
                        Family #{detailQuery.data.family.code}
                      </p>
                      <h2 className="mt-1 flex items-center gap-2 text-2xl font-semibold">
                        <Crown className="h-5 w-5 text-[#b6f23a]" />
                        {detailQuery.data.family.name}
                      </h2>
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 font-grotesk text-xs">
                      <Users className="h-3.5 w-3.5" />
                      {detailQuery.data.members.length} members
                    </span>
                  </div>

                  {(detailQuery.data.family.leader ||
                    detailQuery.data.family.asstLeader) && (
                    <div className="mt-4 flex flex-wrap gap-4 border-t border-white/10 pt-4 text-xs">
                      {detailQuery.data.family.leader && (
                        <span className="inline-flex items-center gap-1.5 text-white/80">
                          <Shield className="h-3.5 w-3.5 text-[#b6f23a]" />
                          Leader: {detailQuery.data.family.leader.fullName}
                        </span>
                      )}
                      {detailQuery.data.family.asstLeader && (
                        <span className="inline-flex items-center gap-1.5 text-white/80">
                          <Shield className="h-3.5 w-3.5 text-white/60" />
                          Asst: {detailQuery.data.family.asstLeader.fullName}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {detailQuery.data.members.length === 0 ? (
                  <div className="rounded-3xl border border-dashed border-black/10 bg-white p-10 text-center text-sm text-muted-foreground">
                    No members assigned to this family yet.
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
