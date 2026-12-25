import { requireUser } from "@/lib/auth";
import { getMyResources } from "@/lib/queries";
import { PageHeader, Card, EmptyState } from "@/components/ui";
import { MaterialIcon } from "@/components/course/workspace";
import { formatDate } from "@/lib/utils";
import { FolderOpen, ExternalLink } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ResourcesPage() {
  const user = await requireUser();
  const { items } = await getMyResources(user);

  return (
    <div>
      <PageHeader title="Resources" description="Notes, slides, documents and links shared across your courses." />
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
        {items.map((m) => (
          <a key={m.id} href={m.fileUrl ?? "#"} target={m.type === "LINK" ? "_blank" : undefined} rel="noreferrer">
            <Card className="group flex h-full flex-col gap-3 p-5 transition-all hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-pop">
              <div className="flex items-start gap-3.5">
                <MaterialIcon type={m.type} />
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-[14.5px] font-bold leading-snug text-ink group-hover:text-brand-700">{m.title}</p>
                  <p className="mt-1 truncate text-[12px] font-semibold text-brand-600">{m.courseTitle} · {m.courseCode}</p>
                </div>
                <ExternalLink className="h-4 w-4 shrink-0 text-slate-300 transition group-hover:text-brand-600" />
              </div>
              {m.description && <p className="line-clamp-2 text-[12.5px] leading-relaxed text-muted">{m.description}</p>}
              <p className="mt-auto text-[11.5px] font-medium text-slate-400">{m.uploader ? `${m.uploader} · ` : ""}{formatDate(m.createdAt)}</p>
            </Card>
          </a>
        ))}
        {items.length === 0 && (
          <Card className="md:col-span-2 xl:col-span-3"><EmptyState icon={<FolderOpen />} title="No resources yet" description="Learning materials shared in your courses will appear here." /></Card>
        )}
      </div>
    </div>
  );
}
