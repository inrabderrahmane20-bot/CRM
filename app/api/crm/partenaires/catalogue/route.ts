import { NextRequest, NextResponse } from 'next/server';
export const dynamic = 'force-dynamic';
import { requireTenant } from '@/packages/auth/src';
import { partnerService, createCatalogueSchema } from '@/packages/crm/src';
import { ensureTenantSchema } from '@/packages/database/src';
import { logCrmActivity } from '@/utils/crm-log';

export async function GET(req: NextRequest) {
  try {
    const { session, tenantId } = await requireTenant();
    try { await ensureTenantSchema(); } catch { /* non-fatal */ }
    const sp = req.nextUrl.searchParams;
    const catalogue = await partnerService.listCatalogue(tenantId, {
      partenaireId: sp.get('partenaire_id') || undefined,
      typeService: sp.get('type_service') || undefined,
      search: sp.get('search') || undefined,
    });
    return NextResponse.json({ catalogue });
  } catch (err: any) {
    if (err.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('[PTN catalogue GET]', err);
    return NextResponse.json({ catalogue: [] });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { session, tenantId } = await requireTenant();
    try { await ensureTenantSchema(); } catch { /* non-fatal */ }
    const b = await req.json();
    const parsed = createCatalogueSchema.safeParse(b);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
    }
    const item = await partnerService.createCatalogue(tenantId, parsed.data);
    logCrmActivity(session, 'create', 'ptn_catalogue', String(item.id), item.designation);
    return NextResponse.json({ item }, { status: 201 });
  } catch (err: any) {
    if (err.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('[PTN catalogue POST]', err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
