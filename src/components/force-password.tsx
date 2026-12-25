"use client";

import * as React from "react";
import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { Lock, ShieldCheck } from "lucide-react";
import { Logo, Button, Field, Input, Alert } from "@/components/ui";
import { changePasswordAction, type FormResult } from "@/app/actions/auth";

/** Blocking gate shown when an account has mustChangePassword = true
 *  (new administrator-created accounts or reset credentials). */
export default function ForcePasswordGate({ email }: { email: string }) {
  const [state, formAction, pending] = useActionState<FormResult, FormData>(changePasswordAction, null);
  const router = useRouter();

  React.useEffect(() => {
    if (state?.ok) {
      const t = setTimeout(() => router.refresh(), 900);
      return () => clearTimeout(t);
    }
  }, [state, router]);

  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-canvas px-4 py-10">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="us-blob -left-32 -top-32 h-[380px] w-[380px] bg-brand-300/40" />
        <div className="us-blob -bottom-40 -right-24 h-[420px] w-[420px] bg-violet-300/30" />
      </div>
      <div className="anim-scale-in relative w-full max-w-md">
        <div className="mb-6 flex justify-center">
          <Logo size="lg" />
        </div>
        <form action={formAction} className="us-card space-y-4 p-7 sm:p-8">
          <span className="flex h-13 w-13 h-14 w-14 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-[0_12px_26px_-10px_rgba(109,59,238,0.8)]">
            <Lock className="h-7 w-7" />
          </span>
          <div>
            <h1 className="font-display text-[22px] font-bold tracking-tight text-ink">Set your password</h1>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">
              This account uses a temporary password. Choose a personal password (at least 8 characters) to continue to UniSphere.
            </p>
          </div>
          {state?.message && <Alert tone={state.ok ? "success" : "error"}>{state.message}</Alert>}
          <Field label="Current / temporary password" required>
            <Input name="current" type="password" required autoComplete="current-password" placeholder="Enter the temporary password" />
          </Field>
          <Field label="New password" required>
            <Input name="next" type="password" required minLength={8} autoComplete="new-password" placeholder="At least 8 characters" />
          </Field>
          <Field label="Confirm new password" required>
            <Input name="confirm" type="password" required minLength={8} autoComplete="new-password" placeholder="Repeat the new password" />
          </Field>
          <Button type="submit" size="lg" className="w-full" loading={pending}>
            <ShieldCheck className="h-5 w-5" /> Set password &amp; continue
          </Button>
          <p className="truncate text-center text-[12px] font-semibold text-slate-400">{email}</p>
        </form>
      </div>
    </main>
  );
}
