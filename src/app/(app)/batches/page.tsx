import { requireRole } from "@/lib/auth";
import { getBatches, getPrograms } from "@/lib/admin-data";
import { BatchManager } from "@/components/admin/structure";
import { PageHeader } from "@/components/ui";
import { Layers3 } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function BatchesPage() {
  await requireRole("ADMIN");
  const [batches, programs] = await Promise.all([getBatches(), getPrograms()]);
  return (
    <div>
      <PageHeader title="Student Batches" description="Admission cohorts per program — distinct from academic years and current study year." icon={<Layers3 />} />
      <BatchManager initial={batches as any} programs={programs as any} />
    </div>
  );
}
