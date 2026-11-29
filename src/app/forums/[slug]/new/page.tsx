import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createThread } from "@/app/actions/forums";
import { NewThreadForm } from "@/components/forum-forms";
import { Card } from "@/components/ui";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "New thread" };

export default async function NewThreadPage({ params }: PageProps<"/forums/[slug]/new">) {
  const { slug } = await params;
  await requireUser(`/forums/${slug}/new`);
  const forum = await db.forum.findUnique({ where: { slug }, select: { title: true } });
  if (!forum) notFound();
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Link href={`/forums/${slug}`} className="text-sm text-ink-2 hover:text-ink">← {forum.title}</Link>
      <h1 className="mt-2 mb-6 font-serif text-3xl font-bold">New thread</h1>
      <Card>
        <NewThreadForm action={createThread.bind(null, slug)} />
      </Card>
    </div>
  );
}
