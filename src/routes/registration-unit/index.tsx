import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  CloudOff,
  QrCode,
  RefreshCw,
  Search,
  Ticket,
  Users,
  Wifi,
  X,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { QrCameraScanner } from "@/features/admin/checkIn/QrCameraScanner";
import { useCheckInEngine } from "@/features/admin/checkIn/useCheckInEngine";
import {
  type CheckInAttendee,
  normalizeText,
} from "@/features/admin/checkIn/offlineCheckInStore";

export const Route = createFileRoute("/registration-unit/")({
  validateSearch: (search: Record<string, unknown>): { eventId?: string } => ({
    eventId: typeof search.eventId === "string" ? search.eventId : undefined,
  }),
  component: RegistrationUnitDashboardPage,
});

const initials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase() || "?";

function RegistrationUnitDashboardPage() {
  const { eventId: initialEventId = "" } = Route.useSearch();
  const [selectedEventId, setSelectedEventId] = useState(initialEventId);
  const [scannerActive, setScannerActive] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "pending" | "checked_in"
  >("all");
  const lastAutoCheckedInputRef = useRef("");

  const {
    events,
    roster,
    loadingRoster,
    rosterError,
    isOnline,
    pendingCount,
    syncing,
    banner,
    stats,
    clearBanner,
    refreshRoster,
    flushQueue,
    handleQrScan,
    handleTicketIdCheckIn,
    checkInSingleAttendee,
    filterAttendees,
  } = useCheckInEngine(selectedEventId);

  useEffect(() => {
    if (initialEventId) {
      setSelectedEventId(initialEventId);
      return;
    }
    if (!selectedEventId && events.length > 0) {
      setSelectedEventId(events[0]._id);
    }
  }, [initialEventId, selectedEventId, events]);

  // Method B: Auto-check-in immediately when an exact Ticket ID is typed
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (!roster || trimmed.length < 4) return;
    if (lastAutoCheckedInputRef.current === trimmed) return;

    const norm = normalizeText(trimmed);
    const exactTicketMatch = roster.attendees.find(
      (a) =>
        normalizeText(a.ticketId) === norm ||
        normalizeText(a.registrationCode) === norm ||
        normalizeText(a.reference) === norm,
    );

    if (exactTicketMatch) {
      lastAutoCheckedInputRef.current = trimmed;
      void checkInSingleAttendee(exactTicketMatch, "Ticket ID");
    }
  }, [searchInput, roster, checkInSingleAttendee]);

  const onQrDecoded = async (rawText: string) => {
    const { searchFill } = await handleQrScan(rawText);
    if (searchFill) {
      lastAutoCheckedInputRef.current = searchFill;
      setSearchInput(searchFill);
    }
  };

  const onTicketSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchInput.trim();
    if (!trimmed) return;
    lastAutoCheckedInputRef.current = trimmed;
    await handleTicketIdCheckIn(trimmed);
  };

  const filteredAttendees = useMemo(() => {
    const base = filterAttendees(searchInput);
    const byStatus =
      statusFilter === "all"
        ? base
        : statusFilter === "checked_in"
          ? base.filter((a) => a.checkedInStatus)
          : base.filter((a) => !a.checkedInStatus);

    return [...byStatus].sort((a, b) => {
      if (a.checkedInStatus !== b.checkedInStatus) {
        return a.checkedInStatus ? -1 : 1;
      }
      if (a.checkedInTime && b.checkedInTime) {
        return (
          new Date(b.checkedInTime).getTime() -
          new Date(a.checkedInTime).getTime()
        );
      }
      return a.fullName.localeCompare(b.fullName);
    });
  }, [filterAttendees, searchInput, statusFilter]);

  const activeEventTitle =
    roster?.event.eventTitle ||
    events.find((e) => e._id === selectedEventId)?.eventTitle ||
    "Select an Event";

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <header className="flex flex-col gap-4 rounded-2xl bg-primary p-5 text-white sm:flex-row sm:items-end sm:justify-between sm:p-6">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 font-grotesk text-[11px] font-medium text-white">
              <QrCode className="h-3.5 w-3.5" />
              Check-In Desk
            </span>
            {isOnline ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/20 px-3 py-1 font-grotesk text-[11px] font-medium text-emerald-100">
                <Wifi className="h-3 w-3" />
                Online
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/25 px-3 py-1 font-grotesk text-[11px] font-medium text-amber-100">
                <CloudOff className="h-3 w-3" />
                Offline Mode (Saved Locally)
              </span>
            )}
            {pendingCount > 0 && (
              <button
                type="button"
                onClick={() => void flushQueue()}
                disabled={!isOnline || syncing}
                className="inline-flex items-center gap-1.5 rounded-full bg-yellow/90 px-3 py-1 font-grotesk text-[11px] font-semibold text-primary-main hover:bg-yellow disabled:opacity-70"
              >
                <RefreshCw
                  className={`h-3 w-3 ${syncing ? "animate-spin" : ""}`}
                />
                {syncing ? "Syncing..." : `${pendingCount} Pending Sync`}
              </button>
            )}
          </div>

          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Event Check-In
          </h1>
          <p className="font-grotesk text-xs text-white/80 sm:text-sm">
            {activeEventTitle}
            {roster?.syncedAt
              ? ` · Roster cached ${new Date(roster.syncedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
              : ""}
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:items-end">
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Select event for check-in"
              value={selectedEventId}
              onChange={(e) => {
                setSelectedEventId(e.target.value);
                setSearchInput("");
                clearBanner();
              }}
              className="h-9 max-w-[260px] rounded-full border border-white/20 bg-white/10 px-3.5 font-grotesk text-xs font-medium text-white outline-none focus:bg-white focus:text-primary-main"
            >
              {events.length === 0 ? (
                <option value="" className="text-primary-main">
                  Loading events...
                </option>
              ) : (
                events.map((ev) => (
                  <option
                    key={ev._id}
                    value={ev._id}
                    className="text-primary-main"
                  >
                    {ev.eventTitle}
                  </option>
                ))
              )}
            </select>

            <button
              type="button"
              onClick={() =>
                selectedEventId && void refreshRoster(selectedEventId)
              }
              disabled={!selectedEventId || loadingRoster}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-3.5 text-xs font-medium text-primary hover:bg-white/90 disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loadingRoster ? "animate-spin" : ""}`}
              />
              Refresh Roster
            </button>
          </div>

          {roster && (
            <div className="flex items-center gap-3 font-grotesk text-xs text-white/85">
              <span>
                <strong className="text-white">{stats.checkedIn}</strong> Checked
                In
              </span>
              <span>·</span>
              <span>
                <strong className="text-white">{stats.remaining}</strong>{" "}
                Remaining
              </span>
              <span>·</span>
              <span>
                <strong className="text-white">{stats.total}</strong> Total
              </span>
            </div>
          )}
        </div>
      </header>

      {/* Instant Check-In Result / Duplicate Warning Banner */}
      {banner && (
        <div
          role="status"
          className={`flex items-start justify-between gap-3 rounded-2xl border p-4 shadow-sm ${
            banner.kind === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-950"
              : banner.kind === "already"
                ? "border-amber-300 bg-amber-50 text-amber-950"
                : "border-red-200 bg-red-50 text-red-950"
          }`}
        >
          <div className="flex items-start gap-3">
            {banner.kind === "success" ? (
              <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600" />
            ) : banner.kind === "already" ? (
              <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-amber-600" />
            ) : (
              <AlertCircle className="mt-0.5 h-6 w-6 shrink-0 text-reddish" />
            )}
            <div className="space-y-1">
              <p className="text-base font-semibold">{banner.title}</p>
              <p className="font-grotesk text-xs opacity-85">
                {banner.subtitle}
              </p>
              {banner.attendee && (
                <div className="mt-1.5 flex flex-wrap gap-2 font-grotesk text-[11px]">
                  <span className="rounded-full bg-white/70 px-2.5 py-0.5 font-medium">
                    ID: {banner.attendee.uniqueID}
                  </span>
                  {banner.attendee.family && (
                    <span className="rounded-full bg-white/70 px-2.5 py-0.5 font-medium">
                      {banner.attendee.family}
                    </span>
                  )}
                  {banner.attendee.archdeaconry && (
                    <span className="rounded-full bg-white/70 px-2.5 py-0.5 font-medium">
                      {banner.attendee.archdeaconry}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={clearBanner}
            aria-label="Dismiss notification"
            className="rounded-full p-1 opacity-60 hover:bg-black/5 hover:opacity-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Method A & Method B Grid */}
      <div className="grid gap-5 lg:grid-cols-2">
        <QrCameraScanner
          active={scannerActive}
          onScan={onQrDecoded}
          onToggle={() => setScannerActive((s) => !s)}
        />

        {/* Method B: Ticket ID & Instant Search */}
        <div className="flex flex-col justify-between rounded-3xl border border-black/5 bg-white p-4 sm:p-5">
          <div>
            <h2 className="text-base font-semibold text-primary-main">
              Method B: Ticket ID / Attendee Lookup
            </h2>
            <p className="font-grotesk text-xs text-muted-foreground">
              Type the Ticket ID (e.g. 87986) to auto check-in immediately, or
              search by attendee name.
            </p>

            <form onSubmit={onTicketSubmit} className="mt-4 flex gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={searchInput}
                  onChange={(e) => {
                    setSearchInput(e.target.value);
                    if (!e.target.value.trim()) {
                      lastAutoCheckedInputRef.current = "";
                    }
                  }}
                  placeholder="Ticket ID (e.g. 87986) or attendee name..."
                  className="h-11 rounded-full pl-9 pr-9 text-sm"
                  autoComplete="off"
                />
                {searchInput && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchInput("");
                      lastAutoCheckedInputRef.current = "";
                    }}
                    aria-label="Clear search"
                    className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:bg-black/5"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <button
                type="submit"
                disabled={!searchInput.trim() || !roster}
                className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-primary px-5 text-xs font-medium text-white hover:bg-primary/90 disabled:opacity-40"
              >
                <Ticket className="h-4 w-4" />
                Check In
              </button>
            </form>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2.5 rounded-2xl bg-[#f4f6f9] p-3 text-center">
            <div>
              <p className="font-grotesk text-[11px] uppercase text-muted-foreground">
                Registered
              </p>
              <p className="text-xl font-semibold text-primary-main">
                {stats.total}
              </p>
            </div>
            <div>
              <p className="font-grotesk text-[11px] uppercase text-muted-foreground">
                Checked In
              </p>
              <p className="text-xl font-semibold text-emerald-700">
                {stats.checkedIn}
              </p>
            </div>
            <div>
              <p className="font-grotesk text-[11px] uppercase text-muted-foreground">
                Remaining
              </p>
              <p className="text-xl font-semibold text-primary">
                {stats.remaining}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Attendee Roster List */}
      <div className="overflow-hidden rounded-3xl border border-black/5 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/5 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-primary-main" />
            <h3 className="text-sm font-semibold text-primary-main">
              Event Roster ({filteredAttendees.length})
            </h3>
          </div>
          <div className="flex gap-1.5">
            {(
              [
                { id: "all", label: "All" },
                { id: "pending", label: "Pending" },
                { id: "checked_in", label: "Checked In" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`rounded-full px-3 py-1 font-grotesk text-xs font-medium transition-colors ${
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

        {loadingRoster && !roster ? (
          <div className="space-y-3 p-5">
            <Skeleton className="h-12 w-full rounded-xl" />
            <Skeleton className="h-12 w-full rounded-xl" />
            <Skeleton className="h-12 w-full rounded-xl" />
          </div>
        ) : rosterError && !roster ? (
          <div className="p-8 text-center">
            <p className="text-sm font-medium text-primary-main">
              {rosterError}
            </p>
            <button
              type="button"
              onClick={() =>
                selectedEventId && void refreshRoster(selectedEventId)
              }
              className="mt-3 rounded-full bg-primary px-4 py-2 text-xs text-white hover:bg-primary/90"
            >
              Retry Download
            </button>
          </div>
        ) : filteredAttendees.length === 0 ? (
          <div className="p-10 text-center font-grotesk text-sm text-muted-foreground">
            No matching attendees found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-black/5 bg-[#f9fafb] font-grotesk text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-5 py-3">Attendee</th>
                  <th className="px-4 py-3">Ticket ID</th>
                  <th className="px-4 py-3">Family</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {filteredAttendees
                  .slice(0, 100)
                  .map((attendee: CheckInAttendee) => (
                    <tr key={attendee._id} className="hover:bg-black/[0.02]">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-main/10 text-xs font-semibold text-primary-main">
                            {attendee.profilePicture ? (
                              <img
                                src={attendee.profilePicture}
                                alt={attendee.fullName}
                                loading="lazy"
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              initials(attendee.fullName)
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-medium text-primary-main">
                              {attendee.fullName}
                            </p>
                            <p className="truncate font-grotesk text-xs text-muted-foreground">
                              {attendee.uniqueID}
                              {attendee.archdeaconry
                                ? ` · ${attendee.archdeaconry}`
                                : ""}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-grotesk text-xs font-semibold text-primary-main">
                        {attendee.ticketId || "-"}
                      </td>
                      <td className="px-4 py-3">
                        {attendee.family ? (
                          <span className="inline-block rounded-full bg-primary-main/10 px-2.5 py-0.5 text-xs font-medium text-primary-main">
                            {attendee.family}
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            Unassigned
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {attendee.checkedInStatus ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 font-grotesk text-xs font-medium text-emerald-800">
                              <CheckCircle2 className="h-3 w-3" />
                              Checked In
                              {attendee.checkedInTime
                                ? ` · ${new Date(attendee.checkedInTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
                                : ""}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 font-grotesk text-xs font-medium text-slate-600">
                              Pending
                            </span>
                          )}
                          {attendee.flaggedDuplicate && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 font-grotesk text-[11px] font-semibold text-reddish">
                              <AlertTriangle className="h-3 w-3" />
                              Flagged Duplicate
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-3 text-right">
                        {attendee.checkedInStatus ? (
                          <span className="font-grotesk text-xs text-emerald-700">
                            Verified
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              void checkInSingleAttendee(attendee, "Manual")
                            }
                            className="rounded-full bg-primary px-3.5 py-1.5 text-xs font-medium text-white hover:bg-primary/90"
                          >
                            Check In
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
            {filteredAttendees.length > 100 && (
              <p className="border-t border-black/5 px-5 py-3 text-center font-grotesk text-xs text-muted-foreground">
                Showing first 100 matches — type a name or Ticket ID to narrow
                down.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
