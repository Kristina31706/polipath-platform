import Link from "next/link";
import { Markdown } from "@/components/markdown";
import { PageHeader } from "@/components/ui";
import { getLegalPage, type LegalPage } from "@/lib/legal";
import { getCurrentUser, hasRole } from "@/lib/session";

export async function LegalPageView({ page }: { page: LegalPage }) {
  const [{ title, markdown, isCustom, detailsMissing }, user] = await Promise.all([getLegalPage(page), getCurrentUser()]);
  return (
    <>
      <PageHeader eyebrow="Legal" title={title} />
      <div className="mx-auto max-w-3xl px-4 py-10">
        {hasRole(user, "ADMIN") && (!isCustom || detailsMissing) && (
          <p className="mb-6 rounded-lg border border-dashed border-brick/50 bg-brick/5 px-4 py-3 text-sm text-brick-2">
            Only admins see this note. {detailsMissing && "Your name, address and contact email are not all filled in yet. "}
            {!isCustom && "This is the built-in text. Have it checked by a legal adviser before the site opens. "}
            <Link href="/admin/pages" className="font-semibold underline">Edit in Admin</Link>
          </p>
        )}
        <Markdown>{markdown}</Markdown>
        <nav className="mt-10 flex flex-wrap gap-4 border-t border-line pt-6 text-sm text-ink-2">
          <Link href="/privacy" className="underline underline-offset-2">Privacy policy</Link>
          <Link href="/terms" className="underline underline-offset-2">Terms of use</Link>
          <Link href="/cookies" className="underline underline-offset-2">Cookies</Link>
          <Link href="/contact" className="underline underline-offset-2">Contact</Link>
        </nav>
      </div>
    </>
  );
}
