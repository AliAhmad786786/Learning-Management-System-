import {
  Code2, Boxes, ListTree, Cpu, Database, Layers, Brain, Calculator, Zap, Gauge,
  Briefcase, MessageSquare, Users, Building2, Laptop, GraduationCap, BookOpen,
  FlaskConical, Palette, Globe, type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

const map: Record<string, LucideIcon> = {
  "code-2": Code2,
  code: Code2,
  boxes: Boxes,
  "list-tree": ListTree,
  cpu: Cpu,
  database: Database,
  layers: Layers,
  brain: Brain,
  calculator: Calculator,
  zap: Zap,
  gauge: Gauge,
  briefcase: Briefcase,
  "message-square": MessageSquare,
  users: Users,
  "building-2": Building2,
  laptop: Laptop,
  "graduation-cap": GraduationCap,
  "book-open": BookOpen,
  flask: FlaskConical,
  palette: Palette,
  globe: Globe,
};

export function IconByName({ name, className, strokeWidth }: { name?: string | null; className?: string; strokeWidth?: number }) {
  const Icon = (name && map[name]) || BookOpen;
  return <Icon className={className} strokeWidth={strokeWidth ?? 2} />;
}

export function CourseTile({
  icon,
  color,
  className,
  iconClassName,
}: {
  icon?: string | null;
  color?: string | null;
  className?: string;
  iconClassName?: string;
}) {
  const c = color || "#6D3BEE";
  return (
    <span
      className={cn("flex shrink-0 items-center justify-center rounded-2xl text-white shadow-[0_8px_18px_-8px_rgba(17,24,39,0.45)]", className ?? "h-12 w-12 sm:h-14 sm:w-14")}
      style={{ background: `linear-gradient(135deg, ${c} 0%, ${c}D9 100%)` }}
    >
      <IconByName name={icon} className={iconClassName ?? "h-6 w-6 sm:h-7 sm:w-7"} strokeWidth={2.1} />
    </span>
  );
}
