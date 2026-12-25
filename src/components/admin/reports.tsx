"use client";

import * as React from "react";
import { Download, ScrollText, BarChart3, Users, Building2, BookOpen, Layers3 } from "lucide-react";
import { Card, Badge, Button } from "@/components/ui";
import { cn, timeAgo } from "@/lib/utils";

type ReportData = {
  byRole: Array<{ role: string; v: number }>;
  byDept: Array<{ name: string; code: string; users: number; programs: number; courses: number }>;
  enrollmentByProgram: Array<{ code: string; name: string; students: number }>;
  attendanceAgg: Array<{ status: string; v: number }>;
  recentLogs: Array<{ id: number; actorName: string | null; action: string; entity: string; entityId: string | null; metadata: unknown; createdAt: Date | string }>;
  offeringsByStatus: Array<{ status: string; v: number }>;
};
type Stats = { totalUsers: number; students: number; instructors: number; admins: number; departments: number; programs: number; courses: number; activeBatches: number; activeOfferings: number };

export function ReportsView({ report, stats }: { report: ReportData; stats: Stats }) {
  const maxEnroll = Math.max(1, ...report.enrollmentByProgram.map((p) => Number(p.students)));
  const attTotal = report.attendanceAgg.reduce((a, x) => a + Number(x.v), 0);

  const downloadCsv = () => {
    const rows = [
      ["UniSphere University Report"],
      ["Generated", new Date().toLocaleString()],
      [],
      ["Program Enrollment"],
      ["Code", "Program", "Students"],
      ...report.enrollmentByProgram.map((p) => [p.code, p.name, String(p.students)]),
      [],
      ["Departments"],
      ["Code", "Department", "Users", "Programs", "Courses"],
      ...report.byDept.map((d) => [d.code, d.name, String(d.users), String(d.programs), String(d.courses)]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url; a.download = "unisphere-report.csv"; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5 lg:space-y-6">
      <div className="flex justify-end">
        <Button variant="outline" onClick={downloadCsv}><Download className="h-4 w-4" /> Export CSV report</Button>
      </div>

      <div className="grid grid-cols-2 gap-3.5 sm:gap-5 xl:grid-cols-4">
        {[
          { icon: Users, label: "Total Users", value: stats.totalUsers, tone: "bg-brand-50 text-brand-600" },
          { icon: Building2, label: "Departments", value: stats.departments, tone: "bg-blue-50 text-blue-600" },
          { icon: BookOpen, label: "Courses", value: stats.courses, tone: "bg-violet-50 text-violet-600" },
          { icon: Layers3, label: "Active Batches", value: stats.activeBatches, tone: "bg-emerald-50 text-emerald-600" },
        ].map((s) => (
          <Card key={s.label} className="anim-fade-up flex items-center gap-3.5 p-5">
            <span className={cn("flex h-12 w-12 items-center justify-center rounded-2xl", s.tone)}><s.icon className="h-6 w-6" /></span>
            <div><p className="font-display text-2xl font-bold text-ink sm:text-3xl">{s.value}</p><p className="text-[12px] font-bold text-muted">{s.label}</p></div>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 lg:gap-6">
        {/* Enrollment by program */}
        <Card className="anim-fade-up p-6">
          <h3 className="flex items-center gap-2.5 font-display text-lg font-bold text-ink"><BarChart3 className="h-5 w-5 text-brand-600" /> Students by Program</h3>
          <div className="mt-5 space-y-3.5">
            {report.enrollmentByProgram.map((p, i) => (
              <div key={p.code}>
                <div className="mb-1.5 flex items-center justify-between text-[13px]">
                  <span className="font-bold text-ink">{p.code} <span className="hidden font-medium text-muted sm:inline">· {p.name}</span></span>
                  <span className="font-bold text-brand-700">{p.students}</span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-gradient-to-r from-brand-500 to-violet-500 transition-[width] duration-700" style={{ width: `${(Number(p.students) / maxEnroll) * 100}%`, animationDelay: `${i * 60}ms` }} />
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Roles + attendance */}
        <div className="space-y-5 lg:space-y-6">
          <Card className="anim-fade-up p-6">
            <h3 className="flex items-center gap-2.5 font-display text-lg font-bold text-ink"><Users className="h-5 w-5 text-brand-600" /> Account Roles</h3>
            <div className="mt-4 grid grid-cols-3 gap-3">
              {[
                { label: "Students", value: stats.students, tone: "text-brand-700 bg-brand-50" },
                { label: "Instructors", value: stats.instructors, tone: "text-blue-700 bg-blue-50" },
                { label: "Admins", value: stats.admins, tone: "text-slate-700 bg-slate-100" },
              ].map((r) => (
                <div key={r.label} className={cn("rounded-2xl p-4 text-center", r.tone)}>
                  <p className="font-display text-2xl font-bold">{r.value}</p>
                  <p className="mt-0.5 text-[11px] font-bold uppercase tracking-wide opacity-80">{r.label}</p>
                </div>
              ))}
            </div>
            <div className="mt-4">
              <p className="mb-2 text-[12px] font-bold uppercase tracking-wide text-muted">Course offerings by status</p>
              <div className="flex flex-wrap gap-2">
                {report.offeringsByStatus.map((o) => (
                  <Badge key={o.status} tone={o.status === "ACTIVE" ? "green" : o.status === "DRAFT" ? "amber" : "slate"}>{o.status}: {o.v}</Badge>
                ))}
              </div>
            </div>
          </Card>

          <Card className="anim-fade-up p-6">
            <h3 className="flex items-center gap-2.5 font-display text-lg font-bold text-ink"><BarChart3 className="h-5 w-5 text-emerald-600" /> Attendance Distribution</h3>
            <div className="mt-4 flex h-4 overflow-hidden rounded-full bg-slate-100">
              {report.attendanceAgg.map((a) => {
                const colors: Record<string, string> = { PRESENT: "bg-emerald-500", LATE: "bg-amber-400", ABSENT: "bg-red-500", EXCUSED: "bg-blue-400" };
                return <div key={a.status} className={colors[a.status] ?? "bg-slate-400"} style={{ width: `${attTotal ? (Number(a.v) / attTotal) * 100 : 0}%` }} title={`${a.status}: ${a.v}`} />;
              })}
            </div>
            <div className="mt-3 flex flex-wrap gap-3">
              {report.attendanceAgg.map((a) => (
                <span key={a.status} className="text-[12px] font-bold text-muted">{a.status}: <span className="text-ink">{a.v}</span></span>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {/* Departments table */}
      <Card className="anim-fade-up overflow-hidden">
        <div className="border-b border-line/70 px-6 py-5"><h3 className="font-display text-lg font-bold text-ink">Department Performance Summary</h3></div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px]">
            <thead className="bg-canvas/70"><tr><th className="us-th">Department</th><th className="us-th">Code</th><th className="us-th">Users</th><th className="us-th">Programs</th><th className="us-th">Courses</th></tr></thead>
            <tbody className="divide-y divide-line/70">
              {report.byDept.map((d) => (
                <tr key={d.code} className="hover:bg-brand-50/30">
                  <td className="us-td font-bold text-ink">{d.name}</td>
                  <td className="us-td"><Badge tone="brand">{d.code}</Badge></td>
                  <td className="us-td font-semibold">{d.users}</td>
                  <td className="us-td font-semibold">{d.programs}</td>
                  <td className="us-td font-semibold">{d.courses}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Audit preview */}
      <Card className="anim-fade-up overflow-hidden">
        <div className="flex items-center justify-between border-b border-line/70 px-6 py-5">
          <h3 className="flex items-center gap-2.5 font-display text-lg font-bold text-ink"><ScrollText className="h-5 w-5 text-brand-600" /> Recent Administrative Activity</h3>
          <a href="/audit" className="text-[13px] font-bold text-brand-600 hover:text-brand-800">Open audit log</a>
        </div>
        <ul className="divide-y divide-line/70">
          {report.recentLogs.slice(0, 8).map((l) => (
            <li key={l.id} className="flex items-center gap-4 px-6 py-3.5">
              <Badge tone="brand" className="hidden sm:inline-flex">{l.action}</Badge>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13.5px] font-bold text-ink">{l.entity.replace(/_/g, " ")}{l.entityId ? ` #${l.entityId}` : ""}</p>
                <p className="truncate text-[12px] text-muted">{l.actorName ?? "System"}</p>
              </div>
              <span className="shrink-0 text-[11.5px] font-medium text-slate-400">{timeAgo(l.createdAt)}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

export function AuditView({ logs }: { logs: ReportData["recentLogs"] }) {
  return (
    <Card className="anim-fade-up overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px]">
          <thead className="bg-canvas/70">
            <tr><th className="us-th">When</th><th className="us-th">Actor</th><th className="us-th">Action</th><th className="us-th">Entity</th><th className="us-th">Details</th></tr>
          </thead>
          <tbody className="divide-y divide-line/70">
            {logs.map((l) => (
              <tr key={l.id} className="align-top transition hover:bg-brand-50/30">
                <td className="us-td whitespace-nowrap text-[12.5px] font-semibold text-muted">{new Date(l.createdAt).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</td>
                <td className="us-td whitespace-nowrap font-bold text-ink">{l.actorName ?? "System"}</td>
                <td className="us-td"><Badge tone="brand">{l.action}</Badge></td>
                <td className="us-td font-semibold">{l.entity.replace(/_/g, " ")} {l.entityId ? <span className="text-muted">#{l.entityId}</span> : null}</td>
                <td className="us-td max-w-[360px]">
                  {l.metadata ? <code className="block truncate rounded-lg bg-canvas px-2.5 py-1.5 text-[11.5px] text-body">{JSON.stringify(l.metadata)}</code> : <span className="text-slate-300">—</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {logs.length === 0 && <p className="px-6 py-14 text-center text-sm text-muted">No audit events yet.</p>}
    </Card>
  );
}
