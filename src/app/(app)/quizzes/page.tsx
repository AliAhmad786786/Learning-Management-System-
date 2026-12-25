import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getMyQuizzesPage } from "@/lib/queries";
import { PageHeader, Card, Badge, EmptyState } from "@/components/ui";
import { HelpCircle, Clock, ChevronRight, CheckCircle2, ListChecks } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function QuizzesPage() {
  const user = await requireUser();
  const { items } = await getMyQuizzesPage(user);
  const canTeach = user.role === "INSTRUCTOR" || user.role === "ADMIN";

  return (
    <div>
      <PageHeader title="Quizzes" description={canTeach ? "Build quizzes and review attempts across your courses." : "Take quizzes and review your results."} />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {items.map((q) => (
          <Link key={q.id} href={`/quizzes/${q.id}`}>
            <Card className="group flex h-full flex-col gap-3 p-5 transition-all hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-pop">
              <div className="flex items-start gap-3.5">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
                  <HelpCircle className="h-6 w-6" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 font-display text-[16px] font-bold text-ink group-hover:text-brand-700">{q.title}</p>
                  <p className="mt-0.5 truncate text-[12.5px] font-semibold text-muted">{q.courseTitle}</p>
                </div>
                <ChevronRight className="h-5 w-5 shrink-0 text-slate-300 transition-transform group-hover:translate-x-1 group-hover:text-brand-600" />
              </div>
              <div className="mt-auto flex flex-wrap items-center gap-2">
                <Badge tone="slate"><ListChecks className="h-3 w-3" /> {q.questionCount} Qs</Badge>
                <Badge tone="slate"><Clock className="h-3 w-3" /> {q.durationMinutes}m</Badge>
                {user.role === "STUDENT" ? (
                  q.myAttemptId ? <Badge tone="green"><CheckCircle2 className="h-3 w-3" /> {q.myScore}/{q.myMax}</Badge> : <Badge tone="amber">Not attempted</Badge>
                ) : (
                  <Badge tone="brand">{q.attemptCount} attempts</Badge>
                )}
              </div>
            </Card>
          </Link>
        ))}
        {items.length === 0 && (
          <Card className="md:col-span-2"><EmptyState icon={<HelpCircle />} title="No quizzes" description="Quizzes from your courses will appear here." /></Card>
        )}
      </div>
    </div>
  );
}
