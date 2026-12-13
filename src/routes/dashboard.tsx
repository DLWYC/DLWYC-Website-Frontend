import { createFileRoute, redirect } from "@tanstack/react-router";
import { api, setAccessToken } from "@/config/api";
import { fetchUserQueryOptions } from "@/features/auth/hooks/useAuthUser";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/dashboard")({
  validateSearch: (
    search: Record<string, unknown>,
  ): { code?: string; error?: string } => ({
    code: typeof search.code === "string" ? search.code : undefined,
    error: typeof search.error === "string" ? search.error : undefined,
  }),
  beforeLoad: async ({ context, location, search }) => {
    if (search.error) {
      throw redirect({
        to: "/login",
        search: {
          oauthError:
            "Google authentication was cancelled or failed. Please use the normal login process.",
        },
      });
    }

    if (search.code) {
      try {
        const res = await api.post("/auth/google/exchange", {
          code: search.code,
        });
        const token = res?.data?.token;
        if (!token) {
          throw new Error("Invalid user. Please use the normal login process.");
        }
        setAccessToken(token);
        const user = await context.queryClient.fetchQuery({
          ...fetchUserQueryOptions(),
          staleTime: 0,
        });
        if (typeof window !== "undefined") {
          window.history.replaceState({}, "", "/dashboard");
        }
        return { user };
      } catch (err: any) {
        if (err && typeof err === "object" && "to" in err) {
          throw err;
        }
        setAccessToken(null);
        const msg =
          err?.response?.data?.message ||
          "Invalid user. Please use the normal login process.";
        throw redirect({
          to: "/login",
          search: { oauthError: msg },
        });
      }
    }

    try {
      const user = await context.queryClient.ensureQueryData(
        fetchUserQueryOptions(),
      );

      if (!user) {
        throw redirect({
          to: "/login",
          search: { redirect: location.href },
        });
      }
      return { user };
    } catch (err) {
      if (err && typeof err === "object" && "to" in err) {
        throw err;
      }
      throw redirect({
        to: "/login",
        search: { redirect: location.href },
      });
    }
  },
  pendingMs: 150,
  pendingComponent: () => (
    <div className="min-h-screen bg-[#f4f6f9] p-6">
      <div className="mx-auto max-w-[1100px] space-y-5" aria-busy="true">
        <Skeleton className="h-12 w-64 rounded-2xl" />
        <Skeleton className="h-40 w-full rounded-3xl" />
        <div className="grid gap-4 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-32 rounded-3xl" />
          ))}
        </div>
      </div>
    </div>
  ),
});
