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
  Power,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  fetchAdminQueryOptions,
  useAdminAuth,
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
    <div className="min-h-screen bg-[#f4f6f9] p-4 sm:p-6">
      <div className="mx-auto max-w-[1280px] space-y-5" aria-busy="true">
        <Skeleton className="h-12 w-64 rounded-2xl" />
        <Skeleton className="h-36 w-full rounded-2xl" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-32 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    </div>
  );
}

const ADMIN_NAV = [
  { title: "Dashboard", to: "/admin", icon: LayoutDashboard, exact: true },
  { title: "Users", to: "/admin/users", icon: Users },
  { title: "Events", to: "/admin/events", icon: CalendarDays },
  { title: "Registration Unit", to: "/admin/registration-unit", icon: UserCheck },
  { title: "Defaulters", to: "/admin/defaulters", icon: ShieldAlert },
  { title: "Families", to: "/admin/families", icon: Home },
  { title: "Hostels", to: "/admin/hostels", icon: BedDouble },
  { title: "Seeding", to: "/admin/seeding", icon: Database },
] as const;

function AdminSidebar() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <Sidebar className="bg-white">
      <SidebarHeader>
        <div className="flex items-center justify-between gap-2 px-1">
          <img src={Logo} alt="DLWYC" className="h-9 w-auto" />
          <span className="inline-flex items-center gap-1 rounded-full bg-primary-main/10 px-2.5 py-0.5 font-grotesk text-[11px] font-medium text-primary-main">
            <ShieldCheck className="h-3 w-3" />
            Admin
          </span>
        </div>
      </SidebarHeader>

      <Separator orientation="horizontal" className="mt-3 mb-2" />

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu className="font-inter">
              {ADMIN_NAV.map((item) => {
                const active =
                  "exact" in item && item.exact
                    ? pathname === item.to || pathname === `${item.to}/`
                    : pathname.startsWith(item.to);
                return (
                  <Link to={item.to} key={item.to}>
                    <SidebarMenuButton
                      className="text-primary/80 hover:bg-primary-main/10 hover:text-primary focus:bg-primary-main/10 focus:text-primary"
                      isActive={active}
                    >
                      <item.icon className="ml-1" />
                      <span>{item.title}</span>
                    </SidebarMenuButton>
                  </Link>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter />
    </Sidebar>
  );
}

function AdminNavBar() {
  const { data: admin } = useAdminAuth();
  const logout = useAdminLogout();

  const initials = (admin?.fullName ?? "Admin")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((n: string) => n[0])
    .join("")
    .toUpperCase();

  return (
    <div className="sticky top-0 z-50 mb-3 flex w-full items-center justify-between bg-white px-2 py-2 sm:px-3">
      <SidebarTrigger className="p-0" />

      <div className="flex items-center gap-3 font-inter">
        <DropdownMenu>
          <DropdownMenuTrigger className="flex cursor-pointer items-center gap-2 rounded-full outline-none">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-main text-xs font-semibold text-white">
              {initials}
            </div>
          </DropdownMenuTrigger>

          <DropdownMenuContent className="relative top-[10px] right-[16px] rounded-[5px] bg-white font-inter">
            <DropdownMenuLabel>Admin Profile</DropdownMenuLabel>
            <DropdownMenuSeparator />

            <DropdownMenuItem>
              <div className="flex items-center space-x-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-main text-xs font-semibold text-white">
                  {initials}
                </div>
                <div>
                  <h2 className="text-[14px] font-normal text-[#30373eff]">
                    {admin?.fullName ?? "Administrator"}
                  </h2>
                  <p className="text-[13px] font-normal text-primary">
                    {admin?.email ?? ""}
                  </p>
                </div>
              </div>
            </DropdownMenuItem>
            <DropdownMenuSeparator />

            <DropdownMenuItem
              className="cursor-pointer gap-3 px-2 py-1.5 text-[15px] text-red-500"
              disabled={logout.isPending}
              onClick={() => logout.mutate()}
            >
              <Power className="size-4 text-red-500" />
              {logout.isPending ? "Logging out..." : "Log out"}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}

function AdminLayout() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  if (pathname === "/admin/login") {
    return <Outlet />;
  }

  return (
    <div className="min-h-screen bg-[#f4f6f9] px-1 font-header text-foreground">
      <SidebarProvider className="relative">
        <AdminSidebar />
        <main className="w-full min-w-0">
          <AdminNavBar />
          <div className="mx-auto max-w-[1280px] p-2 sm:p-4 lg:p-6">
            <Outlet />
          </div>
        </main>
      </SidebarProvider>
    </div>
  );
}
