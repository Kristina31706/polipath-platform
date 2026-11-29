import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import type { Role } from "@/generated/prisma/enums";

const COOKIE = "pp_session";
const SESSION_DAYS = 30;

const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");

/** Creates a database session and sets the cookie. Call from a Server Action. */
export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await db.session.create({ data: { id: hashToken(token), userId, expiresAt } });
  const store = await cookies();
  store.set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

/** Signs the user out everywhere, for example after a password change. */
export async function deleteAllSessions(userId: string) {
  await db.session.deleteMany({ where: { userId } });
}

/** Deletes the current session. Call from a Server Action. */
export async function deleteSession() {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (token) {
    await db.session.deleteMany({ where: { id: hashToken(token) } });
  }
  store.delete(COOKIE);
}

/** The signed-in user, or null. Cached per request. */
export const getCurrentUser = cache(async () => {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (!token) return null;
  const session = await db.session.findUnique({
    where: { id: hashToken(token) },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          name: true,
          roles: true,
          programmeId: true,
          yearOfStudy: true,
          suspendedAt: true,
          emailVerifiedAt: true,
        },
      },
    },
  });
  if (!session || session.expiresAt < new Date() || session.user.suspendedAt) return null;
  return session.user;
});

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

/** Redirects to sign-in when nobody is signed in. */
export async function requireUser(next?: string) {
  const user = await getCurrentUser();
  if (!user) redirect(next ? `/login?next=${encodeURIComponent(next)}` : "/login");
  return user;
}

export function hasRole(user: { roles: Role[] } | null, ...roles: Role[]) {
  return !!user && user.roles.some((r) => roles.includes(r));
}

/** Teachers of a course, moderators and admins can manage content and forums. */
export function canModerate(user: { roles: Role[] } | null) {
  return hasRole(user, "MODERATOR", "ADMIN");
}
