import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getMyResults, getTeachingOfferings } from "@/lib/queries";
import { PageHeader, Card, Badge, EmptyState, ProgressBar } from "@/components/ui";
import { BarChart3, Award, ChevronRight, GraduationCap } from "lucide-react";
import { letterGrade } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function GradesPage() {
  const user = await requireUser();

  if (user.role !== "STUDENT") {
    const courses = await getTeachingOfferings(user);
    return (
      <div>
        <PageHeader title="Grades & Gradebooks" description="Open a course gradebook to assess students and post results." />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {courses.map((c) => (
            <Link key={c.id} href={`/courses/${c.id}?tab=grades`}>
              <Card className="group flex h-full items-center gap-4 p-5 transition-all hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-pop">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600"><BarChart3 className="h-6 w-6" /></span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-[16px] font-bold text-ink group-hover:text-brand-700">{c.courseTitle}</p>
                  <p className="truncate text-[12.5px] font-semibold text-muted">{c.learnerCount} learners · Section {c.section}</p>
                </div>
                <ChevronRight className="h-5 w-5 text-slate-300 transition-transform group-hover:translate-x-1 group-hover:text-brand-600" />
              </Card>
            </Link>
          ))}
          {courses.length === 0 && <Card className="sm:col-span-2 xl:col-span-3"><EmptyState icon={<BarChart3 />} title="No teaching courses" /></Card>}
        </div>
      </div>
    );
  }

  const { results, gpa, rollNo } = await getMyResults(user);
  const gradedCourses = results.filter((r) => r.average != null);
  const cgpa = gpa ?? "—";

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
        <Card className="anim-fade-up col-span-2 flex items-center gap-5 bg-gradient-to-r from-brand-700 to-violet-700 p-6 text-white sm:col-span-1 lg:col-span-2">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15"><Award className="h-7 w-7" /></span>
          <div>
            <p className="font-display text-4xl font-bold leading-none">{cgpa}</p>
            <p className="mt-1.5 text-[12.5px] font-semibold text-brand-100">Cumulative GPA · {rollNo ?? "—"}</p>
          </div>
        </Card>
        <Card className="anim-fade-up p-6 text-center"><p className="font-display text-3xl font-bold text-ink">{results.length}</p><p className="mt-1 text-[12px] font-bold uppercase tracking-wide text-muted">Courses</p></Card>
        <Card className="anim-fade-up p-6 text-center"><p className="font-display text-3xl font-bold text-emerald-600">{gradedCourses.length ? Math.round(gradedCourses.reduce((a, r) => a + (r.average ?? 0), 0) / gradedCourses.length) : "—"}{gradedCourses.length ? "%" : ""}</p><p className="mt-1 text-[12px] font-bold uppercase tracking-wide text-muted">Avg score</p></Card>
        <Card className="anim-fade-up col-span-2 p-6 text-center sm:col-span-1 lg:col-span-1"><p className="font-display text-3xl font-bold text-brand-700">{gradedCourses.filter((r) => (r.average ?? 0) >= 70).length}</p><p className="mt-1 text-[12px] font-bold uppercase tracking-wide text-muted">Distinctions</p></Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {results.map(({ offering, items, average }) => (
          <Card key={offering.id} className="anim-fade-up overflow-hidden">
            <div className="flex items-center gap-3.5 border-b border-line/70 p-5 sm:px-6">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl text-white" style={{ background: `linear-gradient(135deg, ${offering.courseColor ?? "#6D3BEE"}, ${offering.courseColor ?? "#6D3BEE"}CC)` }}>
                <GraduationCap className="h-5.5 w-5.5 h-6 w-6" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-[16px] font-bold text-ink">{offering.courseTitle}</p>
                <p className="truncate text-[12px] font-semibold text-muted">{offering.courseCode} · {offering.academicYearName}</p>
              </div>
              {average != null && <Badge tone={average >= 70 ? "green" : average >= 50 ? "amber" : "red"} className="text-[13px]">{average}% · {letterGrade(average)}</Badge>}
            </div>
            <ul className="divide-y divide-line/60">
              {items.slice(0, 5).map((it, i) => {
                const p = Math.round((it.score / it.max) * 100);
                return (
                  <li key={i} className="flex items-center gap-3 px-5 py-3 sm:px-6">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13.5px] font-bold text-ink">{it.title}</p>
                      <p className="text-[11.5px] font-semibold text-muted">{it.kind}</p>
                    </div>
                    <div className="hidden w-28 sm:block"><ProgressBar value={p} className="h-2" /></div>
                    <span className="w-16 text-right text-[13.5px] font-bold text-ink">{it.score}/{it.max}</span>
                    <Badge tone={p >= 70 ? "green" : p >= 50 ? "amber" : "red"}>{letterGrade(p)}</Badge>
                  </li>
                );
              })}
              {items.length === 0 && <li className="px-6 py-8 text-center text-sm text-muted">No graded items yet.</li>}
            </ul>
            <Link href={`/courses/${offering.id}?tab=grades`} className="flex items-center justify-center gap-1.5 border-t border-line/70 bg-canvas/50 py-3 text-[13px] font-bold text-brand-700 transition hover:bg-brand-50">
              View full result <ChevronRight className="h-4 w-4" />
            </Link>
          </Card>
        ))}
        {results.length === 0 && <Card className="lg:col-span-2"><EmptyState icon={<BarChart3 />} title="No results available" description="Your published grades and GPA will appear here." /></Card>}
      </div>
    </div>
  );
}
