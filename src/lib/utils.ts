export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

export function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

export function formatDate(input: Date | string | null | undefined): string {
  if (!input) return "—";
  const d = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function formatDateShort(input: Date | string | null | undefined): string {
  if (!input) return "—";
  const d = typeof input === "string" ? new Date(input) : input;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function formatDay(input: Date | string): string {
  const d = typeof input === "string" ? new Date(input) : input;
  return d.toLocaleDateString("en-US", { month: "short" }).toUpperCase();
}

export function formatDayNum(input: Date | string): string {
  const d = typeof input === "string" ? new Date(input) : input;
  return String(d.getDate());
}

export function formatTime(input: Date | string | null | undefined): string {
  if (!input) return "";
  const d = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

export function toLocalInputValue(input: Date | string | null | undefined): string {
  if (!input) return "";
  const d = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function timeAgo(input: Date | string | null | undefined): string {
  if (!input) return "";
  const d = typeof input === "string" ? new Date(input) : input;
  const diff = Date.now() - d.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return formatDate(d);
}

export function pct(score: number | string | null | undefined, max: number | string): number {
  const s = Number(score ?? 0);
  const m = Number(max);
  if (!m) return 0;
  return Math.round((s / m) * 100);
}

export function letterGrade(score: number | string, max: number | string = 100): string {
  const p = pct(score, max);
  if (p >= 90) return "A+";
  if (p >= 85) return "A";
  if (p >= 80) return "A-";
  if (p >= 75) return "B+";
  if (p >= 70) return "B";
  if (p >= 65) return "B-";
  if (p >= 60) return "C+";
  if (p >= 55) return "C";
  if (p >= 50) return "C-";
  if (p >= 45) return "D";
  return "F";
}

export function gradePoint(letter: string): number {
  const map: Record<string, number> = {
    "A+": 4.0, A: 4.0, "A-": 3.7, "B+": 3.3, B: 3.0, "B-": 2.7,
    "C+": 2.3, C: 2.0, "C-": 1.7, "D+": 1.3, D: 1.0, F: 0.0,
  };
  return map[letter] ?? 0;
}

export function relativeDayLabel(input: Date | string): string {
  const d = typeof input === "string" ? new Date(input) : input;
  const today = new Date();
  const a = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const b = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const diffDays = Math.round((a - b) / 86400000);
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Tomorrow";
  if (diffDays === -1) return "Yesterday";
  return formatDateShort(d);
}

export const COURSE_GRADIENTS = [
  "from-violet-500 to-brand-600",
  "from-blue-400 to-blue-600",
  "from-emerald-400 to-emerald-600",
  "from-orange-400 to-orange-500",
  "from-fuchsia-500 to-pink-500",
  "from-cyan-400 to-sky-600",
  "from-indigo-500 to-indigo-700",
  "from-rose-400 to-red-500",
];

export function gradientFor(seed: string | number): string {
  const key = String(seed);
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return COURSE_GRADIENTS[h % COURSE_GRADIENTS.length];
}
