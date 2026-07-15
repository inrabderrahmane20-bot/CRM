import { NextRequest, NextResponse } from 'next/server';
// Auth-checked route: reads request headers, so it must never be statically rendered.
export const dynamic = 'force-dynamic';
import { query, queryRows, withTransaction } from '@/utils/db';
import { logCrmActivity } from '@/utils/crm-log';
import { ensurePtnSchema, nextPrefixedId } from '../schema';
import { getAdmin, str, bit } from '../_guard';

type Row = Record<string, unknown>;
const decorate = (r: Row): Row => ({ ...r, whatsapp: Number(r.whatsapp) === 1, contact_principal: Number(r.contact_principal) === 1 });

export async function GET(req: NextRequest) {
  try {
    if (!(await getAdmin())) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    try { await ensurePtnSchema(); } catch { /* non-fatal */ }

    const partenaireId = req.nextUrl.searchParams.get('partenaire_id');
    const rows = partenaireId
      ? await queryRows<Row>(
          `SELECT c.*, p.nom_commercial AS partenaire_nom FROM ptn_contacts c
           LEFT JOIN ptn_partenaires p ON p.id = c.partenaire_id
           WHERE c.partenaire_id = ? ORDER BY c.contact_principal DESC, c.nom ASC`, [partenaireId])
      : await queryRows<Row>(
          `SELECT c.*, p.nom_commercial AS partenaire_nom FROM ptn_contacts c
           LEFT JOIN ptn_partenaires p ON p.id = c.partenaire_id
           ORDER BY c.contact_principal DESC, c.nom ASC LIMIT 1000`);
    return NextResponse.json({ contacts: rows.map(decorate) });
  } catch (err) {
    console.error('[PTN contacts GET]', err);
    return NextResponse.json({ contacts: [] });
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await getAdmin();
    if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    try { await ensurePtnSchema(); } catch { /* non-fatal */ }

    const b = await req.json();
    if (!str(b.partenaire_id)) return NextResponse.json({ error: 'Le partenaire est requis.' }, { status: 400 });
    if (!str(b.nom)) return NextResponse.json({ error: 'Le nom est requis.' }, { status: 400 });

    const id = await withTransaction(async (conn) => {
      const newId = await nextPrefixedId('ptn_contacts', 'CON', conn);
      // Only one primary contact per partner.
      if (bit(b.contact_principal) === 1) {
        await conn.query('UPDATE ptn_contacts SET contact_principal = 0 WHERE partenaire_id = ?', [str(b.partenaire_id)]);
      }
      await conn.query(
        `INSERT INTO ptn_contacts (id, partenaire_id, nom, fonction, telephone, whatsapp, email, langues, contact_principal, notes)
         VALUES (?,?,?,?,?,?,?,?,?,?)`,
        [newId, str(b.partenaire_id), str(b.nom), str(b.fonction), str(b.telephone), bit(b.whatsapp), str(b.email), str(b.langues), bit(b.contact_principal), str(b.notes)]
      );
      return newId;
    });

    const rows = await queryRows<Row>('SELECT * FROM ptn_contacts WHERE id = ?', [id]);
    logCrmActivity(admin, 'create', 'ptn_contact', id, str(b.nom));
    return NextResponse.json({ contact: rows[0] ? decorate(rows[0]) : null }, { status: 201 });
  } catch (err) {
    console.error('[PTN contacts POST]', err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
