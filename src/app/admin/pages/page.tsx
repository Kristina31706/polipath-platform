import type { Metadata } from "next";
import Link from "next/link";
import { saveLegalText, saveSiteDetails, sendTestEmail } from "@/app/actions/site";
import { LegalTextForm, SiteDetailsForm, TestEmailForm } from "@/components/admin/site-forms";
import { Badge, Card } from "@/components/ui";
import { cookiesText, privacyText, termsText } from "@/lib/legal";
import { mailConfigured } from "@/lib/mail";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Site pages" };

export default async function AdminPagesPage() {
  const s = await getSettings(["operatorName", "operatorAddress", "contactEmail", "privacyText", "termsText", "cookiesText"]);
  // If the saved text is edited later, the built-in version must still describe the same owner.
  const details = {
    name: s.operatorName || "_[not filled in yet]_",
    address: s.operatorAddress || "_[not filled in yet]_",
    email: s.contactEmail || "_[not filled in yet]_",
  };
  const pages = [
    ["privacyText", "Privacy policy", "/privacy", privacyText(details)],
    ["termsText", "Terms of use", "/terms", termsText(details)],
    ["cookiesText", "Cookies", "/cookies", cookiesText(details)],
  ] as const;
  const emailWorks = mailConfigured();
  return (
    <>
      <h1 className="font-serif text-4xl font-bold">Site pages</h1>

      <h2 className="mt-8 mb-3 font-serif text-2xl font-bold">Your details</h2>
      <Card>
        <p className="mb-4 text-sm text-ink-2">The law asks every website to say who runs it. These details appear in the privacy policy and the terms of use.</p>
        <SiteDetailsForm action={saveSiteDetails} values={{ operatorName: s.operatorName, operatorAddress: s.operatorAddress, contactEmail: s.contactEmail }} />
      </Card>

      <h2 className="mt-10 mb-3 font-serif text-2xl font-bold">Email</h2>
      <Card>
        <p className="mb-3 flex flex-wrap items-center gap-2">
          <Badge tone={emailWorks ? "ok" : "brick"}>{emailWorks ? "Set up" : "Not set up"}</Badge>
          <span className="text-sm text-ink-2">
            {emailWorks
              ? "The site can send password links, email confirmations and notifications."
              : "The site cannot send email yet. Password links and confirmations are switched off until the email settings are added on the server (see the setup guide)."}
          </span>
        </p>
        {emailWorks && <TestEmailForm action={sendTestEmail} />}
      </Card>

      <h2 className="mt-10 mb-1 font-serif text-2xl font-bold">Legal pages</h2>
      <p className="mb-4 text-sm text-ink-2">
        The built-in texts describe what this site really stores and does. They are a starting point, not legal advice: have them checked before the site opens.
      </p>
      <div className="space-y-6">
        {pages.map(([key, title, href, builtIn]) => (
          <Card key={key}>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-serif text-xl font-bold">{title}</h3>
              <Link href={href} target="_blank" className="text-sm underline underline-offset-2">View page</Link>
            </div>
            <LegalTextForm action={saveLegalText.bind(null, key)} text={s[key]} builtIn={builtIn} />
          </Card>
        ))}
      </div>
    </>
  );
}
