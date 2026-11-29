import type { ReactNode } from "react";

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "brick" | "sky" | "ok" }) {
  const tones = {
    neutral: "bg-paper-2 text-ink-2",
    brick: "bg-brick/10 text-brick-2",
    sky: "bg-sky-2 text-ink",
    ok: "bg-ok/10 text-ok",
  };
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${tones[tone]}`}>{children}</span>;
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-line bg-card p-5 ${className}`}>{children}</div>;
}

export function ProgressBar({ value, label }: { value: number; label?: string }) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div>
      <div className="h-2 overflow-hidden rounded-full bg-paper-2" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={label ?? "Progress"}>
        <div className="h-full rounded-full bg-brick" style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-1 text-xs text-ink-2">{pct}% complete</p>
    </div>
  );
}

export function PageHeader({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: ReactNode }) {
  return (
    <div className="grid-paper border-b border-line">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
        {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
        <h1 className="font-serif text-3xl font-bold leading-tight sm:text-5xl">{title}</h1>
        {children && <div className="mt-4 max-w-2xl text-lg text-ink-2">{children}</div>}
      </div>
    </div>
  );
}

export function DemoNotice() {
  return (
    <p className="rounded-lg border border-dashed border-brick/50 bg-brick/5 px-3 py-2 text-sm text-brick-2">
      Demo content: this course shows how PoliPath works. It is not the official study plan yet.
    </p>
  );
}

export function FieldError({ errors }: { errors?: string[] }) {
  if (!errors?.length) return null;
  return <p className="mt-1 text-sm text-brick">{errors[0]}</p>;
}
