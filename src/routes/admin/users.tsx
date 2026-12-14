import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Eye, Search, Users } from "lucide-react";
import {
  useAdminUsers,
  type AdminCamper,
} from "@/features/admin/hooks/useAdminQueries";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/admin/users")({
  component: AdminUsersPage,
});

const initials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase() || "?";

function UserAvatar({
  src,
  name,
  size = "sm",
}: {
  src?: string | null;
  name?: string;
  size?: "sm" | "lg";
}) {
  const [broken, setBroken] = useState(false);
  const dim = size === "lg" ? "h-16 w-16 text-lg" : "h-10 w-10 text-xs";
  return (
    <div
      className={`flex ${dim} shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-main/10 font-semibold text-primary-main`}
    >
      {src && !broken ? (
        <img
          src={src}
          alt={name || "User"}
          loading="lazy"
          onError={() => setBroken(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        initials(name)
      )}
    </div>
  );
}

function AdminUsersPage() {
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [archdeaconry, setArchdeaconry] = useState("ALL");
  const [page, setPage] = useState(1);
  const [selectedUser, setSelectedUser] = useState<AdminCamper | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const { data, isLoading, isFetching, isError, refetch } = useAdminUsers({
    search: debouncedSearch,
    archdeaconry,
    page,
    limit: 20,
  });

  const users = data?.users ?? [];
  const pagination = data?.pagination;
  const archdeaconries = data?.archdeaconries ?? [];

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Users Directory
          </h1>
          <p className="font-grotesk text-sm text-muted-foreground">
            Search and inspect registered campers (read-only).
          </p>
        </div>
        {pagination && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 font-grotesk text-xs font-medium text-muted-foreground border border-black/5">
            <Users className="h-3.5 w-3.5" />
            {pagination.total} total users
          </span>
        )}
      </header>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-3xl border border-black/5 bg-white p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by full name, unique ID, archdeaconry, or family..."
            className="rounded-full pl-9"
          />
        </div>

        <Select
          value={archdeaconry}
          onValueChange={(val) => {
            setArchdeaconry(val);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-full rounded-full sm:w-56">
            <SelectValue placeholder="Filter by Archdeaconry" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Archdeaconries</SelectItem>
            {archdeaconries.map((a) => (
              <SelectItem key={a} value={a}>
                {a}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-black/5 bg-white">
        {isLoading ? (
          <div className="space-y-3 p-5">
            {[0, 1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-14 rounded-2xl" />
            ))}
          </div>
        ) : isError ? (
          <div className="p-8 text-center">
            <p className="font-medium">Failed to load users</p>
            <button
              type="button"
              onClick={() => refetch()}
              className="mt-3 rounded-full bg-primary px-4 py-2 text-xs text-white hover:bg-primary/90"
            >
              Retry
            </button>
          </div>
        ) : users.length === 0 ? (
          <div className="p-10 text-center text-sm text-muted-foreground">
            No users match your search or filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-black/5 bg-[#f9fafb] font-grotesk text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-5 py-3.5">Camper</th>
                  <th className="px-4 py-3.5">Unique ID</th>
                  <th className="px-4 py-3.5">Archdeaconry</th>
                  <th className="px-4 py-3.5">Family</th>
                  <th className="px-5 py-3.5 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {users.map((user) => (
                  <tr
                    key={user._id}
                    className="transition-colors hover:bg-black/[0.02]"
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <UserAvatar
                          src={user.profilePicture}
                          name={user.fullName}
                        />
                        <div className="min-w-0">
                          <p className="truncate font-medium">
                            {user.fullName}
                          </p>
                          <p className="truncate font-grotesk text-xs text-muted-foreground">
                            {user.gender}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-grotesk text-xs font-medium">
                      {user.uniqueID}
                    </td>
                    <td className="px-4 py-3.5">
                      {user.archdeaconry || (
                        <span className="text-muted-foreground">Not set</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      {user.family ? (
                        <span className="inline-block rounded-full bg-primary-main/10 px-2.5 py-0.5 text-xs font-medium text-primary-main">
                          {user.family}
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          Unassigned
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedUser(user)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-black/10 px-3 py-1.5 text-xs font-medium hover:bg-black/5"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {pagination && pagination.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-black/5 px-5 py-3.5 text-xs">
            <span className="font-grotesk text-muted-foreground">
              Page {pagination.page} of {pagination.totalPages}
              {isFetching ? " (updating...)" : ""}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-full border border-black/10 px-3.5 py-1.5 font-medium disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-full bg-primary px-3.5 py-1.5 font-medium text-white hover:bg-primary/90 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Read-only User Details Modal */}
      <Dialog
        open={Boolean(selectedUser)}
        onOpenChange={(open) => !open && setSelectedUser(null)}
      >
        <DialogContent className="max-w-lg rounded-3xl">
          {selectedUser && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-3.5">
                  <UserAvatar
                    src={selectedUser.profilePicture}
                    name={selectedUser.fullName}
                    size="lg"
                  />
                  <div>
                    <DialogTitle className="text-xl">
                      {selectedUser.fullName}
                    </DialogTitle>
                    <DialogDescription className="font-grotesk">
                      {selectedUser.uniqueID}
                    </DialogDescription>
                  </div>
                </div>
              </DialogHeader>

              <dl className="mt-4 grid grid-cols-1 gap-3 rounded-2xl bg-[#f9fafb] p-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="font-grotesk text-xs text-muted-foreground">
                    Email
                  </dt>
                  <dd className="mt-0.5 break-all font-medium">
                    {selectedUser.email}
                  </dd>
                </div>
                <div>
                  <dt className="font-grotesk text-xs text-muted-foreground">
                    Phone
                  </dt>
                  <dd className="mt-0.5 font-medium">
                    {selectedUser.phoneNumber}
                  </dd>
                </div>
                <div>
                  <dt className="font-grotesk text-xs text-muted-foreground">
                    Gender
                  </dt>
                  <dd className="mt-0.5 font-medium">{selectedUser.gender}</dd>
                </div>
                <div>
                  <dt className="font-grotesk text-xs text-muted-foreground">
                    Age
                  </dt>
                  <dd className="mt-0.5 font-medium">{selectedUser.age}</dd>
                </div>
                <div>
                  <dt className="font-grotesk text-xs text-muted-foreground">
                    Archdeaconry
                  </dt>
                  <dd className="mt-0.5 font-medium">
                    {selectedUser.archdeaconry || "Not set"}
                  </dd>
                </div>
                <div>
                  <dt className="font-grotesk text-xs text-muted-foreground">
                    Parish
                  </dt>
                  <dd className="mt-0.5 font-medium">
                    {selectedUser.parish || "Not set"}
                  </dd>
                </div>
                <div>
                  <dt className="font-grotesk text-xs text-muted-foreground">
                    Family
                  </dt>
                  <dd className="mt-0.5 font-medium">
                    {selectedUser.family || "Unassigned"}
                  </dd>
                </div>
                <div>
                  <dt className="font-grotesk text-xs text-muted-foreground">
                    Profession
                  </dt>
                  <dd className="mt-0.5 font-medium">
                    {selectedUser.profession}
                  </dd>
                </div>
              </dl>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
