import { NextRequest, NextResponse } from 'next/server';
import { requireTenant } from '@/packages/auth/src';
import { dealService, updateDealSchema } from '@/packages/crm/src';
import { ensureTenantSchema } from '@/packages/database/src';
import { logCrmActivity } from '@/utils/crm-log';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { session, tenantId } = await requireTenant();
    try { await ensureTenantSchema(); } catch { /* non-fatal */ }

    const id = parseInt(params.id, 10);
    const body = await req.json();
    const parsed = updateDealSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Validation failed', details: parsed.error.flatten() }, { status: 400 });
    }

    const deal = await dealService.update(tenantId, id, parsed.data);
    if (!deal) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    const isSortOnly = Object.keys(parsed.data).length === 1 && parsed.data.sortOrder !== undefined;
    if (!isSortOnly) {
      logCrmActivity(session, 'deal.update', 'deal', id, deal.title);
    }

    return NextResponse.json({ deal });
  } catch (err: any) {
    if (err.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('[CRM deal PATCH]', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { session, tenantId } = await requireTenant();
    try { await ensureTenantSchema(); } catch { /* non-fatal */ }

    const id = parseInt(params.id, 10);
    const deal = await dealService.getById(tenantId, id);

    await dealService.delete(tenantId, id);

    logCrmActivity(session, 'deal.delete', 'deal', id, deal?.title);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    if (err.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('[CRM deal DELETE]', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
