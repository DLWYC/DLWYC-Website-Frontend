import { queryOptions, useQuery } from "@tanstack/react-query";
import { api } from "@/config/api";

export const fetchUserQueryOptions = () => {
  return queryOptions({
    queryKey: ["authUser"],
    queryFn: async () => {
      const token = localStorage.getItem("token");
      const user = await api.get("/user/profile", {
        headers: {
          authorization: `Bearer ${token}`,
        },
      });
      return user.data;
    },
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
};

export function useAuthUser() {
  return useQuery(fetchUserQueryOptions());
}
