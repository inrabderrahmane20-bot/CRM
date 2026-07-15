import { query, queryRows } from '../pool';

export async function listInteractions(tenantId: number, contactId: number, limit = 100) {
  return queryRows(
    'SELECT * FROM crm_interactions WHERE contact_id = ? AND tenant_id = ? ORDER BY created_at DESC LIMIT ?',
    [contactId, tenantId, limit]
  );
}

export async function createInteraction(tenantId: number, contactId: number, dealId: number | null, type: string, content: string) {
  const result = await query(
    `INSERT INTO crm_interactions (tenant_id, contact_id, deal_id, type, content) VALUES (?, ?, ?, ?, ?)`,
    [tenantId, contactId, dealId || null, type, content]
  ) as { insertId: number };
  const rows = await queryRows('SELECT * FROM crm_interactions WHERE id = ? AND tenant_id = ?', [Number(result.insertId), tenantId]);
  return rows[0] ?? null;
}
