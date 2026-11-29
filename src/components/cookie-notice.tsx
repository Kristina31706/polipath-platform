"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";

const KEY = "pp_cookie_notice";
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
function seen() {
  try {
    return window.localStorage.getItem(KEY) === "1";
  } catch {
    return true;
  }
}

/** A short notice, not a consent wall: the site only uses a necessary sign-in cookie. */
export function CookieNotice() {
  // On the server (and before hydration) the notice is hidden, so it never flashes for returning visitors.
  const hidden = useSyncExternalStore(subscribe, seen, () => true);
  if (hidden) return null;
  return (
    <div role="region" aria-label="Cookie notice" className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-card/95 shadow-lg backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
        <p>
          PoliPath uses one necessary cookie to keep you signed in. No tracking, no advertising.{" "}
          <Link href="/cookies" className="font-semibold underline underline-offset-2">Read more</Link>
        </p>
        <button
          type="button"
          className="btn-primary shrink-0"
          onClick={() => {
            try {
              window.localStorage.setItem(KEY, "1");
            } catch {}
            listeners.forEach((fn) => fn());
          }}
        >
          OK
        </button>
      </div>
    </div>
  );
}
