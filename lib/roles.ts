/** Roles allowed to sign in to the /admin portal (lib/auth.ts). Dealers and drivers have their own logins. */
export const ADMIN_PORTAL_ROLES = ["SUPER_ADMIN", "ADMIN", "EDITOR"] as const;

/** Admin and above: user management, exports, bulk lead tools, secrets in settings. Editors are content-only. */
export const ADMIN_ROLES = ["SUPER_ADMIN", "ADMIN"] as const;

/** Roles allowed to read or change CRM data (leads, follow-ups, dealers, reports). */
export const CRM_ROLES = ADMIN_ROLES;

/** Roles that only a Super Admin may grant, edit or delete. */
export const PRIVILEGED_ROLES = ["SUPER_ADMIN", "ADMIN"] as const;

export const ALL_ROLES = ["SUPER_ADMIN", "ADMIN", "EDITOR", "USER", "DEALER_ADMIN", "SALES_EXECUTIVE", "DRIVER"] as const;

export function hasRole(session: unknown, roles: readonly string[]): boolean {
  const role = (session as { user?: { role?: string } } | null)?.user?.role;
  return !!role && roles.includes(role);
}
