import { db } from "@/lib/db";
import { serveFile } from "@/lib/serve-file";

/** Images embedded in lesson text and quiz questions. Addressed by a random id. */
export async function GET(request: Request, ctx: RouteContext<"/media/[id]">) {
  const { id } = await ctx.params;
  const media = await db.media.findUnique({ where: { id } });
  if (!media) return new Response("Not found", { status: 404 });
  return serveFile(request, media, { cacheControl: "public, max-age=31536000, immutable" });
}
