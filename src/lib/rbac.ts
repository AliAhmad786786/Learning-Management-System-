import { db } from "@/db";
import { courseAssignments, type CourseAssignmentRow } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import type { SafeUser } from "@/lib/auth";

export type CourseRole = "INSTRUCTOR" | "TA" | "LEARNER" | null;

/** Active assignment rows for a user (single source of truth). */
export async function getActiveAssignments(userId: number): Promise<CourseAssignmentRow[]> {
  return db
    .select()
    .from(courseAssignments)
    .where(
      and(eq(courseAssignments.userId, userId), eq(courseAssignments.status, "ACTIVE"))
    );
}

/** Effective role of a user inside one course offering. Highest authority wins. */
export async function getCourseRole(userId: number, offeringId: number): Promise<CourseRole> {
  const rows = await db
    .select()
    .from(courseAssignments)
    .where(
      and(
        eq(courseAssignments.userId, userId),
        eq(courseAssignments.offeringId, offeringId),
        eq(courseAssignments.status, "ACTIVE")
      )
    );
  if (rows.some((r) => r.type === "INSTRUCTOR")) return "INSTRUCTOR";
  if (rows.some((r) => r.type === "TEACHING_ASSISTANT")) return "TA";
  if (rows.some((r) => r.type === "LEARNER")) return "LEARNER";
  return null;
}

export function isTeachingRole(role: CourseRole): role is "INSTRUCTOR" | "TA" {
  return role === "INSTRUCTOR" || role === "TA";
}

/**
 * Backend enforcement for removing a course member.
 * - ADMIN: may deactivate any assignment.
 * - INSTRUCTOR of the offering: may remove LEARNERs and TAs, never another INSTRUCTOR.
 * - TA of the offering: may remove LEARNERs only.
 */
export async function canRemoveAssignment(
  actor: SafeUser,
  offeringId: number,
  targetType: CourseAssignmentRow["type"]
): Promise<{ allowed: boolean; reason?: string }> {
  if (actor.role === "ADMIN") return { allowed: true };
  const role = await getCourseRole(actor.id, offeringId);
  if (role === "INSTRUCTOR") {
    if (targetType === "INSTRUCTOR")
      return { allowed: false, reason: "Only an administrator can remove an instructor." };
    return { allowed: true };
  }
  if (role === "TA") {
    if (targetType === "LEARNER") return { allowed: true };
    return { allowed: false, reason: "Teaching assistants cannot remove staff members." };
  }
  return { allowed: false, reason: "You do not manage this course." };
}

/** Teaching access guard used by every management server action. */
export async function assertCanTeach(
  actor: SafeUser,
  offeringId: number
): Promise<{ role: "INSTRUCTOR" | "TA" }> {
  if (actor.role === "ADMIN") return { role: "INSTRUCTOR" };
  const role = await getCourseRole(actor.id, offeringId);
  if (!isTeachingRole(role)) {
    throw new Error("Forbidden: you are not a teaching member of this course.");
  }
  return { role };
}

/** Learner access guard. */
export async function assertCanAccessCourse(
  actor: SafeUser,
  offeringId: number
): Promise<CourseRole> {
  if (actor.role === "ADMIN") return "INSTRUCTOR";
  const role = await getCourseRole(actor.id, offeringId);
  if (!role) throw new Error("Forbidden: you do not have access to this course.");
  return role;
}
