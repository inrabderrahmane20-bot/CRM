import { query, queryRows, queryOne } from '../pool';

export async function listAdmins(tenantId: number) {
  return queryRows(
    'SELECT id, email, name, is_admin, is_vip, admin_role, tenant_id, created_at FROM users WHERE tenant_id = ? ORDER BY id ASC',
    [tenantId]
  );
}

export async function getAdminById(tenantId: number, id: number) {
  return queryOne(
    'SELECT id, email, name, is_admin, is_vip, admin_role, tenant_id, created_at FROM users WHERE id = ? AND tenant_id = ?',
    [id, tenantId]
  );
}

export async function getAdminByEmail(email: string) {
  return queryOne(
    'SELECT id, email, password, name, is_admin, is_vip, admin_role, tenant_id FROM users WHERE LOWER(email) = ? LIMIT 1',
    [email]
  );
}

export async function createAdmin(tenantId: number, email: string, hashedPassword: string, name: string | null, role: string) {
  const result = await query(
    `INSERT INTO users (tenant_id, email, password, name, is_admin, admin_role) VALUES (?, ?, ?, ?, 1, ?)`,
    [tenantId, email, hashedPassword, name, role]
  ) as { insertId: number };
  return getAdminById(tenantId, Number(result.insertId));
}

export async function updateAdmin(tenantId: number, id: number, fields: { email?: string; name?: string; password?: string; adminRole?: string }) {
  const sets: string[] = [];
  const vals: unknown[] = [];
  if (fields.email) { sets.push('email = ?'); vals.push(fields.email); }
  if (fields.name !== undefined) { sets.push('name = ?'); vals.push(fields.name); }
  if (fields.password) { sets.push('password = ?'); vals.push(fields.password); }
  if (fields.adminRole !== undefined) { sets.push('admin_role = ?'); vals.push(fields.adminRole); }
  if (sets.length === 0) return getAdminById(tenantId, id);
  vals.push(id, tenantId);
  await query(`UPDATE users SET ${sets.join(', ')} WHERE id = ? AND tenant_id = ?`, vals);
  return getAdminById(tenantId, id);
}

export async function demoteAdmin(tenantId: number, id: number) {
  await query('UPDATE users SET is_admin = 0, admin_role = NULL WHERE id = ? AND tenant_id = ?', [id, tenantId]);
}
