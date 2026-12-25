import { requireRole } from "@/lib/auth";
import { getReportsData } from "@/lib/admin-data";
import { getAdminDashboard } from "@/lib/queries";
import { ReportsView } from "@/components/admin/reports";
import { PageHeader } from "@/components/ui";
import { BarChart3 } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  await requireRole("ADMIN");
  const [report, dash] = await Promise.all([getReportsData(), getAdminDashboard()]);
  return (
    <div>
      <PageHeader title="Reports & Analytics" description="University-wide enrollment, engagement and academic overview." icon={<BarChart3 />} />
      <ReportsView report={report as any} stats={dash.stats as any} />
    </div>
  );
}
