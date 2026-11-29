"use server";

import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import * as z from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/permissions";
import { canModerate, deleteAllSessions, requireUser } from "@/lib/session";
import { safeExternalUrl, setSetting } from "@/lib/settings";
import { uniqueSlug } from "@/lib/slug";
import { fieldErrors, type FormState } from "@/lib/validation";
import type { Role } from "@/generated/prisma/enums";

// ---------- Users ----------

export async function updateUserRoles(userId: string, _state: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const roles: Role[] = ["STUDENT"];
  for (const role of ["TEACHER", "MODERATOR", "ADMIN"] as const) if (formData.get(role) === "on") roles.push(role);
  if (userId === admin.id && !roles.includes("ADMIN")) return { message: "You cannot remove your own admin role." };
  await db.user.update({ where: { id: userId }, data: { roles } });
  revalidatePath(`/admin/users/${userId}`);
  return { message: "Saved." };
}

export async function setUserSuspended(userId: string, suspended: boolean) {
  const admin = await requireAdmin();
  if (userId === admin.id) return;
  await db.user.update({ where: { id: userId }, data: { suspendedAt: suspended ? new Date() : null } });
  if (suspended) await deleteAllSessions(userId);
  revalidatePath(`/admin/users/${userId}`);
}

/** Sets a random temporary password and shows it once to the admin. */
export async function resetUserPassword(userId: string, _state: FormState): Promise<FormState> {
  await requireAdmin();
  void _state;
  const temporary = `${randomBytes(9).toString("base64url")}7a`;
  await db.user.update({ where: { id: userId }, data: { passwordHash: await bcrypt.hash(temporary, 12) } });
  await deleteAllSessions(userId);
  return { message: temporary };
}

// ---------- Programmes ----------

const ProgrammeSchema = z.object({
  name: z.string().trim().min(3, { error: "Enter the programme name." }).max(120),
  language: z.enum(["ENGLISH", "MIXED"]),
  campus: z.string().trim().max(120),
  description: z.string().trim().max(2000),
  officialUrl: z.string().trim().max(500),
  durationYears: z.coerce.number().int().min(1).max(6),
  published: z.preprocess((v) => v === "on", z.boolean()),
});

export async function saveProgramme(programmeId: string | null, _state: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = ProgrammeSchema.safeParse({
    name: formData.get("name"),
    language: formData.get("language"),
    campus: formData.get("campus") ?? "",
    description: formData.get("description") ?? "",
    officialUrl: formData.get("officialUrl") ?? "",
    durationYears: formData.get("durationYears") ?? 3,
    published: formData.get("published"),
  });
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  const { officialUrl, campus, ...rest } = parsed.data;
  const url = officialUrl ? safeExternalUrl(officialUrl) : null;
  if (officialUrl && !url) return { errors: { officialUrl: ["Enter a full link starting with https://"] } };
  const data = { ...rest, campus: campus || null, officialUrl: url };

  if (programmeId) {
    await db.programme.update({ where: { id: programmeId }, data });
    revalidatePath("/", "layout");
    return { message: "Saved." };
  }
  const university = await db.university.findFirst({ orderBy: { name: "asc" } });
  if (!university) return { message: "No university is set up yet. Run the base data setup first." };
  const slug = await uniqueSlug(data.name, async (s) => !!(await db.programme.findUnique({ where: { slug: s }, select: { id: true } })));
  const forumSlug = await uniqueSlug(`programme-${slug}`, async (s) => !!(await db.forum.findUnique({ where: { slug: s }, select: { id: true } })));
  await db.programme.create({
    data: {
      ...data,
      slug,
      universityId: university.id,
      forums: { create: { slug: forumSlug, title: `${data.name} community`, description: `For everyone studying ${data.name}, all years.`, scope: "PROGRAMME" } },
    },
  });
  redirect("/admin/programmes");
}

// ---------- Forums ----------

const ForumSchema = z.object({
  title: z.string().trim().min(3, { error: "Enter a title." }).max(80),
  description: z.string().trim().max(300),
});

export async function saveForum(forumId: string | null, _state: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = ForumSchema.safeParse({ title: formData.get("title"), description: formData.get("description") ?? "" });
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  if (forumId) {
    await db.forum.update({ where: { id: forumId }, data: parsed.data });
  } else {
    const slug = await uniqueSlug(parsed.data.title, async (s) => !!(await db.forum.findUnique({ where: { slug: s }, select: { id: true } })));
    const last = await db.forum.findFirst({ where: { scope: "GENERAL" }, orderBy: { position: "desc" }, select: { position: true } });
    await db.forum.create({ data: { ...parsed.data, slug, scope: "GENERAL", position: (last?.position ?? -1) + 1 } });
  }
  revalidatePath("/admin/forums");
  revalidatePath("/forums");
  return { message: "Saved." };
}

/** Only general forums can be deleted here; course and programme forums belong to their course or programme. */
export async function deleteForum(forumId: string) {
  await requireAdmin();
  await db.forum.deleteMany({ where: { id: forumId, scope: "GENERAL" } });
  revalidatePath("/admin/forums");
  revalidatePath("/forums");
}

// ---------- Settings ----------

export async function saveSettings(_state: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const raw = String(formData.get("prepUrl") ?? "").trim();
  const url = raw ? safeExternalUrl(raw) : "";
  if (url === null) return { errors: { prepUrl: ["Enter a full link starting with https://"] } };
  await setSetting("prepUrl", url);
  revalidatePath("/entrance-exams");
  return { message: "Saved." };
}

// ---------- Reports (moderators and admins) ----------

export async function resolveReport(reportId: string, hidePost: boolean) {
  const user = await requireUser("/moderation");
  if (!canModerate(user)) return;
  const report = await db.report.update({ where: { id: reportId }, data: { resolvedAt: new Date() }, select: { postId: true } });
  if (hidePost) {
    await db.post.update({ where: { id: report.postId }, data: { hidden: true } });
    // The same decision settles every open report about this post.
    await db.report.updateMany({ where: { postId: report.postId, resolvedAt: null }, data: { resolvedAt: new Date() } });
  }
  revalidatePath("/moderation");
}
