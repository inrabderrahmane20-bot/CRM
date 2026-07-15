import { query, queryRows } from '../pool';

export async function listDocuments(tenantId: number, contactId: number) {
  return queryRows(
    `SELECT id, contact_id, name, file_name, file_type, file_size, uploaded_by, created_at
     FROM crm_client_documents WHERE contact_id = ? AND tenant_id = ? ORDER BY created_at DESC`,
    [contactId, tenantId]
  );
}

export async function createDocument(
  tenantId: number,
  contactId: number,
  doc: { name: string; fileName?: string; fileType?: string; fileSize?: number; fileData: string; uploadedBy?: string | null }
) {
  const result = await query(
    `INSERT INTO crm_client_documents
       (tenant_id, contact_id, name, file_name, file_type, file_size, file_data, uploaded_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      tenantId,
      contactId,
      doc.name,
      doc.fileName || null,
      doc.fileType || null,
      doc.fileSize || null,
      doc.fileData,
      doc.uploadedBy || null,
    ]
  ) as { insertId: number };

  const rows = await queryRows(
    `SELECT id, contact_id, name, file_name, file_type, file_size, uploaded_by, created_at
     FROM crm_client_documents WHERE id = ? AND tenant_id = ?`,
    [Number(result.insertId), tenantId]
  );
  return rows[0] ?? null;
}

export async function deleteDocument(tenantId: number, contactId: number, docId: number) {
  const result = await query(
    'DELETE FROM crm_client_documents WHERE id = ? AND contact_id = ? AND tenant_id = ?',
    [docId, contactId, tenantId]
  ) as { affectedRows?: number };
  return (result?.affectedRows ?? 0) > 0;
}

export async function getDocumentWithData(tenantId: number, contactId: number, docId: number) {
  const rows = await queryRows(
    'SELECT * FROM crm_client_documents WHERE id = ? AND contact_id = ? AND tenant_id = ?',
    [docId, contactId, tenantId]
  );
  return rows[0] ?? null;
}
