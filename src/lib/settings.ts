import "server-only";
import { db } from "@/lib/db";

/** Settings the admin can change in the admin panel. */
export const SETTING_KEYS = {
  /** Link to the separate site with the entrance-exam preparation courses. */
  prepUrl: "prepUrl",
} as const;

export async function getSetting(key: keyof typeof SETTING_KEYS) {
  const row = await db.setting.findUnique({ where: { key } });
  return row?.value || null;
}

export async function setSetting(key: keyof typeof SETTING_KEYS, value: string) {
  await db.setting.upsert({ where: { key }, create: { key, value }, update: { value } });
}

/** Accepts only http(s) links. */
export function safeExternalUrl(value: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}
