"use server";

import { z } from "zod";
import { db } from "@/db";
import {
  materials, announcements, assignments, submissions, quizzes, quizQuestions,
  quizAttempts, attendanceSessions, attendanceRecords, grades, classSessions,
  notifications, courseAssignments,
} from "@/db/schema";
import { and, eq, inArray } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { assertCanTeach, assertCanAccessCourse } from "@/lib/rbac";
import { audit } from "@/lib/audit";
import { letterGrade } from "@/lib/utils";
import { revalidatePath } from "next/cache";
import type { ActionResult } from "./admin";

async function notify(userId: number, title: string, body: string, href: string) {
  await db.insert(notifications).values({ userId, title, body, href });
}

const revalCourse = (offeringId: number) => {
  revalidatePath(`/courses/${offeringId}`);
  revalidatePath("/assignments");
  revalidatePath("/quizzes");
  revalidatePath("/attendance");
  revalidatePath("/grades");
  revalidatePath("/resources");
  revalidatePath("/announcements");
  revalidatePath("/dashboard");
};

/* ------------------------------ Materials ------------------------------ */
const materialSchema = z.object({
  id: z.coerce.number().optional(),
  offeringId: z.coerce.number(),
  title: z.string().trim().min(2),
  description: z.string().optional().default(""),
  type: z.enum(["DOCUMENT", "VIDEO", "LINK", "OTHER"]).default("DOCUMENT"),
  fileUrl: z.string().optional().default(""),
  fileName: z.string().optional().default(""),
});

export async function saveMaterialAction(input: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Not authenticated." };
  const p = materialSchema.safeParse(input);
  if (!p.success) return { ok: false, message: p.error.issues[0]?.message };
  const d = p.data;
  await assertCanTeach(user, d.offeringId);
  if (d.id) {
    await db.update(materials).set({
      title: d.title, description: d.description || null, type: d.type,
      fileUrl: d.fileUrl || null, fileName: d.fileName || null,
    }).where(eq(materials.id, d.id));
  } else {
    await db.insert(materials).values({
      offeringId: d.offeringId, title: d.title, description: d.description || null,
      type: d.type, fileUrl: d.fileUrl || null, fileName: d.fileName || null,
      uploadedById: user.id,
    });
    await audit(user, "UPLOAD_MATERIAL", "MATERIAL", null, { offeringId: d.offeringId, title: d.title });
  }
  revalCourse(d.offeringId);
  return { ok: true, message: "Material saved." };
}

export async function deleteMaterialAction(id: number): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Not authenticated." };
  const [row] = await db.select().from(materials).where(eq(materials.id, id)).limit(1);
  if (!row) return { ok: false, message: "Not found." };
  await assertCanTeach(user, row.offeringId);
  await db.delete(materials).where(eq(materials.id, id));
  revalCourse(row.offeringId);
  return { ok: true, message: "Material removed." };
}

/* ---------------------------- Announcements ---------------------------- */
const announcementSchema = z.object({
  id: z.coerce.number().optional(),
  scope: z.enum(["UNIVERSITY", "COURSE"]).default("COURSE"),
  offeringId: z.coerce.number().optional(),
  title: z.string().trim().min(3),
  body: z.string().trim().min(2),
});

export async function saveAnnouncementAction(input: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Not authenticated." };
  const p = announcementSchema.safeParse(input);
  if (!p.success) return { ok: false, message: p.error.issues[0]?.message };
  const d = p.data;

  if (d.scope === "UNIVERSITY") {
    if (user.role !== "ADMIN") return { ok: false, message: "Only administrators publish university announcements." };
    if (d.id) await db.update(announcements).set({ title: d.title, body: d.body }).where(eq(announcements.id, d.id));
    else await db.insert(announcements).values({ scope: "UNIVERSITY", universityId: 1, title: d.title, body: d.body, authorId: user.id });
    await audit(user, "PUBLISH_ANNOUNCEMENT", "ANNOUNCEMENT", null, { scope: "UNIVERSITY", title: d.title });
    revalidatePath("/announcements");
    revalidatePath("/dashboard");
    return { ok: true, message: "University announcement published." };
  }

  if (!d.offeringId) return { ok: false, message: "Missing course." };
  await assertCanTeach(user, d.offeringId);
  if (d.id) {
    await db.update(announcements).set({ title: d.title, body: d.body }).where(eq(announcements.id, d.id));
  } else {
    await db.insert(announcements).values({
      scope: "COURSE", offeringId: d.offeringId, title: d.title, body: d.body, authorId: user.id,
    });
    // Notify active learners
    const learners = await db.select({ userId: courseAssignments.userId }).from(courseAssignments)
      .where(and(eq(courseAssignments.offeringId, d.offeringId), eq(courseAssignments.type, "LEARNER"), eq(courseAssignments.status, "ACTIVE")));
    await Promise.all(learners.map((l) => notify(l.userId, `Announcement: ${d.title}`, d.body.slice(0, 120), `/courses/${d.offeringId}?tab=announcements`)));
    await audit(user, "PUBLISH_ANNOUNCEMENT", "ANNOUNCEMENT", null, { offeringId: d.offeringId, title: d.title });
  }
  revalCourse(d.offeringId);
  revalidatePath("/announcements");
  revalidatePath("/dashboard");
  return { ok: true, message: "Announcement published." };
}

export async function deleteAnnouncementAction(id: number): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Not authenticated." };
  const [row] = await db.select().from(announcements).where(eq(announcements.id, id)).limit(1);
  if (!row) return { ok: false, message: "Not found." };
  if (row.scope === "UNIVERSITY" && user.role !== "ADMIN") return { ok: false, message: "Forbidden." };
  if (row.scope === "COURSE" && row.offeringId) await assertCanTeach(user, row.offeringId);
  await db.delete(announcements).where(eq(announcements.id, id));
  if (row.offeringId) revalCourse(row.offeringId);
  revalidatePath("/announcements");
  revalidatePath("/dashboard");
  return { ok: true, message: "Announcement deleted." };
}

/* ------------------------------ Assignments ----------------------------- */
const assignmentSchema = z.object({
  id: z.coerce.number().optional(),
  offeringId: z.coerce.number(),
  title: z.string().trim().min(3),
  description: z.string().optional().default(""),
  dueDate: z.string().optional().nullable(),
  maxPoints: z.coerce.number().min(1).max(1000).default(100),
});

export async function saveAssignmentAction(input: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Not authenticated." };
  const p = assignmentSchema.safeParse(input);
  if (!p.success) return { ok: false, message: p.error.issues[0]?.message };
  const d = p.data;
  await assertCanTeach(user, d.offeringId);
  const due = d.dueDate ? new Date(d.dueDate) : null;
  if (d.id) {
    await db.update(assignments).set({ title: d.title, description: d.description || null, dueDate: due, maxPoints: d.maxPoints }).where(eq(assignments.id, d.id));
  } else {
    const [row] = await db.insert(assignments).values({
      offeringId: d.offeringId, title: d.title, description: d.description || null,
      dueDate: due, maxPoints: d.maxPoints, createdById: user.id,
    }).returning();
    const learners = await db.select({ userId: courseAssignments.userId }).from(courseAssignments)
      .where(and(eq(courseAssignments.offeringId, d.offeringId), eq(courseAssignments.type, "LEARNER"), eq(courseAssignments.status, "ACTIVE")));
    await Promise.all(learners.map((l) => notify(l.userId, `New assignment: ${d.title}`, `Due ${due ? due.toLocaleString() : "no due date"}`, `/assignments/${row.id}`)));
    await audit(user, "CREATE_ASSIGNMENT", "ASSIGNMENT", row.id, { offeringId: d.offeringId, title: d.title });
  }
  revalCourse(d.offeringId);
  return { ok: true, message: "Assignment saved." };
}

export async function deleteAssignmentAction(id: number): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Not authenticated." };
  const [row] = await db.select().from(assignments).where(eq(assignments.id, id)).limit(1);
  if (!row) return { ok: false, message: "Not found." };
  await assertCanTeach(user, row.offeringId);
  await db.delete(assignments).where(eq(assignments.id, id));
  revalCourse(row.offeringId);
  return { ok: true, message: "Assignment deleted." };
}

export async function submitAssignmentAction(input: {
  assignmentId: number; content: string; fileUrl?: string; fileName?: string;
}): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Not authenticated." };
  const [a] = await db.select().from(assignments).where(eq(assignments.id, input.assignmentId)).limit(1);
  if (!a) return { ok: false, message: "Assignment not found." };
  const role = await assertCanAccessCourse(user, a.offeringId);
  if (role !== "LEARNER") return { ok: false, message: "Only students submit assignments." };
  if (!input.content?.trim() && !input.fileUrl?.trim()) return { ok: false, message: "Add your answer or a file link." };

  const late = a.dueDate ? new Date() > new Date(a.dueDate) : false;
  const [existing] = await db.select().from(submissions)
    .where(and(eq(submissions.assignmentId, a.id), eq(submissions.studentId, user.id))).limit(1);
  if (existing) {
    if (existing.status === "GRADED") return { ok: false, message: "This submission has already been graded." };
    await db.update(submissions).set({
      content: input.content, fileUrl: input.fileUrl || null, fileName: input.fileName || null,
      submittedAt: new Date(), status: late ? "LATE" : "SUBMITTED",
    }).where(eq(submissions.id, existing.id));
  } else {
    await db.insert(submissions).values({
      assignmentId: a.id, studentId: user.id, content: input.content,
      fileUrl: input.fileUrl || null, fileName: input.fileName || null, status: late ? "LATE" : "SUBMITTED",
    });
    const staff = await db.select({ userId: courseAssignments.userId }).from(courseAssignments)
      .where(and(
        eq(courseAssignments.offeringId, a.offeringId),
        inArray(courseAssignments.type, ["INSTRUCTOR", "TEACHING_ASSISTANT"]),
        eq(courseAssignments.status, "ACTIVE")
      ));
    await Promise.all(staff.map((s) => notify(s.userId, "New submission", `${user.name} submitted “${a.title}”.`, `/courses/${a.offeringId}?tab=assignments`)));
  }
  revalCourse(a.offeringId);
  revalidatePath(`/assignments/${a.id}`);
  revalidatePath("/assignments");
  return { ok: true, message: late ? "Submitted (late)." : "Assignment submitted!" };
}

export async function gradeSubmissionAction(input: {
  submissionId: number; pointsEarned: number; feedback?: string;
}): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Not authenticated." };
  const [sub] = await db.select().from(submissions).where(eq(submissions.id, input.submissionId)).limit(1);
  if (!sub) return { ok: false, message: "Submission not found." };
  const [a] = await db.select().from(assignments).where(eq(assignments.id, sub.assignmentId)).limit(1);
  if (!a) return { ok: false, message: "Assignment not found." };
  await assertCanTeach(user, a.offeringId);
  const pts = Math.max(0, Math.min(a.maxPoints, Math.round(input.pointsEarned)));
  await db.update(submissions).set({
    pointsEarned: pts, feedback: input.feedback || null, status: "GRADED",
    gradedById: user.id, gradedAt: new Date(),
  }).where(eq(submissions.id, sub.id));
  await notify(sub.studentId, "Assignment graded", `“${a.title}”: ${pts}/${a.maxPoints}.`, `/assignments/${a.id}`);
  await audit(user, "GRADE", "SUBMISSION", sub.id, { score: pts, assignmentId: a.id });
  revalCourse(a.offeringId);
  revalidatePath(`/assignments/${a.id}`);
  revalidatePath("/grades");
  return { ok: true, message: "Grade saved." };
}

/* -------------------------------- Quizzes ------------------------------- */
const questionSchema = z.object({
  text: z.string().min(2),
  type: z.enum(["MULTIPLE_CHOICE", "TRUE_FALSE", "SHORT_ANSWER"]),
  options: z.array(z.string()).optional(),
  correctIndex: z.coerce.number().optional().nullable(),
  correctText: z.string().optional().nullable(),
  points: z.coerce.number().min(1).default(10),
});
const quizSchema = z.object({
  id: z.coerce.number().optional(),
  offeringId: z.coerce.number(),
  title: z.string().trim().min(3),
  description: z.string().optional().default(""),
  closeAt: z.string().optional().nullable(),
  durationMinutes: z.coerce.number().min(1).max(300).default(20),
  questions: z.array(questionSchema).min(1, "Add at least one question."),
});

export async function saveQuizAction(input: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Not authenticated." };
  const p = quizSchema.safeParse(input);
  if (!p.success) return { ok: false, message: p.error.issues[0]?.message };
  const d = p.data;
  await assertCanTeach(user, d.offeringId);
  const close = d.closeAt ? new Date(d.closeAt) : null;
  const total = d.questions.reduce((s, q) => s + q.points, 0);

  let quizId = d.id;
  if (quizId) {
    await db.update(quizzes).set({ title: d.title, description: d.description || null, closeAt: close, durationMinutes: d.durationMinutes, maxPoints: total }).where(eq(quizzes.id, quizId));
    await db.delete(quizQuestions).where(eq(quizQuestions.quizId, quizId));
  } else {
    const [q] = await db.insert(quizzes).values({
      offeringId: d.offeringId, title: d.title, description: d.description || null,
      closeAt: close, durationMinutes: d.durationMinutes, maxPoints: total, createdById: user.id,
    }).returning();
    quizId = q.id;
    await audit(user, "CREATE_QUIZ", "QUIZ", quizId, { offeringId: d.offeringId, title: d.title });
  }
  await db.insert(quizQuestions).values(
    d.questions.map((q, i) => ({
      quizId: quizId!, text: q.text, type: q.type,
      options: q.type === "SHORT_ANSWER" ? null : q.options ?? (q.type === "TRUE_FALSE" ? ["True", "False"] : []),
      correctIndex: q.type === "SHORT_ANSWER" ? null : q.correctIndex ?? 0,
      correctText: q.type === "SHORT_ANSWER" ? q.correctText ?? "" : null,
      points: q.points, orderIndex: i,
    }))
  );
  revalCourse(d.offeringId);
  return { ok: true, message: "Quiz saved." };
}

export async function deleteQuizAction(id: number): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Not authenticated." };
  const [row] = await db.select().from(quizzes).where(eq(quizzes.id, id)).limit(1);
  if (!row) return { ok: false, message: "Not found." };
  await assertCanTeach(user, row.offeringId);
  await db.delete(quizzes).where(eq(quizzes.id, id));
  revalCourse(row.offeringId);
  return { ok: true, message: "Quiz deleted." };
}

export async function submitQuizAction(input: { quizId: number; answers: Record<string, string> }): Promise<ActionResult & { score?: number; max?: number }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Not authenticated." };
  const [quiz] = await db.select().from(quizzes).where(eq(quizzes.id, input.quizId)).limit(1);
  if (!quiz) return { ok: false, message: "Quiz not found." };
  const role = await assertCanAccessCourse(user, quiz.offeringId);
  if (role !== "LEARNER") return { ok: false, message: "Only students attempt quizzes." };
  const [existing] = await db.select().from(quizAttempts).where(and(eq(quizAttempts.quizId, quiz.id), eq(quizAttempts.studentId, user.id))).limit(1);
  if (existing) return { ok: false, message: "You have already attempted this quiz." };

  const qs = await db.select().from(quizQuestions).where(eq(quizQuestions.quizId, quiz.id));
  let score = 0;
  for (const q of qs) {
    const ans = (input.answers[String(q.id)] ?? "").trim();
    if (q.type === "SHORT_ANSWER") {
      const accepted = (q.correctText ?? "").trim().toLowerCase();
      if (accepted && ans.toLowerCase().includes(accepted)) score += q.points;
    } else {
      if (Number(ans) === q.correctIndex) score += q.points;
    }
  }
  const max = qs.reduce((s, q) => s + q.points, 0);
  await db.insert(quizAttempts).values({
    quizId: quiz.id, studentId: user.id, answers: input.answers, score, maxScore: max, status: "GRADED",
  });
  await audit(user, "QUIZ_ATTEMPT", "QUIZ", quiz.id, { score, max });
  revalCourse(quiz.offeringId);
  revalidatePath(`/quizzes/${quiz.id}`);
  revalidatePath("/quizzes");
  return { ok: true, message: `Quiz submitted: ${score}/${max}`, score, max };
}

/* ------------------------------ Attendance ------------------------------ */
export async function saveAttendanceAction(input: {
  offeringId: number; sessionId?: number; date: string; topic?: string;
  records: Array<{ studentId: number; status: "PRESENT" | "ABSENT" | "LATE" | "EXCUSED" }>;
}): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Not authenticated." };
  await assertCanTeach(user, input.offeringId);

  let sessionId = input.sessionId;
  if (sessionId) {
    await db.update(attendanceSessions).set({ date: input.date as any, topic: input.topic || null }).where(eq(attendanceSessions.id, sessionId));
    await db.delete(attendanceRecords).where(eq(attendanceRecords.sessionId, sessionId));
  } else {
    const [s] = await db.insert(attendanceSessions).values({
      offeringId: input.offeringId, date: input.date as any, topic: input.topic || null, createdById: user.id,
    }).returning();
    sessionId = s.id;
  }
  if (input.records.length) {
    await db.insert(attendanceRecords).values(
      input.records.map((r) => ({ sessionId: sessionId!, studentId: r.studentId, status: r.status, markedById: user.id }))
    );
  }
  await audit(user, "MARK_ATTENDANCE", "ATTENDANCE_SESSION", sessionId, { offeringId: input.offeringId, count: input.records.length });
  revalCourse(input.offeringId);
  revalidatePath("/attendance");
  return { ok: true, message: "Attendance saved." };
}

export async function deleteAttendanceSessionAction(id: number): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Not authenticated." };
  const [s] = await db.select().from(attendanceSessions).where(eq(attendanceSessions.id, id)).limit(1);
  if (!s) return { ok: false, message: "Not found." };
  await assertCanTeach(user, s.offeringId);
  await db.delete(attendanceSessions).where(eq(attendanceSessions.id, id));
  revalCourse(s.offeringId);
  revalidatePath("/attendance");
  return { ok: true, message: "Session deleted." };
}

/* -------------------------------- Grades -------------------------------- */
const gradeSchema = z.object({
  id: z.coerce.number().optional(),
  offeringId: z.coerce.number(),
  studentId: z.coerce.number(),
  itemType: z.enum(["ASSIGNMENT", "QUIZ", "MIDTERM", "FINAL", "PROJECT", "OTHER"]).default("OTHER"),
  title: z.string().min(2),
  score: z.coerce.number().min(0),
  maxScore: z.coerce.number().min(1).default(100),
  term: z.string().optional().default(""),
});

export async function saveGradeAction(input: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Not authenticated." };
  const p = gradeSchema.safeParse(input);
  if (!p.success) return { ok: false, message: p.error.issues[0]?.message };
  const d = p.data;
  await assertCanTeach(user, d.offeringId);
  const letter = letterGrade(d.score, d.maxScore);
  if (d.id) {
    await db.update(grades).set({ ...d, score: String(d.score), maxScore: String(d.maxScore), letterGrade: letter, term: d.term || null }).where(eq(grades.id, d.id));
  } else {
    await db.insert(grades).values({ ...d, score: String(d.score), maxScore: String(d.maxScore), letterGrade: letter, term: d.term || null });
    await notify(d.studentId, "New grade posted", `${d.title}: ${d.score}/${d.maxScore} (${letter})`, `/grades`);
    await audit(user, "GRADE", "GRADE", null, { offeringId: d.offeringId, studentId: d.studentId, title: d.title });
  }
  revalCourse(d.offeringId);
  revalidatePath("/grades");
  return { ok: true, message: "Grade saved." };
}

export async function deleteGradeAction(id: number): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Not authenticated." };
  const [g] = await db.select().from(grades).where(eq(grades.id, id)).limit(1);
  if (!g) return { ok: false, message: "Not found." };
  await assertCanTeach(user, g.offeringId);
  await db.delete(grades).where(eq(grades.id, id));
  revalCourse(g.offeringId);
  return { ok: true, message: "Grade deleted." };
}

/* ----------------------------- Class sessions ---------------------------- */
const sessionSchema = z.object({
  id: z.coerce.number().optional(),
  offeringId: z.coerce.number(),
  title: z.string().min(2),
  classType: z.enum(["LECTURE", "LAB", "TUTORIAL", "SEMINAR"]).default("LECTURE"),
  startsAt: z.string().min(1),
  endsAt: z.string().min(1),
  room: z.string().optional().default(""),
});

export async function saveClassSessionAction(input: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Not authenticated." };
  const p = sessionSchema.safeParse(input);
  if (!p.success) return { ok: false, message: p.error.issues[0]?.message };
  const d = p.data;
  await assertCanTeach(user, d.offeringId);
  const payload = {
    offeringId: d.offeringId, title: d.title, classType: d.classType,
    startsAt: new Date(d.startsAt), endsAt: new Date(d.endsAt), room: d.room || null,
  };
  if (d.id) await db.update(classSessions).set(payload).where(eq(classSessions.id, d.id));
  else await db.insert(classSessions).values(payload);
  revalCourse(d.offeringId);
  return { ok: true, message: "Schedule saved." };
}

export async function deleteClassSessionAction(id: number): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Not authenticated." };
  const [s] = await db.select().from(classSessions).where(eq(classSessions.id, id)).limit(1);
  if (!s) return { ok: false, message: "Not found." };
  await assertCanTeach(user, s.offeringId);
  await db.delete(classSessions).where(eq(classSessions.id, id));
  revalCourse(s.offeringId);
  return { ok: true, message: "Session removed." };
}
