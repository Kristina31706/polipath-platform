import type { MetadataRoute } from "next";
import { db } from "@/lib/db";

// Built when requested, so new courses appear without a rebuild.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (process.env.SITE_URL || "http://localhost:3000").replace(/\/+$/, "");
  const [programmes, courses, forums] = await Promise.all([
    db.programme.findMany({ where: { published: true }, select: { slug: true } }),
    db.course.findMany({ where: { published: true }, select: { slug: true, updatedAt: true } }),
    db.forum.findMany({ where: { OR: [{ courseId: null }, { course: { published: true } }] }, select: { slug: true } }),
  ]);
  const fixed = ["", "/programmes", "/forums", "/entrance-exams", "/about", "/teach", "/contact", "/privacy", "/terms", "/cookies"];
  return [
    ...fixed.map((path) => ({ url: `${base}${path}` })),
    ...programmes.map((p) => ({ url: `${base}/programmes/${p.slug}` })),
    ...courses.map((c) => ({ url: `${base}/courses/${c.slug}`, lastModified: c.updatedAt })),
    ...forums.map((f) => ({ url: `${base}/forums/${f.slug}` })),
  ];
}
