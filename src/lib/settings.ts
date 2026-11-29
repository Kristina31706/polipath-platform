import "server-only";
import { db } from "@/lib/db";

/** Settings the admin can change in the admin panel. */
export const SETTING_KEYS = {
  /** Link to the separate site with the entrance-exam preparation courses. */
  prepUrl: "prepUrl",
  /** Who runs the site, shown on the legal pages. */
  operatorName: "operatorName",
  operatorAddress: "operatorAddress",
  /** Public contact address; contact-form messages are also sent here. */
  contactEmail: "contactEmail",
  /** Own text for the legal pages (Markdown). Empty means the built-in text is shown. */
  privacyText: "privacyText",
  termsText: "termsText",
  cookiesText: "cookiesText",
} as const;

export type SettingKey = keyof typeof SETTING_KEYS;

export async function getSetting(key: SettingKey) {
  const row = await db.setting.findUnique({ where: { key } });
  return row?.value || null;
}

export async function getSettings<K extends SettingKey>(keys: readonly K[]) {
  const rows = await db.setting.findMany({ where: { key: { in: [...keys] } } });
  const out = {} as Record<K, string>;
  for (const key of keys) out[key] = rows.find((r) => r.key === key)?.value ?? "";
  return out;
}

export async function setSetting(key: SettingKey, value: string) {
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
