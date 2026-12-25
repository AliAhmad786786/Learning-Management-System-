import { requireRole } from "@/lib/auth";
import { getAcademicYears } from "@/lib/admin-data";
import { YearManager } from "@/components/admin/structure";
import { PageHeader } from "@/components/ui";
import { CalendarRange } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AcademicYearsPage() {
  await requireRole("ADMIN");
  const years = await getAcademicYears();
  return (
    <div>
      <PageHeader title="Academic Years" description="The annual teaching cycle, kept separate from admission batches and student study years." icon={<CalendarRange />} />
      <YearManager initial={years as any} />
    </div>
  );
}
