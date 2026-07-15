import { NextRequest, NextResponse } from 'next/server';
import { requireTenant } from '@/packages/auth/src';
import { supplierService, createSupplierSchema } from '@/packages/crm/src';
import { ensureTenantSchema } from '@/packages/database/src';

export async function GET() {
  try {
    const { session, tenantId } = await requireTenant();
    try { await ensureTenantSchema(); } catch { /* non-fatal */ }

    const fournisseurs = await supplierService.list(tenantId);
    return NextResponse.json({ fournisseurs });
  } catch (err: any) {
    if (err.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('[CRM fournisseurs GET]', err);
    return NextResponse.json({ fournisseurs: [] });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { session, tenantId } = await requireTenant();
    try { await ensureTenantSchema(); } catch { /* non-fatal */ }

    const body = await req.json();
    const parsed = createSupplierSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Validation failed', details: parsed.error.flatten() }, { status: 400 });
    }

    const fournisseur = await supplierService.create(tenantId, parsed.data);
    return NextResponse.json({ fournisseur }, { status: 201 });
  } catch (err: any) {
    if (err.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('[CRM fournisseurs POST]', err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
