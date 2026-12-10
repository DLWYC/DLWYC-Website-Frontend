import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/dashboard/events/$id")({
  validateSearch: (search: Record<string, unknown>): { trxref?: string } => ({
    trxref: typeof search.trxref === "string" ? search.trxref : undefined,
  }),
});
