import Link from "next/link";
import { requireAdmin } from "@/lib/permissions";

const tabs = [
  ["/admin", "Overview"],
  ["/admin/users", "Users"],
  ["/admin/programmes", "Programmes"],
  ["/admin/forums", "Forums"],
  ["/admin/applications", "Applications"],
  ["/admin/messages", "Messages"],
  ["/admin/pages", "Site pages"],
  ["/moderation", "Reports"],
  ["/manage", "Courses"],
] as const;

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  await requireAdmin();
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <p className="eyebrow">Admin</p>
      <nav className="mt-2 mb-8 flex gap-1 overflow-x-auto border-b border-line text-sm font-medium">
        {tabs.map(([href, label]) => (
          <Link key={href} href={href} className="whitespace-nowrap rounded-t-lg px-4 py-2 text-ink-2 hover:bg-paper-2 hover:text-ink">{label}</Link>
        ))}
      </nav>
      {children}
    </div>
  );
}
