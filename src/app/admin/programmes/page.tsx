import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Card } from "@/components/ui";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Programmes" };

export default async function AdminProgrammesPage() {
  const programmes = await db.programme.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { courses: true, students: true } } } });
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="font-serif text-4xl font-bold">Programmes</h1>
        <Link href="/admin/programmes/new" className="btn-primary">+ New programme</Link>
      </div>
      <Card className="mt-6 divide-y divide-line p-0">
        {programmes.map((p) => (
          <Link key={p.id} href={`/admin/programmes/${p.id}`} className="flex flex-wrap items-center gap-3 px-5 py-4 hover:bg-paper">
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{p.name}</p>
              <p className="text-sm text-ink-2">{p._count.courses} courses · {p._count.students} students</p>
            </div>
            {p.language === "ENGLISH" ? <Badge tone="sky">English</Badge> : <Badge>Italian and English</Badge>}
            {p.published ? <Badge tone="ok">Visible</Badge> : <Badge>Hidden</Badge>}
          </Link>
        ))}
      </Card>
    </>
  );
}
