import { useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarDays, Download, MapPin, Plus, Users } from "lucide-react";
import { toast } from "react-toastify";
import {
  downloadRegistrationsCsv,
  useAdminEvents,
  useCreateEvent,
} from "@/features/admin/hooks/useAdminQueries";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/admin/events/")({
  component: AdminEventsPage,
});

function AdminEventsPage() {
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [exportingAll, setExportingAll] = useState(false);

  const [form, setForm] = useState({
    eventTitle: "",
    eventDate: "",
    eventLocation: "",
    eventTime: "",
    eventDescription: "",
    eventType: "Free" as "Free" | "Paid",
    eventPrice: "",
    eventCapacity: "500",
    hasFamilies: false,
  });

  const { data, isLoading, isError, refetch } = useAdminEvents({
    page,
    limit: 20,
  });
  const createEvent = useCreateEvent();

  const events = data?.events ?? [];
  const pagination = data?.pagination;

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await createEvent.mutateAsync({
        ...form,
        eventCapacity: Number(form.eventCapacity) || 500,
      });
      toast.success("Event created successfully");
      setCreateOpen(false);
      setForm({
        eventTitle: "",
        eventDate: "",
        eventLocation: "",
        eventTime: "",
        eventDescription: "",
        eventType: "Free",
        eventPrice: "",
        eventCapacity: "500",
        hasFamilies: false,
      });
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to create event");
    }
  };

  const handleExportAll = async () => {
    setExportingAll(true);
    try {
      await downloadRegistrationsCsv();
      toast.success("Exported all event registrations");
    } catch {
      toast.error("Failed to export CSV");
    } finally {
      setExportingAll(false);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Events Management
          </h1>
          <p className="font-grotesk text-sm text-muted-foreground">
            Create events, view registrations, and export attendee CSVs.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportAll}
            disabled={exportingAll}
            className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-4 py-2 text-xs font-medium hover:bg-black/5 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            {exportingAll ? "Exporting..." : "Export All Registrations (CSV)"}
          </button>

          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-medium text-white hover:bg-primary/90"
          >
            <Plus className="h-3.5 w-3.5" />
            Create Event
          </button>
        </div>
      </header>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-44 rounded-3xl" />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-3xl border border-black/5 bg-white p-8 text-center">
          <p className="font-medium">Failed to load events</p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-3 rounded-full bg-primary px-4 py-2 text-xs text-white hover:bg-primary/90"
          >
            Retry
          </button>
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-black/10 bg-white p-10 text-center text-sm text-muted-foreground">
          No events created yet. Click "Create Event" to add one.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {events.map((ev) => (
            <article
              key={ev._id}
              className="flex flex-col justify-between rounded-3xl border border-black/5 bg-white p-5 transition-shadow hover:shadow-md"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-lg font-semibold leading-snug">
                    {ev.eventTitle}
                  </h2>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 font-grotesk text-xs font-medium ${
                      ev.eventType === "Paid"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-emerald-100 text-emerald-800"
                    }`}
                  >
                    {ev.eventType}
                    {ev.eventType === "Paid" && ev.eventPrice
                      ? ` · ₦${ev.eventPrice}`
                      : ""}
                  </span>
                </div>

                <p className="line-clamp-2 text-sm text-muted-foreground">
                  {ev.eventDescription}
                </p>

                <div className="flex flex-wrap gap-x-4 gap-y-1 font-grotesk text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays className="h-3.5 w-3.5" />
                    {new Date(ev.eventDate).toLocaleDateString()} ·{" "}
                    {ev.eventTime}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {ev.eventLocation}
                  </span>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-black/5 pt-3.5">
                <span className="inline-flex items-center gap-1.5 font-grotesk text-xs font-medium">
                  <Users className="h-3.5 w-3.5 text-muted-foreground" />
                  {ev.registeredCount} / {ev.eventCapacity} registered
                </span>

                <Link
                  to="/admin/events/$eventId"
                  params={{ eventId: ev._id }}
                  className="rounded-full bg-primary px-4 py-1.5 text-xs font-medium text-white hover:bg-primary/90"
                >
                  View Registrants
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}

      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between rounded-2xl bg-white px-5 py-3 text-xs">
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

      {/* Create Event Modal */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-xl">Create New Event</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleCreate} className="mt-2 space-y-4">
            <div className="space-y-1.5">
              <Label>Event Title</Label>
              <Input
                required
                value={form.eventTitle}
                onChange={(e) =>
                  setForm((f) => ({ ...f, eventTitle: e.target.value }))
                }
                placeholder="e.g. 2026 Youth Camp"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Date</Label>
                <Input
                  type="date"
                  required
                  value={form.eventDate}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, eventDate: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Time</Label>
                <Input
                  required
                  value={form.eventTime}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, eventTime: e.target.value }))
                  }
                  placeholder="e.g. 10:00 AM"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Location</Label>
              <Input
                required
                value={form.eventLocation}
                onChange={(e) =>
                  setForm((f) => ({ ...f, eventLocation: e.target.value }))
                }
                placeholder="e.g. Archbishop Vining Memorial"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Event Type</Label>
                <Select
                  value={form.eventType}
                  onValueChange={(v: "Free" | "Paid") =>
                    setForm((f) => ({ ...f, eventType: v }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Free">Free</SelectItem>
                    <SelectItem value="Paid">Paid</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Capacity</Label>
                <Input
                  type="number"
                  min={1}
                  required
                  value={form.eventCapacity}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, eventCapacity: e.target.value }))
                  }
                />
              </div>
            </div>

            {form.eventType === "Paid" && (
              <div className="space-y-1.5">
                <Label>Price (₦)</Label>
                <Input
                  required
                  value={form.eventPrice}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, eventPrice: e.target.value }))
                  }
                  placeholder="e.g. 5000"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <Label>Description</Label>
              <textarea
                required
                rows={3}
                value={form.eventDescription}
                onChange={(e) =>
                  setForm((f) => ({ ...f, eventDescription: e.target.value }))
                }
                placeholder="Describe the event..."
                className="w-full rounded-xl border border-input bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.hasFamilies}
                onChange={(e) =>
                  setForm((f) => ({ ...f, hasFamilies: e.target.checked }))
                }
                className="h-4 w-4 rounded"
              />
              <span>Enable Family Allocation for this event</span>
            </label>

            <button
              type="submit"
              disabled={createEvent.isPending}
              className="w-full rounded-full bg-primary py-2.5 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-50"
            >
              {createEvent.isPending ? "Creating..." : "Create Event"}
            </button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
