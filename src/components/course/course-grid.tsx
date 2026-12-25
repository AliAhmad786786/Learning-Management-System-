import Link from "next/link";
import { Users, ChevronRight, MapPin, Presentation, ShieldCheck } from "lucide-react";
import { Card, Badge, Avatar } from "@/components/ui";
import { CourseTile } from "@/components/course-icon";
import type { OfferingCard } from "@/lib/queries";

export function CourseGrid({
  courses,
  emptyTitle = "No courses found",
  emptyDescription = "Courses you are enrolled or assigned to will appear here.",
}: {
  courses: OfferingCard[];
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  if (courses.length === 0) {
    return (
      <Card className="anim-fade-up">
        <div className="flex flex-col items-center px-6 py-16 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-50 text-brand-400">
            <Users className="h-8 w-8" />
          </span>
          <h3 className="mt-4 font-display text-lg font-bold text-ink">{emptyTitle}</h3>
          <p className="mt-1.5 max-w-sm text-sm text-muted">{emptyDescription}</p>
        </div>
      </Card>
    );
  }
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
      {courses.map((c, i) => (
        <Link
          key={c.id}
          href={`/courses/${c.id}`}
          className="anim-fade-up group flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-card transition-all duration-300 hover:-translate-y-1 hover:border-brand-200 hover:shadow-pop"
          style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}
        >
          <div className="flex items-start gap-3.5 p-5 pb-4">
            <CourseTile icon={c.courseIcon} color={c.courseColor} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-canvas px-1.5 py-0.5 text-[10.5px] font-bold tracking-wide text-muted ring-1 ring-line">{c.courseCode}</span>
                {c.myRole === "INSTRUCTOR" && <Badge tone="blue"><ShieldCheck className="h-3 w-3" /> Faculty</Badge>}
                {c.myRole === "TA" && <Badge tone="violet"><Presentation className="h-3 w-3" /> TA</Badge>}
                {c.myRole === "LEARNER" && <Badge tone="green">Student</Badge>}
              </div>
              <h3 className="mt-2 line-clamp-2 font-display text-[16.5px] font-bold leading-snug text-ink transition-colors group-hover:text-brand-700">{c.courseTitle}</h3>
            </div>
          </div>
          <div className="px-5 pb-4">
            <p className="truncate text-[12.5px] font-semibold text-muted">
              {c.programCode ?? "University"} · Section {c.section} · {c.academicYearName}
            </p>
            {c.scheduleLabel && <p className="mt-1.5 flex items-center gap-1.5 truncate text-[12px] text-slate-400"><MapPin className="h-3.5 w-3.5 shrink-0" /> {c.room ? `${c.room} · ` : ""}{c.scheduleLabel}</p>}
          </div>
          <div className="mt-auto flex items-center justify-between border-t border-line/70 bg-canvas/50 px-5 py-3">
            <span className="flex items-center gap-1.5 text-[12px] font-bold text-muted">
              <Users className="h-4 w-4 text-brand-500" /> {c.learnerCount} learners
            </span>
            <span className="flex items-center">
              <span className="flex -space-x-2">
                {c.staff.slice(0, 3).map((s, idx) => (
                  <Avatar key={idx} name={s.name} color={s.color} size={26} className="ring-2 ring-white" />
                ))}
              </span>
              <ChevronRight className="ml-1 h-4.5 w-4.5 h-5 w-5 text-slate-300 transition-transform group-hover:translate-x-1 group-hover:text-brand-600" />
            </span>
          </div>
        </Link>
      ))}
    </div>
  );
}
