import { getServerSession } from 'next-auth';
import { authOptions } from './auth-options';
import { ROLE_HIERARCHY, DEFAULT_ROLE_PERMISSIONS } from '@crm/core';
import type { UserRole, Permission } from '@crm/core';

export type SessionUser = {
  id?: string;
  email?: string;
  name?: string;
  isAdmin?: boolean;
  isVip?: boolean;
  adminRole?: string | null;
  tenantId?: number;
};

export async function getSessionUser(): Promise<SessionUser | null> {
  const session = await getServerSession(authOptions);
  const user = session?.user as SessionUser | undefined;
  if (!user?.isAdmin) return null;
  return user;
}

export async function getTenantId(): Promise<number> {
  const user = await getSessionUser();
  if (!user?.tenantId) throw new Error('No tenant context — are you authenticated?');
  return user.tenantId;
}

/**
 * Combines auth check + tenant resolution in one call.
 * Returns { session, tenantId } or throws/returns null.
 * Use in route handlers: const { session, tenantId } = await requireTenant();
 */
export async function requireTenant(): Promise<{ session: SessionUser; tenantId: number }> {
  const session = await getSessionUser();
  if (!session) throw new Error('Unauthorized');
  const tenantId = await getTenantId();
  return { session, tenantId };
}

export function isSuperAdmin(user: SessionUser | null): boolean {
  if (!user?.isAdmin) return false;
  return !user.adminRole || user.adminRole === 'super_admin';
}

export function hasPermission(user: SessionUser, permission: Permission): boolean {
  if (isSuperAdmin(user)) return true;
  const role = (user.adminRole || 'viewer') as UserRole;
  const permissions = DEFAULT_ROLE_PERMISSIONS[role] || [];
  return permissions.includes(permission);
}

export function hasMinRole(user: SessionUser, minRole: UserRole): boolean {
  const userLevel = ROLE_HIERARCHY[(user.adminRole || 'viewer') as UserRole] ?? 0;
  const minLevel = ROLE_HIERARCHY[minRole];
  return userLevel >= minLevel;
}
