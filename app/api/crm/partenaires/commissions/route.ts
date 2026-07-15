import { NextRequest, NextResponse } from 'next/server';
export const dynamic = 'force-dynamic';
import { requireTenant } from '@/packages/auth/src';
import { partnerService, createCommissionSchema } from '@/packages/crm/src';
import { ensureTenantSchema } from '@/packages/database/src';
import { logCrmActivity } from '@/utils/crm-log';

export async function GET(req: NextRequest) {
  try {
    const { session, tenantId } = await requireTenant();
    try { await ensureTenantSchema(); } catch { /* non-fatal */ }
    const sp = req.nextUrl.searchParams;
    const commissions = await partnerService.listCommissions(tenantId, {
      partenaireId: sp.get('partenaire_id') || undefined,
      statutPaiement: sp.get('statut_paiement') || undefined,
      from: sp.get('from') || undefined,
      to: sp.get('to') || undefined,
    });
    return NextResponse.json({ commissions });
  } catch (err: any) {
    if (err.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('[PTN commissions GET]', err);
    return NextResponse.json({ commissions: [] });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { session, tenantId } = await requireTenant();
    try { await ensureTenantSchema(); } catch { /* non-fatal */ }
    const b = await req.json();
    const parsed = createCommissionSchema.safeParse(b);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
    }
    const commission = await partnerService.createCommission(tenantId, parsed.data);
    logCrmActivity(session, 'create', 'ptn_commission', String(commission.id), commission.service);
    return NextResponse.json({ commission }, { status: 201 });
  } catch (err: any) {
    if (err.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('[PTN commissions POST]', err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
