"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Clock, Send, CheckCircle2, Star, MessageSquare, FileText, User } from "lucide-react";
import { Card, Badge, Button, Field, Textarea, Input, Avatar, useToast } from "@/components/ui";
import { submitAssignmentAction, gradeSubmissionAction } from "@/app/actions/lms";
import { formatDate, formatTime, cn } from "@/lib/utils";
import type { getAssignmentDetail } from "@/lib/queries";

type Detail = NonNullable<Awaited<ReturnType<typeof getAssignmentDetail>>>;

export default function AssignmentDetail({ data }: { data: Detail }) {
  const toast = useToast();
  const router = useRouter();
  const a = data.assignment;
  const [content, setContent] = React.useState(data.mySubmission?.content ?? "");
  const [fileUrl, setFileUrl] = React.useState(data.mySubmission?.fileUrl ?? "");
  const [fileName, setFileName] = React.useState(data.mySubmission?.fileName ?? "");
  const [pending, startTransition] = React.useTransition();
  const graded = data.mySubmission?.status === "GRADED";

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <Link href="/assignments" className="inline-flex items-center gap-2 text-[13.5px] font-bold text-muted transition hover:text-brand-700">
        <ArrowLeft className="h-4 w-4" /> All assignments
      </Link>

      <Card className="anim-fade-up overflow-hidden">
        <div className="h-1.5 bg-gradient-to-r from-brand-500 to-violet-600" />
        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="brand">{data.courseCode}</Badge>
            <Badge tone="slate">{data.courseTitle}</Badge>
            <Badge tone="slate">Section via course</Badge>
          </div>
          <h1 className="mt-3 font-display text-2xl font-bold tracking-tight text-ink sm:text-[30px]">{a.title}</h1>
          {a.description && <p className="mt-3 whitespace-pre-line text-[14.5px] leading-relaxed text-body">{a.description}</p>}
          <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-[13px] font-semibold text-muted">
            <span className="inline-flex items-center gap-2"><Clock className="h-4 w-4 text-brand-500" /> Due {a.dueDate ? `${formatDate(a.dueDate)} · ${formatTime(a.dueDate)}` : "No due date"}</span>
            <span className="inline-flex items-center gap-2"><Star className="h-4 w-4 text-amber-500" /> {a.maxPoints} points</span>
          </div>
        </div>
      </Card>

      {/* Student submission */}
      {!data.canTeach && (
        <Card className="anim-fade-up p-6 sm:p-8">
          <h2 className="flex items-center gap-2.5 font-display text-lg font-bold text-ink">
            <Send className="h-5 w-5 text-brand-600" /> Your submission
          </h2>
          {data.mySubmission && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Badge tone={data.mySubmission.status === "GRADED" ? "green" : data.mySubmission.status === "LATE" ? "amber" : "blue"}>
                Status: {data.mySubmission.status}
              </Badge>
              <span className="text-[12.5px] text-muted">Submitted {formatDate(data.mySubmission.submittedAt)} · {formatTime(data.mySubmission.submittedAt)}</span>
            </div>
          )}
          {graded && data.mySubmission && (
            <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5">
              <div className="flex items-center justify-between">
                <p className="flex items-center gap-2 font-display text-lg font-bold text-emerald-800"><CheckCircle2 className="h-5 w-5" /> Graded</p>
                <p className="font-display text-2xl font-bold text-emerald-700">{data.mySubmission.pointsEarned}<span className="text-base text-emerald-500">/{a.maxPoints}</span></p>
              </div>
              {data.mySubmission.feedback && <p className="mt-2 flex gap-2 text-[13.5px] leading-relaxed text-emerald-900"><MessageSquare className="mt-0.5 h-4 w-4 shrink-0" /> {data.mySubmission.feedback}</p>}
            </div>
          )}
          <div className="mt-5 space-y-4">
            <Field label="Answer / notes" required>
              <Textarea className="min-h-[160px]" value={content} disabled={graded} onChange={(e) => setContent(e.target.value)} placeholder="Write your solution, explanation or summary here…" />
            </Field>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Attachment link" hint="Paste a link to your file (Drive, GitHub, …) or an uploaded path.">
                <Input value={fileUrl} disabled={graded} onChange={(e) => setFileUrl(e.target.value)} placeholder="https://…" />
              </Field>
              <Field label="File name (optional)">
                <Input value={fileName} disabled={graded} onChange={(e) => setFileName(e.target.value)} placeholder="assignment-1.pdf" />
              </Field>
            </div>
            {!graded && (
              <Button size="lg" loading={pending} onClick={() => startTransition(async () => {
                const res = await submitAssignmentAction({ assignmentId: a.id, content, fileUrl, fileName });
                toast(res.ok ? "success" : "error", res.message ?? "");
                if (res.ok) router.refresh();
              })}>
                <Send className="h-4 w-4" /> {data.mySubmission ? "Resubmit work" : "Submit assignment"}
              </Button>
            )}
          </div>
        </Card>
      )}

      {/* Teacher grading */}
      {data.canTeach && (
        <Card className="anim-fade-up overflow-hidden">
          <div className="border-b border-line/70 px-6 py-5">
            <h2 className="font-display text-lg font-bold text-ink">Submissions ({data.submissions.length})</h2>
            <p className="mt-0.5 text-[13px] text-muted">Review work, provide feedback and release grades.</p>
          </div>
          <div className="divide-y divide-line/70">
            {data.submissions.map(({ submission: s, studentName, avatarColor, rollNo }) => (
              <GradingRow key={s.id} submission={s} studentName={studentName} avatarColor={avatarColor} rollNo={rollNo} maxPoints={a.maxPoints} onGraded={() => router.refresh()} />
            ))}
            {data.submissions.length === 0 && (
              <div className="flex flex-col items-center px-6 py-14 text-center">
                <User className="h-10 w-10 text-slate-300" />
                <p className="mt-3 text-sm font-semibold text-muted">No submissions yet.</p>
              </div>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}

function GradingRow({ submission: s, studentName, avatarColor, rollNo, maxPoints, onGraded }: {
  submission: Detail["submissions"][number]["submission"];
  studentName: string; avatarColor: string | null; rollNo: string | null; maxPoints: number; onGraded: () => void;
}) {
  const toast = useToast();
  const [open, setOpen] = React.useState(false);
  const [points, setPoints] = React.useState(s.pointsEarned ?? 0);
  const [feedback, setFeedback] = React.useState(s.feedback ?? "");
  const [pending, startTransition] = React.useTransition();
  const graded = s.status === "GRADED";

  return (
    <div className="px-5 py-5 sm:px-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
        <Avatar name={studentName} color={avatarColor} size={42} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[15px] font-bold text-ink">{studentName}</p>
            {rollNo && <span className="text-[12px] font-semibold text-muted">{rollNo}</span>}
            <Badge tone={graded ? "green" : s.status === "LATE" ? "amber" : "blue"}>{s.status}</Badge>
            {graded && <span className="font-display text-[15px] font-bold text-emerald-700">{s.pointsEarned}/{maxPoints}</span>}
          </div>
          <p className="mt-2 whitespace-pre-line rounded-xl bg-canvas p-3.5 text-[13.5px] leading-relaxed text-body">{s.content || "No text answer provided."}</p>
          {s.fileUrl && (
            <a href={s.fileUrl} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-[12.5px] font-bold text-brand-700 transition hover:bg-brand-50">
              <FileText className="h-4 w-4" /> {s.fileName ?? "Attachment"}
            </a>
          )}
          <p className="mt-2 text-[11.5px] text-slate-400">Submitted {formatDate(s.submittedAt)} · {formatTime(s.submittedAt)}</p>

          {open && (
            <div className="anim-fade-up mt-4 space-y-3 rounded-2xl border border-brand-100 bg-brand-50/40 p-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-[160px_1fr]">
                <Field label={`Score / ${maxPoints}`}>
                  <Input type="number" min={0} max={maxPoints} value={points} onChange={(e) => setPoints(Number(e.target.value))} />
                </Field>
                <Field label="Feedback">
                  <Input value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder="Constructive feedback for the student…" />
                </Field>
              </div>
              <div className="flex gap-2">
                <Button size="sm" loading={pending} onClick={() => startTransition(async () => {
                  const res = await gradeSubmissionAction({ submissionId: s.id, pointsEarned: points, feedback });
                  toast(res.ok ? "success" : "error", res.message ?? "");
                  if (res.ok) { setOpen(false); onGraded(); }
                })}><CheckCircle2 className="h-4 w-4" /> Save grade</Button>
                <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
              </div>
            </div>
          )}
        </div>
        {!open && (
          <Button variant={graded ? "outline" : "primary"} size="sm" onClick={() => setOpen(true)}>
            {graded ? "Update grade" : "Grade"}
          </Button>
        )}
      </div>
    </div>
  );
}
