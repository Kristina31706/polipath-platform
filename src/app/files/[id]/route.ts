import { db } from "@/lib/db";
import { canManageCourse } from "@/lib/permissions";
import { serveFile } from "@/lib/serve-file";
import { getCurrentUser } from "@/lib/session";

/** Lesson files. Signed-in users can open them; free-preview lessons are open to everyone. */
export async function GET(request: Request, ctx: RouteContext<"/files/[id]">) {
  const { id } = await ctx.params;
  const file = await db.attachment.findUnique({
    where: { id },
    include: { lesson: { select: { published: true, isFreePreview: true, section: { select: { courseId: true, course: { select: { published: true } } } } } } },
  });
  if (!file) return new Response("Not found", { status: 404 });

  const user = await getCurrentUser();
  const visible = file.lesson.published && file.lesson.section.course.published;
  const allowed = visible ? !!user || file.lesson.isFreePreview : await canManageCourse(user, file.lesson.section.courseId);
  if (!allowed) return new Response(user ? "Not found" : "Please sign in to open this file.", { status: user ? 404 : 401 });

  return serveFile(request, file, { cacheControl: "private, max-age=3600" });
}
