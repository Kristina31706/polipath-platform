import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { deletePost, moderateThread, replyToThread, reportPost, setPostHidden, toggleAccepted, toggleVote } from "@/app/actions/forums";
import { ConfirmButton } from "@/components/manage/confirm-button";
import { ReplyForm } from "@/components/forum-forms";
import { Markdown } from "@/components/markdown";
import { Badge, Card } from "@/components/ui";
import { db } from "@/lib/db";
import { formatDate, timeAgo } from "@/lib/format";
import { canModerate, getCurrentUser } from "@/lib/session";

async function getThread(id: string) {
  return db.thread.findUnique({
    where: { id },
    include: {
      forum: { select: { slug: true, title: true } },
      posts: {
        orderBy: { createdAt: "asc" },
        include: {
          author: { select: { id: true, name: true, roles: true } },
          _count: { select: { votes: true } },
        },
      },
    },
  });
}

export async function generateMetadata({ params }: PageProps<"/threads/[id]">): Promise<Metadata> {
  const t = await getThread((await params).id);
  return { title: t?.title ?? "Thread" };
}

export default async function ThreadPage({ params, searchParams }: PageProps<"/threads/[id]">) {
  const { id } = await params;
  const { reported } = await searchParams;
  const [thread, user] = await Promise.all([getThread(id), getCurrentUser()]);
  if (!thread) notFound();

  const mod = canModerate(user);
  const isAuthor = user?.id === thread.authorId;
  const myVotes = user
    ? new Set(
        (await db.postVote.findMany({ where: { userId: user.id, postId: { in: thread.posts.map((p) => p.id) } }, select: { postId: true } })).map(
          (v) => v.postId,
        ),
      )
    : new Set<string>();
  const [first, ...replies] = thread.posts.filter((p) => mod || !p.hidden);
  // Show the accepted answer first, then the rest by votes and date.
  replies.sort((a, b) => {
    if (a.id === thread.acceptedPostId) return -1;
    if (b.id === thread.acceptedPostId) return 1;
    return b._count.votes - a._count.votes || a.createdAt.getTime() - b.createdAt.getTime();
  });

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Link href={`/forums/${thread.forum.slug}`} className="text-sm text-ink-2 hover:text-ink">← {thread.forum.title}</Link>
      <h1 className="mt-2 flex flex-wrap items-center gap-2 font-serif text-3xl font-bold leading-tight">
        {thread.title}
      </h1>
      <div className="mt-2 flex flex-wrap gap-2">
        {thread.pinned && <Badge tone="sky">Pinned</Badge>}
        {thread.locked && <Badge>Locked</Badge>}
        {thread.acceptedPostId && <Badge tone="ok">Answered</Badge>}
      </div>
      {mod && (
        <div className="mt-3 flex flex-wrap gap-2 text-sm">
          <form action={moderateThread.bind(null, thread.id, thread.pinned ? "unpin" : "pin")}>
            <button className="btn-ghost">{thread.pinned ? "Unpin" : "Pin"}</button>
          </form>
          <form action={moderateThread.bind(null, thread.id, thread.locked ? "unlock" : "lock")}>
            <button className="btn-ghost">{thread.locked ? "Unlock" : "Lock"}</button>
          </form>
        </div>
      )}

      {reported && <p className="mt-4 rounded-lg bg-ok/10 px-3 py-2 text-sm text-ok">Thank you. The moderators will look at your report.</p>}

      <div className="mt-6 space-y-4">
        {first && renderPost(first, true)}
        {replies.length > 0 && (
          <h2 className="pt-4 font-serif text-xl font-bold">
            {replies.length} {replies.length === 1 ? "reply" : "replies"}
          </h2>
        )}
        {replies.map((p) => renderPost(p))}
      </div>

      <div className="mt-8">
        {thread.locked && !mod ? (
          <Card><p className="text-ink-2">This thread is locked. New replies are closed.</p></Card>
        ) : user ? (
          <Card><ReplyForm action={replyToThread.bind(null, thread.id)} /></Card>
        ) : (
          <Card>
            <p className="text-ink-2">Sign in to reply.</p>
            <Link href={`/login?next=/threads/${thread.id}`} className="btn-primary mt-3">Sign in</Link>
          </Card>
        )}
      </div>
    </div>
  );

  function renderPost(post: NonNullable<typeof first>, isQuestion = false) {
    const accepted = post.id === thread!.acceptedPostId;
    const staff = post.author?.roles.some((r) => r === "TEACHER" || r === "ADMIN") ?? false;
    const authorName = post.author?.name ?? "Deleted user";
    const mine = !!user && user.id === post.authorId;
    const othersReplied = thread!.posts.some((p) => p.id !== post.id && p.authorId !== post.authorId);
    const canDelete = mod || (mine && (!isQuestion || !othersReplied));
    return (
      <Card key={post.id} className={`${accepted ? "border-ok ring-1 ring-ok" : ""} ${post.hidden ? "opacity-60" : ""}`}>
        <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-sky text-xs font-bold">{authorName[0]}</span>
          <span className="font-semibold">{authorName}</span>
          {staff && <Badge tone="brick">Teacher</Badge>}
          <span className="text-ink-2" title={formatDate(post.createdAt)}>{timeAgo(post.createdAt)}</span>
          {post.editedAt && <span className="text-ink-2">· edited</span>}
          {accepted && <Badge tone="ok">✓ Accepted answer</Badge>}
          {post.hidden && <Badge>Hidden by a moderator</Badge>}
        </div>
        <Markdown>{post.body}</Markdown>
        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
          {user && !mine ? (
            <form action={toggleVote.bind(null, post.id)}>
              <button className={`btn-ghost ${myVotes.has(post.id) ? "border-brick text-brick" : ""}`} aria-pressed={myVotes.has(post.id)}>
                ▲ {post._count.votes}
              </button>
            </form>
          ) : (
            <span className="text-ink-2">▲ {post._count.votes}</span>
          )}
          {!isQuestion && (isAuthor || mod) && (
            <form action={toggleAccepted.bind(null, thread!.id, post.id)}>
              <button className="btn-ghost">{accepted ? "Unmark answer" : "Mark as answer"}</button>
            </form>
          )}
          {(mine || mod) && (!thread!.locked || mod) && (
            <Link href={`/posts/${post.id}/edit`} className="text-ink-2 underline underline-offset-2">Edit</Link>
          )}
          {canDelete && (
            <form action={deletePost.bind(null, post.id)}>
              <ConfirmButton className="text-ink-2 underline underline-offset-2" message={isQuestion ? "Delete this whole thread?" : "Delete this reply?"}>Delete</ConfirmButton>
            </form>
          )}
          {user && !mine && (
            <details className="relative">
              <summary className="cursor-pointer list-none text-ink-2 underline underline-offset-2">Report</summary>
              <form action={reportPost.bind(null, post.id)} className="absolute right-0 z-10 mt-2 w-72 rounded-xl border border-line bg-card p-3 shadow-lg sm:left-0 sm:right-auto">
                <label className="label" htmlFor={`report-${post.id}`}>What is wrong with this post?</label>
                <textarea id={`report-${post.id}`} name="reason" required minLength={3} maxLength={500} rows={3} className="input text-sm" />
                <button className="btn-primary mt-2">Send report</button>
              </form>
            </details>
          )}
          {mod && (
            <form action={setPostHidden.bind(null, post.id, !post.hidden)}>
              <button className="text-ink-2 underline underline-offset-2">{post.hidden ? "Unhide" : "Hide"}</button>
            </form>
          )}
        </div>
      </Card>
    );
  }
}
