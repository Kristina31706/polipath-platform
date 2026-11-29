"use client";

import { useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

/**
 * A text box for lesson and question text with formatting buttons, image
 * upload and a preview. The text is stored as Markdown.
 */
export function MarkdownEditor({
  name,
  defaultValue = "",
  value,
  onChange,
  courseId,
  rows = 14,
  placeholder,
  id,
}: {
  name?: string;
  defaultValue?: string;
  value?: string;
  onChange?: (value: string) => void;
  courseId: string;
  rows?: number;
  placeholder?: string;
  id?: string;
}) {
  const [inner, setInner] = useState(defaultValue);
  const text = value ?? inner;
  const setText = (v: string) => {
    if (value === undefined) setInner(v);
    onChange?.(v);
  };
  const [preview, setPreview] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  /** Wraps the selection, or inserts sample text when nothing is selected. */
  function wrap(before: string, after: string, sample: string) {
    const el = area.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e } = el;
    const selected = text.slice(s, e) || sample;
    setText(text.slice(0, s) + before + selected + after + text.slice(e));
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(s + before.length, s + before.length + selected.length);
    });
  }

  function insertAtCursor(snippet: string) {
    const el = area.current;
    const at = el ? el.selectionStart : text.length;
    setText(text.slice(0, at) + snippet + text.slice(at));
  }

  async function uploadImage(file: File) {
    setUploading(true);
    setError(null);
    try {
      const res = await fetch(`/api/uploads?courseId=${encodeURIComponent(courseId)}&name=${encodeURIComponent(file.name)}`, { method: "PUT", body: file });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Upload failed.");
      insertAtCursor(`\n\n![${file.name.replace(/\.[^.]+$/, "")}](${data.url})\n\n`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  const tool = "rounded-md border border-line bg-white px-2.5 py-1 text-sm hover:border-ink-2 disabled:opacity-50";
  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-1.5">
        <button type="button" className={`${tool} font-bold`} onClick={() => wrap("**", "**", "bold text")} disabled={preview}>B</button>
        <button type="button" className={`${tool} italic`} onClick={() => wrap("*", "*", "italic text")} disabled={preview}>I</button>
        <button type="button" className={tool} onClick={() => wrap("\n## ", "\n", "Heading")} disabled={preview}>Heading</button>
        <button type="button" className={tool} onClick={() => wrap("\n- ", "\n", "List item")} disabled={preview}>List</button>
        <button type="button" className={tool} onClick={() => wrap("[", "](https://)", "link text")} disabled={preview}>Link</button>
        <button type="button" className={tool} onClick={() => fileInput.current?.click()} disabled={preview || uploading}>
          {uploading ? "Uploading…" : "Insert image"}
        </button>
        <input ref={fileInput} type="file" accept="image/png,image/jpeg,image/gif,image/webp" hidden onChange={(e) => e.target.files?.[0] && uploadImage(e.target.files[0])} />
        <button type="button" className={`${tool} ml-auto ${preview ? "border-ink bg-ink text-paper" : ""}`} onClick={() => setPreview(!preview)}>
          {preview ? "Back to editing" : "Preview"}
        </button>
      </div>
      {error && <p className="mb-2 text-sm text-brick">{error}</p>}
      {preview ? (
        <div className="prose-pp min-h-40 rounded-xl border border-line bg-white p-4">
          {text.trim() ? <ReactMarkdown remarkPlugins={[remarkGfm]}>{text}</ReactMarkdown> : <p className="text-ink-2">Nothing to preview yet.</p>}
        </div>
      ) : null}
      <textarea
        ref={area}
        id={id}
        name={name}
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={rows}
        placeholder={placeholder}
        hidden={preview}
        className="input font-mono text-sm leading-relaxed"
      />
    </div>
  );
}
