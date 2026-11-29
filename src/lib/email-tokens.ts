import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { db } from "@/lib/db";
import type { EmailTokenKind } from "@/generated/prisma/enums";

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

/** Creates a one-time token. Older tokens of the same kind for this user stop working. */
export async function createEmailToken(userId: string, kind: EmailTokenKind, minutes: number) {
  const token = randomBytes(32).toString("base64url");
  await db.$transaction([
    db.emailToken.deleteMany({ where: { userId, kind } }),
    db.emailToken.create({ data: { id: hash(token), userId, kind, expiresAt: new Date(Date.now() + minutes * 60_000) } }),
  ]);
  return token;
}

/** True when the token exists and has not expired. Does not use it up. */
export async function checkEmailToken(token: string, kind: EmailTokenKind) {
  if (!token) return null;
  const row = await db.emailToken.findUnique({ where: { id: hash(token) } });
  return row && row.kind === kind && row.expiresAt > new Date() ? row.userId : null;
}

/** Uses the token up. Returns the user id, or null when the link is wrong, used or expired. */
export async function consumeEmailToken(token: string, kind: EmailTokenKind) {
  const userId = await checkEmailToken(token, kind);
  if (!userId) return null;
  const { count } = await db.emailToken.deleteMany({ where: { id: hash(token) } });
  return count === 1 ? userId : null;
}
