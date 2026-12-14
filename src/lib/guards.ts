import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import type { Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { can, type Permission } from "@/lib/permissions";

export type CurrentUser = { id: string; name: string; email: string; role: Role; image: string | null };

/** The signed-in user, read fresh from the database once per request. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await auth();
  if (!session?.user?.id) return null;
  const user = await db.user.findUnique({ where: { id: session.user.id }, select: { id: true, name: true, email: true, role: true, image: true, suspendedAt: true } });
  if (!user || user.suspendedAt) return null;
  return { id: user.id, name: user.name, email: user.email, role: user.role, image: user.image };
});

/** For pages: sends visitors to sign in and comes back afterwards. */
export async function requireUser(nextPath = "/dashboard") {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  return user;
}

/** For admin pages: anyone without the permission gets a 404, so admin URLs are not advertised. */
export async function requirePermission(permission: Permission, nextPath = "/admin") {
  const user = await requireUser(nextPath);
  if (!can(user.role, permission)) notFound();
  return user;
}

export class ForbiddenError extends Error {
  constructor() { super("You do not have permission to do that."); }
}

/** For server actions and route handlers: throws instead of redirecting. */
export async function assertPermission(permission: Permission) {
  const user = await getCurrentUser();
  if (!user || !can(user.role, permission)) throw new ForbiddenError();
  return user;
}

export async function assertUser() {
  const user = await getCurrentUser();
  if (!user) throw new ForbiddenError();
  return user;
}
