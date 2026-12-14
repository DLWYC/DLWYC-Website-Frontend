import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Crown, Download, Shield, Users } from "lucide-react";
import { toast } from "react-toastify";
import {
  downloadFamilyMembersCsv,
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
  const [exportingScope, setExportingScope] = useState<"all" | "family" | null>(
    null,
  );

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

  const handleExportAllFamilies = async () => {
    if (!selectedEventId) return;
    setExportingScope("all");
    try {
      await downloadFamilyMembersCsv({ eventId: selectedEventId });
      toast.success("Exported all camp family members");
    } catch {
      toast.error("Failed to export family members CSV");
    } finally {
      setExportingScope(null);
    }
  };

  const handleExportSelectedFamily = async () => {
    if (!selectedFamilyId || !detailQuery.data?.family) return;
    setExportingScope("family");
    try {
      await downloadFamilyMembersCsv({
        familyId: selectedFamilyId,
        familyName: detailQuery.data.family.name,
      });
      toast.success(`Exported ${detailQuery.data.family.name} members`);
    } catch {
      toast.error("Failed to export family members CSV");
    } finally {
      setExportingScope(null);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Camp Families
          </h1>
          <p className="font-grotesk text-sm text-muted-foreground">
            Inspect each family, its leadership, and export member details.
          </p>
        </div>

        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={handleExportAllFamilies}
            disabled={!selectedEventId || families.length === 0 || exportingScope !== null}
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-primary/90 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            {exportingScope === "all"
              ? "Exporting..."
              : "Export All Families (CSV)"}
          </button>

          <div className="w-full sm:w-64">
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
          <aside className="space-y-2.5 rounded-2xl border border-black/5 bg-white p-4">
            <h2 className="px-2 font-grotesk text-xs uppercase tracking-wide text-muted-foreground">
              All Families ({families.length})
            </h2>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-1">
              {families.map((fam) => {
                const active = fam._id === selectedFamilyId;
                return (
                  <button
                    key={fam._id}
                    type="button"
                    onClick={() => setSelectedFamilyId(fam._id)}
                    className={`flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 text-left text-sm transition-colors ${
                      active
                        ? "bg-primary text-white"
                        : "hover:bg-primary-main/10"
                    }`}
                  >
                    <span className="truncate font-medium">{fam.name}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 font-grotesk text-xs ${
                        active
                          ? "bg-white text-primary"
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
              <div className="space-y-4 rounded-2xl border border-black/5 bg-white p-6">
                <Skeleton className="h-24 rounded-2xl" />
                <div className="grid gap-3 sm:grid-cols-2">
                  {[0, 1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-36 rounded-2xl" />
                  ))}
                </div>
              </div>
            ) : (
              <>
                <div className="rounded-2xl bg-primary p-5 text-white sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-grotesk text-xs text-white/70">
                        Family #{detailQuery.data.family.code}
                      </p>
                      <h2 className="mt-1 flex items-center gap-2 text-2xl font-semibold">
                        <Crown className="h-5 w-5 text-white/90" />
                        {detailQuery.data.family.name}
                      </h2>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1.5 font-grotesk text-xs">
                        <Users className="h-3.5 w-3.5" />
                        {detailQuery.data.members.length} members
                      </span>
                      <button
                        type="button"
                        onClick={handleExportSelectedFamily}
                        disabled={
                          detailQuery.data.members.length === 0 ||
                          exportingScope !== null
                        }
                        className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 font-grotesk text-xs font-medium text-primary transition-colors hover:bg-white/90 disabled:opacity-50"
                      >
                        <Download className="h-3.5 w-3.5" />
                        {exportingScope === "family"
                          ? "Exporting..."
                          : "Export Family (CSV)"}
                      </button>
                    </div>
                  </div>

                  {(detailQuery.data.family.leader ||
                    detailQuery.data.family.asstLeader) && (
                    <div className="mt-4 flex flex-wrap gap-4 border-t border-white/15 pt-4 text-xs">
                      {detailQuery.data.family.leader && (
                        <span className="inline-flex items-center gap-1.5 text-white/85">
                          <Shield className="h-3.5 w-3.5 text-white" />
                          Leader: {detailQuery.data.family.leader.fullName}
                        </span>
                      )}
                      {detailQuery.data.family.asstLeader && (
                        <span className="inline-flex items-center gap-1.5 text-white/85">
                          <Shield className="h-3.5 w-3.5 text-white/70" />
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
