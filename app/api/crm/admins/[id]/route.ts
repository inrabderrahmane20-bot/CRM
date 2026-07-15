import { NextRequest, NextResponse } from 'next/server';
import { requireTenant, isSuperAdmin } from '@/packages/auth/src';
import { ensureTenantSchema, userRepo } from '@/packages/database/src';
import bcrypt from 'bcryptjs';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { session, tenantId } = await requireTenant();
    if (!isSuperAdmin(session)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    try { await ensureTenantSchema(); } catch { /* non-fatal */ }

    const id = parseInt(params.id, 10);
    const body = await req.json();
    const { email, name, password, admin_role } = body;

    const fields: { email?: string; name?: string; password?: string; adminRole?: string } = {};
    if (email) {
      const existing = await userRepo.getAdminByEmail(email.trim().toLowerCase());
      if (existing && Number(existing.id) !== id) {
        return NextResponse.json({ error: 'Email already exists' }, { status: 409 });
      }
      fields.email = email.trim().toLowerCase();
    }
    if (name !== undefined) fields.name = name?.trim() || null;
    if (password && password.length >= 6) fields.password = await bcrypt.hash(password, 12);
    if (admin_role) fields.adminRole = admin_role;

    const admin = await userRepo.updateAdmin(tenantId, id, fields);
    return NextResponse.json({ admin });
  } catch (err: any) {
    if (err.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('[CRM admin PATCH]', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { session, tenantId } = await requireTenant();
    if (!isSuperAdmin(session)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    try { await ensureTenantSchema(); } catch { /* non-fatal */ }

    const id = parseInt(params.id, 10);

    if (String(id) === session.id) {
      return NextResponse.json({ error: 'Cannot demote yourself' }, { status: 400 });
    }

    await userRepo.demoteAdmin(tenantId, id);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    if (err.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('[CRM admin DELETE]', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
