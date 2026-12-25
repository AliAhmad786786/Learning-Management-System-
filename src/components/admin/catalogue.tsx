"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, BookOpen, Search, Library, Link2, X } from "lucide-react";
import { Card, Badge, Button, Modal, Field, Input, Textarea, Select, ServerButton, useToast, EmptyState } from "@/components/ui";
import { CourseTile } from "@/components/course-icon";
import { saveCourseAction, deleteCourseAction, addCurriculumAction, removeCurriculumAction, type ActionResult } from "@/app/actions/admin";
import { cn } from "@/lib/utils";

type CourseRow = { id: number; code: string; title: string; description: string | null; credits: string; icon: string | null; color: string | null; departmentId: number; departmentName: string; departmentCode: string; offeringCount: number; programCount: number };
type Dept = { id: number; name: string; code: string };
type Prog = { id: number; name: string; code: string };
type Curr = { id: number; programId: number; courseId: number; studyYear: number; semester: string; isRequired: boolean; programName: string; programCode: string; courseCode: string; courseTitle: string };

const COLORS = ["#6D3BEE", "#3B82F6", "#10B981", "#F59E0B", "#EC4899", "#0EA5E9", "#EF4444", "#8B5CF6"];
const ICONS = ["book-open", "code-2", "cpu", "database", "layers", "brain", "calculator", "zap", "briefcase", "users", "flask", "globe", "gauge", "boxes", "list-tree"];

export default function CatalogueManager({ courses, departments, programs, curriculum, autoNew }: {
  courses: CourseRow[]; departments: Dept[]; programs: Prog[]; curriculum: Curr[]; autoNew?: boolean;
}) {
  const toast = useToast();
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<CourseRow | null>(null);
  const [q, setQ] = React.useState("");
  const [dept, setDept] = React.useState("ALL");
  const [currOpen, setCurrOpen] = React.useState(false);

  React.useEffect(() => { if (autoNew) { setEditing(null); setOpen(true); } }, [autoNew]);

  const filtered = courses.filter((c) => {
    if (dept !== "ALL" && c.departmentId !== Number(dept)) return false;
    if (q.trim()) {
      const n = q.toLowerCase();
      return [c.code, c.title, c.departmentName].some((v) => v.toLowerCase().includes(n));
    }
    return true;
  });

  return (
    <div className="space-y-5">
      <Card className="anim-fade-up flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:p-5">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 h-5 w-5 -translate-y-1/2 text-slate-400" />
          <Input className="pl-11" placeholder="Search by course code or title…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <Select className="sm:w-64" value={dept} onChange={(e) => setDept(e.target.value)}>
          <option value="ALL">All departments</option>
          {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </Select>
        <Button variant="outline" onClick={() => setCurrOpen(true)}><Library className="h-4 w-4" /> Curriculum</Button>
        <Button onClick={() => { setEditing(null); setOpen(true); }}><Plus className="h-4 w-4" /> New Course</Button>
      </Card>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((c) => (
          <Card key={c.id} className="anim-fade-up group flex flex-col p-5 transition-all hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-pop">
            <div className="flex items-start gap-3.5">
              <CourseTile icon={c.icon} color={c.color} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <Badge tone="brand">{c.code}</Badge>
                  <span className="text-[11.5px] font-bold text-muted">{c.credits} cr</span>
                </div>
                <h3 className="mt-1.5 line-clamp-2 font-display text-[16.5px] font-bold leading-snug text-ink">{c.title}</h3>
              </div>
              <div className="flex flex-col gap-1 md:opacity-0 md:transition md:group-hover:opacity-100">
                <Button variant="ghost" size="iconSm" onClick={() => { setEditing(c); setOpen(true); }} aria-label="Edit"><Pencil className="h-4 w-4" /></Button>
                <ServerButton variant="ghost" size="iconSm" confirm title={`Delete ${c.code}?`} message="Courses with offerings cannot be deleted." action={deleteCourseAction.bind(null, c.id)}><Trash2 className="h-4 w-4 text-red-500" /></ServerButton>
              </div>
            </div>
            {c.description && <p className="mt-3 line-clamp-2 text-[13px] leading-relaxed text-muted">{c.description}</p>}
            <div className="mt-4 flex items-center justify-between border-t border-line/70 pt-3.5 text-[12px] font-bold text-muted">
              <span>{c.departmentCode} · {c.departmentName}</span>
              <span>{c.programCount} programs · {c.offeringCount} sections</span>
            </div>
          </Card>
        ))}
      </div>
      {filtered.length === 0 && <Card><EmptyState icon={BookOpen} title="No courses match" description="Adjust filters or add a new course to the catalogue." /></Card>}

      <CourseModal open={open} onClose={() => setOpen(false)} editing={editing} departments={departments}
        onSaved={() => { setOpen(false); router.refresh(); toast("success", "Course saved."); }} />

      <CurriculumModal open={currOpen} onClose={() => setCurrOpen(false)} curriculum={curriculum} programs={programs} courses={courses} />
    </div>
  );
}

function CourseModal({ open, onClose, editing, departments, onSaved }: {
  open: boolean; onClose: () => void; editing: CourseRow | null; departments: Dept[]; onSaved: () => void;
}) {
  const [pending, startTransition] = React.useTransition();
  const [color, setColor] = React.useState(COLORS[0]);
  React.useEffect(() => { if (open) setColor(editing?.color ?? COLORS[0]); }, [open, editing]);

  const submit = () => {
    const payload = {
      id: editing?.id,
      code: (document.getElementById("c-code") as HTMLInputElement).value,
      title: (document.getElementById("c-title") as HTMLInputElement).value,
      departmentId: Number((document.getElementById("c-dept") as HTMLSelectElement).value),
      credits: Number((document.getElementById("c-credits") as HTMLInputElement).value),
      icon: (document.getElementById("c-icon") as HTMLSelectElement).value,
      color,
      description: (document.getElementById("c-desc") as HTMLTextAreaElement).value,
    };
    startTransition(async () => {
      const res: ActionResult = await saveCourseAction(payload);
      if (res.ok) onSaved();
    });
  };

  return (
    <Modal open={open} onClose={onClose} size="lg" title={editing ? "Edit course definition" : "Add course to catalogue"} subtitle="The permanent course definition is reused across offerings and curricula.">
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Field label="Course code" required><Input id="c-code" defaultValue={editing?.code} placeholder="CS-101" /></Field>
          <Field label="Credits" required><Input id="c-credits" type="number" step="0.5" min={0.5} max={12} defaultValue={Number(editing?.credits ?? 3)} /></Field>
          <Field label="Department" required>
            <Select id="c-dept" defaultValue={editing?.departmentId ?? departments[0]?.id}>{departments.map((d) => <option key={d.id} value={d.id}>{d.code}</option>)}</Select>
          </Field>
        </div>
        <Field label="Course title" required><Input id="c-title" defaultValue={editing?.title} placeholder="Programming Fundamentals" /></Field>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Icon">
            <Select id="c-icon" defaultValue={editing?.icon ?? "book-open"}>{ICONS.map((i) => <option key={i} value={i}>{i}</option>)}</Select>
          </Field>
          <Field label="Accent color">
            <div className="flex h-[42px] items-center gap-2">
              {COLORS.map((c) => (
                <button key={c} type="button" onClick={() => setColor(c)} aria-label={`Color ${c}`}
                  className={cn("h-7 w-7 rounded-full transition-transform hover:scale-110", color === c && "ring-2 ring-ink ring-offset-2")}
                  style={{ backgroundColor: c }} />
              ))}
            </div>
          </Field>
        </div>
        <Field label="Description"><Textarea id="c-desc" className="min-h-[110px]" defaultValue={editing?.description ?? ""} placeholder="Course overview, topics and learning outcomes…" /></Field>
      </div>
      <div className="mt-6 flex flex-col-reverse gap-2.5 border-t border-line/70 pt-5 sm:flex-row sm:justify-end">
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button loading={pending} onClick={submit}>{editing ? "Save changes" : "Create course"}</Button>
      </div>
    </Modal>
  );
}

function CurriculumModal({ open, onClose, curriculum, programs, courses }: {
  open: boolean; onClose: () => void; curriculum: Curr[]; programs: Prog[]; courses: CourseRow[];
}) {
  const toast = useToast();
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();
  const [programId, setProgramId] = React.useState(programs[0]?.id ?? 0);
  const [courseId, setCourseId] = React.useState(courses[0]?.id ?? 0);
  const [studyYear, setStudyYear] = React.useState(1);

  const list = curriculum.filter((c) => c.programId === programId);

  const add = () => startTransition(async () => {
    const res = await addCurriculumAction({ programId, courseId, studyYear, semester: "ANNUAL", isRequired: true });
    toast(res.ok ? "success" : "error", res.message ?? "");
    if (res.ok) router.refresh();
  });

  return (
    <Modal open={open} onClose={onClose} size="xl" title="Program Curriculum" subtitle="Map permanent courses to programs and study years.">
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-line bg-canvas p-4 lg:grid-cols-[1.4fr_1.4fr_120px_auto]">
        <Select value={programId} onChange={(e) => setProgramId(Number(e.target.value))}>{programs.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select>
        <Select value={courseId} onChange={(e) => setCourseId(Number(e.target.value))}>{courses.map((c) => <option key={c.id} value={c.id}>{c.code} — {c.title}</option>)}</Select>
        <Select value={studyYear} onChange={(e) => setStudyYear(Number(e.target.value))}>{[1, 2, 3, 4, 5].map((y) => <option key={y} value={y}>Year {y}</option>)}</Select>
        <Button loading={pending} onClick={add}><Plus className="h-4 w-4" /> Add</Button>
      </div>
      <div className="mt-4 max-h-[52vh] space-y-2 overflow-y-auto">
        {list.map((c) => (
          <div key={c.id} className="flex items-center gap-3 rounded-2xl border border-line/80 px-4 py-3">
            <Badge tone="brand">{c.programCode}</Badge>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13.5px] font-bold text-ink">{c.courseCode} · {c.courseTitle}</p>
              <p className="text-[11.5px] font-semibold text-muted">Study Year {c.studyYear} · {c.semester} · {c.isRequired ? "Required" : "Elective"}</p>
            </div>
            <ServerButton variant="ghost" size="iconSm" confirm title="Remove from curriculum?" action={removeCurriculumAction.bind(null, c.id)}>
              <X className="h-4 w-4 text-red-500" />
            </ServerButton>
          </div>
        ))}
        {list.length === 0 && <EmptyState icon={Link2} title="No curriculum mappings" description="Add courses to this program's curriculum." />}
      </div>
    </Modal>
  );
}
