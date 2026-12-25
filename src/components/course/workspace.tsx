"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft, MapPin, Clock, CalendarRange, Users, BookMarked, Plus, ExternalLink,
  FileText, Video, Link2, Paperclip, Trash2, Megaphone, Send, UserMinus, UserPlus,
  GraduationCap, ShieldCheck, Presentation, Mail, Hash, Pencil,
} from "lucide-react";
import {
  Card, Badge, Button, Modal, Field, Input, Textarea, Select, EmptyState, Avatar,
  ServerButton, useToast, ProgressBar,
} from "@/components/ui";
import { CourseTile } from "@/components/course-icon";
import { AssignmentsPanel, QuizzesPanel, AttendancePanel, GradesPanel } from "./academics";
import {
  saveMaterialAction, deleteMaterialAction, saveAnnouncementAction, deleteAnnouncementAction,
} from "@/app/actions/lms";
import { assignMemberAction, removeAssignmentAction } from "@/app/actions/admin";
import { formatDate, formatTime, timeAgo, cn } from "@/lib/utils";
import type { WorkspaceData } from "@/lib/queries";
import type { SafeUser } from "@/lib/auth";

export type PeopleOption = { id: number; name: string; email: string; role: string; avatarColor: string | null };

const TEACHER_TABS = [
  { key: "overview", label: "Overview" },
  { key: "materials", label: "Materials" },
  { key: "assignments", label: "Assignments" },
  { key: "quizzes", label: "Quizzes" },
  { key: "attendance", label: "Attendance" },
  { key: "grades", label: "Grades" },
  { key: "students", label: "Students" },
  { key: "announcements", label: "Announcements" },
];
const LEARNER_TABS = [
  { key: "overview", label: "Overview" },
  { key: "materials", label: "Notes" },
  { key: "assignments", label: "Assignments" },
  { key: "quizzes", label: "Quizzes" },
  { key: "attendance", label: "Attendance" },
  { key: "grades", label: "Results" },
  { key: "announcements", label: "Announcements" },
];

export default function CourseWorkspace({ data, viewer, people, initialTab }: {
  data: WorkspaceData; viewer: SafeUser; people: PeopleOption[]; initialTab?: string;
}) {
  const { offering } = data;
  const [tab, setTab] = React.useState(initialTab ?? "overview");
  const router = useRouter();

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (initialTab) params.set("tab", initialTab);
    const qs = params.toString();
    window.history.replaceState(null, "", `/courses/${offering.id}${qs ? `?${qs}` : ""}`);
  }, [initialTab, offering.id]);

  const tabs = data.canTeach ? TEACHER_TABS : LEARNER_TABS;

  return (
    <div className="space-y-5 lg:space-y-6">
      <Link href="/courses" className="inline-flex items-center gap-2 text-[13.5px] font-bold text-muted transition hover:text-brand-700">
        <ArrowLeft className="h-4 w-4" /> All courses
      </Link>

      {/* Course hero */}
      <Card className="anim-fade-up overflow-hidden">
        <div className="h-1.5 w-full bg-gradient-to-r from-brand-500 via-violet-500 to-brand-700" />
        <div className="flex flex-col gap-5 p-5 sm:p-7 lg:flex-row lg:items-center">
          <CourseTile icon={offering.courseIcon} color={offering.courseColor} className="h-16 w-16 rounded-3xl sm:h-20 sm:w-20" iconClassName="h-8 w-8 sm:h-10 sm:w-10" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-[24px] font-bold leading-tight tracking-tight text-ink sm:text-[32px]">{offering.courseTitle}</h1>
              <Badge tone="brand" className="text-[11px]">{offering.courseCode}</Badge>
              {data.myRole === "INSTRUCTOR" && <Badge tone="blue" dot>Instructor</Badge>}
              {data.myRole === "TA" && <Badge tone="violet" dot>Teaching Assistant</Badge>}
              {data.myRole === "LEARNER" && <Badge tone="green" dot>Enrolled</Badge>}
            </div>
            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] font-medium text-muted">
              <span className="inline-flex items-center gap-1.5"><BookMarked className="h-4 w-4 text-brand-500" /> Section {offering.section}</span>
              <span className="inline-flex items-center gap-1.5"><CalendarRange className="h-4 w-4 text-brand-500" /> {offering.yearName}</span>
              {offering.batchName && <span className="inline-flex items-center gap-1.5"><GraduationCap className="h-4 w-4 text-brand-500" /> {offering.programCode} · {offering.batchName}</span>}
              {offering.room && <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4 text-brand-500" /> {offering.room}</span>}
              {offering.scheduleLabel && <span className="inline-flex items-center gap-1.5"><Clock className="h-4 w-4 text-brand-500" /> {offering.scheduleLabel}</span>}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-6 rounded-2xl bg-canvas px-5 py-3.5">
            <div className="text-center">
              <p className="font-display text-2xl font-bold text-ink">{data.learners.length}</p>
              <p className="text-[11px] font-bold uppercase tracking-wide text-muted">Learners</p>
            </div>
            <div className="h-9 w-px bg-line" />
            <div className="text-center">
              <p className="font-display text-2xl font-bold text-ink">{data.assignments.length + data.quizzes.length}</p>
              <p className="text-[11px] font-bold uppercase tracking-wide text-muted">Assessments</p>
            </div>
          </div>
        </div>
        {/* Tabs */}
        <div className="border-t border-line/70 px-3 sm:px-5">
          <div className="flex gap-1 overflow-x-auto py-2" role="tablist">
            {tabs.map((t) => (
              <button
                key={t.key}
                role="tab"
                aria-selected={tab === t.key}
                onClick={() => setTab(t.key)}
                className={cn(
                  "relative shrink-0 rounded-xl px-3.5 py-2.5 text-[13.5px] font-bold transition-all sm:px-4",
                  tab === t.key ? "bg-brand-600 text-white shadow-[0_8px_18px_-8px_rgba(109,59,238,0.8)]" : "text-muted hover:bg-brand-50 hover:text-brand-700"
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {tab === "overview" && <OverviewTab data={data} onNavigate={setTab} />}
      {tab === "materials" && <MaterialsTab data={data} />}
      {(tab === "assignments" || tab === "quizzes" || tab === "attendance" || tab === "grades") && (
        <AcademicsRouter tab={tab} data={data} viewer={viewer} />
      )}
      {tab === "students" && data.canTeach && <StudentsTab data={data} viewer={viewer} people={people} />}
      {tab === "announcements" && <AnnouncementsTab data={data} />}
    </div>
  );
}

function AcademicsRouter({ tab, data, viewer }: { tab: string; data: WorkspaceData; viewer: SafeUser }) {
  if (tab === "assignments") return <AssignmentsPanel data={data} viewer={viewer} />;
  if (tab === "quizzes") return <QuizzesPanel data={data} viewer={viewer} />;
  if (tab === "attendance") return <AttendancePanel data={data} viewer={viewer} />;
  return <GradesPanel data={data} viewer={viewer} />;
}

/* ================================================================== */
/* Overview                                                            */
/* ================================================================== */
function OverviewTab({ data, onNavigate }: { data: WorkspaceData; onNavigate: (t: string) => void }) {
  const { offering } = data;
  const myGrade = data.gradebook.find((g) => g.learner.userId === data.members.find((m) => m.type === "LEARNER")?.userId);
  const isLearner = data.myRole === "LEARNER";
  const myAtt = isLearner ? data.gradebook[0]?.attendancePct ?? null : null;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.6fr_1fr] lg:gap-6">
      <div className="space-y-5 lg:space-y-6">
        <Card className="anim-fade-up p-6 sm:p-7">
          <h2 className="font-display text-lg font-bold text-ink">About this course</h2>
          <p className="mt-2.5 text-[14.5px] leading-relaxed text-body">{offering.courseDescription ?? "No description provided yet."}</p>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {[
              { label: "Credits", value: offering.credits },
              { label: "Department", value: offering.departmentName ?? "—" },
              { label: "Section", value: offering.section },
              { label: "Academic Year", value: offering.yearName },
              { label: "Study Year", value: offering.batchName ? `Year ${offering.batchName.match(/\d{4}/) ? new Date().getFullYear() - Number((offering.batchName.match(/\d{4}/) ?? ["2026"])[0]) + 1 : 1}` : "—" },
              { label: "Status", value: offering.status },
            ].map((m) => (
              <div key={m.label} className="rounded-2xl border border-line/80 bg-canvas px-4 py-3">
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-muted">{m.label}</p>
                <p className="mt-1 truncate text-[13.5px] font-bold text-ink">{m.value}</p>
              </div>
            ))}
          </div>
        </Card>

        {/* Latest materials */}
        <Card className="anim-fade-up overflow-hidden">
          <div className="flex items-center justify-between px-5 pb-1 pt-5 sm:px-7 sm:pt-6">
            <h2 className="font-display text-lg font-bold text-ink">Latest materials</h2>
            <button onClick={() => onNavigate("materials")} className="text-[13px] font-bold text-brand-600 hover:text-brand-800">View all</button>
          </div>
          <div className="divide-y divide-line/70 px-2 pb-3 sm:px-3">
            {data.materials.slice(0, 4).map((m) => (
              <a key={m.id} href={m.fileUrl ?? "#"} target={m.type === "LINK" ? "_blank" : undefined} rel="noreferrer" className="group flex items-center gap-3.5 rounded-2xl px-3 py-3.5 transition hover:bg-canvas sm:px-4">
                <MaterialIcon type={m.type} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-bold text-ink">{m.title}</p>
                  <p className="truncate text-[12px] text-muted">{m.fileName ?? m.type} · {formatDate(m.createdAt)}</p>
                </div>
                <ExternalLink className="h-4 w-4 shrink-0 text-slate-300 transition group-hover:text-brand-600" />
              </a>
            ))}
            {data.materials.length === 0 && <p className="px-4 py-10 text-center text-sm text-muted">No materials uploaded yet.</p>}
          </div>
        </Card>

        {/* Announcements */}
        <Card className="anim-fade-up overflow-hidden">
          <div className="flex items-center justify-between px-5 pb-1 pt-5 sm:px-7 sm:pt-6">
            <h2 className="font-display text-lg font-bold text-ink">Course announcements</h2>
            <button onClick={() => onNavigate("announcements")} className="text-[13px] font-bold text-brand-600 hover:text-brand-800">View all</button>
          </div>
          <div className="space-y-3 px-5 pb-6 pt-3 sm:px-7">
            {data.announcements.slice(0, 3).map((a) => (
              <div key={a.id} className="rounded-2xl border border-line/80 bg-canvas p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[14px] font-bold text-ink">{a.title}</p>
                  <span className="shrink-0 text-[11px] font-medium text-slate-400">{timeAgo(a.createdAt)}</span>
                </div>
                <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-body">{a.body}</p>
              </div>
            ))}
            {data.announcements.length === 0 && <p className="py-8 text-center text-sm text-muted">No announcements yet.</p>}
          </div>
        </Card>
      </div>

      {/* Right rail */}
      <div className="space-y-5 lg:space-y-6">
        {isLearner ? (
          <Card className="anim-fade-up p-6">
            <h3 className="font-display text-base font-bold text-ink">My course progress</h3>
            <div className="mt-5 space-y-5">
              <div>
                <div className="mb-1.5 flex justify-between text-[13px] font-semibold"><span className="text-muted">Attendance</span><span className="text-ink">{myAtt ?? "—"}{myAtt != null && "%"}</span></div>
                <ProgressBar value={myAtt ?? 0} barClassName="bg-gradient-to-r from-emerald-400 to-emerald-600" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-brand-50 p-4 text-center">
                  <p className="font-display text-2xl font-bold text-brand-700">{data.assignments.filter((a) => a.mySubmission).length}</p>
                  <p className="mt-0.5 text-[11px] font-bold uppercase tracking-wide text-brand-600/80">Submitted</p>
                </div>
                <div className="rounded-2xl bg-emerald-50 p-4 text-center">
                  <p className="font-display text-2xl font-bold text-emerald-700">{data.quizzes.filter((q) => q.myAttempt).length}</p>
                  <p className="mt-0.5 text-[11px] font-bold uppercase tracking-wide text-emerald-600/80">Quizzes taken</p>
                </div>
              </div>
              {myGrade && myGrade.averagePct != null && (
                <div className="rounded-2xl border border-line p-4">
                  <p className="text-[12px] font-bold uppercase tracking-wide text-muted">Current average</p>
                  <p className="mt-1 font-display text-3xl font-bold text-ink">{myGrade.averagePct}%</p>
                </div>
              )}
            </div>
          </Card>
        ) : (
          <Card className="anim-fade-up p-6">
            <h3 className="font-display text-base font-bold text-ink">Teaching overview</h3>
            <div className="mt-4 grid grid-cols-2 gap-3">
              {[
                { label: "Learners", value: data.learners.length, tone: "text-brand-700 bg-brand-50" },
                { label: "Assignments", value: data.assignments.length, tone: "text-blue-700 bg-blue-50" },
                { label: "Quizzes", value: data.quizzes.length, tone: "text-violet-700 bg-violet-50" },
                { label: "Pending grading", value: data.assignments.reduce((s, a) => s + a.pendingCount, 0), tone: "text-amber-700 bg-amber-50" },
              ].map((s) => (
                <div key={s.label} className={cn("rounded-2xl p-4 text-center", s.tone)}>
                  <p className="font-display text-2xl font-bold">{s.value}</p>
                  <p className="mt-0.5 text-[11px] font-bold uppercase tracking-wide opacity-80">{s.label}</p>
                </div>
              ))}
            </div>
          </Card>
        )}

        <Card className="anim-fade-up overflow-hidden">
          <div className="px-5 pb-1 pt-5 sm:px-6 sm:pt-6">
            <h3 className="font-display text-base font-bold text-ink">Class schedule</h3>
          </div>
          <div className="space-y-2.5 px-5 pb-6 pt-3 sm:px-6">
            {data.schedule.map((s) => (
              <div key={s.id} className="flex items-center gap-3.5 rounded-2xl border border-line/80 p-3.5">
                <span className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                  <span className="text-[9px] font-bold uppercase">{formatDate(s.startsAt).slice(0, 3)}</span>
                  <span className="font-display text-base font-bold leading-none">{new Date(s.startsAt).getDate()}</span>
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[13.5px] font-bold text-ink">{s.title}</p>
                  <p className="truncate text-[12px] text-muted">{formatTime(s.startsAt)} · {s.room ?? "TBA"}</p>
                </div>
              </div>
            ))}
            {data.schedule.length === 0 && <p className="py-6 text-center text-sm text-muted">No scheduled sessions.</p>}
          </div>
        </Card>
      </div>
    </div>
  );
}

export function MaterialIcon({ type, className }: { type: string; className?: string }) {
  const cls = cn("h-5 w-5", className);
  if (type === "VIDEO") return <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-pink-50 text-pink-600"><Video className={cls} /></span>;
  if (type === "LINK") return <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600"><Link2 className={cls} /></span>;
  if (type === "DOCUMENT") return <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><FileText className={cls} /></span>;
  return <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600"><Paperclip className={cls} /></span>;
}

/* ================================================================== */
/* Materials                                                           */
/* ================================================================== */
function MaterialsTab({ data }: { data: WorkspaceData }) {
  const [open, setOpen] = React.useState(false);
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted">{data.materials.length} resources · notes, slides and links for this course.</p>
        {data.canTeach && <Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Add material</Button>}
      </div>
      <Card className="anim-fade-up overflow-hidden">
        <div className="divide-y divide-line/70">
          {data.materials.map((m) => (
            <div key={m.id} className="group flex items-center gap-3.5 px-4 py-4 transition hover:bg-canvas sm:gap-4 sm:px-6">
              <MaterialIcon type={m.type} />
              <div className="min-w-0 flex-1">
                <a href={m.fileUrl ?? "#"} target={m.type === "LINK" ? "_blank" : undefined} rel="noreferrer" className="flex items-center gap-1.5 text-[14.5px] font-bold text-ink hover:text-brand-700">
                  <span className="truncate">{m.title}</span>
                  {m.fileUrl && <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-300" />}
                </a>
                {m.description && <p className="mt-0.5 line-clamp-1 text-[13px] text-muted">{m.description}</p>}
                <p className="mt-1 text-[11.5px] font-medium text-slate-400">{m.fileName ? `${m.fileName} · ` : ""}{formatDate(m.createdAt)}</p>
              </div>
              {data.canTeach && (
                <ServerButton variant="ghost" size="iconSm" confirm title="Delete material?" message="This will remove the material for all course members." action={deleteMaterialAction.bind(null, m.id)}>
                  <Trash2 className="h-4 w-4 text-red-500" />
                </ServerButton>
              )}
            </div>
          ))}
          {data.materials.length === 0 && <EmptyState icon={FileText} title="No materials yet" description={data.canTeach ? "Upload notes, slides or share useful links for your students." : "Your instructor hasn't shared materials yet."} />}
        </div>
      </Card>
      {data.canTeach && <MaterialModal open={open} onClose={() => setOpen(false)} offeringId={data.offering.id} />}
    </div>
  );
}

function MaterialModal({ open, onClose, offeringId }: { open: boolean; onClose: () => void; offeringId: number }) {
  const toast = useToast();
  const [pending, startTransition] = React.useTransition();
  const [type, setType] = React.useState("DOCUMENT");
  return (
    <Modal open={open} onClose={onClose} title="Add learning material" subtitle="Share notes, documents, videos or external links."
      footer={<>
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button loading={pending} onClick={() => {
          const fd = new FormData(document.getElementById("material-form") as HTMLFormElement);
          startTransition(async () => {
            const res = await saveMaterialAction({
              offeringId, type,
              title: fd.get("title"), description: fd.get("description"),
              fileUrl: fd.get("fileUrl"), fileName: fd.get("fileName"),
            });
            toast(res.ok ? "success" : "error", res.message ?? "");
            if (res.ok) onClose();
          });
        }}>Save material</Button>
      </>}>
      <form id="material-form" className="space-y-4">
        <Field label="Title" required><Input name="title" required placeholder="e.g. Lecture 05 — Pointers" /></Field>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Type">
            <Select value={type} onChange={(e) => setType(e.target.value)}>
              <option value="DOCUMENT">Document / Note</option>
              <option value="VIDEO">Video</option>
              <option value="LINK">External link</option>
              <option value="OTHER">Other</option>
            </Select>
          </Field>
          <Field label={type === "LINK" ? "URL" : "File path / URL"} required>
            <Input name="fileUrl" required placeholder={type === "LINK" ? "https://…" : "/docs/my-note.md or https://…"} />
          </Field>
        </div>
        <Field label="File name (optional)"><Input name="fileName" placeholder="lecture-05.md" /></Field>
        <Field label="Description"><Textarea name="description" placeholder="What is this material about?" /></Field>
      </form>
    </Modal>
  );
}

/* ================================================================== */
/* Announcements                                                       */
/* ================================================================== */
function AnnouncementsTab({ data }: { data: WorkspaceData }) {
  const [open, setOpen] = React.useState(false);
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted">Updates and notices for this course.</p>
        {data.canTeach && <Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> New announcement</Button>}
      </div>
      <div className="space-y-3.5">
        {data.announcements.map((a) => (
          <Card key={a.id} className="anim-fade-up p-5 sm:p-6">
            <div className="flex items-start gap-4">
              <Avatar name={a.author ?? "U"} color={a.authorColor} size={44} />
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-display text-[16px] font-bold text-ink">{a.title}</p>
                    <p className="mt-0.5 text-[12px] font-semibold text-muted">{a.author ?? "Faculty"} · {formatDate(a.createdAt)} · {timeAgo(a.createdAt)}</p>
                  </div>
                  {data.canTeach && (
                    <ServerButton variant="ghost" size="iconSm" confirm title="Delete announcement?" action={deleteAnnouncementAction.bind(null, a.id)}>
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </ServerButton>
                  )}
                </div>
                <p className="mt-2.5 whitespace-pre-line text-[14px] leading-relaxed text-body">{a.body}</p>
              </div>
            </div>
          </Card>
        ))}
        {data.announcements.length === 0 && <Card><EmptyState icon={Megaphone} title="No announcements" description="Course announcements will appear here." /></Card>}
      </div>
      {data.canTeach && <AnnouncementModal open={open} onClose={() => setOpen(false)} offeringId={data.offering.id} />}
    </div>
  );
}

function AnnouncementModal({ open, onClose, offeringId }: { open: boolean; onClose: () => void; offeringId: number }) {
  const toast = useToast();
  const [pending, startTransition] = React.useTransition();
  return (
    <Modal open={open} onClose={onClose} title="New course announcement"
      footer={<>
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button loading={pending} onClick={() => {
          const fd = new FormData(document.getElementById("ann-form") as HTMLFormElement);
          startTransition(async () => {
            const res = await saveAnnouncementAction({ scope: "COURSE", offeringId, title: fd.get("title"), body: fd.get("body") });
            toast(res.ok ? "success" : "error", res.message ?? "");
            if (res.ok) onClose();
          });
        }}><Send className="h-4 w-4" /> Publish</Button>
      </>}>
      <form id="ann-form" className="space-y-4">
        <Field label="Title" required><Input name="title" required placeholder="e.g. Class rescheduled to Friday" /></Field>
        <Field label="Message" required><Textarea name="body" required className="min-h-[140px]" placeholder="Write your announcement…" /></Field>
      </form>
    </Modal>
  );
}

/* ================================================================== */
/* Students / allocation                                               */
/* ================================================================== */
function StudentsTab({ data, viewer, people }: { data: WorkspaceData; viewer: SafeUser; people: PeopleOption[] }) {
  const [open, setOpen] = React.useState(false);
  const instructors = data.members.filter((m) => m.type === "INSTRUCTOR" && m.status === "ACTIVE");
  const tas = data.members.filter((m) => m.type === "TEACHING_ASSISTANT" && m.status === "ACTIVE");
  const learners = data.members.filter((m) => m.type === "LEARNER" && m.status === "ACTIVE");
  const isAdmin = viewer.role === "ADMIN";
  const iAmInstructor = data.myRole === "INSTRUCTOR";

  const canRemove = (type: string) => isAdmin || (iAmInstructor ? type !== "INSTRUCTOR" : type === "LEARNER");

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <Badge tone="blue"><ShieldCheck className="h-3 w-3" /> {instructors.length} Instructor{instructors.length !== 1 && "s"}</Badge>
          <Badge tone="violet"><Presentation className="h-3 w-3" /> {tas.length} TA{tas.length !== 1 && "s"}</Badge>
          <Badge tone="green"><Users className="h-3 w-3" /> {learners.length} Learners</Badge>
        </div>
        <Button onClick={() => setOpen(true)}><UserPlus className="h-4 w-4" /> Add member</Button>
      </div>

      <MemberGroup title="Instructors" icon={<ShieldCheck className="h-4.5 w-4.5 h-5 w-5 text-blue-600" />} members={instructors} canRemove={canRemove("INSTRUCTOR")} />
      <MemberGroup title="Teaching Assistants" icon={<Presentation className="h-5 w-5 text-violet-600" />} members={tas} canRemove={canRemove("TEACHING_ASSISTANT")} />
      <Card className="anim-fade-up overflow-hidden">
        <div className="flex items-center justify-between border-b border-line/70 px-5 py-4 sm:px-6">
          <h3 className="flex items-center gap-2 font-display text-[16px] font-bold text-ink"><Users className="h-5 w-5 text-emerald-600" /> Learners ({learners.length})</h3>
        </div>
        {/* Desktop table */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full">
            <thead className="bg-canvas/70">
              <tr>
                <th className="us-th">Student</th>
                <th className="us-th">Roll No</th>
                <th className="us-th">Email</th>
                <th className="us-th text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/70">
              {learners.map((m) => (
                <tr key={m.id} className="transition hover:bg-brand-50/30">
                  <td className="us-td">
                    <span className="flex items-center gap-3"><Avatar name={m.name} color={m.avatarColor} size={36} /><span className="font-bold text-ink">{m.name}</span></span>
                  </td>
                  <td className="us-td font-semibold">{m.rollNo ?? "—"}</td>
                  <td className="us-td text-muted">{m.email}</td>
                  <td className="us-td text-right">
                    {canRemove("LEARNER") && (
                      <ServerButton variant="danger" size="sm" confirm title={`Remove ${m.name}?`} message="Their assignment will be deactivated. Grades, submissions and attendance history are preserved." action={removeAssignmentAction.bind(null, m.id)}>
                        <UserMinus className="h-4 w-4" /> Remove
                      </ServerButton>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {/* Mobile cards */}
        <ul className="divide-y divide-line/70 md:hidden">
          {learners.map((m) => (
            <li key={m.id} className="flex items-center gap-3 px-4 py-3.5">
              <Avatar name={m.name} color={m.avatarColor} size={42} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] font-bold text-ink">{m.name}</p>
                <p className="truncate text-[12px] text-muted">{m.rollNo ?? m.email}</p>
              </div>
              {canRemove("LEARNER") && (
                <ServerButton variant="ghost" size="iconSm" confirm title={`Remove ${m.name}?`} message="Assignment deactivated; history preserved." action={removeAssignmentAction.bind(null, m.id)}>
                  <UserMinus className="h-4.5 w-4.5 h-5 w-5 text-red-500" />
                </ServerButton>
              )}
            </li>
          ))}
          {learners.length === 0 && <EmptyState icon={Users} title="No learners allocated" description="Add learners to this offering." />}
        </ul>
      </Card>

      <AddMemberModal open={open} onClose={() => setOpen(false)} offeringId={data.offering.id} people={people} canAssignInstructor={isAdmin} />
    </div>
  );
}

function MemberGroup({ title, icon, members, canRemove }: { title: string; icon: React.ReactNode; members: WorkspaceData["members"]; canRemove: boolean }) {
  if (members.length === 0) return null;
  return (
    <Card className="anim-fade-up overflow-hidden">
      <div className="flex items-center justify-between border-b border-line/70 px-5 py-4 sm:px-6">
        <h3 className="flex items-center gap-2 font-display text-[16px] font-bold text-ink">{icon} {title} ({members.length})</h3>
      </div>
      <ul className="divide-y divide-line/70">
        {members.map((m) => (
          <li key={m.id} className="flex items-center gap-3.5 px-5 py-3.5 sm:px-6">
            <Avatar name={m.name} color={m.avatarColor} size={42} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[14.5px] font-bold text-ink">{m.name}</p>
              <p className="flex flex-wrap items-center gap-x-2 text-[12px] text-muted">
                <Mail className="h-3 w-3" /> {m.email}
                {m.designation && <><span>·</span><span>{m.designation}</span></>}
                {m.rollNo && <><Hash className="h-3 w-3" /> {m.rollNo}</>}
              </p>
            </div>
            {canRemove && (
              <ServerButton variant="ghost" size="iconSm" confirm title={`Remove ${m.name}?`} message="Their assignment will be deactivated but academic history is preserved." action={removeAssignmentAction.bind(null, m.id)}>
                <UserMinus className="h-5 w-5 text-red-500" />
              </ServerButton>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}

function AddMemberModal({ open, onClose, offeringId, people, canAssignInstructor }: {
  open: boolean; onClose: () => void; offeringId: number; people: PeopleOption[]; canAssignInstructor: boolean;
}) {
  const toast = useToast();
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();
  const [userId, setUserId] = React.useState("");
  const [type, setType] = React.useState("LEARNER");
  const candidates = people;
  return (
    <Modal open={open} onClose={onClose} title="Allocate course member" subtitle="A person can hold separate LEARNER and TA records in this course."
      footer={<>
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button loading={pending} onClick={() => {
          if (!userId) { toast("error", "Select a user first."); return; }
          startTransition(async () => {
            const res = await assignMemberAction({ offeringId, userId: Number(userId), type });
            toast(res.ok ? "success" : "error", res.message ?? "");
            if (res.ok) { setUserId(""); router.refresh(); onClose(); }
          });
        }}><UserPlus className="h-4 w-4" /> Allocate</Button>
      </>}>
      <div className="space-y-4">
        <Field label="Assignment role" required>
          <Select value={type} onChange={(e) => setType(e.target.value)}>
            <option value="LEARNER">Learner (student)</option>
            <option value="TEACHING_ASSISTANT">Teaching Assistant (student teacher)</option>
            {canAssignInstructor && <option value="INSTRUCTOR">Instructor (faculty)</option>}
          </Select>
        </Field>
        <Field label="Select user" required>
          <Select value={userId} onChange={(e) => setUserId(e.target.value)}>
            <option value="">Choose a university user…</option>
            {candidates.map((p) => (
              <option key={p.id} value={p.id}>{p.name} — {p.email} ({p.role})</option>
            ))}
          </Select>
        </Field>
        <div className="rounded-xl bg-brand-50/70 px-4 py-3 text-[12.5px] leading-relaxed text-brand-800">
          Duplicate assignments of the same type are blocked. Removing a member deactivates the record instead of deleting grades, submissions or attendance.
        </div>
      </div>
    </Modal>
  );
}
