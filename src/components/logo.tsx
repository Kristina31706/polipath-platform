/** The PoliPath arch mark, redrawn as a simple SVG. */
export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <path d="M8 34V17a12 12 0 0 1 24 0v17" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M12 34V17a8 8 0 0 1 16 0v17" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <rect x="18" y="3" width="4" height="4" fill="var(--brick)" />
      <path d="M20 14 13 33h14z" fill="var(--brick)" />
      <path d="M5 34h30M4 37h32" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2 text-ink">
      <LogoMark />
      <span className="font-serif text-xl font-bold tracking-tight">PoliPath</span>
    </span>
  );
}
