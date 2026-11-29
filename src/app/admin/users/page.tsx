import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Card } from "@/components/ui";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Users" };

const PAGE_SIZE = 50;

export default async function AdminUsersPage({ searchParams }: PageProps<"/admin/users">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 100) : "";
  const page = Math.max(1, Math.floor(Number(sp.page)) || 1);
  const where = q ? { OR: [{ name: { contains: q, mode: "insensitive" as const } }, { email: { contains: q, mode: "insensitive" as const } }] } : {};
  const [users, total] = await Promise.all([
    db.user.findMany({ where, orderBy: { createdAt: "desc" }, take: PAGE_SIZE, skip: (page - 1) * PAGE_SIZE, include: { programme: { select: { name: true } } } }),
    db.user.count({ where }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const link = (p: number) => `/admin/users?${new URLSearchParams({ ...(q ? { q } : {}), page: String(p) })}`;

  return (
    <>
      <h1 className="font-serif text-4xl font-bold">Users <span className="text-xl font-normal text-ink-2">({total})</span></h1>
      <form className="mt-5 flex max-w-md gap-2">
        <input name="q" defaultValue={q} placeholder="Search by name or email" aria-label="Search users" className="input" />
        <button className="btn-ghost shrink-0">Search</button>
      </form>
      <Card className="mt-5 overflow-x-auto p-0">
        <table className="w-full text-left text-sm">
          <thead className="bg-paper-2/60 text-ink-2">
            <tr><th className="px-4 py-2 font-medium">Name</th><th className="px-4 py-2 font-medium">Email</th><th className="px-4 py-2 font-medium">Programme</th><th className="px-4 py-2 font-medium">Roles</th><th className="px-4 py-2 font-medium">Joined</th></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {users.length === 0 && <tr><td colSpan={5} className="px-4 py-4 text-ink-2">No users found.</td></tr>}
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-paper">
                <td className="px-4 py-2 font-medium"><Link href={`/admin/users/${u.id}`} className="hover:text-brick">{u.name}</Link></td>
                <td className="px-4 py-2 text-ink-2">{u.email}</td>
                <td className="px-4 py-2 text-ink-2">{u.programme?.name ?? "–"}{u.yearOfStudy ? `, year ${u.yearOfStudy}` : ""}</td>
                <td className="px-4 py-2">
                  <span className="flex flex-wrap gap-1">
                    {u.roles.filter((r) => r !== "STUDENT").map((r) => <Badge key={r} tone={r === "ADMIN" ? "brick" : "sky"}>{r.toLowerCase()}</Badge>)}
                    {u.suspendedAt && <Badge>suspended</Badge>}
                  </span>
                </td>
                <td className="px-4 py-2 text-ink-2">{formatDate(u.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      {pages > 1 && (
        <nav aria-label="Pages" className="mt-4 flex items-center justify-between text-sm">
          {page > 1 ? <Link href={link(page - 1)} className="btn-ghost">← Previous</Link> : <span />}
          <span className="text-ink-2">Page {page} of {pages}</span>
          {page < pages ? <Link href={link(page + 1)} className="btn-ghost">Next →</Link> : <span />}
        </nav>
      )}
    </>
  );
}
