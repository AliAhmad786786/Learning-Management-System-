import { requireRole } from "@/lib/auth";
import { getAuditLogs } from "@/lib/admin-data";
import { AuditView } from "@/components/admin/reports";
import { PageHeader } from "@/components/ui";
import { ScrollText } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AuditPage() {
  await requireRole("ADMIN");
  const logs = await getAuditLogs(100);
  return (
    <div>
      <PageHeader title="Audit Log" description="Immutable record of administrative and grading actions across the university." icon={<ScrollText />} />
      <AuditView logs={logs as any} />
    </div>
  );
}
