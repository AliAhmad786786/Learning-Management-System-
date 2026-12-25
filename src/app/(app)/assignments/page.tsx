import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getMyAssignmentsPage } from "@/lib/queries";
import { PageHeader, Card, Badge, EmptyState } from "@/components/ui";
import { ClipboardCheck, Clock, ChevronRight, CheckCircle2 } from "lucide-react";
import { formatDate, cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AssignmentsPage() {
  const user = await requireUser();
  const { items, canTeachAny } = await getMyAssignmentsPage(user);
  const now = new Date();

  return (
    <div>
      <PageHeader title="Assignments" description={canTeachAny ? "Assignments across your teaching courses with submission tracking." : "All assignments from your enrolled courses — submit and track grades."} />
      <div className="space-y-3.5">
        {items.map((a) => {
          const duePast = a.dueDate && new Date(a.dueDate) < now;
          const studentDone = !!a.mySubmissionId;
          return (
            <Link key={a.id} href={`/assignments/${a.id}`}>
              <Card className="group flex flex-col gap-3 p-5 transition-all hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-pop sm:flex-row sm:items-center sm:gap-5 sm:p-5">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white" style={{ background: `linear-gradient(135deg, ${a.courseColor ?? "#6D3BEE"}, ${a.courseColor ?? "#6D3BEE"}CC)` }}>
                  <ClipboardCheck className="h-6 w-6" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-[16px] font-bold text-ink group-hover:text-brand-700">{a.title}</p>
                  <p className="mt-0.5 truncate text-[13px] font-semibold text-muted">{a.courseTitle} · Section {a.section}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5 sm:justify-end">
                  {user.role === "STUDENT" && (
                    studentDone ? (
                      <Badge tone={a.myStatus === "GRADED" ? "green" : a.myStatus === "LATE" ? "amber" : "blue"}>
                        <CheckCircle2 className="h-3 w-3" /> {a.myStatus === "GRADED" ? `${a.myPoints}/${a.maxPoints}` : a.myStatus}
                      </Badge>
                    ) : duePast ? <Badge tone="red">Closed</Badge> : <Badge tone="amber">To do</Badge>
                  )}
                  {canTeachAny && <Badge tone="brand">{a.submissionCount} submissions</Badge>}
                  <span className={cn("inline-flex items-center gap-1.5 text-[12.5px] font-semibold", duePast && !studentDone ? "text-red-500" : "text-muted")}>
                    <Clock className="h-4 w-4" /> {a.dueDate ? formatDate(a.dueDate) : "No due"}
                  </span>
                  <ChevronRight className="hidden h-5 w-5 text-slate-300 transition-transform group-hover:translate-x-1 group-hover:text-brand-600 sm:block" />
                </div>
              </Card>
            </Link>
          );
        })}
        {items.length === 0 && <Card><EmptyState icon={<ClipboardCheck />} title="No assignments" description="Assignments from your courses will be listed here." /></Card>}
      </div>
    </div>
  );
}
