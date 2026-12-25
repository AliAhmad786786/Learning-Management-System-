import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getAssignmentDetail } from "@/lib/queries";
import AssignmentDetail from "@/components/assignment-detail";

export const dynamic = "force-dynamic";

export default async function AssignmentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const data = await getAssignmentDetail(Number(id), user);
  if (!data) notFound();
  return <AssignmentDetail data={data} />;
}
