import { query } from './db';

type LogUser = {
  id?: string;
  email?: string;
  name?: string;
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
  // Fire-and-forget — logging must never break the main operation
  query(
    `INSERT INTO crm_admin_activity (admin_id, admin_email, admin_name, action, entity_type, entity_id, entity_name, details)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      user.id ? Number(user.id) : null,
      user.email || null,
      user.name || null,
      action,
      entityType,
      entityId != null ? String(entityId) : null,
      entityName || null,
      details ? JSON.stringify(details) : null,
    ]
  ).catch(() => { /* non-critical */ });
}
