import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../../auth/[...nextauth]/authOptions';
import { query, queryOne } from '../../../../../utils/db';
import { ensureCrmSchema } from '../../schema';
import bcrypt from 'bcryptjs';

type SessionUser = { isAdmin?: boolean; adminRole?: string | null; id?: string };

function isSuperAdmin(user: SessionUser | undefined): boolean {
  if (!user?.isAdmin) return false;
  return !user.adminRole || user.adminRole === 'super_admin';
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!isSuperAdmin(session?.user as SessionUser)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  await ensureCrmSchema();

  const targetId = parseInt(params.id, 10);
  const body = await req.json();
  const { email, password, name, admin_role } = body;

  const target = await queryOne<{ id: number; email: string; admin_role: string | null }>(
    'SELECT id, email, admin_role FROM users WHERE id = ? AND is_admin = 1', [targetId]
  );
  if (!target) return NextResponse.json({ error: 'Admin not found' }, { status: 404 });

  const sets: string[] = [];
  const vals: unknown[] = [];

  if (email) {
    const normalized = email.trim().toLowerCase();
    const dup = await queryOne<{ id: number }>('SELECT id FROM users WHERE LOWER(email) = ? AND id != ?', [normalized, targetId]);
    if (dup) return NextResponse.json({ error: 'Email already in use' }, { status: 409 });
    sets.push('email = ?'); vals.push(normalized);
  }
  if (name !== undefined) { sets.push('name = ?'); vals.push(name?.trim() || null); }
  if (password) {
    if (password.length < 6) return NextResponse.json({ error: 'password must be at least 6 characters' }, { status: 400 });
    const hash = await bcrypt.hash(password, 12);
    sets.push('password = ?'); vals.push(hash);
  }
  if (admin_role) {
    if (!['admin', 'super_admin', 'dashboard_only'].includes(admin_role)) return NextResponse.json({ error: 'invalid role' }, { status: 400 });
    sets.push('admin_role = ?'); vals.push(admin_role);
  }

  if (sets.length === 0) return NextResponse.json({ error: 'Nothing to update' }, { status: 400 });

  vals.push(targetId);
  await query(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`, vals);

  const updated = await queryOne<Record<string, unknown>>(
    'SELECT id, email, name, admin_role, created_at FROM users WHERE id = ?', [targetId]
  );
  return NextResponse.json({ admin: updated });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!isSuperAdmin(session?.user as SessionUser)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  await ensureCrmSchema();

  const currentId = (session?.user as SessionUser)?.id;
  const targetId = parseInt(params.id, 10);

  if (currentId && String(targetId) === String(currentId)) {
    return NextResponse.json({ error: 'Cannot delete your own account' }, { status: 400 });
  }

  const target = await queryOne<{ id: number; admin_role: string | null }>(
    'SELECT id, admin_role FROM users WHERE id = ? AND is_admin = 1', [targetId]
  );
  if (!target) return NextResponse.json({ error: 'Admin not found' }, { status: 404 });

  await query('UPDATE users SET is_admin = 0, admin_role = NULL WHERE id = ?', [targetId]);
  return NextResponse.json({ success: true });
}
