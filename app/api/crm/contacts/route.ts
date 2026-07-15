import { NextRequest, NextResponse } from 'next/server';
import { requireTenant } from '@/packages/auth/src';
import { contactService, createContactSchema } from '@/packages/crm/src';
import { ensureTenantSchema } from '@/packages/database/src';
import { logCrmActivity } from '@/utils/crm-log';

export async function GET(req: NextRequest) {
  try {
    const { session, tenantId } = await requireTenant();
    try { await ensureTenantSchema(); } catch { /* non-fatal */ }

    const { searchParams } = new URL(req.url);
    const contacts = await contactService.list(tenantId, {
      search: searchParams.get('search') || undefined,
      source: searchParams.get('source') || undefined,
      vipOnly: searchParams.get('vip') === '1',
    });
    return NextResponse.json({ contacts });
  } catch (err: any) {
    if (err.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('[CRM contacts GET]', err);
    return NextResponse.json({ contacts: [] });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { session, tenantId } = await requireTenant();
    try { await ensureTenantSchema(); } catch { /* non-fatal */ }

    const body = await req.json();
    const parsed = createContactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Validation failed', details: parsed.error.flatten() }, { status: 400 });
    }

    const contact = await contactService.create(tenantId, parsed.data);

    logCrmActivity(session, 'contact.create', 'contact', contact.id, contact.fullName || contact.email);

    return NextResponse.json({ contact }, { status: 201 });
  } catch (err: any) {
    if (err.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('[CRM contacts POST]', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
