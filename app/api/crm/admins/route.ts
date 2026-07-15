import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../auth/[...nextauth]/authOptions';
import { query, queryRows } from '../../../../utils/db';
import { ensureCrmSchema } from '../schema';
import bcrypt from 'bcryptjs';

type SessionUser = { isAdmin?: boolean; adminRole?: string | null };

function isSuperAdmin(user: SessionUser | undefined): boolean {
  if (!user?.isAdmin) return false;
  return !user.adminRole || user.adminRole === 'super_admin';
}

export async function GET(_req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!isSuperAdmin(session?.user as SessionUser)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  await ensureCrmSchema();

  const admins = await queryRows<Record<string, unknown>>(
    `SELECT id, email, name, admin_role, created_at FROM users WHERE is_admin = 1 ORDER BY created_at ASC`
  );
  return NextResponse.json({ admins });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!isSuperAdmin(session?.user as SessionUser)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  await ensureCrmSchema();

  const body = await req.json();
  const { email, password, name, admin_role = 'admin' } = body;

  if (!email?.trim()) return NextResponse.json({ error: 'email required' }, { status: 400 });
  if (!password || password.length < 6) return NextResponse.json({ error: 'password must be at least 6 characters' }, { status: 400 });
  if (!['admin', 'super_admin', 'dashboard_only'].includes(admin_role)) return NextResponse.json({ error: 'invalid role' }, { status: 400 });

  const normalized = email.trim().toLowerCase();
  const existing = await queryRows('SELECT id FROM users WHERE LOWER(email) = ?', [normalized]);
  if (existing.length > 0) return NextResponse.json({ error: 'Email already in use' }, { status: 409 });

  const hash = await bcrypt.hash(password, 12);
  await query(
    `INSERT INTO users (email, password, name, is_admin, is_vip, admin_role) VALUES (?, ?, ?, 1, 0, ?)`,
    [normalized, hash, name?.trim() || null, admin_role]
  );

  const rows = await queryRows<Record<string, unknown>>(
    'SELECT id, email, name, admin_role, created_at FROM users WHERE id = LAST_INSERT_ID()'
  );
  return NextResponse.json({ admin: rows[0] ?? null }, { status: 201 });
}
