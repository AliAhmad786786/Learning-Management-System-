"use client";

import * as React from "react";
import { useActionState } from "react";
import { UserRound, Lock, ShieldCheck, GraduationCap, Briefcase, CheckCircle2, AlertCircle } from "lucide-react";
import { Card, Button, Field, Input, Avatar, Badge, Alert } from "@/components/ui";
import { updateProfileAction, changePasswordAction, type FormResult } from "@/app/actions/auth";
import type { SafeUser } from "@/lib/auth";

type ProfileInfo = {
  phone: string | null; title: string | null;
  rollNo: string | null; programName: string | null; batchName: string | null; currentStudyYear: number | null; gpa: string | null;
  employeeNo: string | null; designation: string | null; departmentName: string | null;
} | null;

export default function SettingsClient({ user, profile }: { user: SafeUser; profile: ProfileInfo }) {
  const [profileState, profileAction, profilePending] = useActionState<FormResult, FormData>(updateProfileAction, null);
  const [pwState, pwAction, pwPending] = useActionState<FormResult, FormData>(changePasswordAction, null);

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[340px_1fr] lg:gap-6">
      {/* Identity card */}
      <Card className="anim-fade-up h-fit overflow-hidden">
        <div className="h-20 bg-gradient-to-r from-brand-600 to-violet-600" />
        <div className="-mt-10 flex flex-col items-center px-6 pb-7 text-center">
          <Avatar name={user.name} color={user.avatarColor} size={84} className="ring-4 ring-white" />
          <h2 className="mt-3 font-display text-xl font-bold text-ink">{user.title ? `${user.title} ` : ""}{user.name}</h2>
          <p className="mt-0.5 break-all text-[13px] text-muted">{user.email}</p>
          <Badge tone="brand" className="mt-3">
            <ShieldCheck className="h-3 w-3" />
            {user.role === "ADMIN" ? "Administrator" : user.role === "INSTRUCTOR" ? "Faculty Instructor" : "Student"}
          </Badge>
          <div className="mt-6 w-full space-y-2.5 border-t border-line/70 pt-5 text-left">
            {user.role === "STUDENT" && profile && (
              <>
                <InfoRow icon={GraduationCap} label="Roll number" value={profile.rollNo ?? "—"} />
                <InfoRow icon={GraduationCap} label="Program" value={profile.programName ?? "—"} />
                <InfoRow icon={GraduationCap} label="Batch" value={profile.batchName ?? "—"} />
                <InfoRow icon={GraduationCap} label="Study year" value={profile.currentStudyYear ? `Year ${profile.currentStudyYear}` : "—"} />
                <InfoRow icon={CheckCircle2} label="Cumulative GPA" value={profile.gpa ? Number(profile.gpa).toFixed(2) : "—"} />
              </>
            )}
            {user.role === "INSTRUCTOR" && profile && (
              <>
                <InfoRow icon={Briefcase} label="Employee no." value={profile.employeeNo ?? "—"} />
                <InfoRow icon={Briefcase} label="Department" value={profile.departmentName ?? "—"} />
                <InfoRow icon={Briefcase} label="Designation" value={profile.designation ?? "—"} />
              </>
            )}
            {user.role === "ADMIN" && <InfoRow icon={ShieldCheck} label="Access" value="University-wide" />}
          </div>
        </div>
      </Card>

      <div className="space-y-5 lg:space-y-6">
        {/* Profile */}
        <Card className="anim-fade-up p-6 sm:p-7">
          <h3 className="flex items-center gap-2.5 font-display text-lg font-bold text-ink"><UserRound className="h-5 w-5 text-brand-600" /> Profile information</h3>
          <form action={profileAction} className="mt-5 space-y-4">
            {profileState?.message && <Alert tone={profileState.ok ? "success" : "error"}>{profileState.message}</Alert>}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Full name" required><Input name="name" defaultValue={user.name} required /></Field>
              <Field label="University email"><Input value={user.email} disabled /></Field>
              <Field label="Phone"><Input name="phone" defaultValue={user.phone ?? profile?.phone ?? ""} placeholder="+92 300 0000000" /></Field>
              <Field label="Role"><Input value={user.role} disabled /></Field>
            </div>
            <Button type="submit" loading={profilePending}>Save profile</Button>
          </form>
        </Card>

        {/* Security */}
        <Card className="anim-fade-up p-6 sm:p-7">
          <h3 className="flex items-center gap-2.5 font-display text-lg font-bold text-ink"><Lock className="h-5 w-5 text-brand-600" /> Change password</h3>
          <p className="mt-1 text-[13px] text-muted">Use at least 8 characters with a mix of letters and numbers.</p>
          <form action={pwAction} className="mt-5 space-y-4">
            {pwState?.message && <Alert tone={pwState.ok ? "success" : "error"}>{pwState.message}</Alert>}
            <Field label="Current password" required><Input name="current" type="password" required autoComplete="current-password" /></Field>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="New password" required><Input name="next" type="password" required minLength={8} autoComplete="new-password" /></Field>
              <Field label="Confirm new password" required><Input name="confirm" type="password" required minLength={8} autoComplete="new-password" /></Field>
            </div>
            <Button type="submit" variant="dark" loading={pwPending}><Lock className="h-4 w-4" /> Update password</Button>
          </form>
        </Card>

        <Card className="anim-fade-up flex items-start gap-3 p-6">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
          <p className="text-[13px] leading-relaxed text-muted">
            UniSphere accounts are created and controlled by the university administrator. If you believe your role,
            program, batch or course allocations are incorrect, contact the administration office. All academic
            changes are recorded in the audit log.
          </p>
        </Card>
      </div>
    </div>
  );
}

function InfoRow({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><Icon className="h-4.5 w-4.5 h-5 w-5" /></span>
      <div className="min-w-0">
        <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">{label}</p>
        <p className="truncate text-[13.5px] font-bold text-ink">{value}</p>
      </div>
    </div>
  );
}
