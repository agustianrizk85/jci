import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Button } from "@/components/ui/button.tsx";
import MemberCard from "./_components/member-card.tsx";
import MemberFilters from "./_components/member-filters.tsx";
import MemberAddDialog from "./_components/member-add-dialog.tsx";
import { useState } from "react";
import { Users, UserPlus } from "lucide-react";
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyDescription } from "@/components/ui/empty.tsx";

export default function MembersPage() {
  const allMembers = useQuery(api.members.listAll, {});
  const allDivisions = useQuery(api.admin.listDivisions, {});
  const currentUser = useQuery(api.users.getCurrentUser, {});
  const [searchQuery, setSearchQuery] = useState("");
  const [divisionFilter, setDivisionFilter] = useState("all");
  const [roleFilter, setRoleFilter] = useState("all");
  const [addOpen, setAddOpen] = useState(false);

  const isAdmin = currentUser?.role === "Admin";

  if (allMembers === undefined || allDivisions === undefined) {
    return (
      <div className="p-6 lg:p-8">
        <Skeleton className="h-10 w-48 mb-2" />
        <Skeleton className="h-5 w-72 mb-8" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-64 w-full rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  // Use divisions from database
  const divisions = allDivisions.map((d) => d.name).sort();

  // Apply filters
  const filtered = allMembers.filter((m) => {
    const matchesSearch =
      searchQuery === "" ||
      (m.name ?? "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (m.email ?? "").toLowerCase().includes(searchQuery.toLowerCase());
    const matchesDivision =
      divisionFilter === "all" || m.division === divisionFilter;
    const matchesRole = roleFilter === "all" || m.role === roleFilter;
    return matchesSearch && matchesDivision && matchesRole;
  });

  return (
    <div className="p-6 lg:p-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl lg:text-3xl font-extrabold text-foreground tracking-tight">
            Member Directory
          </h1>
          <p className="text-muted-foreground mt-1">
            {allMembers.length} members for the 2026 term
          </p>
        </div>
        {isAdmin && (
          <Button
            onClick={() => setAddOpen(true)}
            className="gap-2 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            Add Member
          </Button>
        )}
      </div>

      {/* Filters */}
      <MemberFilters
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        divisionFilter={divisionFilter}
        onDivisionChange={setDivisionFilter}
        roleFilter={roleFilter}
        onRoleChange={setRoleFilter}
        divisions={divisions}
      />

      {/* Grid */}
      {filtered.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon"><Users /></EmptyMedia>
            <EmptyTitle>No members found</EmptyTitle>
            <EmptyDescription>Try adjusting your search or filters</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filtered.map((member) => (
            <MemberCard key={member._id} member={member} />
          ))}
        </div>
      )}

      {/* Add Member Dialog */}
      {addOpen && (
        <MemberAddDialog open={addOpen} onOpenChange={setAddOpen} />
      )}
    </div>
  );
}
