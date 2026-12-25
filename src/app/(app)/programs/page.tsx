import { requireRole } from "@/lib/auth";
import { getPrograms, getDepartments } from "@/lib/admin-data";
import { ProgramManager } from "@/components/admin/structure";
import { PageHeader } from "@/components/ui";
import { GraduationCap } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ProgramsPage() {
  await requireRole("ADMIN");
  const [programs, departments] = await Promise.all([getPrograms(), getDepartments()]);
  return (
    <div>
      <PageHeader title="Degree Programs" description="Undergraduate and graduate programs offered by each department." icon={<GraduationCap />} />
      <ProgramManager initial={programs as any} departments={departments as any} />
    </div>
  );
}
