import { Input } from "@/components/ui/input.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select.tsx";
import { Search } from "lucide-react";

type MemberFiltersProps = {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  divisionFilter: string;
  onDivisionChange: (value: string) => void;
  roleFilter: string;
  onRoleChange: (value: string) => void;
  divisions: string[];
};

export default function MemberFilters({
  searchQuery,
  onSearchChange,
  divisionFilter,
  onDivisionChange,
  roleFilter,
  onRoleChange,
  divisions,
}: MemberFiltersProps) {
  return (
    <div className="flex flex-col sm:flex-row gap-3 mb-6">
      <div className="relative flex-1 max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Search by name or email..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-9"
        />
      </div>
      <Select value={divisionFilter} onValueChange={onDivisionChange}>
        <SelectTrigger className="w-full sm:w-48">
          <SelectValue placeholder="All Divisions" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Divisions</SelectItem>
          {divisions.map((d) => (
            <SelectItem key={d} value={d}>
              {d}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={roleFilter} onValueChange={onRoleChange}>
        <SelectTrigger className="w-full sm:w-36">
          <SelectValue placeholder="All Roles" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Roles</SelectItem>
          <SelectItem value="Admin">Admin</SelectItem>
          <SelectItem value="User">User</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
