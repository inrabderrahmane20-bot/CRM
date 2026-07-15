import { NextRequest, NextResponse } from 'next/server';
export const dynamic = 'force-dynamic';
import { requireTenant } from '@/packages/auth/src';
import { partnerService, createPartnerContactSchema } from '@/packages/crm/src';
import { ensureTenantSchema } from '@/packages/database/src';
import { logCrmActivity } from '@/utils/crm-log';

export async function GET(req: NextRequest) {
  try {
    const { session, tenantId } = await requireTenant();
    try { await ensureTenantSchema(); } catch { /* non-fatal */ }
    const partenaireId = req.nextUrl.searchParams.get('partenaire_id') || undefined;
    const contacts = await partnerService.listContacts(tenantId, { partenaireId });
    return NextResponse.json({ contacts });
  } catch (err: any) {
    if (err.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('[PTN contacts GET]', err);
    return NextResponse.json({ contacts: [] });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { session, tenantId } = await requireTenant();
    try { await ensureTenantSchema(); } catch { /* non-fatal */ }
    const b = await req.json();
    const parsed = createPartnerContactSchema.safeParse(b);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
    }
    const contact = await partnerService.createContact(tenantId, parsed.data);
    logCrmActivity(session, 'create', 'ptn_contact', contact.id, contact.nom);
    return NextResponse.json({ contact }, { status: 201 });
  } catch (err: any) {
    if (err.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('[PTN contacts POST]', err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
