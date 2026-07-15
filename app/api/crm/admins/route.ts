import { NextRequest, NextResponse } from 'next/server';
import { requireTenant, isSuperAdmin } from '@/packages/auth/src';
import { ensureTenantSchema, userRepo } from '@/packages/database/src';
import bcrypt from 'bcryptjs';

export async function GET() {
  try {
    const { session, tenantId } = await requireTenant();
    if (!isSuperAdmin(session)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    try { await ensureTenantSchema(); } catch { /* non-fatal */ }

    const admins = await userRepo.listAdmins(tenantId);
    return NextResponse.json({ admins });
  } catch (err: any) {
    if (err.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('[CRM admins GET]', err);
    return NextResponse.json({ admins: [] });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { session, tenantId } = await requireTenant();
    if (!isSuperAdmin(session)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    try { await ensureTenantSchema(); } catch { /* non-fatal */ }

    const body = await req.json();
    const { email, password, name, admin_role = 'admin' } = body;

    if (!email?.trim()) return NextResponse.json({ error: 'Email required' }, { status: 400 });
    if (!password || password.length < 6) return NextResponse.json({ error: 'Password must be at least 6 characters' }, { status: 400 });
    if (!['admin', 'super_admin', 'dashboard_only'].includes(admin_role)) {
      return NextResponse.json({ error: 'Invalid role' }, { status: 400 });
    }

    const existing = await userRepo.getAdminByEmail(email.trim().toLowerCase());
    if (existing) return NextResponse.json({ error: 'Email already exists' }, { status: 409 });

    const hashedPassword = await bcrypt.hash(password, 12);
    const admin = await userRepo.createAdmin(tenantId, email.trim().toLowerCase(), hashedPassword, name?.trim() || null, admin_role);

    return NextResponse.json({ admin }, { status: 201 });
  } catch (err: any) {
    if (err.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('[CRM admins POST]', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
