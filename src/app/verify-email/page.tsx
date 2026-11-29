import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";
import { db } from "@/lib/db";
import { consumeEmailToken } from "@/lib/email-tokens";

export const metadata: Metadata = { title: "Confirm your email", robots: { index: false }, referrer: "no-referrer" };

export default async function VerifyEmailPage({ searchParams }: PageProps<"/verify-email">) {
  const { token } = await searchParams;
  const userId = await consumeEmailToken(typeof token === "string" ? token : "", "VERIFY_EMAIL");
  if (userId) await db.user.update({ where: { id: userId }, data: { emailVerifiedAt: new Date() } });
  return (
    <AuthShell
      title={userId ? "Email confirmed" : "This link does not work"}
      subtitle={userId ? "Thank you. Your address is confirmed." : "It may have been used already, or it is older than 7 days."}
    >
      {userId ? (
        <Link href="/dashboard" className="btn-primary w-full">Go to my courses</Link>
      ) : (
        <p className="text-ink-2">
          If your email is not confirmed yet, sign in and ask for a new link on the <Link href="/account" className="font-semibold text-brick">My account</Link> page.
        </p>
      )}
    </AuthShell>
  );
}
