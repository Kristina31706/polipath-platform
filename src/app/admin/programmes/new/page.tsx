import type { Metadata } from "next";
import Link from "next/link";
import { saveProgramme } from "@/app/actions/admin";
import { ProgrammeForm } from "@/components/admin/forms";
import { Card } from "@/components/ui";

export const metadata: Metadata = { title: "New programme" };

export default function NewProgrammePage() {
  return (
    <>
      <Link href="/admin/programmes" className="text-sm text-ink-2 hover:text-ink">← Programmes</Link>
      <h1 className="mt-2 mb-6 font-serif text-3xl font-bold">New programme</h1>
      <Card><ProgrammeForm action={saveProgramme.bind(null, null)} submitLabel="Create programme" /></Card>
    </>
  );
}
