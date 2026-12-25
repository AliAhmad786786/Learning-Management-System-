"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, BookOpen, ClipboardCheck, HelpCircle, CalendarCheck, BarChart3,
  Megaphone, FolderOpen, Settings, LogOut, Landmark, Building2, GraduationCap,
  CalendarRange, Layers3, Network, Users, ScrollText, Presentation, Menu, X,
  Search, Bell, ChevronDown, UserRound, CheckCheck, ShieldCheck,
} from "lucide-react";
import { cn, timeAgo } from "@/lib/utils";
import { Logo, Avatar, ToastProvider } from "@/components/ui";
import { logoutAction } from "@/app/actions/auth";
import { markAllNotificationsReadAction } from "@/app/actions/misc";
import type { SafeUser } from "@/lib/auth";

type NavItem = { href: string; label: string; icon: React.ElementType; match?: (p: string) => boolean };
type NavSection = { title?: string; items: NavItem[] };

function navFor(role: SafeUser["role"], isTA: boolean): NavSection[] {
  if (role === "ADMIN") {
    return [
      { items: [{ href: "/dashboard", label: "Dashboard", icon: LayoutDashboard }] },
      {
        title: "University",
        items: [
          { href: "/university", label: "University", icon: Landmark },
          { href: "/departments", label: "Departments", icon: Building2 },
          { href: "/programs", label: "Programs", icon: GraduationCap },
          { href: "/academic-years", label: "Academic Years", icon: CalendarRange },
          { href: "/batches", label: "Student Batches", icon: Layers3 },
        ],
      },
      {
        title: "Academics & Access",
        items: [
          { href: "/catalogue", label: "Courses", icon: BookOpen },
          { href: "/allocation", label: "Course Allocation", icon: Network },
          { href: "/users", label: "Users", icon: Users },
        ],
      },
      {
        title: "Insights",
        items: [
          { href: "/reports", label: "Reports", icon: BarChart3 },
          { href: "/audit", label: "Audit Log", icon: ScrollText },
          { href: "/settings", label: "Settings", icon: Settings },
        ],
      },
    ];
  }
  if (role === "INSTRUCTOR") {
    return [
      { items: [{ href: "/dashboard", label: "Dashboard", icon: LayoutDashboard }] },
      {
        title: "Teaching",
        items: [
          { href: "/courses", label: "My Courses", icon: BookOpen, match: (p) => p === "/courses" || p.startsWith("/courses/") },
          { href: "/assignments", label: "Assignments", icon: ClipboardCheck },
          { href: "/quizzes", label: "Quizzes", icon: HelpCircle },
          { href: "/attendance", label: "Attendance", icon: CalendarCheck },
          { href: "/grades", label: "Grades", icon: BarChart3 },
          { href: "/announcements", label: "Announcements", icon: Megaphone },
          { href: "/resources", label: "Resources", icon: FolderOpen },
        ],
      },
      { items: [{ href: "/settings", label: "Settings", icon: Settings }] },
    ];
  }
  // Student (with optional TA workspace)
  return [
    { items: [{ href: "/dashboard", label: "Dashboard", icon: LayoutDashboard }] },
    {
      title: "My Learning",
      items: [
        { href: "/courses", label: "My Courses", icon: BookOpen, match: (p) => p === "/courses" || p.startsWith("/courses/") },
        { href: "/assignments", label: "Assignments", icon: ClipboardCheck },
        { href: "/quizzes", label: "Quizzes", icon: HelpCircle },
        { href: "/grades", label: "Results", icon: BarChart3 },
        { href: "/attendance", label: "Attendance", icon: CalendarCheck },
        { href: "/resources", label: "Resources", icon: FolderOpen },
        { href: "/announcements", label: "Announcements", icon: Megaphone },
      ],
    },
    ...(isTA
      ? [
          {
            title: "My Teaching",
            items: [{ href: "/teaching", label: "Teaching Workspace", icon: Presentation }],
          } as NavSection,
        ]
      : []),
    { items: [{ href: "/settings", label: "Settings", icon: Settings }] },
  ];
}

function isActive(item: NavItem, pathname: string): boolean {
  if (item.match) return item.match(pathname);
  if (item.href === "/dashboard") return pathname === "/dashboard" || pathname === "/";
  return pathname === item.href || pathname.startsWith(item.href + "/");
}

/* ------------------------------------------------------------------ */
/* Notifications bell                                                  */
/* ------------------------------------------------------------------ */
type Notice = { id: number; title: string; body: string | null; href: string | null; isRead: boolean; createdAt: string };

function NotificationBell() {
  const [open, setOpen] = React.useState(false);
  const [items, setItems] = React.useState<Notice[]>([]);
  const ref = React.useRef<HTMLDivElement>(null);

  const load = React.useCallback(async () => {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (res.ok) setItems(await res.json());
    } catch {
      /* offline-safe */
    }
  }, []);

  React.useEffect(() => {
    load();
    const t = setInterval(load, 60000);
    return () => clearInterval(t);
  }, [load]);

  React.useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const unread = items.filter((i) => !i.isRead).length;

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => {
          setOpen((o) => !o);
          if (!open) load();
        }}
        className="relative flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-ink"
        aria-label="Notifications"
      >
        <Bell className="h-5 w-5" />
        {unread > 0 && (
          <span className="absolute right-2 top-2 flex h-2.5 w-2.5">
            <span className="anim-pulse-dot absolute inline-flex h-full w-full rounded-full bg-red-500" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full border-2 border-white bg-red-500" />
          </span>
        )}
      </button>
      {open && (
        <div className="anim-scale-in absolute right-0 top-12 z-50 w-[min(88vw,380px)] overflow-hidden rounded-2xl border border-line bg-white shadow-pop">
          <div className="flex items-center justify-between border-b border-line/70 px-4 py-3">
            <p className="font-display text-sm font-bold text-ink">Notifications</p>
            <form action={markAllNotificationsReadAction}>
              <button className="inline-flex items-center gap-1 text-[11.5px] font-bold text-brand-600 transition hover:text-brand-800">
                <CheckCheck className="h-3.5 w-3.5" /> Mark all read
              </button>
            </form>
          </div>
          <div className="max-h-[60vh] overflow-y-auto">
            {items.length === 0 && <p className="px-4 py-10 text-center text-sm text-muted">You're all caught up.</p>}
            {items.map((n) => (
              <Link
                key={n.id}
                href={n.href ?? "/dashboard"}
                onClick={() => setOpen(false)}
                className={cn("flex gap-3 border-b border-line/50 px-4 py-3 transition hover:bg-brand-50/50", !n.isRead && "bg-brand-50/40")}
              >
                <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", n.isRead ? "bg-slate-200" : "bg-brand-500")} />
                <span className="min-w-0">
                  <span className="block text-[13px] font-bold leading-snug text-ink">{n.title}</span>
                  {n.body && <span className="mt-0.5 block text-xs leading-relaxed text-muted line-clamp-2">{n.body}</span>}
                  <span className="mt-1 block text-[11px] font-medium text-slate-400">{timeAgo(n.createdAt)}</span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* User menu                                                           */
/* ------------------------------------------------------------------ */
function UserMenu({ user, isTA }: { user: SafeUser; isTA: boolean }) {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);
  const roleLabel = user.role === "ADMIN" ? "Administrator" : user.role === "INSTRUCTOR" ? "Instructor" : isTA ? "Student · TA" : "Student";

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} className="flex items-center gap-2.5 rounded-xl py-1.5 pl-1.5 pr-2 transition hover:bg-slate-100">
        <Avatar name={user.name} color={user.avatarColor} size={38} />
        <span className="hidden text-left md:block">
          <span className="block max-w-[150px] truncate text-[13.5px] font-bold leading-tight text-ink">
            {user.title ? `${user.title} ` : ""}{user.name}
          </span>
          <span className="block text-[11.5px] font-medium leading-tight text-muted">{roleLabel}</span>
        </span>
        <ChevronDown className={cn("hidden h-4 w-4 text-slate-400 transition-transform md:block", open && "rotate-180")} />
      </button>
      {open && (
        <div className="anim-scale-in absolute right-0 top-14 z-50 w-60 overflow-hidden rounded-2xl border border-line bg-white p-1.5 shadow-pop">
          <div className="flex items-center gap-3 rounded-xl bg-canvas px-3 py-2.5">
            <Avatar name={user.name} color={user.avatarColor} size={40} />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-ink">{user.name}</p>
              <p className="truncate text-[11.5px] text-muted">{user.email}</p>
            </div>
          </div>
          <Link href="/settings" onClick={() => setOpen(false)} className="mt-1 flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-[13px] font-semibold text-body transition hover:bg-slate-100">
            <UserRound className="h-4 w-4 text-slate-400" /> Profile & Settings
          </Link>
          {user.role === "ADMIN" && (
            <Link href="/university" onClick={() => setOpen(false)} className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-[13px] font-semibold text-body transition hover:bg-slate-100">
              <ShieldCheck className="h-4 w-4 text-slate-400" /> Admin Console
            </Link>
          )}
          <form action={logoutAction}>
            <button className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-[13px] font-semibold text-red-600 transition hover:bg-red-50">
              <LogOut className="h-4 w-4" /> Log Out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Sidebar content (shared desktop + mobile drawer)                    */
/* ------------------------------------------------------------------ */
function SidebarNav({ user, isTA, onNavigate }: { user: SafeUser; isTA: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  const sections = navFor(user.role, isTA);
  return (
    <div className="flex h-full flex-col">
      <Link href="/dashboard" onClick={onNavigate} className="flex items-center gap-2.5 px-5 pb-5 pt-6 lg:px-6">
        <Logo size="md" />
      </Link>
      <nav className="flex-1 space-y-5 overflow-y-auto px-3.5 pb-4 lg:px-4">
        {sections.map((sec, i) => (
          <div key={i}>
            {sec.title && (
              <p className="px-3 pb-1.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-slate-400">{sec.title}</p>
            )}
            <ul className="space-y-1">
              {sec.items.map((item) => {
                const active = isActive(item, pathname);
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "group relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[14px] font-semibold transition-all duration-200",
                        active
                          ? "bg-gradient-to-r from-brand-600 to-brand-500 text-white shadow-[0_10px_22px_-10px_rgba(109,59,238,0.8)]"
                          : "text-slate-600 hover:bg-brand-50 hover:text-brand-700"
                      )}
                    >
                      <Icon className={cn("h-[19px] w-[19px] shrink-0 transition-transform duration-200 group-hover:scale-110", active ? "text-white" : "text-slate-500 group-hover:text-brand-600")} strokeWidth={active ? 2.3 : 2} />
                      <span className="truncate">{item.label}</span>
                      {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-white/90" />}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="border-t border-line/70 p-3.5 lg:p-4">
        <form action={logoutAction}>
          <button className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-[14px] font-semibold text-slate-600 transition hover:bg-red-50 hover:text-red-600">
            <LogOut className="h-[19px] w-[19px] text-slate-500 transition group-hover:text-red-500" />
            Log Out
          </button>
        </form>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* App shell                                                           */
/* ------------------------------------------------------------------ */
export default function AppShell({ user, isTA, children }: { user: SafeUser; isTA: boolean; children: React.ReactNode }) {
  const [drawer, setDrawer] = React.useState(false);
  const pathname = usePathname();

  React.useEffect(() => {
    setDrawer(false);
  }, [pathname]);

  return (
    <ToastProvider>
      <div className="min-h-dvh bg-canvas">
        {/* Desktop sidebar */}
        <aside className="fixed inset-y-0 left-0 z-40 hidden w-[272px] border-r border-line bg-white lg:block">
          <SidebarNav user={user} isTA={isTA} />
        </aside>

        {/* Mobile drawer */}
        {drawer && (
          <div className="fixed inset-0 z-[60] lg:hidden">
            <div className="anim-fade-in absolute inset-0 bg-ink/45 backdrop-blur-[2px]" onClick={() => setDrawer(false)} />
            <aside className="anim-slide-left absolute inset-y-0 left-0 w-[290px] max-w-[86vw] bg-white shadow-pop">
              <button
                onClick={() => setDrawer(false)}
                className="absolute right-3 top-6 z-10 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-ink"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
              <SidebarNav user={user} isTA={isTA} onNavigate={() => setDrawer(false)} />
            </aside>
          </div>
        )}

        <div className="flex min-h-dvh flex-col lg:pl-[272px]">
          {/* Topbar */}
          <header className="sticky top-0 z-30 border-b border-line/80 bg-white/85 backdrop-blur-xl">
            <div className="flex h-[68px] items-center gap-2.5 px-4 sm:gap-4 sm:px-6 lg:px-9">
              <button
                onClick={() => setDrawer(true)}
                className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 transition hover:bg-slate-100 lg:hidden"
                aria-label="Open menu"
              >
                <Menu className="h-6 w-6" />
              </button>
              <Link href="/dashboard" className="lg:hidden">
                <Logo size="sm" wordmark={false} />
              </Link>

              {/* Search */}
              <form action="/courses" method="GET" className="relative ml-1 hidden max-w-xl flex-1 sm:block">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400" />
                <input
                  name="q"
                  placeholder={user.role === "ADMIN" ? "Search courses, code…" : "Search your courses…"}
                  className="h-11 w-full rounded-2xl border border-line bg-canvas pl-11 pr-4 text-sm text-ink placeholder:text-slate-400 outline-none transition focus:border-brand-400 focus:bg-white focus:ring-4 focus:ring-brand-100"
                />
              </form>

              <div className="ml-auto flex items-center gap-1 sm:gap-2">
                <Link
                  href="/courses"
                  className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 sm:hidden"
                  aria-label="Search courses"
                >
                  <Search className="h-5 w-5" />
                </Link>
                <NotificationBell />
                <span className="mx-1 hidden h-7 w-px bg-line sm:block" />
                <UserMenu user={user} isTA={isTA} />
              </div>
            </div>
          </header>

          <main className="mx-auto w-full max-w-[1480px] flex-1 px-4 py-6 sm:px-6 lg:px-9 lg:py-8">{children}</main>

          <footer className="border-t border-line/70 px-6 py-5 text-center text-xs text-slate-400 lg:px-9">
            UniSphere University LMS · One centralized platform for the entire university · © {new Date().getFullYear()}
          </footer>
        </div>
      </div>
    </ToastProvider>
  );
}
