import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { users, type UserRow } from "@/db/schema";
import { eq } from "drizzle-orm";

export const SESSION_COOKIE = "unisphere_session";
const secret = new TextEncoder().encode(
  process.env.AUTH_SECRET ?? "unisphere-dev-secret-please-change-in-prod-0123456789"
);

export type SafeUser = Omit<UserRow, "passwordHash">;

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  try {
    return await bcrypt.compare(plain, hash);
  } catch {
    return false;
  }
}

export async function createSession(userId: number): Promise<void> {
  const token = await new SignJWT({ uid: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret);
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
}

export function toSafeUser(u: UserRow): SafeUser {
  const { passwordHash: _ph, ...safe } = u;
  return safe;
}

/** Returns the authenticated active user (with password hash stripped), or null. */
export async function getCurrentUser(): Promise<SafeUser | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret);
    const uid = Number(payload.uid);
    if (!Number.isFinite(uid)) return null;
    const [user] = await db.select().from(users).where(eq(users.id, uid)).limit(1);
    if (!user || user.status !== "ACTIVE") return null;
    return toSafeUser(user);
  } catch {
    return null;
  }
}

/** For use in server components / layouts. */
export async function requireUser(): Promise<SafeUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireRole(...roles: SafeUser["role"][]): Promise<SafeUser> {
  const user = await requireUser();
  if (!roles.includes(user.role)) redirect("/dashboard");
  return user;
}
