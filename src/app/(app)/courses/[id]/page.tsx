import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getCourseWorkspace } from "@/lib/queries";
import { getAllocationData } from "@/lib/admin-data";
import CourseWorkspace from "@/components/course/workspace";

export const dynamic = "force-dynamic";

export default async function CourseWorkspacePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const { tab } = await searchParams;
  const offeringId = Number(id);
  if (!Number.isFinite(offeringId)) notFound();

  const [data, alloc] = await Promise.all([
    getCourseWorkspace(offeringId, user),
    getAllocationData(),
  ]);
  if (!data) notFound();

  return <CourseWorkspace data={data} viewer={user} people={alloc.people} initialTab={tab} />;
}
