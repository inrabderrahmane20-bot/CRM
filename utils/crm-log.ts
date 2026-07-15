/**
 * Backward-compatible shim — audit logging now goes through @crm/database repositories.
 * Existing imports from '@/utils/crm-log' continue to work.
 */
import { auditRepo } from '@crm/database';

type LogUser = {
  id?: string;
  email?: string;
  name?: string;
  tenantId?: number;
};

export async function logCrmActivity(
  user: LogUser | null | undefined,
  action: string,
  entityType: string,
  entityId?: string | number | null,
  entityName?: string | null,
  details?: Record<string, unknown>
) {
  if (!user) return;
  if (!user.tenantId) {
    console.error('[CRM log] Missing tenantId on user — skipping audit log');
    return;
  }
  const tenantId = user.tenantId;
  // Fire-and-forget — logging must never break the main operation
  auditRepo.logActivity(
    tenantId,
    user.id ? Number(user.id) : null,
    user.email || null,
    user.name || null,
    action,
    entityType,
    entityId ?? null,
    entityName ?? null,
    details
  ).catch(() => {});
}
