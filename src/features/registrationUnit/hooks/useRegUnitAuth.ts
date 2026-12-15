import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  getStoredRegUnitToken,
  regUnitApi,
  setRegUnitToken,
} from "../api/regUnitApi";

export type RegistrationOfficer = {
  _id: string;
  fullName: string;
  uniqueID: string;
  role: string;
};

const OFFICER_CACHE_KEY = "reg_unit_officer_cache";

function getCachedOfficer(): RegistrationOfficer | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(OFFICER_CACHE_KEY);
    return raw ? (JSON.parse(raw) as RegistrationOfficer) : null;
  } catch {
    return null;
  }
}

function setCachedOfficer(officer: RegistrationOfficer | null) {
  if (typeof window === "undefined") return;
  try {
    if (officer) {
      window.localStorage.setItem(OFFICER_CACHE_KEY, JSON.stringify(officer));
    } else {
      window.localStorage.removeItem(OFFICER_CACHE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export const fetchRegUnitQueryOptions = () =>
  queryOptions({
    queryKey: ["reg-unit-me"],
    queryFn: async (): Promise<RegistrationOfficer | null> => {
      const token = getStoredRegUnitToken();
      if (!token) {
        try {
          const res = await regUnitApi.get("/registration-unit/me", {
            timeout: 6000,
          });
          const officer = res.data?.officer ?? null;
          setCachedOfficer(officer);
          return officer;
        } catch {
          return null;
        }
      }
      try {
        const res = await regUnitApi.get("/registration-unit/me", {
          timeout: 6000,
        });
        const officer = res.data?.officer ?? null;
        setCachedOfficer(officer);
        return officer;
      } catch (err: any) {
        const status = err?.response?.status;
        if (status === 401 || status === 403) {
          setRegUnitToken(null);
          setCachedOfficer(null);
          return null;
        }
        return getCachedOfficer();
      }
    },
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

export function useRegUnitAuth() {
  return useQuery(fetchRegUnitQueryOptions());
}

export function useRegUnitLogin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { uniqueID: string; password: string }) => {
      const res = await regUnitApi.post("/registration-unit/login", payload);
      return res.data as {
        token: string;
        officer: RegistrationOfficer;
        message: string;
      };
    },
    onSuccess: (data) => {
      setRegUnitToken(data.token);
      setCachedOfficer(data.officer);
      qc.setQueryData(["reg-unit-me"], data.officer);
    },
  });
}

export function useRegUnitLogout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      await regUnitApi.post("/registration-unit/logout");
    },
    onSettled: () => {
      setRegUnitToken(null);
      setCachedOfficer(null);
      qc.removeQueries({ queryKey: ["reg-unit-me"] });
      if (typeof window !== "undefined") {
        window.location.href = "/registration-unit/login";
      }
    },
  });
}
