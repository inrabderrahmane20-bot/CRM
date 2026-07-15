import { query, queryRows, queryOne } from '../pool';

export async function logActivity(
  tenantId: number,
  userId: number | null,
  userEmail: string | null,
  userName: string | null,
  action: string,
  entityType: string,
  entityId: string | number | null,
  entityName: string | null,
  details?: Record<string, unknown>
) {
  query(
    `INSERT INTO crm_admin_activity (tenant_id, admin_id, admin_email, admin_name, action, entity_type, entity_id, entity_name, details)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      tenantId,
      userId,
      userEmail || null,
      userName || null,
      action,
      entityType,
      entityId != null ? String(entityId) : null,
      entityName || null,
      details ? JSON.stringify(details) : null,
    ]
  ).catch(() => {});
}

export async function getAuditLog(tenantId: number, limit = 100, adminId?: number) {
  let sql = 'SELECT * FROM crm_admin_activity WHERE tenant_id = ?';
  const params: unknown[] = [tenantId];
  if (adminId) {
    sql += ' AND admin_id = ?';
    params.push(adminId);
  }
  sql += ' ORDER BY created_at DESC LIMIT ?';
  params.push(limit);
  return queryRows(sql, params);
}
