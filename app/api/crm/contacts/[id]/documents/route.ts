import { NextRequest, NextResponse } from 'next/server';
import { requireTenant } from '@/packages/auth/src';
import { documentService } from '@/packages/crm/src';
import { ensureCrmSchema } from '@/packages/database/src';

type SessionUser = { isAdmin?: boolean; email?: string; name?: string };

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { session, tenantId } = await requireTenant();
    try { await ensureCrmSchema(); } catch { /* non-fatal */ }
    const contactId = parseInt(params.id, 10);
    const documents = await documentService.list(tenantId, contactId);
    return NextResponse.json({ documents });
  } catch (err: any) {
    if (err.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('[CRM docs GET]', err);
    return NextResponse.json({ documents: [] });
  }
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { session, tenantId } = await requireTenant();
    try { await ensureCrmSchema(); } catch { /* non-fatal */ }
    const contactId = parseInt(params.id, 10);
    const user = session as SessionUser;
    const body = await req.json();
    const { name, file_name, file_type, file_size, file_data } = body;

    const document = await documentService.create(tenantId, contactId, {
      name, fileName: file_name, fileType: file_type, fileSize: file_size,
      fileData: file_data, uploadedBy: user.name || user.email || null,
    });
    return NextResponse.json({ document }, { status: 201 });
  } catch (err: any) {
    if (err.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('[CRM docs POST]', err);
    const status = err?.message?.includes('volumineux') ? 413 : err?.message?.includes('requis') ? 400 : 500;
    return NextResponse.json({ error: err?.message || 'Erreur serveur' }, { status });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { session, tenantId } = await requireTenant();
    const contactId = parseInt(params.id, 10);
    const { searchParams } = new URL(req.url);
    const docId = parseInt(searchParams.get('doc_id') || '', 10);
    await documentService.delete(tenantId, contactId, docId);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    if (err.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('[CRM docs DELETE]', err);
    return NextResponse.json({ error: err?.message || 'Erreur serveur' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { session, tenantId } = await requireTenant();
    const contactId = parseInt(params.id, 10);
    const body = await req.json();
    const docId = parseInt(body.doc_id, 10);
    const document = await documentService.getData(tenantId, contactId, docId);
    if (!document) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json({ document });
  } catch (err: any) {
    if (err.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('[CRM docs PATCH]', err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
