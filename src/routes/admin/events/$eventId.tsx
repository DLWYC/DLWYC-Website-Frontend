import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Download, Search, Users } from "lucide-react";
import { toast } from "react-toastify";
import {
  downloadRegistrationsCsv,
  useEventRegistrations,
} from "@/features/admin/hooks/useAdminQueries";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/admin/events/$eventId")({
  component: AdminSubEventPage,
});

const initials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase() || "?";

function AdminSubEventPage() {
  const { eventId } = Route.useParams();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [exporting, setExporting] = useState<"event" | "all" | null>(null);

  const { data, isLoading, isError, refetch } = useEventRegistrations({
    eventId,
    search,
    page,
    limit: 25,
  });

  const handleExport = async (scope: "event" | "all") => {
    setExporting(scope);
    try {
      await downloadRegistrationsCsv(scope === "event" ? eventId : undefined);
      toast.success("CSV downloaded");
    } catch {
      toast.error("Failed to export CSV");
    } finally {
      setExporting(null);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-10 w-64 rounded-xl" />
        <Skeleton className="h-72 rounded-3xl" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="rounded-3xl border border-black/5 bg-white p-8 text-center">
        <p className="font-medium">Could not load event registrations</p>
        <button
          type="button"
          onClick={() => refetch()}
          className="mt-3 rounded-full bg-primary px-4 py-2 text-xs text-white hover:bg-primary/90"
        >
          Retry
        </button>
      </div>
    );
  }

  const { event, registrations, pagination } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <Link
            to="/admin/events"
            className="inline-flex items-center gap-1.5 font-grotesk text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Events
          </Link>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {event.eventTitle}
          </h1>
          <p className="font-grotesk text-sm text-muted-foreground">
            {pagination.total} registered camper
            {pagination.total === 1 ? "" : "s"} ·{" "}
            {new Date(event.eventDate).toLocaleDateString()} ·{" "}
            {event.eventLocation}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleExport("event")}
            disabled={exporting !== null}
            className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-4 py-2 text-xs font-medium hover:bg-black/5 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            {exporting === "event" ? "Exporting..." : "Export This Event (CSV)"}
          </button>
          <button
            type="button"
            onClick={() => handleExport("all")}
            disabled={exporting !== null}
            className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-4 py-2 text-xs font-medium hover:bg-black/5 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            {exporting === "all" ? "Exporting..." : "Export All Events (CSV)"}
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="flex items-center gap-3 rounded-3xl border border-black/5 bg-white p-4">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search registrants by name, unique ID, or family..."
            className="rounded-full pl-9"
          />
        </div>
        <span className="hidden items-center gap-1.5 font-grotesk text-xs text-muted-foreground sm:inline-flex">
          <Users className="h-3.5 w-3.5" />
          {pagination.total}
        </span>
      </div>

      {/* Registrants Table */}
      <div className="overflow-hidden rounded-3xl border border-black/5 bg-white">
        {registrations.length === 0 ? (
          <div className="p-10 text-center text-sm text-muted-foreground">
            No registered campers found for this event.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-black/5 bg-[#f9fafb] font-grotesk text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-5 py-3.5">Camper</th>
                  <th className="px-4 py-3.5">Unique ID</th>
                  <th className="px-4 py-3.5">Family</th>
                  <th className="px-4 py-3.5">Archdeaconry</th>
                  <th className="px-5 py-3.5">Reg. Code</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {registrations.map((reg) => (
                  <tr key={reg._id} className="hover:bg-black/[0.02]">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-main/10 text-xs font-semibold text-primary-main">
                          {reg.profilePicture ? (
                            <img
                              src={reg.profilePicture}
                              alt={reg.fullName}
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            initials(reg.fullName)
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-medium">{reg.fullName}</p>
                          <p className="truncate font-grotesk text-xs text-muted-foreground">
                            {reg.phoneNumber}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-grotesk text-xs font-medium">
                      {reg.uniqueID}
                    </td>
                    <td className="px-4 py-3.5">
                      {reg.family ? (
                        <span className="inline-block rounded-full bg-primary-main/10 px-2.5 py-0.5 text-xs font-medium text-primary-main">
                          {reg.family}
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          Unassigned
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      {reg.archdeaconry || "Not set"}
                    </td>
                    <td className="px-5 py-3.5 font-grotesk text-xs">
                      {reg.registrationCode || "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-black/5 px-5 py-3.5 text-xs">
            <span className="font-grotesk text-muted-foreground">
              Page {pagination.page} of {pagination.totalPages}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-full border border-black/10 px-3.5 py-1.5 disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-full bg-primary px-3.5 py-1.5 text-white hover:bg-primary/90 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
