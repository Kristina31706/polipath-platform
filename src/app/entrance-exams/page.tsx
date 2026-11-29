import type { Metadata } from "next";
import Link from "next/link";
import { Card, PageHeader } from "@/components/ui";
import { getSetting, safeExternalUrl } from "@/lib/settings";

export const metadata: Metadata = { title: "Entrance exam preparation" };

export default async function EntranceExamsPage() {
  const url = safeExternalUrl(await getSetting("prepUrl"));
  return (
    <>
      <PageHeader eyebrow="Not a student yet?" title="We also prepare you for the entrance exam">
        This platform is for students who are already at Politecnico di Torino. If you are still getting ready for the admission
        test, PoliPath has separate preparation courses.
      </PageHeader>
      <div className="mx-auto max-w-3xl px-4 py-10">
        <Card>
          <h2 className="font-serif text-2xl font-bold">PoliPath entrance exam courses</h2>
          <p className="mt-2 text-ink-2">
            Lessons, practice tests and guidance in English, on our preparation site.
          </p>
          {url ? (
            <a href={url} target="_blank" rel="noreferrer" className="btn-primary mt-5">Go to the preparation courses →</a>
          ) : (
            <p className="mt-5 rounded-lg bg-paper-2 px-4 py-3 text-sm text-ink-2">The link to the preparation courses will be added here soon.</p>
          )}
        </Card>
        <p className="mt-6 text-sm text-ink-2">
          Already enrolled? <Link href="/programmes" className="underline underline-offset-2">Find your programme</Link>.
        </p>
      </div>
    </>
  );
}
