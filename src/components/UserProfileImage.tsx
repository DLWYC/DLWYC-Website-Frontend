import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuthUser } from "@/features/auth/hooks/useAuthUser";

const getInitials = (name?: string) =>
  (name ?? "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase() || "U";

const UserProfileImage = ({
  imageWidth,
  className = "",
}: {
  imageWidth: number;
  className?: string;
}) => {
  const { data: user } = useAuthUser();

  return (
    <Avatar
      style={{ width: `${imageWidth}px`, height: `${imageWidth}px` }}
      className={`h-full w-full object-cover ${className}`}
    >
      <AvatarImage
        src={user?.profilePicture || undefined}
        alt={user?.fullName ?? "User profile"}
        loading="lazy"
        decoding="async"
        className="h-full w-full object-cover"
      />
      <AvatarFallback className="text-[15px] bg-primary-main text-white font-rubik">
        {getInitials(user?.fullName)}
      </AvatarFallback>
    </Avatar>
  );
};

export default UserProfileImage;
