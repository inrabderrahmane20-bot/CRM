import { NextRequest, NextResponse } from 'next/server';
export const dynamic = 'force-dynamic';
import { requireTenant } from '@/packages/auth/src';
import { partnerService, createSuiviSchema } from '@/packages/crm/src';
import { ensureTenantSchema } from '@/packages/database/src';
import { logCrmActivity } from '@/utils/crm-log';

export async function GET(req: NextRequest) {
  try {
    const { session, tenantId } = await requireTenant();
    try { await ensureTenantSchema(); } catch { /* non-fatal */ }
    const sp = req.nextUrl.searchParams;
    const suivi = await partnerService.listSuivi(tenantId, {
      partenaireId: sp.get('partenaire_id') || undefined,
      responsable: sp.get('responsable') || undefined,
    });
    return NextResponse.json({ suivi });
  } catch (err: any) {
    if (err.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('[PTN suivi GET]', err);
    return NextResponse.json({ suivi: [] });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { session, tenantId } = await requireTenant();
    try { await ensureTenantSchema(); } catch { /* non-fatal */ }
    const b = await req.json();
    const parsed = createSuiviSchema.safeParse(b);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
    }
    const item = await partnerService.createSuivi(tenantId, parsed.data);
    logCrmActivity(session, 'create', 'ptn_suivi', String(item.id), item.typeInteraction);
    return NextResponse.json({ suivi: item }, { status: 201 });
  } catch (err: any) {
    if (err.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('[PTN suivi POST]', err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
