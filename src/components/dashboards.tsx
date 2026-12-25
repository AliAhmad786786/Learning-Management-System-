"use client";

import * as React from "react";
import Link from "next/link";
import {
  BookOpen, Users, CheckCircle2, CalendarDays, Star, BarChart3, ArrowRight, ChevronRight,
  Megaphone, Zap, Rocket, UserPlus, Building2, FileBarChart, Presentation, Clock, MapPin,
  LayoutGrid, GraduationCap, ClipboardCheck, CalendarCheck, Activity,
} from "lucide-react";
import { Card, StatCard, Badge, ProgressBar, Avatar } from "@/components/ui";
import { CourseTile, IconByName } from "@/components/course-icon";
import { formatDay, formatDayNum, formatTime, timeAgo, cn } from "@/lib/utils";
import type { SafeUser } from "@/lib/auth";
import type {
  getAdminDashboard, getInstructorDashboard, getStudentDashboard,
} from "@/lib/queries";
import type { OfferingCard } from "@/lib/queries";

type AdminData = Awaited<ReturnType<typeof getAdminDashboard>>;
type InstructorData = Awaited<ReturnType<typeof getInstructorDashboard>>;
type StudentData = Awaited<ReturnType<typeof getStudentDashboard>>;

function greeting(user: SafeUser): string {
  const first = user.name.split(" ")[0];
  if (user.role === "ADMIN") return "Super Admin";
  if (user.title) return `${user.title} ${first}`;
  return first;
}

function ViewAll({ href, label = "View All" }: { href: string; label?: string }) {
  return (
    <Link href={href} className="group inline-flex items-center gap-1.5 text-[13.5px] font-bold text-brand-600 transition hover:text-brand-800">
      {label}
      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}

function DateBlock({ date, tone = "brand" }: { date: Date | string; tone?: "brand" | "slate" }) {
  return (
    <span className={cn(
      "flex h-[62px] w-[58px] shrink-0 flex-col items-center justify-center rounded-2xl",
      tone === "brand" ? "bg-brand-50 text-brand-700" : "bg-slate-100 text-slate-700"
    )}>
      <span className="text-[10.5px] font-bold uppercase tracking-wider opacity-80">{formatDay(date)}</span>
      <span className="font-display text-[22px] font-bold leading-none">{formatDayNum(date)}</span>
    </span>
  );
}

function AnnouncementStrip({ items, href = "/announcements" }: { items: Array<{ id: number; title: string; createdAt: Date | string }>; href?: string }) {
  const latest = items[0];
  return (
    <Card className="anim-fade-up overflow-hidden">
      <Link href={href} className="group flex items-center gap-4 px-5 py-5 transition hover:bg-brand-50/40 sm:gap-5 sm:px-7">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-100 text-brand-600 sm:h-14 sm:w-14">
          <Megaphone className="h-6 w-6 sm:h-7 sm:w-7" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-[17px] font-bold text-ink sm:text-lg">Recent Announcements</h3>
          {latest && <p className="mt-0.5 truncate text-sm font-medium text-body">{latest.title}</p>}
        </div>
        {latest && <span className="hidden shrink-0 text-[13px] font-medium text-muted sm:block">{timeAgo(latest.createdAt)}</span>}
        <ChevronRight className="h-5 w-5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-brand-600" />
      </Link>
    </Card>
  );
}

/* ================================================================== */
/* STUDENT                                                             */
/* ================================================================== */
export function StudentDashboard({ data, user, taCourses }: { data: StudentData; user: SafeUser; taCourses: OfferingCard[] }) {
  const { stats, courses, progress } = data;
  return (
    <div className="space-y-6 lg:space-y-7">
      {/* Welcome */}
      <div className="anim-fade-up flex items-center gap-4 sm:gap-6">
        <span className="hidden h-20 w-20 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-500 sm:flex lg:h-24 lg:w-24">
          <Avatar name={user.name} color={user.avatarColor} size={64} className="!h-16 !w-16 text-2xl lg:!h-20 lg:!w-20 lg:text-3xl" />
        </span>
        <div>
          <h1 className="font-display text-[30px] font-bold leading-[1.08] tracking-tight text-ink sm:text-[44px] lg:text-[52px]">
            Welcome back, {greeting(user)}!
          </h1>
          <p className="mt-2 text-[15px] text-muted sm:text-lg">Keep learning, achieve more.</p>
        </div>
      </div>

      {/* Stats */}
      <div className="stagger grid grid-cols-2 gap-3.5 sm:gap-5 xl:grid-cols-4">
        <StatCard icon={BookOpen} value={stats.courseCount} label="My Courses" tone="brand" />
        <StatCard icon={ClipboardCheck} value={stats.pendingCount} label="Pending Assignments" tone="violet" />
        <StatCard icon={BarChart3} value={`${stats.progressAvg}%`} label="Overall Progress" tone="blue" />
        <StatCard icon={Star} value={stats.gpa} label="Current GPA" tone="amber" />
      </div>

      {/* TA workspace banner */}
      {taCourses.length > 0 && (
        <Card className="anim-fade-up overflow-hidden border-brand-200 bg-gradient-to-r from-brand-600 to-violet-600 p-5 text-white sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15">
                <Presentation className="h-6 w-6" />
              </span>
              <div>
                <p className="font-display text-lg font-bold">You're also a Teaching Assistant</p>
                <p className="text-sm text-brand-100">
                  {taCourses.length} teaching {taCourses.length === 1 ? "course" : "courses"} · {taCourses.map((c) => c.courseTitle).join(", ")}
                </p>
              </div>
            </div>
            <Link href="/teaching" className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 text-sm font-bold text-brand-700 transition hover:bg-brand-50">
              Open My Teaching <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.65fr_1fr] lg:gap-6">
        {/* My Courses */}
        <Card className="anim-fade-up overflow-hidden">
          <div className="flex items-center justify-between px-5 pb-2 pt-5 sm:px-7 sm:pt-6">
            <h2 className="font-display text-xl font-bold text-ink sm:text-[22px]">My Courses</h2>
            <ViewAll href="/courses" />
          </div>
          <div className="divide-y divide-line/70 px-2 pb-3 sm:px-3">
            {courses.map((c) => (
              <Link key={c.id} href={`/courses/${c.id}`} className="group flex items-center gap-3.5 rounded-2xl px-3 py-4 transition hover:bg-canvas sm:gap-5 sm:px-4">
                <CourseTile icon={c.courseIcon} color={c.courseColor} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-[15.5px] font-bold text-ink sm:text-[17px]">{c.courseTitle}</p>
                  <p className="mt-0.5 truncate text-[12.5px] font-medium text-muted sm:text-[13.5px]">
                    {c.programCode ?? c.batchCode ?? "Course"} • {c.academicYearName}
                  </p>
                  <div className="mt-2.5 flex items-center gap-3 sm:hidden">
                    <ProgressBar value={progress[c.id] ?? 0} className="h-2" />
                    <span className="text-[13px] font-bold text-ink">{progress[c.id] ?? 0}%</span>
                  </div>
                </div>
                <div className="hidden w-44 items-center gap-3 md:flex">
                  <ProgressBar value={progress[c.id] ?? 0} />
                  <span className="w-10 text-right text-[15px] font-bold text-ink">{progress[c.id] ?? 0}%</span>
                </div>
                <ChevronRight className="h-5 w-5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-brand-600" />
              </Link>
            ))}
            {courses.length === 0 && (
              <p className="px-4 py-12 text-center text-sm text-muted">You are not enrolled in any course yet.</p>
            )}
          </div>
        </Card>

        {/* Upcoming schedule */}
        <Card className="anim-fade-up flex flex-col overflow-hidden">
          <div className="flex items-center justify-between px-5 pb-2 pt-5 sm:px-6 sm:pt-6">
            <h2 className="font-display text-xl font-bold text-ink sm:text-[22px]">Upcoming Schedule</h2>
            <ViewAll href="/schedule" label="View Calendar" />
          </div>
          <div className="flex-1 divide-y divide-line/70 px-3 pb-4 sm:px-4">
            {data.upcomingClasses.map((s) => (
              <div key={s.id} className="flex items-center gap-3.5 px-2 py-4 sm:gap-4">
                <DateBlock date={s.startsAt} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-[15px] font-bold text-ink sm:text-[16.5px]">{s.courseTitle}</p>
                  <p className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[12.5px] font-medium text-muted sm:text-[13px]">
                    <Clock className="h-3.5 w-3.5" /> {formatTime(s.startsAt)} – {formatTime(s.endsAt)}
                    {s.room && (<><span className="text-slate-300">•</span><MapPin className="h-3.5 w-3.5" /> {s.room}</>)}
                  </p>
                </div>
              </div>
            ))}
            {data.upcomingClasses.length === 0 && (
              <p className="px-4 py-12 text-center text-sm text-muted">No upcoming classes scheduled.</p>
            )}
          </div>
        </Card>
      </div>

      <AnnouncementStrip items={data.announcements} />
    </div>
  );
}

/* ================================================================== */
/* INSTRUCTOR / TA                                                     */
/* ================================================================== */
export function InstructorDashboard({ data, user }: { data: InstructorData; user: SafeUser }) {
  const { stats, courses } = data;
  return (
    <div className="space-y-6 lg:space-y-7">
      <div className="anim-fade-up">
        <h1 className="font-display text-[30px] font-bold leading-[1.08] tracking-tight text-ink sm:text-[44px] lg:text-[52px]">
          Welcome back, {greeting(user)}!
        </h1>
        <p className="mt-2 text-[15px] text-muted sm:text-lg">Manage your courses and teaching activities.</p>
      </div>

      <div className="stagger grid grid-cols-2 gap-3.5 sm:gap-5 xl:grid-cols-4">
        <StatCard icon={BookOpen} value={stats.activeCourses} label="Active Courses" tone="brand" />
        <StatCard icon={Users} value={stats.totalStudents} label="Total Students" tone="blue" />
        <StatCard icon={CheckCircle2} value={stats.pendingSubmissions} label="Pending Submissions" tone="green" />
        <StatCard icon={CalendarDays} value={stats.upcomingClasses} label="Upcoming Classes" tone="pink" />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.65fr_1fr] lg:gap-6">
        <div className="space-y-5 lg:space-y-6">
          {/* My Courses */}
          <Card className="anim-fade-up overflow-hidden">
            <div className="flex items-center justify-between px-5 pb-2 pt-5 sm:px-7 sm:pt-6">
              <h2 className="font-display text-xl font-bold text-ink sm:text-[22px]">My Courses</h2>
              <ViewAll href="/courses" />
            </div>
            <div className="divide-y divide-line/70 px-2 pb-3 sm:px-3">
              {courses.map((c) => (
                <Link key={c.id} href={`/courses/${c.id}`} className="group flex items-center gap-3.5 rounded-2xl px-3 py-4 transition hover:bg-canvas sm:gap-5 sm:px-4">
                  <CourseTile icon={c.courseIcon} color={c.courseColor} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-[15.5px] font-bold text-ink sm:text-[18px]">{c.courseTitle}</p>
                    <p className="mt-0.5 truncate text-[12.5px] font-medium text-muted sm:text-[13.5px]">
                      {c.programCode ?? c.batchCode ?? "Course"} • {c.batchName ? `${c.batchName.replace(" Batch", "")} Batch` : c.academicYearName}
                    </p>
                  </div>
                  {c.myRole === "TA" && <Badge tone="violet">TA</Badge>}
                  <ChevronRight className="h-5 w-5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-brand-600" />
                </Link>
              ))}
              {courses.length === 0 && <p className="px-4 py-12 text-center text-sm text-muted">No teaching assignments yet.</p>}
            </div>
          </Card>

          {/* Recent submissions */}
          <Card className="anim-fade-up overflow-hidden">
            <div className="flex items-center justify-between px-5 pb-2 pt-5 sm:px-7 sm:pt-6">
              <h2 className="font-display text-xl font-bold text-ink sm:text-[22px]">Recent Submissions</h2>
              <ViewAll href="/assignments" />
            </div>
            <div className="divide-y divide-line/70 px-2 pb-3 sm:px-3">
              {data.recentSubmissions.map((s) => (
                <Link key={s.id} href={`/assignments`} className="group flex items-center gap-3 rounded-2xl px-3 py-3.5 transition hover:bg-canvas sm:gap-4 sm:px-4">
                  <Avatar name={s.studentName} color={s.avatarColor} size={40} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-bold text-ink">{s.studentName}</p>
                    <p className="truncate text-[12.5px] text-muted">{s.assignmentTitle} · {s.courseTitle}</p>
                  </div>
                  <div className="hidden text-right sm:block">
                    <Badge tone={s.status === "GRADED" ? "green" : s.status === "LATE" ? "amber" : "blue"}>
                      {s.status === "GRADED" ? "Graded" : s.status === "LATE" ? "Late" : "Submitted"}
                    </Badge>
                    <p className="mt-1 text-[11px] font-medium text-slate-400">{timeAgo(s.submittedAt)}</p>
                  </div>
                  <ChevronRight className="h-4.5 w-4.5 h-5 w-5 shrink-0 text-slate-300 transition group-hover:text-brand-500" />
                </Link>
              ))}
              {data.recentSubmissions.length === 0 && <p className="px-4 py-10 text-center text-sm text-muted">No submissions yet.</p>}
            </div>
          </Card>
        </div>

        <div className="space-y-5 lg:space-y-6">
          {/* Upcoming classes */}
          <Card className="anim-fade-up overflow-hidden">
            <div className="flex items-center justify-between px-5 pb-2 pt-5 sm:px-6 sm:pt-6">
              <h2 className="font-display text-xl font-bold text-ink sm:text-[22px]">Upcoming Classes</h2>
              <ViewAll href="/schedule" label="View Calendar" />
            </div>
            <div className="divide-y divide-line/70 px-3 pb-4 sm:px-4">
              {data.upcomingClasses.map((s) => (
                <div key={s.id} className="flex items-center gap-3.5 px-2 py-4 sm:gap-4">
                  <DateBlock date={s.startsAt} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-[15px] font-bold text-ink sm:text-[16.5px]">{s.courseTitle}</p>
                    <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-[12.5px] font-medium text-muted">
                      <Clock className="h-3.5 w-3.5" /> {formatTime(s.startsAt)} – {formatTime(s.endsAt)}
                      {s.room && (<><span className="text-slate-300">•</span><MapPin className="h-3.5 w-3.5" /> {s.room}</>)}
                    </p>
                  </div>
                </div>
              ))}
              {data.upcomingClasses.length === 0 && <p className="px-4 py-12 text-center text-sm text-muted">No upcoming classes.</p>}
            </div>
          </Card>

          {/* Quick teaching actions */}
          <Card className="anim-fade-up p-5 sm:p-6">
            <h3 className="flex items-center gap-2.5 font-display text-lg font-bold text-ink">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><Rocket className="h-5 w-5" /></span>
              Quick Actions
            </h3>
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              {[
                { label: "New Assignment", href: "/assignments", icon: ClipboardCheck },
                { label: "Create Quiz", href: "/quizzes", icon: FileBarChart },
                { label: "Mark Attendance", href: "/attendance", icon: CalendarCheck },
                { label: "Post Announcement", href: "/announcements", icon: Megaphone },
              ].map((a) => (
                <Link key={a.label} href={a.href} className="flex flex-col items-start gap-2.5 rounded-2xl border border-line p-3.5 transition-all hover:-translate-y-0.5 hover:border-brand-300 hover:bg-brand-50/50 hover:shadow-card">
                  <a.icon className="h-5 w-5 text-brand-600" />
                  <span className="text-[12.5px] font-bold leading-tight text-ink">{a.label}</span>
                </Link>
              ))}
            </div>
          </Card>
        </div>
      </div>

      <AnnouncementStrip items={data.announcements} />
    </div>
  );
}

/* ================================================================== */
/* ADMIN                                                               */
/* ================================================================== */
const dotTones = ["bg-brand-500", "bg-emerald-500", "bg-orange-500", "bg-amber-500", "bg-blue-500", "bg-pink-500", "bg-violet-500"];

export function AdminDashboard({ data, user }: { data: AdminData; user: SafeUser }) {
  const { stats } = data;
  return (
    <div className="space-y-6 lg:space-y-7">
      {/* Welcome with accent bar */}
      <div className="anim-fade-up flex items-stretch gap-4 sm:gap-5">
        <span className="w-1.5 shrink-0 rounded-full bg-gradient-to-b from-brand-500 to-brand-700 sm:w-2" />
        <div>
          <h1 className="font-display text-[30px] font-bold leading-[1.08] tracking-tight text-ink sm:text-[44px] lg:text-[54px]">
            Welcome back, {greeting(user)}!
          </h1>
          <p className="mt-2 text-[15px] text-muted sm:text-lg">Manage the entire university from one place.</p>
        </div>
      </div>

      <div className="stagger grid grid-cols-2 gap-3.5 sm:gap-5 xl:grid-cols-4">
        <StatCard icon={Users} value={stats.totalUsers.toLocaleString()} label="Total Users" tone="brand" />
        <StatCard icon={Building2} value={stats.departments} label="Departments" tone="violet" />
        <StatCard icon={BookOpen} value={stats.courses} label="Courses" tone="blue" />
        <StatCard icon={CalendarDays} value={stats.activeBatches} label="Active Batches" tone="pink" />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.55fr_1fr] lg:gap-6">
        {/* University structure */}
        <Card className="anim-fade-up overflow-hidden">
          <div className="flex items-center justify-between px-5 pb-2 pt-5 sm:px-7 sm:pt-6">
            <h2 className="flex items-center gap-2.5 font-display text-xl font-bold text-ink sm:text-[22px]">
              <Building2 className="h-6 w-6 text-brand-600" /> University Structure
            </h2>
            <ViewAll href="/departments" />
          </div>
          <div className="divide-y divide-line/70 px-2 pb-3 sm:px-3">
            {data.departments.map((d) => (
              <Link key={d.id} href="/departments" className="group flex items-center gap-3.5 rounded-2xl px-3 py-4 transition hover:bg-canvas sm:gap-5 sm:px-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 sm:h-14 sm:w-14">
                  <IconByName name={d.icon} className="h-6 w-6 sm:h-7 sm:w-7" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-[15.5px] font-bold text-ink sm:text-[18px]">{d.name}</p>
                  <p className="mt-0.5 truncate text-[12.5px] font-medium text-muted sm:text-[13.5px]">
                    {Number(d.programs)} Programs • {Number(d.students).toLocaleString()} Students
                  </p>
                </div>
                <ChevronRight className="h-5 w-5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-brand-600" />
              </Link>
            ))}
          </div>
        </Card>

        {/* Recent activity */}
        <Card className="anim-fade-up overflow-hidden">
          <div className="flex items-center justify-between px-5 pb-2 pt-5 sm:px-6 sm:pt-6">
            <h2 className="flex items-center gap-2.5 font-display text-xl font-bold text-ink sm:text-[22px]">
              <Zap className="h-6 w-6 text-brand-600" /> Recent Activity
            </h2>
            <ViewAll href="/audit" />
          </div>
          <div className="relative px-5 pb-6 pt-2 sm:px-6">
            <span className="absolute bottom-8 left-[27px] top-4 w-px bg-line sm:left-[31px]" />
            <ul className="space-y-5">
              {data.activity.map((a, i) => (
                <li key={a.id} className="relative flex gap-4">
                  <span className={cn("relative z-10 mt-1.5 h-3.5 w-3.5 shrink-0 rounded-full ring-4 ring-white", dotTones[i % dotTones.length])} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-[14.5px] font-bold leading-snug text-ink">{activityTitle(a.action, a.entity)}</p>
                      <span className="shrink-0 text-[11.5px] font-medium text-slate-400">{timeAgo(a.createdAt)}</span>
                    </div>
                    <p className="mt-0.5 truncate text-[13px] font-medium text-muted">{activitySubtitle(a)}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.55fr_1fr] lg:gap-6">
        {/* System overview */}
        <Card className="anim-fade-up p-6 sm:p-7">
          <h2 className="flex items-center gap-2.5 font-display text-xl font-bold text-ink sm:text-[22px]">
            <Activity className="h-6 w-6 text-brand-600" /> System Overview
          </h2>
          <div className="mt-6 grid grid-cols-3 divide-x divide-line">
            {[
              { icon: Users, value: stats.totalUsers.toLocaleString(), label: "Total Users" },
              { icon: BookOpen, value: stats.activeOfferings, label: "Active Offerings" },
              { icon: GraduationCap, value: data.currentYear?.name ?? "—", label: "Academic Year" },
            ].map((s) => (
              <div key={s.label} className="flex flex-col items-center gap-2 px-2 text-center sm:flex-row sm:justify-center sm:gap-4 sm:text-left">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 sm:h-12 sm:w-12">
                  <s.icon className="h-5.5 w-5.5 h-6 w-6" />
                </span>
                <div>
                  <p className="font-display text-xl font-bold leading-none text-ink sm:text-[28px]">{s.value}</p>
                  <p className="mt-1.5 text-[11px] font-semibold text-muted sm:text-[13px]">{s.label}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Quick actions */}
        <Card className="anim-fade-up p-6 sm:p-7">
          <h2 className="flex items-center gap-2.5 font-display text-xl font-bold text-ink sm:text-[22px]">
            <Rocket className="h-6 w-6 text-brand-600" /> Quick Actions
          </h2>
          <div className="mt-5 grid grid-cols-2 gap-3">
            {[
              { label: "Add User", href: "/users?new=1", icon: UserPlus },
              { label: "Create Course", href: "/catalogue?new=1", icon: BookOpen },
              { label: "Manage Departments", href: "/departments", icon: Building2 },
              { label: "View Reports", href: "/reports", icon: FileBarChart },
            ].map((a) => (
              <Link key={a.label} href={a.href} className="group flex flex-col items-center gap-2.5 rounded-2xl border border-line bg-white px-3 py-5 text-center transition-all hover:-translate-y-0.5 hover:border-brand-300 hover:bg-brand-50/50 hover:shadow-card">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 transition group-hover:scale-110">
                  <a.icon className="h-5.5 w-5.5 h-6 w-6" />
                </span>
                <span className="text-[12.5px] font-bold leading-tight text-ink">{a.label}</span>
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

function activityTitle(action: string, entity: string): string {
  const map: Record<string, string> = {
    CREATE_COURSE: "New course created",
    CREATE: `New ${entity.toLowerCase().replace("_", " ")} created`,
    UPDATE: `${entity.charAt(0) + entity.slice(1).toLowerCase().replace("_", " ")} updated`,
    PUBLISH_ASSIGNMENT: "New assignment assigned",
    CREATE_USER: "A new user registered",
    CREATE_QUIZ: "New quiz created",
    ALLOCATE: "Course allocation updated",
    REMOVE_ASSIGNMENT: "Member removed from course",
    GRADE: "Submission graded",
    CREATE_ASSIGNMENT: "New assignment created",
  };
  return map[action] ?? action.replace(/_/g, " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase());
}

function activitySubtitle(a: AdminData["activity"][number]): string {
  const m = (a.metadata ?? {}) as Record<string, string>;
  if (m.title && m.by) return `${m.title} • by ${m.by}`;
  if (m.title && m.audience) return `${m.title} • to ${m.audience}`;
  if (m.name && m.role) return `${m.name} • as ${m.role.charAt(0) + m.role.slice(1).toLowerCase()}`;
  if (m.title && m.course) return `${m.title} • ${m.course}`;
  if (m.course && m.ta) return `${m.course} • TA: ${m.ta}`;
  if (m.student && m.score) return `${m.student} • Score ${m.score}`;
  if (m.code && m.title) return `${m.code} • ${m.title}`;
  return a.entity.replace(/_/g, " ");
}
