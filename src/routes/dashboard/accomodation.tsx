import { useState, type ReactNode } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Building2, DoorOpen, Layers, Phone } from "lucide-react";

import NotFound from "@/assets/notfound.png";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useGetMyRoom,
  type Roommate,
} from "@/features/dashboard/hooks/useGetMyRoom";

export const Route = createFileRoute("/dashboard/accomodation")({
  pendingMs: 100,
  pendingComponent: () => (
    <div className="mx-auto flex max-w-[1100px] flex-col gap-6 p-4 font-header">
      <Skeleton className="h-12 w-52 rounded-2xl" />
      <PageSkeleton />
    </div>
  ),
  component: AccommodationPage,
});

/* ------------------------------ Helpers ------------------------------ */

const isEmpty = (v: unknown) => v == null || String(v).trim() === "";

const initials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase() || "?";

/* ------------------------------ Pieces ------------------------------ */

function Avatar({ person }: { person: Roommate }) {
  const [broken, setBroken] = useState(false);
  const showImage = person.profilePicture && !broken;

  return (
    <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-main/10 font-semibold text-primary-main">
      {showImage ? (
        <img
          src={person.profilePicture}
          alt={person.fullName ?? "Roommate"}
          loading="lazy"
          onError={() => setBroken(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        initials(person.fullName)
      )}
    </div>
  );
}

function Fact({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value?: unknown;
}) {
  return (
    <div className="rounded-2xl border border-black/5 bg-white p-4 sm:p-5">
      <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-full bg-primary-main/10 text-primary-main">
        {icon}
      </div>
      <p className=" text-[11px] uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      {isEmpty(value) ? (
        <span className="mt-1 inline-block rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800">
          Coming soon
        </span>
      ) : (
        <p className="mt-0.5 truncate text-[18px] font-semibold leading-tight">
          {String(value)}
        </p>
      )}
    </div>
  );
}

function RoommateCard({ mate }: { mate: Roommate }) {
  return (
    <article className="flex flex-col gap-4 rounded-2xl border border-black/5 bg-white p-5 transition-shadow hover:shadow-md">
      <div className="flex items-center gap-3">
        <Avatar person={mate} />
        <div className="min-w-0">
          <h3 className="truncate text-lg font-medium leading-tight">
            {mate.fullName ?? "Not available"}
          </h3>
          <p className="truncate font-grotesk text-[13px] text-muted-foreground">
            {mate.archdeaconry ?? "Not available"}
          </p>
        </div>
      </div>

      <dl className="space-y-2 border-t pt-3 text-[13px]">
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">Family</dt>
          <dd className="truncate font-medium">
            {mate.family ?? "Not available"}
          </dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">Phone</dt>
          <dd className="font-medium">
            {mate.phone ? (
              <a
                href={`tel:${mate.phone.replace(/\s/g, "")}`}
                className="inline-flex items-center gap-1 hover:underline"
              >
                <Phone className="h-3 w-3" />
                {mate.phone}
              </a>
            ) : (
              <span className="font-normal text-muted-foreground">
                Not available
              </span>
            )}
          </dd>
        </div>
      </dl>
    </article>
  );
}

function Message({
  title,
  text,
  action,
  image,
}: {
  title: string;
  text: string;
  action?: ReactNode;
  image?: boolean;
}) {
  return (
    <div className="flex min-h-[260px] flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-black/10 bg-white p-8 text-center">
      {image && <img src={NotFound} alt="" width={90} height={90} />}
      <p className="text-lg font-medium">{title}</p>
      <p className="max-w-[360px] text-[13px] text-muted-foreground">{text}</p>
      {action}
    </div>
  );
}

function PageSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-[120px] rounded-3xl" />
        ))}
      </div>
      <div className="grid gap-3 min-[560px]:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-[170px] rounded-3xl" />
        ))}
      </div>
    </div>
  );
}

/* ------------------------------ Route ------------------------------ */

function AccommodationPage() {
  const { data: room, isLoading, isError, refetch } = useGetMyRoom();
  const mates = room?.roommates ?? [];

  const renderBody = () => {
    if (isLoading) return <PageSkeleton />;

    if (isError) {
      return (
        <Message
          title="We couldn't load your room"
          text="Something went wrong while fetching your room details."
          action={
            <button
              type="button"
              onClick={() => refetch()}
              className="rounded-full bg-primary px-5 py-2 text-[13px] text-white hover:bg-primary/90"
            >
              Try again
            </button>
          }
        />
      );
    }

    if (!room) {
      return (
        <Message
          image
          title="No room assigned yet"
          text="Your hostel and room allocation will be available once your registration is paid and confirmed."
          action={
            <Link
              to="/dashboard"
              className="rounded-full border px-5 py-2 text-[13px] hover:bg-muted"
            >
              Back to dashboard
            </Link>
          }
        />
      );
    }

    return (
      <>
        {/* Hostel banner */}
        <section className="flex items-center gap-4 rounded-2xl bg-primary p-5 text-white sm:p-6">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/15 text-white">
            <Building2 className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="font-grotesk text-xs text-white/70">Hostel</p>
            <p className="truncate text-xl font-semibold">
              {room.hostelName ?? "Not available"}
            </p>
          </div>
        </section>

        {/* Key facts */}
        <section
          className="grid grid-cols-1 gap-3 sm:grid-cols-3"
          aria-label="Room details"
        >
          <Fact
            icon={<DoorOpen className="h-4 w-4" />}
            label="Room number"
            value={room.roomNumber}
          />
          <Fact
            icon={<Layers className="h-4 w-4" />}
            label="Floor"
            value={room.floor}
          />
          <Fact
            icon={<Building2 className="h-4 w-4" />}
            label="Block"
            value={room.block}
          />
        </section>

        {/* Roommates */}
        <section className="space-y-3">
          <div>
            <h2 className="text-[22px] font-medium tracking-tight">
              Your roommates
            </h2>
            <p className="font-grotesk text-[13px] text-muted-foreground">
              {mates.length === 0
                ? "No one else has been added yet"
                : `${mates.length} ${mates.length === 1 ? "person" : "people"} sharing with you`}
            </p>
          </div>

          {mates.length === 0 ? (
            <Message
              image
              title="No roommates yet"
              text="You're the only one assigned to this room so far. Others may be added soon."
            />
          ) : (
            <div className="grid gap-3 min-[560px]:grid-cols-2 xl:grid-cols-3">
              {mates.map((m) => (
                <RoommateCard key={m._id ?? m.fullName} mate={m} />
              ))}
            </div>
          )}
        </section>
      </>
    );
  };

  return (
    <div className="mx-auto flex max-w-[1100px] px-4 py-3 flex-col gap-6 font-header">
      <header className="space-y-2">
        <h1 className="text-[28px] font-semibold leading-tight tracking-tight sm:text-[40px]">
          Your room
        </h1>
        <p className="font-grotesk text-sm text-muted-foreground">
          Where you'll stay and who you'll be sharing with.
        </p>
      </header>

      {renderBody()}
    </div>
  );
}
