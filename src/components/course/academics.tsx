"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus, Trash2, ClipboardCheck, HelpCircle, CalendarCheck, BarChart3, Clock,
  CheckCircle2, AlertCircle, Pencil, Users, Save, ListChecks, FileQuestion,
  GraduationCap, ChevronDown, ChevronUp,
} from "lucide-react";
import {
  Card, Badge, Button, Modal, Field, Input, Textarea, Select, EmptyState, Avatar,
  ServerButton, useToast, ProgressBar,
} from "@/components/ui";
import {
  saveAssignmentAction, deleteAssignmentAction, saveQuizAction, deleteQuizAction,
  saveAttendanceAction, deleteAttendanceSessionAction, saveGradeAction, deleteGradeAction,
} from "@/app/actions/lms";
import { formatDate, formatTime, toLocalInputValue, cn, letterGrade } from "@/lib/utils";
import type { WorkspaceData } from "@/lib/queries";
import type { SafeUser } from "@/lib/auth";

type Data = WorkspaceData;

/* ================================================================== */
/* ASSIGNMENTS                                                         */
/* ================================================================== */
export function AssignmentsPanel({ data }: { data: Data; viewer: SafeUser }) {
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Data["assignments"][number] | null>(null);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">{data.assignments.length} assignments in this course.</p>
        {data.canTeach && (
          <Button onClick={() => { setEditing(null); setOpen(true); }}>
            <Plus className="h-4 w-4" /> New assignment
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4">
        {data.assignments.map((a) => {
          const duePast = a.dueDate && new Date(a.dueDate) < new Date();
          return (
            <Card key={a.id} className="anim-fade-up p-5 transition-shadow hover:shadow-pop sm:p-6">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
                  <ClipboardCheck className="h-6 w-6" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/assignments/${a.id}`} className="font-display text-[16.5px] font-bold text-ink hover:text-brand-700 sm:text-lg">{a.title}</Link>
                    {a.mySubmission && (
                      <Badge tone={a.mySubmission.status === "GRADED" ? "green" : a.mySubmission.status === "LATE" ? "amber" : "blue"}>
                        {a.mySubmission.status === "GRADED" ? `Graded ${a.mySubmission.pointsEarned}/${a.maxPoints}` : a.mySubmission.status === "LATE" ? "Submitted late" : "Submitted"}
                      </Badge>
                    )}
                    {!a.mySubmission && !data.canTeach && duePast && <Badge tone="red">Closed</Badge>}
                  </div>
                  {a.description && <p className="mt-1 line-clamp-2 text-[13.5px] text-muted">{a.description}</p>}
                  <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] font-semibold text-muted">
                    <span className={cn("inline-flex items-center gap-1.5", duePast && !a.mySubmission ? "text-red-500" : "")}>
                      <Clock className="h-3.5 w-3.5" /> Due {a.dueDate ? `${formatDate(a.dueDate)} · ${formatTime(a.dueDate)}` : "No due date"}
                    </span>
                    <span>Worth {a.maxPoints} pts</span>
                    {data.canTeach && <span className="text-brand-700">{a.submissionCount} submissions · {a.pendingCount} pending</span>}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {!data.canTeach && (
                    <Link href={`/assignments/${a.id}`} className="inline-flex h-10 items-center rounded-xl bg-brand-600 px-4 text-[13.5px] font-bold text-white transition hover:bg-brand-700">
                      {a.mySubmission ? "View submission" : "Submit work"}
                    </Link>
                  )}
                  {data.canTeach && (
                    <>
                      <Link href={`/assignments/${a.id}`} className="inline-flex h-10 items-center rounded-xl border border-line px-4 text-[13.5px] font-bold text-ink transition hover:border-brand-300 hover:text-brand-700">
                        Submissions ({a.submissionCount})
                      </Link>
                      <Button variant="ghost" size="icon" onClick={() => { setEditing(a); setOpen(true); }} aria-label="Edit assignment">
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <ServerButton variant="ghost" size="icon" confirm title="Delete assignment?" message="Submissions and grades for this assignment will also be removed." action={deleteAssignmentAction.bind(null, a.id)}>
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </ServerButton>
                    </>
                  )}
                </div>
              </div>
            </Card>
          );
        })}
        {data.assignments.length === 0 && (
          <Card><EmptyState icon={ClipboardCheck} title="No assignments yet" description={data.canTeach ? "Create your first assignment for this course." : "Assignments will appear here once published."} /></Card>
        )}
      </div>
      {data.canTeach && <AssignmentModal open={open} onClose={() => setOpen(false)} offeringId={data.offering.id} editing={editing} />}
    </div>
  );
}

function AssignmentModal({ open, onClose, offeringId, editing }: {
  open: boolean; onClose: () => void; offeringId: number; editing: Data["assignments"][number] | null;
}) {
  const toast = useToast();
  const [pending, startTransition] = React.useTransition();
  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [due, setDue] = React.useState("");
  const [points, setPoints] = React.useState(100);

  React.useEffect(() => {
    if (open) {
      setTitle(editing?.title ?? "");
      setDescription(editing?.description ?? "");
      setDue(editing?.dueDate ? toLocalInputValue(editing.dueDate) : "");
      setPoints(editing?.maxPoints ?? 100);
    }
  }, [open, editing]);

  return (
    <Modal open={open} onClose={onClose} size="lg" title={editing ? "Edit assignment" : "Create assignment"}
      footer={<>
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button loading={pending} onClick={() => startTransition(async () => {
          const res = await saveAssignmentAction({ id: editing?.id, offeringId, title, description, dueDate: due || null, maxPoints: points });
          toast(res.ok ? "success" : "error", res.message ?? "");
          if (res.ok) onClose();
        })}>{editing ? "Save changes" : "Publish assignment"}</Button>
      </>}>
      <div className="space-y-4">
        <Field label="Assignment title" required><Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Assignment 3 — Recursion" /></Field>
        <Field label="Instructions / description"><Textarea className="min-h-[120px]" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe the task, deliverables and submission format…" /></Field>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Due date & time"><Input type="datetime-local" value={due} onChange={(e) => setDue(e.target.value)} /></Field>
          <Field label="Maximum points"><Input type="number" min={1} value={points} onChange={(e) => setPoints(Number(e.target.value))} /></Field>
        </div>
      </div>
    </Modal>
  );
}

/* ================================================================== */
/* QUIZZES                                                             */
/* ================================================================== */
type QDraft = { text: string; type: "MULTIPLE_CHOICE" | "TRUE_FALSE" | "SHORT_ANSWER"; optionsText: string; correctIndex: number; correctText: string; points: number };
const newQuestion = (): QDraft => ({ text: "", type: "MULTIPLE_CHOICE", optionsText: "", correctIndex: 0, correctText: "", points: 10 });

export function QuizzesPanel({ data }: { data: Data; viewer: SafeUser }) {
  const [open, setOpen] = React.useState(false);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">{data.quizzes.length} quizzes · auto-graded objective questions.</p>
        {data.canTeach && <Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> New quiz</Button>}
      </div>
      <div className="grid grid-cols-1 gap-4">
        {data.quizzes.map((q) => (
          <Card key={q.id} className="anim-fade-up p-5 sm:p-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
                <HelpCircle className="h-6 w-6" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/quizzes/${q.id}`} className="font-display text-[16.5px] font-bold text-ink hover:text-brand-700 sm:text-lg">{q.title}</Link>
                  {q.myAttempt && <Badge tone="green"><CheckCircle2 className="h-3 w-3" /> {q.myAttempt.score}/{q.myAttempt.maxScore}</Badge>}
                </div>
                {q.description && <p className="mt-1 line-clamp-2 text-[13.5px] text-muted">{q.description}</p>}
                <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] font-semibold text-muted">
                  <span className="inline-flex items-center gap-1.5"><FileQuestion className="h-3.5 w-3.5" /> {q.questions.length} questions</span>
                  <span className="inline-flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" /> {q.durationMinutes} min</span>
                  <span>{q.maxPoints} pts</span>
                  {data.canTeach && <span className="text-brand-700">{q.attemptCount} attempts</span>}
                  {q.closeAt && <span>Closes {formatDate(q.closeAt)}</span>}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Link href={`/quizzes/${q.id}`} className="inline-flex h-10 items-center rounded-xl bg-brand-600 px-4 text-[13.5px] font-bold text-white transition hover:bg-brand-700">
                  {data.canTeach ? "Manage attempts" : q.myAttempt ? "Review attempt" : "Start quiz"}
                </Link>
                {data.canTeach && (
                  <ServerButton variant="ghost" size="icon" confirm title="Delete quiz?" message="Questions and attempts will be deleted." action={deleteQuizAction.bind(null, q.id)}>
                    <Trash2 className="h-4 w-4 text-red-500" />
                  </ServerButton>
                )}
              </div>
            </div>
          </Card>
        ))}
        {data.quizzes.length === 0 && <Card><EmptyState icon={HelpCircle} title="No quizzes yet" description={data.canTeach ? "Build a quiz with multiple choice, true/false and short answers." : "Quizzes will appear here."} /></Card>}
      </div>
      {data.canTeach && <QuizBuilder open={open} onClose={() => setOpen(false)} offeringId={data.offering.id} />}
    </div>
  );
}

function QuizBuilder({ open, onClose, offeringId }: { open: boolean; onClose: () => void; offeringId: number }) {
  const toast = useToast();
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();
  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [closeAt, setCloseAt] = React.useState("");
  const [duration, setDuration] = React.useState(20);
  const [questions, setQuestions] = React.useState<QDraft[]>([newQuestion()]);

  const updateQ = (i: number, patch: Partial<QDraft>) => setQuestions((qs) => qs.map((q, idx) => (idx === i ? { ...q, ...patch } : q)));
  const total = questions.reduce((s, q) => s + (Number(q.points) || 0), 0);

  return (
    <Modal open={open} onClose={onClose} size="xl" title="Create quiz" subtitle="Objective questions are auto-graded; short answers match the expected keyword.">
      <div className="space-y-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Quiz title" required className="sm:col-span-2"><Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Quiz 2 — Functions" /></Field>
          <Field label="Description" className="sm:col-span-2"><Input value={description} onChange={(e) => setDescription(e.target.value)} /></Field>
          <Field label="Closes at"><Input type="datetime-local" value={closeAt} onChange={(e) => setCloseAt(e.target.value)} /></Field>
          <Field label="Duration (minutes)"><Input type="number" min={1} value={duration} onChange={(e) => setDuration(Number(e.target.value))} /></Field>
        </div>

        <div className="space-y-4">
          {questions.map((q, i) => (
            <div key={i} className="rounded-2xl border border-line bg-canvas/60 p-4">
              <div className="mb-3 flex items-center justify-between">
                <p className="flex items-center gap-2 text-[13px] font-bold text-ink"><ListChecks className="h-4 w-4 text-brand-600" /> Question {i + 1}</p>
                <button type="button" onClick={() => setQuestions((qs) => qs.filter((_, idx) => idx !== i))} className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-500" aria-label="Remove question">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-3">
                <Input value={q.text} onChange={(e) => updateQ(i, { text: e.target.value })} placeholder="Question text" />
                <div className="grid grid-cols-2 gap-3">
                  <Select value={q.type} onChange={(e) => updateQ(i, { type: e.target.value as QDraft["type"] })}>
                    <option value="MULTIPLE_CHOICE">Multiple choice</option>
                    <option value="TRUE_FALSE">True / False</option>
                    <option value="SHORT_ANSWER">Short answer</option>
                  </Select>
                  <Input type="number" min={1} value={q.points} onChange={(e) => updateQ(i, { points: Number(e.target.value) })} placeholder="Points" />
                </div>
                {q.type === "MULTIPLE_CHOICE" && (
                  <>
                    <Input value={q.optionsText} onChange={(e) => updateQ(i, { optionsText: e.target.value })} placeholder="Options separated by commas (e.g. 2 bytes, 4 bytes, 8 bytes)" />
                    <Field label="Correct option">
                      <Select value={q.correctIndex} onChange={(e) => updateQ(i, { correctIndex: Number(e.target.value) })}>
                        {q.optionsText.split(",").map((o, idx) => o.trim()).filter(Boolean).map((o, idx) => (
                          <option key={idx} value={idx}>{idx + 1}. {o}</option>
                        ))}
                        {!q.optionsText && <option value={0}>Add options first</option>}
                      </Select>
                    </Field>
                  </>
                )}
                {q.type === "TRUE_FALSE" && (
                  <Field label="Correct answer">
                    <Select value={q.correctIndex} onChange={(e) => updateQ(i, { correctIndex: Number(e.target.value) })}>
                      <option value={0}>True</option>
                      <option value={1}>False</option>
                    </Select>
                  </Field>
                )}
                {q.type === "SHORT_ANSWER" && (
                  <Input value={q.correctText} onChange={(e) => updateQ(i, { correctText: e.target.value })} placeholder="Expected answer keyword (e.g. printf)" />
                )}
              </div>
            </div>
          ))}
          <Button type="button" variant="outline" className="w-full border-dashed" onClick={() => setQuestions((qs) => [...qs, newQuestion()])}>
            <Plus className="h-4 w-4" /> Add question
          </Button>
        </div>
      </div>
      <div className="mt-6 flex flex-col-reverse gap-2.5 border-t border-line/70 pt-5 sm:flex-row sm:justify-end">
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button loading={pending} onClick={() => startTransition(async () => {
          if (!title.trim()) { toast("error", "Add a quiz title."); return; }
          if (questions.some((q) => !q.text.trim())) { toast("error", "Every question needs text."); return; }
          const payload = {
            offeringId, title, description, closeAt: closeAt || null, durationMinutes: duration,
            questions: questions.map((q) => ({
              text: q.text, type: q.type, points: q.points,
              options: q.type === "MULTIPLE_CHOICE" ? q.optionsText.split(",").map((s) => s.trim()).filter(Boolean) : undefined,
              correctIndex: q.type === "SHORT_ANSWER" ? null : q.correctIndex,
              correctText: q.type === "SHORT_ANSWER" ? q.correctText : null,
            })),
          };
          const res = await saveQuizAction(payload);
          toast(res.ok ? "success" : "error", res.message ?? "");
          if (res.ok) { onClose(); router.refresh(); }
        })}>Save quiz · {total} pts</Button>
      </div>
    </Modal>
  );
}

/* ================================================================== */
/* ATTENDANCE                                                          */
/* ================================================================== */
const ATT_STYLES: Record<string, string> = {
  PRESENT: "bg-emerald-50 text-emerald-700 border-emerald-200",
  ABSENT: "bg-red-50 text-red-700 border-red-200",
  LATE: "bg-amber-50 text-amber-700 border-amber-200",
  EXCUSED: "bg-blue-50 text-blue-700 border-blue-200",
};

export function AttendancePanel({ data, viewer }: { data: Data; viewer: SafeUser }) {
  const [open, setOpen] = React.useState(false);
  const isLearner = data.myRole === "LEARNER";
  const myRecords = data.attendance.flatMap((s) => s.records.filter((r) => r.studentId === viewer.id).map((r) => ({ ...r, date: s.date, topic: s.topic, sessionId: s.id })));
  const myPct = myRecords.length ? Math.round((myRecords.filter((r) => r.status === "PRESENT" || r.status === "LATE").length / myRecords.length) * 100) : null;

  return (
    <div className="space-y-4">
      {isLearner ? (
        <>
          <Card className="anim-fade-up p-6">
            <div className="flex flex-col items-center gap-6 sm:flex-row sm:gap-10">
              <div className="relative flex h-32 w-32 items-center justify-center">
                <svg viewBox="0 0 120 120" className="h-32 w-32 -rotate-90">
                  <circle cx="60" cy="60" r="52" fill="none" stroke="#EEF2F7" strokeWidth="12" />
                  <circle cx="60" cy="60" r="52" fill="none" stroke="#6D3BEE" strokeWidth="12" strokeLinecap="round"
                    strokeDasharray={`${((myPct ?? 0) / 100) * 326.7} 326.7`} className="transition-all duration-700" />
                </svg>
                <span className="absolute font-display text-3xl font-bold text-ink">{myPct ?? "—"}{myPct != null && "%"}</span>
              </div>
              <div className="flex-1 text-center sm:text-left">
                <h3 className="font-display text-xl font-bold text-ink">Your attendance</h3>
                <p className="mt-1 text-sm text-muted">{myRecords.length} sessions recorded for this course. Minimum 75% is required.</p>
                <div className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start">
                  {(["PRESENT", "LATE", "ABSENT", "EXCUSED"] as const).map((st) => (
                    <Badge key={st} tone={st === "PRESENT" ? "green" : st === "LATE" ? "amber" : st === "ABSENT" ? "red" : "blue"}>
                      {myRecords.filter((r) => r.status === st).length} {st.charAt(0) + st.slice(1).toLowerCase()}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          </Card>
          <Card className="overflow-hidden">
            <div className="border-b border-line/70 px-5 py-4 sm:px-6"><h3 className="font-display text-[16px] font-bold">Session history</h3></div>
            <ul className="divide-y divide-line/70">
              {myRecords.map((r) => (
                <li key={r.id} className="flex items-center gap-3.5 px-5 py-3.5 sm:px-6">
                  <span className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl bg-canvas text-ink">
                    <span className="text-[9px] font-bold uppercase text-muted">{formatDate(r.date).slice(0, 3)}</span>
                    <span className="font-display text-base font-bold leading-none">{new Date(r.date).getDate()}</span>
                  </span>
                  <div className="min-w-0 flex-1"><p className="truncate text-[14px] font-bold text-ink">{r.topic ?? "Class session"}</p><p className="text-[12px] text-muted">{formatDate(r.date)}</p></div>
                  <span className={cn("rounded-full border px-3 py-1 text-[11px] font-bold", ATT_STYLES[r.status])}>{r.status}</span>
                </li>
              ))}
              {myRecords.length === 0 && <EmptyState icon={CalendarCheck} title="No attendance recorded yet" />}
            </ul>
          </Card>
        </>
      ) : (
        <>
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted">{data.attendance.length} sessions · {data.learners.length} learners on roster.</p>
            <Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Mark attendance</Button>
          </div>
          <div className="grid grid-cols-1 gap-4">
            {data.attendance.map((s) => <SessionCard key={s.id} data={data} session={s} />)}
            {data.attendance.length === 0 && <Card><EmptyState icon={CalendarCheck} title="No sessions yet" description="Mark attendance for your first class session." /></Card>}
          </div>
          <AttendanceModal open={open} onClose={() => setOpen(false)} data={data} />
        </>
      )}
    </div>
  );
}

function SessionCard({ data, session }: { data: Data; session: Data["attendance"][number] }) {
  const [expanded, setExpanded] = React.useState(false);
  return (
    <Card className="anim-fade-up overflow-hidden">
      <button onClick={() => setExpanded((e) => !e)} className="flex w-full items-center gap-4 px-5 py-4 text-left transition hover:bg-canvas/60 sm:px-6">
        <span className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
          <span className="text-[9px] font-bold uppercase">{formatDate(session.date).slice(0, 3)}</span>
          <span className="font-display text-lg font-bold leading-none">{new Date(session.date).getDate()}</span>
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-[15.5px] font-bold text-ink">{session.topic ?? "Class session"}</p>
          <p className="text-[12.5px] text-muted">{formatDate(session.date)} · {session.records.length} marked</p>
        </div>
        {expanded ? <ChevronUp className="h-5 w-5 text-slate-400" /> : <ChevronDown className="h-5 w-5 text-slate-400" />}
        <ServerButton variant="ghost" size="iconSm" confirm title="Delete session?" action={deleteAttendanceSessionAction.bind(null, session.id)}>
          <Trash2 className="h-4 w-4 text-red-500" />
        </ServerButton>
      </button>
      {expanded && (
        <div className="grid grid-cols-1 gap-2 border-t border-line/70 bg-canvas/50 px-5 py-4 sm:grid-cols-2 sm:px-6">
          {session.records.map((r) => (
            <div key={r.id} className="flex items-center gap-3 rounded-xl bg-white px-3 py-2 ring-1 ring-line/70">
              <Avatar name={r.name} color={r.avatarColor} size={32} />
              <span className="min-w-0 flex-1 truncate text-[13px] font-bold text-ink">{r.name}</span>
              <span className={cn("rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold", ATT_STYLES[r.status])}>{r.status}</span>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

function AttendanceModal({ open, onClose, data }: { open: boolean; onClose: () => void; data: Data }) {
  const toast = useToast();
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();
  const [date, setDate] = React.useState(new Date().toISOString().slice(0, 10));
  const [topic, setTopic] = React.useState("");
  const [statuses, setStatuses] = React.useState<Record<number, "PRESENT" | "ABSENT" | "LATE" | "EXCUSED">>({});
  const statusOf = (id: number) => statuses[id] ?? "PRESENT";

  return (
    <Modal open={open} onClose={onClose} size="lg" title="Mark attendance" subtitle="Defaults to Present — change any exceptions.">
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Session date" required><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
          <Field label="Topic"><Input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="e.g. Recursion & stack frames" /></Field>
        </div>
        <div className="max-h-[46vh] space-y-2 overflow-y-auto pr-1">
          {data.learners.map((l) => (
            <div key={l.userId} className="flex items-center gap-3 rounded-2xl border border-line/80 px-3 py-2.5">
              <Avatar name={l.name} color={l.avatarColor} size={38} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13.5px] font-bold text-ink">{l.name}</p>
                <p className="truncate text-[11.5px] text-muted">{l.rollNo ?? l.email}</p>
              </div>
              <div className="flex rounded-xl bg-slate-100 p-1">
                {(["PRESENT", "LATE", "ABSENT", "EXCUSED"] as const).map((st) => (
                  <button key={st} type="button" onClick={() => setStatuses((m) => ({ ...m, [l.userId]: st }))}
                    className={cn("rounded-lg px-2 py-1.5 text-[10.5px] font-bold transition sm:px-2.5", statusOf(l.userId) === st ? cn("bg-white shadow-card", st === "PRESENT" ? "text-emerald-600" : st === "LATE" ? "text-amber-600" : st === "ABSENT" ? "text-red-600" : "text-blue-600") : "text-slate-400 hover:text-ink")}>
                    {st[0]}{st.slice(1).toLowerCase().slice(1)}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-6 flex flex-col-reverse gap-2.5 border-t border-line/70 pt-5 sm:flex-row sm:justify-end">
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button loading={pending} onClick={() => startTransition(async () => {
          const res = await saveAttendanceAction({
            offeringId: data.offering.id, date, topic,
            records: data.learners.map((l) => ({ studentId: l.userId, status: statusOf(l.userId) })),
          });
          toast(res.ok ? "success" : "error", res.message ?? "");
          if (res.ok) { onClose(); router.refresh(); }
        })}><Save className="h-4 w-4" /> Save attendance</Button>
      </div>
    </Modal>
  );
}

/* ================================================================== */
/* GRADES / RESULTS                                                    */
/* ================================================================== */
export function GradesPanel({ data, viewer }: { data: Data; viewer: SafeUser }) {
  const [open, setOpen] = React.useState(false);
  const [presetStudent, setPresetStudent] = React.useState<number | undefined>();
  const isLearner = data.myRole === "LEARNER";
  const myGB = data.gradebook.find((g) => g.learner.userId === viewer.id);
  const myManual = data.grades.filter((g) => g.studentId === viewer.id);

  if (isLearner) {
    const rows = [
      ...(myGB?.submissions.filter((s) => s.points != null).map((s) => ({ kind: "Assignment", title: s.title, score: Number(s.points), max: s.max })) ?? []),
      ...(myGB?.attempts.map((a) => ({ kind: "Quiz", title: a.title, score: a.score, max: a.max })) ?? []),
      ...myManual.map((g) => ({ kind: g.itemType, title: g.title, score: Number(g.score), max: Number(g.maxScore), letter: g.letterGrade })),
    ];
    const avg = rows.length ? Math.round((rows.reduce((a, r) => a + (r.score / r.max) * 100, 0) / rows.length) * 10) / 10 : null;
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
          <Card className="p-5 text-center"><p className="font-display text-3xl font-bold text-brand-700">{avg != null ? `${avg}%` : "—"}</p><p className="mt-1 text-[12px] font-bold uppercase tracking-wide text-muted">Course average</p></Card>
          <Card className="p-5 text-center"><p className="font-display text-3xl font-bold text-emerald-600">{avg != null ? letterGrade(avg) : "—"}</p><p className="mt-1 text-[12px] font-bold uppercase tracking-wide text-muted">Letter grade</p></Card>
          <Card className="p-5 text-center"><p className="font-display text-3xl font-bold text-ink">{rows.length}</p><p className="mt-1 text-[12px] font-bold uppercase tracking-wide text-muted">Graded items</p></Card>
          <Card className="p-5 text-center"><p className="font-display text-3xl font-bold text-blue-600">{myGB?.attendancePct != null ? `${myGB.attendancePct}%` : "—"}</p><p className="mt-1 text-[12px] font-bold uppercase tracking-wide text-muted">Attendance</p></Card>
        </div>
        <Card className="overflow-hidden">
          <div className="border-b border-line/70 px-5 py-4 sm:px-6"><h3 className="flex items-center gap-2 font-display text-[16px] font-bold"><GraduationCap className="h-5 w-5 text-brand-600" /> Your results — {data.offering.courseTitle}</h3></div>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full">
              <thead className="bg-canvas/70"><tr><th className="us-th">Assessment</th><th className="us-th">Type</th><th className="us-th">Score</th><th className="us-th">Percentage</th><th className="us-th">Grade</th></tr></thead>
              <tbody className="divide-y divide-line/70">
                {rows.map((r, i) => {
                  const p = Math.round((r.score / r.max) * 100);
                  return (
                    <tr key={i}>
                      <td className="us-td font-bold text-ink">{r.title}</td>
                      <td className="us-td"><Badge tone="slate">{r.kind}</Badge></td>
                      <td className="us-td font-bold">{r.score}/{r.max}</td>
                      <td className="us-td"><div className="flex items-center gap-2"><ProgressBar value={p} className="w-24" /><span className="text-[13px] font-bold">{p}%</span></div></td>
                      <td className="us-td"><Badge tone={p >= 70 ? "green" : p >= 50 ? "amber" : "red"}>{(r as any).letter ?? letterGrade(p)}</Badge></td>
                    </tr>
                  );
                })}
                {rows.length === 0 && <tr><td colSpan={5}><EmptyState icon={BarChart3} title="No grades published yet" /></td></tr>}
              </tbody>
            </table>
          </div>
          <ul className="divide-y divide-line/70 md:hidden">
            {rows.map((r, i) => {
              const p = Math.round((r.score / r.max) * 100);
              return (
                <li key={i} className="flex items-center gap-3 px-4 py-3.5">
                  <div className="min-w-0 flex-1"><p className="truncate text-[14px] font-bold text-ink">{r.title}</p><p className="text-[12px] text-muted">{r.kind} · {r.score}/{r.max}</p></div>
                  <Badge tone={p >= 70 ? "green" : p >= 50 ? "amber" : "red"}>{(r as any).letter ?? letterGrade(p)}</Badge>
                </li>
              );
            })}
            {rows.length === 0 && <EmptyState icon={BarChart3} title="No grades yet" />}
          </ul>
        </Card>
      </div>
    );
  }

  // Teacher gradebook
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted">Gradebook · continuous assessment and manual entries.</p>
        <Button onClick={() => { setPresetStudent(undefined); setOpen(true); }}><Plus className="h-4 w-4" /> Add grade</Button>
      </div>
      <Card className="overflow-hidden">
        <div className="border-b border-line/70 px-5 py-4 sm:px-6"><h3 className="flex items-center gap-2 font-display text-[16px] font-bold"><Users className="h-5 w-5 text-brand-600" /> Class gradebook</h3></div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px]">
            <thead className="bg-canvas/70">
              <tr>
                <th className="us-th">Student</th>
                <th className="us-th">Roll No</th>
                <th className="us-th">Assessments</th>
                <th className="us-th">Average</th>
                <th className="us-th">Letter</th>
                <th className="us-th">Attendance</th>
                <th className="us-th text-right">Add</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/70">
              {data.gradebook.map((g) => (
                <tr key={g.learner.userId} className="transition hover:bg-brand-50/30">
                  <td className="us-td"><span className="flex items-center gap-3"><Avatar name={g.learner.name} color={g.learner.avatarColor} size={34} /><span className="font-bold text-ink">{g.learner.name}</span></span></td>
                  <td className="us-td font-semibold">{g.learner.rollNo ?? "—"}</td>
                  <td className="us-td">{g.submissions.filter((s) => s.points != null).length + g.attempts.length + data.grades.filter((x) => x.studentId === g.learner.userId).length}</td>
                  <td className="us-td">
                    {g.averagePct != null ? (
                      <span className="flex items-center gap-2"><ProgressBar value={g.averagePct} className="w-20" /><span className="text-[13px] font-bold">{g.averagePct}%</span></span>
                    ) : <span className="text-slate-400">—</span>}
                  </td>
                  <td className="us-td">{g.averagePct != null ? <Badge tone={g.averagePct >= 70 ? "green" : g.averagePct >= 50 ? "amber" : "red"}>{letterGrade(g.averagePct)}</Badge> : "—"}</td>
                  <td className="us-td">{g.attendancePct != null ? <Badge tone={g.attendancePct >= 75 ? "green" : "red"}>{g.attendancePct}%</Badge> : "—"}</td>
                  <td className="us-td text-right">
                    <Button size="sm" variant="outline" onClick={() => { setPresetStudent(g.learner.userId); setOpen(true); }}><Plus className="h-3.5 w-3.5" /> Grade</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="border-b border-line/70 px-5 py-4 sm:px-6"><h3 className="font-display text-[16px] font-bold">Manual grade entries</h3></div>
        <ul className="divide-y divide-line/70">
          {data.grades.map((g) => {
            const stu = data.members.find((m) => m.userId === g.studentId);
            return (
              <li key={g.id} className="flex items-center gap-3.5 px-5 py-3.5 sm:px-6">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 font-display text-[13px] font-bold text-amber-700">{g.letterGrade ?? letterGrade(Number(g.score), Number(g.maxScore))}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-bold text-ink">{g.title} <span className="ml-1 text-[11px] font-bold uppercase text-muted">{g.itemType}</span></p>
                  <p className="truncate text-[12px] text-muted">{stu?.name ?? "Student"} · {Number(g.score)}/{Number(g.maxScore)} {g.term ? `· ${g.term}` : ""}</p>
                </div>
                <ServerButton variant="ghost" size="iconSm" confirm title="Delete grade entry?" action={deleteGradeAction.bind(null, g.id)}>
                  <Trash2 className="h-4 w-4 text-red-500" />
                </ServerButton>
              </li>
            );
          })}
          {data.grades.length === 0 && <EmptyState icon={BarChart3} title="No manual grades" description="Add midterm, final or project grades." />}
        </ul>
      </Card>
      <GradeModal open={open} onClose={() => setOpen(false)} data={data} presetStudent={presetStudent} />
    </div>
  );
}

function GradeModal({ open, onClose, data, presetStudent }: { open: boolean; onClose: () => void; data: Data; presetStudent?: number }) {
  const toast = useToast();
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();
  const [studentId, setStudentId] = React.useState<number | "">("");
  const [title, setTitle] = React.useState("");
  const [itemType, setItemType] = React.useState("MIDTERM");
  const [score, setScore] = React.useState(0);
  const [maxScore, setMaxScore] = React.useState(100);

  React.useEffect(() => { if (open) { setStudentId(presetStudent ?? ""); setTitle(""); setScore(0); setMaxScore(100); setItemType("MIDTERM"); } }, [open, presetStudent]);

  return (
    <Modal open={open} onClose={onClose} title="Add grade entry">
      <div className="space-y-4">
        <Field label="Student" required>
          <Select value={studentId} onChange={(e) => setStudentId(Number(e.target.value))}>
            <option value="">Select learner…</option>
            {data.learners.map((l) => <option key={l.userId} value={l.userId}>{l.name} ({l.rollNo ?? l.email})</option>)}
          </Select>
        </Field>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Assessment" required className="sm:col-span-2"><Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Midterm Examination" /></Field>
          <Field label="Type"><Select value={itemType} onChange={(e) => setItemType(e.target.value)}>
            <option value="MIDTERM">Midterm</option><option value="FINAL">Final</option><option value="PROJECT">Project</option>
            <option value="ASSIGNMENT">Assignment</option><option value="QUIZ">Quiz</option><option value="OTHER">Other</option>
          </Select></Field>
          <Field label="Term"><Input placeholder="2026 Fall" /></Field>
          <Field label="Score"><Input type="number" min={0} value={score} onChange={(e) => setScore(Number(e.target.value))} /></Field>
          <Field label="Max score"><Input type="number" min={1} value={maxScore} onChange={(e) => setMaxScore(Number(e.target.value))} /></Field>
        </div>
        {maxScore > 0 && score > 0 && (
          <div className="flex items-center justify-between rounded-2xl bg-brand-50 px-4 py-3">
            <span className="text-[13px] font-bold text-brand-800">Calculated letter grade</span>
            <Badge tone="brand" className="text-sm">{letterGrade(score, maxScore)} · {Math.round((score / maxScore) * 100)}%</Badge>
          </div>
        )}
      </div>
      <div className="mt-6 flex flex-col-reverse gap-2.5 border-t border-line/70 pt-5 sm:flex-row sm:justify-end">
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button loading={pending} onClick={() => startTransition(async () => {
          if (!studentId || !title.trim()) { toast("error", "Choose a student and add a title."); return; }
          const res = await saveGradeAction({ offeringId: data.offering.id, studentId, title, itemType, score, maxScore });
          toast(res.ok ? "success" : "error", res.message ?? "");
          if (res.ok) { onClose(); router.refresh(); }
        })}>Save grade</Button>
      </div>
    </Modal>
  );
}
