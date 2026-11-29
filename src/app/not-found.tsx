import Link from "next/link";

export default function NotFound() {
  return (
    <div className="grid-paper flex min-h-[60vh] items-center justify-center px-4 py-16 text-center">
      <div>
        <p className="eyebrow">Error 404</p>
        <h1 className="mt-2 font-serif text-4xl font-bold sm:text-5xl">This page does not exist</h1>
        <p className="mx-auto mt-3 max-w-md text-ink-2">The link may be old, or the page may have been moved or unpublished.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/" className="btn-primary">Go to the home page</Link>
          <Link href="/programmes" className="btn-ghost">Browse programmes</Link>
        </div>
      </div>
    </div>
  );
}
