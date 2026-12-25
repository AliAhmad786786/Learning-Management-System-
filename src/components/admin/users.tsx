"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Plus, Search, Pencil, Trash2, UserPlus, ShieldCheck, BookOpen, GraduationCap,
  KeyRound, Ban, CheckCircle2, Mail,
} from "lucide-react";
import { Card, Badge, Button, Modal, Field, Input, Select, Avatar, ServerButton, useToast } from "@/components/ui";
import { saveUserAction, setUserStatusAction, resetPasswordAction } from "@/app/actions/admin";
import { cn } from "@/lib/utils";

type UserRow = {
  id: number; name: string; email: string; role: "ADMIN" | "INSTRUCTOR" | "STUDENT"; status: "ACTIVE" | "INACTIVE" | "PENDING_ACTIVATION";
  title: string | null; phone: string | null; avatarColor: string | null; lastLoginAt: Date | string | null; createdAt: Date | string;
  rollNo: string | null; programName: string | null; batchName: string | null; currentStudyYear: number | null; gpa: string | null;
  employeeNo: string | null; designation: string | null; departmentName: string | null;
};
type Prog = { id: number; name: string; code: string };
type Batch = { id: number; name: string; code: string; programId: number };
type Dept = { id: number; name: string; code: string };

const ROLE_TABS = [
  { key: "ALL", label: "All Users", icon: UserPlus },
  { key: "ADMIN", label: "Admins", icon: ShieldCheck },
  { key: "INSTRUCTOR", label: "Instructors", icon: BookOpen },
  { key: "STUDENT", label: "Students", icon: GraduationCap },
] as const;

export default function UsersManager({ users, programs, batches, departments, initialRole = "ALL", initialQ = "", autoNew }: {
  users: UserRow[]; programs: Prog[]; batches: Batch[]; departments: Dept[];
  initialRole?: string; initialQ?: string; autoNew?: boolean;
}) {
  const toast = useToast();
  const router = useRouter();
  const [role, setRole] = React.useState<string>(initialRole);
  const [q, setQ] = React.useState(initialQ);
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<UserRow | null>(null);
  const [tempCred, setTempCred] = React.useState<{ email: string; password: string } | null>(null);

  React.useEffect(() => { if (autoNew) { setEditing(null); setOpen(true); } }, [autoNew]);

  const counts = {
    ALL: users.length,
    ADMIN: users.filter((u) => u.role === "ADMIN").length,
    INSTRUCTOR: users.filter((u) => u.role === "INSTRUCTOR").length,
    STUDENT: users.filter((u) => u.role === "STUDENT").length,
  };
  const filtered = users.filter((u) => {
    if (role !== "ALL" && u.role !== role) return false;
    if (q.trim()) {
      const n = q.toLowerCase();
      return [u.name, u.email, u.rollNo, u.employeeNo, u.departmentName, u.programName, u.batchName].filter(Boolean).some((v) => String(v).toLowerCase().includes(n));
    }
    return true;
  });

  const reset = async (u: UserRow) => {
    const res = await resetPasswordAction(u.id);
    toast(res.ok ? "success" : "error", res.message ?? "");
    if (res.ok && res.tempPassword) setTempCred({ email: u.email, password: res.tempPassword });
  };

  return (
    <div className="space-y-5">
      <Card className="anim-fade-up flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:p-5">
        <div className="flex flex-wrap gap-1.5 rounded-2xl bg-slate-100 p-1.5">
          {ROLE_TABS.map((t) => (
            <button key={t.key} onClick={() => setRole(t.key)}
              className={cn("flex items-center gap-1.5 rounded-xl px-3 py-2 text-[13px] font-bold transition", role === t.key ? "bg-white text-brand-700 shadow-card" : "text-muted hover:text-ink")}>
              <t.icon className="h-4 w-4" /> {t.label}
              <span className={cn("rounded-full px-1.5 text-[10.5px]", role === t.key ? "bg-brand-100 text-brand-700" : "bg-slate-200 text-slate-500")}>{counts[t.key]}</span>
            </button>
          ))}
        </div>
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
          <Input className="pl-11" placeholder="Search name, email, roll or employee no…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <Button onClick={() => { setEditing(null); setOpen(true); }}><Plus className="h-4 w-4" /> Add User</Button>
      </Card>

      {/* Desktop table */}
      <Card className="anim-fade-up hidden overflow-hidden md:block">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px]">
            <thead className="bg-canvas/70">
              <tr>
                <th className="us-th">User</th><th className="us-th">Role</th><th className="us-th">Academic / Faculty Info</th>
                <th className="us-th">Status</th><th className="us-th">Last Login</th><th className="us-th text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/70">
              {filtered.map((u) => (
                <tr key={u.id} className="transition hover:bg-brand-50/30">
                  <td className="us-td">
                    <div className="flex items-center gap-3">
                      <Avatar name={u.name} color={u.avatarColor} size={40} />
                      <div className="min-w-0">
                        <p className="truncate font-bold text-ink">{u.title ? `${u.title} ` : ""}{u.name}</p>
                        <p className="flex items-center gap-1 truncate text-[12px] text-muted"><Mail className="h-3 w-3" /> {u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="us-td"><RoleBadge role={u.role} /></td>
                  <td className="us-td">
                    {u.role === "STUDENT" ? (
                      <div><p className="text-[13px] font-bold text-ink">{u.rollNo ?? "—"}</p><p className="text-[12px] text-muted">{u.programName ?? "No program"}{u.batchName ? ` · ${u.batchName}` : ""}{u.currentStudyYear ? ` · Y${u.currentStudyYear}` : ""}</p></div>
                    ) : u.role === "INSTRUCTOR" ? (
                      <div><p className="text-[13px] font-bold text-ink">{u.employeeNo ?? "—"} · {u.designation ?? "Faculty"}</p><p className="text-[12px] text-muted">{u.departmentName ?? "No department"}</p></div>
                    ) : <span className="text-[13px] font-semibold text-muted">University-wide</span>}
                  </td>
                  <td className="us-td"><Badge tone={u.status === "ACTIVE" ? "green" : u.status === "PENDING_ACTIVATION" ? "amber" : "red"} dot>{u.status.replace("_", " ")}</Badge></td>
                  <td className="us-td text-[12.5px] font-semibold text-muted">{u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "Never"}</td>
                  <td className="us-td">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="iconSm" onClick={() => { setEditing(u); setOpen(true); }} aria-label="Edit user"><Pencil className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="iconSm" onClick={() => reset(u)} aria-label="Reset password"><KeyRound className="h-4 w-4 text-amber-500" /></Button>
                      <ServerButton variant="ghost" size="iconSm" confirm title={u.status === "ACTIVE" ? `Deactivate ${u.name}?` : `Activate ${u.name}?`}
                        message={u.status === "ACTIVE" ? "They will immediately lose access until reactivated." : "The account will become active again."}
                        action={setUserStatusAction.bind(null, u.id, u.status === "ACTIVE" ? "INACTIVE" : "ACTIVE")}>
                        {u.status === "ACTIVE" ? <Ban className="h-4 w-4 text-red-500" /> : <CheckCircle2 className="h-4 w-4 text-emerald-500" />}
                      </ServerButton>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && <p className="px-6 py-14 text-center text-sm text-muted">No users match your filters.</p>}
      </Card>

      {/* Mobile cards */}
      <div className="space-y-3 md:hidden">
        {filtered.map((u) => (
          <Card key={u.id} className="anim-fade-up p-4">
            <div className="flex items-start gap-3">
              <Avatar name={u.name} color={u.avatarColor} size={46} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-bold text-ink">{u.name}</p>
                <p className="truncate text-[12px] text-muted">{u.email}</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <RoleBadge role={u.role} />
                  <Badge tone={u.status === "ACTIVE" ? "green" : "red"}>{u.status}</Badge>
                </div>
                <p className="mt-1.5 text-[12px] font-semibold text-muted">
                  {u.role === "STUDENT" ? `${u.rollNo ?? ""} · ${u.programName ?? ""} ${u.batchName ? `· ${u.batchName}` : ""}` : u.role === "INSTRUCTOR" ? `${u.employeeNo ?? ""} · ${u.departmentName ?? ""}` : "University-wide"}
                </p>
              </div>
            </div>
            <div className="mt-3 flex gap-2 border-t border-line/70 pt-3">
              <Button variant="outline" size="sm" className="flex-1" onClick={() => { setEditing(u); setOpen(true); }}><Pencil className="h-3.5 w-3.5" /> Edit</Button>
              <Button variant="outline" size="sm" onClick={() => reset(u)}><KeyRound className="h-3.5 w-3.5 text-amber-500" /></Button>
              <ServerButton variant="outline" size="sm" confirm title={`Change status for ${u.name}?`} action={setUserStatusAction.bind(null, u.id, u.status === "ACTIVE" ? "INACTIVE" : "ACTIVE")}>
                {u.status === "ACTIVE" ? <Ban className="h-3.5 w-3.5 text-red-500" /> : <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />}
              </ServerButton>
            </div>
          </Card>
        ))}
        {filtered.length === 0 && <Card className="p-10 text-center text-sm text-muted">No users match your filters.</Card>}
      </div>

      <UserModal open={open} onClose={() => setOpen(false)} editing={editing} programs={programs} batches={batches} departments={departments}
        onDone={(cred) => { setOpen(false); router.refresh(); if (cred) setTempCred(cred); }} />

      <Modal open={!!tempCred} onClose={() => setTempCred(null)} title="Temporary credentials" size="sm"
        footer={<Button onClick={() => setTempCred(null)}>Done</Button>}>
        <div className="space-y-3">
          <p className="text-[13.5px] text-muted">Share these securely with the user. They can change their password in Settings.</p>
          <div className="rounded-2xl bg-canvas p-4 font-mono text-[13px]">
            <p><span className="text-muted">Email:</span> <span className="font-bold text-ink">{tempCred?.email}</span></p>
            <p className="mt-1"><span className="text-muted">Password:</span> <span className="font-bold text-brand-700">{tempCred?.password}</span></p>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function RoleBadge({ role }: { role: UserRow["role"] }) {
  if (role === "ADMIN") return <Badge tone="slate"><ShieldCheck className="h-3 w-3" /> Admin</Badge>;
  if (role === "INSTRUCTOR") return <Badge tone="blue"><BookOpen className="h-3 w-3" /> Instructor</Badge>;
  return <Badge tone="brand"><GraduationCap className="h-3 w-3" /> Student</Badge>;
}

function UserModal({ open, onClose, editing, programs, batches, departments, onDone }: {
  open: boolean; onClose: () => void; editing: UserRow | null; programs: Prog[]; batches: Batch[]; departments: Dept[];
  onDone: (cred?: { email: string; password: string }) => void;
}) {
  const toast = useToast();
  const [pending, startTransition] = React.useTransition();
  const [role, setRole] = React.useState<UserRow["role"]>("STUDENT");
  const [programId, setProgramId] = React.useState<number | "">("");

  React.useEffect(() => {
    if (open) {
      setRole(editing?.role ?? "STUDENT");
      setProgramId(programs.find((p) => p.name === editing?.programName)?.id ?? "");
    }
  }, [open, editing, programs]);

  const batchOptions = batches.filter((b) => !programId || b.programId === Number(programId));

  const submit = () => {
    const payload = {
      id: editing?.id,
      name: (document.getElementById("u-name") as HTMLInputElement).value,
      email: (document.getElementById("u-email") as HTMLInputElement).value,
      role,
      title: (document.getElementById("u-title") as HTMLInputElement).value,
      phone: (document.getElementById("u-phone") as HTMLInputElement).value,
      rollNo: (document.getElementById("u-roll") as HTMLInputElement | null)?.value,
      programId: role === "STUDENT" ? Number((document.getElementById("u-program") as HTMLSelectElement).value) || undefined : undefined,
      batchId: role === "STUDENT" ? Number((document.getElementById("u-batch") as HTMLSelectElement).value) || undefined : undefined,
      currentStudyYear: role === "STUDENT" ? Number((document.getElementById("u-year") as HTMLInputElement).value) || 1 : undefined,
      employeeNo: (document.getElementById("u-emp") as HTMLInputElement | null)?.value,
      departmentId: role === "INSTRUCTOR" ? Number((document.getElementById("u-dept") as HTMLSelectElement).value) || undefined : undefined,
      designation: (document.getElementById("u-desig") as HTMLInputElement | null)?.value,
    };
    startTransition(async () => {
      const res = await saveUserAction(payload);
      toast(res.ok ? "success" : "error", res.message ?? "");
      if (res.ok) onDone(res.tempPassword ? { email: payload.email, password: res.tempPassword } : undefined);
    });
  };

  return (
    <Modal open={open} onClose={onClose} size="lg" title={editing ? `Edit ${editing.name}` : "Create university account"}
      subtitle={editing ? "Update identity, role and profile." : "Accounts are administrator-controlled. A role-based temporary password is generated."}
      footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button loading={pending} onClick={submit}>{editing ? "Save changes" : "Create account"}</Button></>}>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1.5 sm:grid-cols-3">
          {(["STUDENT", "INSTRUCTOR", "ADMIN"] as const).map((r) => (
            <button key={r} type="button" onClick={() => setRole(r)}
              className={cn("rounded-xl px-3 py-2.5 text-[13px] font-bold capitalize transition", role === r ? "bg-white text-brand-700 shadow-card" : "text-muted hover:text-ink")}>
              {r.toLowerCase()}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Full name" required><Input id="u-name" defaultValue={editing?.name} placeholder="e.g. Sarah Ahmed" /></Field>
          <Field label="University email" required><Input id="u-email" type="email" defaultValue={editing?.email} placeholder="name@unisphere.edu" /></Field>
          <Field label="Title (optional)"><Input id="u-title" defaultValue={editing?.title ?? ""} placeholder="Dr. / Prof." /></Field>
          <Field label="Phone (optional)"><Input id="u-phone" defaultValue={editing?.phone ?? ""} placeholder="+92 …" /></Field>
        </div>

        {role === "STUDENT" && (
          <div className="anim-fade-up grid grid-cols-1 gap-4 rounded-2xl border border-brand-100 bg-brand-50/40 p-4 sm:grid-cols-2">
            <Field label="Roll number"><Input id="u-roll" defaultValue={editing?.rollNo ?? ""} placeholder="CS-2026-099" /></Field>
            <Field label="Current study year"><Input id="u-year" type="number" min={1} max={8} defaultValue={editing?.currentStudyYear ?? 1} /></Field>
            <Field label="Degree program">
              <Select id="u-program" value={programId} onChange={(e) => setProgramId(e.target.value ? Number(e.target.value) : "")}>
                <option value="">Select program…</option>
                {programs.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.code})</option>)}
              </Select>
            </Field>
            <Field label="Admission batch">
              <Select id="u-batch" defaultValue={batches.find((b) => b.name === editing?.batchName)?.id ?? ""}>
                <option value="">Select batch…</option>
                {batchOptions.map((b) => <option key={b.id} value={b.id}>{b.name} · {b.code}</option>)}
              </Select>
            </Field>
          </div>
        )}
        {role === "INSTRUCTOR" && (
          <div className="anim-fade-up grid grid-cols-1 gap-4 rounded-2xl border border-blue-100 bg-blue-50/40 p-4 sm:grid-cols-2">
            <Field label="Employee number"><Input id="u-emp" defaultValue={editing?.employeeNo ?? ""} placeholder="FAC-CMP-099" /></Field>
            <Field label="Designation"><Input id="u-desig" defaultValue={editing?.designation ?? "Lecturer"} placeholder="Assistant Professor" /></Field>
            <Field label="Department" className="sm:col-span-2">
              <Select id="u-dept" defaultValue={departments.find((d) => d.name === editing?.departmentName)?.id ?? departments[0]?.id}>
                {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </Select>
            </Field>
          </div>
        )}
        {role === "ADMIN" && (
          <div className="rounded-2xl border border-line bg-canvas p-4 text-[13px] font-semibold text-muted">Administrators receive university-wide management and audit access.</div>
        )}
      </div>
    </Modal>
  );
}
