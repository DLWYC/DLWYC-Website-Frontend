import { createFileRoute, redirect } from "@tanstack/react-router";
import { getStoredAccessToken, setAccessToken } from "@/config/api";
import { fetchUserQueryOptions } from "@/features/auth/hooks/useAuthUser";
import { queryClient } from "@/main";

export const Route = createFileRoute("/login")({
  validateSearch: (
    search: Record<string, unknown>,
  ): { redirect?: string; oauthError?: string; oauthToken?: string } => ({
    redirect: typeof search.redirect === "string" ? search.redirect : undefined,
    oauthError:
      typeof search.oauthError === "string" ? search.oauthError : undefined,
    oauthToken:
      typeof search.oauthToken === "string" ? search.oauthToken : undefined,
  }),
  beforeLoad: async ({ search }) => {
    if (search.oauthToken) {
      setAccessToken(search.oauthToken);
      const oauthUser = await queryClient
        .fetchQuery({ ...fetchUserQueryOptions(), staleTime: 0 })
        .catch(() => null);
      if (oauthUser) {
        const target =
          search.redirect &&
          search.redirect.startsWith("/") &&
          !search.redirect.startsWith("//")
            ? search.redirect
            : "/dashboard";
        throw redirect({ to: target });
      }
      setAccessToken(null);
    }

    let cachedUser = queryClient.getQueryData(["authUser"]);
    if (!cachedUser && getStoredAccessToken()) {
      cachedUser = await queryClient
        .ensureQueryData(fetchUserQueryOptions())
        .catch(() => null);
    }
    if (cachedUser) {
      const target =
        search.redirect &&
        search.redirect.startsWith("/") &&
        !search.redirect.startsWith("//")
          ? search.redirect
          : "/dashboard";
      throw redirect({ to: target });
    }
  },
});
