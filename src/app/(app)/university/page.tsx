import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { getAdminDashboard } from "@/lib/queries";
import { getDepartments } from "@/lib/admin-data";
import { PageHeader, Card, Badge } from "@/components/ui";
import { IconByName } from "@/components/course-icon";
import {
  Landmark, Building2, GraduationCap, CalendarRange, Layers3, BookOpen, Network,
  Users, BarChart3, ScrollText, ArrowRight, MapPin, Mail,
} from "lucide-react";

export const dynamic = "force-dynamic";

const manageLinks = [
  { href: "/departments", label: "Departments", desc: "Faculties & schools", icon: Building2, tone: "bg-brand-50 text-brand-600" },
  { href: "/programs", label: "Degree Programs", desc: "BS, BBA & more", icon: GraduationCap, tone: "bg-blue-50 text-blue-600" },
  { href: "/academic-years", label: "Academic Years", desc: "Annual calendar", icon: CalendarRange, tone: "bg-violet-50 text-violet-600" },
  { href: "/batches", label: "Student Batches", desc: "Admission cohorts", icon: Layers3, tone: "bg-emerald-50 text-emerald-600" },
  { href: "/catalogue", label: "Course Catalogue", desc: "Permanent courses & curriculum", icon: BookOpen, tone: "bg-amber-50 text-amber-600" },
  { href: "/allocation", label: "Course Allocation", desc: "Offerings, faculty & learners", icon: Network, tone: "bg-pink-50 text-pink-600" },
  { href: "/users", label: "Users", desc: "Students, faculty & admins", icon: Users, tone: "bg-cyan-50 text-cyan-600" },
  { href: "/reports", label: "Reports", desc: "University analytics", icon: BarChart3, tone: "bg-indigo-50 text-indigo-600" },
  { href: "/audit", label: "Audit Log", desc: "Administrative trail", icon: ScrollText, tone: "bg-slate-100 text-slate-600" },
];

export default async function UniversityPage() {
  await requireRole("ADMIN");
  const [dash, departments] = await Promise.all([getAdminDashboard(), getDepartments()]);

  return (
    <div className="space-y-6 lg:space-y-8">
      <PageHeader title="University" description="The centralized academic structure of UniSphere University." icon={<Landmark />} />

      <Card className="anim-fade-up relative overflow-hidden bg-gradient-to-br from-brand-700 via-brand-600 to-violet-700 p-7 text-white sm:p-10">
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-28 right-40 h-64 w-64 rounded-full bg-violet-300/20 blur-3xl" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <Badge tone="slate" className="bg-white/15 text-white ring-white/25"><Landmark className="h-3 w-3" /> Recognized University · Annual Structure</Badge>
            <h2 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-[40px]">UniSphere University</h2>
            <p className="mt-2 text-[14.5px] leading-relaxed text-brand-100">
              One centralized platform connecting every department, degree program, admission batch, academic year,
              course offering, instructor, teaching assistant and student — preserving a complete academic history.
            </p>
            <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-[13px] font-semibold text-brand-50">
              <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4" /> University Avenue, Knowledge City</span>
              <span className="inline-flex items-center gap-1.5"><Mail className="h-4 w-4" /> admin@unisphere.edu</span>
              <span className="inline-flex items-center gap-1.5"><CalendarRange className="h-4 w-4" /> Current: {dash.currentYear?.name ?? "—"}</span>
            </div>
          </div>
          <div className="grid grid-cols-4 gap-3 sm:gap-4">
            {[["Users", dash.stats.totalUsers], ["Depts", dash.stats.departments], ["Programs", dash.stats.programs], ["Courses", dash.stats.courses]].map(([l, v]) => (
              <div key={l as string} className="rounded-2xl bg-white/10 px-3 py-4 text-center backdrop-blur-sm sm:px-5">
                <p className="font-display text-2xl font-bold sm:text-3xl">{v}</p>
                <p className="mt-1 text-[10.5px] font-bold uppercase tracking-wider text-brand-100">{l}</p>
              </div>
            ))}
          </div>
        </div>
      </Card>

      <section>
        <h3 className="mb-4 font-display text-lg font-bold text-ink">Management Areas</h3>
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {manageLinks.map((l, i) => (
            <Link key={l.href} href={l.href} className="anim-fade-up group flex items-center gap-4 rounded-2xl border border-line bg-white p-5 shadow-card transition-all hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-pop" style={{ animationDelay: `${i * 30}ms` }}>
              <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${l.tone}`}><l.icon className="h-6 w-6" /></span>
              <div className="min-w-0 flex-1">
                <p className="font-display text-[15.5px] font-bold text-ink group-hover:text-brand-700">{l.label}</p>
                <p className="truncate text-[12.5px] text-muted">{l.desc}</p>
              </div>
              <ArrowRight className="h-5 w-5 shrink-0 text-slate-300 transition-transform group-hover:translate-x-1 group-hover:text-brand-600" />
            </Link>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-lg font-bold text-ink">Departments</h3>
          <Link href="/departments" className="text-[13px] font-bold text-brand-600 hover:text-brand-800">Manage all →</Link>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {departments.map((d) => (
            <Link key={d.id} href="/departments">
              <Card className="group h-full p-6 transition-all hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-pop">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600"><IconByName name={d.icon} className="h-6 w-6" /></span>
                <h4 className="mt-4 font-display text-[16px] font-bold leading-snug text-ink group-hover:text-brand-700">{d.name}</h4>
                <p className="mt-2 text-[12.5px] font-semibold text-muted">{Number(d.programCount)} programs · {Number(d.studentCount)} students</p>
              </Card>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
