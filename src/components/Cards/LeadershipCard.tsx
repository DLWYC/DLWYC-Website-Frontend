import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";


export type Person = {
  //   id: string;
  fullName: string;
  archdeaconry: string | null;
  profilePicture: string | null;
  /** true for the logged-in user's own entry (set by the server) */
  isMe?: boolean;
};

export function LeaderTile({
  role,
  person,
  icon,
}: {
  role: string;
  person?: Person | null;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl bg-white/[0.08] p-4">
      <p className="mb-3 flex items-center gap-1.5 font-grotesk text-[12px] uppercase tracking-wide text-white/60">
        {icon}
        {role}
      </p>
      {person ? (
        <div className="flex items-center gap-3">
          <Avatar className={`flex place-content-center items-center h-[80px] w-[80px] rounded-[5px]`}>
            <AvatarImage
              src={person?.profilePicture ?? undefined}
              loading="lazy"
              className="text-[20px] bg-primary-main text-white font-rubik h-full w-full object-cover "
            />
            <AvatarFallback className="text-[15px] bg-primary-main text-white font-rubik">
              {person?.fullName
                .split(" ")
                .map((part: any) => part[0])
                .join("")}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate font-header text-[17px] font-medium text-white">
              {person.fullName}
              {person.isMe ? " (you)" : ""}
            </p>
            <p className="truncate font-grotesk text-[13px] text-white/60">
              {person.archdeaconry ?? ""} Archdeaconry
            </p>
          </div>
        </div>
      ) : (
        <p className="rounded-full bg-white/10 px-3 py-1 text-center font-grotesk text-[12px] text-white/70">
          Not assigned yet
        </p>
      )}
    </div>
  );
}
