import Link from "next/link";

const columns = [
  ["Study", [["/programmes", "Programmes"], ["/forums", "Forums"], ["/entrance-exams", "Entrance exams"]]],
  ["PoliPath", [["/about", "About"], ["/teach", "Teach with us"], ["/contact", "Contact"]]],
  ["Legal", [["/privacy", "Privacy policy"], ["/terms", "Terms of use"], ["/cookies", "Cookies"]]],
] as const;

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-line bg-paper-2/60">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 text-sm text-ink-2 sm:grid-cols-[2fr_1fr_1fr_1fr]">
        <div>
          <p className="font-serif text-lg font-bold text-ink">PoliPath</p>
          <p className="mt-2 max-w-sm">
            An independent study platform for bachelor students. It is not affiliated with Politecnico di Torino.
          </p>
          <p className="mt-4 text-xs">© {new Date().getFullYear()} PoliPath</p>
        </div>
        {columns.map(([title, links]) => (
          <nav key={title} aria-label={title}>
            <p className="mb-2 font-semibold text-ink">{title}</p>
            <ul className="space-y-1.5">
              {links.map(([href, label]) => (
                <li key={href}><Link href={href} className="hover:text-ink">{label}</Link></li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
    </footer>
  );
}
