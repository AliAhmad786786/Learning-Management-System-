import { requireRole } from "@/lib/auth";
import { getAllocationData } from "@/lib/admin-data";
import AllocationManager from "@/components/admin/allocation";
import { PageHeader } from "@/components/ui";
import { Network } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AllocationPage() {
  await requireRole("ADMIN");
  const data = await getAllocationData();
  return (
    <div>
      <PageHeader title="Course Allocation" description="Create offerings and allocate instructors, teaching assistants and learners." icon={<Network />} />
      <AllocationManager data={data as any} />
    </div>
  );
}
