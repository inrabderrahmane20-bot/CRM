import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { userRepo, ensureTenantSchema, ensureDbSchema } from '@/packages/database/src';

export const dynamic = 'force-dynamic';

async function upsertAdmin(email: string, password: string, name: string) {
  await ensureDbSchema();
  await ensureTenantSchema();
  const hashedPassword = await bcrypt.hash(password, 12);
  const existing = await userRepo.getAdminByEmail(email.toLowerCase());
  if (existing) {
    const { query } = await import('@crm/database');
    await query(
      "UPDATE users SET password = ?, is_admin = 1, is_vip = 1, name = ?, admin_role = 'super_admin' WHERE id = ?",
      [hashedPassword, name, existing.id]
    );
  } else {
    await userRepo.createAdmin(1, email.toLowerCase(), hashedPassword, name, 'super_admin');
  }
  return userRepo.getAdminByEmail(email.toLowerCase());
}

export async function GET(req: Request) {
  const token = process.env.ADMIN_BOOTSTRAP_TOKEN;
  if (!token) return NextResponse.json({ error: 'Not configured' }, { status: 404 });

  const { searchParams } = new URL(req.url);
  if (searchParams.get('token') !== token) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const email = (process.env.SEED_ADMIN_EMAIL || '').trim();
  const password = process.env.SEED_ADMIN_PASSWORD || '';
  const name = (process.env.SEED_ADMIN_NAME || 'Super Admin').trim();

  if (!email || !password) {
    return NextResponse.json({ error: 'Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD, or use POST with a JSON body.' }, { status: 400 });
  }
  if (password.length < 8) {
    return NextResponse.json({ error: 'SEED_ADMIN_PASSWORD must be at least 8 characters' }, { status: 400 });
  }

  try {
    const user = await upsertAdmin(email, password, name);
    return NextResponse.json({ success: true, user });
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const token = process.env.ADMIN_BOOTSTRAP_TOKEN;
  if (!token) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const auth = req.headers.get('authorization') || '';
  const provided = auth.startsWith('Bearer ') ? auth.slice('Bearer '.length) : '';
  if (provided !== token) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: unknown;
  try { body = await req.json(); } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = (body ?? {}) as { email?: unknown; password?: unknown; name?: unknown };
  const email = typeof parsed.email === 'string' ? parsed.email.trim() : '';
  const password = typeof parsed.password === 'string' ? parsed.password : '';
  const name = typeof parsed.name === 'string' ? parsed.name.trim() : 'Super Admin';

  if (!email || !password) return NextResponse.json({ error: 'Missing email or password' }, { status: 400 });
  if (password.length < 8) return NextResponse.json({ error: 'password must be at least 8 characters' }, { status: 400 });

  try {
    const user = await upsertAdmin(email, password, name);
    return NextResponse.json({ user });
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Failed to create admin' }, { status: 500 });
  }
}
