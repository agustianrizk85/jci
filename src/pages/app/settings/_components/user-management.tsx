import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.tsx";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select.tsx";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { toast } from "sonner";
import { ConvexError } from "convex/values";
import { ShieldCheck, User as UserIcon } from "lucide-react";
import type { Id } from "@/convex/_generated/dataModel.d.ts";

type UserRow = {
  _id: Id<"users">;
  name: string;
  email: string;
  role: "Admin" | "User";
  division: string;
  tokenIdentifier: string;
};

type DivisionOption = {
  _id: Id<"divisions">;
  name: string;
  memberCount: number;
};

export default function UserManagement({
  users,
  divisions,
}: {
  users: UserRow[];
  divisions: DivisionOption[];
}) {
  const updateRole = useMutation(api.admin.updateUserRole);
  const updateDivision = useMutation(api.admin.updateUserDivision);

  // Get all unique division names (from divisions table + any currently assigned)
  const allDivisionNames = Array.from(
    new Set([
      ...divisions.map((d) => d.name),
      ...users.map((u) => u.division),
    ]),
  ).sort();

  const handleRoleChange = async (userId: Id<"users">, role: "Admin" | "User") => {
    try {
      await updateRole({ userId, role });
      toast.success("Role updated");
    } catch (error) {
      if (error instanceof ConvexError) {
        const { message } = error.data as { code: string; message: string };
        toast.error(message);
      } else {
        toast.error("Failed to update role");
      }
    }
  };

  const handleDivisionChange = async (userId: Id<"users">, division: string) => {
    try {
      await updateDivision({ userId, division });
      toast.success("Division updated");
    } catch (error) {
      if (error instanceof ConvexError) {
        const { message } = error.data as { code: string; message: string };
        toast.error(message);
      } else {
        toast.error("Failed to update division");
      }
    }
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold">User Management</CardTitle>
        <p className="text-xs text-muted-foreground">Change roles and divisions for all members</p>
      </CardHeader>
      <CardContent className="px-4 pt-0">
        <div className="border rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead className="font-semibold">Name</TableHead>
                  <TableHead className="font-semibold">Email</TableHead>
                  <TableHead className="font-semibold w-36">Role</TableHead>
                  <TableHead className="font-semibold w-44">Division</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((user) => (
                  <TableRow key={user._id}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        {user.role === "Admin" ? (
                          <ShieldCheck className="w-3.5 h-3.5 text-primary shrink-0" />
                        ) : (
                          <UserIcon className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                        )}
                        <span className="truncate">{user.name}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground truncate max-w-[180px]">
                      {user.email}
                    </TableCell>
                    <TableCell>
                      <Select
                        value={user.role}
                        onValueChange={(v) => handleRoleChange(user._id, v as "Admin" | "User")}
                      >
                        <SelectTrigger className="h-8 text-xs w-28">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Admin">Admin</SelectItem>
                          <SelectItem value="User">User</SelectItem>
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      <Select
                        value={user.division}
                        onValueChange={(v) => handleDivisionChange(user._id, v)}
                      >
                        <SelectTrigger className="h-8 text-xs w-40">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {allDivisionNames.map((d) => (
                            <SelectItem key={d} value={d}>{d}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
