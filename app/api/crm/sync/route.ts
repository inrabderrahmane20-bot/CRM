import { NextRequest, NextResponse } from 'next/server';
import { requireTenant } from '@/packages/auth/src';
import { syncService } from '@/packages/crm/src';
import { ensureCrmSchema } from '@/packages/database/src';
import { INTEGRATIONS } from '@/lib/config';

export async function POST(req: NextRequest) {
  try {
    const { tenantId } = await requireTenant();

    if (!INTEGRATIONS.bookingSync) {
      return NextResponse.json({ created: 0, skipped: 0, total: 0, disabled: true });
    }

    try { await ensureCrmSchema(); } catch { /* non-fatal */ }

    const result = await syncService.syncBookings(tenantId);
    return NextResponse.json(result);
  } catch (err: any) {
    if (err.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('[CRM sync]', err);
    return NextResponse.json({ error: 'Sync failed' }, { status: 500 });
  }
}
