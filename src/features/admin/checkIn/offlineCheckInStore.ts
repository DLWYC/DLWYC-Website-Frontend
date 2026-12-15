export type CheckInEventMeta = {
  _id: string;
  eventTitle: string;
  eventDate: string;
  eventLocation: string;
  eventTime: string;
};

export type CheckInAttendee = {
  _id: string;
  registrationSubId: string | null;
  fullName: string;
  uniqueID: string;
  registrationCode: string | null;
  reference: string | null;
  ticketId: string | null;
  family: string | null;
  archdeaconry: string | null;
  phoneNumber: string | null;
  gender: string | null;
  profilePicture: string | null;
  checkedInStatus: boolean;
  checkedInTime: string | null;
  flaggedDuplicate?: boolean;
};

export type CheckInMethod = "QR Code" | "Ticket ID" | "Manual";

export type CheckInRoster = {
  event: CheckInEventMeta;
  syncedAt: string;
  attendees: CheckInAttendee[];
};

export type PendingCheckInRecord = {
  clientId: string;
  eventId: string;
  userId: string;
  registrationSubId: string | null;
  ticketId: string | null;
  qrEventId?: string;
  fullName: string;
  method: CheckInMethod;
  checkedInTime: string;
  createdAt: string;
  attempts: number;
};

const DB_NAME = "dlwyc_checkin_db";
const DB_VERSION = 1;
const ROSTER_STORE = "rosters";
const QUEUE_STORE = "queue";
const EVENTS_LIST_KEY = "dlwyc_checkin_events_cache";
const LS_ROSTER_PREFIX = "dlwyc_checkin_roster_";
const LS_QUEUE_KEY = "dlwyc_checkin_queue";

export function normalizeText(value: string | null | undefined): string {
  return String(value ?? "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
}

export function parseQrPayload(
  raw: string,
): { eventId?: string; fullName?: string } | null {
  const trimmed = String(raw || "").trim();
  if (!trimmed) return null;
  try {
    const parsed = JSON.parse(trimmed);
    if (parsed && typeof parsed === "object") {
      return {
        eventId:
          typeof parsed.eventId === "string" ? parsed.eventId.trim() : undefined,
        fullName:
          typeof parsed.fullName === "string"
            ? parsed.fullName.trim()
            : undefined,
      };
    }
  } catch {
    return null;
  }
  return null;
}

function openDb(): Promise<IDBDatabase | null> {
  if (typeof window === "undefined" || !("indexedDB" in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(ROSTER_STORE)) {
          db.createObjectStore(ROSTER_STORE, { keyPath: "event._id" });
        }
        if (!db.objectStoreNames.contains(QUEUE_STORE)) {
          db.createObjectStore(QUEUE_STORE, { keyPath: "clientId" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveCachedEventsList(events: CheckInEventMeta[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(EVENTS_LIST_KEY, JSON.stringify(events));
  } catch {
    // Ignore quota errors
  }
}

export function getCachedEventsList(): CheckInEventMeta[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(EVENTS_LIST_KEY);
    return raw ? (JSON.parse(raw) as CheckInEventMeta[]) : [];
  } catch {
    return [];
  }
}

export async function saveRosterToCache(roster: CheckInRoster): Promise<void> {
  const db = await openDb();
  if (db) {
    await new Promise<void>((resolve) => {
      const tx = db.transaction(ROSTER_STORE, "readwrite");
      tx.objectStore(ROSTER_STORE).put(roster);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
    return;
  }
  try {
    window.localStorage.setItem(
      `${LS_ROSTER_PREFIX}${roster.event._id}`,
      JSON.stringify(roster),
    );
  } catch {
    // Ignore quota errors
  }
}

export async function getRosterFromCache(
  eventId: string,
): Promise<CheckInRoster | null> {
  const db = await openDb();
  if (db) {
    const result = await new Promise<CheckInRoster | null>((resolve) => {
      const tx = db.transaction(ROSTER_STORE, "readonly");
      const req = tx.objectStore(ROSTER_STORE).get(eventId);
      req.onsuccess = () => resolve((req.result as CheckInRoster) ?? null);
      req.onerror = () => resolve(null);
    });
    if (result) return result;
  }
  try {
    const raw = window.localStorage.getItem(`${LS_ROSTER_PREFIX}${eventId}`);
    return raw ? (JSON.parse(raw) as CheckInRoster) : null;
  } catch {
    return null;
  }
}

export async function getPendingQueue(
  eventId?: string,
): Promise<PendingCheckInRecord[]> {
  const db = await openDb();
  let all: PendingCheckInRecord[] = [];
  if (db) {
    all = await new Promise<PendingCheckInRecord[]>((resolve) => {
      const tx = db.transaction(QUEUE_STORE, "readonly");
      const req = tx.objectStore(QUEUE_STORE).getAll();
      req.onsuccess = () =>
        resolve((req.result as PendingCheckInRecord[]) ?? []);
      req.onerror = () => resolve([]);
    });
  } else {
    try {
      const raw = window.localStorage.getItem(LS_QUEUE_KEY);
      all = raw ? (JSON.parse(raw) as PendingCheckInRecord[]) : [];
    } catch {
      all = [];
    }
  }
  return eventId ? all.filter((r) => r.eventId === eventId) : all;
}

export async function enqueuePendingCheckIn(
  record: PendingCheckInRecord,
): Promise<void> {
  const db = await openDb();
  if (db) {
    await new Promise<void>((resolve) => {
      const tx = db.transaction(QUEUE_STORE, "readwrite");
      tx.objectStore(QUEUE_STORE).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
    return;
  }
  const existing = await getPendingQueue();
  const next = [...existing.filter((r) => r.clientId !== record.clientId), record];
  try {
    window.localStorage.setItem(LS_QUEUE_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota errors
  }
}

export async function removePendingCheckIns(clientIds: string[]): Promise<void> {
  if (clientIds.length === 0) return;
  const idSet = new Set(clientIds);
  const db = await openDb();
  if (db) {
    await new Promise<void>((resolve) => {
      const tx = db.transaction(QUEUE_STORE, "readwrite");
      const store = tx.objectStore(QUEUE_STORE);
      for (const id of clientIds) {
        store.delete(id);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
    return;
  }
  const existing = await getPendingQueue();
  const next = existing.filter((r) => !idSet.has(r.clientId));
  try {
    window.localStorage.setItem(LS_QUEUE_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota errors
  }
}

export function matchAttendeeByQr(
  roster: CheckInRoster,
  qrEventId?: string,
  fullName?: string,
):
  | { status: "matched"; attendee: CheckInAttendee }
  | { status: "wrong_event" }
  | { status: "not_found" } {
  const cleanQrEventId = String(qrEventId || "").trim();
  const cleanName = normalizeText(fullName);

  const directEventMatch =
    !cleanQrEventId || cleanQrEventId === roster.event._id;

  const subDocMatches = cleanQrEventId
    ? roster.attendees.filter((a) => a.registrationSubId === cleanQrEventId)
    : [];

  if (!directEventMatch && subDocMatches.length === 0) {
    return { status: "wrong_event" };
  }

  const pool =
    subDocMatches.length > 0 ? subDocMatches : roster.attendees;

  const matched = cleanName
    ? pool.find((a) => normalizeText(a.fullName) === cleanName)
    : pool[0];

  if (!matched) {
    return { status: "not_found" };
  }

  return { status: "matched", attendee: matched };
}

export function matchAttendeeByTicketId(
  roster: CheckInRoster,
  ticketId: string,
): CheckInAttendee | null {
  const target = normalizeText(ticketId);
  if (!target) return null;
  return (
    roster.attendees.find(
      (a) =>
        normalizeText(a.ticketId) === target ||
        normalizeText(a.registrationCode) === target ||
        normalizeText(a.reference) === target ||
        normalizeText(a.uniqueID) === target,
    ) ?? null
  );
}
