import type { Metadata } from "next";
import { changePassword, deleteAccount, updateProfile } from "@/app/actions/account";
import { AccountProfileForm, ChangePasswordForm, DeleteAccountForm } from "@/components/admin/forms";
import { VerifyEmailNotice } from "@/components/site-forms";
import { Badge, Card } from "@/components/ui";
import { mailConfigured } from "@/lib/mail";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "My account" };

export default async function AccountPage() {
  const user = await requireUser("/account");
  const universities = await db.university.findMany({
    orderBy: { name: "asc" },
    select: { name: true, programmes: { where: { published: true }, orderBy: { name: "asc" }, select: { id: true, name: true } } },
  });
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <p className="eyebrow">{user.email}</p>
      <h1 className="mt-1 font-serif text-4xl font-bold">My account</h1>
      {user.emailVerifiedAt ? (
        <p className="mt-3"><Badge tone="ok">Email confirmed</Badge></p>
      ) : mailConfigured() ? (
        <div className="mt-4"><VerifyEmailNotice email={user.email} /></div>
      ) : null}
      <h2 className="mt-8 mb-3 font-serif text-2xl font-bold">Profile</h2>
      <Card>
        <AccountProfileForm action={updateProfile} universities={universities} values={{ name: user.name, programmeId: user.programmeId ?? "", yearOfStudy: user.yearOfStudy ?? 0 }} />
      </Card>
      <h2 className="mt-8 mb-3 font-serif text-2xl font-bold">Password</h2>
      <Card><ChangePasswordForm action={changePassword} /></Card>
      <h2 className="mt-8 mb-3 font-serif text-2xl font-bold">Your data</h2>
      <Card className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-ink-2">Download everything PoliPath keeps about you: profile, progress, quiz results and forum posts.</p>
        <a href="/account/export" className="btn-ghost" download>Download my data</a>
      </Card>
      <h2 className="mt-8 mb-3 font-serif text-2xl font-bold">Delete account</h2>
      <Card><DeleteAccountForm action={deleteAccount} /></Card>
    </div>
  );
}
