"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { sendMail, siteUrl } from "@/lib/mail";
import { requireAdmin } from "@/lib/permissions";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { getCurrentUser, hasRole, requireUser } from "@/lib/session";
import { cookiesText, privacyText, termsText } from "@/lib/legal";
import { getSetting, getSettings, setSetting } from "@/lib/settings";
import { ApplicationSchema, ContactSchema, fieldErrors, keepValues, type FormState } from "@/lib/validation";
import * as z from "zod";

// ---------- Contact form ----------

export async function sendContactMessage(_state: FormState, formData: FormData): Promise<FormState> {
  // Hidden field that people never see; programs that fill in every field give themselves away.
  if (formData.get("website")) return { message: "sent" };
  const parsed = ContactSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    subject: formData.get("subject"),
    body: formData.get("body"),
  });
  const values = keepValues(formData, ["name", "email", "subject", "body"]);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };
  const limit = rateLimit(`contact:${await clientIp()}`, 5, 60 * 60_000);
  if (!limit.ok) return { errors: { form: [`Too many messages from this connection. Try again in ${limit.retryAfterMinutes} minutes.`] }, values };

  const user = await getCurrentUser();
  await db.contactMessage.create({ data: { ...parsed.data, userId: user?.id } });
  const inbox = await getSetting("contactEmail");
  if (inbox) {
    await sendMail({
      to: inbox,
      replyTo: parsed.data.email,
      subject: `Contact form: ${parsed.data.subject}`,
      text: `From: ${parsed.data.name} <${parsed.data.email}>\n\n${parsed.data.body}\n\nSee all messages: ${await siteUrl()}/admin/messages`,
    });
  }
  return { message: "sent" };
}

export async function setMessageHandled(messageId: string, handled: boolean) {
  await requireAdmin();
  await db.contactMessage.update({ where: { id: messageId }, data: { handledAt: handled ? new Date() : null } });
  revalidatePath("/admin/messages");
}

export async function deleteMessage(messageId: string) {
  await requireAdmin();
  await db.contactMessage.deleteMany({ where: { id: messageId } });
  revalidatePath("/admin/messages");
}

// ---------- Applications to teach ----------

export async function applyToTeach(_state: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser("/teach");
  if (hasRole(user, "TEACHER", "ADMIN")) return { errors: { form: ["You are already a teacher."] } };
  const parsed = ApplicationSchema.safeParse({
    subjects: formData.get("subjects"),
    background: formData.get("background"),
    motivation: formData.get("motivation"),
  });
  const values = keepValues(formData, ["subjects", "background", "motivation"]);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };
  const pending = await db.teacherApplication.findFirst({ where: { userId: user.id, status: "PENDING" }, select: { id: true } });
  if (pending) return { errors: { form: ["You already have an application waiting for an answer."] } };
  const limit = rateLimit(`apply:${user.id}`, 3, 24 * 60 * 60_000);
  if (!limit.ok) return { errors: { form: ["You have applied several times today. Please try again tomorrow."] }, values };

  await db.teacherApplication.create({ data: { ...parsed.data, userId: user.id } });
  const inbox = await getSetting("contactEmail");
  if (inbox) {
    await sendMail({
      to: inbox,
      replyTo: user.email,
      subject: `New application to teach from ${user.name}`,
      text: `${user.name} <${user.email}> applied to teach.\n\nSubjects: ${parsed.data.subjects}\n\nReview it: ${await siteUrl()}/admin/applications`,
    });
  }
  revalidatePath("/teach");
  return { message: "sent" };
}

export async function decideApplication(applicationId: string, approve: boolean) {
  await requireAdmin();
  const application = await db.teacherApplication.findUnique({ where: { id: applicationId }, include: { user: true } });
  if (!application || application.status !== "PENDING") return;
  await db.teacherApplication.update({
    where: { id: applicationId },
    data: { status: approve ? "APPROVED" : "REJECTED", decidedAt: new Date() },
  });
  if (approve && !application.user.roles.includes("TEACHER")) {
    await db.user.update({ where: { id: application.userId }, data: { roles: { push: "TEACHER" } } });
  }
  await sendMail({
    to: application.user.email,
    subject: approve ? "You can now teach on PoliPath" : "Your application to teach on PoliPath",
    text: approve
      ? `Hi ${application.user.name},\n\nGood news: your application was accepted. Sign in and you will find a new "Teach" entry in the menu. An admin will add you to the courses you teach.\n\n${await siteUrl()}/manage`
      : `Hi ${application.user.name},\n\nThank you for applying to teach on PoliPath. We cannot offer you a teaching role at the moment. You are welcome to keep using the platform as a student and to apply again later.`,
  });
  revalidatePath("/admin/applications");
}

// ---------- Site pages and owner details (admin) ----------

const SiteDetailsSchema = z.object({
  operatorName: z.string().trim().max(200),
  operatorAddress: z.string().trim().max(300),
  contactEmail: z.union([z.literal(""), z.email({ error: "Enter a valid email address." })]),
});

export async function saveSiteDetails(_state: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = SiteDetailsSchema.safeParse({
    operatorName: formData.get("operatorName") ?? "",
    operatorAddress: formData.get("operatorAddress") ?? "",
    contactEmail: String(formData.get("contactEmail") ?? "").trim().toLowerCase(),
  });
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  for (const key of ["operatorName", "operatorAddress", "contactEmail"] as const) await setSetting(key, parsed.data[key]);
  revalidatePath("/", "layout");
  return { message: "Saved." };
}

export async function saveLegalText(key: "privacyText" | "termsText" | "cookiesText", _state: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  let text = String(formData.get("text") ?? "").replace(/\r\n/g, "\n").trim();
  if (text.length > 60_000) return { errors: { text: ["This text is too long."] } };
  // Saving the built-in text unchanged keeps it built-in, so it still follows your details.
  const s = await getSettings(["operatorName", "operatorAddress", "contactEmail"]);
  const missing = "_[not filled in yet]_";
  const details = { name: s.operatorName || missing, address: s.operatorAddress || missing, email: s.contactEmail || missing };
  const builtIn = { privacyText, termsText, cookiesText }[key](details).trim();
  if (text === builtIn) text = "";
  await setSetting(key, text);
  revalidatePath("/", "layout");
  return { message: text ? "Saved." : "Saved. The built-in text is shown again." };
}

/** Sends a test email to the admin who pressed the button, to check the email settings. */
export async function sendTestEmail(_state: FormState): Promise<FormState> {
  void _state;
  const admin = await requireAdmin();
  const sent = await sendMail({ to: admin.email, subject: "PoliPath test email", text: "If you can read this, email from your PoliPath site works." });
  return { message: sent ? `Sent to ${admin.email}. Check your inbox (and the spam folder).` : "The email could not be sent. Check the SMTP settings on the server." };
}
