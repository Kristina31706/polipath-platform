"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { consumeEmailToken, createEmailToken } from "@/lib/email-tokens";
import { mailConfigured, sendMail, siteUrl } from "@/lib/mail";
import { createSession, deleteAllSessions, deleteSession, requireUser } from "@/lib/session";
import { fieldErrors, keepValues, LoginSchema, PasswordRule, SignupSchema, type FormState } from "@/lib/validation";
import * as z from "zod";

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
    terms: formData.get("terms"),
  });
  const values = keepValues(formData, ["name", "email"]);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };

  const limit = rateLimit(`signup:${await clientIp()}`, 10, 60 * 60_000);
  if (!limit.ok) return { message: `Too many new accounts from this connection. Try again in ${limit.retryAfterMinutes} minutes.`, values };

  const { name, email, password } = parsed.data;
  const existing = await db.user.findUnique({ where: { email } });
  if (existing) return { errors: { email: ["An account with this email already exists."] }, values };

  const user = await db.user.create({
    data: { name, email, passwordHash: await bcrypt.hash(password, 12), termsAcceptedAt: new Date() },
  });
  await sendVerificationEmail(user);
  await createSession(user.id);
  // New students pick their programme first, unless they came from a specific page.
  redirect(formData.get("next") ? safeNext(formData.get("next")) : "/onboarding");
}

export async function login(_state: FormState, formData: FormData): Promise<FormState> {
  const parsed = LoginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  const values = keepValues(formData, ["email"]);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };

  const ip = await clientIp();
  const byEmail = rateLimit(`login:${parsed.data.email}`, 10, 15 * 60_000);
  const byIp = rateLimit(`login-ip:${ip}`, 50, 15 * 60_000);
  if (!byEmail.ok || !byIp.ok) {
    const minutes = (!byEmail.ok ? byEmail.retryAfterMinutes : 0) || (!byIp.ok ? byIp.retryAfterMinutes : 0) || 15;
    return { message: `Too many sign-in attempts. Please wait ${minutes} minutes and try again.`, values };
  }

  const user = await db.user.findUnique({ where: { email: parsed.data.email } });
  const ok = await bcrypt.compare(parsed.data.password, user?.passwordHash ?? (await getDummyHash()));
  if (!user || !ok) return { message: "Email or password is not correct.", values };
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

// ---------- Email confirmation ----------

async function sendVerificationEmail(user: { id: string; email: string; name: string }) {
  if (!mailConfigured()) return false;
  const token = await createEmailToken(user.id, "VERIFY_EMAIL", 7 * 24 * 60);
  return sendMail({
    to: user.email,
    subject: "Confirm your email for PoliPath",
    text: `Hi ${user.name},\n\nWelcome to PoliPath. Please confirm that this is your email address by opening this link:\n\n${await siteUrl()}/verify-email?token=${token}\n\nThe link works for 7 days. If you did not create an account, you can ignore this email.`,
  });
}

export async function resendVerification(_state: FormState): Promise<FormState> {
  void _state;
  const user = await requireUser("/account");
  if (user.emailVerifiedAt) return { message: "Your email is already confirmed." };
  const limit = rateLimit(`verify:${user.id}`, 3, 60 * 60_000);
  if (!limit.ok) return { message: `We already sent it. You can ask again in ${limit.retryAfterMinutes} minutes.` };
  const sent = await sendVerificationEmail(user);
  return { message: sent ? `Sent. Check the inbox of ${user.email}.` : "The email could not be sent right now. Please try again later." };
}

// ---------- Forgotten password ----------

const SENT_MESSAGE = "If an account with this email exists, we have sent a link to choose a new password. It works for one hour.";

export async function requestPasswordReset(_state: FormState, formData: FormData): Promise<FormState> {
  const parsed = z.email({ error: "Please enter a valid email." }).trim().toLowerCase().safeParse(formData.get("email"));
  if (!parsed.success) return { errors: { email: parsed.error.issues.map((i) => i.message) } };
  if (!mailConfigured()) return { message: "This site cannot send email yet. Please use the contact page and we will reset your password for you." };

  const byIp = rateLimit(`reset-ip:${await clientIp()}`, 10, 60 * 60_000);
  const byEmail = rateLimit(`reset:${parsed.data}`, 3, 60 * 60_000);
  if (!byIp.ok) return { message: `Too many requests. Try again in ${byIp.retryAfterMinutes} minutes.` };

  // The answer is the same whether or not the account exists, so nobody can test which emails are registered.
  const user = byEmail.ok ? await db.user.findUnique({ where: { email: parsed.data } }) : null;
  if (user && !user.suspendedAt) {
    const token = await createEmailToken(user.id, "PASSWORD_RESET", 60);
    await sendMail({
      to: user.email,
      subject: "Choose a new PoliPath password",
      text: `Hi ${user.name},\n\nSomeone asked for a new password for your PoliPath account. Open this link to choose one:\n\n${await siteUrl()}/reset-password?token=${token}\n\nThe link works for one hour and only once. If this was not you, ignore this email and your password stays the same.`,
    });
  }
  return { message: SENT_MESSAGE };
}

export async function resetPassword(token: string, _state: FormState, formData: FormData): Promise<FormState> {
  const parsed = PasswordRule.safeParse(formData.get("password"));
  if (!parsed.success) return { errors: { password: parsed.error.issues.map((i) => i.message) } };
  if (formData.get("password") !== formData.get("confirm")) return { errors: { confirm: ["The two passwords are not the same."] } };

  const userId = await consumeEmailToken(token, "PASSWORD_RESET");
  if (!userId) return { message: "This link is no longer valid. Ask for a new one." };
  const user = await db.user.update({
    where: { id: userId },
    // Opening a link from the inbox also proves the address is theirs.
    data: { passwordHash: await bcrypt.hash(parsed.data, 12) },
    select: { id: true, suspendedAt: true, emailVerifiedAt: true },
  });
  if (!user.emailVerifiedAt) await db.user.update({ where: { id: userId }, data: { emailVerifiedAt: new Date() } });
  await deleteAllSessions(userId);
  if (user.suspendedAt) redirect("/login");
  await createSession(userId);
  redirect("/dashboard?password=changed");
}
