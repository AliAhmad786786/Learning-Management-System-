import "server-only";
import { db } from "@/db";
import {
  users, studentProfiles, teacherProfiles, departments, programs, studentBatches,
  academicYears, courses, programCourses, courseOfferings, courseAssignments,
  materials, assignments, submissions, quizzes, quizQuestions, quizAttempts,
  attendanceSessions, attendanceRecords, grades, announcements, classSessions,
  auditLogs,
} from "@/db/schema";
import { and, eq, inArray, desc, asc, sql, count, or, isNull } from "drizzle-orm";
import type { SafeUser } from "@/lib/auth";
import { getCourseRole, type CourseRole } from "@/lib/rbac";

/* ------------------------------------------------------------------ */
/* Shared shapes                                                       */
/* ------------------------------------------------------------------ */
export interface OfferingCard {
  id: number;
  section: string;
  room: string | null;
  scheduleLabel: string | null;
  status: string;
  courseId: number;
  courseCode: string;
  courseTitle: string;
  courseIcon: string | null;
  courseColor: string | null;
  credits: string;
  departmentName: string | null;
  programName: string | null;
  programCode: string | null;
  batchName: string | null;
  batchCode: string | null;
  academicYearName: string;
  myRole: CourseRole;
  learnerCount: number;
  staff: Array<{ name: string; role: string; color: string | null }>;
}

type RawOfferingRow = Omit<OfferingCard, "myRole" | "learnerCount" | "staff">;

function offeringSelection() {
  return {
    id: courseOfferings.id,
    section: courseOfferings.section,
    room: courseOfferings.room,
    scheduleLabel: courseOfferings.scheduleLabel,
    status: courseOfferings.status,
    courseId: courses.id,
    courseCode: courses.code,
    courseTitle: courses.title,
    courseIcon: courses.icon,
    courseColor: courses.color,
    credits: courses.credits,
    departmentName: departments.name,
    programName: programs.name,
    programCode: programs.code,
    batchName: studentBatches.name,
    batchCode: studentBatches.code,
    academicYearName: academicYears.name,
  };
}

const offeringJoins = (q: any) =>
  q
    .innerJoin(courses, eq(courseOfferings.courseId, courses.id))
    .innerJoin(academicYears, eq(courseOfferings.academicYearId, academicYears.id))
    .leftJoin(studentBatches, eq(courseOfferings.batchId, studentBatches.id))
    .leftJoin(programs, eq(courseOfferings.programId, programs.id))
    .leftJoin(departments, eq(courses.departmentId, departments.id));

async function hydrateCards(rows: RawOfferingRow[], viewer: SafeUser): Promise<OfferingCard[]> {
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.id);
  const members = await db
    .select({
      offeringId: courseAssignments.offeringId,
      type: courseAssignments.type,
      name: users.name,
      color: users.avatarColor,
    })
    .from(courseAssignments)
    .innerJoin(users, eq(courseAssignments.userId, users.id))
    .where(and(inArray(courseAssignments.offeringId, ids), eq(courseAssignments.status, "ACTIVE")));

  return Promise.all(
    rows.map(async (r) => {
      const role = viewer.role === "ADMIN" ? ("INSTRUCTOR" as CourseRole) : await getCourseRole(viewer.id, r.id);
      const here = members.filter((m) => m.offeringId === r.id);
      return {
        ...r,
        myRole: role,
        learnerCount: here.filter((m) => m.type === "LEARNER").length,
        staff: here
          .filter((m) => m.type !== "LEARNER")
          .map((m) => ({ name: m.name, role: m.type, color: m.color })),
      };
    })
  );
}

/** Offerings the viewer may open. Admins see every offering. */
export async function getAccessibleOfferings(viewer: SafeUser): Promise<OfferingCard[]> {
  if (viewer.role === "ADMIN") {
    const rows = await offeringJoins(db.select(offeringSelection()).from(courseOfferings)).orderBy(
      desc(courseOfferings.createdAt)
    );
    return hydrateCards(rows as unknown as RawOfferingRow[], viewer);
  }
  const mine = await db
    .select({ id: courseAssignments.offeringId })
    .from(courseAssignments)
    .where(and(eq(courseAssignments.userId, viewer.id), eq(courseAssignments.status, "ACTIVE")));
  const ids = [...new Set(mine.map((m) => m.id))];
  if (ids.length === 0) return [];
  const rows = await offeringJoins(db.select(offeringSelection()).from(courseOfferings)).where(
    inArray(courseOfferings.id, ids)
  );
  return hydrateCards(rows as unknown as RawOfferingRow[], viewer);
}

/** Offerings where the viewer teaches (INSTRUCTOR or TA). */
export async function getTeachingOfferings(viewer: SafeUser): Promise<OfferingCard[]> {
  if (viewer.role === "ADMIN") return getAccessibleOfferings(viewer);
  const mine = await db
    .select({ id: courseAssignments.offeringId })
    .from(courseAssignments)
    .where(
      and(
        eq(courseAssignments.userId, viewer.id),
        eq(courseAssignments.status, "ACTIVE"),
        inArray(courseAssignments.type, ["INSTRUCTOR", "TEACHING_ASSISTANT"])
      )
    );
  const ids = [...new Set(mine.map((m) => m.id))];
  if (ids.length === 0) return [];
  const rows = await offeringJoins(db.select(offeringSelection()).from(courseOfferings)).where(
    inArray(courseOfferings.id, ids)
  );
  return hydrateCards(rows as unknown as RawOfferingRow[], viewer);
}

/** Offerings where the viewer learns. */
export async function getLearningOfferings(viewer: SafeUser): Promise<OfferingCard[]> {
  const mine = await db
    .select({ id: courseAssignments.offeringId })
    .from(courseAssignments)
    .where(
      and(
        eq(courseAssignments.userId, viewer.id),
        eq(courseAssignments.type, "LEARNER"),
        eq(courseAssignments.status, "ACTIVE")
      )
    );
  const ids = [...new Set(mine.map((m) => m.id))];
  if (ids.length === 0) return [];
  const rows = await offeringJoins(db.select(offeringSelection()).from(courseOfferings)).where(
    inArray(courseOfferings.id, ids)
  );
  return hydrateCards(rows as unknown as RawOfferingRow[], viewer);
}

function announcementScope(courseIds: number[]) {
  return courseIds.length
    ? or(
        eq(announcements.scope, "UNIVERSITY"),
        and(eq(announcements.scope, "COURSE"), inArray(announcements.offeringId, courseIds))
      )!
    : eq(announcements.scope, "UNIVERSITY");
}

/* ------------------------------------------------------------------ */
/* Student dashboard                                                   */
/* ------------------------------------------------------------------ */
export async function getStudentDashboard(user: SafeUser) {
  const [profile] = await db.select().from(studentProfiles).where(eq(studentProfiles.userId, user.id)).limit(1);
  const myCourses = await getLearningOfferings(user);
  const courseIds = myCourses.map((c) => c.id);

  const [pendingAssignments, upcomingClasses, announcementsRows, attRows] = await Promise.all([
    courseIds.length
      ? db
          .select({
            id: assignments.id, title: assignments.title, dueDate: assignments.dueDate,
            offeringId: assignments.offeringId, courseTitle: courses.title, courseColor: courses.color,
          })
          .from(assignments)
          .innerJoin(courseOfferings, eq(assignments.offeringId, courseOfferings.id))
          .innerJoin(courses, eq(courseOfferings.courseId, courses.id))
          .leftJoin(
            submissions,
            and(eq(submissions.assignmentId, assignments.id), eq(submissions.studentId, user.id))
          )
          .where(and(inArray(assignments.offeringId, courseIds), isNull(submissions.id)))
          .orderBy(asc(assignments.dueDate))
          .limit(6)
      : Promise.resolve([]),
    courseIds.length
      ? db
          .select({
            id: classSessions.id, title: classSessions.title, startsAt: classSessions.startsAt,
            endsAt: classSessions.endsAt, room: classSessions.room, offeringId: classSessions.offeringId,
            courseTitle: courses.title,
          })
          .from(classSessions)
          .innerJoin(courseOfferings, eq(classSessions.offeringId, courseOfferings.id))
          .innerJoin(courses, eq(courseOfferings.courseId, courses.id))
          .where(and(inArray(classSessions.offeringId, courseIds), sql`${classSessions.startsAt} >= now()`))
          .orderBy(asc(classSessions.startsAt))
          .limit(5)
      : Promise.resolve([]),
    db
      .select({
        id: announcements.id, title: announcements.title, body: announcements.body,
        createdAt: announcements.createdAt, scope: announcements.scope, offeringId: announcements.offeringId,
        author: users.name,
      })
      .from(announcements)
      .leftJoin(users, eq(announcements.authorId, users.id))
      .where(announcementScope(courseIds))
      .orderBy(desc(announcements.createdAt))
      .limit(5),
    courseIds.length
      ? db
          .select({ status: attendanceRecords.status })
          .from(attendanceRecords)
          .innerJoin(attendanceSessions, eq(attendanceRecords.sessionId, attendanceSessions.id))
          .where(and(eq(attendanceRecords.studentId, user.id), inArray(attendanceSessions.offeringId, courseIds)))
      : Promise.resolve([] as Array<{ status: string }>),
  ]);

  const progress: Record<number, number> = {};
  for (const c of myCourses) {
    const [aCount, qCount, subCount, attemptCount, attTotal, attPresent] = await Promise.all([
      db.select({ v: count() }).from(assignments).where(eq(assignments.offeringId, c.id)),
      db.select({ v: count() }).from(quizzes).where(eq(quizzes.offeringId, c.id)),
      db
        .select({ v: count() })
        .from(submissions)
        .innerJoin(assignments, eq(submissions.assignmentId, assignments.id))
        .where(and(eq(assignments.offeringId, c.id), eq(submissions.studentId, user.id))),
      db
        .select({ v: count() })
        .from(quizAttempts)
        .innerJoin(quizzes, eq(quizAttempts.quizId, quizzes.id))
        .where(and(eq(quizzes.offeringId, c.id), eq(quizAttempts.studentId, user.id))),
      db
        .select({ v: count() })
        .from(attendanceRecords)
        .innerJoin(attendanceSessions, eq(attendanceRecords.sessionId, attendanceSessions.id))
        .where(and(eq(attendanceSessions.offeringId, c.id), eq(attendanceRecords.studentId, user.id))),
      db
        .select({ v: count() })
        .from(attendanceRecords)
        .innerJoin(attendanceSessions, eq(attendanceRecords.sessionId, attendanceSessions.id))
        .where(
          and(
            eq(attendanceSessions.offeringId, c.id),
            eq(attendanceRecords.studentId, user.id),
            inArray(attendanceRecords.status, ["PRESENT", "LATE"])
          )
        ),
    ]);
    const totalAssess = aCount[0].v + qCount[0].v;
    const doneAssess = subCount[0].v + attemptCount[0].v;
    const attPct = attTotal[0].v ? (attPresent[0].v / attTotal[0].v) * 100 : 100;
    const assessPct = totalAssess ? (doneAssess / totalAssess) * 100 : 0;
    progress[c.id] = Math.round(totalAssess ? assessPct * 0.7 + attPct * 0.3 : attPct);
  }

  const attendancePct = attRows.length
    ? Math.round((attRows.filter((r) => r.status === "PRESENT" || r.status === "LATE").length / attRows.length) * 100)
    : null;

  return {
    profile,
    courses: myCourses,
    progress,
    stats: {
      courseCount: myCourses.length,
      pendingCount: pendingAssignments.length,
      progressAvg: myCourses.length
        ? Math.round(Object.values(progress).reduce((a, b) => a + b, 0) / myCourses.length)
        : 0,
      gpa: profile?.gpa ? Number(profile.gpa).toFixed(2) : "—",
      attendancePct,
    },
    pendingAssignments,
    upcomingClasses,
    announcements: announcementsRows,
  };
}

/* ------------------------------------------------------------------ */
/* Instructor / TA dashboard                                           */
/* ------------------------------------------------------------------ */
export async function getInstructorDashboard(user: SafeUser) {
  const myCourses = await getTeachingOfferings(user);
  const ids = myCourses.map((c) => c.id);

  const [pendingSubmissions, upcomingClasses, announcementsRows, recentSubs] = await Promise.all([
    ids.length
      ? db
          .select({ v: count() })
          .from(submissions)
          .innerJoin(assignments, eq(submissions.assignmentId, assignments.id))
          .where(and(inArray(assignments.offeringId, ids), inArray(submissions.status, ["SUBMITTED", "LATE"])))
      : Promise.resolve([{ v: 0 }]),
    ids.length
      ? db
          .select({
            id: classSessions.id, title: classSessions.title, startsAt: classSessions.startsAt,
            endsAt: classSessions.endsAt, room: classSessions.room, offeringId: classSessions.offeringId,
            courseTitle: courses.title, section: courseOfferings.section,
          })
          .from(classSessions)
          .innerJoin(courseOfferings, eq(classSessions.offeringId, courseOfferings.id))
          .innerJoin(courses, eq(courseOfferings.courseId, courses.id))
          .where(and(inArray(classSessions.offeringId, ids), sql`${classSessions.startsAt} >= now()`))
          .orderBy(asc(classSessions.startsAt))
          .limit(5)
      : Promise.resolve([]),
    db
      .select({
        id: announcements.id, title: announcements.title, body: announcements.body,
        createdAt: announcements.createdAt, scope: announcements.scope, offeringId: announcements.offeringId,
        author: users.name,
      })
      .from(announcements)
      .leftJoin(users, eq(announcements.authorId, users.id))
      .where(announcementScope(ids))
      .orderBy(desc(announcements.createdAt))
      .limit(5),
    ids.length
      ? db
          .select({
            id: submissions.id, studentName: users.name, avatarColor: users.avatarColor,
            assignmentTitle: assignments.title, courseTitle: courses.title, offeringId: assignments.offeringId,
            submittedAt: submissions.submittedAt, status: submissions.status,
          })
          .from(submissions)
          .innerJoin(users, eq(submissions.studentId, users.id))
          .innerJoin(assignments, eq(submissions.assignmentId, assignments.id))
          .innerJoin(courseOfferings, eq(assignments.offeringId, courseOfferings.id))
          .innerJoin(courses, eq(courseOfferings.courseId, courses.id))
          .where(inArray(assignments.offeringId, ids))
          .orderBy(desc(submissions.submittedAt))
          .limit(6)
      : Promise.resolve([]),
  ]);

  const totalStudents = myCourses.reduce((sum, c) => sum + c.learnerCount, 0);

  return {
    courses: myCourses,
    stats: {
      activeCourses: myCourses.length,
      totalStudents,
      pendingSubmissions: pendingSubmissions[0]?.v ?? 0,
      upcomingClasses: upcomingClasses.length,
    },
    upcomingClasses,
    announcements: announcementsRows,
    recentSubmissions: recentSubs,
  };
}

/* ------------------------------------------------------------------ */
/* Admin dashboard                                                     */
/* ------------------------------------------------------------------ */
export async function getAdminDashboard() {
  const [userCounts, deptCount, programCount, courseCount, batchCount, offeringCount, year, depts, activity] =
    await Promise.all([
      db.select({ role: users.role, v: count() }).from(users).groupBy(users.role),
      db.select({ v: count() }).from(departments),
      db.select({ v: count() }).from(programs),
      db.select({ v: count() }).from(courses),
      db.select({ v: count() }).from(studentBatches).where(eq(studentBatches.status, "ACTIVE")),
      db.select({ v: count() }).from(courseOfferings).where(eq(courseOfferings.status, "ACTIVE")),
      db.select().from(academicYears).where(eq(academicYears.isCurrent, true)).limit(1),
      db
        .select({
          id: departments.id, name: departments.name, code: departments.code, icon: departments.icon,
          programs: sql<number>`(select count(*) from "programs" "p" where "p"."department_id" = "departments"."id")`,
          students: sql<number>`(select count(*) from "student_profiles" "sp" join "programs" "p" on "p"."id" = "sp"."program_id" where "p"."department_id" = "departments"."id")`,
        })
        .from(departments)
        .orderBy(asc(departments.name)),
      db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(7),
    ]);

  const countOf = (role: string) => userCounts.find((u) => u.role === role)?.v ?? 0;
  return {
    stats: {
      totalUsers: userCounts.reduce((a, b) => a + b.v, 0),
      students: countOf("STUDENT"),
      instructors: countOf("INSTRUCTOR"),
      admins: countOf("ADMIN"),
      departments: deptCount[0].v,
      programs: programCount[0].v,
      courses: courseCount[0].v,
      activeBatches: batchCount[0].v,
      activeOfferings: offeringCount[0].v,
    },
    currentYear: year[0] ?? null,
    departments: depts,
    activity,
  };
}

/* ------------------------------------------------------------------ */
/* Course workspace aggregate                                          */
/* ------------------------------------------------------------------ */
export async function getCourseWorkspace(offeringId: number, viewer: SafeUser) {
  const [offering] = await db
    .select({
      id: courseOfferings.id, section: courseOfferings.section, room: courseOfferings.room,
      scheduleLabel: courseOfferings.scheduleLabel, status: courseOfferings.status,
      startDate: courseOfferings.startDate, endDate: courseOfferings.endDate,
      courseId: courses.id, courseCode: courses.code, courseTitle: courses.title,
      courseDescription: courses.description, courseIcon: courses.icon, courseColor: courses.color,
      credits: courses.credits, departmentName: departments.name,
      programId: programs.id, programName: programs.name, programCode: programs.code,
      batchId: studentBatches.id, batchName: studentBatches.name, batchCode: studentBatches.code,
      yearName: academicYears.name,
    })
    .from(courseOfferings)
    .innerJoin(courses, eq(courseOfferings.courseId, courses.id))
    .innerJoin(academicYears, eq(courseOfferings.academicYearId, academicYears.id))
    .leftJoin(studentBatches, eq(courseOfferings.batchId, studentBatches.id))
    .leftJoin(programs, eq(courseOfferings.programId, programs.id))
    .leftJoin(departments, eq(courses.departmentId, departments.id))
    .where(eq(courseOfferings.id, offeringId))
    .limit(1);
  if (!offering) return null;

  const myRole = await getCourseRole(viewer.id, offeringId);
  if (viewer.role !== "ADMIN" && !myRole) return null;
  const effectiveRole: CourseRole = viewer.role === "ADMIN" ? "INSTRUCTOR" : myRole;
  const canTeach = effectiveRole === "INSTRUCTOR" || effectiveRole === "TA";
  const isInstructor = effectiveRole === "INSTRUCTOR";

  const [members, materialsRows, assignmentRows, quizRows, sessions, gradeRows, noticeRows, scheduleRows] =
    await Promise.all([
      db
        .select({
          id: courseAssignments.id, type: courseAssignments.type, status: courseAssignments.status,
          userId: users.id, name: users.name, email: users.email, avatarColor: users.avatarColor,
          rollNo: studentProfiles.rollNo, designation: teacherProfiles.designation,
        })
        .from(courseAssignments)
        .innerJoin(users, eq(courseAssignments.userId, users.id))
        .leftJoin(studentProfiles, eq(studentProfiles.userId, users.id))
        .leftJoin(teacherProfiles, eq(teacherProfiles.userId, users.id))
        .where(eq(courseAssignments.offeringId, offeringId))
        .orderBy(asc(courseAssignments.type)),
      db.select().from(materials).where(eq(materials.offeringId, offeringId)).orderBy(desc(materials.createdAt)),
      db.select().from(assignments).where(eq(assignments.offeringId, offeringId)).orderBy(desc(assignments.createdAt)),
      db.select().from(quizzes).where(eq(quizzes.offeringId, offeringId)).orderBy(desc(quizzes.createdAt)),
      db.select().from(attendanceSessions).where(eq(attendanceSessions.offeringId, offeringId)).orderBy(desc(attendanceSessions.date)),
      db.select().from(grades).where(eq(grades.offeringId, offeringId)).orderBy(desc(grades.createdAt)),
      db
        .select({ id: announcements.id, title: announcements.title, body: announcements.body, createdAt: announcements.createdAt, author: users.name, authorColor: users.avatarColor })
        .from(announcements)
        .leftJoin(users, eq(announcements.authorId, users.id))
        .where(and(eq(announcements.scope, "COURSE"), eq(announcements.offeringId, offeringId)))
        .orderBy(desc(announcements.createdAt)),
      db.select().from(classSessions).where(eq(classSessions.offeringId, offeringId)).orderBy(asc(classSessions.startsAt)),
    ]);

  const assignmentData = await Promise.all(
    assignmentRows.map(async (a) => {
      const subs = await db.select().from(submissions).where(eq(submissions.assignmentId, a.id));
      const mine = subs.find((s) => s.studentId === viewer.id) ?? null;
      return {
        ...a,
        submissionCount: subs.length,
        gradedCount: subs.filter((s) => s.status === "GRADED").length,
        pendingCount: subs.filter((s) => s.status !== "GRADED").length,
        mySubmission: mine,
      };
    })
  );

  const quizData = await Promise.all(
    quizRows.map(async (q) => {
      const questions = await db.select().from(quizQuestions).where(eq(quizQuestions.quizId, q.id)).orderBy(asc(quizQuestions.orderIndex));
      const attempts = await db.select().from(quizAttempts).where(eq(quizAttempts.quizId, q.id));
      const myAttempt = attempts.find((a) => a.studentId === viewer.id) ?? null;
      return { ...q, questions, attemptCount: attempts.length, myAttempt };
    })
  );

  const attendanceData = await Promise.all(
    sessions.map(async (s) => {
      const records = await db
        .select({ id: attendanceRecords.id, studentId: attendanceRecords.studentId, status: attendanceRecords.status, name: users.name, avatarColor: users.avatarColor, rollNo: studentProfiles.rollNo })
        .from(attendanceRecords)
        .innerJoin(users, eq(attendanceRecords.studentId, users.id))
        .leftJoin(studentProfiles, eq(studentProfiles.userId, users.id))
        .where(eq(attendanceRecords.sessionId, s.id));
      return { ...s, records };
    })
  );

  const learners = members.filter((m) => m.type === "LEARNER" && m.status === "ACTIVE");
  const gradebook = await Promise.all(
    learners.map(async (l) => {
      const [subs, attempts, att] = await Promise.all([
        db
          .select({ points: submissions.pointsEarned, max: assignments.maxPoints, status: submissions.status, title: assignments.title, id: submissions.id, feedback: submissions.feedback })
          .from(submissions)
          .innerJoin(assignments, eq(submissions.assignmentId, assignments.id))
          .where(and(eq(assignments.offeringId, offeringId), eq(submissions.studentId, l.userId))),
        db
          .select({ score: quizAttempts.score, max: quizAttempts.maxScore, title: quizzes.title, id: quizAttempts.id })
          .from(quizAttempts)
          .innerJoin(quizzes, eq(quizAttempts.quizId, quizzes.id))
          .where(and(eq(quizzes.offeringId, offeringId), eq(quizAttempts.studentId, l.userId))),
        db
          .select({ status: attendanceRecords.status })
          .from(attendanceRecords)
          .innerJoin(attendanceSessions, eq(attendanceRecords.sessionId, attendanceSessions.id))
          .where(and(eq(attendanceSessions.offeringId, offeringId), eq(attendanceRecords.studentId, l.userId))),
      ]);
      const attPct = att.length ? Math.round((att.filter((r) => r.status === "PRESENT" || r.status === "LATE").length / att.length) * 100) : null;
      const gradedSubs = subs.filter((s) => s.points != null);
      const earned = [...gradedSubs.map((s) => Number(s.points)), ...attempts.map((a) => a.score)];
      const possible = [...gradedSubs.map((s) => s.max), ...attempts.map((a) => a.max)];
      const averagePct = possible.length
        ? Math.round((earned.reduce((a, b) => a + b, 0) / possible.reduce((a, b) => a + b, 0)) * 100)
        : null;
      return { learner: l, submissions: subs, attempts, attendancePct: attPct, averagePct };
    })
  );

  return {
    offering,
    myRole: effectiveRole,
    canTeach,
    isInstructor,
    members,
    learners,
    materials: materialsRows,
    assignments: assignmentData,
    quizzes: quizData,
    attendance: attendanceData,
    grades: gradeRows,
    announcements: noticeRows,
    schedule: scheduleRows,
    gradebook,
  };
}

export type WorkspaceData = NonNullable<Awaited<ReturnType<typeof getCourseWorkspace>>>;

/* ------------------------------------------------------------------ */
/* Global list pages                                                   */
/* ------------------------------------------------------------------ */
export async function getMyAssignmentsPage(user: SafeUser) {
  const offerings = await getAccessibleOfferings(user);
  const ids = offerings.map((o) => o.id);
  if (!ids.length) return { offerings, items: [], canTeachAny: false };
  const rows = await db
    .select({
      id: assignments.id, title: assignments.title, description: assignments.description,
      dueDate: assignments.dueDate, maxPoints: assignments.maxPoints, offeringId: assignments.offeringId,
      courseTitle: courses.title, courseCode: courses.code, courseColor: courses.color,
      section: courseOfferings.section,
      mySubmissionId: submissions.id, myStatus: submissions.status, myPoints: submissions.pointsEarned,
      submissionCount: sql<number>`(select count(*) from "submissions" "s" where "s"."assignment_id" = "assignments"."id")`,
    })
    .from(assignments)
    .innerJoin(courseOfferings, eq(assignments.offeringId, courseOfferings.id))
    .innerJoin(courses, eq(courseOfferings.courseId, courses.id))
    .leftJoin(submissions, and(eq(submissions.assignmentId, assignments.id), eq(submissions.studentId, user.id)))
    .where(inArray(assignments.offeringId, ids))
    .orderBy(asc(assignments.dueDate));
  return {
    offerings,
    items: rows,
    canTeachAny: offerings.some((o) => o.myRole === "INSTRUCTOR" || o.myRole === "TA"),
  };
}

export async function getMyQuizzesPage(user: SafeUser) {
  const offerings = await getAccessibleOfferings(user);
  const ids = offerings.map((o) => o.id);
  if (!ids.length) return { offerings, items: [] };
  const rows = await db
    .select({
      id: quizzes.id, title: quizzes.title, description: quizzes.description, closeAt: quizzes.closeAt,
      openAt: quizzes.openAt, durationMinutes: quizzes.durationMinutes, maxPoints: quizzes.maxPoints,
      offeringId: quizzes.offeringId, courseTitle: courses.title, courseCode: courses.code, courseColor: courses.color,
      myAttemptId: quizAttempts.id, myScore: quizAttempts.score, myMax: quizAttempts.maxScore, myStatus: quizAttempts.status,
      attemptCount: sql<number>`(select count(*) from "quiz_attempts" "a" where "a"."quiz_id" = "quizzes"."id")`,
      questionCount: sql<number>`(select count(*) from "quiz_questions" "q" where "q"."quiz_id" = "quizzes"."id")`,
    })
    .from(quizzes)
    .innerJoin(courseOfferings, eq(quizzes.offeringId, courseOfferings.id))
    .innerJoin(courses, eq(courseOfferings.courseId, courses.id))
    .leftJoin(quizAttempts, and(eq(quizAttempts.quizId, quizzes.id), eq(quizAttempts.studentId, user.id)))
    .where(inArray(quizzes.offeringId, ids))
    .orderBy(desc(quizzes.createdAt));
  return { offerings, items: rows };
}

export async function getMyResources(user: SafeUser) {
  const offerings = await getAccessibleOfferings(user);
  const ids = offerings.map((o) => o.id);
  if (!ids.length) return { offerings, items: [] };
  const rows = await db
    .select({
      id: materials.id, title: materials.title, description: materials.description, type: materials.type,
      fileUrl: materials.fileUrl, fileName: materials.fileName, createdAt: materials.createdAt,
      offeringId: materials.offeringId, courseTitle: courses.title, courseCode: courses.code, courseColor: courses.color,
      uploader: users.name,
    })
    .from(materials)
    .innerJoin(courseOfferings, eq(materials.offeringId, courseOfferings.id))
    .innerJoin(courses, eq(courseOfferings.courseId, courses.id))
    .leftJoin(users, eq(materials.uploadedById, users.id))
    .where(inArray(materials.offeringId, ids))
    .orderBy(desc(materials.createdAt));
  return { offerings, items: rows };
}

export async function getMyAnnouncements(user: SafeUser) {
  const offerings = await getAccessibleOfferings(user);
  const ids = offerings.map((o) => o.id);
  const rows = await db
    .select({
      id: announcements.id, title: announcements.title, body: announcements.body, createdAt: announcements.createdAt,
      scope: announcements.scope, offeringId: announcements.offeringId, author: users.name,
      courseTitle: courses.title, courseColor: courses.color,
    })
    .from(announcements)
    .leftJoin(users, eq(announcements.authorId, users.id))
    .leftJoin(courseOfferings, eq(announcements.offeringId, courseOfferings.id))
    .leftJoin(courses, eq(courseOfferings.courseId, courses.id))
    .where(announcementScope(ids))
    .orderBy(desc(announcements.createdAt))
    .limit(50);
  return { offerings, items: rows };
}

export async function getMyAttendance(user: SafeUser) {
  const offerings = await getAccessibleOfferings(user);
  const learning = offerings.filter((o) => o.myRole === "LEARNER" || user.role === "ADMIN");
  const teaching = offerings.filter((o) => o.myRole === "INSTRUCTOR" || o.myRole === "TA");

  const studentRows = await Promise.all(
    learning.map(async (o) => {
      const records = await db
        .select({ status: attendanceRecords.status, date: attendanceSessions.date, topic: attendanceSessions.topic, id: attendanceSessions.id })
        .from(attendanceRecords)
        .innerJoin(attendanceSessions, eq(attendanceRecords.sessionId, attendanceSessions.id))
        .where(and(eq(attendanceRecords.studentId, user.id), eq(attendanceSessions.offeringId, o.id)))
        .orderBy(desc(attendanceSessions.date));
      const pct = records.length
        ? Math.round((records.filter((r) => r.status === "PRESENT" || r.status === "LATE").length / records.length) * 100)
        : null;
      return { offering: o, records, pct };
    })
  );

  const sessions = teaching.length
    ? await db
        .select({
          id: attendanceSessions.id, date: attendanceSessions.date, topic: attendanceSessions.topic,
          offeringId: attendanceSessions.offeringId, courseTitle: courses.title, courseColor: courses.color,
          section: courseOfferings.section,
          marked: sql<number>`(select count(*) from "attendance_records" "r" where "r"."session_id" = "attendance_sessions"."id")`,
          learners: sql<number>`(select count(*) from "course_assignments" "ca" where "ca"."offering_id" = "attendance_sessions"."id" and "ca"."type" = 'LEARNER' and "ca"."status" = 'ACTIVE')`,
        })
        .from(attendanceSessions)
        .innerJoin(courseOfferings, eq(attendanceSessions.offeringId, courseOfferings.id))
        .innerJoin(courses, eq(courseOfferings.courseId, courses.id))
        .where(inArray(attendanceSessions.offeringId, teaching.map((t) => t.id)))
        .orderBy(desc(attendanceSessions.date))
        .limit(30)
    : [];

  return { studentRows, teaching, sessions };
}

export async function getMyResults(user: SafeUser) {
  const offerings = await getLearningOfferings(user);
  const results = await Promise.all(
    offerings.map(async (o) => {
      const [subs, attempts, manual] = await Promise.all([
        db
          .select({ title: assignments.title, score: submissions.pointsEarned, max: assignments.maxPoints, status: submissions.status, feedback: submissions.feedback })
          .from(submissions)
          .innerJoin(assignments, eq(submissions.assignmentId, assignments.id))
          .where(and(eq(assignments.offeringId, o.id), eq(submissions.studentId, user.id))),
        db
          .select({ title: quizzes.title, score: quizAttempts.score, max: quizAttempts.maxScore })
          .from(quizAttempts)
          .innerJoin(quizzes, eq(quizAttempts.quizId, quizzes.id))
          .where(and(eq(quizzes.offeringId, o.id), eq(quizAttempts.studentId, user.id))),
        db.select().from(grades).where(and(eq(grades.offeringId, o.id), eq(grades.studentId, user.id))),
      ]);
      const items = [
        ...subs.filter((s) => s.score != null).map((s) => ({ title: s.title, score: Number(s.score), max: s.max, kind: "Assignment" })),
        ...attempts.map((a) => ({ title: a.title, score: a.score, max: a.max, kind: "Quiz" })),
        ...manual.map((g) => ({ title: g.title, score: Number(g.score), max: Number(g.maxScore), kind: g.itemType })),
      ];
      const average = items.length
        ? Math.round((items.reduce((a, b) => a + (b.score / b.max) * 100, 0) / items.length) * 10) / 10
        : null;
      return { offering: o, items, average };
    })
  );
  const profile = await db.select().from(studentProfiles).where(eq(studentProfiles.userId, user.id)).limit(1);
  return { results, gpa: profile[0]?.gpa ? Number(profile[0].gpa).toFixed(2) : null, rollNo: profile[0]?.rollNo ?? null };
}

export async function getSchedule(user: SafeUser) {
  const offerings = await getAccessibleOfferings(user);
  const ids = offerings.map((o) => o.id);
  if (!ids.length) return [];
  return db
    .select({
      id: classSessions.id, title: classSessions.title, startsAt: classSessions.startsAt,
      endsAt: classSessions.endsAt, room: classSessions.room, classType: classSessions.classType,
      offeringId: classSessions.offeringId, courseTitle: courses.title, courseColor: courses.color,
    })
    .from(classSessions)
    .innerJoin(courseOfferings, eq(classSessions.offeringId, courseOfferings.id))
    .innerJoin(courses, eq(courseOfferings.courseId, courses.id))
    .where(inArray(classSessions.offeringId, ids))
    .orderBy(asc(classSessions.startsAt));
}

/* ------------------------------------------------------------------ */
/* Assignment / Quiz detail (with authorization)                       */
/* ------------------------------------------------------------------ */
export async function getAssignmentDetail(id: number, user: SafeUser) {
  const [row] = await db
    .select({
      assignment: assignments,
      offeringId: assignments.offeringId,
      courseTitle: courses.title, courseCode: courses.code, courseColor: courses.color,
    })
    .from(assignments)
    .innerJoin(courseOfferings, eq(assignments.offeringId, courseOfferings.id))
    .innerJoin(courses, eq(courseOfferings.courseId, courses.id))
    .where(eq(assignments.id, id))
    .limit(1);
  if (!row) return null;
  const role = await getCourseRole(user.id, row.offeringId);
  if (user.role !== "ADMIN" && !role) return null;
  const subs = await db
    .select({ submission: submissions, studentName: users.name, avatarColor: users.avatarColor, rollNo: studentProfiles.rollNo })
    .from(submissions)
    .innerJoin(users, eq(submissions.studentId, users.id))
    .leftJoin(studentProfiles, eq(studentProfiles.userId, users.id))
    .where(eq(submissions.assignmentId, id))
    .orderBy(desc(submissions.submittedAt));
  const mySubmission = subs.find((s) => s.submission.studentId === user.id)?.submission ?? null;
  return { ...row, role, canTeach: role === "INSTRUCTOR" || role === "TA" || user.role === "ADMIN", submissions: subs, mySubmission };
}

export async function getQuizDetail(id: number, user: SafeUser) {
  const [row] = await db
    .select({ quiz: quizzes, offeringId: quizzes.offeringId, courseTitle: courses.title, courseCode: courses.code, courseColor: courses.color })
    .from(quizzes)
    .innerJoin(courseOfferings, eq(quizzes.offeringId, courseOfferings.id))
    .innerJoin(courses, eq(courseOfferings.courseId, courses.id))
    .where(eq(quizzes.id, id))
    .limit(1);
  if (!row) return null;
  const role = await getCourseRole(user.id, row.offeringId);
  if (user.role !== "ADMIN" && !role) return null;
  const questions = await db.select().from(quizQuestions).where(eq(quizQuestions.quizId, id)).orderBy(asc(quizQuestions.orderIndex));
  const attempts = await db
    .select({ attempt: quizAttempts, studentName: users.name, avatarColor: users.avatarColor, rollNo: studentProfiles.rollNo })
    .from(quizAttempts)
    .innerJoin(users, eq(quizAttempts.studentId, users.id))
    .leftJoin(studentProfiles, eq(studentProfiles.userId, users.id))
    .where(eq(quizAttempts.quizId, id))
    .orderBy(desc(quizAttempts.submittedAt));
  const myAttempt = attempts.find((a) => a.attempt.studentId === user.id)?.attempt ?? null;
  return { ...row, questions, attempts, myAttempt, canTeach: role === "INSTRUCTOR" || role === "TA" || user.role === "ADMIN" };
}
