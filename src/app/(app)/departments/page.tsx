import { requireRole } from "@/lib/auth";
import { getDepartments } from "@/lib/admin-data";
import { DepartmentManager } from "@/components/admin/structure";
import { PageHeader } from "@/components/ui";
import { Building2 } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function DepartmentsPage() {
  await requireRole("ADMIN");
  const departments = await getDepartments();
  return (
    <div>
      <PageHeader title="Departments" description="Manage the university's faculties and academic departments." icon={<Building2 />} />
      <DepartmentManager initial={departments as any} />
    </div>
  );
}
