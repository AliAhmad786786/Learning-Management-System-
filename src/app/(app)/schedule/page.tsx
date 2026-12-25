import { requireUser } from "@/lib/auth";
import { getSchedule } from "@/lib/queries";
import { PageHeader, Card, EmptyState, Badge } from "@/components/ui";
import { CalendarDays, Clock, MapPin } from "lucide-react";
import { formatTime, relativeDayLabel, cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function SchedulePage() {
  const user = await requireUser();
  const sessions = await getSchedule(user);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const upcoming = sessions.filter((s) => new Date(s.startsAt) >= today);
  const past = sessions.filter((s) => new Date(s.startsAt) < today);

  const groups = new Map<string, typeof sessions>();
  for (const s of upcoming) {
    const key = new Date(s.startsAt).toDateString();
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(s);
  }

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Schedule" description="Your upcoming lectures, labs and tutorials." />
      {upcoming.length === 0 && past.length === 0 ? (
        <Card><EmptyState icon={<CalendarDays />} title="No scheduled classes" description="Class sessions added to your courses will appear on this calendar." /></Card>
      ) : (
        <div className="space-y-6">
          {[...groups.entries()].map(([day, list]) => (
            <div key={day}>
              <h3 className="mb-3 flex items-center gap-2 px-1 font-display text-[15px] font-bold text-brand-700">
                <span className="h-2 w-2 rounded-full bg-brand-600" /> {relativeDayLabel(day)} · {new Date(day).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
              </h3>
              <div className="space-y-3">
                {list.map((s) => (
                  <Card key={s.id} className="group flex items-center gap-4 p-4 transition hover:border-brand-200 hover:shadow-pop sm:gap-5 sm:p-5">
                    <span className="hidden h-14 w-14 shrink-0 flex-col items-center justify-center rounded-2xl bg-brand-50 text-brand-700 sm:flex">
                      <span className="text-[10px] font-bold uppercase">{new Date(s.startsAt).toLocaleDateString("en-US", { month: "short" })}</span>
                      <span className="font-display text-xl font-bold leading-none">{new Date(s.startsAt).getDate()}</span>
                    </span>
                    <span className="h-1 w-10 shrink-0 rounded-full" style={{ background: s.courseColor ?? "#6D3BEE" }} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-[15.5px] font-bold text-ink sm:text-[17px]">{s.title}</p>
                      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] font-semibold text-muted">
                        <span className="inline-flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 text-brand-500" /> {formatTime(s.startsAt)} – {formatTime(s.endsAt)}</span>
                        {s.room && <span className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-brand-500" /> {s.room}</span>}
                      </p>
                    </div>
                    <Badge tone={s.classType === "LAB" ? "violet" : s.classType === "TUTORIAL" ? "amber" : "blue"} className="hidden sm:inline-flex">{s.classType}</Badge>
                  </Card>
                ))}
              </div>
            </div>
          ))}
          {past.length > 0 && (
            <details className="group">
              <summary className="cursor-pointer list-none px-1 text-[13.5px] font-bold text-muted transition hover:text-brand-700">Show {past.length} past session{past.length !== 1 && "s"}</summary>
              <div className="mt-3 space-y-2.5 opacity-70">
                {past.slice(0, 10).map((s) => (
                  <Card key={s.id} className={cn("flex items-center gap-4 p-4")}>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14px] font-bold text-ink">{s.title}</p>
                      <p className="text-[12px] text-muted">{new Date(s.startsAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })} · {formatTime(s.startsAt)}</p>
                    </div>
                    <Badge tone="slate">{s.classType}</Badge>
                  </Card>
                ))}
              </div>
            </details>
          )}
        </div>
      )}
    </div>
  );
}
