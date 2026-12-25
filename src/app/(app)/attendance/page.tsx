import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getMyAttendance } from "@/lib/queries";
import { PageHeader, Card, Badge, EmptyState, ProgressBar } from "@/components/ui";
import { CalendarCheck, ChevronRight, Users } from "lucide-react";
import { formatDate, cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const tone: Record<string, "green" | "red" | "amber" | "blue"> = { PRESENT: "green", ABSENT: "red", LATE: "amber", EXCUSED: "blue" };

export default async function AttendancePage() {
  const user = await requireUser();
  const { studentRows, sessions, teaching } = await getMyAttendance(user);
  const isLearner = user.role === "STUDENT";

  return (
    <div>
      <PageHeader title="Attendance" description={isLearner ? "Your attendance record across all enrolled courses." : "Attendance sessions for the courses you teach."} />

      {isLearner ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {studentRows.map(({ offering, records, pct }) => (
            <Card key={offering.id} className="anim-fade-up overflow-hidden">
              <Link href={`/courses/${offering.id}?tab=attendance`} className="block p-5 transition hover:bg-canvas/60 sm:p-6">
                <div className="flex items-center gap-3.5">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl text-white" style={{ background: `linear-gradient(135deg, ${offering.courseColor ?? "#6D3BEE"}, ${offering.courseColor ?? "#6D3BEE"}CC)` }}>
                    <CalendarCheck className="h-6 w-6" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-[16px] font-bold text-ink">{offering.courseTitle}</p>
                    <p className="truncate text-[12.5px] font-semibold text-muted">{offering.programCode} · Section {offering.section}</p>
                  </div>
                  <ChevronRight className="h-5 w-5 text-slate-300" />
                </div>
                <div className="mt-5 flex items-center gap-4">
                  <ProgressBar value={pct ?? 0} barClassName={cn(pct != null && pct < 75 && "bg-gradient-to-r from-red-400 to-red-500")} />
                  <span className={cn("font-display text-xl font-bold", pct != null && pct >= 75 ? "text-emerald-600" : "text-red-500")}>{pct != null ? `${pct}%` : "—"}</span>
                </div>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {(["PRESENT", "LATE", "ABSENT", "EXCUSED"] as const).map((st) => (
                    <Badge key={st} tone={tone[st]}>{records.filter((r) => r.status === st).length} {st.charAt(0) + st.slice(1).toLowerCase()}</Badge>
                  ))}
                </div>
              </Link>
            </Card>
          ))}
          {studentRows.length === 0 && <Card className="lg:col-span-2"><EmptyState icon={<CalendarCheck />} title="No attendance records" description="Once your instructors mark sessions, your attendance appears here." /></Card>}
        </div>
      ) : (
        <div className="space-y-3.5">
          {sessions.map((s) => (
            <Link key={s.id} href={`/courses/${s.offeringId}?tab=attendance`}>
              <Card className="group flex items-center gap-4 p-5 transition-all hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-pop">
                <span className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
                  <span className="text-[9px] font-bold uppercase">{formatDate(s.date).slice(0, 3)}</span>
                  <span className="font-display text-lg font-bold leading-none">{new Date(s.date).getDate()}</span>
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-bold text-ink group-hover:text-brand-700">{s.topic ?? "Class session"}</p>
                  <p className="truncate text-[12.5px] font-semibold text-muted">{s.courseTitle} · Section {s.section} · {formatDate(s.date)}</p>
                </div>
                <Badge tone="slate"><Users className="h-3 w-3" /> {s.marked}/{s.learners}</Badge>
                <ChevronRight className="h-5 w-5 text-slate-300 transition-transform group-hover:translate-x-1 group-hover:text-brand-600" />
              </Card>
            </Link>
          ))}
          {sessions.length === 0 && <Card><EmptyState icon={<CalendarCheck />} title="No sessions recorded" description={teaching.length ? "Open a course workspace and mark attendance." : "You have no teaching assignments."} /></Card>}
        </div>
      )}
    </div>
  );
}
