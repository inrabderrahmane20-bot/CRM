import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../../../auth/[...nextauth]/authOptions';
import { query, queryRows } from '../../../../../../utils/db';
import { ensureCrmSchema } from '../../../schema';

type SessionUser = { isAdmin?: boolean; email?: string; name?: string };

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!(session?.user as SessionUser)?.isAdmin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    try { await ensureCrmSchema(); } catch { /* non-fatal */ }

    const contactId = parseInt(params.id, 10);
    // Return metadata only (no file_data) for listing performance
    const documents = await queryRows(
      `SELECT id, contact_id, name, file_name, file_type, file_size, uploaded_by, created_at
       FROM crm_client_documents WHERE contact_id = ? ORDER BY created_at DESC`,
      [contactId]
    );
    return NextResponse.json({ documents });
  } catch (err) {
    console.error('[CRM docs GET]', err);
    return NextResponse.json({ documents: [] });
  }
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    const user = session?.user as SessionUser;
    if (!user?.isAdmin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    try { await ensureCrmSchema(); } catch { /* non-fatal */ }

    const contactId = parseInt(params.id, 10);
    const body = await req.json();
    const { name, file_name, file_type, file_size, file_data } = body;

    if (!name?.trim()) return NextResponse.json({ error: 'Le nom du document est requis.' }, { status: 400 });
    if (!file_data) return NextResponse.json({ error: 'Aucun fichier fourni.' }, { status: 400 });

    // 8 MB base64 cap (~6 MB raw)
    if (typeof file_data === 'string' && file_data.length > 8_000_000) {
      return NextResponse.json({ error: 'Fichier trop volumineux (max 6 Mo).' }, { status: 413 });
    }

    const result = await query(
      `INSERT INTO crm_client_documents
         (contact_id, name, file_name, file_type, file_size, file_data, uploaded_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        contactId,
        name.trim(),
        file_name || null,
        file_type || null,
        file_size || null,
        file_data,
        user.name || user.email || null,
      ]
    ) as { insertId: number };

    const newId = Number(result?.insertId);
    const rows = await queryRows<Record<string, unknown>>(
      `SELECT id, contact_id, name, file_name, file_type, file_size, uploaded_by, created_at
       FROM crm_client_documents WHERE id = ?`,
      [newId]
    );
    return NextResponse.json({ document: rows[0] ?? null }, { status: 201 });
  } catch (err) {
    console.error('[CRM docs POST]', err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!(session?.user as SessionUser)?.isAdmin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const contactId = parseInt(params.id, 10);
    const { searchParams } = new URL(req.url);
    const docId = parseInt(searchParams.get('doc_id') || '', 10);
    if (!docId) return NextResponse.json({ error: 'doc_id requis' }, { status: 400 });

    await query(
      'DELETE FROM crm_client_documents WHERE id = ? AND contact_id = ?',
      [docId, contactId]
    );
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[CRM docs DELETE]', err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

// Fetch single document with file_data for download
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!(session?.user as SessionUser)?.isAdmin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const contactId = parseInt(params.id, 10);
    const body = await req.json();
    const docId = parseInt(body.doc_id, 10);
    if (!docId) return NextResponse.json({ error: 'doc_id requis' }, { status: 400 });

    const rows = await queryRows<Record<string, unknown>>(
      'SELECT * FROM crm_client_documents WHERE id = ? AND contact_id = ?',
      [docId, contactId]
    );
    if (rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json({ document: rows[0] });
  } catch (err) {
    console.error('[CRM docs PATCH]', err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
