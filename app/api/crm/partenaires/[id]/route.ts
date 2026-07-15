import { NextRequest, NextResponse } from 'next/server';
export const dynamic = 'force-dynamic';
import { requireTenant } from '@/packages/auth/src';
import { partnerService, updatePartnerSchema } from '@/packages/crm/src';
import { ensureTenantSchema } from '@/packages/database/src';
import { logCrmActivity } from '@/utils/crm-log';

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { session, tenantId } = await requireTenant();
    const detail = await partnerService.getDetail(tenantId, params.id);
    if (!detail) return NextResponse.json({ error: 'Introuvable' }, { status: 404 });
    return NextResponse.json(detail);
  } catch (err: any) {
    if (err.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('[PTN partenaire GET]', err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { session, tenantId } = await requireTenant();
    const b = await req.json();
    const parsed = updatePartnerSchema.safeParse(b);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
    }
    const partenaire = await partnerService.update(tenantId, params.id, parsed.data);
    if (!partenaire) return NextResponse.json({ error: 'Introuvable' }, { status: 404 });
    logCrmActivity(session, 'update', 'ptn_partenaire', params.id, partenaire.nomCommercial);
    return NextResponse.json({ partenaire });
  } catch (err: any) {
    if (err.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('[PTN partenaire PATCH]', err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { session, tenantId } = await requireTenant();
    await partnerService.delete(tenantId, params.id);
    logCrmActivity(session, 'delete', 'ptn_partenaire', params.id, null);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    if (err.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('[PTN partenaire DELETE]', err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
