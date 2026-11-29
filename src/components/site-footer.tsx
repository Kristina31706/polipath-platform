import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-line bg-paper-2/60">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-sm text-ink-2 sm:flex-row sm:justify-between">
        <p>
          PoliPath is an independent study platform. It is not affiliated with Politecnico di Torino.
        </p>
        <nav className="flex gap-4">
          <Link href="/programmes" className="hover:text-ink">Programmes</Link>
          <Link href="/forums" className="hover:text-ink">Forums</Link>
          <Link href="/entrance-exams" className="hover:text-ink">Entrance exams</Link>
        </nav>
      </div>
    </footer>
  );
}
