import { NextRequest, NextResponse } from 'next/server';
export const dynamic = 'force-dynamic';
import { requireTenant } from '@/packages/auth/src';
import { partnerService, updateCommissionSchema } from '@/packages/crm/src';
import { ensureTenantSchema } from '@/packages/database/src';
import { logCrmActivity } from '@/utils/crm-log';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { session, tenantId } = await requireTenant();
    const b = await req.json();
    const parsed = updateCommissionSchema.safeParse(b);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
    }
    const commission = await partnerService.updateCommission(tenantId, Number(params.id), parsed.data);
    if (!commission) return NextResponse.json({ error: 'Introuvable' }, { status: 404 });
    logCrmActivity(session, 'update', 'ptn_commission', params.id, commission.service);
    return NextResponse.json({ commission });
  } catch (err: any) {
    if (err.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('[PTN commission PATCH]', err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { session, tenantId } = await requireTenant();
    await partnerService.deleteCommission(tenantId, Number(params.id));
    logCrmActivity(session, 'delete', 'ptn_commission', params.id, null);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    if (err.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('[PTN commission DELETE]', err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
