import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions, setRevokedAt } from '../../auth/[...nextauth]/authOptions';

type SessionUser = { isAdmin?: boolean; adminRole?: string | null };

function isSuperAdmin(user: SessionUser | undefined): boolean {
  if (!user?.isAdmin) return false;
  return !user.adminRole || user.adminRole === 'super_admin';
}

export async function POST() {
  const session = await getServerSession(authOptions);
  if (!isSuperAdmin(session?.user as SessionUser)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const now = Date.now();
  // Update in-process memory immediately (no DB — avoids circuit breaker)
  setRevokedAt(now);

  return NextResponse.json({ ok: true, revoked_at: now });
}
