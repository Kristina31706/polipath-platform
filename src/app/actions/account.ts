"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import * as z from "zod";
import { db } from "@/lib/db";
import { createSession, deleteAllSessions, deleteSession, hasRole, requireUser } from "@/lib/session";
import { fieldErrors, type FormState } from "@/lib/validation";

const PasswordRule = z
  .string()
  .min(8, { error: "Use at least 8 characters." })
  .max(200)
  .regex(/[a-zA-Z]/, { error: "Include at least one letter." })
  .regex(/[0-9]/, { error: "Include at least one number." });

export async function updateProfile(_state: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser("/account");
  const parsed = z
    .object({
      name: z.string().trim().min(2, { error: "Please enter your name." }).max(80),
      programmeId: z.string(),
      yearOfStudy: z.coerce.number().int().min(0).max(3),
    })
    .safeParse({ name: formData.get("name"), programmeId: formData.get("programmeId") ?? "", yearOfStudy: formData.get("yearOfStudy") ?? 0 });
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  const { name, programmeId, yearOfStudy } = parsed.data;
  if (programmeId && !(await db.programme.findUnique({ where: { id: programmeId }, select: { id: true } }))) {
    return { errors: { programmeId: ["Choose a programme from the list."] } };
  }
  await db.user.update({ where: { id: user.id }, data: { name, programmeId: programmeId || null, yearOfStudy: yearOfStudy || null } });
  revalidatePath("/", "layout");
  return { message: "Saved." };
}

export async function changePassword(_state: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser("/account");
  const current = String(formData.get("currentPassword") ?? "");
  const parsed = PasswordRule.safeParse(formData.get("newPassword"));
  if (!parsed.success) return { errors: { newPassword: parsed.error.issues.map((i) => i.message) } };
  const row = await db.user.findUniqueOrThrow({ where: { id: user.id }, select: { passwordHash: true } });
  if (!(await bcrypt.compare(current, row.passwordHash))) return { errors: { currentPassword: ["This is not your current password."] } };
  await db.user.update({ where: { id: user.id }, data: { passwordHash: await bcrypt.hash(parsed.data, 12) } });
  // Sign out every device, then sign this one back in.
  await deleteAllSessions(user.id);
  await createSession(user.id);
  return { message: "Password changed. Other devices have been signed out." };
}

export async function deleteAccount(_state: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser("/account");
  const row = await db.user.findUniqueOrThrow({ where: { id: user.id }, select: { passwordHash: true } });
  if (!(await bcrypt.compare(String(formData.get("password") ?? ""), row.passwordHash))) {
    return { errors: { password: ["This is not your password."] } };
  }
  if (hasRole(user, "ADMIN")) {
    const admins = await db.user.count({ where: { roles: { has: "ADMIN" }, suspendedAt: null } });
    if (admins <= 1) return { message: "You are the only admin. Make someone else an admin before deleting this account." };
  }
  await deleteSession();
  // Forum posts stay, shown as written by a deleted user. Everything else is removed.
  await db.user.delete({ where: { id: user.id } });
  redirect("/");
}
