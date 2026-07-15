import { NextRequest, NextResponse } from 'next/server';
// Auth-checked route: reads request headers, so it must never be statically rendered.
export const dynamic = 'force-dynamic';
import { query, queryRows } from '@/utils/db';
import { logCrmActivity } from '@/utils/crm-log';
import { computeMarge } from '@/lib/partenaires';
import { ensurePtnSchema } from '../schema';
import { getAdmin, str, num, dateOnly } from '../_guard';

type Row = Record<string, unknown>;
const decorate = (r: Row): Row => ({ ...r, ...computeMarge(r.prix_achat, r.prix_vente) });

export async function GET(req: NextRequest) {
  try {
    if (!(await getAdmin())) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    try { await ensurePtnSchema(); } catch { /* non-fatal */ }

    const sp = req.nextUrl.searchParams;
    const where: string[] = [];
    const params: unknown[] = [];
    const partenaireId = sp.get('partenaire_id');
    if (partenaireId) { where.push('c.partenaire_id = ?'); params.push(partenaireId); }
    const statut = sp.get('statut_paiement');
    if (statut) { where.push('c.statut_paiement = ?'); params.push(statut); }
    const from = dateOnly(sp.get('from'));
    if (from) { where.push('c.date >= ?'); params.push(from); }
    const to = dateOnly(sp.get('to'));
    if (to) { where.push('c.date <= ?'); params.push(to); }

    const rows = await queryRows<Row>(
      `SELECT c.*, p.nom_commercial AS partenaire_nom FROM ptn_commissions c
       LEFT JOIN ptn_partenaires p ON p.id = c.partenaire_id
       ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
       ORDER BY c.date DESC, c.id DESC LIMIT 2000`,
      params
    );
    return NextResponse.json({ commissions: rows.map(decorate) });
  } catch (err) {
    console.error('[PTN commissions GET]', err);
    return NextResponse.json({ commissions: [] });
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await getAdmin();
    if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    try { await ensurePtnSchema(); } catch { /* non-fatal */ }

    const b = await req.json();
    if (!str(b.partenaire_id)) return NextResponse.json({ error: 'Le partenaire est requis.' }, { status: 400 });

    const result = await query(
      `INSERT INTO ptn_commissions (date, partenaire_id, service, prix_achat, prix_vente, statut_paiement)
       VALUES (?,?,?,?,?,?)`,
      [dateOnly(b.date) || new Date().toISOString().slice(0, 10), str(b.partenaire_id), str(b.service), num(b.prix_achat), num(b.prix_vente), str(b.statut_paiement) || 'Dû']
    ) as { insertId: number | bigint };

    const rows = await queryRows<Row>('SELECT * FROM ptn_commissions WHERE id = ?', [Number(result.insertId)]);
    logCrmActivity(admin, 'create', 'ptn_commission', String(result.insertId), str(b.service));
    return NextResponse.json({ commission: rows[0] ? decorate(rows[0]) : null }, { status: 201 });
  } catch (err) {
    console.error('[PTN commissions POST]', err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
