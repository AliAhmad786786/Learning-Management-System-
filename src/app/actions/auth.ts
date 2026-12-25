"use server";

import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import {
  createSession,
  destroySession,
  verifyPassword,
  hashPassword,
  getCurrentUser,
} from "@/lib/auth";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

export type FormResult = { ok: boolean; message?: string } | null;

const loginSchema = z.object({
  email: z.string().email("Enter a valid university email."),
  password: z.string().min(6, "Password must be at least 6 characters."),
});

export async function loginAction(
  _prev: FormResult,
  formData: FormData
): Promise<FormResult> {
  const parsed = loginSchema.safeParse({
    email: String(formData.get("email") ?? "").trim().toLowerCase(),
    password: String(formData.get("password") ?? ""),
  });
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid input." };
  }
  const { email, password } = parsed.data;
  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (!user) return { ok: false, message: "Invalid email or password." };
  if (user.status === "INACTIVE")
    return { ok: false, message: "This account is deactivated. Contact the administrator." };

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) return { ok: false, message: "Invalid email or password." };

  await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id));
  await createSession(user.id);
  redirect("/dashboard");
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/login");
}

const passwordSchema = z
  .object({
    current: z.string().min(1, "Enter your current password."),
    next: z.string().min(8, "New password must be at least 8 characters."),
    confirm: z.string(),
  })
  .refine((d) => d.next === d.confirm, {
    message: "New passwords do not match.",
    path: ["confirm"],
  });

export async function changePasswordAction(
  _prev: FormResult,
  formData: FormData
): Promise<FormResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Not authenticated." };
  const parsed = passwordSchema.safeParse({
    current: String(formData.get("current") ?? ""),
    next: String(formData.get("next") ?? ""),
    confirm: String(formData.get("confirm") ?? ""),
  });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message };

  const [row] = await db.select().from(users).where(eq(users.id, user.id)).limit(1);
  if (!row || !(await verifyPassword(parsed.data.current, row.passwordHash)))
    return { ok: false, message: "Your current password is incorrect." };

  await db
    .update(users)
    .set({ passwordHash: await hashPassword(parsed.data.next), mustChangePassword: false, updatedAt: new Date() })
    .where(eq(users.id, user.id));
  revalidatePath("/settings");
  return { ok: true, message: "Password updated successfully." };
}

export async function updateProfileAction(
  _prev: FormResult,
  formData: FormData
): Promise<FormResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Not authenticated." };
  const name = String(formData.get("name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  if (name.length < 2) return { ok: false, message: "Please enter your full name." };
  await db.update(users).set({ name, phone: phone || null, updatedAt: new Date() }).where(eq(users.id, user.id));
  revalidatePath("/settings");
  revalidatePath("/dashboard");
  return { ok: true, message: "Profile saved." };
}
