import { query, queryRows, queryOne } from '../pool';
import type { Deal, PipelineStage, CreateDealInput, UpdateDealInput } from '@crm/core';

function mapDeal(row: Record<string, unknown>): Deal {
  return {
    id: Number(row.id),
    tenantId: Number(row.tenant_id),
    contactId: row.contact_id != null ? Number(row.contact_id) : null,
    title: String(row.title),
    stageId: Number(row.stage_id),
    value: row.value != null ? Number(row.value) : null,
    activityId: row.activity_id as string | null,
    priority: (row.priority as string as import('@crm/core').DealPriority) || 'medium',
    notes: row.notes as string | null,
    sortOrder: Number(row.sort_order) || 0,
    connectorId: row.connector_id as string | null,
    externalId: row.external_id as string | null,
    createdAt: new Date(row.created_at as string),
    updatedAt: new Date(row.updated_at as string),
    contactName: row.contact_name as string | null,
    contactEmail: row.contact_email as string | null,
    contactPhone: row.contact_phone as string | null,
    contactIsVip: row.contact_is_vip != null ? Boolean(row.contact_is_vip) : undefined,
    stageName: (row.stage_name as string) ?? undefined,
    stageColor: (row.stage_color as string) ?? undefined,
    activityTitle: row.activity_title as string | null,
  };
}

export async function listDeals(tenantId: number, stageId?: number): Promise<Deal[]> {
  let sql = `SELECT d.*,
    c.full_name  AS contact_name,
    c.email      AS contact_email,
    c.phone      AS contact_phone,
    c.is_vip     AS contact_is_vip,
    s.name       AS stage_name,
    s.color      AS stage_color,
    a.title_fr   AS activity_title
  FROM crm_deals d
  LEFT JOIN crm_contacts c ON c.id = d.contact_id AND c.tenant_id = d.tenant_id
  LEFT JOIN crm_pipeline_stages s ON s.id = d.stage_id AND s.tenant_id = d.tenant_id
  LEFT JOIN activities a ON a.id = d.activity_id
  WHERE d.tenant_id = ?`;
  const params: unknown[] = [tenantId];

  if (stageId) {
    sql += ' AND d.stage_id = ?';
    params.push(stageId);
  }

  sql += ' ORDER BY d.stage_id ASC, d.sort_order ASC, d.created_at DESC LIMIT 1000';
  const rows = await queryRows(sql, params);
  return rows.map(mapDeal);
}

export async function getDealById(tenantId: number, id: number): Promise<Deal | null> {
  const row = await queryOne(
    `SELECT d.*, c.full_name AS contact_name, c.email AS contact_email,
      s.name AS stage_name, s.color AS stage_color
     FROM crm_deals d
     LEFT JOIN crm_contacts c ON c.id = d.contact_id AND c.tenant_id = d.tenant_id
     LEFT JOIN crm_pipeline_stages s ON s.id = d.stage_id AND s.tenant_id = d.tenant_id
     WHERE d.id = ? AND d.tenant_id = ?`,
    [id, tenantId]
  );
  return row ? mapDeal(row) : null;
}

export async function createDeal(tenantId: number, input: CreateDealInput): Promise<Deal> {
  const result = await query(
    `INSERT INTO crm_deals (tenant_id, title, contact_id, stage_id, value, activity_id, priority, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      tenantId,
      input.title.trim(),
      input.contactId || null,
      input.stageId || 1,
      input.value != null && input.value !== (undefined as any) ? Number(input.value) : null,
      input.activityId || null,
      input.priority || 'medium',
      input.notes?.trim() || null,
    ]
  ) as { insertId: number };

  return getDealById(tenantId, Number(result.insertId)) as Promise<Deal>;
}

export async function updateDeal(tenantId: number, id: number, input: UpdateDealInput): Promise<Deal | null> {
  const allowed: [string, unknown][] = [];
  if (input.title !== undefined) allowed.push(['title', input.title.trim()]);
  if (input.contactId !== undefined) allowed.push(['contact_id', input.contactId || null]);
  if (input.stageId !== undefined) allowed.push(['stage_id', input.stageId]);
  if (input.value !== undefined) allowed.push(['value', input.value != null ? Number(input.value) : null]);
  if (input.activityId !== undefined) allowed.push(['activity_id', input.activityId || null]);
  if (input.priority !== undefined) allowed.push(['priority', input.priority]);
  if (input.notes !== undefined) allowed.push(['notes', input.notes?.trim() || null]);
  if (input.sortOrder !== undefined) allowed.push(['sort_order', input.sortOrder]);

  if (allowed.length === 0) return getDealById(tenantId, id);

  const sets = allowed.map(([col]) => `${col} = ?`);
  const vals = allowed.map(([, v]) => v);
  vals.push(id, tenantId);

  await query(`UPDATE crm_deals SET ${sets.join(', ')} WHERE id = ? AND tenant_id = ?`, vals);
  return getDealById(tenantId, id);
}

export async function deleteDeal(tenantId: number, id: number): Promise<boolean> {
  await query('DELETE FROM crm_interactions WHERE deal_id = ? AND tenant_id = ?', [id, tenantId]);
  const result = await query('DELETE FROM crm_deals WHERE id = ? AND tenant_id = ?', [id, tenantId]) as { affectedRows?: number };
  return (result?.affectedRows ?? 0) > 0;
}

export async function getStages(tenantId: number): Promise<PipelineStage[]> {
  const rows = await queryRows(
    'SELECT * FROM crm_pipeline_stages WHERE tenant_id = ? ORDER BY sort_order ASC',
    [tenantId]
  );
  return rows.map(r => ({
    id: Number(r.id),
    tenantId: Number(r.tenant_id),
    name: String(r.name),
    color: String(r.color),
    sortOrder: Number(r.sort_order),
  }));
}
