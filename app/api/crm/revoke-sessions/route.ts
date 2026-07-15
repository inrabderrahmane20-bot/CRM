import { NextResponse } from 'next/server';
import { requireTenant, isSuperAdmin, setRevokedAt } from '@/packages/auth/src';

export async function POST() {
  try {
    const { session } = await requireTenant();
    if (!isSuperAdmin(session)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    setRevokedAt(Date.now());
    return NextResponse.json({ ok: true });
  } catch (err: any) {
    if (err.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('[CRM revoke-sessions]', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
