import { NextResponse } from 'next/server';
import { requireTenant } from '@/packages/auth/src';
import { analyticsService } from '@/packages/crm/src';
import { ensureTenantSchema } from '@/packages/database/src';

export async function GET() {
  try {
    const { session, tenantId } = await requireTenant();
    try { await ensureTenantSchema(); } catch { /* non-fatal */ }

    const analytics = await analyticsService.getDashboard(tenantId);
    return NextResponse.json(analytics);
  } catch (err: any) {
    if (err.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('[CRM analytics GET]', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
