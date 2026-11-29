"use client";

import { useState } from "react";

/**
 * Videos from YouTube or Vimeo load only after the student presses play,
 * so those companies receive nothing (and set no cookies) before that.
 */
export function VideoEmbed({ src, title }: { src: string; title: string }) {
  const [loaded, setLoaded] = useState(false);
  const provider = src.includes("vimeo") ? "Vimeo" : "YouTube";
  if (loaded) {
    const url = `${src}${src.includes("?") ? "&" : "?"}autoplay=1`;
    return <iframe src={url} title={title} className="h-full w-full" allow="autoplay; fullscreen; picture-in-picture" allowFullScreen />;
  }
  return (
    <button
      type="button"
      onClick={() => setLoaded(true)}
      className="flex h-full w-full flex-col items-center justify-center gap-3 bg-ink text-paper transition hover:brightness-110"
    >
      <span aria-hidden className="flex h-16 w-16 items-center justify-center rounded-full bg-brick text-2xl">▶</span>
      <span className="font-semibold">Play video</span>
      <span className="max-w-xs px-4 text-center text-xs opacity-80">
        The video is hosted by {provider}. Pressing play connects your browser to {provider}, which may set its own cookies.
      </span>
    </button>
  );
}
