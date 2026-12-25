"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Network, Plus, UserPlus, UserMinus, ShieldCheck, Presentation, GraduationCap,
  CalendarRange, Filter, CheckCircle2, Info,
} from "lucide-react";
import { Card, Badge, Button, Modal, Field, Input, Select, Avatar, ServerButton, useToast, EmptyState } from "@/components/ui";
import { assignMemberAction, removeAssignmentAction, saveOfferingAction } from "@/app/actions/admin";
import { cn } from "@/lib/utils";

type Year = { id: number; name: string; isCurrent: boolean };
type Prog = { id: number; name: string; code: string };
type Course = { id: number; code: string; title: string; color: string | null };
type Batch = { id: number; name: string; code: string; programId: number };
type Offering = {
  id: number; section: string; status: string; academicYearId: number; programId: number | null; batchId: number | null; courseId: number;
  room: string | null; courseTitle: string; courseCode: string; courseColor: string | null; yearName: string; batchName: string | null; programCode: string | null;
  learnerCount: number; instructorCount: number; taCount: number;
};
type Person = { id: number; name: string; email: string; role: string; avatarColor: string | null; status: string };
type Assignment = { id: number; offeringId: number; userId: number; type: "LEARNER" | "INSTRUCTOR" | "TEACHING_ASSISTANT"; name: string; email: string; avatarColor: string | null };
type Data = { years: Year[]; progs: Prog[]; catalogue: Course[]; batches: Batch[]; offerings: Offering[]; people: Person[]; assignments: Assignment[] };

export default function AllocationManager({ data }: { data: Data }) {
  const router = useRouter();
  const toast = useToast();
  const currentYear = data.years.find((y) => y.isCurrent) ?? data.years[0];
  const [yearId, setYearId] = React.useState<number>(currentYear?.id ?? 0);
  const [programId, setProgramId] = React.useState<string>("ALL");
  const [courseId, setCourseId] = React.useState<string>("ALL");
  const [selectedId, setSelectedId] = React.useState<number | null>(data.offerings[0]?.id ?? null);
  const [newOpen, setNewOpen] = React.useState(false);

  const filtered = data.offerings.filter((o) => {
    if (yearId && o.academicYearId !== yearId) return false;
    if (programId !== "ALL" && o.programId !== Number(programId)) return false;
    if (courseId !== "ALL" && o.courseId !== Number(courseId)) return false;
    return true;
  });
  const selected = filtered.find((o) => o.id === selectedId) ?? filtered[0] ?? null;

  React.useEffect(() => {
    if (!filtered.some((o) => o.id === selectedId)) setSelectedId(filtered[0]?.id ?? null);
  }, [filtered, selectedId]);

  const membersOf = (type: Assignment["type"]) =>
    data.assignments.filter((a) => a.offeringId === selected?.id && a.type === type);

  return (
    <div className="space-y-5">
      {/* Workflow hint */}
      <Card className="anim-fade-up flex items-start gap-3 border-brand-100 bg-brand-50/60 p-4 sm:p-5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand-600 text-white"><Network className="h-5 w-5" /></span>
        <div className="text-[13px] leading-relaxed text-brand-900">
          <p className="font-bold">Centralized Course Allocation</p>
          <p className="mt-0.5 text-brand-800/90">1) Choose the academic year & program → 2) Select a course section → 3) Allocate instructors, teaching assistants and learners. The same student may hold separate <b>LEARNER</b> and <b>TEACHING_ASSISTANT</b> records. Removing anyone deactivates their assignment and preserves history.</p>
        </div>
      </Card>

      {/* Filters */}
      <Card className="anim-fade-up grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto] lg:p-5">
        <Field label="Academic Year">
          <Select value={yearId} onChange={(e) => setYearId(Number(e.target.value))}>
            {data.years.map((y) => <option key={y.id} value={y.id}>{y.name}{y.isCurrent ? " · Current" : ""}</option>)}
          </Select>
        </Field>
        <Field label="Degree Program">
          <Select value={programId} onChange={(e) => setProgramId(e.target.value)}>
            <option value="ALL">All programs</option>
            {data.progs.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </Select>
        </Field>
        <Field label="Course">
          <Select value={courseId} onChange={(e) => setCourseId(e.target.value)}>
            <option value="ALL">All courses</option>
            {data.catalogue.map((c) => <option key={c.id} value={c.id}>{c.code} — {c.title}</option>)}
          </Select>
        </Field>
        <div className="flex items-end">
          <Button className="w-full lg:w-auto" onClick={() => setNewOpen(true)}><Plus className="h-4 w-4" /> New Offering</Button>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[380px_1fr]">
        {/* Offerings list */}
        <Card className="anim-fade-up h-fit overflow-hidden">
          <div className="flex items-center gap-2 border-b border-line/70 px-5 py-4">
            <Filter className="h-4.5 w-4.5 h-5 w-5 text-brand-600" />
            <h3 className="font-display text-[15.5px] font-bold text-ink">Course Offerings</h3>
            <Badge tone="brand" className="ml-auto">{filtered.length}</Badge>
          </div>
          <div className="max-h-[70vh] space-y-2 overflow-y-auto p-3">
            {filtered.map((o) => (
              <button key={o.id} onClick={() => setSelectedId(o.id)}
                className={cn("w-full rounded-2xl border p-4 text-left transition-all", selected?.id === o.id ? "border-brand-500 bg-brand-50/70 ring-2 ring-brand-100" : "border-line/80 bg-white hover:border-brand-300 hover:bg-brand-50/40")}>
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: o.courseColor ?? "#6D3BEE" }} />
                  <p className="min-w-0 flex-1 truncate text-[14.5px] font-bold text-ink">{o.courseTitle}</p>
                  <Badge tone="slate">{o.section}</Badge>
                </div>
                <p className="mt-1 truncate text-[12px] font-semibold text-muted">{o.courseCode} · {o.yearName}{o.batchName ? ` · ${o.programCode} ${o.batchName}` : ""}</p>
                <div className="mt-2.5 flex gap-1.5">
                  <Badge tone="blue"><ShieldCheck className="h-3 w-3" /> {o.instructorCount}</Badge>
                  <Badge tone="violet"><Presentation className="h-3 w-3" /> {o.taCount}</Badge>
                  <Badge tone="green"><GraduationCap className="h-3 w-3" /> {o.learnerCount}</Badge>
                  <Badge tone={o.status === "ACTIVE" ? "green" : "slate"} className="ml-auto">{o.status}</Badge>
                </div>
              </button>
            ))}
            {filtered.length === 0 && <EmptyState icon={CalendarRange} title="No offerings match" description="Adjust filters or create a new course offering." />}
          </div>
        </Card>

        {/* Allocation detail */}
        {selected ? (
          <div className="space-y-5">
            <Card className="anim-fade-up p-5 sm:p-6">
              <div className="flex flex-wrap items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl text-white" style={{ background: `linear-gradient(135deg, ${selected.courseColor ?? "#6D3BEE"}, ${selected.courseColor ?? "#6D3BEE"}CC)` }}>
                  <Network className="h-6 w-6" />
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-xl font-bold text-ink">{selected.courseTitle} <span className="text-muted">— Section {selected.section}</span></h2>
                  <p className="text-[13px] font-semibold text-muted">{selected.courseCode} · {selected.yearName} · {selected.batchName ? `${selected.programCode} · ${selected.batchName}` : "Open to programs"}{selected.room ? ` · ${selected.room}` : ""}</p>
                </div>
                <Button variant="outline" onClick={() => router.push(`/courses/${selected.id}`)}>Open workspace</Button>
              </div>
            </Card>

            <AllocBlock title="Instructor" tone="blue" icon={<ShieldCheck className="h-5 w-5 text-blue-600" />} type="INSTRUCTOR"
              members={membersOf("INSTRUCTOR")} people={data.people.filter((p) => p.role === "INSTRUCTOR" || p.role === "ADMIN")} offeringId={selected.id} />
            <AllocBlock title="Teaching Assistants" tone="violet" icon={<Presentation className="h-5 w-5 text-violet-600" />} type="TEACHING_ASSISTANT"
              members={membersOf("TEACHING_ASSISTANT")} people={data.people.filter((p) => p.role === "STUDENT")} offeringId={selected.id} />
            <AllocBlock title="Learners" tone="green" icon={<GraduationCap className="h-5 w-5 text-emerald-600" />} type="LEARNER"
              members={membersOf("LEARNER")} people={data.people.filter((p) => p.role === "STUDENT")} offeringId={selected.id} />
          </div>
        ) : (
          <Card><EmptyState icon={Network} title="Select or create an offering" description="Choose an offering from the list to manage its allocations." /></Card>
        )}
      </div>

      <NewOfferingModal open={newOpen} onClose={() => setNewOpen(false)} data={data} defaultYear={yearId}
        onCreated={(id) => { setNewOpen(false); setSelectedId(id); router.refresh(); toast("success", "Offering created — now allocate members."); }} />
    </div>
  );
}

function AllocBlock({ title, icon, type, members, people, offeringId, tone }: {
  title: string; icon: React.ReactNode; type: Assignment["type"]; members: Assignment[]; people: Person[]; offeringId: number; tone: string;
}) {
  const toast = useToast();
  const router = useRouter();
  const [userId, setUserId] = React.useState("");
  const [pending, startTransition] = React.useTransition();
  const assignedIds = new Set(members.map((m) => m.userId));
  const candidates = people.filter((p) => !assignedIds.has(p.id) && p.status === "ACTIVE");

  const add = () => {
    if (!userId) { toast("error", "Select a person first."); return; }
    startTransition(async () => {
      const res = await assignMemberAction({ offeringId, userId: Number(userId), type });
      toast(res.ok ? "success" : "error", res.message ?? "");
      if (res.ok) { setUserId(""); router.refresh(); }
    });
  };

  return (
    <Card className="anim-fade-up overflow-hidden">
      <div className="flex flex-wrap items-center gap-2.5 border-b border-line/70 px-5 py-4 sm:px-6">
        {icon}
        <h3 className="font-display text-[16px] font-bold text-ink">{title}</h3>
        <Badge tone={tone as any}>{members.length}</Badge>
        <div className="ml-auto flex w-full items-center gap-2 sm:w-auto sm:min-w-[380px]">
          <Select value={userId} onChange={(e) => setUserId(e.target.value)} className="flex-1">
            <option value="">Select person…</option>
            {candidates.map((p) => <option key={p.id} value={p.id}>{p.name} — {p.email}</option>)}
          </Select>
          <Button size="sm" loading={pending} onClick={add}><UserPlus className="h-4 w-4" /> Assign</Button>
        </div>
      </div>
      <ul className="divide-y divide-line/70">
        {members.map((m) => (
          <li key={m.id} className="flex items-center gap-3 px-5 py-3 sm:px-6">
            <Avatar name={m.name} color={m.avatarColor} size={38} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[14px] font-bold text-ink">{m.name}</p>
              <p className="truncate text-[12px] text-muted">{m.email}</p>
            </div>
            <ServerButton variant="danger" size="sm" confirm title={`Remove ${m.name}?`} message="The assignment is deactivated; grades, submissions and attendance are preserved." action={removeAssignmentAction.bind(null, m.id)}>
              <UserMinus className="h-4 w-4" /> <span className="hidden sm:inline">Remove</span>
            </ServerButton>
          </li>
        ))}
        {members.length === 0 && (
          <li className="flex items-center gap-2 px-6 py-5 text-[13px] font-semibold text-slate-400">
            <Info className="h-4 w-4" /> No {title.toLowerCase()} allocated yet.
          </li>
        )}
      </ul>
    </Card>
  );
}

function NewOfferingModal({ open, onClose, data, defaultYear, onCreated }: {
  open: boolean; onClose: () => void; data: Data; defaultYear: number; onCreated: (id: number) => void;
}) {
  const toast = useToast();
  const [pending, startTransition] = React.useTransition();
  const [programId, setProgramId] = React.useState("");
  const [batchId, setBatchId] = React.useState("");
  const [yearId, setYearId] = React.useState(defaultYear);
  React.useEffect(() => { if (open) { setYearId(defaultYear); setProgramId(""); setBatchId(""); } }, [open, defaultYear]);
  const batchOptions = data.batches.filter((b) => !programId || b.programId === Number(programId));

  return (
    <Modal open={open} onClose={onClose} size="lg" title="Create Course Offering" subtitle="A section of a permanent course in an academic year, taught to a batch.">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Course" required className="sm:col-span-2">
          <Select id="no-course">{data.catalogue.map((c) => <option key={c.id} value={c.id}>{c.code} — {c.title}</option>)}</Select>
        </Field>
        <Field label="Academic Year" required>
          <Select value={yearId} onChange={(e) => setYearId(Number(e.target.value))}>{data.years.map((y) => <option key={y.id} value={y.id}>{y.name}</option>)}</Select>
        </Field>
        <Field label="Section" required><Input id="no-section" placeholder="A" defaultValue="A" /></Field>
        <Field label="Degree Program">
          <Select value={programId} onChange={(e) => { setProgramId(e.target.value); setBatchId(""); }}>
            <option value="">Select program…</option>
            {data.progs.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </Select>
        </Field>
        <Field label="Student Batch">
          <Select value={batchId} onChange={(e) => setBatchId(e.target.value)}>
            <option value="">Select batch…</option>
            {batchOptions.map((b) => <option key={b.id} value={b.id}>{b.name} · {b.code}</option>)}
          </Select>
        </Field>
        <Field label="Room / Hall"><Input id="no-room" placeholder="Lecture Hall 1" /></Field>
        <Field label="Schedule label"><Input id="no-schedule" placeholder="Mon 10:00–11:00 · Wed 10:00–11:00" /></Field>
      </div>
      <div className="mt-6 flex flex-col-reverse gap-2.5 border-t border-line/70 pt-5 sm:flex-row sm:justify-end">
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button loading={pending} onClick={() => startTransition(async () => {
          const res = await saveOfferingAction({
            courseId: Number((document.getElementById("no-course") as HTMLSelectElement).value),
            academicYearId: yearId,
            programId: programId ? Number(programId) : undefined,
            batchId: batchId ? Number(batchId) : undefined,
            section: (document.getElementById("no-section") as HTMLInputElement).value || "A",
            room: (document.getElementById("no-room") as HTMLInputElement).value,
            scheduleLabel: (document.getElementById("no-schedule") as HTMLInputElement).value,
            status: "ACTIVE",
          });
          toast(res.ok ? "success" : "error", res.message ?? "");
          if (res.ok) {
            // Fetch newest offering id via refresh-safe lookup: parent refreshes; use returned list by reload
            window.location.reload();
          }
        })}><CheckCircle2 className="h-4 w-4" /> Create offering</Button>
      </div>
    </Modal>
  );
}
