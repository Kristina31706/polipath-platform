"use client";

import Link from "next/link";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="grid-paper flex min-h-[60vh] items-center justify-center px-4 py-16 text-center">
      <div>
        <p className="eyebrow">Something went wrong</p>
        <h1 className="mt-2 font-serif text-4xl font-bold sm:text-5xl">We could not show this page</h1>
        <p className="mx-auto mt-3 max-w-md text-ink-2">
          This is a problem on our side, not something you did. Try again, and if it keeps happening please tell us.
        </p>
        {error.digest && <p className="mt-2 font-mono text-xs text-ink-2">Reference: {error.digest}</p>}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button onClick={reset} className="btn-primary">Try again</button>
          <Link href="/contact" className="btn-ghost">Contact us</Link>
        </div>
      </div>
    </div>
  );
}
