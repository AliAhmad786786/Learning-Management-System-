"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, Building2, GraduationCap, CalendarRange, Layers3, Check } from "lucide-react";
import { Card, Badge, Button, Modal, Field, Input, Textarea, Select, ServerButton, useToast, EmptyState } from "@/components/ui";
import { IconByName } from "@/components/course-icon";
import {
  saveDepartmentAction, deleteDepartmentAction, saveProgramAction, deleteProgramAction,
  saveYearAction, deleteYearAction, saveBatchAction, deleteBatchAction, type ActionResult,
} from "@/app/actions/admin";
import { formatDate, cn } from "@/lib/utils";

type Dept = { id: number; name: string; code: string; description: string | null; icon: string | null; programCount: number; studentCount: number; facultyCount: number; courseCount: number };
type Prog = { id: number; name: string; code: string; degreeLevel: string; durationYears: number; description: string | null; departmentId: number; departmentName: string; departmentCode: string; batchCount: number; studentCount: number; courseCount: number };
type Year = { id: number; name: string; code: string; startDate: string; endDate: string; isCurrent: boolean; offeringCount: number };
type Batch = { id: number; name: string; code: string; admissionYear: number; currentStudyYear: number; status: string; programId: number; programName: string; programCode: string; departmentName: string; studentCount: number; offeringCount: number };

function useRunner(close: () => void) {
  const toast = useToast();
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();
  const run = React.useCallback((action: () => Promise<ActionResult>) => {
    startTransition(async () => {
      const res = await action();
      toast(res.ok ? "success" : "error", res.message ?? "");
      if (res.ok) { close(); router.refresh(); }
    });
  }, [toast, router, close]);
  return { run, pending };
}

const val = (id: string) => (document.getElementById(id) as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | null)?.value;
const checked = (id: string) => (document.getElementById(id) as HTMLInputElement | null)?.checked ?? false;

/* ============================ DEPARTMENTS ============================ */
export function DepartmentManager({ initial }: { initial: Dept[] }) {
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Dept | null>(null);
  const close = React.useCallback(() => setOpen(false), []);
  const { run, pending } = useRunner(close);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted">{initial.length} departments across the university.</p>
        <Button onClick={() => { setEditing(null); setOpen(true); }}><Plus className="h-4 w-4" /> <span className="hidden sm:inline">New Department</span><span className="sm:hidden">New</span></Button>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {initial.map((d) => (
          <Card key={d.id} className="anim-fade-up group flex flex-col p-6 transition-all hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-pop">
            <div className="flex items-start justify-between">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600"><IconByName name={d.icon} className="h-7 w-7" /></span>
              <div className="flex gap-1 md:opacity-0 md:transition md:group-hover:opacity-100">
                <Button variant="ghost" size="iconSm" onClick={() => { setEditing(d); setOpen(true); }} aria-label="Edit department"><Pencil className="h-4 w-4" /></Button>
                <ServerButton variant="ghost" size="iconSm" confirm title={`Delete ${d.name}?`} message="Departments with programs cannot be deleted." action={deleteDepartmentAction.bind(null, d.id)}><Trash2 className="h-4 w-4 text-red-500" /></ServerButton>
              </div>
            </div>
            <h3 className="mt-4 font-display text-[17px] font-bold text-ink">{d.name}</h3>
            <Badge tone="brand" className="mt-1.5 w-fit">{d.code}</Badge>
            {d.description && <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-muted">{d.description}</p>}
            <div className="mt-4 grid grid-cols-4 gap-2 border-t border-line/70 pt-4 text-center">
              {[["Programs", d.programCount], ["Students", d.studentCount], ["Faculty", d.facultyCount], ["Courses", d.courseCount]].map(([l, v]) => (
                <div key={l as string}><p className="font-display text-lg font-bold text-ink">{Number(v)}</p><p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{l}</p></div>
              ))}
            </div>
          </Card>
        ))}
        {initial.length === 0 && <Card className="md:col-span-2 xl:col-span-3"><EmptyState icon={Building2} title="No departments yet" description="Create the first university department." /></Card>}
      </div>
      <Modal open={open} onClose={close} title={editing ? "Edit department" : "Create department"}
        footer={<><Button variant="outline" onClick={close}>Cancel</Button><Button loading={pending} onClick={() => run(() => saveDepartmentAction({
          id: editing?.id, name: val("d-name"), code: val("d-code"), icon: val("d-icon"), description: val("d-desc"),
        }))}>Save changes</Button></>}>
        <div className="space-y-4">
          <Field label="Department name" required><Input id="d-name" key={editing?.id ?? "new"} defaultValue={editing?.name} placeholder="e.g. Department of Computing" /></Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Code" required><Input id="d-code" defaultValue={editing?.code} placeholder="CMP" /></Field>
            <Field label="Icon">
              <Select id="d-icon" defaultValue={editing?.icon ?? "building-2"}>
                <option value="building-2">Building</option><option value="code-2">Computing</option><option value="zap">Engineering</option>
                <option value="briefcase">Business</option><option value="users">Social Sciences</option><option value="flask">Science</option><option value="globe">Global</option>
              </Select>
            </Field>
          </div>
          <Field label="Description"><Textarea id="d-desc" defaultValue={editing?.description ?? ""} placeholder="Brief overview of the department…" /></Field>
        </div>
      </Modal>
    </div>
  );
}

/* ============================== PROGRAMS ============================== */
export function ProgramManager({ initial, departments }: { initial: Prog[]; departments: Dept[] }) {
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Prog | null>(null);
  const close = React.useCallback(() => setOpen(false), []);
  const { run, pending } = useRunner(close);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted">{initial.length} degree programs.</p>
        <Button onClick={() => { setEditing(null); setOpen(true); }}><Plus className="h-4 w-4" /> New Program</Button>
      </div>
      <Card className="anim-fade-up overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px]">
            <thead className="bg-canvas/70">
              <tr><th className="us-th">Program</th><th className="us-th">Department</th><th className="us-th">Level</th><th className="us-th">Duration</th><th className="us-th">Batches</th><th className="us-th">Students</th><th className="us-th">Curriculum</th><th className="us-th text-right">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-line/70">
              {initial.map((p) => (
                <tr key={p.id} className="transition hover:bg-brand-50/30">
                  <td className="us-td"><p className="font-bold text-ink">{p.name}</p><Badge tone="brand" className="mt-1">{p.code}</Badge></td>
                  <td className="us-td font-semibold">{p.departmentName}</td>
                  <td className="us-td"><Badge tone="slate">{p.degreeLevel}</Badge></td>
                  <td className="us-td font-semibold">{p.durationYears} yrs</td>
                  <td className="us-td font-semibold">{p.batchCount}</td>
                  <td className="us-td font-semibold">{p.studentCount}</td>
                  <td className="us-td font-semibold">{p.courseCount} courses</td>
                  <td className="us-td">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="iconSm" onClick={() => { setEditing(p); setOpen(true); }} aria-label="Edit program"><Pencil className="h-4 w-4" /></Button>
                      <ServerButton variant="ghost" size="iconSm" confirm title={`Delete ${p.code}?`} message="Programs with batches cannot be deleted." action={deleteProgramAction.bind(null, p.id)}><Trash2 className="h-4 w-4 text-red-500" /></ServerButton>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {initial.length === 0 && <EmptyState icon={GraduationCap} title="No programs yet" description="Create degree programs under departments." />}
      </Card>
      <Modal open={open} onClose={close} title={editing ? "Edit program" : "Create degree program"} size="lg"
        footer={<><Button variant="outline" onClick={close}>Cancel</Button><Button loading={pending} onClick={() => run(() => saveProgramAction({
          id: editing?.id, name: val("p-name"), code: val("p-code"), departmentId: Number(val("p-dept")),
          degreeLevel: val("p-level"), durationYears: Number(val("p-years")), description: val("p-desc"),
        }))}>Save changes</Button></>}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Program name" required className="sm:col-span-2"><Input id="p-name" defaultValue={editing?.name} placeholder="BS Computer Science" /></Field>
          <Field label="Code" required><Input id="p-code" defaultValue={editing?.code} placeholder="BSCS" /></Field>
          <Field label="Department" required>
            <Select id="p-dept" defaultValue={editing?.departmentId ?? departments[0]?.id}>
              {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </Select>
          </Field>
          <Field label="Degree level"><Select id="p-level" defaultValue={editing?.degreeLevel ?? "BACHELOR"}><option value="BACHELOR">Bachelor</option><option value="MASTER">Master</option><option value="PHD">PhD</option><option value="DIPLOMA">Diploma</option></Select></Field>
          <Field label="Duration (years)"><Input id="p-years" type="number" min={1} max={8} defaultValue={editing?.durationYears ?? 4} /></Field>
          <Field label="Description" className="sm:col-span-2"><Textarea id="p-desc" defaultValue={editing?.description ?? ""} /></Field>
        </div>
      </Modal>
    </div>
  );
}

/* ========================== ACADEMIC YEARS ========================== */
export function YearManager({ initial }: { initial: Year[] }) {
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Year | null>(null);
  const close = React.useCallback(() => setOpen(false), []);
  const { run, pending } = useRunner(close);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted">Academic year (2026–2027) is distinct from admission batches and study years.</p>
        <Button onClick={() => { setEditing(null); setOpen(true); }}><Plus className="h-4 w-4" /> New Year</Button>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {initial.map((y) => (
          <Card key={y.id} className={cn("anim-fade-up relative overflow-hidden p-6", y.isCurrent && "border-brand-300 ring-2 ring-brand-100")}>
            {y.isCurrent && <span className="absolute right-0 top-0 rounded-bl-2xl bg-brand-600 px-3 py-1.5 text-[10.5px] font-bold uppercase tracking-wide text-white">Current</span>}
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600"><CalendarRange className="h-6 w-6" /></span>
            <h3 className="mt-4 font-display text-xl font-bold text-ink">{y.name}</h3>
            <Badge tone="slate" className="mt-1">{y.code}</Badge>
            <p className="mt-3 text-[13px] font-semibold text-muted">{formatDate(y.startDate)} → {formatDate(y.endDate)}</p>
            <p className="mt-1 text-[12.5px] text-slate-400">{y.offeringCount} course offerings</p>
            <div className="mt-4 flex gap-2 border-t border-line/70 pt-4">
              <Button variant="outline" size="sm" onClick={() => { setEditing(y); setOpen(true); }}><Pencil className="h-3.5 w-3.5" /> Edit</Button>
              <ServerButton variant="danger" size="sm" confirm title="Delete academic year?" message="Years referenced by offerings cannot be deleted." action={deleteYearAction.bind(null, y.id)}><Trash2 className="h-3.5 w-3.5" /> Delete</ServerButton>
            </div>
          </Card>
        ))}
        {initial.length === 0 && <Card className="md:col-span-2 xl:col-span-3"><EmptyState icon={CalendarRange} title="No academic years" /></Card>}
      </div>
      <Modal open={open} onClose={close} title={editing ? "Edit academic year" : "Create academic year"}
        footer={<><Button variant="outline" onClick={close}>Cancel</Button><Button loading={pending} onClick={() => run(() => saveYearAction({
          id: editing?.id, name: val("y-name"), code: val("y-code"), startDate: val("y-start"), endDate: val("y-end"), isCurrent: checked("y-current"),
        }))}>Save changes</Button></>}>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Field label="Display name" required><Input id="y-name" defaultValue={editing?.name} placeholder="2026–2027" /></Field>
            <Field label="Code" required><Input id="y-code" defaultValue={editing?.code} placeholder="AY-2026-27" /></Field>
            <Field label="Start date" required><Input id="y-start" type="date" defaultValue={editing?.startDate} /></Field>
            <Field label="End date" required><Input id="y-end" type="date" defaultValue={editing?.endDate} /></Field>
          </div>
          <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-line p-3.5">
            <input id="y-current" type="checkbox" defaultChecked={editing?.isCurrent ?? false} className="h-5 w-5 accent-brand-600" />
            <span className="text-[13.5px] font-bold text-ink">Set as current academic year<span className="block text-[12px] font-medium text-muted">Only one year can be current.</span></span>
          </label>
        </div>
      </Modal>
    </div>
  );
}

/* ============================== BATCHES ============================== */
export function BatchManager({ initial, programs }: { initial: Batch[]; programs: Prog[] }) {
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Batch | null>(null);
  const close = React.useCallback(() => setOpen(false), []);
  const { run, pending } = useRunner(close);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted">Admission batches (“2026 Batch”) belong to a program and carry a current study year.</p>
        <Button onClick={() => { setEditing(null); setOpen(true); }}><Plus className="h-4 w-4" /> New Batch</Button>
      </div>
      <Card className="anim-fade-up overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px]">
            <thead className="bg-canvas/70">
              <tr><th className="us-th">Batch</th><th className="us-th">Program</th><th className="us-th">Admission</th><th className="us-th">Study Year</th><th className="us-th">Status</th><th className="us-th">Students</th><th className="us-th">Offerings</th><th className="us-th text-right">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-line/70">
              {initial.map((b) => (
                <tr key={b.id} className="transition hover:bg-brand-50/30">
                  <td className="us-td"><p className="flex items-center gap-2 font-bold text-ink"><Layers3 className="h-4 w-4 text-brand-500" /> {b.name}</p><p className="mt-0.5 text-[11.5px] font-bold text-brand-600">{b.code}</p></td>
                  <td className="us-td"><p className="font-semibold text-ink">{b.programName}</p><p className="text-[11.5px] text-muted">{b.departmentName}</p></td>
                  <td className="us-td font-semibold">{b.admissionYear}</td>
                  <td className="us-td"><Badge tone="violet">Year {b.currentStudyYear}</Badge></td>
                  <td className="us-td"><Badge tone={b.status === "ACTIVE" ? "green" : "slate"} dot>{b.status}</Badge></td>
                  <td className="us-td font-semibold">{b.studentCount}</td>
                  <td className="us-td font-semibold">{b.offeringCount}</td>
                  <td className="us-td">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="iconSm" onClick={() => { setEditing(b); setOpen(true); }} aria-label="Edit batch"><Pencil className="h-4 w-4" /></Button>
                      <ServerButton variant="ghost" size="iconSm" confirm title={`Delete ${b.code}?`} message="Batches with student profiles cannot be deleted." action={deleteBatchAction.bind(null, b.id)}><Trash2 className="h-4 w-4 text-red-500" /></ServerButton>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {initial.length === 0 && <EmptyState icon={Layers3} title="No batches yet" />}
      </Card>
      <Modal open={open} onClose={close} title={editing ? "Edit batch" : "Create admission batch"}
        footer={<><Button variant="outline" onClick={close}>Cancel</Button><Button loading={pending} onClick={() => run(() => saveBatchAction({
          id: editing?.id, name: val("b-name"), programId: Number(val("b-prog")), admissionYear: Number(val("b-year")),
          currentStudyYear: Number(val("b-study")), status: val("b-status"),
        }))}>Save changes</Button></>}>
        <div className="space-y-4">
          <Field label="Batch name" required><Input id="b-name" defaultValue={editing?.name} placeholder="2026 Batch" /></Field>
          <Field label="Degree program" required>
            <Select id="b-prog" defaultValue={editing?.programId ?? programs[0]?.id}>
              {programs.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.code})</option>)}
            </Select>
          </Field>
          <div className="grid grid-cols-3 gap-4">
            <Field label="Admission year" required><Input id="b-year" type="number" min={2000} max={2100} defaultValue={editing?.admissionYear ?? new Date().getFullYear()} /></Field>
            <Field label="Study year"><Input id="b-study" type="number" min={1} max={8} defaultValue={editing?.currentStudyYear ?? 1} /></Field>
            <Field label="Status"><Select id="b-status" defaultValue={editing?.status ?? "ACTIVE"}><option value="ACTIVE">Active</option><option value="ARCHIVED">Archived</option></Select></Field>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-brand-50/70 px-4 py-3 text-[12.5px] font-semibold text-brand-800">
            <Check className="h-4 w-4" /> The batch code is generated automatically (e.g. BSCS-2026).
          </div>
        </div>
      </Modal>
    </div>
  );
}
