import { query, queryRows, queryOne } from '../pool';
import type { Contact, CreateContactInput, UpdateContactInput, ContactFilters } from '@crm/core';

const CLIENT_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export async function generateClientCode(tenantId: number): Promise<string> {
  for (let attempt = 0; attempt < 200; attempt++) {
    const code = Array.from({ length: 6 }, () =>
      CLIENT_CODE_CHARS[Math.floor(Math.random() * CLIENT_CODE_CHARS.length)]
    ).join('');
    try {
      const rows = await queryRows<{ id: number }>(
        'SELECT id FROM crm_contacts WHERE client_code = ? AND tenant_id = ? LIMIT 1',
        [code, tenantId]
      );
      if (rows.length === 0) return code;
    } catch {
      return code;
    }
  }
  throw new Error('Could not generate unique client code');
}

function mapContact(row: Record<string, unknown>): Contact {
  return {
    id: Number(row.id),
    tenantId: Number(row.tenant_id),
    clientCode: row.client_code as string | null,
    firstName: row.first_name as string | null,
    lastName: row.last_name as string | null,
    fullName: row.full_name as string | null,
    email: row.email as string | null,
    phone: row.phone as string | null,
    source: (row.source as string as import('@crm/core').ContactSource) || 'manual',
    sourceId: row.source_id as string | null,
    connectorId: row.connector_id as string | null,
    status: (row.status as string as import('@crm/core').ContactStatus) || 'active',
    tags: row.tags ? (typeof row.tags === 'string' ? JSON.parse(row.tags) : row.tags) : [],
    isVip: Boolean(row.is_vip),
    notes: row.notes as string | null,
    activityTitle: row.activity_title as string | null,
    activityCategory: row.activity_category as string | null,
    activitySection: row.activity_section as string | null,
    guests: row.guests != null ? Number(row.guests) : null,
    region: row.region as string | null,
    wantedDate: row.wanted_date as string | null,
    wantedEndDate: row.wanted_end_date as string | null,
    timeSlot: row.time_slot as string | null,
    city: row.city as string | null,
    bookingData: row.booking_data ? (typeof row.booking_data === 'string' ? JSON.parse(row.booking_data) : row.booking_data) : null,
    customFields: row.custom_fields ? (typeof row.custom_fields === 'string' ? JSON.parse(row.custom_fields) : row.custom_fields) : {},
    createdAt: new Date(row.created_at as string),
    updatedAt: new Date(row.updated_at as string),
  };
}

export async function listContacts(tenantId: number, filters?: ContactFilters): Promise<Contact[]> {
  let sql = 'SELECT * FROM crm_contacts WHERE tenant_id = ?';
  const params: unknown[] = [tenantId];

  if (filters?.search) {
    sql += ' AND (full_name LIKE ? OR email LIKE ? OR phone LIKE ? OR client_code LIKE ?)';
    const s = `%${filters.search}%`;
    params.push(s, s, s, s);
  }
  if (filters?.source) {
    sql += ' AND source = ?';
    params.push(filters.source);
  }
  if (filters?.vipOnly) {
    sql += ' AND is_vip = 1';
  }
  sql += ` ORDER BY created_at DESC LIMIT ${filters?.limit || 500}`;

  const rows = await queryRows(sql, params);
  return rows.map(mapContact);
}

export async function getContactById(tenantId: number, id: number): Promise<Contact | null> {
  const row = await queryOne('SELECT * FROM crm_contacts WHERE id = ? AND tenant_id = ?', [id, tenantId]);
  return row ? mapContact(row) : null;
}

export async function createContact(tenantId: number, input: CreateContactInput): Promise<Contact> {
  const clientCode = await generateClientCode(tenantId);

  const result = await query(
    `INSERT INTO crm_contacts
      (tenant_id, client_code, full_name, first_name, last_name, email, phone, source, source_id, connector_id, tags, is_vip, notes,
       status, activity_title, activity_category, activity_section,
       guests, region, wanted_date, wanted_end_date, time_slot, city, custom_fields)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      tenantId,
      clientCode,
      input.fullName?.trim() || null,
      input.firstName?.trim() || null,
      input.lastName?.trim() || null,
      input.email?.trim() || null,
      input.phone?.trim() || null,
      input.source || 'manual',
      input.sourceId || null,
      input.connectorId || null,
      input.tags ? JSON.stringify(input.tags) : null,
      input.isVip ? 1 : 0,
      input.notes?.trim() || null,
      input.status || 'pending_confirmation',
      input.activityTitle?.trim() || null,
      input.activityCategory?.trim() || null,
      input.activitySection?.trim() || null,
      input.guests != null ? Number(input.guests) : null,
      input.region?.trim() || null,
      input.wantedDate || null,
      input.wantedEndDate || null,
      input.timeSlot?.trim() || null,
      input.city?.trim() || null,
      input.customFields ? JSON.stringify(input.customFields) : null,
    ]
  ) as { insertId: number };

  return getContactById(tenantId, Number(result.insertId)) as Promise<Contact>;
}

export async function updateContact(tenantId: number, id: number, input: UpdateContactInput): Promise<Contact | null> {
  const allowed = [
    'full_name', 'first_name', 'last_name', 'email', 'phone',
    'tags', 'is_vip', 'notes', 'status',
    'activity_title', 'activity_category', 'activity_section',
    'guests', 'region', 'wanted_date', 'wanted_end_date', 'time_slot', 'city',
    'source', 'custom_fields',
  ];

  const fieldMap: Record<string, string> = {
    full_name: 'fullName', first_name: 'firstName', last_name: 'lastName',
    activity_title: 'activityTitle', activity_category: 'activityCategory',
    activity_section: 'activitySection', is_vip: 'isVip', tags: 'tags',
    wanted_date: 'wantedDate', wanted_end_date: 'wantedEndDate',
    time_slot: 'timeSlot', custom_fields: 'customFields',
  };

  const sets: string[] = [];
  const vals: unknown[] = [];

  for (const col of allowed) {
    const camelKey = fieldMap[col] || col;
    if (camelKey in input) {
      sets.push(`${col} = ?`);
      if (col === 'tags') vals.push((input as any).tags ? JSON.stringify((input as any).tags) : null);
      else if (col === 'is_vip') vals.push((input as any).isVip ? 1 : 0);
      else if (col === 'custom_fields') vals.push((input as any).customFields ? JSON.stringify((input as any).customFields) : null);
      else vals.push((input as any)[camelKey] ?? null);
    }
  }

  if (sets.length === 0) return getContactById(tenantId, id);
  vals.push(id, tenantId);
  await query(`UPDATE crm_contacts SET ${sets.join(', ')} WHERE id = ? AND tenant_id = ?`, vals);
  return getContactById(tenantId, id);
}

export async function deleteContact(tenantId: number, id: number): Promise<boolean> {
  await query('DELETE FROM crm_interactions WHERE contact_id = ? AND tenant_id = ?', [id, tenantId]);
  await query('DELETE FROM crm_deals WHERE contact_id = ? AND tenant_id = ?', [id, tenantId]);
  const result = await query('DELETE FROM crm_contacts WHERE id = ? AND tenant_id = ?', [id, tenantId]) as { affectedRows?: number };
  return (result?.affectedRows ?? 0) > 0;
}

export async function getContactDeals(tenantId: number, contactId: number) {
  return queryRows(
    `SELECT d.*, s.name as stage_name, s.color as stage_color
     FROM crm_deals d LEFT JOIN crm_pipeline_stages s ON s.id = d.stage_id AND s.tenant_id = d.tenant_id
     WHERE d.contact_id = ? AND d.tenant_id = ? ORDER BY d.created_at DESC`,
    [contactId, tenantId]
  );
}

export async function getContactInteractions(tenantId: number, contactId: number, limit = 100) {
  return queryRows(
    'SELECT * FROM crm_interactions WHERE contact_id = ? AND tenant_id = ? ORDER BY created_at DESC LIMIT ?',
    [contactId, tenantId, limit]
  );
}
