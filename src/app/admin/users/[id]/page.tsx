import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { resetUserPassword, setUserSuspended, updateUserRoles } from "@/app/actions/admin";
import { ResetPasswordForm, RolesForm } from "@/components/admin/forms";
import { ConfirmButton } from "@/components/manage/confirm-button";
import { Badge, Card } from "@/components/ui";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { requireAdmin } from "@/lib/permissions";

export const metadata: Metadata = { title: "User" };

export default async function AdminUserPage({ params }: PageProps<"/admin/users/[id]">) {
  const { id } = await params;
  const admin = await requireAdmin();
  const user = await db.user.findUnique({
    where: { id },
    include: {
      programme: { select: { name: true } },
      enrollments: { include: { course: { select: { title: true, slug: true } } } },
      teaching: { include: { course: { select: { id: true, title: true } } } },
      _count: { select: { posts: true, attempts: true } },
    },
  });
  if (!user) notFound();
  const isSelf = user.id === admin.id;

  return (
    <>
      <Link href="/admin/users" className="text-sm text-ink-2 hover:text-ink">← Users</Link>
      <h1 className="mt-2 flex flex-wrap items-center gap-3 font-serif text-3xl font-bold">
        {user.name} {user.suspendedAt && <Badge>Suspended</Badge>}
      </h1>
      <p className="mt-1 text-ink-2">
        {user.email} · joined {formatDate(user.createdAt)} · {user.programme ? `${user.programme.name}${user.yearOfStudy ? `, year ${user.yearOfStudy}` : ""}` : "no programme chosen"} · {user._count.posts} forum posts · {user._count.attempts} quiz attempts
      </p>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 font-serif text-xl font-bold">Roles</h2>
          <RolesForm action={updateUserRoles.bind(null, user.id)} roles={user.roles} isSelf={isSelf} />
        </Card>
        <div className="space-y-6">
          <Card>
            <h2 className="mb-3 font-serif text-xl font-bold">Password</h2>
            <ResetPasswordForm action={resetUserPassword.bind(null, user.id)} />
          </Card>
          {!isSelf && (
            <Card>
              <h2 className="mb-2 font-serif text-xl font-bold">Access</h2>
              <p className="text-sm text-ink-2">A suspended user cannot sign in. Their content stays.</p>
              <form action={setUserSuspended.bind(null, user.id, !user.suspendedAt)} className="mt-3">
                {user.suspendedAt ? (
                  <button className="btn-ghost">Lift suspension</button>
                ) : (
                  <ConfirmButton className="btn-ghost border-brick text-brick" message={`Suspend ${user.name}? They will be signed out and cannot sign in.`}>Suspend user</ConfirmButton>
                )}
              </form>
            </Card>
          )}
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-2 font-serif text-xl font-bold">Follows ({user.enrollments.length})</h2>
          <ul className="space-y-1 text-sm">
            {user.enrollments.length === 0 && <li className="text-ink-2">No courses.</li>}
            {user.enrollments.map((e) => <li key={e.courseId}><Link href={`/courses/${e.course.slug}`} className="hover:text-brick">{e.course.title}</Link></li>)}
          </ul>
        </Card>
        <Card>
          <h2 className="mb-2 font-serif text-xl font-bold">Teaches ({user.teaching.length})</h2>
          <ul className="space-y-1 text-sm">
            {user.teaching.length === 0 && <li className="text-ink-2">No courses. Add this person as a teacher on a course page under “Courses”.</li>}
            {user.teaching.map((t) => <li key={t.courseId}><Link href={`/manage/courses/${t.course.id}`} className="hover:text-brick">{t.course.title}</Link></li>)}
          </ul>
        </Card>
      </div>
    </>
  );
}
