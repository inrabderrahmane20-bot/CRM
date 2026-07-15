import { NextRequest, NextResponse } from 'next/server';
import { query, queryRows, queryOne } from '../../../../utils/db';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../auth/[...nextauth]/authOptions';
import { INTEGRATIONS } from '../../../../lib/config';

// Optional integration: partner-application management.
// Self-contained — owns its own `partner_requests` table. Disabled by default;
// set CRM_ENABLE_PARTNERS=true to activate. The public POST (form submissions)
// is also gated so the endpoint stays inert until the host opts in.

type SessionUser = { isAdmin?: boolean };

async function ensureTable() {
  await query(`
    CREATE TABLE IF NOT EXISTS partner_requests (
      id INT AUTO_INCREMENT PRIMARY KEY,
      business_name VARCHAR(255) NOT NULL,
      activity_type VARCHAR(255) NOT NULL,
      description TEXT,
      city VARCHAR(100),
      phone VARCHAR(50) NOT NULL,
      email VARCHAR(255) NOT NULL,
      social_media VARCHAR(255),
      manager_name VARCHAR(255) NOT NULL,
      availability TEXT,
      status VARCHAR(50) DEFAULT 'pending',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY unique_partner_email (email)
    )
  `);

  // Migrate legacy installs that predate the current columns. CREATE TABLE IF NOT
  // EXISTS is a no-op on an existing table, so add any missing columns and relax the
  // old NOT NULL columns we no longer write — otherwise inserts fail with a 500.
  const migrations = [
    `ALTER TABLE partner_requests ADD COLUMN IF NOT EXISTS business_name VARCHAR(255) NULL`,
    `ALTER TABLE partner_requests ADD COLUMN IF NOT EXISTS activity_type VARCHAR(255) NULL`,
    `ALTER TABLE partner_requests ADD COLUMN IF NOT EXISTS description TEXT NULL`,
    `ALTER TABLE partner_requests ADD COLUMN IF NOT EXISTS city VARCHAR(100) NULL`,
    `ALTER TABLE partner_requests ADD COLUMN IF NOT EXISTS social_media VARCHAR(255) NULL`,
    `ALTER TABLE partner_requests ADD COLUMN IF NOT EXISTS manager_name VARCHAR(255) NULL`,
    `ALTER TABLE partner_requests ADD COLUMN IF NOT EXISTS availability TEXT NULL`,
    `ALTER TABLE partner_requests ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'pending'`,
    `ALTER TABLE partner_requests MODIFY first_name VARCHAR(100) NULL`,
    `ALTER TABLE partner_requests MODIFY last_name VARCHAR(100) NULL`,
    `ALTER TABLE partner_requests MODIFY company_name VARCHAR(255) NULL`,
  ];
  for (const sql of migrations) {
    try { await query(sql); } catch { /* best-effort — column may already match */ }
  }
}

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!(session?.user as SessionUser | undefined)?.isAdmin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  if (!INTEGRATIONS.partners) {
    return NextResponse.json({ partners: [], disabled: true }, { status: 200 });
  }
  try {
    await ensureTable();
    const partners = await queryRows<Record<string, unknown>>(
      `SELECT * FROM partner_requests ORDER BY created_at DESC LIMIT 200`
    );
    return NextResponse.json({ partners }, { status: 200 });
  } catch (error) {
    console.error('[integrations/partners GET]', error);
    return NextResponse.json({ partners: [] }, { status: 200 });
  }
}

export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!(session?.user as SessionUser | undefined)?.isAdmin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  if (!INTEGRATIONS.partners) {
    return NextResponse.json({ error: 'integration_disabled' }, { status: 404 });
  }
  try {
    const { id, status } = await req.json();
    if (!id || !status) return NextResponse.json({ error: 'missing_fields' }, { status: 400 });
    const allowed = ['pending', 'accepted', 'called', 'declined', 'archived'];
    if (!allowed.includes(status)) return NextResponse.json({ error: 'invalid_status' }, { status: 400 });
    await ensureTable();
    await query('UPDATE partner_requests SET status = ? WHERE id = ?', [status, id]);
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error('[integrations/partners PATCH]', error);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }
}

// Public submission endpoint (used by an external "become a partner" form).
export async function POST(req: NextRequest) {
  if (!INTEGRATIONS.partners) {
    return NextResponse.json({ error: 'integration_disabled' }, { status: 404 });
  }
  try {
    const body = await req.json();
    const {
      business_name, activity_type, description, city,
      phone, email, social_media, manager_name, availability,
    } = body;

    if (!business_name?.trim() || !activity_type?.trim() || !phone?.trim() || !email?.trim() || !manager_name?.trim()) {
      return NextResponse.json({ error: 'missing_fields' }, { status: 400 });
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      return NextResponse.json({ error: 'invalid_email' }, { status: 400 });
    }

    await ensureTable();
    const existing = await queryOne<{ id: number }>(
      'SELECT id FROM partner_requests WHERE email = ?', [email.toLowerCase().trim()]
    );
    if (existing) return NextResponse.json({ error: 'already_submitted' }, { status: 409 });

    await query(
      `INSERT INTO partner_requests
        (business_name, activity_type, description, city, phone, email, social_media, manager_name, availability)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        business_name.trim(), activity_type.trim(), description?.trim() || null, city?.trim() || null,
        phone.trim(), email.toLowerCase().trim(), social_media?.trim() || null,
        manager_name.trim(), availability?.trim() || null,
      ]
    );
    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error: unknown) {
    console.error('[integrations/partners POST]', error);
    const msg = error instanceof Error ? error.message : '';
    if (msg.includes('Duplicate entry') || msg.includes('unique_partner_email')) {
      return NextResponse.json({ error: 'already_submitted' }, { status: 409 });
    }
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!(session?.user as SessionUser | undefined)?.isAdmin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  if (!INTEGRATIONS.partners) {
    return NextResponse.json({ error: 'integration_disabled' }, { status: 404 });
  }
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'missing_id' }, { status: 400 });
    await ensureTable();
    await query('DELETE FROM partner_requests WHERE id = ?', [id]);
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error('[integrations/partners DELETE]', error);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }
}
