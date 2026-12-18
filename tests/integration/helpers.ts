import { db } from "@/lib/db";

export const hasDatabase = Boolean(process.env.TEST_DATABASE_URL);

/** Empties every table between tests. Only ever runs against TEST_DATABASE_URL. */
export async function resetDatabase() {
  if (!process.env.TEST_DATABASE_URL || process.env.DATABASE_URL !== process.env.TEST_DATABASE_URL) throw new Error("Refusing to reset a non-test database");
  const tables = await db.$queryRaw<{ tablename: string }[]>`SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
  await db.$executeRawUnsafe(`TRUNCATE ${tables.map((table) => `"${table.tablename}"`).join(", ")} RESTART IDENTITY CASCADE`);
}

export async function createUser(overrides: Partial<{ email: string; name: string; role: "STUDENT" | "INSTRUCTOR" | "ADMIN"; verified: boolean }> = {}) {
  return db.user.create({ data: {
    email: overrides.email ?? `user-${crypto.randomUUID()}@example.com`,
    name: overrides.name ?? "Ada Okafor",
    role: overrides.role ?? "STUDENT",
    emailVerified: overrides.verified === false ? null : new Date(),
  } });
}
