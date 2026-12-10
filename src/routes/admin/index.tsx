import { createFileRoute, Link } from "@tanstack/react-router";
import {
  BedDouble,
  Building2,
  CalendarDays,
  Home,
  Users,
} from "lucide-react";
import { useAdminStats } from "@/features/admin/hooks/useAdminQueries";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/admin/")({
  component: AdminDashboardPage,
});

function StatCard({
  icon,
  label,
  value,
  subtext,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  subtext?: string;
}) {
  return (
    <div className="rounded-3xl border border-black/5 bg-white p-5">
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-primary-main/10 text-primary-main">
        {icon}
      </div>
      <p className="font-grotesk text-xs uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 text-3xl font-semibold tracking-tight">{value}</p>
      {subtext && (
        <p className="mt-1 font-grotesk text-xs text-muted-foreground">
          {subtext}
        </p>
      )}
    </div>
  );
}

function AdminDashboardPage() {
  const { data: stats, isLoading, isError, refetch } = useAdminStats();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64 rounded-xl" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-36 rounded-3xl" />
          ))}
        </div>
        <Skeleton className="h-72 rounded-3xl" />
      </div>
    );
  }

  if (isError || !stats) {
    return (
      <div className="rounded-3xl border border-black/5 bg-white p-8 text-center">
        <p className="text-lg font-medium">Could not load dashboard stats</p>
        <button
          type="button"
          onClick={() => refetch()}
          className="mt-4 rounded-full bg-[#0b0b0b] px-5 py-2 text-sm text-white"
        >
          Retry
        </button>
      </div>
    );
  }

  const maxArchCount = Math.max(
    1,
    ...stats.archdeaconries.map((a) => a.count),
  );

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Admin Overview
          </h1>
          <p className="font-grotesk text-sm text-muted-foreground">
            Live statistics for campers, events, archdeaconries, families, and
            hostel spaces.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/admin/users"
            className="rounded-full border border-black/10 bg-white px-4 py-2 text-xs font-medium hover:bg-black/5"
          >
            Browse Users
          </Link>
          <Link
            to="/admin/events"
            className="rounded-full bg-[#0b0b0b] px-4 py-2 text-xs font-medium text-white"
          >
            Manage Events
          </Link>
        </div>
      </header>

      {/* Top KPI Cards */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={<Users className="h-5 w-5" />}
          label="Total Campers"
          value={stats.users.total}
          subtext={`${stats.users.male} Male · ${stats.users.female} Female`}
        />
        <StatCard
          icon={<CalendarDays className="h-5 w-5" />}
          label="Events & Registrations"
          value={stats.events.total}
          subtext={`${stats.events.totalRegistrations} total registrations`}
        />
        <StatCard
          icon={<Home className="h-5 w-5" />}
          label="Families"
          value={stats.families.totalFamilies}
          subtext={`${stats.families.assignedCampers} campers assigned`}
        />
        <StatCard
          icon={<BedDouble className="h-5 w-5" />}
          label="Hostel Occupancy"
          value={`${stats.hostels.occupiedBeds} / ${stats.hostels.allocatableCapacity}`}
          subtext={`${stats.hostels.availableRooms} available · ${stats.hostels.reservedRooms} reserved rooms`}
        />
      </section>

      {/* Archdeaconry Breakdown */}
      <section className="rounded-3xl border border-black/5 bg-white p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0b0b0b] text-[#b6f23a]">
              <Building2 className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-lg font-semibold">
                Users by Archdeaconry
              </h2>
              <p className="font-grotesk text-xs text-muted-foreground">
                {stats.archdeaconries.length} archdeaconries represented
              </p>
            </div>
          </div>
        </div>

        {stats.archdeaconries.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No user data yet.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {stats.archdeaconries.map((arch) => {
              const pct = Math.round((arch.count / maxArchCount) * 100);
              return (
                <div
                  key={arch.name}
                  className="rounded-2xl border border-black/5 bg-[#f9fafb] p-3.5"
                >
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="truncate font-medium">{arch.name}</span>
                    <span className="font-grotesk font-semibold">
                      {arch.count}
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-black/10">
                    <div
                      className="h-full rounded-full bg-[#0b0b0b]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
