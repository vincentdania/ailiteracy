import type { Role } from "@prisma/client";

/**
 * What each staff role may do. Checked on the server in every admin page and
 * action; the navigation only hides what a role cannot use.
 */
export const PERMISSIONS = {
  "admin.access": ["ADMIN", "INSTRUCTOR"],
  "content.manage": ["ADMIN"],
  "students.view": ["ADMIN", "INSTRUCTOR"],
  "students.manage": ["ADMIN"],
  "submissions.review": ["ADMIN", "INSTRUCTOR"],
  "certificates.manage": ["ADMIN"],
  "liveClasses.manage": ["ADMIN", "INSTRUCTOR"],
  "suggestions.manage": ["ADMIN", "INSTRUCTOR"],
  "payments.view": ["ADMIN"],
  "pricing.manage": ["ADMIN"],
  "settings.manage": ["ADMIN"],
  "users.manageRoles": ["ADMIN"],
  "audit.view": ["ADMIN"],
} as const satisfies Record<string, readonly Role[]>;

export type Permission = keyof typeof PERMISSIONS;

export function can(role: Role | null | undefined, permission: Permission) {
  return Boolean(role) && (PERMISSIONS[permission] as readonly Role[]).includes(role as Role);
}
