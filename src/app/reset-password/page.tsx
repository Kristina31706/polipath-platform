import type { Metadata } from "next";
import Link from "next/link";
import { resetPassword } from "@/app/actions/auth";
import { AuthShell } from "@/components/auth/auth-shell";
import { ResetPasswordForm } from "@/components/auth/auth-forms";
import { checkEmailToken } from "@/lib/email-tokens";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false }, referrer: "no-referrer" };

export default async function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  const { token } = await searchParams;
  const value = typeof token === "string" ? token : "";
  const valid = !!(await checkEmailToken(value, "PASSWORD_RESET"));
  return (
    <AuthShell title="Choose a new password" subtitle={valid ? "You will be signed in afterwards." : "This link does not work any more."}>
      {valid ? (
        <ResetPasswordForm action={resetPassword.bind(null, value)} />
      ) : (
        <div className="space-y-4">
          <p className="text-ink-2">Links work for one hour and only once. Ask for a new one and use it straight away.</p>
          <Link href="/forgot-password" className="btn-primary w-full">Send me a new link</Link>
        </div>
      )}
    </AuthShell>
  );
}
