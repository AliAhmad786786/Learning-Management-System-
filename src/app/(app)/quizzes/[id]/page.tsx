import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getQuizDetail } from "@/lib/queries";
import QuizRunner from "@/components/quiz-runner";

export const dynamic = "force-dynamic";

export default async function QuizDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const data = await getQuizDetail(Number(id), user);
  if (!data) notFound();
  return <QuizRunner data={data} />;
}
