import { db } from "@/lib/db";
import { canManageCourse } from "@/lib/permissions";
import { getCurrentUser } from "@/lib/session";
import {
  ALLOWED_EXTENSIONS,
  cleanFileName,
  deleteUpload,
  extensionOf,
  fileType,
  FileTooLargeError,
  IMAGE_EXTENSIONS,
  MAX_ATTACHMENT_BYTES,
  MAX_IMAGE_BYTES,
  saveUpload,
} from "@/lib/storage";

const json = (status: number, error: string) => Response.json({ error }, { status });

/**
 * Upload endpoint for teachers. The file is the raw request body, so large
 * files are streamed to disk instead of being held in memory.
 *
 *   PUT /api/uploads?lessonId=...&name=notes.pdf   -> lesson attachment
 *   PUT /api/uploads?courseId=...&name=plan.png    -> image for lesson text
 */
export async function PUT(request: Request) {
  // Only accept uploads sent from our own pages.
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!origin || !host || new URL(origin).host !== host) return json(403, "Uploads must come from the site itself.");

  const user = await getCurrentUser();
  if (!user) return json(401, "Please sign in.");

  const url = new URL(request.url);
  const lessonId = url.searchParams.get("lessonId");
  const mediaCourseId = url.searchParams.get("courseId");
  const name = cleanFileName(url.searchParams.get("name") ?? "");
  const extension = extensionOf(name);
  const type = fileType(name);
  if (!request.body) return json(400, "No file received.");

  if (lessonId) {
    const lesson = await db.lesson.findUnique({ where: { id: lessonId }, select: { section: { select: { courseId: true } } } });
    if (!lesson || !(await canManageCourse(user, lesson.section.courseId))) return json(404, "Lesson not found.");
    if (!type) return json(415, `This file type is not allowed. Allowed: ${ALLOWED_EXTENSIONS.join(", ")}.`);
    try {
      const saved = await saveUpload(request.body, extension, MAX_ATTACHMENT_BYTES);
      try {
        const attachment = await db.attachment.create({
          data: { lessonId, name, storageKey: saved.key, mimeType: type.mime, sizeBytes: saved.size },
        });
        return Response.json({ id: attachment.id, name, url: `/files/${attachment.id}` });
      } catch (error) {
        await deleteUpload(saved.key);
        throw error;
      }
    } catch (error) {
      return uploadError(error, MAX_ATTACHMENT_BYTES);
    }
  }

  if (mediaCourseId) {
    if (!(await canManageCourse(user, mediaCourseId))) return json(404, "Course not found.");
    if (!type || !IMAGE_EXTENSIONS.includes(extension)) return json(415, `Only images can be inserted: ${IMAGE_EXTENSIONS.join(", ")}.`);
    try {
      const saved = await saveUpload(request.body, extension, MAX_IMAGE_BYTES);
      try {
        const media = await db.media.create({
          data: { courseId: mediaCourseId, name, storageKey: saved.key, mimeType: type.mime, sizeBytes: saved.size },
        });
        return Response.json({ id: media.id, name, url: `/media/${media.id}` });
      } catch (error) {
        await deleteUpload(saved.key);
        throw error;
      }
    } catch (error) {
      return uploadError(error, MAX_IMAGE_BYTES);
    }
  }

  return json(400, "Missing lessonId or courseId.");
}

function uploadError(error: unknown, maxBytes: number) {
  if (error instanceof FileTooLargeError) return json(413, `The file is too large. The limit is ${Math.round(maxBytes / (1024 * 1024))} MB.`);
  console.error("Upload failed", error);
  return json(500, "The upload failed. Please try again.");
}
