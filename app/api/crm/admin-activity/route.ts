import { NextRequest, NextResponse } from 'next/server';
import { requireTenant, isSuperAdmin } from '@/packages/auth/src';
import { ensureTenantSchema, auditRepo } from '@/packages/database/src';

export async function GET(req: NextRequest) {
  try {
    const { session, tenantId } = await requireTenant();
    if (!isSuperAdmin(session)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    try { await ensureTenantSchema(); } catch { /* non-fatal */ }

    const { searchParams } = new URL(req.url);
    const limit = Math.min(parseInt(searchParams.get('limit') || '100', 10), 500);
    const adminId = searchParams.get('admin_id') ? Number(searchParams.get('admin_id')) : undefined;

    const logs = await auditRepo.getAuditLog(tenantId, limit, adminId);
    return NextResponse.json({ logs });
  } catch (err: any) {
    if (err.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('[CRM admin-activity GET]', err);
    return NextResponse.json({ logs: [] });
  }
}
