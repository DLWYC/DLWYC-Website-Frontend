import type { ReactNode } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Crown, Shield, Users } from "lucide-react";
import {
  ErrorState,
  NotAvailableState,
  NotRegisteredState,
  Message,
} from "@/components/Cards/StateMessages";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetMyFamily } from "@/features/dashboard/hooks/useGetMyFamily";
import { LeaderTile } from "@/components/Cards/LeadershipCard";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MemberCard } from "@/components/Cards/MemberCard";

export const Route = createFileRoute("/dashboard/family")({
  pendingMs: 100,
  pendingComponent: FamilySkeleton,
  component: FamilyPage,
});

function StateShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-[80vh] items-center justify-center px-5 font-sora">
      <div className="w-full rounded-md bg-white">{children}</div>
    </div>
  );
}

function FamilySkeleton() {
  return (
    <div className="flex w-full flex-col gap-4" aria-busy="true">
      <Skeleton className="h-40 w-full rounded-md" />
      <div className="grid gap-6 lg:grid-cols-3">
        <Skeleton className="h-64 rounded-md lg:col-span-2" />
        <Skeleton className="h-64 rounded-md lg:col-span-1" />
      </div>
    </div>
  );
}

function FamilyPage() {
  const { data: family, isLoading, isError, refetch } = useGetMyFamily();

  if (isLoading) return <FamilySkeleton />;

  if (isError) {
    return (
      <StateShell>
        <ErrorState onRetry={refetch} />
      </StateShell>
    );
  }

  switch (family?.status) {
    case "not_registered":
      return (
        <StateShell>
          <NotRegisteredState />
        </StateShell>
      );
    case "not_available":
    case "not_applicable":
      return (
        <StateShell>
          <NotAvailableState />
        </StateShell>
      );
  }

  const name = family?.family?.name ?? "Your family";
  const rawMembers = family?.family?.members ?? [];
  const members = [...rawMembers].sort((a: any, b: any) =>
    a?.isMe === b?.isMe ? 0 : a?.isMe ? -1 : 1,
  );

  return (
    <div className="flex w-full flex-col gap-4 font-sora">
      {/* Hero */}
      <header className="flex flex-col gap-5 rounded-md bg-primary-main px-6 py-10 text-white md:py-12">
        <h1 className="max-w-md text-3xl font-medium leading-tight">
          Welcome to your family page
        </h1>
        <p className="inline-flex w-fit items-center gap-3 rounded-full bg-white px-4 py-2 text-sm font-medium text-black">
          <span className="text-black/60">Family name</span>
          <span className="flex items-center gap-2">
            <Crown size={18} aria-hidden /> {name}
          </span>
        </p>
      </header>

      {/* Content */}
      <div className="grid gap-6 lg:grid-cols-3 min-h-[60vh]">
        <section
          aria-labelledby="members-heading"
          className="order-2 min-h-64 rounded-md bg-white p-5 lg:order-1 lg:col-span-2"
        >
          <h2
            id="members-heading"
            className="flex items-center gap-2 text-lg font-medium"
          >
            <Users size={20} aria-hidden /> Family members
          </h2>

          <ScrollArea className="h-[65vh] lg:h-auto lg:min-h-0 lg:flex-1">
            <div className="pb-1 pr-3">
              {members.length === 0 ? (
                <Message
                  image
                  title="No members yet"
                  text="Members will appear here once they are added to your family."
                />
              ) : (
                <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-1 xl:grid-cols-2">
                  {members.map((m: any, idx: number) => (
                    <MemberCard key={m._id ?? `${m.fullName}-${idx}`} member={m} />
                  ))}
                </div>
              )}
            </div>
          </ScrollArea>
        </section>

        <aside
          aria-labelledby="leadership-heading"
          className="order-1 flex flex-col gap-4 rounded-md bg-primary-main p-5 text-white lg:order-2 lg:col-span-1"
        >
          <h2
            id="leadership-heading"
            className="flex items-center gap-2 text-lg font-medium"
          >
            <Crown size={20} aria-hidden /> Family leadership
          </h2>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 lg:content-start">
            <LeaderTile
              role="Family Leader"
              person={family?.family?.leader}
              icon={<Crown className="h-3.5 w-3.5 text-[#b6f23a]" />}
            />
            <LeaderTile
              role="Asst. Family Leader"
              person={family?.family?.asstLeader}
              icon={<Shield className="h-3.5 w-3.5 text-[#b6f23a]" />}
            />
          </div>
        </aside>
      </div>
    </div>
  );
}
