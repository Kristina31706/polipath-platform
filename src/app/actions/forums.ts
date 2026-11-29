"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { canModerate, getCurrentUser, requireUser } from "@/lib/session";
import { rateLimit } from "@/lib/rate-limit";
import { fieldErrors, PostSchema, ThreadSchema, type FormState } from "@/lib/validation";

/** Stops one account from flooding the forums. */
function postingTooFast(userId: string) {
  return !rateLimit(`post:${userId}`, 10, 5 * 60_000).ok;
}
const SLOW_DOWN = "You are posting very quickly. Please wait a few minutes and try again.";

export async function createThread(forumSlug: string, _state: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser(`/forums/${forumSlug}/new`);
  const parsed = ThreadSchema.safeParse({ title: formData.get("title"), body: formData.get("body") });
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  if (postingTooFast(user.id)) return { message: SLOW_DOWN };

  const forum = await db.forum.findUnique({ where: { slug: forumSlug }, select: { id: true } });
  if (!forum) return { message: "This forum no longer exists." };

  const thread = await db.thread.create({
    data: {
      forumId: forum.id,
      authorId: user.id,
      title: parsed.data.title,
      posts: { create: { authorId: user.id, body: parsed.data.body } },
    },
  });
  redirect(`/threads/${thread.id}`);
}

export async function replyToThread(threadId: string, _state: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser(`/threads/${threadId}`);
  const parsed = PostSchema.safeParse({ body: formData.get("body") });
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  if (postingTooFast(user.id)) return { message: SLOW_DOWN };

  const thread = await db.thread.findUnique({ where: { id: threadId }, select: { locked: true } });
  if (!thread) return { message: "This thread no longer exists." };
  if (thread.locked && !canModerate(user)) return { message: "This thread is locked." };

  await db.$transaction([
    db.post.create({ data: { threadId, authorId: user.id, body: parsed.data.body } }),
    db.thread.update({ where: { id: threadId }, data: { lastActivityAt: new Date() } }),
  ]);
  revalidatePath(`/threads/${threadId}`);
  return { message: "ok" };
}

export async function toggleVote(postId: string) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const post = await db.post.findUnique({ where: { id: postId }, select: { threadId: true, authorId: true } });
  if (!post || post.authorId === user.id) return;
  const key = { userId_postId: { userId: user.id, postId } };
  const existing = await db.postVote.findUnique({ where: key });
  if (existing) await db.postVote.delete({ where: key });
  else await db.postVote.create({ data: { userId: user.id, postId } });
  revalidatePath(`/threads/${post.threadId}`);
}

/** The thread author or a moderator marks (or unmarks) a reply as the answer. */
export async function toggleAccepted(threadId: string, postId: string) {
  const user = await requireUser();
  const thread = await db.thread.findUnique({ where: { id: threadId }, select: { authorId: true, acceptedPostId: true } });
  if (!thread || (thread.authorId !== user.id && !canModerate(user))) return;
  const post = await db.post.findFirst({ where: { id: postId, threadId }, select: { id: true } });
  if (!post) return;
  await db.thread.update({
    where: { id: threadId },
    data: { acceptedPostId: thread.acceptedPostId === postId ? null : postId },
  });
  revalidatePath(`/threads/${threadId}`);
}

export async function moderateThread(threadId: string, action: "pin" | "unpin" | "lock" | "unlock") {
  const user = await requireUser();
  if (!canModerate(user)) return;
  const data = { pin: { pinned: true }, unpin: { pinned: false }, lock: { locked: true }, unlock: { locked: false } }[action];
  await db.thread.update({ where: { id: threadId }, data });
  revalidatePath(`/threads/${threadId}`);
}

/** Moderators hide a post (kept in the database for review). */
export async function setPostHidden(postId: string, hidden: boolean) {
  const user = await requireUser();
  if (!canModerate(user)) return;
  const post = await db.post.update({ where: { id: postId }, data: { hidden }, select: { threadId: true } });
  revalidatePath(`/threads/${post.threadId}`);
}

export async function editPost(postId: string, _state: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const post = await db.post.findUnique({ where: { id: postId }, select: { authorId: true, threadId: true, thread: { select: { locked: true } } } });
  if (!post) return { message: "This post no longer exists." };
  const mod = canModerate(user);
  if (post.authorId !== user.id && !mod) return { message: "You can only edit your own posts." };
  if (post.thread.locked && !mod) return { message: "This thread is locked." };
  const parsed = PostSchema.safeParse({ body: formData.get("body") });
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  await db.post.update({ where: { id: postId }, data: { body: parsed.data.body, editedAt: new Date() } });
  redirect(`/threads/${post.threadId}`);
}

/**
 * Deletes a post. Authors can delete their own replies, and their own thread
 * while nobody else has replied. Moderators can delete anything.
 */
export async function deletePost(postId: string) {
  const user = await requireUser();
  const post = await db.post.findUnique({
    where: { id: postId },
    select: { authorId: true, threadId: true, thread: { select: { acceptedPostId: true, forum: { select: { slug: true } }, posts: { orderBy: { createdAt: "asc" }, select: { id: true, authorId: true } } } } },
  });
  if (!post) return;
  const mod = canModerate(user);
  if (post.authorId !== user.id && !mod) return;

  const isFirst = post.thread.posts[0]?.id === postId;
  if (isFirst) {
    const othersReplied = post.thread.posts.some((p) => p.id !== postId && p.authorId !== user.id);
    if (othersReplied && !mod) return;
    await db.thread.delete({ where: { id: post.threadId } });
    redirect(`/forums/${post.thread.forum.slug}`);
  }
  await db.$transaction([
    db.post.delete({ where: { id: postId } }),
    ...(post.thread.acceptedPostId === postId ? [db.thread.update({ where: { id: post.threadId }, data: { acceptedPostId: null } })] : []),
  ]);
  revalidatePath(`/threads/${post.threadId}`);
}

export async function reportPost(postId: string, formData: FormData) {
  const user = await requireUser();
  const reason = String(formData.get("reason") ?? "").trim().slice(0, 500);
  if (reason.length < 3) return;
  const post = await db.post.findUnique({ where: { id: postId }, select: { threadId: true } });
  if (!post) return;
  const already = await db.report.findFirst({ where: { postId, reporterId: user.id, resolvedAt: null } });
  if (!already && rateLimit(`report:${user.id}`, 10, 60 * 60_000).ok) {
    await db.report.create({ data: { postId, reporterId: user.id, reason } });
  }
  redirect(`/threads/${post.threadId}?reported=1`);
}
