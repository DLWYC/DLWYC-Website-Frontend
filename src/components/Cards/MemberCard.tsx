import { memo } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";

export type Member = {
  _id: string;
  fullName: string;
  archdeaconry: string;
  profilePicture: string;
  isMe?: boolean;
};

export const MemberCard = memo(function MemberCard({
  member,
}: {
  member: Member;
}) {
  return (
    <article
      className={`flex flex-col gap-4 rounded-2xl border bg-white p-5 transition-shadow [contain-intrinsic-size:auto_150px] [content-visibility:auto] hover:shadow-md ${
        member.isMe
          ? "border-primary-main/40 ring-1 ring-primary-main/20"
          : "border-black/5"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <Avatar
          className={`flex place-content-center items-center h-[80px] w-[80px] rounded-[5px]`}
        >
          <AvatarImage
            src={member.profilePicture}
            loading="lazy"
            className="text-[20px] bg-primary-main text-white font-rubik h-full w-full object-cover "
          />
          <AvatarFallback className="text-[15px] bg-primary-main text-white font-rubik">
            {member.fullName
              .split(" ")
              .map((part: any) => part[0])
              .join("")}
          </AvatarFallback>
        </Avatar>

        {member.isMe && (
          <span className="rounded-full bg-primary-main px-2.5 py-0.5 font-grotesk text-[11px] font-medium text-white">
            You
          </span>
        )}
      </div>
      <div className="min-w-0">
        <h3 className="truncate font-header text-[19px] font-medium leading-tight">
          {member.fullName}
        </h3>
        <p className="mt-1 truncate font-grotesk text-[13px] text-muted-foreground">
          {member.archdeaconry ?? "Not available"}
        </p>
      </div>
    </article>
  );
});
