"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Clock, CheckCircle2, XCircle, Send, HelpCircle, Trophy, Users } from "lucide-react";
import { Card, Badge, Button, Avatar, useToast } from "@/components/ui";
import { submitQuizAction } from "@/app/actions/lms";
import { cn } from "@/lib/utils";
import type { getQuizDetail } from "@/lib/queries";

type Detail = NonNullable<Awaited<ReturnType<typeof getQuizDetail>>>;

export default function QuizRunner({ data }: { data: Detail }) {
  const toast = useToast();
  const router = useRouter();
  const quiz = data.quiz;
  const [answers, setAnswers] = React.useState<Record<string, string>>({});
  const [pending, startTransition] = React.useTransition();
  const [result, setResult] = React.useState<{ score: number; max: number } | null>(
    data.myAttempt ? { score: data.myAttempt.score, max: data.myAttempt.maxScore } : null
  );

  /* ------------------------- Teacher view ------------------------- */
  if (data.canTeach) {
    return (
      <div className="mx-auto max-w-5xl space-y-5">
        <Link href="/quizzes" className="inline-flex items-center gap-2 text-[13.5px] font-bold text-muted transition hover:text-brand-700">
          <ArrowLeft className="h-4 w-4" /> All quizzes
        </Link>
        <Card className="anim-fade-up p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="brand">{data.courseCode}</Badge>
            <Badge tone="slate">{data.courseTitle}</Badge>
          </div>
          <h1 className="mt-3 font-display text-2xl font-bold text-ink sm:text-[28px]">{quiz.title}</h1>
          {quiz.description && <p className="mt-2 text-sm text-muted">{quiz.description}</p>}
          <div className="mt-4 flex flex-wrap gap-4 text-[13px] font-semibold text-muted">
            <span className="inline-flex items-center gap-1.5"><HelpCircle className="h-4 w-4 text-brand-500" /> {data.questions.length} questions</span>
            <span className="inline-flex items-center gap-1.5"><Clock className="h-4 w-4 text-brand-500" /> {quiz.durationMinutes} min</span>
            <span className="inline-flex items-center gap-1.5"><Trophy className="h-4 w-4 text-amber-500" /> {quiz.maxPoints} pts</span>
            <span className="inline-flex items-center gap-1.5"><Users className="h-4 w-4 text-blue-500" /> {data.attempts.length} attempts</span>
          </div>
        </Card>

        <Card className="overflow-hidden">
          <div className="border-b border-line/70 px-6 py-5"><h2 className="font-display text-lg font-bold">Question key</h2></div>
          <ol className="divide-y divide-line/70">
            {data.questions.map((q, i) => (
              <li key={q.id} className="px-6 py-4">
                <p className="text-[14.5px] font-bold text-ink">{i + 1}. {q.text} <span className="ml-1 text-[11px] font-bold uppercase text-brand-600">{q.type.replace("_", " ")} · {q.points}pts</span></p>
                {q.options && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {q.options.map((o, oi) => (
                      <span key={oi} className={cn("rounded-lg px-2.5 py-1 text-[12.5px] font-semibold ring-1", oi === q.correctIndex ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-slate-50 text-muted ring-line")}>
                        {o} {oi === q.correctIndex && "✓"}
                      </span>
                    ))}
                  </div>
                )}
                {q.type === "SHORT_ANSWER" && <p className="mt-2 text-[13px] font-semibold text-emerald-700">Expected: {q.correctText}</p>}
              </li>
            ))}
          </ol>
        </Card>

        <Card className="overflow-hidden">
          <div className="border-b border-line/70 px-6 py-5"><h2 className="font-display text-lg font-bold">Attempts</h2></div>
          <ul className="divide-y divide-line/70">
            {data.attempts.map(({ attempt, studentName, avatarColor, rollNo }) => (
              <li key={attempt.id} className="flex items-center gap-3.5 px-6 py-4">
                <Avatar name={studentName} color={avatarColor} size={40} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-bold text-ink">{studentName} {rollNo && <span className="ml-1 text-[12px] font-semibold text-muted">{rollNo}</span>}</p>
                  <p className="text-[11.5px] text-slate-400">{new Date(attempt.submittedAt).toLocaleString()}</p>
                </div>
                <Badge tone={attempt.score / attempt.maxScore >= 0.7 ? "green" : attempt.score / attempt.maxScore >= 0.5 ? "amber" : "red"} className="text-[13px]">
                  {attempt.score}/{attempt.maxScore}
                </Badge>
              </li>
            ))}
            {data.attempts.length === 0 && <p className="px-6 py-12 text-center text-sm text-muted">No attempts yet.</p>}
          </ul>
        </Card>
      </div>
    );
  }

  /* ------------------------- Student result ------------------------- */
  if (result || data.myAttempt) {
    const attempt = data.myAttempt!;
    const pct = Math.round((attempt.score / attempt.maxScore) * 100);
    return (
      <div className="mx-auto max-w-3xl space-y-5">
        <Link href="/quizzes" className="inline-flex items-center gap-2 text-[13.5px] font-bold text-muted transition hover:text-brand-700"><ArrowLeft className="h-4 w-4" /> All quizzes</Link>
        <Card className="anim-scale-in overflow-hidden text-center">
          <div className="bg-gradient-to-br from-brand-600 to-violet-700 px-6 py-10 text-white">
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-white/15"><Trophy className="h-8 w-8" /></span>
            <h1 className="mt-4 font-display text-2xl font-bold">{quiz.title}</h1>
            <p className="mt-1 text-sm text-brand-100">Your attempt has been submitted</p>
            <p className="mt-5 font-display text-[52px] font-bold leading-none">{attempt.score}<span className="text-2xl text-brand-200">/{attempt.maxScore}</span></p>
            <Badge tone="slate" className="mt-3 bg-white/15 text-white ring-white/20">{pct}% · {pct >= 70 ? "Great work" : pct >= 50 ? "Keep practicing" : "Needs improvement"}</Badge>
          </div>
        </Card>
        <Card className="overflow-hidden">
          <div className="border-b border-line/70 px-6 py-5"><h2 className="font-display text-lg font-bold">Answer review</h2></div>
          <ol className="divide-y divide-line/70">
            {data.questions.map((q, i) => {
              const ans = attempt.answers?.[String(q.id)] ?? "";
              let correct = false;
              if (q.type === "SHORT_ANSWER") correct = (q.correctText ?? "").toLowerCase().split(",").some((k) => ans.toLowerCase().includes(k.trim()));
              else correct = Number(ans) === q.correctIndex;
              return (
                <li key={q.id} className="px-6 py-4">
                  <p className="flex items-start gap-2 text-[14.5px] font-bold text-ink">
                    {correct ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" /> : <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-500" />}
                    <span>{i + 1}. {q.text}</span>
                    <span className="ml-auto shrink-0 text-[12px] font-bold text-muted">{correct ? q.points : 0}/{q.points}</span>
                  </p>
                  <p className="mt-1.5 pl-7 text-[13px] text-body">Your answer: <span className="font-bold">{displayAnswer(q, ans) || "—"}</span></p>
                  {!correct && <p className="mt-0.5 pl-7 text-[13px] font-semibold text-emerald-700">Correct: {displayCorrect(q)}</p>}
                </li>
              );
            })}
          </ol>
        </Card>
      </div>
    );
  }

  /* -------------------------- Take the quiz ------------------------- */
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link href="/quizzes" className="inline-flex items-center gap-2 text-[13.5px] font-bold text-muted transition hover:text-brand-700"><ArrowLeft className="h-4 w-4" /> All quizzes</Link>
      <Card className="anim-fade-up p-6 sm:p-8">
        <Badge tone="brand"><Clock className="h-3 w-3" /> {quiz.durationMinutes} minutes · {quiz.maxPoints} points</Badge>
        <h1 className="mt-3 font-display text-2xl font-bold text-ink sm:text-[28px]">{quiz.title}</h1>
        {quiz.description && <p className="mt-2 text-sm text-muted">{quiz.description}</p>}
      </Card>

      {data.questions.map((q, i) => (
        <Card key={q.id} className="anim-fade-up p-6">
          <p className="text-[15.5px] font-bold text-ink"><span className="text-brand-600">{i + 1}.</span> {q.text} <span className="ml-1 text-[11px] font-bold uppercase text-slate-400">{q.points} pts</span></p>
          <div className="mt-4 space-y-2">
            {(q.type === "MULTIPLE_CHOICE" || q.type === "TRUE_FALSE") && q.options?.map((o, oi) => {
              const selected = answers[String(q.id)] === String(oi);
              return (
                <label key={oi} className={cn("flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-[14px] font-semibold transition", selected ? "border-brand-500 bg-brand-50 text-brand-800 ring-2 ring-brand-100" : "border-line bg-white text-body hover:border-brand-300 hover:bg-brand-50/40")}>
                  <input type="radio" name={`q-${q.id}`} className="accent-brand-600" checked={selected} onChange={() => setAnswers((a) => ({ ...a, [String(q.id)]: String(oi) }))} />
                  {o}
                </label>
              );
            })}
            {q.type === "SHORT_ANSWER" && (
              <input className="us-input" placeholder="Type your answer…" value={answers[String(q.id)] ?? ""} onChange={(e) => setAnswers((a) => ({ ...a, [String(q.id)]: e.target.value }))} />
            )}
          </div>
        </Card>
      ))}

      <div className="sticky bottom-4 z-20">
        <Card className="flex items-center justify-between gap-4 p-4 shadow-pop">
          <p className="hidden text-[13px] font-semibold text-muted sm:block">{Object.keys(answers).length}/{data.questions.length} answered</p>
          <Button size="lg" className="w-full sm:w-auto" loading={pending} onClick={() => {
            if (Object.keys(answers).length < data.questions.length) { toast("error", "Please answer every question before submitting."); return; }
            startTransition(async () => {
              const res = await submitQuizAction({ quizId: quiz.id, answers });
              if (res.ok && res.score != null) { setResult({ score: res.score, max: res.max ?? quiz.maxPoints }); toast("success", res.message ?? "Quiz submitted"); window.scrollTo({ top: 0, behavior: "smooth" }); }
              else toast("error", res.message ?? "Could not submit quiz.");
            });
          }}><Send className="h-4 w-4" /> Submit quiz</Button>
        </Card>
      </div>
    </div>
  );
}

function displayAnswer(q: Detail["questions"][number], ans: string): string {
  if (!ans) return "";
  if (q.type === "SHORT_ANSWER") return ans;
  return q.options?.[Number(ans)] ?? ans;
}
function displayCorrect(q: Detail["questions"][number]): string {
  if (q.type === "SHORT_ANSWER") return q.correctText ?? "";
  return q.options?.[q.correctIndex ?? 0] ?? "";
}
