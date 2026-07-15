import { NextRequest, NextResponse } from 'next/server';
export const dynamic = 'force-dynamic';
import { requireTenant } from '@/packages/auth/src';
import { partnerService, createPartnerSchema } from '@/packages/crm/src';
import { ensureTenantSchema } from '@/packages/database/src';
import { logCrmActivity } from '@/utils/crm-log';

export async function GET(req: NextRequest) {
  try {
    const { session, tenantId } = await requireTenant();
    try { await ensureTenantSchema(); } catch { /* non-fatal */ }
    const sp = req.nextUrl.searchParams;
    const result = await partnerService.list(tenantId, {
      search: sp.get('search') || undefined,
      categorie: sp.get('categorie') || undefined,
      ville: sp.get('ville') || undefined,
      priorite: sp.get('priorite') || undefined,
      statut: sp.get('statut') || undefined,
      responsable: sp.get('responsable') || undefined,
    });
    return NextResponse.json({ partenaires: result });
  } catch (err: any) {
    if (err.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('[PTN partenaires GET]', err);
    return NextResponse.json({ partenaires: [] });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { session, tenantId } = await requireTenant();
    try { await ensureTenantSchema(); } catch { /* non-fatal */ }
    const b = await req.json();
    const parsed = createPartnerSchema.safeParse(b);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
    }
    const partenaire = await partnerService.create(tenantId, parsed.data);
    logCrmActivity(session, 'create', 'ptn_partenaire', partenaire.id, partenaire.nomCommercial);
    return NextResponse.json({ partenaire }, { status: 201 });
  } catch (err: any) {
    if (err.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('[PTN partenaires POST]', err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
