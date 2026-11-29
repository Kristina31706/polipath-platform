"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { createSession, deleteSession } from "@/lib/session";
import { fieldErrors, LoginSchema, SignupSchema, type FormState } from "@/lib/validation";

/** Only allow redirects to paths on this site. */
function safeNext(value: FormDataEntryValue | null) {
  const next = typeof value === "string" ? value : "";
  return next.startsWith("/") && !next.startsWith("//") && !next.includes("\\") ? next : "/dashboard";
}

// Compared against when the email is unknown, so both cases take the same time.
let dummyHash: Promise<string> | undefined;
const getDummyHash = () => (dummyHash ??= bcrypt.hash("not-a-real-password", 12));

export async function signup(_state: FormState, formData: FormData): Promise<FormState> {
  const parsed = SignupSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };

  const limit = rateLimit(`signup:${await clientIp()}`, 10, 60 * 60_000);
  if (!limit.ok) return { message: `Too many new accounts from this connection. Try again in ${limit.retryAfterMinutes} minutes.` };

  const { name, email, password } = parsed.data;
  const existing = await db.user.findUnique({ where: { email } });
  if (existing) return { errors: { email: ["An account with this email already exists."] } };

  const user = await db.user.create({
    data: { name, email, passwordHash: await bcrypt.hash(password, 12) },
  });
  await createSession(user.id);
  // New students pick their programme first, unless they came from a specific page.
  redirect(formData.get("next") ? safeNext(formData.get("next")) : "/onboarding");
}

export async function login(_state: FormState, formData: FormData): Promise<FormState> {
  const parsed = LoginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };

  const ip = await clientIp();
  const byEmail = rateLimit(`login:${parsed.data.email}`, 10, 15 * 60_000);
  const byIp = rateLimit(`login-ip:${ip}`, 50, 15 * 60_000);
  if (!byEmail.ok || !byIp.ok) {
    const minutes = (!byEmail.ok ? byEmail.retryAfterMinutes : 0) || (!byIp.ok ? byIp.retryAfterMinutes : 0) || 15;
    return { message: `Too many sign-in attempts. Please wait ${minutes} minutes and try again.` };
  }

  const user = await db.user.findUnique({ where: { email: parsed.data.email } });
  const ok = await bcrypt.compare(parsed.data.password, user?.passwordHash ?? (await getDummyHash()));
  if (!user || !ok) return { message: "Email or password is not correct." };
  if (user.suspendedAt) return { message: "This account has been suspended. Contact the PoliPath team if you think this is a mistake." };

  // Tidy up this user's expired sessions while we are here.
  await db.session.deleteMany({ where: { userId: user.id, expiresAt: { lt: new Date() } } });
  await createSession(user.id);
  redirect(safeNext(formData.get("next")));
}

export async function logout() {
  await deleteSession();
  redirect("/");
}
