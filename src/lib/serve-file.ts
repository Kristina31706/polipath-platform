import "server-only";
import { canShowInline, readUpload, uploadSize } from "@/lib/storage";

/** Sends a stored file, with support for byte ranges so videos can seek. */
export async function serveFile(
  request: Request,
  file: { storageKey: string; name: string; mimeType: string },
  options: { cacheControl: string },
) {
  const size = await uploadSize(file.storageKey);
  if (size === null) return new Response("File not found", { status: 404 });

  const disposition = canShowInline(file.mimeType) ? "inline" : "attachment";
  const headers = new Headers({
    "Content-Type": file.mimeType,
    "Content-Disposition": `${disposition}; filename*=UTF-8''${encodeURIComponent(file.name)}`,
    "Accept-Ranges": "bytes",
    "Cache-Control": options.cacheControl,
    "X-Content-Type-Options": "nosniff",
  });

  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") ?? "");
  if (range && (range[1] || range[2])) {
    let start: number;
    let end: number;
    if (range[1]) {
      start = Number(range[1]);
      end = range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    } else {
      start = Math.max(0, size - Number(range[2]));
      end = size - 1;
    }
    if (start > end || start >= size) {
      headers.set("Content-Range", `bytes */${size}`);
      return new Response(null, { status: 416, headers });
    }
    headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
    headers.set("Content-Length", String(end - start + 1));
    return new Response(readUpload(file.storageKey, { start, end }), { status: 206, headers });
  }

  headers.set("Content-Length", String(size));
  if (request.method === "HEAD") return new Response(null, { headers });
  return new Response(readUpload(file.storageKey), { headers });
}
