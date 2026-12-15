import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { regUnitApi } from "../../registrationUnit/api/regUnitApi";
import {
  type CheckInAttendee,
  type CheckInEventMeta,
  type CheckInMethod,
  type CheckInRoster,
  enqueuePendingCheckIn,
  getCachedEventsList,
  getPendingQueue,
  getRosterFromCache,
  matchAttendeeByQr,
  matchAttendeeByTicketId,
  normalizeText,
  parseQrPayload,
  removePendingCheckIns,
  saveCachedEventsList,
  saveRosterToCache,
} from "./offlineCheckInStore";

export type CheckInBanner = {
  id: string;
  kind: "success" | "already" | "error";
  title: string;
  subtitle: string;
  eventTitle?: string;
  attendee?: CheckInAttendee;
  timestamp: string;
};

export function useCheckInEngine(selectedEventId: string) {
  const [events, setEvents] = useState<CheckInEventMeta[]>(() =>
    getCachedEventsList(),
  );
  const [roster, setRoster] = useState<CheckInRoster | null>(null);
  const [loadingRoster, setLoadingRoster] = useState(false);
  const [rosterError, setRosterError] = useState<string | null>(null);

  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true,
  );
  const [pendingCount, setPendingCount] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [banner, setBanner] = useState<CheckInBanner | null>(null);

  const syncingRef = useRef(false);
  const rosterRef = useRef<CheckInRoster | null>(null);
  rosterRef.current = roster;

  // Track browser online/offline state
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Load events list (online first, fallback to cached)
  useEffect(() => {
    let cancelled = false;
    async function loadEvents() {
      try {
        const res = await regUnitApi.get("/registration-unit/events", {
          timeout: 8000,
        });
        const list: CheckInEventMeta[] = (res.data?.data?.events ?? []).map(
          (e: CheckInEventMeta) => ({
            _id: e._id,
            eventTitle: e.eventTitle,
            eventDate: e.eventDate,
            eventLocation: e.eventLocation,
            eventTime: e.eventTime,
          }),
        );
        if (!cancelled && list.length > 0) {
          setEvents(list);
          void saveCachedEventsList(list);
        }
      } catch {
        // Offline or slow 3G — keep cached events list
      }
    }
    void loadEvents();
    return () => {
      cancelled = true;
    };
  }, []);

  // Flush pending offline check-ins to backend
  const flushQueue = useCallback(async (targetEventId?: string) => {
    const eid = targetEventId || selectedEventId;
    if (!eid || syncingRef.current) return;
    if (typeof navigator !== "undefined" && !navigator.onLine) return;

    const pending = await getPendingQueue(eid);
    setPendingCount(pending.length);
    if (pending.length === 0) return;

    syncingRef.current = true;
    setSyncing(true);
    try {
      const res = await regUnitApi.post(
        `/registration-unit/events/${eid}/check-in/sync`,
        { records: pending },
        { timeout: 10_000 },
      );
      const results = (res.data?.data?.results ?? []) as Array<{
        clientId: string;
        status: number;
      }>;
      // Remove successfully processed (200) or permanently invalid (400/404) items
      const resolvedIds = results
        .filter((r) => r.status === 200 || r.status === 400 || r.status === 404)
        .map((r) => r.clientId);

      if (resolvedIds.length > 0) {
        await removePendingCheckIns(resolvedIds);
      }
      const remaining = await getPendingQueue(eid);
      setPendingCount(remaining.length);
    } catch {
      // Network still flaky; keep items safely in queue
    } finally {
      syncingRef.current = false;
      setSyncing(false);
    }
  }, [selectedEventId]);

  // Load selected event roster: instant from IndexedDB, then refresh from network
  const refreshRoster = useCallback(
    async (eid: string) => {
      if (!eid) {
        setRoster(null);
        return;
      }
      setRosterError(null);
      const cached = await getRosterFromCache(eid);
      if (cached) {
        setRoster(cached);
      } else {
        setLoadingRoster(true);
      }

      const pending = await getPendingQueue(eid);
      setPendingCount(pending.length);

      try {
        // Flush any pending check-ins before pulling fresh roster so server state is up-to-date
        if (pending.length > 0 && navigator.onLine) {
          await flushQueue(eid);
        }

        const res = await regUnitApi.get(
          `/registration-unit/events/${eid}/roster`,
          {
            timeout: 12_000,
          },
        );
        const fresh = res.data?.data as CheckInRoster | undefined;
        if (fresh) {
          // Re-apply any still-pending local check-ins on top of fresh roster
          const stillPending = await getPendingQueue(eid);
          const pendingMap = new Map(
            stillPending.map((p) => [p.userId, p.checkedInTime]),
          );
          const merged: CheckInRoster = {
            ...fresh,
            attendees: fresh.attendees.map((a) =>
              pendingMap.has(a._id)
                ? {
                    ...a,
                    checkedInStatus: true,
                    checkedInTime: pendingMap.get(a._id) || a.checkedInTime,
                  }
                : a,
            ),
          };
          setRoster(merged);
          await saveRosterToCache(merged);
        }
      } catch {
        if (!cached) {
          setRosterError(
            "Unable to download attendee list. Connect briefly once to cache this event for offline check-in.",
          );
        }
      } finally {
        setLoadingRoster(false);
      }
    },
    [flushQueue],
  );

  useEffect(() => {
    void refreshRoster(selectedEventId);
  }, [selectedEventId, refreshRoster]);

  // Auto-sync when coming back online or periodically while pending items exist
  useEffect(() => {
    if (isOnline && selectedEventId) {
      void flushQueue(selectedEventId);
    }
  }, [isOnline, selectedEventId, flushQueue]);

  useEffect(() => {
    if (!selectedEventId || pendingCount === 0) return;
    const id = window.setInterval(() => {
      if (navigator.onLine) {
        void flushQueue(selectedEventId);
      }
    }, 15_000);
    return () => window.clearInterval(id);
  }, [selectedEventId, pendingCount, flushQueue]);

  // Perform instant local check-in + enqueue background sync
  const performCheckIn = useCallback(
    async (
      attendee: CheckInAttendee,
      method: CheckInMethod = "Manual",
      qrEventId?: string,
    ) => {
      const currentRoster = rosterRef.current;
      if (!currentRoster) return;

      const nowIso = new Date().toISOString();

      if (attendee.checkedInStatus) {
        // Flag duplicate warning locally & queue for Defaulters log
        const flaggedAttendee: CheckInAttendee = {
          ...attendee,
          flaggedDuplicate: true,
        };
        const nextRoster: CheckInRoster = {
          ...currentRoster,
          attendees: currentRoster.attendees.map((a) =>
            a._id === attendee._id ? flaggedAttendee : a,
          ),
        };
        setRoster(nextRoster);
        void saveRosterToCache(nextRoster);

        setBanner({
          id: `${Date.now()}`,
          kind: "already",
          title: `WARNING: Duplicate Check-In Flagged (${attendee.fullName})`,
          subtitle: attendee.checkedInTime
            ? `Already checked in at ${new Date(attendee.checkedInTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} · Possible shared QR Code / Ticket ID — Admin notified.`
            : "Already checked in · Possible shared QR Code / Ticket ID — Admin notified.",
          eventTitle: currentRoster.event.eventTitle,
          attendee: flaggedAttendee,
          timestamp: nowIso,
        });

        const dupRecord = {
          clientId: `${currentRoster.event._id}_${attendee._id}_dup_${Date.now()}`,
          eventId: currentRoster.event._id,
          userId: attendee._id,
          registrationSubId: attendee.registrationSubId,
          ticketId: attendee.ticketId,
          qrEventId,
          fullName: attendee.fullName,
          method,
          checkedInTime: nowIso,
          createdAt: nowIso,
          attempts: 0,
        };
        await enqueuePendingCheckIn(dupRecord);
        const pending = await getPendingQueue(currentRoster.event._id);
        setPendingCount(pending.length);
        if (typeof navigator === "undefined" || navigator.onLine) {
          void flushQueue(currentRoster.event._id);
        }
        return;
      }

      const updatedAttendee: CheckInAttendee = {
        ...attendee,
        checkedInStatus: true,
        checkedInTime: nowIso,
      };

      const nextRoster: CheckInRoster = {
        ...currentRoster,
        attendees: currentRoster.attendees.map((a) =>
          a._id === attendee._id ? updatedAttendee : a,
        ),
      };

      setRoster(nextRoster);
      void saveRosterToCache(nextRoster);

      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        try {
          navigator.vibrate(70);
        } catch {
          // Ignore on unsupported devices
        }
      }

      setBanner({
        id: `${Date.now()}`,
        kind: "success",
        title: `${attendee.fullName} Checked In`,
        subtitle: `Ticket ${attendee.ticketId || attendee.uniqueID} · ${method} · ${currentRoster.event.eventTitle}`,
        eventTitle: currentRoster.event.eventTitle,
        attendee: updatedAttendee,
        timestamp: nowIso,
      });

      const record = {
        clientId: `${currentRoster.event._id}_${attendee._id}_${Date.now()}`,
        eventId: currentRoster.event._id,
        userId: attendee._id,
        registrationSubId: attendee.registrationSubId,
        ticketId: attendee.ticketId,
        qrEventId,
        fullName: attendee.fullName,
        method,
        checkedInTime: nowIso,
        createdAt: nowIso,
        attempts: 0,
      };

      await enqueuePendingCheckIn(record);
      const pending = await getPendingQueue(currentRoster.event._id);
      setPendingCount(pending.length);

      // Fire-and-forget background sync when online
      if (typeof navigator === "undefined" || navigator.onLine) {
        void flushQueue(currentRoster.event._id);
      }
    },
    [flushQueue],
  );

  // Method A: QR Code Scan -> returns search text to populate search box
  const handleQrScan = useCallback(
    async (rawText: string): Promise<{ searchFill?: string }> => {
      const currentRoster = rosterRef.current;
      if (!currentRoster) {
        setBanner({
          id: `${Date.now()}`,
          kind: "error",
          title: "Select an event first",
          subtitle: "Choose an event before scanning QR codes.",
          timestamp: new Date().toISOString(),
        });
        return {};
      }

      const parsed = parseQrPayload(rawText);
      if (!parsed || (!parsed.eventId && !parsed.fullName)) {
        // Fallback: maybe QR contains a plain Ticket ID
        const byTicket = matchAttendeeByTicketId(currentRoster, rawText);
        if (byTicket) {
          await performCheckIn(byTicket, "QR Code");
          return { searchFill: byTicket.fullName };
        }
        setBanner({
          id: `${Date.now()}`,
          kind: "error",
          title: "Invalid QR Code",
          subtitle: "This QR code does not contain valid DLWYC ticket data.",
          timestamp: new Date().toISOString(),
        });
        return {};
      }

      const searchFill = parsed.fullName || parsed.eventId || "";
      const match = matchAttendeeByQr(
        currentRoster,
        parsed.eventId,
        parsed.fullName,
      );

      if (match.status === "wrong_event") {
        setBanner({
          id: `${Date.now()}`,
          kind: "error",
          title: "Wrong Event Ticket",
          subtitle: `This QR code is not registered for "${currentRoster.event.eventTitle}".`,
          eventTitle: currentRoster.event.eventTitle,
          timestamp: new Date().toISOString(),
        });
        return { searchFill };
      }

      if (match.status === "not_found") {
        setBanner({
          id: `${Date.now()}`,
          kind: "error",
          title: "Attendee Not Found",
          subtitle: parsed.fullName
            ? `"${parsed.fullName}" was not found on the roster for ${currentRoster.event.eventTitle}.`
            : "No matching attendee found for this event.",
          eventTitle: currentRoster.event.eventTitle,
          timestamp: new Date().toISOString(),
        });
        return { searchFill };
      }

      await performCheckIn(match.attendee, "QR Code", parsed.eventId);
      return { searchFill: match.attendee.fullName };
    },
    [performCheckIn],
  );

  // Method B: Ticket ID lookup & auto check-in
  const handleTicketIdCheckIn = useCallback(
    async (rawTicketId: string) => {
      const currentRoster = rosterRef.current;
      if (!currentRoster) return false;

      const trimmed = String(rawTicketId || "").trim();
      if (!trimmed) return false;

      // Also handle if someone scans/pastes a JSON QR payload into the search box
      const maybeQr = parseQrPayload(trimmed);
      if (maybeQr) {
        await handleQrScan(trimmed);
        return true;
      }

      const matched = matchAttendeeByTicketId(currentRoster, trimmed);
      if (!matched) {
        setBanner({
          id: `${Date.now()}`,
          kind: "error",
          title: "Ticket ID Not Found",
          subtitle: `No attendee with Ticket ID "${trimmed}" is registered for ${currentRoster.event.eventTitle}.`,
          eventTitle: currentRoster.event.eventTitle,
          timestamp: new Date().toISOString(),
        });
        return false;
      }

      await performCheckIn(matched, "Ticket ID");
      return true;
    },
    [handleQrScan, performCheckIn],
  );

  const stats = useMemo(() => {
    const attendees = roster?.attendees ?? [];
    const total = attendees.length;
    const checkedIn = attendees.filter((a) => a.checkedInStatus).length;
    return {
      total,
      checkedIn,
      remaining: Math.max(0, total - checkedIn),
    };
  }, [roster]);

  // Filter attendees for live search display
  const filterAttendees = useCallback(
    (query: string) => {
      const attendees = roster?.attendees ?? [];
      const q = normalizeText(query);
      if (!q) return attendees;
      return attendees.filter(
        (a) =>
          normalizeText(a.fullName).includes(q) ||
          normalizeText(a.ticketId).includes(q) ||
          normalizeText(a.registrationCode).includes(q) ||
          normalizeText(a.reference).includes(q) ||
          normalizeText(a.uniqueID).includes(q) ||
          normalizeText(a.family).includes(q),
      );
    },
    [roster],
  );

  return {
    events,
    roster,
    loadingRoster,
    rosterError,
    isOnline,
    pendingCount,
    syncing,
    banner,
    stats,
    clearBanner: () => setBanner(null),
    refreshRoster,
    flushQueue,
    handleQrScan,
    handleTicketIdCheckIn,
    checkInSingleAttendee: performCheckIn,
    filterAttendees,
  };
}
