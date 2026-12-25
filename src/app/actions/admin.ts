"use server";

import { z } from "zod";
import { db } from "@/db";
import {
  departments, programs, studentBatches, academicYears, courses, programCourses,
  users, studentProfiles, teacherProfiles, courseOfferings, courseAssignments,
} from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { getCurrentUser, hashPassword } from "@/lib/auth";
import { canRemoveAssignment } from "@/lib/rbac";
import { audit } from "@/lib/audit";
import { revalidatePath } from "next/cache";

export type ActionResult = { ok: boolean; message?: string };

async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user) throw new Error("Not authenticated");
  if (user.role !== "ADMIN") throw new Error("Forbidden: administrator access required.");
  return user;
}

const str = z.string().trim().min(1);

/* ============================ Departments ============================ */
const deptSchema = z.object({
  id: z.coerce.number().optional(),
  name: str.max(160),
  code: str.max(24).transform((s) => s.toUpperCase()),
  description: z.string().optional().default(""),
  icon: z.string().optional().default("building-2"),
});

export async function saveDepartmentAction(input: unknown): Promise<ActionResult> {
  const admin = await requireAdmin();
  const p = deptSchema.safeParse(input);
  if (!p.success) return { ok: false, message: p.error.issues[0]?.message };
  const d = p.data;
  try {
    if (d.id) {
      await db.update(departments).set({ name: d.name, code: d.code, description: d.description || null, icon: d.icon }).where(eq(departments.id, d.id));
      await audit(admin, "UPDATE", "DEPARTMENT", d.id, { name: d.name });
    } else {
      const [row] = await db.insert(departments).values({ name: d.name, code: d.code, description: d.description || null, icon: d.icon }).returning();
      await audit(admin, "CREATE", "DEPARTMENT", row.id, { name: d.name, code: d.code });
    }
    revalidatePath("/departments");
    revalidatePath("/university");
    revalidatePath("/catalogue");
    return { ok: true, message: "Department saved." };
  } catch (e: any) {
    if (String(e?.message).includes("duplicate")) return { ok: false, message: "A department with this code already exists." };
    return { ok: false, message: "Could not save department." };
  }
}

export async function deleteDepartmentAction(id: number): Promise<ActionResult> {
  const admin = await requireAdmin();
  const inUse = await db.select({ id: programs.id }).from(programs).where(eq(programs.departmentId, id)).limit(1);
  if (inUse.length) return { ok: false, message: "Cannot delete: programs belong to this department." };
  await db.delete(departments).where(eq(departments.id, id));
  await audit(admin, "DELETE", "DEPARTMENT", id);
  revalidatePath("/departments");
  return { ok: true, message: "Department deleted." };
}

/* ============================== Programs ============================= */
const programSchema = z.object({
  id: z.coerce.number().optional(),
  name: str.max(160),
  code: str.max(24).transform((s) => s.toUpperCase()),
  departmentId: z.coerce.number(),
  degreeLevel: z.string().default("BACHELOR"),
  durationYears: z.coerce.number().min(1).max(8).default(4),
  description: z.string().optional().default(""),
});

export async function saveProgramAction(input: unknown): Promise<ActionResult> {
  const admin = await requireAdmin();
  const p = programSchema.safeParse(input);
  if (!p.success) return { ok: false, message: p.error.issues[0]?.message };
  const d = p.data;
  try {
    if (d.id) {
      await db.update(programs).set(d).where(eq(programs.id, d.id));
      await audit(admin, "UPDATE", "PROGRAM", d.id, { name: d.name });
    } else {
      const [row] = await db.insert(programs).values(d).returning();
      await audit(admin, "CREATE", "PROGRAM", row.id, { name: d.name, code: d.code });
    }
    revalidatePath("/programs");
    revalidatePath("/university");
    revalidatePath("/allocation");
    return { ok: true, message: "Program saved." };
  } catch (e: any) {
    if (String(e?.message).includes("duplicate")) return { ok: false, message: "A program with this code already exists." };
    return { ok: false, message: "Could not save program." };
  }
}

export async function deleteProgramAction(id: number): Promise<ActionResult> {
  const admin = await requireAdmin();
  const inUse = await db.select({ id: studentBatches.id }).from(studentBatches).where(eq(studentBatches.programId, id)).limit(1);
  if (inUse.length) return { ok: false, message: "Cannot delete: batches exist for this program." };
  await db.delete(programs).where(eq(programs.id, id));
  await audit(admin, "DELETE", "PROGRAM", id);
  revalidatePath("/programs");
  return { ok: true, message: "Program deleted." };
}

/* ========================== Academic years ========================== */
const yearSchema = z.object({
  id: z.coerce.number().optional(),
  name: str.max(40),
  code: str.max(24).transform((s) => s.toUpperCase()),
  startDate: str,
  endDate: str,
  isCurrent: z.boolean().optional().default(false),
});

export async function saveYearAction(input: unknown): Promise<ActionResult> {
  const admin = await requireAdmin();
  const p = yearSchema.safeParse(input);
  if (!p.success) return { ok: false, message: p.error.issues[0]?.message };
  const d = p.data;
  try {
    if (d.isCurrent) await db.update(academicYears).set({ isCurrent: false }).where(eq(academicYears.isCurrent, true));
    if (d.id) {
      await db.update(academicYears).set(d).where(eq(academicYears.id, d.id));
      await audit(admin, "UPDATE", "ACADEMIC_YEAR", d.id, { name: d.name });
    } else {
      const [row] = await db.insert(academicYears).values(d).returning();
      await audit(admin, "CREATE", "ACADEMIC_YEAR", row.id, { name: d.name });
    }
    revalidatePath("/academic-years");
    revalidatePath("/allocation");
    return { ok: true, message: "Academic year saved." };
  } catch (e: any) {
    if (String(e?.message).includes("duplicate")) return { ok: false, message: "Year code already exists." };
    return { ok: false, message: "Could not save academic year." };
  }
}

export async function deleteYearAction(id: number): Promise<ActionResult> {
  const admin = await requireAdmin();
  const inUse = await db.select({ id: courseOfferings.id }).from(courseOfferings).where(eq(courseOfferings.academicYearId, id)).limit(1);
  if (inUse.length) return { ok: false, message: "Cannot delete: course offerings reference this year." };
  await db.delete(academicYears).where(eq(academicYears.id, id));
  await audit(admin, "DELETE", "ACADEMIC_YEAR", id);
  revalidatePath("/academic-years");
  return { ok: true, message: "Academic year deleted." };
}

/* ============================== Batches ============================== */
const batchSchema = z.object({
  id: z.coerce.number().optional(),
  name: str.max(80),
  programId: z.coerce.number(),
  admissionYear: z.coerce.number().min(2000).max(2100),
  currentStudyYear: z.coerce.number().min(1).max(8).default(1),
  status: z.enum(["ACTIVE", "ARCHIVED"]).default("ACTIVE"),
});

export async function saveBatchAction(input: unknown): Promise<ActionResult> {
  const admin = await requireAdmin();
  const p = batchSchema.safeParse(input);
  if (!p.success) return { ok: false, message: p.error.issues[0]?.message };
  const d = p.data;
  const [prog] = await db.select().from(programs).where(eq(programs.id, d.programId)).limit(1);
  if (!prog) return { ok: false, message: "Select a valid program." };
  const code = `${prog.code}-${d.admissionYear}`;
  try {
    if (d.id) {
      await db.update(studentBatches).set({ ...d, code }).where(eq(studentBatches.id, d.id));
      await audit(admin, "UPDATE", "BATCH", d.id, { name: d.name });
    } else {
      const [row] = await db.insert(studentBatches).values({ ...d, code }).returning();
      await audit(admin, "CREATE", "BATCH", row.id, { name: d.name, code });
    }
    revalidatePath("/batches");
    revalidatePath("/allocation");
    return { ok: true, message: "Student batch saved." };
  } catch (e: any) {
    if (String(e?.message).includes("duplicate")) return { ok: false, message: `Batch ${code} already exists for this program.` };
    return { ok: false, message: "Could not save batch." };
  }
}

export async function deleteBatchAction(id: number): Promise<ActionResult> {
  const admin = await requireAdmin();
  const inUse = await db.select({ id: studentProfiles.id }).from(studentProfiles).where(eq(studentProfiles.batchId, id)).limit(1);
  if (inUse.length) return { ok: false, message: "Cannot delete: student profiles reference this batch." };
  await db.delete(studentBatches).where(eq(studentBatches.id, id));
  await audit(admin, "DELETE", "BATCH", id);
  revalidatePath("/batches");
  return { ok: true, message: "Batch deleted." };
}

/* ============================== Courses ============================== */
const courseSchema = z.object({
  id: z.coerce.number().optional(),
  code: str.max(24).transform((s) => s.toUpperCase()),
  title: str.max(200),
  description: z.string().optional().default(""),
  credits: z.coerce.number().min(0.5).max(12).default(3),
  departmentId: z.coerce.number(),
  icon: z.string().optional().default("book-open"),
  color: z.string().optional().default("#6D3BEE"),
});

export async function saveCourseAction(input: unknown): Promise<ActionResult> {
  const admin = await requireAdmin();
  const p = courseSchema.safeParse(input);
  if (!p.success) return { ok: false, message: p.error.issues[0]?.message };
  const d = p.data;
  try {
    if (d.id) {
      await db.update(courses).set({ ...d, credits: String(d.credits) }).where(eq(courses.id, d.id));
      await audit(admin, "UPDATE", "COURSE", d.id, { code: d.code });
    } else {
      const [row] = await db.insert(courses).values({ ...d, credits: String(d.credits) }).returning();
      await audit(admin, "CREATE", "COURSE", row.id, { code: d.code, title: d.title });
    }
    revalidatePath("/catalogue");
    revalidatePath("/allocation");
    return { ok: true, message: "Course saved to catalogue." };
  } catch (e: any) {
    if (String(e?.message).includes("duplicate")) return { ok: false, message: "Course code already exists." };
    return { ok: false, message: "Could not save course." };
  }
}

export async function deleteCourseAction(id: number): Promise<ActionResult> {
  const admin = await requireAdmin();
  const inUse = await db.select({ id: courseOfferings.id }).from(courseOfferings).where(eq(courseOfferings.courseId, id)).limit(1);
  if (inUse.length) return { ok: false, message: "Cannot delete: course has offerings. Archive the offerings instead." };
  await db.delete(courses).where(eq(courses.id, id));
  await audit(admin, "DELETE", "COURSE", id);
  revalidatePath("/catalogue");
  return { ok: true, message: "Course deleted." };
}

const curriculumSchema = z.object({
  programId: z.coerce.number(),
  courseId: z.coerce.number(),
  studyYear: z.coerce.number().min(1).max(8),
  semester: z.string().default("ANNUAL"),
  isRequired: z.boolean().default(true),
});

export async function addCurriculumAction(input: unknown): Promise<ActionResult> {
  const admin = await requireAdmin();
  const p = curriculumSchema.safeParse(input);
  if (!p.success) return { ok: false, message: p.error.issues[0]?.message };
  try {
    const [row] = await db.insert(programCourses).values(p.data).returning();
    await audit(admin, "CURRICULUM_ADD", "PROGRAM_COURSE", row.id, p.data);
    revalidatePath("/catalogue");
    revalidatePath(`/programs`);
    return { ok: true, message: "Added to program curriculum." };
  } catch {
    return { ok: false, message: "This course is already in that program's curriculum." };
  }
}

export async function removeCurriculumAction(id: number): Promise<ActionResult> {
  const admin = await requireAdmin();
  await db.delete(programCourses).where(eq(programCourses.id, id));
  await audit(admin, "CURRICULUM_REMOVE", "PROGRAM_COURSE", id);
  revalidatePath("/catalogue");
  return { ok: true, message: "Removed from curriculum." };
}

/* =============================== Users =============================== */
const userSchema = z.object({
  id: z.coerce.number().optional(),
  name: str.max(160),
  email: z.string().email(),
  role: z.enum(["ADMIN", "INSTRUCTOR", "STUDENT"]),
  title: z.string().optional().default(""),
  phone: z.string().optional().default(""),
  // student fields
  rollNo: z.string().optional().default(""),
  programId: z.coerce.number().optional(),
  batchId: z.coerce.number().optional(),
  currentStudyYear: z.coerce.number().optional(),
  // faculty fields
  employeeNo: z.string().optional().default(""),
  departmentId: z.coerce.number().optional(),
  designation: z.string().optional().default(""),
});

const DEFAULT_PASSWORDS: Record<string, string> = {
  ADMIN: "Admin@12345",
  INSTRUCTOR: "Instructor@123",
  STUDENT: "Student@123",
};

export async function saveUserAction(input: unknown): Promise<ActionResult & { tempPassword?: string }> {
  const admin = await requireAdmin();
  const p = userSchema.safeParse(input);
  if (!p.success) return { ok: false, message: p.error.issues[0]?.message };
  const d = p.data;

  if (d.id) {
    const [existing] = await db.select().from(users).where(eq(users.id, d.id)).limit(1);
    if (!existing) return { ok: false, message: "User not found." };
    await db.update(users).set({
      name: d.name, email: d.email.toLowerCase(), role: d.role,
      title: d.title || null, phone: d.phone || null, updatedAt: new Date(),
    }).where(eq(users.id, d.id));

    if (d.role === "STUDENT" && d.rollNo) {
      const [prof] = await db.select().from(studentProfiles).where(eq(studentProfiles.userId, d.id)).limit(1);
      const payload = {
        rollNo: d.rollNo, programId: d.programId ?? null, batchId: d.batchId ?? null,
        currentStudyYear: d.currentStudyYear ?? 1,
      };
      if (prof) await db.update(studentProfiles).set(payload).where(eq(studentProfiles.userId, d.id));
      else await db.insert(studentProfiles).values({ userId: d.id, ...payload });
    }
    if (d.role === "INSTRUCTOR" && d.employeeNo) {
      const [prof] = await db.select().from(teacherProfiles).where(eq(teacherProfiles.userId, d.id)).limit(1);
      const payload = { employeeNo: d.employeeNo, departmentId: d.departmentId ?? null, designation: d.designation || "Lecturer" };
      if (prof) await db.update(teacherProfiles).set(payload).where(eq(teacherProfiles.userId, d.id));
      else await db.insert(teacherProfiles).values({ userId: d.id, ...payload });
    }
    await audit(admin, "UPDATE_USER", "USER", d.id, { name: d.name, role: d.role });
    revalidatePath("/users");
    return { ok: true, message: "User updated." };
  }

  // Create with temporary password; user must change on first login
  const tempPassword = DEFAULT_PASSWORDS[d.role];
  try {
    const [u] = await db.insert(users).values({
      name: d.name,
      email: d.email.toLowerCase(),
      role: d.role,
      title: d.title || null,
      phone: d.phone || null,
      passwordHash: await hashPassword(tempPassword),
      mustChangePassword: true, // administrator-created accounts must set a personal password on first login
      status: "ACTIVE",
    }).returning();

    if (d.role === "STUDENT") {
      await db.insert(studentProfiles).values({
        userId: u.id,
        rollNo: d.rollNo || `STU-${u.id}`,
        programId: d.programId ?? null,
        batchId: d.batchId ?? null,
        currentStudyYear: d.currentStudyYear ?? 1,
      });
    } else if (d.role === "INSTRUCTOR") {
      await db.insert(teacherProfiles).values({
        userId: u.id,
        employeeNo: d.employeeNo || `FAC-${u.id}`,
        departmentId: d.departmentId ?? null,
        designation: d.designation || "Lecturer",
      });
    }
    await audit(admin, "CREATE_USER", "USER", u.id, { name: d.name, role: d.role });
    revalidatePath("/users");
    return { ok: true, message: `Account created. Temporary password: ${tempPassword}`, tempPassword };
  } catch (e: any) {
    if (String(e?.message).includes("duplicate")) return { ok: false, message: "A user with this email already exists." };
    return { ok: false, message: "Could not create user." };
  }
}

export async function setUserStatusAction(id: number, status: "ACTIVE" | "INACTIVE"): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (id === admin.id && status === "INACTIVE") return { ok: false, message: "You cannot deactivate your own account." };
  await db.update(users).set({ status, updatedAt: new Date() }).where(eq(users.id, id));
  await audit(admin, status === "ACTIVE" ? "ACTIVATE_USER" : "DEACTIVATE_USER", "USER", id);
  revalidatePath("/users");
  return { ok: true, message: status === "ACTIVE" ? "Account activated." : "Account deactivated." };
}

export async function resetPasswordAction(id: number): Promise<ActionResult & { tempPassword?: string }> {
  const admin = await requireAdmin();
  const [u] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  if (!u) return { ok: false, message: "User not found." };
  const temp = DEFAULT_PASSWORDS[u.role] ?? "UniSphere@123";
  await db.update(users).set({ passwordHash: await hashPassword(temp), mustChangePassword: true, updatedAt: new Date() }).where(eq(users.id, id));
  await audit(admin, "RESET_PASSWORD", "USER", id);
  return { ok: true, message: `Password reset. Temporary password: ${temp}`, tempPassword: temp };
}

/* ===================== Offerings & allocation ======================= */
const offeringSchema = z.object({
  id: z.coerce.number().optional(),
  courseId: z.coerce.number(),
  academicYearId: z.coerce.number(),
  programId: z.coerce.number().optional(),
  batchId: z.coerce.number().optional(),
  section: str.max(12),
  room: z.string().optional().default(""),
  scheduleLabel: z.string().optional().default(""),
  status: z.enum(["DRAFT", "ACTIVE", "COMPLETED"]).default("ACTIVE"),
});

export async function saveOfferingAction(input: unknown): Promise<ActionResult> {
  const admin = await requireAdmin();
  const p = offeringSchema.safeParse(input);
  if (!p.success) return { ok: false, message: p.error.issues[0]?.message };
  const d = p.data;
  try {
    if (d.id) {
      await db.update(courseOfferings).set({ ...d, room: d.room || null, scheduleLabel: d.scheduleLabel || null, programId: d.programId || null, batchId: d.batchId || null }).where(eq(courseOfferings.id, d.id));
      await audit(admin, "UPDATE", "COURSE_OFFERING", d.id, { section: d.section });
    } else {
      const [row] = await db.insert(courseOfferings).values({
        ...d, room: d.room || null, scheduleLabel: d.scheduleLabel || null,
        programId: d.programId || null, batchId: d.batchId || null,
      }).returning();
      await audit(admin, "CREATE", "COURSE_OFFERING", row.id, { section: d.section, courseId: d.courseId });
      revalidatePath("/allocation");
      return { ok: true, message: "Course offering created. Now allocate people.", };
    }
    revalidatePath("/allocation");
    revalidatePath("/courses");
    return { ok: true, message: "Offering saved." };
  } catch (e: any) {
    if (String(e?.message).includes("duplicate")) return { ok: false, message: "This section already exists for the selected course / year / batch." };
    return { ok: false, message: "Could not save offering." };
  }
}

const assignSchema = z.object({
  offeringId: z.coerce.number(),
  userId: z.coerce.number(),
  type: z.enum(["LEARNER", "INSTRUCTOR", "TEACHING_ASSISTANT"]),
});

/**
 * Central assignment entry point. Admins may assign any type;
 * instructors of the offering may add LEARNERs and TAs.
 */
export async function assignMemberAction(input: unknown): Promise<ActionResult> {
  const actor = await getCurrentUser();
  if (!actor) return { ok: false, message: "Not authenticated." };
  const p = assignSchema.safeParse(input);
  if (!p.success) return { ok: false, message: p.error.issues[0]?.message };
  const { offeringId, userId, type } = p.data;

  if (actor.role !== "ADMIN") {
    const { getCourseRole } = await import("@/lib/rbac");
    const role = await getCourseRole(actor.id, offeringId);
    if (role !== "INSTRUCTOR") return { ok: false, message: "Only the instructor or an administrator can allocate members." };
    if (type === "INSTRUCTOR") return { ok: false, message: "Only an administrator can assign instructors." };
  }

  // Reactivate an inactive row if the same (offering,user,type) existed
  const [existing] = await db.select().from(courseAssignments)
    .where(and(eq(courseAssignments.offeringId, offeringId), eq(courseAssignments.userId, userId), eq(courseAssignments.type, type)))
    .limit(1);
  if (existing) {
    if (existing.status === "ACTIVE") return { ok: false, message: "This assignment already exists." };
    await db.update(courseAssignments).set({ status: "ACTIVE", removedAt: null, assignedById: actor.id, assignedAt: new Date() }).where(eq(courseAssignments.id, existing.id));
  } else {
    await db.insert(courseAssignments).values({ offeringId, userId, type, assignedById: actor.id, status: "ACTIVE" });
  }
  await audit(actor, "ALLOCATE", "COURSE_ASSIGNMENT", offeringId, { userId, type });
  revalidatePath("/allocation");
  revalidatePath(`/courses/${offeringId}`);
  revalidatePath("/courses");
  return { ok: true, message: "Member allocated." };
}

/** Deactivate (never hard-delete) an assignment after hierarchy check. */
export async function removeAssignmentAction(assignmentId: number): Promise<ActionResult> {
  const actor = await getCurrentUser();
  if (!actor) return { ok: false, message: "Not authenticated." };
  const [row] = await db.select().from(courseAssignments).where(eq(courseAssignments.id, assignmentId)).limit(1);
  if (!row) return { ok: false, message: "Assignment not found." };

  const check = await canRemoveAssignment(actor, row.offeringId, row.type);
  if (!check.allowed) return { ok: false, message: check.reason ?? "Not allowed." };

  await db.update(courseAssignments).set({ status: "INACTIVE", removedAt: new Date() }).where(eq(courseAssignments.id, assignmentId));
  await audit(actor, "REMOVE_ASSIGNMENT", "COURSE_ASSIGNMENT", assignmentId, {
    offeringId: row.offeringId, userId: row.userId, type: row.type,
  });
  revalidatePath("/allocation");
  revalidatePath(`/courses/${row.offeringId}`);
  revalidatePath("/courses");
  return { ok: true, message: "Member removed. Academic history is preserved." };
}
