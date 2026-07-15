import { query, queryRows, queryOne } from '../pool';
import type { Supplier, CreateSupplierInput, UpdateSupplierInput } from '@crm/core';

function mapSupplier(row: Record<string, unknown>): Supplier {
  return {
    id: Number(row.id),
    tenantId: Number(row.tenant_id),
    name: String(row.name),
    contactName: row.contact_name as string | null,
    email: row.email as string | null,
    phone: row.phone as string | null,
    address: row.address as string | null,
    city: row.city as string | null,
    category: row.category as string | null,
    notes: row.notes as string | null,
    status: ((row.status as string) || 'active') as 'active' | 'inactive',
    createdAt: new Date(row.created_at as string),
    updatedAt: new Date(row.updated_at as string),
  };
}

export async function listSuppliers(tenantId: number): Promise<Supplier[]> {
  const rows = await queryRows(
    'SELECT * FROM crm_fournisseurs WHERE tenant_id = ? ORDER BY name ASC LIMIT 500',
    [tenantId]
  );
  return rows.map(mapSupplier);
}

export async function getSupplierById(tenantId: number, id: number): Promise<Supplier | null> {
  const row = await queryOne('SELECT * FROM crm_fournisseurs WHERE id = ? AND tenant_id = ?', [id, tenantId]);
  return row ? mapSupplier(row) : null;
}

export async function createSupplier(tenantId: number, input: CreateSupplierInput): Promise<Supplier> {
  const result = await query(
    `INSERT INTO crm_fournisseurs (tenant_id, name, contact_name, email, phone, address, city, category, notes, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      tenantId,
      input.name.trim(),
      input.contactName?.trim() || null,
      input.email?.trim() || null,
      input.phone?.trim() || null,
      input.address?.trim() || null,
      input.city?.trim() || null,
      input.category?.trim() || null,
      input.notes?.trim() || null,
      input.status || 'active',
    ]
  ) as { insertId: number };

  return getSupplierById(tenantId, Number(result.insertId)) as Promise<Supplier>;
}

export async function updateSupplier(tenantId: number, id: number, input: UpdateSupplierInput): Promise<Supplier | null> {
  const fieldMap: Record<string, string> = {
    contactName: 'contact_name',
  };

  const sets: string[] = [];
  const vals: unknown[] = [];

  for (const [key, val] of Object.entries(input)) {
    const col = fieldMap[key] || key;
    sets.push(`${col} = ?`);
    vals.push(typeof val === 'string' ? val?.trim() || null : val ?? null);
  }

  if (sets.length === 0) return getSupplierById(tenantId, id);
  vals.push(id, tenantId);
  await query(`UPDATE crm_fournisseurs SET ${sets.join(', ')} WHERE id = ? AND tenant_id = ?`, vals);
  return getSupplierById(tenantId, id);
}

export async function deleteSupplier(tenantId: number, id: number): Promise<boolean> {
  const result = await query('DELETE FROM crm_fournisseurs WHERE id = ? AND tenant_id = ?', [id, tenantId]) as { affectedRows?: number };
  return (result?.affectedRows ?? 0) > 0;
}
