/**
 * Creates the first admin account, or turns an existing account into an admin.
 *
 *   ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='a long password' npm run admin:create
 *
 * If the account already exists, its password is left unchanged unless
 * ADMIN_PASSWORD is given.
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME?.trim() || "Admin";
  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error("Set ADMIN_EMAIL to your email address.");

  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });
  try {
    const existing = await db.user.findUnique({ where: { email } });
    if (existing) {
      const roles = [...new Set([...existing.roles, "ADMIN" as const, "TEACHER" as const])];
      await db.user.update({
        where: { id: existing.id },
        data: { roles, ...(password ? { passwordHash: await bcrypt.hash(password, 12) } : {}) },
      });
      console.log(`${email} is now an admin.`);
      return;
    }
    if (!password || password.length < 10) throw new Error("Set ADMIN_PASSWORD to a password of at least 10 characters.");
    await db.user.create({
      data: { email, name, passwordHash: await bcrypt.hash(password, 12), roles: ["STUDENT", "TEACHER", "ADMIN"] },
    });
    console.log(`Admin account created for ${email}.`);
  } finally {
    await db.$disconnect();
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
