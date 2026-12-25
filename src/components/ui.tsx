"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useFormStatus } from "react-dom";
import { Loader2, X, AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react";
import { cn, initials } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Logo                                                                */
/* ------------------------------------------------------------------ */
export function Logo({
  size = "md",
  wordmark = true,
  className,
}: {
  size?: "sm" | "md" | "lg";
  wordmark?: boolean;
  className?: string;
}) {
  const dim = size === "lg" ? 44 : size === "sm" ? 30 : 38;
  const text = size === "lg" ? "text-[26px]" : size === "sm" ? "text-lg" : "text-[22px]";
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <svg width={dim} height={dim} viewBox="0 0 64 64" fill="none" aria-hidden>
        <defs>
          <linearGradient id="uslogo" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#7C4DFF" />
            <stop offset="1" stopColor="#5B2FD4" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill="url(#uslogo)" />
        <path d="M32 14 8 25l24 11 20-9.17V40h4V25L32 14z" fill="#fff" />
        <path d="M20 31.5V40c0 3.3 5.4 6 12 6s12-2.7 12-6v-8.5l-12 5.5-12-5.5z" fill="#E9E2FF" />
      </svg>
      {wordmark && (
        <span className={cn("font-display font-700 font-bold tracking-tight text-ink", text)}>
          Uni<span className="text-brand-600">Sphere</span>
        </span>
      )}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Button                                                              */
/* ------------------------------------------------------------------ */
export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "danger"
  | "success"
  | "dark";
export type ButtonSize = "sm" | "md" | "lg" | "icon" | "iconSm";

export function buttonClasses(
  variant: ButtonVariant = "primary",
  size: ButtonSize = "md",
  className?: string
): string {
  const base =
    "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-100 disabled:pointer-events-none disabled:opacity-60 active:scale-[0.98] cursor-pointer select-none";
  const sizes: Record<ButtonSize, string> = {
    sm: "h-9 px-3.5 text-[13px]",
    md: "h-10.5 px-4.5 py-2.5",
    lg: "h-12 px-6 text-[15px]",
    icon: "h-10 w-10",
    iconSm: "h-8.5 w-8.5 h-9 w-9 rounded-lg",
  };
  const variants: Record<ButtonVariant, string> = {
    primary:
      "bg-brand-600 text-white shadow-[0_6px_16px_-6px_rgba(109,59,238,0.6)] hover:bg-brand-700 hover:shadow-[0_8px_20px_-6px_rgba(109,59,238,0.7)]",
    secondary: "bg-brand-50 text-brand-700 hover:bg-brand-100",
    outline: "border border-line bg-white text-ink hover:border-brand-300 hover:text-brand-700 hover:bg-brand-50/40",
    ghost: "text-body hover:bg-slate-100 hover:text-ink",
    danger: "bg-red-50 text-red-600 border border-red-100 hover:bg-red-100",
    success: "bg-emerald-500 text-white hover:bg-emerald-600 shadow-[0_6px_16px_-6px_rgba(16,185,129,0.6)]",
    dark: "bg-ink text-white hover:bg-slate-800",
  };
  return cn(base, sizes[size], variants[variant], className);
}

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant, size, className, loading, children, disabled, ...props },
  ref
) {
  return (
    <button
      ref={ref}
      className={buttonClasses(variant, size, className)}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
});

export function ButtonLink({
  href,
  variant,
  size,
  className,
  children,
}: {
  href: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Link href={href} className={buttonClasses(variant, size, className)}>
      {children}
    </Link>
  );
}

/** Button that runs a server action with a pending spinner + router refresh. */
export function ServerButton({
  action,
  children,
  variant = "outline",
  size = "sm",
  className,
  confirm,
  title = "Are you sure?",
  message,
  disabled,
}: {
  action: () => Promise<unknown> | unknown;
  children: React.ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  confirm?: boolean;
  title?: string;
  message?: string;
  disabled?: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();
  const [open, setOpen] = React.useState(false);

  const run = () =>
    startTransition(async () => {
      await action();
      router.refresh();
    });

  return (
    <>
      <button
        type="button"
        disabled={disabled || pending}
        onClick={() => (confirm ? setOpen(true) : run())}
        className={buttonClasses(variant, size, className)}
      >
        {pending && <Loader2 className="h-4 w-4 animate-spin" />}
        {children}
      </button>
      {confirm && (
        <Modal open={open} onClose={() => setOpen(false)} title={title} size="sm"
          footer={
            <>
              <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button
                variant="danger"
                onClick={() => {
                  setOpen(false);
                  run();
                }}
              >
                Confirm
              </Button>
            </>
          }
        >
          <p className="text-sm leading-relaxed text-muted">{message ?? "This action cannot be undone."}</p>
        </Modal>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Card                                                                */
/* ------------------------------------------------------------------ */
export function Card({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("us-card", className)} {...props}>
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  subtitle,
  icon: Icon,
  action,
  className,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ElementType;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-start justify-between gap-3 border-b border-line/70 px-5 py-4 sm:px-6", className)}>
      <div className="flex min-w-0 items-center gap-3">
        {Icon && (
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
            <Icon className="h-5 w-5" />
          </span>
        )}
        <div className="min-w-0">
          <h3 className="truncate font-display text-[17px] font-bold text-ink">{title}</h3>
          {subtitle && <p className="mt-0.5 truncate text-[13px] text-muted">{subtitle}</p>}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Stat card                                                           */
/* ------------------------------------------------------------------ */
const tones: Record<string, { chip: string; surface: string; value: string }> = {
  brand: { chip: "bg-brand-100 text-brand-700", surface: "from-brand-50/90 via-white to-white border-brand-100/70", value: "text-ink" },
  blue: { chip: "bg-blue-100 text-blue-600", surface: "from-blue-50/90 via-white to-white border-blue-100/70", value: "text-ink" },
  green: { chip: "bg-emerald-100 text-emerald-600", surface: "from-emerald-50/90 via-white to-white border-emerald-100/70", value: "text-emerald-700" },
  amber: { chip: "bg-amber-100 text-amber-600", surface: "from-amber-50/90 via-white to-white border-amber-100/70", value: "text-ink" },
  pink: { chip: "bg-pink-100 text-pink-600", surface: "from-pink-50/90 via-white to-white border-pink-100/70", value: "text-ink" },
  violet: { chip: "bg-violet-100 text-violet-600", surface: "from-violet-50/90 via-white to-white border-violet-100/70", value: "text-ink" },
  red: { chip: "bg-red-100 text-red-600", surface: "from-red-50/90 via-white to-white border-red-100/70", value: "text-ink" },
  slate: { chip: "bg-slate-200 text-slate-700", surface: "from-slate-100/90 via-white to-white border-slate-200/70", value: "text-ink" },
};

export function StatCard({
  icon: Icon,
  value,
  label,
  tone = "brand",
  hint,
  delay,
}: {
  icon: React.ElementType;
  value: React.ReactNode;
  label: string;
  tone?: keyof typeof tones;
  hint?: string;
  delay?: number;
}) {
  const t = tones[tone] ?? tones.brand;
  return (
    <div
      className={cn(
        "group relative overflow-hidden rounded-2xl border bg-gradient-to-br p-4 shadow-card transition-transform duration-300 hover:-translate-y-0.5 sm:p-5",
        t.surface
      )}
      style={delay ? { animationDelay: `${delay}ms` } : undefined}
    >
      <div className="flex items-center gap-3.5">
        <span className={cn("flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-105 sm:h-14 sm:w-14", t.chip)}>
          <Icon className="h-6 w-6 sm:h-7 sm:w-7" strokeWidth={2.1} />
        </span>
        <div className="min-w-0">
          <div className={cn("font-display text-2xl font-bold leading-none tracking-tight sm:text-[34px]", t.value)}>
            {value}
          </div>
          <div className="mt-1.5 truncate text-[12.5px] font-medium text-muted sm:text-sm">{label}</div>
        </div>
      </div>
      {hint && <div className="mt-2.5 text-[11.5px] font-medium text-slate-400">{hint}</div>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Badge / Avatar / Progress                                           */
/* ------------------------------------------------------------------ */
const badgeTones: Record<string, string> = {
  brand: "bg-brand-50 text-brand-700 ring-brand-200/70",
  green: "bg-emerald-50 text-emerald-700 ring-emerald-200/70",
  amber: "bg-amber-50 text-amber-700 ring-amber-200/70",
  red: "bg-red-50 text-red-700 ring-red-200/70",
  blue: "bg-blue-50 text-blue-700 ring-blue-200/70",
  pink: "bg-pink-50 text-pink-700 ring-pink-200/70",
  slate: "bg-slate-100 text-slate-600 ring-slate-200",
  violet: "bg-violet-50 text-violet-700 ring-violet-200/70",
};

export function Badge({
  tone = "slate",
  children,
  className,
  dot,
}: {
  tone?: keyof typeof badgeTones;
  children: React.ReactNode;
  className?: string;
  dot?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ring-inset",
        badgeTones[tone],
        className
      )}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

export function Avatar({
  name,
  color = "#6D3BEE",
  size = 40,
  className,
}: {
  name: string;
  color?: string | null;
  size?: number;
  className?: string;
}) {
  return (
    <span
      className={cn("inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white", className)}
      style={{ width: size, height: size, backgroundColor: color ?? "#6D3BEE", fontSize: size * 0.36 }}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}

export function ProgressBar({
  value,
  className,
  barClassName,
}: {
  value: number;
  className?: string;
  barClassName?: string;
}) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className={cn("h-2.5 w-full overflow-hidden rounded-full bg-slate-100", className)}>
      <div
        className={cn("h-full rounded-full bg-gradient-to-r from-brand-500 to-brand-600 transition-[width] duration-700 ease-out", barClassName)}
        style={{ width: `${v}%` }}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Form fields                                                         */
/* ------------------------------------------------------------------ */
export function Field({
  label,
  required,
  hint,
  error,
  children,
  className,
}: {
  label?: string;
  required?: boolean;
  hint?: string;
  error?: string | null;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      {label && (
        <label className="us-label">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-red-600">
          <XCircle className="h-3.5 w-3.5" /> {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-slate-400">{hint}</p>
      ) : null}
    </div>
  );
}

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, ...props }, ref) {
    return <input ref={ref} className={cn("us-input", className)} {...props} />;
  }
);

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function Textarea({ className, ...props }, ref) {
    return <textarea ref={ref} className={cn("us-input min-h-[96px] resize-y", className)} {...props} />;
  }
);

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  function Select({ className, children, ...props }, ref) {
    return (
      <select ref={ref} className={cn("us-input appearance-none bg-[url('data:image/svg+xml;charset=utf-8,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2216%22 height=%2216%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%2364748b%22 stroke-width=%222.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22m6 9 6 6 6-6%22/%3E%3C/svg%3E')] bg-[position:right_0.75rem_center] bg-no-repeat pr-9", className)} {...props}>
        {children}
      </select>
    );
  }
);

/* ------------------------------------------------------------------ */
/* Modal                                                               */
/* ------------------------------------------------------------------ */
export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
}) {
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;
  const widths = { sm: "max-w-md", md: "max-w-lg", lg: "max-w-2xl", xl: "max-w-4xl" };
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true">
      <div className="anim-fade-in absolute inset-0 bg-ink/45 backdrop-blur-[2px]" onClick={onClose} />
      <div className={cn("anim-scale-in relative flex max-h-[94dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-pop sm:rounded-2xl", widths[size])}>
        {title && (
          <div className="flex items-start justify-between gap-4 border-b border-line/70 px-5 py-4 sm:px-6">
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold text-ink">{title}</h2>
              {subtitle && <p className="mt-0.5 text-[13px] text-muted">{subtitle}</p>}
            </div>
            <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-ink" aria-label="Close dialog">
              <X className="h-5 w-5" />
            </button>
          </div>
        )}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
        {footer && <div className="flex flex-col-reverse gap-2.5 border-t border-line/70 bg-slate-50/60 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">{footer}</div>}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Tabs                                                                */
/* ------------------------------------------------------------------ */
export type TabItem = { key: string; label: string; icon?: React.ElementType; count?: number };

export function Tabs({
  tabs,
  active,
  onChange,
  variant = "pill",
  className,
}: {
  tabs: TabItem[];
  active: string;
  onChange: (key: string) => void;
  variant?: "pill" | "underline";
  className?: string;
}) {
  if (variant === "underline") {
    return (
      <div className={cn("flex gap-1 overflow-x-auto border-b border-line", className)} role="tablist">
        {tabs.map((t) => {
          const Icon = t.icon;
          const isActive = t.key === active;
          return (
            <button
              key={t.key}
              role="tab"
              aria-selected={isActive}
              onClick={() => onChange(t.key)}
              className={cn(
                "relative flex shrink-0 items-center gap-2 whitespace-nowrap px-4 py-3 text-sm font-semibold transition-colors",
                isActive ? "text-brand-700" : "text-muted hover:text-ink"
              )}
            >
              {Icon && <Icon className="h-4 w-4" />}
              {t.label}
              {typeof t.count === "number" && (
                <span className={cn("rounded-full px-1.5 py-0.5 text-[10px] font-bold", isActive ? "bg-brand-100 text-brand-700" : "bg-slate-100 text-slate-500")}>
                  {t.count}
                </span>
              )}
              {isActive && <span className="absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-brand-600" />}
            </button>
          );
        })}
      </div>
    );
  }
  return (
    <div className={cn("flex gap-1.5 overflow-x-auto rounded-2xl bg-slate-100 p-1.5", className)} role="tablist">
      {tabs.map((t) => {
        const Icon = t.icon;
        const isActive = t.key === active;
        return (
          <button
            key={t.key}
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(t.key)}
            className={cn(
              "flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 text-[13px] font-semibold transition-all duration-200",
              isActive ? "bg-white text-brand-700 shadow-card" : "text-muted hover:text-ink"
            )}
          >
            {Icon && <Icon className="h-4 w-4" />}
            {t.label}
            {typeof t.count === "number" && (
              <span className={cn("rounded-full px-1.5 text-[10px] font-bold", isActive ? "bg-brand-100 text-brand-700" : "bg-slate-200 text-slate-500")}>
                {t.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Empty state / Page header / Alerts                                  */
/* ------------------------------------------------------------------ */

/** Accepts a rendered icon element (safe across RSC boundaries) or an icon
 *  component type (convenient inside client components). */
export function IconSlot({
  icon,
  className,
  strokeWidth,
}: {
  icon?: React.ReactNode | React.ElementType;
  className?: string;
  strokeWidth?: number;
}) {
  if (icon == null || icon === false) return null;
  if (React.isValidElement(icon)) return icon as React.ReactElement;
  if (typeof icon === "function" || (typeof icon === "object" && icon !== null)) {
    const Cmp = icon as React.ElementType;
    return <Cmp className={className} strokeWidth={strokeWidth} />;
  }
  return <>{icon}</>;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ReactNode | React.ElementType;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-14 text-center", className)}>
      <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-50 text-brand-400">
        <IconSlot icon={icon} className="h-8 w-8" strokeWidth={1.8} />
      </span>
      <h3 className="mt-4 font-display text-base font-bold text-ink">{title}</h3>
      {description && <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
  icon,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  icon?: React.ReactNode | React.ElementType;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 lg:mb-8 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex items-start gap-4">
        {icon && (
          <span className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-[0_10px_24px_-8px_rgba(109,59,238,0.7)] sm:flex">
            <IconSlot icon={icon} className="h-6 w-6" />
          </span>
        )}
        <div>
          <h1 className="font-display text-[26px] font-bold leading-tight tracking-tight text-ink sm:text-[34px]">{title}</h1>
          {description && <p className="mt-1 text-sm text-muted sm:text-[15px]">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

export function Alert({ tone = "info", children, className }: { tone?: "success" | "error" | "info" | "warning"; children: React.ReactNode; className?: string }) {
  const map = {
    success: "bg-emerald-50 text-emerald-800 border-emerald-200",
    error: "bg-red-50 text-red-800 border-red-200",
    info: "bg-brand-50 text-brand-800 border-brand-200",
    warning: "bg-amber-50 text-amber-800 border-amber-200",
  };
  const Icon = tone === "success" ? CheckCircle2 : tone === "error" ? XCircle : tone === "warning" ? AlertTriangle : Info;
  return (
    <div className={cn("flex items-start gap-2.5 rounded-xl border px-4 py-3 text-[13px] font-medium leading-relaxed", map[tone], className)}>
      <Icon className="mt-0.5 h-4.5 w-4.5 h-5 w-5 shrink-0" />
      <div>{children}</div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Toast provider                                                      */
/* ------------------------------------------------------------------ */
type Toast = { id: number; tone: "success" | "error" | "info"; text: string };
const ToastCtx = React.createContext<(tone: Toast["tone"], text: string) => void>(() => {});
export const useToast = () => React.useContext(ToastCtx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<Toast[]>([]);
  const push = React.useCallback((tone: Toast["tone"], text: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, tone, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3800);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed bottom-4 left-1/2 z-[90] flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 flex-col gap-2 sm:left-auto sm:right-5 sm:translate-x-0">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="anim-scale-in pointer-events-auto flex items-center gap-2.5 rounded-xl border border-line bg-white px-4 py-3 text-sm font-semibold text-ink shadow-pop"
          >
            {t.tone === "success" ? (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
            ) : t.tone === "error" ? (
              <XCircle className="h-5 w-5 shrink-0 text-red-500" />
            ) : (
              <Info className="h-5 w-5 shrink-0 text-brand-500" />
            )}
            <span className="leading-snug">{t.text}</span>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

/* ------------------------------------------------------------------ */
/* Form submit button                                                  */
/* ------------------------------------------------------------------ */
export function SubmitButton({
  children,
  variant = "primary",
  size = "md",
  className,
  disabled,
}: {
  children: React.ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  disabled?: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant={variant} size={size} className={className} loading={pending} disabled={disabled}>
      {children}
    </Button>
  );
}
