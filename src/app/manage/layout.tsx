import { requireStaff } from "@/lib/permissions";

/** Teacher area. Every page inside requires the teacher or admin role. */
export default async function ManageLayout({ children }: LayoutProps<"/manage">) {
  await requireStaff();
  return <div className="mx-auto max-w-5xl px-4 py-8">{children}</div>;
}
