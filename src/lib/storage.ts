import "server-only";
import { randomBytes } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, rm, stat } from "node:fs/promises";
import path from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";

/**
 * File storage on the server's own disk. Files live in UPLOAD_DIR
 * (default ./data/uploads) under random names; the database keeps the
 * original file name.
 */
const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR ?? "./data/uploads");

/** File types teachers may upload. The type is decided by the extension, never by the browser. */
const TYPES: Record<string, { mime: string; inline: boolean }> = {
  pdf: { mime: "application/pdf", inline: true },
  png: { mime: "image/png", inline: true },
  jpg: { mime: "image/jpeg", inline: true },
  jpeg: { mime: "image/jpeg", inline: true },
  gif: { mime: "image/gif", inline: true },
  webp: { mime: "image/webp", inline: true },
  mp4: { mime: "video/mp4", inline: true },
  webm: { mime: "video/webm", inline: true },
  mp3: { mime: "audio/mpeg", inline: true },
  m4a: { mime: "audio/mp4", inline: true },
  txt: { mime: "text/plain; charset=utf-8", inline: false },
  csv: { mime: "text/csv; charset=utf-8", inline: false },
  zip: { mime: "application/zip", inline: false },
  doc: { mime: "application/msword", inline: false },
  docx: { mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", inline: false },
  ppt: { mime: "application/vnd.ms-powerpoint", inline: false },
  pptx: { mime: "application/vnd.openxmlformats-officedocument.presentationml.presentation", inline: false },
  xls: { mime: "application/vnd.ms-excel", inline: false },
  xlsx: { mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", inline: false },
  dwg: { mime: "application/acad", inline: false },
  dxf: { mime: "application/dxf", inline: false },
};

export const IMAGE_EXTENSIONS = ["png", "jpg", "jpeg", "gif", "webp"];
export const ALLOWED_EXTENSIONS = Object.keys(TYPES);

export const MAX_ATTACHMENT_BYTES = Number(process.env.MAX_UPLOAD_MB ?? 500) * 1024 * 1024;
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

export function extensionOf(name: string) {
  return path.extname(name).slice(1).toLowerCase();
}

export function fileType(name: string) {
  return TYPES[extensionOf(name)] ?? null;
}

export function canShowInline(mimeType: string) {
  return Object.values(TYPES).some((t) => t.inline && t.mime === mimeType);
}

/** Keeps a file name readable but safe to store and to put in a header. */
export function cleanFileName(name: string) {
  const base = path.basename(name).replace(/[^\w.\- ()]+/g, "_").trim();
  return base.slice(-120) || "file";
}

export class FileTooLargeError extends Error {}

const keyPath = (key: string) => {
  if (!/^[a-f0-9]{32}\.[a-z0-9]+$/.test(key)) throw new Error("Invalid storage key");
  return path.join(UPLOAD_DIR, key.slice(0, 2), key);
};

/** Streams an upload to disk. Stops and deletes the partial file if it grows past maxBytes. */
export async function saveUpload(body: ReadableStream<Uint8Array>, extension: string, maxBytes: number) {
  const key = `${randomBytes(16).toString("hex")}.${extension}`;
  const file = keyPath(key);
  await mkdir(path.dirname(file), { recursive: true });
  let size = 0;
  const counter = new Transform({
    transform(chunk: Buffer, _enc, cb) {
      size += chunk.length;
      cb(size > maxBytes ? new FileTooLargeError() : null, chunk);
    },
  });
  try {
    await pipeline(Readable.fromWeb(body as import("node:stream/web").ReadableStream), counter, createWriteStream(file));
  } catch (error) {
    await rm(file, { force: true });
    throw error;
  }
  if (size === 0) {
    await rm(file, { force: true });
    throw new Error("Empty file");
  }
  return { key, size };
}

export async function deleteUpload(key: string) {
  await rm(keyPath(key), { force: true });
}

export async function uploadSize(key: string) {
  try {
    return (await stat(keyPath(key))).size;
  } catch {
    return null;
  }
}

export function readUpload(key: string, range?: { start: number; end: number }) {
  return Readable.toWeb(createReadStream(keyPath(key), range)) as unknown as ReadableStream<Uint8Array>;
}
