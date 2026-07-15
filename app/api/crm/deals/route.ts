import { NextRequest, NextResponse } from 'next/server';
import { requireTenant } from '@/packages/auth/src';
import { dealService, createDealSchema } from '@/packages/crm/src';
import { ensureTenantSchema } from '@/packages/database/src';
import { logCrmActivity } from '@/utils/crm-log';

export async function GET(req: NextRequest) {
  try {
    const { session, tenantId } = await requireTenant();
    try { await ensureTenantSchema(); } catch { /* non-fatal */ }

    const { searchParams } = new URL(req.url);
    const stageId = searchParams.get('stage_id') ? Number(searchParams.get('stage_id')) : undefined;
    const deals = await dealService.list(tenantId, stageId);
    return NextResponse.json({ deals });
  } catch (err: any) {
    if (err.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('[CRM deals GET]', err);
    return NextResponse.json({ deals: [] });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { session, tenantId } = await requireTenant();
    try { await ensureTenantSchema(); } catch { /* non-fatal */ }

    const body = await req.json();
    const parsed = createDealSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Validation failed', details: parsed.error.flatten() }, { status: 400 });
    }

    const deal = await dealService.create(tenantId, parsed.data);

    logCrmActivity(session, 'deal.create', 'deal', deal.id, deal.title);
    return NextResponse.json({ deal }, { status: 201 });
  } catch (err: any) {
    if (err.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('[CRM deals POST]', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
