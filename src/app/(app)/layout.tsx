import type { ReactNode } from "react";
import { requireUser } from "@/lib/auth";
import { db } from "@/db";
import { courseAssignments } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import AppShell from "@/components/shell";
import ForcePasswordGate from "@/components/force-password";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();

  // First-login / reset-credential gate takes precedence over the shell.
  if (user.mustChangePassword) {
    return <ForcePasswordGate email={user.email} />;
  }

  const taRows = await db
    .select({ id: courseAssignments.id })
    .from(courseAssignments)
    .where(
      and(
        eq(courseAssignments.userId, user.id),
        eq(courseAssignments.type, "TEACHING_ASSISTANT"),
        eq(courseAssignments.status, "ACTIVE")
      )
    )
    .limit(1);
  const isTA = taRows.length > 0;

  return <AppShell user={user} isTA={isTA}>{children}</AppShell>;
}
