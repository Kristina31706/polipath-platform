import type { Metadata } from "next";
import { ContactForm } from "@/components/site-forms";
import { Card, PageHeader } from "@/components/ui";
import { getCurrentUser } from "@/lib/session";
import { getSetting } from "@/lib/settings";

export const metadata: Metadata = { title: "Contact", description: "Write to the PoliPath team." };

export default async function ContactPage() {
  const [user, email] = await Promise.all([getCurrentUser(), getSetting("contactEmail")]);
  return (
    <>
      <PageHeader eyebrow="Contact" title="Write to us">
        Questions about a course, a problem with your account, or an idea for the platform: we read everything.
      </PageHeader>
      <div className="mx-auto max-w-2xl px-4 py-10">
        <Card><ContactForm name={user?.name} email={user?.email} /></Card>
        {email && (
          <p className="mt-6 text-sm text-ink-2">
            You can also write directly to <a href={`mailto:${email}`} className="underline underline-offset-2">{email}</a>.
          </p>
        )}
      </div>
    </>
  );
}
