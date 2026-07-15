import { NextRequest, NextResponse } from 'next/server';
import { requireTenant } from '@/packages/auth/src';
import { supplierService, updateSupplierSchema } from '@/packages/crm/src';
import { ensureTenantSchema } from '@/packages/database/src';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { session, tenantId } = await requireTenant();
    try { await ensureTenantSchema(); } catch { /* non-fatal */ }

    const id = parseInt(params.id, 10);
    const body = await req.json();
    const parsed = updateSupplierSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Validation failed', details: parsed.error.flatten() }, { status: 400 });
    }

    const fournisseur = await supplierService.update(tenantId, id, parsed.data);
    if (!fournisseur) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json({ fournisseur });
  } catch (err: any) {
    if (err.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('[CRM fournisseur PATCH]', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { session, tenantId } = await requireTenant();
    try { await ensureTenantSchema(); } catch { /* non-fatal */ }

    const id = parseInt(params.id, 10);
    await supplierService.delete(tenantId, id);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    if (err.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('[CRM fournisseur DELETE]', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
