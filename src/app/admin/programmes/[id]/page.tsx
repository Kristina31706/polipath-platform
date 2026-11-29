import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { saveProgramme } from "@/app/actions/admin";
import { ProgrammeForm } from "@/components/admin/forms";
import { Card } from "@/components/ui";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Edit programme" };

export default async function EditProgrammePage({ params }: PageProps<"/admin/programmes/[id]">) {
  const { id } = await params;
  const p = await db.programme.findUnique({ where: { id } });
  if (!p) notFound();
  return (
    <>
      <div className="flex items-center justify-between">
        <Link href="/admin/programmes" className="text-sm text-ink-2 hover:text-ink">← Programmes</Link>
        <Link href={`/programmes/${p.slug}`} className="btn-ghost">View page →</Link>
      </div>
      <h1 className="mt-2 mb-6 font-serif text-3xl font-bold">{p.name}</h1>
      <Card>
        <ProgrammeForm
          action={saveProgramme.bind(null, p.id)}
          submitLabel="Save"
          values={{ name: p.name, language: p.language, campus: p.campus ?? "", description: p.description, officialUrl: p.officialUrl ?? "", durationYears: p.durationYears, published: p.published }}
        />
      </Card>
    </>
  );
}
