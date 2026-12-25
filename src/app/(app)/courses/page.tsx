import { requireUser } from "@/lib/auth";
import { getAccessibleOfferings, getTeachingOfferings, getLearningOfferings } from "@/lib/queries";
import { CourseGrid } from "@/components/course/course-grid";
import { PageHeader, ButtonLink } from "@/components/ui";
import { Network, SearchX } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function CoursesPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const user = await requireUser();
  const { q } = await searchParams;
  const query = (q ?? "").trim().toLowerCase();

  let courses;
  let title = "My Courses";
  let description = "Courses assigned to your account for the current academic year.";
  if (user.role === "ADMIN") {
    courses = await getAccessibleOfferings(user);
    title = "Course Offerings";
    description = "Every section and offering across all departments, batches and academic years.";
  } else if (user.role === "INSTRUCTOR") {
    courses = await getTeachingOfferings(user);
    title = "My Teaching Courses";
    description = "Course sections you are assigned to teach.";
  } else {
    courses = await getLearningOfferings(user);
    title = "My Learning Courses";
    description = "Courses you are enrolled in as a student.";
  }

  if (query) {
    courses = courses.filter((c) =>
      [c.courseTitle, c.courseCode, c.programCode, c.batchName, c.section].filter(Boolean).some((v) => String(v).toLowerCase().includes(query))
    );
  }

  return (
    <div>
      <PageHeader
        title={title}
        description={description}
        actions={user.role === "ADMIN" ? <ButtonLink href="/allocation"><Network className="h-4 w-4" /> Course Allocation</ButtonLink> : undefined}
      />
      {query && (
        <p className="mb-4 flex items-center gap-2 text-sm font-semibold text-muted">
          <SearchX className="h-4 w-4" /> Results for “{q}” — {courses.length} found
        </p>
      )}
      <CourseGrid courses={courses} emptyTitle={query ? "No matching courses" : "No courses yet"} emptyDescription={query ? "Try a different course name or code." : "Once the administrator allocates you to a course offering, it will appear here."} />
    </div>
  );
}
