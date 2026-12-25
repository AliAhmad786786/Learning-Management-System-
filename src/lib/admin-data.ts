import "server-only";
import { db } from "@/db";
import {
  users, studentProfiles, teacherProfiles, departments, programs, studentBatches,
  academicYears, courses, programCourses, courseOfferings, courseAssignments, auditLogs,
  attendanceRecords,
} from "@/db/schema";
import { eq, desc, asc, count, sql } from "drizzle-orm";

/* All correlated count subqueries use fully-qualified raw identifiers to
   avoid ambiguous bare columns inside joins. */

export async function getDepartments() {
  return db
    .select({
      id: departments.id, name: departments.name, code: departments.code,
      description: departments.description, icon: departments.icon,
      programCount: countSub(`select count(*) from "programs" "p" where "p"."department_id" = "departments"."id"`),
      studentCount: countSub(`select count(*) from "student_profiles" "sp" join "programs" "p" on "p"."id" = "sp"."program_id" where "p"."department_id" = "departments"."id"`),
      facultyCount: countSub(`select count(*) from "teacher_profiles" "t" where "t"."department_id" = "departments"."id"`),
      courseCount: countSub(`select count(*) from "courses" "c" where "c"."department_id" = "departments"."id"`),
    })
    .from(departments)
    .orderBy(asc(departments.name));
}

function countSub(query: string) {
  return sql<number>`(${sql.raw(query)})`;
}

export async function getPrograms() {
  return db
    .select({
      id: programs.id, name: programs.name, code: programs.code, degreeLevel: programs.degreeLevel,
      durationYears: programs.durationYears, description: programs.description, departmentId: programs.departmentId,
      departmentName: departments.name, departmentCode: departments.code,
      batchCount: countSub(`select count(*) from "student_batches" "b" where "b"."program_id" = "programs"."id"`),
      studentCount: countSub(`select count(*) from "student_profiles" "sp" where "sp"."program_id" = "programs"."id"`),
      courseCount: countSub(`select count(*) from "program_courses" "pc" where "pc"."program_id" = "programs"."id"`),
    })
    .from(programs)
    .innerJoin(departments, eq(programs.departmentId, departments.id))
    .orderBy(asc(programs.name));
}

export async function getBatches() {
  return db
    .select({
      id: studentBatches.id, name: studentBatches.name, code: studentBatches.code,
      admissionYear: studentBatches.admissionYear, currentStudyYear: studentBatches.currentStudyYear,
      status: studentBatches.status, programId: studentBatches.programId,
      programName: programs.name, programCode: programs.code, departmentName: departments.name,
      studentCount: countSub(`select count(*) from "student_profiles" "sp" where "sp"."batch_id" = "student_batches"."id"`),
      offeringCount: countSub(`select count(*) from "course_offerings" "co" where "co"."batch_id" = "student_batches"."id"`),
    })
    .from(studentBatches)
    .innerJoin(programs, eq(studentBatches.programId, programs.id))
    .innerJoin(departments, eq(programs.departmentId, departments.id))
    .orderBy(desc(studentBatches.admissionYear), asc(programs.code));
}

export async function getAcademicYears() {
  return db
    .select({
      id: academicYears.id, name: academicYears.name, code: academicYears.code,
      startDate: academicYears.startDate, endDate: academicYears.endDate, isCurrent: academicYears.isCurrent,
      offeringCount: countSub(`select count(*) from "course_offerings" "co" where "co"."academic_year_id" = "academic_years"."id"`),
    })
    .from(academicYears)
    .orderBy(desc(academicYears.startDate));
}

export async function getCatalogue() {
  return db
    .select({
      id: courses.id, code: courses.code, title: courses.title, description: courses.description,
      credits: courses.credits, icon: courses.icon, color: courses.color, departmentId: courses.departmentId,
      departmentName: departments.name, departmentCode: departments.code,
      offeringCount: countSub(`select count(*) from "course_offerings" "co" where "co"."course_id" = "courses"."id"`),
      programCount: countSub(`select count(*) from "program_courses" "pc" where "pc"."course_id" = "courses"."id"`),
    })
    .from(courses)
    .innerJoin(departments, eq(courses.departmentId, departments.id))
    .orderBy(asc(courses.code));
}

export async function getCurriculum(courseId?: number) {
  return db
    .select({
      id: programCourses.id, programId: programCourses.programId, courseId: programCourses.courseId,
      studyYear: programCourses.studyYear, semester: programCourses.semester, isRequired: programCourses.isRequired,
      programName: programs.name, programCode: programs.code,
      courseCode: courses.code, courseTitle: courses.title,
    })
    .from(programCourses)
    .innerJoin(programs, eq(programCourses.programId, programs.id))
    .innerJoin(courses, eq(programCourses.courseId, courses.id))
    .where(courseId ? eq(programCourses.courseId, courseId) : undefined)
    .orderBy(asc(programs.code), asc(programCourses.studyYear));
}

export async function getUsers(roleFilter?: string, q?: string) {
  const rows = await db
    .select({
      id: users.id, name: users.name, email: users.email, role: users.role, status: users.status,
      title: users.title, phone: users.phone, avatarColor: users.avatarColor, lastLoginAt: users.lastLoginAt,
      createdAt: users.createdAt,
      rollNo: studentProfiles.rollNo, programName: programs.name, batchName: studentBatches.name,
      currentStudyYear: studentProfiles.currentStudyYear, gpa: studentProfiles.gpa,
      employeeNo: teacherProfiles.employeeNo, designation: teacherProfiles.designation,
      departmentName: departments.name,
    })
    .from(users)
    .leftJoin(studentProfiles, eq(studentProfiles.userId, users.id))
    .leftJoin(teacherProfiles, eq(teacherProfiles.userId, users.id))
    .leftJoin(programs, eq(studentProfiles.programId, programs.id))
    .leftJoin(studentBatches, eq(studentProfiles.batchId, studentBatches.id))
    .leftJoin(departments, eq(teacherProfiles.departmentId, departments.id))
    .orderBy(desc(users.createdAt));
  return rows.filter((r) => {
    if (roleFilter && roleFilter !== "ALL" && r.role !== roleFilter) return false;
    if (q && q.trim()) {
      const needle = q.toLowerCase();
      return [r.name, r.email, r.rollNo, r.employeeNo, r.departmentName, r.programName]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(needle));
    }
    return true;
  });
}

export async function getAllocationData() {
  const [years, progs, depts, catalogue, batches, offerings, people] = await Promise.all([
    getAcademicYears(),
    getPrograms(),
    getDepartments(),
    getCatalogue(),
    getBatches(),
    db
      .select({
        id: courseOfferings.id, section: courseOfferings.section, status: courseOfferings.status,
        academicYearId: courseOfferings.academicYearId, programId: courseOfferings.programId,
        batchId: courseOfferings.batchId, courseId: courseOfferings.courseId, room: courseOfferings.room,
        courseTitle: courses.title, courseCode: courses.code, courseColor: courses.color,
        yearName: academicYears.name, batchName: studentBatches.name, programCode: programs.code,
        learnerCount: countSub(`select count(*) from "course_assignments" "ca" where "ca"."offering_id" = "course_offerings"."id" and "ca"."type" = 'LEARNER' and "ca"."status" = 'ACTIVE'`),
        instructorCount: countSub(`select count(*) from "course_assignments" "ca" where "ca"."offering_id" = "course_offerings"."id" and "ca"."type" = 'INSTRUCTOR' and "ca"."status" = 'ACTIVE'`),
        taCount: countSub(`select count(*) from "course_assignments" "ca" where "ca"."offering_id" = "course_offerings"."id" and "ca"."type" = 'TEACHING_ASSISTANT' and "ca"."status" = 'ACTIVE'`),
      })
      .from(courseOfferings)
      .innerJoin(courses, eq(courseOfferings.courseId, courses.id))
      .innerJoin(academicYears, eq(courseOfferings.academicYearId, academicYears.id))
      .leftJoin(studentBatches, eq(courseOfferings.batchId, studentBatches.id))
      .leftJoin(programs, eq(courseOfferings.programId, programs.id))
      .orderBy(desc(courseOfferings.createdAt)),
    db
      .select({ id: users.id, name: users.name, email: users.email, role: users.role, avatarColor: users.avatarColor, status: users.status })
      .from(users)
      .where(eq(users.status, "ACTIVE"))
      .orderBy(asc(users.name)),
  ]);

  const assignments = await db
    .select({
      id: courseAssignments.id, offeringId: courseAssignments.offeringId, userId: courseAssignments.userId,
      type: courseAssignments.type, status: courseAssignments.status,
      name: users.name, email: users.email, avatarColor: users.avatarColor,
    })
    .from(courseAssignments)
    .innerJoin(users, eq(courseAssignments.userId, users.id))
    .where(eq(courseAssignments.status, "ACTIVE"));

  return { years, progs, depts, catalogue, batches, offerings, people, assignments };
}

export async function getReportsData() {
  const [byRole, byDept, enrollmentByProgram, attendanceAgg, recentLogs] = await Promise.all([
    db.select({ role: users.role, v: count() }).from(users).groupBy(users.role),
    db
      .select({
        name: departments.name, code: departments.code,
        users: countSub(`select count(*) from "users" "u" left join "teacher_profiles" "tp" on "tp"."user_id" = "u"."id" left join "student_profiles" "sp" on "sp"."user_id" = "u"."id" where "tp"."department_id" = "departments"."id" or "sp"."program_id" in (select "p"."id" from "programs" "p" where "p"."department_id" = "departments"."id")`),
        programs: countSub(`select count(*) from "programs" "p" where "p"."department_id" = "departments"."id"`),
        courses: countSub(`select count(*) from "courses" "c" where "c"."department_id" = "departments"."id"`),
      })
      .from(departments)
      .orderBy(asc(departments.name)),
    db
      .select({
        code: programs.code, name: programs.name,
        students: countSub(`select count(*) from "student_profiles" "sp" where "sp"."program_id" = "programs"."id"`),
      })
      .from(programs)
      .orderBy(asc(programs.code)),
    db
      .select({ status: attendanceRecords.status, v: count() })
      .from(attendanceRecords)
      .groupBy(attendanceRecords.status),
    db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(40),
  ]);

  const offeringsByStatus = await db
    .select({ status: courseOfferings.status, v: count() })
    .from(courseOfferings)
    .groupBy(courseOfferings.status);

  return { byRole, byDept, enrollmentByProgram, attendanceAgg, recentLogs, offeringsByStatus };
}

export async function getAuditLogs(limit = 60) {
  return db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(limit);
}

export async function getSettingsData(user: { id: number; role: string }) {
  const [profile] = await db
    .select({
      phone: users.phone, title: users.title,
      rollNo: studentProfiles.rollNo, programName: programs.name, batchName: studentBatches.name,
      currentStudyYear: studentProfiles.currentStudyYear, gpa: studentProfiles.gpa,
      employeeNo: teacherProfiles.employeeNo, designation: teacherProfiles.designation,
      departmentName: departments.name,
    })
    .from(users)
    .leftJoin(studentProfiles, eq(studentProfiles.userId, users.id))
    .leftJoin(teacherProfiles, eq(teacherProfiles.userId, users.id))
    .leftJoin(programs, eq(studentProfiles.programId, programs.id))
    .leftJoin(studentBatches, eq(studentProfiles.batchId, studentBatches.id))
    .leftJoin(departments, eq(teacherProfiles.departmentId, departments.id))
    .where(eq(users.id, user.id))
    .limit(1);
  return profile ?? null;
}
