import { cn } from "@/lib/utils";
import Link from "next/link";

export function AdminHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-ink-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function StatCard({ label, value, hint, tone }: { label: string; value: string | number; hint?: string; tone?: "green" | "red" | "amber" | "blue" }) {
  const tones: Record<string, string> = {
    green: "text-sage-700",
    red: "text-sale",
    amber: "text-cognac-600",
    blue: "text-ink",
  };
  return (
    <div className="rounded-2xl border border-ink/10 bg-paper-card p-5">
      <p className="text-2xs uppercase tracking-wide text-ink-muted">{label}</p>
      <p className={cn("mt-1 font-display text-2xl font-semibold", tone && tones[tone])}>{value}</p>
      {hint && <p className="mt-0.5 text-xs text-ink-muted">{hint}</p>}
    </div>
  );
}

const TONE_STYLES: Record<string, string> = {
  green: "bg-sage-100 text-sage-700",
  red: "bg-sale/10 text-sale",
  amber: "bg-cognac-50 text-cognac-700",
  blue: "bg-ink/5 text-ink",
  indigo: "bg-ink/5 text-ink",
  violet: "bg-ink/5 text-ink",
  orange: "bg-cognac-50 text-cognac-700",
};

export function Badge({ label, tone = "blue" }: { label: string; tone?: string }) {
  return (
    <span className={cn("inline-flex rounded-full px-2.5 py-0.5 text-2xs font-medium", TONE_STYLES[tone] || TONE_STYLES.blue)}>
      {label}
    </span>
  );
}

export function AdminCard({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("rounded-2xl border border-ink/10 bg-paper-card p-6", className)}>{children}</div>;
}

export function EmptyState({ title, cta }: { title: string; cta?: { href: string; label: string } }) {
  return (
    <div className="rounded-2xl border border-dashed border-ink/20 py-16 text-center">
      <p className="text-ink-muted">{title}</p>
      {cta && <Link href={cta.href} className="btn-primary mt-4 inline-flex">{cta.label}</Link>}
    </div>
  );
}
