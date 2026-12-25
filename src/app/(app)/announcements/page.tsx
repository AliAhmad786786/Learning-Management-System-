import { requireUser } from "@/lib/auth";
import { getMyAnnouncements } from "@/lib/queries";
import { PageHeader, Card, Badge, EmptyState, Avatar } from "@/components/ui";
import { Megaphone } from "lucide-react";
import { timeAgo, formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AnnouncementsPage() {
  const user = await requireUser();
  const { items } = await getMyAnnouncements(user);

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Announcements" description="University-wide and course-specific updates." />
      <div className="space-y-4">
        {items.map((a) => (
          <Card key={a.id} className="anim-fade-up p-5 sm:p-6">
            <div className="flex items-start gap-4">
              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${a.scope === "UNIVERSITY" ? "bg-brand-600 text-white" : "bg-brand-50 text-brand-600"}`}>
                <Megaphone className="h-5.5 w-5.5 h-6 w-6" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-[16.5px] font-bold text-ink sm:text-lg">{a.title}</h3>
                  {a.scope === "UNIVERSITY" ? <Badge tone="brand">University</Badge> : <Badge tone="blue">{a.courseTitle ?? "Course"}</Badge>}
                </div>
                <p className="mt-2 whitespace-pre-line text-[14px] leading-relaxed text-body">{a.body}</p>
                <p className="mt-3 flex flex-wrap items-center gap-2 text-[12px] font-semibold text-slate-400">
                  {a.author && <><Avatar name={a.author} size={20} /> {a.author} ·</>}
                  {formatDate(a.createdAt)} · {timeAgo(a.createdAt)}
                </p>
              </div>
            </div>
          </Card>
        ))}
        {items.length === 0 && <Card><EmptyState icon={<Megaphone />} title="No announcements" description="Important updates from the university and your courses will appear here." /></Card>}
      </div>
    </div>
  );
}
