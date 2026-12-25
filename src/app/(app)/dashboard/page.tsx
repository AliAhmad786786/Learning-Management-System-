import { requireUser } from "@/lib/auth";
import {
  getAdminDashboard, getInstructorDashboard, getStudentDashboard, getTeachingOfferings,
} from "@/lib/queries";
import { AdminDashboard, InstructorDashboard, StudentDashboard } from "@/components/dashboards";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await requireUser();

  if (user.role === "ADMIN") {
    const data = await getAdminDashboard();
    return <AdminDashboard data={data} user={user} />;
  }

  if (user.role === "INSTRUCTOR") {
    const data = await getInstructorDashboard(user);
    return <InstructorDashboard data={data} user={user} />;
  }

  const [data, teaching] = await Promise.all([
    getStudentDashboard(user),
    getTeachingOfferings(user),
  ]);
  const taCourses = teaching.filter((c) => c.myRole === "TA");
  return <StudentDashboard data={data} user={user} taCourses={taCourses} />;
}
