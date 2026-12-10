import {
  createFileRoute,
  Link,
  Outlet,
  redirect,
  useRouterState,
} from "@tanstack/react-router";
import {
  BedDouble,
  CalendarDays,
  Database,
  Home,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  fetchAdminQueryOptions,
  useAdminLogout,
} from "@/features/admin/hooks/useAdminAuth";
import Logo from "@/assets/main_logo.svg";

export const Route = createFileRoute("/admin")({
  beforeLoad: async ({ context, location }) => {
    if (location.pathname === "/admin/login") {
      return {};
    }
    const admin = await context.queryClient.ensureQueryData(
      fetchAdminQueryOptions(),
    );
    if (!admin) {
      throw redirect({
        to: "/admin/login",
      });
    }
    return { admin };
  },
  pendingMs: 150,
  pendingComponent: AdminPendingSkeleton,
  component: AdminLayout,
});

function AdminPendingSkeleton() {
  return (
    <div className="min-h-screen bg-[#f4f6f9] p-6">
      <div className="mx-auto max-w-[1280px] space-y-6" aria-busy="true">
        <Skeleton className="h-10 w-56 rounded-2xl" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-36 rounded-3xl" />
          ))}
        </div>
        <Skeleton className="h-72 rounded-3xl" />
      </div>
    </div>
  );
}

const ADMIN_NAV = [
  { title: "Dashboard", to: "/admin", icon: LayoutDashboard, exact: true },
  { title: "Users", to: "/admin/users", icon: Users },
  { title: "Events", to: "/admin/events", icon: CalendarDays },
  { title: "Families", to: "/admin/families", icon: Home },
  { title: "Hostels", to: "/admin/hostels", icon: BedDouble },
  { title: "Seeding", to: "/admin/seeding", icon: Database },
] as const;

function AdminLayout() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const logout = useAdminLogout();

  if (pathname === "/admin/login") {
    return <Outlet />;
  }

  return (
    <div className="min-h-screen bg-[#f4f6f9] font-header text-foreground">
      <div className="flex min-h-screen flex-col lg:flex-row">
        {/* Sidebar */}
        <aside className="flex w-full shrink-0 flex-col justify-between border-b border-black/5 bg-white p-4 lg:w-64 lg:border-r lg:border-b-0 lg:p-5">
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-2">
              <img src={Logo} alt="DLWYC" className="h-9 w-auto" />
              <span className="inline-flex items-center gap-1 rounded-full bg-[#0b0b0b] px-2.5 py-1 font-grotesk text-[11px] font-medium text-[#b6f23a]">
                <ShieldCheck className="h-3.5 w-3.5" />
                Admin
              </span>
            </div>

            <nav className="flex gap-1.5 overflow-x-auto lg:flex-col">
              {ADMIN_NAV.map((item) => {
                const active =
                  "exact" in item && item.exact
                    ? pathname === item.to || pathname === `${item.to}/`
                    : pathname.startsWith(item.to);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`flex shrink-0 items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                      active
                        ? "bg-[#0b0b0b] text-white"
                        : "text-muted-foreground hover:bg-black/5 hover:text-foreground"
                    }`}
                  >
                    <item.icon className="h-4 w-4" />
                    <span>{item.title}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <button
            type="button"
            onClick={() => logout.mutate()}
            disabled={logout.isPending}
            className="mt-4 flex items-center gap-2 rounded-2xl border border-black/10 px-3.5 py-2.5 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 lg:mt-0"
          >
            <LogOut className="h-4 w-4" />
            <span>{logout.isPending ? "Signing out..." : "Sign out"}</span>
          </button>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-[1280px]">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
