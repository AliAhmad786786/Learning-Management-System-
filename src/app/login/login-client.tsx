"use client";

import * as React from "react";
import { useActionState } from "react";
import { GraduationCap, Mail, Lock, Eye, EyeOff, ShieldCheck, BookOpen, UserCog, ArrowRight, Sparkles } from "lucide-react";
import { loginAction, type FormResult } from "@/app/actions/auth";
import { Logo, Alert } from "@/components/ui";

const demos = [
  { label: "Administrator", email: "admin@unisphere.edu", password: "Admin@12345", icon: ShieldCheck, tone: "bg-ink text-white" },
  { label: "Instructor", email: "ahmed.khan@unisphere.edu", password: "Instructor@123", icon: BookOpen, tone: "bg-brand-600 text-white" },
  { label: "Student + TA", email: "ali.khan@student.unisphere.edu", password: "Student@123", icon: UserCog, tone: "bg-emerald-500 text-white" },
];

export default function LoginClient() {
  const [state, formAction, pending] = useActionState<FormResult, FormData>(loginAction, null);
  const [showPw, setShowPw] = React.useState(false);
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");

  const fill = (d: (typeof demos)[number]) => {
    setEmail(d.email);
    setPassword(d.password);
  };

  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-canvas px-4 py-10 sm:px-6">
      {/* Decorative background */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="us-blob -left-32 -top-32 h-[420px] w-[420px] bg-brand-300/40" />
        <div className="us-blob -bottom-40 -right-24 h-[460px] w-[460px] bg-violet-300/30" />
        <div className="us-blob left-1/2 top-1/3 h-[300px] w-[300px] bg-blue-200/30" />
        <div
          className="absolute inset-0 opacity-[0.5]"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(109,59,238,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(109,59,238,0.05) 1px, transparent 1px)",
            backgroundSize: "44px 44px",
            maskImage: "radial-gradient(ellipse 80% 70% at 50% 40%, black, transparent)",
            WebkitMaskImage: "radial-gradient(ellipse 80% 70% at 50% 40%, black, transparent)",
          }}
        />
      </div>

      <div className="anim-fade-up relative grid w-full max-w-5xl overflow-hidden rounded-[28px] border border-white/60 bg-white/80 shadow-pop backdrop-blur-xl lg:grid-cols-[1.05fr_1fr]">
        {/* Brand panel */}
        <section className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-brand-700 via-brand-600 to-violet-700 p-10 text-white lg:flex">
          <div
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                "radial-gradient(circle at 85% 15%, white 0, transparent 38%), radial-gradient(circle at 10% 90%, white 0, transparent 30%)",
            }}
          />
          <div className="relative">
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 backdrop-blur">
                <GraduationCap className="h-7 w-7" />
              </span>
              <span className="font-display text-2xl font-bold tracking-tight">UniSphere</span>
            </div>
            <h1 className="mt-14 font-display text-[40px] font-bold leading-[1.1] tracking-tight">
              One university.
              <br />
              One connected
              <br />
              <span className="text-brand-100">learning sphere.</span>
            </h1>
            <p className="mt-5 max-w-md text-[15px] leading-relaxed text-brand-100/90">
              Departments, programs, batches, courses, assignments, quizzes, attendance and grades —
              unified for administrators, faculty, teaching assistants and students.
            </p>
          </div>
          <div className="relative space-y-3">
            {[
              "University-wide academic hierarchy",
              "Dual Learning & Teaching workspaces for TAs",
              "Server-enforced roles and audit trail",
            ].map((t) => (
              <div key={t} className="flex items-center gap-3 text-sm font-medium text-white/90">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20">
                  <Sparkles className="h-3.5 w-3.5" />
                </span>
                {t}
              </div>
            ))}
          </div>
        </section>

        {/* Form panel */}
        <section className="p-7 sm:p-10">
          <div className="mb-7 lg:hidden">
            <Logo size="md" />
          </div>
          <h2 className="font-display text-[26px] font-bold tracking-tight text-ink">Welcome back</h2>
          <p className="mt-1.5 text-sm text-muted">Sign in with your university account to continue.</p>

          <form action={formAction} className="mt-7 space-y-4">
            {state?.message && <Alert tone="error">{state.message}</Alert>}
            <div>
              <label htmlFor="email" className="us-label">University email</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 h-5 w-5 -translate-y-1/2 text-slate-400" />
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  autoComplete="username"
                  placeholder="you@unisphere.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="us-input pl-11"
                />
              </div>
            </div>
            <div>
              <label htmlFor="password" className="us-label">Password</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                <input
                  id="password"
                  name="password"
                  type={showPw ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="us-input pl-11 pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition hover:text-ink"
                  aria-label={showPw ? "Hide password" : "Show password"}
                >
                  {showPw ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={pending}
              className="group flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-600 text-[15px] font-bold text-white shadow-[0_10px_24px_-8px_rgba(109,59,238,0.7)] transition-all hover:bg-brand-700 active:scale-[0.99] disabled:opacity-60"
            >
              {pending ? (
                <>
                  <span className="h-4.5 w-4.5 h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  Signing in…
                </>
              ) : (
                <>
                  Sign in to UniSphere
                  <ArrowRight className="h-4.5 w-4.5 h-5 w-5 transition-transform group-hover:translate-x-0.5" />
                </>
              )}
            </button>
          </form>

          <div className="my-6 flex items-center gap-3 text-[11px] font-bold uppercase tracking-widest text-slate-400">
            <span className="h-px flex-1 bg-line" />
            Quick demo access
            <span className="h-px flex-1 bg-line" />
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            {demos.map((d) => {
              const Icon = d.icon;
              return (
                <button
                  key={d.label}
                  type="button"
                  onClick={() => fill(d)}
                  className="group flex flex-col items-center gap-2 rounded-2xl border border-line bg-canvas px-2 py-3.5 text-center transition-all hover:-translate-y-0.5 hover:border-brand-300 hover:bg-brand-50/60 hover:shadow-card"
                >
                  <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${d.tone}`}>
                    <Icon className="h-4.5 w-4.5 h-5 w-5" />
                  </span>
                  <span className="text-[11.5px] font-bold leading-tight text-ink">{d.label}</span>
                </button>
              );
            })}
          </div>
          <p className="mt-6 text-center text-xs leading-relaxed text-slate-400">
            Accounts are created by the university administrator.
            <br className="sm:hidden" /> Demo credentials are pre-filled for exploration.
          </p>
        </section>
      </div>
    </main>
  );
}
