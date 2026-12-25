/* UniSphere development seed — idempotent: truncates and repopulates. */
import { db, pool } from "../src/db";
import { sql } from "drizzle-orm";
import bcrypt from "bcryptjs";
import {
  university, departments, programs, studentBatches, academicYears, courses,
  programCourses, courseOfferings, users, studentProfiles, teacherProfiles,
  courseAssignments, materials, assignments, submissions, quizzes, quizQuestions,
  quizAttempts, attendanceSessions, attendanceRecords, grades, announcements,
  classSessions, notifications, auditLogs,
} from "../src/db/schema";

const now = new Date();
const day = (offset: number, h = 10, m = 0) => {
  const d = new Date(now);
  d.setDate(d.getDate() + offset);
  d.setHours(h, m, 0, 0);
  return d;
};
const ago = (hours: number) => new Date(now.getTime() - hours * 3600_000);

async function main() {
  console.log("→ Resetting database…");
  await db.execute(sql`TRUNCATE TABLE
    audit_logs, notifications, class_sessions, announcements, grades,
    attendance_records, attendance_sessions, quiz_attempts, quiz_questions, quizzes,
    submissions, assignments, materials, course_assignments, course_offerings,
    program_courses, courses, academic_years, student_batches, student_profiles,
    teacher_profiles, users, programs, departments, university
    RESTART IDENTITY CASCADE`);

  const pwAdmin = await bcrypt.hash("Admin@12345", 10);
  const pwInst = await bcrypt.hash("Instructor@123", 10);
  const pwStu = await bcrypt.hash("Student@123", 10);

  /* University ------------------------------------------------------- */
  const [uni] = await db.insert(university).values({
    name: "UniSphere University", shortName: "UniSphere", code: "USPH",
    tagline: "One centralized platform for the entire university.",
    address: "University Avenue, Knowledge City", contactEmail: "admin@unisphere.edu",
  }).returning();

  /* Departments ------------------------------------------------------ */
  const deptRows = await db.insert(departments).values([
    { name: "Department of Computing", code: "CMP", description: "Computer Science, Software Engineering, AI and Data Science.", icon: "code-2" },
    { name: "Department of Electrical Engineering", code: "EEE", description: "Electrical, electronics, power and computer engineering.", icon: "zap" },
    { name: "Department of Business", code: "BUS", description: "Management, finance, marketing and commerce.", icon: "briefcase" },
    { name: "Department of Social Sciences", code: "SSC", description: "Social sciences, humanities and liberal arts.", icon: "users" },
  ]).returning();
  const [cmp, eee, bus, ssc] = deptRows;

  /* Programs --------------------------------------------------------- */
  const progRows = await db.insert(programs).values([
    { name: "BS Computer Science", code: "BSCS", departmentId: cmp.id, degreeLevel: "BACHELOR", durationYears: 4 },
    { name: "BS Software Engineering", code: "BSSE", departmentId: cmp.id, degreeLevel: "BACHELOR", durationYears: 4 },
    { name: "BS Artificial Intelligence", code: "BSAI", departmentId: cmp.id, degreeLevel: "BACHELOR", durationYears: 4 },
    { name: "BS Data Science", code: "BSDS", departmentId: cmp.id, degreeLevel: "BACHELOR", durationYears: 4 },
    { name: "BS Electrical Engineering", code: "BSEE", departmentId: eee.id, degreeLevel: "BACHELOR", durationYears: 4 },
    { name: "Bachelor of Business Administration", code: "BBA", departmentId: bus.id, degreeLevel: "BACHELOR", durationYears: 4 },
    { name: "BS International Relations", code: "BSIR", departmentId: ssc.id, degreeLevel: "BACHELOR", durationYears: 4 },
  ]).returning();
  const [bscs, bsse, bsai, bsds, bsee, bba, bsir] = progRows;

  /* Batches — admission batch is distinct from study year & AY ------ */
  const batchDefs: Array<[typeof bscs, number]> = [];
  for (const p of progRows) for (const y of [2024, 2025, 2026]) batchDefs.push([p, y]);
  const batchRows = await db.insert(studentBatches).values(
    batchDefs.map(([p, y]) => ({
      name: `${y} Batch`,
      code: `${p.code}-${y}`,
      programId: p.id,
      admissionYear: y,
      currentStudyYear: y === 2026 ? 1 : y === 2025 ? 2 : 3,
      status: "ACTIVE" as const,
    }))
  ).returning();
  const batch = (code: string) => batchRows.find((b) => b.code === code)!;

  /* Academic years --------------------------------------------------- */
  const [ayPrev, ayCurr] = await db.insert(academicYears).values([
    { name: "2025–2026", code: "AY-2025-26", startDate: "2025-09-01", endDate: "2026-06-30", isCurrent: false },
    { name: "2026–2027", code: "AY-2026-27", startDate: "2026-09-01", endDate: "2027-06-30", isCurrent: true },
  ]).returning();

  /* Course catalogue (permanent definitions) ------------------------ */
  const courseRows = await db.insert(courses).values([
    { code: "CS-101", title: "Programming Fundamentals", description: "Variables, control flow, functions, arrays and problem solving with C.", credits: "3.0", departmentId: cmp.id, icon: "code-2", color: "#6D3BEE" },
    { code: "CS-102", title: "Object Oriented Programming", description: "Classes, objects, inheritance, polymorphism and design basics.", credits: "3.0", departmentId: cmp.id, icon: "boxes", color: "#7C4DFF" },
    { code: "CS-201", title: "Data Structures", description: "Lists, stacks, queues, trees, graphs and algorithmic complexity.", credits: "3.0", departmentId: cmp.id, icon: "list-tree", color: "#F59E0B" },
    { code: "CS-202", title: "Computer Organization", description: "Digital logic, CPU organization, memory hierarchy and assembly.", credits: "3.0", departmentId: cmp.id, icon: "cpu", color: "#8B5CF6" },
    { code: "CS-301", title: "Database Systems", description: "Relational model, SQL, normalization, transactions and NoSQL.", credits: "3.0", departmentId: cmp.id, icon: "database", color: "#0EA5E9" },
    { code: "CS-310", title: "Software Engineering", description: "SDLC, requirements, design, testing and team projects.", credits: "3.0", departmentId: cmp.id, icon: "layers", color: "#10B981" },
    { code: "CS-401", title: "Artificial Intelligence", description: "Search, knowledge representation, machine learning fundamentals.", credits: "3.0", departmentId: cmp.id, icon: "brain", color: "#EC4899" },
    { code: "MTH-101", title: "Calculus", description: "Limits, derivatives, integrals and applications.", credits: "3.0", departmentId: cmp.id, icon: "calculator", color: "#3B82F6" },
    { code: "EE-101", title: "Digital Logic Design", description: "Boolean algebra, combinational and sequential circuits.", credits: "3.0", departmentId: eee.id, icon: "zap", color: "#F59E0B" },
    { code: "EE-201", title: "Circuit Analysis", description: "DC/AC circuit laws, network theorems and transient analysis.", credits: "4.0", departmentId: eee.id, icon: "gauge", color: "#EF4444" },
    { code: "BUS-101", title: "Principles of Management", description: "Planning, organizing, leading and controlling organizations.", credits: "3.0", departmentId: bus.id, icon: "briefcase", color: "#6D3BEE" },
    { code: "BUS-201", title: "Business Communication", description: "Professional writing, presentations and workplace communication.", credits: "2.0", departmentId: bus.id, icon: "message-square", color: "#0EA5E9" },
    { code: "SS-101", title: "Introduction to Sociology", description: "Society, culture, institutions and social interaction.", credits: "3.0", departmentId: ssc.id, icon: "users", color: "#10B981" },
  ]).returning();
  const C = (code: string) => courseRows.find((c) => c.code === code)!;

  /* Curriculum: program → course → study year (distinct from offering) */
  const cur: Array<[typeof bscs, string, number, string?]> = [
    [bscs, "CS-101", 1], [bscs, "MTH-101", 1], [bscs, "SS-101", 1],
    [bscs, "CS-102", 2], [bscs, "CS-201", 2], [bscs, "CS-202", 2],
    [bscs, "CS-301", 3], [bscs, "CS-310", 3], [bscs, "CS-401", 4],
    [bsse, "CS-101", 1], [bsse, "MTH-101", 1], [bsse, "BUS-201", 1],
    [bsse, "CS-202", 2], [bsse, "CS-102", 2], [bsse, "CS-310", 3], [bsse, "CS-301", 3],
    [bsai, "CS-101", 1], [bsai, "MTH-101", 1], [bsai, "CS-201", 2], [bsai, "CS-401", 3],
    [bsds, "CS-101", 1], [bsds, "MTH-101", 1], [bsds, "CS-201", 2], [bsds, "CS-301", 2],
    [bsee, "EE-101", 1], [bsee, "EE-201", 1], [bsee, "MTH-101", 1],
    [bba, "BUS-101", 1], [bba, "BUS-201", 1],
    [bsir, "SS-101", 1],
  ];
  await db.insert(programCourses).values(
    cur.map(([p, code, y]) => ({ programId: p.id, courseId: C(code).id, studyYear: y, semester: "ANNUAL" }))
  );

  /* Users ------------------------------------------------------------ */
  const userDefs = [
    { name: "System Administrator", email: "admin@unisphere.edu", role: "ADMIN" as const, pw: pwAdmin, title: null as string | null, color: "#111827" },
    { name: "Ahmed Khan", email: "ahmed.khan@unisphere.edu", role: "INSTRUCTOR" as const, pw: pwInst, title: "Dr.", color: "#6D3BEE" },
    { name: "Sara Malik", email: "sara.malik@unisphere.edu", role: "INSTRUCTOR" as const, pw: pwInst, title: "Dr.", color: "#0EA5E9" },
    { name: "Nadia Rehman", email: "nadia.rehman@unisphere.edu", role: "INSTRUCTOR" as const, pw: pwInst, title: "Dr.", color: "#F59E0B" },
    { name: "Imran Qureshi", email: "imran.qureshi@unisphere.edu", role: "INSTRUCTOR" as const, pw: pwInst, title: "Prof.", color: "#10B981" },
    { name: "Ayesha Siddiqui", email: "ayesha.siddiqui@unisphere.edu", role: "INSTRUCTOR" as const, pw: pwInst, title: "Dr.", color: "#EC4899" },
    { name: "Ali Khan", email: "ali.khan@student.unisphere.edu", role: "STUDENT" as const, pw: pwStu, title: null, color: "#6D3BEE" },
    { name: "Sarah Ahmed", email: "sarah.ahmed@student.unisphere.edu", role: "STUDENT" as const, pw: pwStu, title: null, color: "#EC4899" },
    { name: "Usman Tariq", email: "usman.tariq@student.unisphere.edu", role: "STUDENT" as const, pw: pwStu, title: null, color: "#0EA5E9" },
    { name: "Ayesha Noor", email: "ayesha.noor@student.unisphere.edu", role: "STUDENT" as const, pw: pwStu, title: null, color: "#F59E0B" },
    { name: "Bilal Hassan", email: "bilal.hassan@student.unisphere.edu", role: "STUDENT" as const, pw: pwStu, title: null, color: "#EF4444" },
    { name: "Fatima Sheikh", email: "fatima.sheikh@student.unisphere.edu", role: "STUDENT" as const, pw: pwStu, title: null, color: "#10B981" },
    { name: "Hamza Ali", email: "hamza.ali@student.unisphere.edu", role: "STUDENT" as const, pw: pwStu, title: null, color: "#8B5CF6" },
    { name: "Zainab Raza", email: "zainab.raza@student.unisphere.edu", role: "STUDENT" as const, pw: pwStu, title: null, color: "#06B6D4" },
    { name: "Omar Farooq", email: "omar.farooq@student.unisphere.edu", role: "STUDENT" as const, pw: pwStu, title: null, color: "#F97316" },
    { name: "Hira Kanwal", email: "hira.kanwal@student.unisphere.edu", role: "STUDENT" as const, pw: pwStu, title: null, color: "#A855F7" },
  ];
  const userRows = await db.insert(users).values(
    userDefs.map((u) => ({
      name: u.name, email: u.email, role: u.role, passwordHash: u.pw, title: u.title,
      avatarColor: u.color, status: "ACTIVE" as const, mustChangePassword: false,
      lastLoginAt: ago(3),
    }))
  ).returning();
  const U = (email: string) => userRows.find((u) => u.email === email)!;
  const admin = U("admin@unisphere.edu");
  const ahmed = U("ahmed.khan@unisphere.edu");
  const sara = U("sara.malik@unisphere.edu");
  const nadia = U("nadia.rehman@unisphere.edu");
  const imran = U("imran.qureshi@unisphere.edu");
  const ayeshaT = U("ayesha.siddiqui@unisphere.edu");
  const ali = U("ali.khan@student.unisphere.edu");
  const sarah = U("sarah.ahmed@student.unisphere.edu");
  const usman = U("usman.tariq@student.unisphere.edu");
  const ayeshaS = U("ayesha.noor@student.unisphere.edu");
  const bilal = U("bilal.hassan@student.unisphere.edu");
  const fatima = U("fatima.sheikh@student.unisphere.edu");
  const hamza = U("hamza.ali@student.unisphere.edu");
  const zainab = U("zainab.raza@student.unisphere.edu");
  const omar = U("omar.farooq@student.unisphere.edu");
  const hira = U("hira.kanwal@student.unisphere.edu");

  /* Profiles --------------------------------------------------------- */
  await db.insert(teacherProfiles).values([
    { userId: ahmed.id, employeeNo: "FAC-CMP-014", departmentId: cmp.id, designation: "Associate Professor", specialization: "Programming Languages & Systems" },
    { userId: sara.id, employeeNo: "FAC-CMP-021", departmentId: cmp.id, designation: "Assistant Professor", specialization: "Mathematics & Algorithms" },
    { userId: nadia.id, employeeNo: "FAC-EEE-008", departmentId: eee.id, designation: "Assistant Professor", specialization: "Digital Systems & VLSI" },
    { userId: imran.id, employeeNo: "FAC-BUS-003", departmentId: bus.id, designation: "Professor", specialization: "Strategic Management" },
    { userId: ayeshaT.id, employeeNo: "FAC-SSC-011", departmentId: ssc.id, designation: "Lecturer", specialization: "Sociology & Anthropology" },
  ]);
  await db.insert(studentProfiles).values([
    { userId: ali.id, rollNo: "CS-2025-014", programId: bscs.id, batchId: batch("BSCS-2025").id, currentStudyYear: 2, gpa: "3.80", admissionDate: "2025-09-01" },
    { userId: sarah.id, rollNo: "CS-2026-002", programId: bscs.id, batchId: batch("BSCS-2026").id, currentStudyYear: 1, gpa: "3.92", admissionDate: "2026-09-01" },
    { userId: usman.id, rollNo: "CS-2026-003", programId: bscs.id, batchId: batch("BSCS-2026").id, currentStudyYear: 1, gpa: "3.45", admissionDate: "2026-09-01" },
    { userId: ayeshaS.id, rollNo: "SE-2026-004", programId: bsse.id, batchId: batch("BSSE-2026").id, currentStudyYear: 1, gpa: "3.60", admissionDate: "2026-09-01" },
    { userId: bilal.id, rollNo: "EE-2026-005", programId: bsee.id, batchId: batch("BSEE-2026").id, currentStudyYear: 1, gpa: "3.20", admissionDate: "2026-09-01" },
    { userId: fatima.id, rollNo: "BB-2026-006", programId: bba.id, batchId: batch("BBA-2026").id, currentStudyYear: 1, gpa: "3.70", admissionDate: "2026-09-01" },
    { userId: hamza.id, rollNo: "CS-2025-007", programId: bscs.id, batchId: batch("BSCS-2025").id, currentStudyYear: 2, gpa: "3.10", admissionDate: "2025-09-01" },
    { userId: zainab.id, rollNo: "CS-2025-008", programId: bscs.id, batchId: batch("BSCS-2025").id, currentStudyYear: 2, gpa: "3.55", admissionDate: "2025-09-01" },
    { userId: omar.id, rollNo: "AI-2026-009", programId: bsai.id, batchId: batch("BSAI-2026").id, currentStudyYear: 1, gpa: "3.30", admissionDate: "2026-09-01" },
    { userId: hira.id, rollNo: "DS-2026-010", programId: bsds.id, batchId: batch("BSDS-2026").id, currentStudyYear: 1, gpa: "3.65", admissionDate: "2026-09-01" },
  ]);

  /* Course offerings ------------------------------------------------- */
  const offRows = await db.insert(courseOfferings).values([
    { courseId: C("CS-101").id, academicYearId: ayCurr.id, batchId: batch("BSCS-2026").id, programId: bscs.id, section: "A", room: "Lecture Hall 1", scheduleLabel: "Mon 10:00–11:00 · Wed 10:00–11:00", status: "ACTIVE", startDate: "2026-09-07", endDate: "2027-05-28" },
    { courseId: C("CS-101").id, academicYearId: ayCurr.id, batchId: batch("BSSE-2026").id, programId: bsse.id, section: "B", room: "Lecture Hall 2", scheduleLabel: "Tue 11:00–12:00 · Thu 11:00–12:00", status: "ACTIVE", startDate: "2026-09-08", endDate: "2027-05-28" },
    { courseId: C("MTH-101").id, academicYearId: ayCurr.id, batchId: batch("BSCS-2026").id, programId: bscs.id, section: "A", room: "Room B-201", scheduleLabel: "Mon 09:00–10:00 · Wed 09:00–10:00", status: "ACTIVE", startDate: "2026-09-07", endDate: "2027-05-28" },
    { courseId: C("CS-202").id, academicYearId: ayCurr.id, batchId: batch("BSSE-2025").id, programId: bsse.id, section: "A", room: "Lab 2", scheduleLabel: "Tue 11:00–12:30 · Fri 11:00–12:30", status: "ACTIVE", startDate: "2026-09-08", endDate: "2027-05-28" },
    { courseId: C("CS-201").id, academicYearId: ayCurr.id, batchId: batch("BSCS-2025").id, programId: bscs.id, section: "A", room: "Lab 2", scheduleLabel: "Mon 11:00–12:00 · Thu 12:00–13:00", status: "ACTIVE", startDate: "2026-09-07", endDate: "2027-05-28" },
    { courseId: C("CS-102").id, academicYearId: ayCurr.id, batchId: batch("BSCS-2025").id, programId: bscs.id, section: "B", room: "Room C-110", scheduleLabel: "Wed 13:00–14:30", status: "ACTIVE", startDate: "2026-09-09", endDate: "2027-05-28" },
    { courseId: C("EE-101").id, academicYearId: ayCurr.id, batchId: batch("BSEE-2026").id, programId: bsee.id, section: "A", room: "Engg Hall 3", scheduleLabel: "Tue 09:00–10:30", status: "ACTIVE", startDate: "2026-09-08", endDate: "2027-05-28" },
    { courseId: C("BUS-101").id, academicYearId: ayCurr.id, batchId: batch("BBA-2026").id, programId: bba.id, section: "A", room: "Biz Block 101", scheduleLabel: "Thu 09:00–10:30", status: "ACTIVE", startDate: "2026-09-10", endDate: "2027-05-28" },
    { courseId: C("SS-101").id, academicYearId: ayCurr.id, batchId: batch("BSIR-2026").id, programId: bsir.id, section: "A", room: "SS Block 204", scheduleLabel: "Fri 10:00–11:30", status: "ACTIVE", startDate: "2026-09-11", endDate: "2027-05-28" },
  ]).returning();
  const O = (i: number) => offRows[i];
  const [pfA, pfB, calc, co, ds, oop, dld, pom, soc] = offRows;

  /* Course assignments — centralized, typed, unique per (offering,user,type) */
  type Assign = [number, number, "LEARNER" | "INSTRUCTOR" | "TEACHING_ASSISTANT"];
  const assigns: Assign[] = [
    [pfA.id, ahmed.id, "INSTRUCTOR"],
    [pfA.id, ali.id, "LEARNER"], [pfA.id, sarah.id, "LEARNER"], [pfA.id, usman.id, "LEARNER"],
    [pfA.id, hamza.id, "LEARNER"], [pfA.id, zainab.id, "LEARNER"],
    [pfB.id, ahmed.id, "INSTRUCTOR"],
    [pfB.id, ali.id, "TEACHING_ASSISTANT"], // Ali remains a student elsewhere
    [pfB.id, ayeshaS.id, "LEARNER"], [pfB.id, hira.id, "LEARNER"],
    [calc.id, sara.id, "INSTRUCTOR"],
    [calc.id, ali.id, "LEARNER"], [calc.id, sarah.id, "LEARNER"], [calc.id, usman.id, "LEARNER"], [calc.id, fatima.id, "LEARNER"],
    [co.id, ahmed.id, "INSTRUCTOR"],
    [co.id, ali.id, "LEARNER"], [co.id, hamza.id, "LEARNER"], [co.id, zainab.id, "LEARNER"],
    [ds.id, ahmed.id, "INSTRUCTOR"],
    [ds.id, ali.id, "LEARNER"], [ds.id, hamza.id, "LEARNER"], [ds.id, zainab.id, "LEARNER"], [ds.id, omar.id, "LEARNER"],
    [oop.id, sara.id, "INSTRUCTOR"],
    [oop.id, ali.id, "LEARNER"], [oop.id, hamza.id, "LEARNER"],
    [dld.id, nadia.id, "INSTRUCTOR"], [dld.id, bilal.id, "LEARNER"],
    [pom.id, imran.id, "INSTRUCTOR"], [pom.id, fatima.id, "LEARNER"],
    [soc.id, ayeshaT.id, "INSTRUCTOR"],
  ];
  await db.insert(courseAssignments).values(
    assigns.map(([offeringId, userId, type]) => ({
      offeringId, userId, type, status: "ACTIVE" as const, assignedById: admin.id,
    }))
  );

  /* Class schedule --------------------------------------------------- */
  await db.insert(classSessions).values([
    { offeringId: pfA.id, title: "Programming Fundamentals", classType: "LECTURE", startsAt: day(2, 10), endsAt: day(2, 11), room: "Lecture Hall 1" },
    { offeringId: calc.id, title: "Calculus", classType: "LECTURE", startsAt: day(4, 9), endsAt: day(4, 10), room: "Room B-201" },
    { offeringId: ds.id, title: "Data Structures", classType: "LAB", startsAt: day(3, 11), endsAt: day(3, 12), room: "Lab 2" },
    { offeringId: co.id, title: "Computer Organization", classType: "LECTURE", startsAt: day(6, 11), endsAt: day(6, 12), room: "Lab 2" },
    { offeringId: pfA.id, title: "Programming Fundamentals", classType: "LECTURE", startsAt: day(9, 10), endsAt: day(9, 11), room: "Lecture Hall 1" },
    { offeringId: pfB.id, title: "PF Lab — Section B", classType: "LAB", startsAt: day(5, 11), endsAt: day(5, 12), room: "Lab 1" },
  ]);

  /* Materials -------------------------------------------------------- */
  await db.insert(materials).values([
    { offeringId: pfA.id, title: "Course Outline & Grading Policy", description: "Topics, assessment weights, lab policy and code of conduct.", type: "DOCUMENT", fileUrl: "/docs/pf-outline.md", fileName: "pf-outline.md", fileSize: 2400, uploadedById: ahmed.id, createdAt: ago(24 * 20) },
    { offeringId: pfA.id, title: "Lecture 01 — Introduction to Programming", description: "What is a program, compilers, and your first C program.", type: "DOCUMENT", fileUrl: "/docs/lecture-01-intro.md", fileName: "lecture-01-intro.md", fileSize: 3100, uploadedById: ahmed.id, createdAt: ago(24 * 12) },
    { offeringId: pfA.id, title: "Problem Set 01 — Variables & I/O", description: "Ten graded practice problems with sample tests.", type: "DOCUMENT", fileUrl: "/docs/problem-set-01.md", fileName: "problem-set-01.md", fileSize: 1800, uploadedById: ahmed.id, createdAt: ago(24 * 6) },
    { offeringId: pfA.id, title: "C Reference — cppreference", description: "Standard C library and language reference.", type: "LINK", fileUrl: "https://en.cppreference.com/w/c", uploadedById: ahmed.id, createdAt: ago(24 * 9) },
    { offeringId: pfB.id, title: "PF Lab Manual — Setup Guide", description: "Installing GCC and VS Code; first compile.", type: "DOCUMENT", fileUrl: "/docs/lecture-01-intro.md", fileName: "setup-guide.md", fileSize: 3100, uploadedById: ali.id, createdAt: ago(24 * 4) },
    { offeringId: ds.id, title: "Lecture 04 — Linked Lists", description: "Singly and doubly linked list operations and complexity.", type: "DOCUMENT", fileUrl: "/docs/ds-linked-lists.md", fileName: "ds-linked-lists.md", fileSize: 2800, uploadedById: ahmed.id, createdAt: ago(24 * 3) },
    { offeringId: calc.id, title: "Derivative Rules Cheat Sheet", description: "Power, product, quotient and chain rules.", type: "LINK", fileUrl: "https://www.mathsisfun.com/calculus/derivatives-rules.html", uploadedById: sara.id, createdAt: ago(24 * 8) },
  ]);

  /* Assignments + submissions --------------------------------------- */
  const [a1, a2] = await db.insert(assignments).values([
    { offeringId: pfA.id, title: "Assignment 1 — Variables & Control Flow", description: "Implement a grade calculator and a number guessing game in C. Submit a single .c file plus a short report.", dueDate: day(7, 23, 59), maxPoints: 100, createdById: ahmed.id, createdAt: ago(24 * 8) },
    { offeringId: pfA.id, title: "Assignment 2 — Functions & Arrays", description: "Modular programs using functions, arrays and strings.", dueDate: day(14, 23, 59), maxPoints: 100, createdById: ahmed.id, createdAt: ago(24 * 2) },
  ]).returning();
  const [dsA1] = await db.insert(assignments).values([
    { offeringId: ds.id, title: "Assignment 1 — Linked List Library", description: "Implement insert/delete/search/reverse for a singly linked list with unit tests.", dueDate: day(5, 23, 59), maxPoints: 100, createdById: ahmed.id, createdAt: ago(24 * 10) },
  ]).returning();
  await db.insert(assignments).values([
    { offeringId: calc.id, title: "Problem Set — Derivatives", description: "Exercises 2.1 to 2.4 (even questions only).", dueDate: day(3, 23, 59), maxPoints: 50, createdById: sara.id, createdAt: ago(24 * 5) },
    { offeringId: pfB.id, title: "Lab Task 1 — Toolchain & Hello World", description: "Install the toolchain, compile and run hello.c, submit a screenshot.", dueDate: day(4, 18, 0), maxPoints: 20, createdById: ahmed.id, createdAt: ago(24 * 3) },
  ]);

  await db.insert(submissions).values([
    { assignmentId: a1.id, studentId: ali.id, content: "Submitted grade.c and guess.c with README. All test cases passing.", submittedAt: ago(20), status: "SUBMITTED" },
    { assignmentId: a1.id, studentId: sarah.id, content: "Assignment 1 complete — included input validation and comments.", submittedAt: ago(30), status: "GRADED", pointsEarned: 92, feedback: "Excellent structure and edge-case handling. Minor: avoid global variables.", gradedById: ahmed.id, gradedAt: ago(10) },
    { assignmentId: a1.id, studentId: usman.id, content: "Sorry for the delay, uploading now.", submittedAt: ago(6), status: "LATE", pointsEarned: 68, feedback: "Working solution but late penalty applied. Good use of functions.", gradedById: ahmed.id, gradedAt: ago(2) },
    { assignmentId: a1.id, studentId: hamza.id, content: "grade calculator done, guessing game still in progress.", submittedAt: ago(26), status: "SUBMITTED" },
    { assignmentId: dsA1.id, studentId: ali.id, content: "Implemented full list API in list.c with a test main.", submittedAt: ago(50), status: "GRADED", pointsEarned: 78, feedback: "Correct core operations; reverse has a memory leak. Fix and resubmit for +5.", gradedById: ahmed.id, gradedAt: ago(24) },
    { assignmentId: dsA1.id, studentId: zainab.id, content: "All operations plus iterative reverse.", submittedAt: ago(40), status: "GRADED", pointsEarned: 95, feedback: "Clean implementation and great tests.", gradedById: ahmed.id, gradedAt: ago(20) },
  ]);

  /* Quizzes + questions + attempts ----------------------------------- */
  const [q1] = await db.insert(quizzes).values([
    { offeringId: pfA.id, title: "Quiz 1 — C Basics", description: "Covering data types, operators, loops and conditionals.", openAt: ago(24 * 2), closeAt: day(10, 23, 59), durationMinutes: 15, maxPoints: 30, createdById: ahmed.id, createdAt: ago(24 * 3) },
  ]).returning();
  const qRows = await db.insert(quizQuestions).values([
    { quizId: q1.id, type: "MULTIPLE_CHOICE", text: "Which operator returns the remainder of integer division?", options: ["/", "%", "//", "mod"], correctIndex: 1, points: 5, orderIndex: 0 },
    { quizId: q1.id, type: "MULTIPLE_CHOICE", text: "What is the size of an int on a standard 64-bit platform (typically)?", options: ["2 bytes", "4 bytes", "8 bytes", "1 byte"], correctIndex: 1, points: 5, orderIndex: 1 },
    { quizId: q1.id, type: "TRUE_FALSE", text: "A while loop always executes its body at least once.", options: ["True", "False"], correctIndex: 1, points: 5, orderIndex: 2 },
    { quizId: q1.id, type: "SHORT_ANSWER", text: "Name the function used to print formatted output to the console in C.", correctText: "printf", points: 15, orderIndex: 3 },
  ]).returning();
  await db.insert(quizAttempts).values([
    { quizId: q1.id, studentId: ali.id, answers: { [qRows[0].id]: "1", [qRows[1].id]: "1", [qRows[2].id]: "0", [qRows[3].id]: "printf" }, score: 25, maxScore: 30, status: "GRADED", submittedAt: ago(24) },
    { quizId: q1.id, studentId: sarah.id, answers: { [qRows[0].id]: "1", [qRows[1].id]: "1", [qRows[2].id]: "1", [qRows[3].id]: "printf()" }, score: 30, maxScore: 30, status: "GRADED", submittedAt: ago(26) },
    { quizId: q1.id, studentId: usman.id, answers: { [qRows[0].id]: "0", [qRows[1].id]: "1", [qRows[2].id]: "1", [qRows[3].id]: "print" }, score: 10, maxScore: 30, status: "GRADED", submittedAt: ago(20) },
  ]);

  const [q2] = await db.insert(quizzes).values([
    { offeringId: ds.id, title: "Quiz 1 — Complexity & Arrays", description: "Big-O and array operations.", openAt: ago(24), closeAt: day(8, 23, 59), durationMinutes: 20, maxPoints: 30, createdById: ahmed.id, createdAt: ago(24 * 4) },
  ]).returning();
  const q2Rows = await db.insert(quizQuestions).values([
    { quizId: q2.id, type: "MULTIPLE_CHOICE", text: "What is the worst-case time complexity of binary search on a sorted array?", options: ["O(n)", "O(log n)", "O(1)", "O(n log n)"], correctIndex: 1, points: 10, orderIndex: 0 },
    { quizId: q2.id, type: "TRUE_FALSE", text: "Arrays store elements in contiguous memory locations.", options: ["True", "False"], correctIndex: 0, points: 10, orderIndex: 1 },
    { quizId: q2.id, type: "SHORT_ANSWER", text: "Which data structure follows LIFO order?", correctText: "stack", points: 10, orderIndex: 2 },
  ]).returning();
  await db.insert(quizAttempts).values([
    { quizId: q2.id, studentId: ali.id, answers: { [q2Rows[0].id]: "1", [q2Rows[1].id]: "0", [q2Rows[2].id]: "stack" }, score: 30, maxScore: 30, status: "GRADED", submittedAt: ago(8) },
    { quizId: q2.id, studentId: hamza.id, answers: { [q2Rows[0].id]: "0", [q2Rows[1].id]: "0", [q2Rows[2].id]: "queue" }, score: 10, maxScore: 30, status: "GRADED", submittedAt: ago(6) },
  ]);

  /* Attendance ------------------------------------------------------- */
  const [s1, s2] = await db.insert(attendanceSessions).values([
    { offeringId: pfA.id, date: day(-7).toISOString().slice(0, 10), topic: "Course intro, setup & first program", createdById: ahmed.id, createdAt: day(-7) },
    { offeringId: pfA.id, date: day(-2).toISOString().slice(0, 10), topic: "Variables, data types and operators", createdById: ahmed.id, createdAt: day(-2) },
  ]).returning();
  const att = (sessionId: number, rows: Array<[typeof ali, "PRESENT" | "ABSENT" | "LATE" | "EXCUSED"]>) =>
    db.insert(attendanceRecords).values(rows.map(([stu, status]) => ({ sessionId, studentId: stu.id, status, markedById: ahmed.id })));
  await att(s1.id, [[ali, "PRESENT"], [sarah, "PRESENT"], [usman, "LATE"], [hamza, "ABSENT"], [zainab, "PRESENT"]]);
  await att(s2.id, [[ali, "PRESENT"], [sarah, "PRESENT"], [usman, "PRESENT"], [hamza, "LATE"], [zainab, "PRESENT"]]);

  const [s3] = await db.insert(attendanceSessions).values([
    { offeringId: ds.id, date: day(-3).toISOString().slice(0, 10), topic: "Arrays, recursion and complexity", createdById: ahmed.id },
  ]).returning();
  await att(s3.id, [[ali, "PRESENT"], [hamza, "PRESENT"], [zainab, "LATE"], [omar, "ABSENT"]]);

  /* Manual gradebook entries (midterm etc.) -------------------------- */
  await db.insert(grades).values([
    { offeringId: pfA.id, studentId: ali.id, itemType: "MIDTERM", title: "Midterm Examination", score: "78", maxScore: "100", letterGrade: "B+", term: "2026–2027 Annual" },
    { offeringId: pfA.id, studentId: sarah.id, itemType: "MIDTERM", title: "Midterm Examination", score: "91", maxScore: "100", letterGrade: "A", term: "2026–2027 Annual" },
    { offeringId: pfA.id, studentId: usman.id, itemType: "MIDTERM", title: "Midterm Examination", score: "64", maxScore: "100", letterGrade: "B-", term: "2026–2027 Annual" },
    { offeringId: ds.id, studentId: ali.id, itemType: "OTHER", title: "Class Participation", score: "18", maxScore: "20", letterGrade: "A", term: "2026 Fall" },
  ]);

  /* Announcements ---------------------------------------------------- */
  await db.insert(announcements).values([
    { scope: "UNIVERSITY", universityId: uni.id, title: "End Semester Exam Schedule Released", body: "The consolidated examination schedule for Autumn 2026 has been published. Please review your course dates and hall assignments on the portal.", authorId: admin.id, createdAt: ago(2) },
    { scope: "UNIVERSITY", universityId: uni.id, title: "Welcome to the 2026–2027 Academic Year", body: "UniSphere now connects every department, program, batch and course on one centralized platform. Visit your dashboard for your personalized schedule.", authorId: admin.id, createdAt: ago(48) },
    { scope: "COURSE", offeringId: pfA.id, title: "Lab session moved to Lab 3 this Friday", body: "Due to maintenance in Lab 2, this week's practice session will be held in Lab 3 at the same time.", authorId: ahmed.id, createdAt: ago(5) },
    { scope: "COURSE", offeringId: ds.id, title: "Project groups posted", body: "Final project groups and topic allocations are now available in the Resources tab. Check your group and contact your TA.", authorId: ahmed.id, createdAt: ago(26) },
    { scope: "COURSE", offeringId: calc.id, title: "Extra practice hour on Wednesday", body: "We will run an optional problem-solving session this Wednesday 4 PM in Room B-201.", authorId: sara.id, createdAt: ago(30) },
  ]);

  /* Notifications ---------------------------------------------------- */
  await db.insert(notifications).values([
    { userId: ali.id, title: "Teaching assignment", body: "You were assigned as Teaching Assistant for Programming Fundamentals — BSSE 2026 Batch (Section B).", href: "/courses/" + pfB.id, createdAt: ago(26) },
    { userId: ali.id, title: "Quiz graded", body: "Your Quiz 1 — Complexity & Arrays was graded: 30/30.", href: "/quizzes/" + q2.id, isRead: false, createdAt: ago(8) },
    { userId: ali.id, title: "Assignment graded", body: "Assignment 1 — Linked List Library: 78/100. Feedback attached.", href: "/assignments/" + dsA1.id, isRead: false, createdAt: ago(24) },
    { userId: ahmed.id, title: "New submission", body: "Ali Khan submitted Assignment 1 — Variables & Control Flow.", href: "/assignments/" + a1.id, isRead: false, createdAt: ago(20) },
    { userId: ahmed.id, title: "TA added to your course", body: "Ali Khan (BSCS-2025-014) is now a Teaching Assistant for PF Section B.", href: "/courses/" + pfB.id + "?tab=students", createdAt: ago(26) },
    { userId: sarah.id, title: "Assignment graded", body: "Assignment 1 — Variables & Control Flow: 92/100.", href: "/assignments/" + a1.id, createdAt: ago(10) },
    { userId: admin.id, title: "Nightly backup completed", body: "UniSphere database snapshot completed successfully.", createdAt: ago(7) },
  ]);

  /* Audit trail ------------------------------------------------------ */
  await db.insert(auditLogs).values([
    { userId: ahmed.id, actorName: "Dr. Ahmed Khan", action: "CREATE", entity: "COURSE", entityId: String(ds.id), metadata: { code: "CS-201", title: "Data Structures" }, createdAt: ago(2) },
    { userId: sara.id, actorName: "Dr. Sara Malik", action: "PUBLISH_ASSIGNMENT", entity: "ASSIGNMENT", entityId: String(a1.id), metadata: { title: "Problem Set — Derivatives", audience: "BSCS 2026 Batch" }, createdAt: ago(3) },
    { userId: admin.id, actorName: "System Administrator", action: "CREATE_USER", entity: "USER", entityId: String(sarah.id), metadata: { name: "Sarah Ahmed", role: "STUDENT" }, createdAt: ago(4) },
    { userId: ahmed.id, actorName: "Dr. Ahmed Khan", action: "UPDATE", entity: "COURSE_OFFERING", entityId: String(pfA.id), metadata: { change: "Updated room and schedule" }, createdAt: ago(5) },
    { userId: ahmed.id, actorName: "Dr. Ahmed Khan", action: "CREATE_QUIZ", entity: "QUIZ", entityId: String(q1.id), metadata: { title: "Quiz 1 — C Basics", course: "Programming Fundamentals" }, createdAt: ago(6) },
    { userId: admin.id, actorName: "System Administrator", action: "ALLOCATE", entity: "COURSE_ASSIGNMENT", entityId: String(pfB.id), metadata: { ta: "Ali Khan", course: "PF Section B" }, createdAt: ago(26) },
    { userId: ahmed.id, actorName: "Dr. Ahmed Khan", action: "GRADE", entity: "SUBMISSION", entityId: String(a1.id), metadata: { student: "Sarah Ahmed", score: 92 }, createdAt: ago(10) },
  ]);

  console.log("✅ Seed complete.");
  console.log("   Login accounts (passwords):");
  console.log("   admin@unisphere.edu      / Admin@12345");
  console.log("   ahmed.khan@unisphere.edu / Instructor@123");
  console.log("   ali.khan@student.unisphere.edu / Student@123  (student + TA)");
  await pool.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
