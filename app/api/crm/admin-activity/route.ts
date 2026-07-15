import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../auth/[...nextauth]/authOptions';
import { queryRows } from '../../../../utils/db';
import { ensureCrmSchema } from '../schema';

type SessionUser = { isAdmin?: boolean; adminRole?: string | null };

function isSuperAdmin(user: SessionUser | undefined): boolean {
  if (!user?.isAdmin) return false;
  // null/undefined adminRole = legacy admin bootstrapped before roles existed → treat as super_admin
  return !user.adminRole || user.adminRole === 'super_admin';
}

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!isSuperAdmin(session?.user as SessionUser)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  await ensureCrmSchema();

  const { searchParams } = new URL(req.url);
  const limit = Math.min(parseInt(searchParams.get('limit') || '100', 10), 500);
  const adminId = searchParams.get('admin_id');

  let sql = `SELECT * FROM crm_admin_activity WHERE 1=1`;
  const params: unknown[] = [];

  if (adminId) {
    sql += ` AND admin_id = ?`;
    params.push(Number(adminId));
  }

  sql += ` ORDER BY created_at DESC LIMIT ?`;
  params.push(limit);

  const activities = await queryRows(sql, params);
  return NextResponse.json({ activities });
}
