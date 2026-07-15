import { NextResponse } from 'next/server';
import { requireTenant } from '@/packages/auth/src';
import { dealService } from '@/packages/crm/src';
import { ensureTenantSchema } from '@/packages/database/src';

export async function GET() {
  try {
    const { session, tenantId } = await requireTenant();
    try { await ensureTenantSchema(); } catch { /* non-fatal */ }

    const stages = await dealService.getStages(tenantId);
    return NextResponse.json({ stages });
  } catch (err: any) {
    if (err.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('[CRM stages GET]', err);
    return NextResponse.json({ stages: [] });
  }
}
