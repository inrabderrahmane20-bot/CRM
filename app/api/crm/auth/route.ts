import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../auth/[...nextauth]/authOptions';

type SessionUser = { isAdmin?: boolean; adminRole?: string | null };

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const user = session?.user as SessionUser | undefined;

  if (!user?.isAdmin) {
    return NextResponse.json({ ok: false }, { status: 403 });
  }

  // dashboard_only admins cannot access the CRM at all
  if (user.adminRole === 'dashboard_only') {
    return NextResponse.json({ ok: false }, { status: 403 });
  }

  // Any other authenticated admin (super_admin, admin, or legacy null) passes.
  // The URL token is kept for backward-compatible external deep-links.
  const { token } = await req.json().catch(() => ({ token: null }));
  const expected = process.env.CRM_SECRET_TOKEN;
  if (token && expected && token === expected) {
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ ok: true });
}
