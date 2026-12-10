import { api } from "@/config/api";
import { useQuery } from "@tanstack/react-query";

export function useGetMyFamily() {
  return useQuery({
    queryKey: ["my-family"],
    queryFn: async () => {
      const res = await api.get("/family/my-family");
      return res.data;
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: 1,
  });
}
