import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

/** For uptime monitors: answers 200 when the site and its database both work. */
export async function GET() {
  try {
    await db.$queryRaw`SELECT 1`;
    return Response.json({ status: "ok" });
  } catch {
    return Response.json({ status: "database unavailable" }, { status: 503 });
  }
}
