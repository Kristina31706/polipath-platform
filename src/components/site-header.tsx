import Link from "next/link";
import { logout } from "@/app/actions/auth";
import { getCurrentUser, hasRole } from "@/lib/session";
import { Logo } from "./logo";

const nav = [
  { href: "/programmes", label: "Programmes" },
  { href: "/prep", label: "Entrance exams" },
  { href: "/forums", label: "Forums" },
];

export async function SiteHeader() {
  const user = await getCurrentUser();
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-paper/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <Link href="/" aria-label="PoliPath home">
          <Logo />
        </Link>
        <nav className="order-3 flex w-full gap-5 overflow-x-auto text-sm font-medium sm:order-none sm:w-auto">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className="whitespace-nowrap py-1 text-ink-2 hover:text-ink">
              {n.label}
            </Link>
          ))}
          {hasRole(user, "ADMIN") && (
            <Link href="/admin" className="whitespace-nowrap py-1 text-ink-2 hover:text-ink">
              Admin
            </Link>
          )}
        </nav>
        <div className="ml-auto flex items-center gap-3 text-sm">
          {user ? (
            <>
              <Link href="/dashboard" className="font-medium hover:text-brick">
                My courses
              </Link>
              <span className="hidden h-8 w-8 items-center justify-center rounded-full bg-sky text-xs font-bold text-ink sm:flex" title={user.name}>
                {initials(user.name)}
              </span>
              <form action={logout}>
                <button className="text-ink-2 hover:text-ink">Sign out</button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className="font-medium hover:text-brick">
                Sign in
              </Link>
              <Link href="/signup" className="btn-primary">
                Join free
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}
