import type { ReactNode } from "react";
import { LogoMark } from "@/components/logo";

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="grid-paper flex min-h-[70vh] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-line bg-card p-8 shadow-sm">
        <LogoMark className="h-10 w-10 text-ink" />
        <h1 className="mt-4 font-serif text-3xl font-bold">{title}</h1>
        <p className="mt-1 mb-6 text-ink-2">{subtitle}</p>
        {children}
      </div>
    </div>
  );
}
