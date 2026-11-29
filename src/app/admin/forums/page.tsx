import type { Metadata } from "next";
import { deleteForum, saveForum } from "@/app/actions/admin";
import { ForumForm } from "@/components/admin/forms";
import { ConfirmButton } from "@/components/manage/confirm-button";
import { Card } from "@/components/ui";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Forums" };

export default async function AdminForumsPage() {
  const forums = await db.forum.findMany({ where: { scope: "GENERAL" }, orderBy: { position: "asc" }, include: { _count: { select: { threads: true } } } });
  return (
    <>
      <h1 className="font-serif text-4xl font-bold">General forums</h1>
      <p className="mt-2 max-w-2xl text-ink-2">Every course and programme gets its own forum automatically. Here you manage the general ones.</p>
      <div className="mt-6 space-y-3">
        {forums.map((f) => (
          <Card key={f.id}>
            <ForumForm action={saveForum.bind(null, f.id)} values={{ title: f.title, description: f.description }} submitLabel="Save" />
            <div className="mt-2 flex items-center justify-between text-sm text-ink-2">
              <span>{f._count.threads} thread{f._count.threads === 1 ? "" : "s"}</span>
              <form action={deleteForum.bind(null, f.id)}>
                <ConfirmButton message={`Delete the forum “${f.title}” with all ${f._count.threads} threads? This cannot be undone.`}>Delete forum</ConfirmButton>
              </form>
            </div>
          </Card>
        ))}
      </div>
      <h2 className="mt-10 mb-3 font-serif text-2xl font-bold">Add a forum</h2>
      <Card><ForumForm action={saveForum.bind(null, null)} submitLabel="Add" /></Card>
    </>
  );
}
