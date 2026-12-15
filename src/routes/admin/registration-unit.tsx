import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Activity,
  AlertTriangle,
  Check,
  Copy,
  KeyRound,
  Plus,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Ticket,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { toast } from "react-toastify";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  type RegUnitMemberRow,
  useAdminRegUnitMembers,
  useCreateRegUnitMember,
  useLiveCheckInActivity,
  useRevealRegUnitPassword,
  useToggleRegUnitStatus,
} from "@/features/admin/hooks/useRegistrationUnitAdmin";

export const Route = createFileRoute("/admin/registration-unit")({
  component: AdminRegistrationUnitPage,
});

function AdminRegistrationUnitPage() {
  const { data, isLoading, refetch, isFetching } = useAdminRegUnitMembers();
  const [filterOfficerId, setFilterOfficerId] = useState("");
  const [filterMethod, setFilterMethod] = useState("");
  const {
    data: activity = [],
    refetch: refetchActivity,
    isFetching: fetchingActivity,
  } = useLiveCheckInActivity({
    officerId: filterOfficerId || undefined,
    method: filterMethod || undefined,
  });

  const { mutateAsync: createMember, isPending: creating } =
    useCreateRegUnitMember();
  const { mutateAsync: revealPassword, isPending: revealing } =
    useRevealRegUnitPassword();
  const { mutate: toggleStatus } = useToggleRegUnitStatus();

  // Create Member Modal State
  const [createOpen, setCreateOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [uniqueID, setUniqueID] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [createdCredentials, setCreatedCredentials] = useState<{
    fullName: string;
    uniqueID: string;
    password: string;
  } | null>(null);

  // Reveal Password PIN Modal State
  const [revealTarget, setRevealTarget] = useState<RegUnitMemberRow | null>(
    null,
  );
  const [pinInput, setPinInput] = useState("");
  const [revealedPassword, setRevealedPassword] = useState<string | null>(null);
  const [pinError, setPinError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      toast.success("Copied to clipboard");
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      toast.error("Could not copy");
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      toast.error("Full name is required");
      return;
    }
    try {
      const res = await createMember({
        fullName: fullName.trim(),
        uniqueID: uniqueID.trim() || undefined,
        phoneNumber: phoneNumber.trim() || undefined,
      });
      setCreatedCredentials({
        fullName: res.member.fullName,
        uniqueID: res.member.uniqueID,
        password: res.generatedPassword,
      });
      setFullName("");
      setUniqueID("");
      setPhoneNumber("");
      toast.success("Registration unit member created");
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to create member");
    }
  };

  const handleRevealSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!revealTarget) return;
    setPinError(null);
    try {
      const res = await revealPassword({
        memberId: revealTarget._id,
        pin: pinInput.trim(),
      });
      setRevealedPassword(res.password);
    } catch (err: any) {
      setPinError(
        err?.response?.data?.message || "Invalid 5-digit security code.",
      );
    }
  };

  const closeRevealModal = () => {
    setRevealTarget(null);
    setPinInput("");
    setRevealedPassword(null);
    setPinError(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-col gap-4 rounded-2xl bg-primary p-5 text-white sm:flex-row sm:items-end sm:justify-between sm:p-6">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 font-grotesk text-[11px] font-medium">
            <UserCheck className="h-3.5 w-3.5" />
            Real-Time Desk Oversight
          </span>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
            Registration Unit
          </h1>
          <p className="mt-1 font-grotesk text-xs text-white/80 sm:text-sm">
            Create officer accounts, manage access passwords, and monitor live
            check-in activity.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              void refetch();
              void refetchActivity();
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-2 text-xs font-medium text-white hover:bg-white/25"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isFetching || fetchingActivity ? "animate-spin" : ""}`}
            />
            Refresh Live Feed
          </button>
          <button
            type="button"
            onClick={() => {
              setCreatedCredentials(null);
              setCreateOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-primary hover:bg-white/90"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Member
          </button>
        </div>
      </header>

      {/* Summary KPIs */}
      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-black/5 bg-white p-4 sm:p-5">
          <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-full bg-primary-main/10 text-primary-main">
            <Users className="h-4 w-4" />
          </div>
          <p className="font-grotesk text-xs uppercase text-muted-foreground">
            Total Officers
          </p>
          <p className="mt-1 text-2xl font-semibold text-primary-main">
            {data?.summary.totalMembers ?? 0}
          </p>
        </div>
        <div className="rounded-2xl border border-black/5 bg-white p-4 sm:p-5">
          <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <p className="font-grotesk text-xs uppercase text-muted-foreground">
            Active Accounts
          </p>
          <p className="mt-1 text-2xl font-semibold text-primary-main">
            {data?.summary.activeMembers ?? 0}
          </p>
        </div>
        <div className="rounded-2xl border border-black/5 bg-white p-4 sm:p-5">
          <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-full bg-primary-main/10 text-primary-main">
            <Activity className="h-4 w-4" />
          </div>
          <p className="font-grotesk text-xs uppercase text-muted-foreground">
            Total Check-Ins Logged
          </p>
          <p className="mt-1 text-2xl font-semibold text-primary-main">
            {data?.summary.totalCheckInsLogged ?? 0}
          </p>
        </div>
      </section>

      {/* Officers Table */}
      <div className="overflow-hidden rounded-3xl border border-black/5 bg-white">
        <div className="flex items-center justify-between border-b border-black/5 px-5 py-3.5">
          <h2 className="text-sm font-semibold text-primary-main">
            Registration Unit Members
          </h2>
          <span className="font-grotesk text-xs text-muted-foreground">
            Auto-updates every 8s
          </span>
        </div>

        {isLoading ? (
          <div className="space-y-3 p-5">
            <Skeleton className="h-12 w-full rounded-xl" />
            <Skeleton className="h-12 w-full rounded-xl" />
          </div>
        ) : !data || data.members.length === 0 ? (
          <div className="p-10 text-center">
            <UserPlus className="mx-auto h-8 w-8 text-primary/40" />
            <p className="mt-2 text-sm font-medium text-primary-main">
              No registration unit members yet
            </p>
            <p className="mt-1 font-grotesk text-xs text-muted-foreground">
              Click &ldquo;Add Member&rdquo; to generate a Unique ID and
              password for an officer.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-black/5 bg-[#f9fafb] font-grotesk text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-5 py-3">Officer</th>
                  <th className="px-4 py-3">Logins</th>
                  <th className="px-4 py-3">Checked In</th>
                  <th className="px-4 py-3">Methods Used</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {data.members.map((m) => (
                  <tr key={m._id} className="hover:bg-black/[0.02]">
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-primary-main">
                        {m.fullName}
                      </p>
                      <p className="font-grotesk text-xs text-muted-foreground">
                        {m.uniqueID}
                        {m.phoneNumber ? ` · ${m.phoneNumber}` : ""}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 font-grotesk text-xs">
                      <p className="font-medium text-primary-main">
                        {m.loginCount} login{m.loginCount === 1 ? "" : "s"}
                      </p>
                      <p className="text-muted-foreground">
                        {m.lastLoginAt
                          ? `Last: ${new Date(m.lastLoginAt).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}`
                          : "Never logged in"}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="text-base font-semibold text-primary-main">
                        {m.totalCheckedIn}
                      </span>
                      {m.duplicateFlagsTriggered > 0 && (
                        <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 font-grotesk text-[11px] font-medium text-amber-800">
                          {m.duplicateFlagsTriggered} dup
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap gap-1.5 font-grotesk text-[11px]">
                        <span className="inline-flex items-center gap-1 rounded-full bg-primary-main/10 px-2 py-0.5 text-primary-main">
                          <QrCode className="h-3 w-3" />
                          QR: {m.methodBreakdown["QR Code"]}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-slate-700">
                          <Ticket className="h-3 w-3" />
                          Ticket: {m.methodBreakdown["Ticket ID"]}
                        </span>
                        {m.methodBreakdown.Manual > 0 && (
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-600">
                            Manual: {m.methodBreakdown.Manual}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() =>
                          toggleStatus({
                            memberId: m._id,
                            isActive: !m.isActive,
                          })
                        }
                        className={`rounded-full px-2.5 py-0.5 font-grotesk text-xs font-medium ${
                          m.isActive
                            ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                            : "bg-red-100 text-reddish hover:bg-red-200"
                        }`}
                      >
                        {m.isActive ? "Active" : "Deactivated"}
                      </button>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setFilterOfficerId((curr) =>
                              curr === m._id ? "" : m._id,
                            )
                          }
                          className={`rounded-full border px-3 py-1 text-xs font-medium ${
                            filterOfficerId === m._id
                              ? "border-primary bg-primary text-white"
                              : "border-black/10 bg-white text-primary-main hover:bg-black/5"
                          }`}
                        >
                          {filterOfficerId === m._id ? "Showing Feed" : "Feed"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setRevealTarget(m)}
                          className="inline-flex items-center gap-1 rounded-full bg-primary-main/10 px-3 py-1 text-xs font-medium text-primary-main hover:bg-primary-main/20"
                        >
                          <KeyRound className="h-3 w-3" />
                          Password
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Real-Time Activity Feed */}
      <div className="overflow-hidden rounded-3xl border border-black/5 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/5 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
            <h2 className="text-sm font-semibold text-primary-main">
              Live Check-In Activity ({activity.length})
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            <select
              aria-label="Filter activity by method"
              value={filterMethod}
              onChange={(e) => setFilterMethod(e.target.value)}
              className="h-8 rounded-full border border-black/10 bg-white px-3 font-grotesk text-xs text-primary-main"
            >
              <option value="">All Methods</option>
              <option value="QR Code">QR Code</option>
              <option value="Ticket ID">Ticket ID</option>
              <option value="Manual">Manual</option>
            </select>
            {filterOfficerId && (
              <button
                type="button"
                onClick={() => setFilterOfficerId("")}
                className="rounded-full bg-primary/10 px-3 py-1 font-grotesk text-xs font-medium text-primary"
              >
                Clear Officer Filter
              </button>
            )}
          </div>
        </div>

        {activity.length === 0 ? (
          <div className="p-10 text-center font-grotesk text-sm text-muted-foreground">
            No check-in activity recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-black/5 bg-[#f9fafb] font-grotesk text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-5 py-3">Time</th>
                  <th className="px-4 py-3">Checked By (Officer)</th>
                  <th className="px-4 py-3">Attendee</th>
                  <th className="px-4 py-3">Event</th>
                  <th className="px-5 py-3">Method</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {activity.map((item) => (
                  <tr
                    key={item._id}
                    className={
                      item.isDuplicateAttempt
                        ? "bg-amber-50/70"
                        : "hover:bg-black/[0.02]"
                    }
                  >
                    <td className="px-5 py-3 font-grotesk text-xs text-muted-foreground">
                      {new Date(item.checkedInAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                        second: "2-digit",
                      })}
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-xs font-semibold text-primary-main">
                        {item.officerName}
                      </p>
                      <p className="font-grotesk text-[11px] text-muted-foreground">
                        {item.officerUniqueID}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div>
                          <p className="text-xs font-semibold text-primary-main">
                            {item.attendeeName}
                          </p>
                          <p className="font-grotesk text-[11px] text-muted-foreground">
                            {item.ticketId
                              ? `Ticket: ${item.ticketId}`
                              : item.attendeeUniqueID}
                          </p>
                        </div>
                        {item.isDuplicateAttempt && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 font-grotesk text-[10px] font-semibold text-reddish">
                            <AlertTriangle className="h-3 w-3" />
                            Duplicate
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-grotesk text-xs text-primary-main">
                      {item.eventTitle}
                    </td>
                    <td className="px-5 py-3">
                      <span className="inline-flex items-center gap-1 rounded-full bg-primary-main/10 px-2.5 py-0.5 font-grotesk text-xs font-medium text-primary-main">
                        {item.method === "QR Code" ? (
                          <QrCode className="h-3 w-3" />
                        ) : (
                          <Ticket className="h-3 w-3" />
                        )}
                        {item.method}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Registration Unit Member Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="rounded-3xl bg-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-primary-main">
              {createdCredentials
                ? "Officer Credentials Generated"
                : "Add Registration Unit Member"}
            </DialogTitle>
            <DialogDescription className="font-grotesk text-xs">
              {createdCredentials
                ? "Share these login credentials with the officer. You can retrieve the password later using your 5-digit security code."
                : "Create a login account for a member of the registration unit."}
            </DialogDescription>
          </DialogHeader>

          {createdCredentials ? (
            <div className="space-y-4">
              <div className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                <div>
                  <p className="font-grotesk text-[11px] uppercase text-emerald-800">
                    Officer Name
                  </p>
                  <p className="text-sm font-semibold text-emerald-950">
                    {createdCredentials.fullName}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="font-grotesk text-[11px] uppercase text-emerald-800">
                      Unique ID
                    </p>
                    <p className="font-grotesk text-base font-bold text-emerald-950">
                      {createdCredentials.uniqueID}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopy(createdCredentials.uniqueID, "uid")
                    }
                    className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-medium text-emerald-900 shadow-xs"
                  >
                    {copiedKey === "uid" ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    Copy
                  </button>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="font-grotesk text-[11px] uppercase text-emerald-800">
                      Generated Password
                    </p>
                    <p className="font-grotesk text-base font-bold tracking-wider text-emerald-950">
                      {createdCredentials.password}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopy(createdCredentials.password, "pwd")
                    }
                    className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-medium text-emerald-900 shadow-xs"
                  >
                    {copiedKey === "pwd" ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    Copy
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setCreatedCredentials(null);
                  setCreateOpen(false);
                }}
                className="h-10 w-full rounded-full bg-primary text-xs font-medium text-white hover:bg-primary/90"
              >
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="officer-name" className="text-xs font-medium">
                  Full Name *
                </Label>
                <Input
                  id="officer-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Tolu Adeyemi"
                  className="rounded-full"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="officer-uid" className="text-xs font-medium">
                  Unique ID (optional — auto-generated if blank)
                </Label>
                <Input
                  id="officer-uid"
                  value={uniqueID}
                  onChange={(e) => setUniqueID(e.target.value)}
                  placeholder="e.g. REG-1001"
                  className="rounded-full uppercase"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="officer-phone" className="text-xs font-medium">
                  Phone Number (optional)
                </Label>
                <Input
                  id="officer-phone"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="e.g. 08012345678"
                  className="rounded-full"
                />
              </div>
              <button
                type="submit"
                disabled={creating}
                className="h-10 w-full rounded-full bg-primary text-xs font-medium text-white hover:bg-primary/90 disabled:opacity-50"
              >
                {creating ? "Creating..." : "Create & Generate Password"}
              </button>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Reveal Password with 5-digit PIN Dialog */}
      <Dialog
        open={Boolean(revealTarget)}
        onOpenChange={(open) => !open && closeRevealModal()}
      >
        <DialogContent className="rounded-3xl bg-white sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-primary-main">
              View Officer Password
            </DialogTitle>
            <DialogDescription className="font-grotesk text-xs">
              Enter the 5-digit admin security code to view the password for{" "}
              <strong>{revealTarget?.fullName}</strong> (
              {revealTarget?.uniqueID}).
            </DialogDescription>
          </DialogHeader>

          {revealedPassword ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-2xl border border-primary/15 bg-[#f4f6f9] p-4">
                <div>
                  <p className="font-grotesk text-[11px] uppercase text-muted-foreground">
                    Password
                  </p>
                  <p className="font-grotesk text-lg font-bold tracking-wider text-primary-main">
                    {revealedPassword}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopy(revealedPassword, "rev")}
                  className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1.5 text-xs font-medium text-white"
                >
                  {copiedKey === "rev" ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  Copy
                </button>
              </div>
              <button
                type="button"
                onClick={closeRevealModal}
                className="h-10 w-full rounded-full border border-black/10 text-xs font-medium text-primary-main hover:bg-black/5"
              >
                Close
              </button>
            </div>
          ) : (
            <form onSubmit={handleRevealSubmit} className="space-y-4">
              {pinError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 font-grotesk text-xs text-reddish">
                  {pinError}
                </div>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="pin-code" className="text-xs font-medium">
                  5-Digit Security Code
                </Label>
                <Input
                  id="pin-code"
                  type="password"
                  inputMode="numeric"
                  maxLength={5}
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  placeholder="•••••"
                  className="h-11 rounded-full text-center font-grotesk text-lg tracking-[0.4em]"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={revealing || pinInput.trim().length !== 5}
                className="h-10 w-full rounded-full bg-primary text-xs font-medium text-white hover:bg-primary/90 disabled:opacity-50"
              >
                {revealing ? "Verifying..." : "Unlock Password"}
              </button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
