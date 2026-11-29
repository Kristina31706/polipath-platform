import "server-only";
import { appendFile } from "node:fs/promises";
import { headers } from "next/headers";
import nodemailer, { type Transporter } from "nodemailer";

/**
 * Email goes out through any SMTP provider, set with SMTP_HOST, SMTP_PORT,
 * SMTP_USER, SMTP_PASSWORD and MAIL_FROM. Without SMTP_HOST the site still
 * works: it just cannot send email, and pages say so where it matters.
 */
export function mailConfigured() {
  return !!process.env.SMTP_HOST || (process.env.NODE_ENV !== "production" && !!process.env.MAIL_DEV_FILE);
}

let transport: Transporter | undefined;
function getTransport() {
  const port = Number(process.env.SMTP_PORT || 587);
  return (transport ??= nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } : undefined,
  }));
}

/** Sends a plain-text email. Returns false when it could not be sent; never throws. */
export async function sendMail({ to, subject, text, replyTo }: { to: string; subject: string; text: string; replyTo?: string }) {
  const body = `${text}\n\nPoliPath`;
  if (!process.env.SMTP_HOST) {
    // Development helper: write the email to a file instead of sending it.
    if (process.env.NODE_ENV !== "production" && process.env.MAIL_DEV_FILE) {
      await appendFile(process.env.MAIL_DEV_FILE, JSON.stringify({ to, subject, text: body }) + "\n");
      return true;
    }
    return false;
  }
  try {
    await getTransport().sendMail({
      from: process.env.MAIL_FROM || process.env.SMTP_USER,
      to,
      subject,
      text: body,
      replyTo,
    });
    return true;
  } catch (error) {
    console.error("Email could not be sent:", error instanceof Error ? error.message : error);
    return false;
  }
}

/** The public address of the site, for links in emails. */
export async function siteUrl() {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/+$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") || h.get("host") || "localhost:3000";
  const proto = h.get("x-forwarded-proto") || (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}
