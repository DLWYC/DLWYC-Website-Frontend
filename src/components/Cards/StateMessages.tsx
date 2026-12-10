import { Link } from "@tanstack/react-router";
import { Skeleton } from "@/components/ui/skeleton";
import NotFound from "@/assets/notfound.png";

export function Message({ title, text, action, image }: { title: string; text: string; action?: React.ReactNode; image?: boolean }) {
  return (
    <div role="status" className="flex min-h-[260px] h-full flex-col items-center justify-center gap-3 rounded-3xl border border-dashed border-black/10 bg-white/60 p-8 text-center">
      {image && <img src={NotFound} alt="" width={90} height={90} className="w-[90px]" />}
      <p className="font-header text-[18px] font-medium">{title}</p>
      <p className="max-w-[340px] text-[13px] text-muted-foreground">{text}</p>
      {action}
    </div>
  );
}

export function MembersSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="space-y-4 rounded-3xl border border-black/5 bg-white p-5">
          <Skeleton className="h-[72px] w-[72px] rounded-full" />
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      ))}
    </div>
  );
}

const pill = "rounded-full bg-[#0b0b0b] px-5 py-2 text-[13px] text-white";

export const ErrorState = ({ onRetry }: { onRetry: () => void }) => (
  <Message
    title="We couldn't load your family"
    text="Something went wrong while fetching your family details. Check your connection and try again."
    action={<button type="button" onClick={onRetry} className={pill}>Try again</button>}
  />
);

export const NotRegisteredState = ({ eventTitle }: { eventTitle?: string }) => (
  <Message
    image
    title="You haven't registered for camp yet"
    text={`Families are assigned once your registration${eventTitle ? ` for ${eventTitle}` : ""} is paid and confirmed.`}
    action={<Link to="/dashboard/events" className={pill}>Go to events</Link>}
  />
);

export const PendingState = ({ onCheck, checking }: { onCheck: () => void; checking: boolean }) => (
  <Message
    image
    title="We're placing you in a family"
    text="Your registration is confirmed. Your family is being assigned. This page checks automatically, so you don't need to refresh."
    action={<button type="button" onClick={onCheck} disabled={checking} className={`${pill} disabled:opacity-60`}>{checking ? "Checking…" : "Check now"}</button>}
  />
);

export const NotAvailableState = () => (
  <Message
    image
    title="Families aren't set up yet"
    text="Camp families haven't been opened for this event. Check back soon."
    action={<Link to="/dashboard" className="rounded-full border px-5 py-2 text-[13px] hover:bg-muted">Back to dashboard</Link>}
  />
);
