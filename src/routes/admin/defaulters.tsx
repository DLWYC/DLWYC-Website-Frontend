import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  QrCode,
  RefreshCw,
  ShieldAlert,
  Ticket,
} from "lucide-react";
import { toast } from "react-toastify";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useAdminDefaulters,
  useUpdateDefaulterStatus,
} from "@/features/admin/hooks/useRegistrationUnitAdmin";

export const Route = createFileRoute("/admin/defaulters")({
  component: AdminDefaultersPage,
});

function formatGap(seconds: number) {
  if (seconds < 60) return `${seconds}s apart`;
  const mins = Math.floor(seconds / 60);
  const rem = seconds % 60;
  if (mins < 60) return rem > 0 ? `${mins}m ${rem}s apart` : `${mins}m apart`;
  const hrs = Math.floor(mins / 60);
  const remM = mins % 60;
  return `${hrs}h ${remM}m apart`;
}

function AdminDefaultersPage() {
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const { data, isLoading, refetch, isFetching } =
    useAdminDefaulters(statusFilter);
  const { mutate: updateStatus, isPending: updating } =
    useUpdateDefaulterStatus();

  const handleStatusChange = (
    defaulterId: string,
    status: "Open" | "Reviewed" | "Resolved",
  ) => {
    updateStatus(
      { defaulterId, status },
      {
        onSuccess: () => toast.success(`Marked as ${status}`),
        onError: () => toast.error("Failed to update status"),
      },
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-col gap-4 rounded-2xl bg-primary p-5 text-white sm:flex-row sm:items-end sm:justify-between sm:p-6">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/25 px-3 py-1 font-grotesk text-[11px] font-medium text-red-100">
            <ShieldAlert className="h-3.5 w-3.5" />
            Duplicate Ticket &amp; QR Security Alerts
          </span>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
            Defaulters
          </h1>
          <p className="mt-1 font-grotesk text-xs text-white/80 sm:text-sm">
            Attendees flagged for duplicate check-in attempts using the same QR
            code or Ticket ID.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void refetch()}
          className="inline-flex items-center gap-1.5 self-start rounded-full bg-white px-4 py-2 text-xs font-medium text-primary hover:bg-white/90 sm:self-auto"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`}
          />
          Refresh Alerts
        </button>
      </header>

      {/* Counts + Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-black/5 bg-white p-4">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: "ALL", label: `All (${data?.counts.total ?? 0})` },
              { id: "Open", label: `Open (${data?.counts.open ?? 0})` },
              {
                id: "Reviewed",
                label: `Reviewed (${data?.counts.reviewed ?? 0})`,
              },
              {
                id: "Resolved",
                label: `Resolved (${data?.counts.resolved ?? 0})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`rounded-full px-3.5 py-1.5 font-grotesk text-xs font-medium transition-colors ${
                statusFilter === tab.id
                  ? "bg-primary text-white"
                  : "bg-[#f4f6f9] text-muted-foreground hover:text-primary-main"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Defaulters List */}
      <div className="overflow-hidden rounded-3xl border border-black/5 bg-white">
        {isLoading ? (
          <div className="space-y-3 p-5">
            <Skeleton className="h-16 w-full rounded-xl" />
            <Skeleton className="h-16 w-full rounded-xl" />
          </div>
        ) : !data || data.defaulters.length === 0 ? (
          <div className="p-12 text-center">
            <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-500" />
            <p className="mt-2 text-sm font-medium text-primary-main">
              No defaulters flagged
            </p>
            <p className="mt-1 font-grotesk text-xs text-muted-foreground">
              Any duplicate QR code or Ticket ID check-in attempts will appear
              here immediately.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-black/5">
            {data.defaulters.map((d) => (
              <div
                key={d._id}
                className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-0.5 font-grotesk text-xs font-semibold text-reddish">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      {d.possibleOutcome}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 font-grotesk text-xs font-medium text-amber-900">
                      <Clock className="h-3 w-3" />
                      {formatGap(d.timeDifferenceSeconds)}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-primary-main/10 px-2.5 py-0.5 font-grotesk text-xs font-medium text-primary-main">
                      {d.method === "QR Code" ? (
                        <QrCode className="h-3 w-3" />
                      ) : (
                        <Ticket className="h-3 w-3" />
                      )}
                      {d.method}
                    </span>
                  </div>

                  <div>
                    <p className="text-base font-semibold text-primary-main">
                      {d.attendeeName}{" "}
                      <span className="font-grotesk text-xs font-normal text-muted-foreground">
                        ({d.attendeeUniqueID} · Ticket{" "}
                        {d.ticketId || "N/A"})
                      </span>
                    </p>
                    <p className="font-grotesk text-xs text-muted-foreground">
                      Event: <strong className="text-primary-main">{d.eventTitle}</strong>
                    </p>
                  </div>

                  <div className="grid gap-1 font-grotesk text-xs text-muted-foreground sm:grid-cols-2 sm:gap-4">
                    <p>
                      1st Check-In:{" "}
                      <strong className="text-primary-main">
                        {d.originalCheckInAt
                          ? new Date(d.originalCheckInAt).toLocaleString([], {
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : "Unknown"}
                      </strong>{" "}
                      by {d.originalOfficerName}
                    </p>
                    <p>
                      2nd Attempt:{" "}
                      <strong className="text-reddish">
                        {new Date(d.duplicateAttemptAt).toLocaleString([], {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </strong>{" "}
                      by {d.attemptedByOfficerName} (
                      {d.attemptedByOfficerUniqueID})
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-3 py-1 font-grotesk text-xs font-semibold ${
                      d.status === "Open"
                        ? "bg-red-100 text-reddish"
                        : d.status === "Reviewed"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-emerald-100 text-emerald-800"
                    }`}
                  >
                    {d.status}
                  </span>
                  {d.status !== "Reviewed" && (
                    <button
                      type="button"
                      disabled={updating}
                      onClick={() => handleStatusChange(d._id, "Reviewed")}
                      className="rounded-full border border-black/10 bg-white px-3 py-1.5 text-xs font-medium text-primary-main hover:bg-black/5"
                    >
                      Mark Reviewed
                    </button>
                  )}
                  {d.status !== "Resolved" && (
                    <button
                      type="button"
                      disabled={updating}
                      onClick={() => handleStatusChange(d._id, "Resolved")}
                      className="rounded-full bg-primary px-3 py-1.5 text-xs font-medium text-white hover:bg-primary/90"
                    >
                      Resolve
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
