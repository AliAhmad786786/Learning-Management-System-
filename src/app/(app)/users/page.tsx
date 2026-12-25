import { requireRole } from "@/lib/auth";
import { getUsers, getPrograms, getBatches, getDepartments } from "@/lib/admin-data";
import UsersManager from "@/components/admin/users";
import { PageHeader } from "@/components/ui";
import { Users as UsersIcon } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ role?: string; q?: string; new?: string }> }) {
  await requireRole("ADMIN");
  const sp = await searchParams;
  const [users, programs, batches, departments] = await Promise.all([
    getUsers(sp.role && sp.role !== "ALL" ? sp.role : undefined, sp.q),
    getPrograms(), getBatches(), getDepartments(),
  ]);
  return (
    <div>
      <PageHeader title="Users" description="Administrator-controlled accounts for students, instructors and administrators." icon={<UsersIcon />} />
      <UsersManager
        users={users as any}
        programs={programs as any}
        batches={batches as any}
        departments={departments as any}
        initialRole={sp.role ?? "ALL"}
        initialQ={sp.q ?? ""}
        autoNew={sp.new === "1"}
      />
    </div>
  );
}
