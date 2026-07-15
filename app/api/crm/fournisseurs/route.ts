import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../auth/[...nextauth]/authOptions';
import { query, queryRows } from '../../../../utils/db';
import { ensureCrmSchema } from '../schema';

type SessionUser = { isAdmin?: boolean };

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!(session?.user as SessionUser)?.isAdmin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    try { await ensureCrmSchema(); } catch { /* non-fatal */ }

    const fournisseurs = await queryRows(
      `SELECT * FROM crm_fournisseurs ORDER BY name ASC LIMIT 500`
    );
    return NextResponse.json({ fournisseurs });
  } catch (err) {
    console.error('[CRM fournisseurs GET]', err);
    return NextResponse.json({ fournisseurs: [] });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!(session?.user as SessionUser)?.isAdmin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    try { await ensureCrmSchema(); } catch { /* non-fatal */ }

    const body = await req.json();
    const { name, contact_name, email, phone, address, city, category, notes, status = 'active' } = body;

    if (!name?.trim()) return NextResponse.json({ error: 'Le nom est requis.' }, { status: 400 });

    const result = await query(
      `INSERT INTO crm_fournisseurs (name, contact_name, email, phone, address, city, category, notes, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        name.trim(),
        contact_name?.trim() || null,
        email?.trim() || null,
        phone?.trim() || null,
        address?.trim() || null,
        city?.trim() || null,
        category?.trim() || null,
        notes?.trim() || null,
        status,
      ]
    ) as { insertId: number };

    const rows = await queryRows<Record<string, unknown>>(
      'SELECT * FROM crm_fournisseurs WHERE id = ?', [Number(result?.insertId)]
    );
    return NextResponse.json({ fournisseur: rows[0] ?? null }, { status: 201 });
  } catch (err) {
    console.error('[CRM fournisseurs POST]', err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
