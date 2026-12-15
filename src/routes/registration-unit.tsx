import {
  createFileRoute,
  Outlet,
  redirect,
  useRouterState,
} from "@tanstack/react-router";
import { Power, QrCode } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  fetchRegUnitQueryOptions,
  useRegUnitAuth,
  useRegUnitLogout,
} from "@/features/registrationUnit/hooks/useRegUnitAuth";
import Logo from "@/assets/main_logo.svg";

export const Route = createFileRoute("/registration-unit")({
  beforeLoad: async ({ context, location }) => {
    if (location.pathname === "/registration-unit/login") {
      return {};
    }
    const officer = await context.queryClient.ensureQueryData(
      fetchRegUnitQueryOptions(),
    );
    if (!officer) {
      throw redirect({
        to: "/registration-unit/login",
      });
    }
    return { officer };
  },
  pendingMs: 150,
  pendingComponent: RegUnitPendingSkeleton,
  component: RegistrationUnitLayout,
});

function RegUnitPendingSkeleton() {
  return (
    <div className="min-h-screen bg-[#f4f6f9] p-4 sm:p-6">
      <div className="mx-auto max-w-[1200px] space-y-5" aria-busy="true">
        <Skeleton className="h-14 w-full rounded-2xl" />
        <Skeleton className="h-36 w-full rounded-2xl" />
        <Skeleton className="h-72 w-full rounded-2xl" />
      </div>
    </div>
  );
}

function RegistrationUnitLayout() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { data: officer } = useRegUnitAuth();
  const { mutate: logout, isPending: loggingOut } = useRegUnitLogout();

  if (pathname === "/registration-unit/login") {
    return <Outlet />;
  }

  return (
    <div className="min-h-screen bg-[#f4f6f9] font-main text-primary-main">
      <header className="sticky top-0 z-20 border-b border-black/5 bg-white">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <img src={Logo} alt="DLWYC" className="h-8 w-auto" />
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-main/10 px-3 py-1 font-grotesk text-[11px] font-medium text-primary-main">
              <QrCode className="h-3.5 w-3.5" />
              Registration Unit
            </span>
          </div>

          <div className="flex items-center gap-3">
            {officer && (
              <div className="hidden text-right sm:block">
                <p className="text-xs font-semibold text-primary-main">
                  {officer.fullName}
                </p>
                <p className="font-grotesk text-[11px] text-muted-foreground">
                  {officer.uniqueID}
                </p>
              </div>
            )}
            <button
              type="button"
              onClick={() => logout()}
              disabled={loggingOut}
              className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-3.5 py-1.5 text-xs font-medium text-reddish hover:bg-red-50 disabled:opacity-50"
            >
              <Power className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1280px] p-4 sm:p-6">
        <Outlet />
      </main>
    </div>
  );
}
