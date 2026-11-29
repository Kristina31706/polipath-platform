import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { editPost } from "@/app/actions/forums";
import { EditPostForm } from "@/components/forum-forms";
import { Card } from "@/components/ui";
import { db } from "@/lib/db";
import { canModerate, requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Edit post" };

export default async function EditPostPage({ params }: PageProps<"/posts/[id]/edit">) {
  const { id } = await params;
  const user = await requireUser(`/posts/${id}/edit`);
  const post = await db.post.findUnique({ where: { id }, select: { body: true, authorId: true, threadId: true, thread: { select: { title: true } } } });
  if (!post || (post.authorId !== user.id && !canModerate(user))) notFound();
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Link href={`/threads/${post.threadId}`} className="text-sm text-ink-2 hover:text-ink">← {post.thread.title}</Link>
      <h1 className="mt-2 mb-6 font-serif text-3xl font-bold">Edit post</h1>
      <Card><EditPostForm action={editPost.bind(null, id)} body={post.body} /></Card>
    </div>
  );
}
