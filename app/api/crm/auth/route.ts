import { NextRequest, NextResponse } from 'next/server';
import { requireTenant } from '@/packages/auth/src';

export async function POST(req: NextRequest) {
  const { session } = await requireTenant();

  if (session.adminRole === 'dashboard_only') {
    return NextResponse.json({ ok: false }, { status: 403 });
  }

  const { token } = await req.json().catch(() => ({ token: null }));
  const expected = process.env.CRM_SECRET_TOKEN;
  if (token && expected && token === expected) {
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ ok: true });
}
