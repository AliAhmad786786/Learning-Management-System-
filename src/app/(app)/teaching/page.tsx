import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getTeachingOfferings } from "@/lib/queries";
import { CourseGrid } from "@/components/course/course-grid";
import { PageHeader } from "@/components/ui";
import { Presentation } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function TeachingPage() {
  const user = await requireUser();
  if (user.role !== "STUDENT") redirect("/courses");
  const all = await getTeachingOfferings(user);
  const taCourses = all.filter((c) => c.myRole === "TA");

  return (
    <div className="space-y-6">
      <div className="overflow-hidden rounded-2xl border border-brand-200 bg-gradient-to-r from-brand-700 via-brand-600 to-violet-600 p-6 text-white shadow-card sm:p-8">
        <div className="flex items-start gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 sm:h-14 sm:w-14">
            <Presentation className="h-6 w-6 sm:h-7 sm:w-7" />
          </span>
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight sm:text-[32px]">My Teaching Workspace</h1>
            <p className="mt-1.5 max-w-2xl text-[13.5px] leading-relaxed text-brand-100 sm:text-[15px]">
              You are a Teaching Assistant while remaining a student. Here you can assist faculty with materials,
              assignments, quizzes, attendance and grading in your assigned junior-batch courses. Your learning
              courses stay available under <span className="font-bold text-white">My Courses</span>.
            </p>
          </div>
        </div>
      </div>
      <div>
        <PageHeader title="Assisted Course Offerings" description="Courses where you hold an active TEACHING_ASSISTANT assignment." />
        <CourseGrid courses={taCourses} emptyTitle="No teaching assignments" emptyDescription="When an instructor or administrator assigns you as a TA, the course appears here." />
      </div>
    </div>
  );
}
