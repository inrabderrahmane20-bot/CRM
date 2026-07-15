import { NextRequest, NextResponse } from 'next/server';
// Auth-checked route: reads request headers, so it must never be statically rendered.
export const dynamic = 'force-dynamic';
import { query, queryRows } from '@/utils/db';
import { logCrmActivity } from '@/utils/crm-log';
import { ensurePtnSchema } from '../schema';
import { getAdmin, str, dateOnly } from '../_guard';

type Row = Record<string, unknown>;

export async function GET(req: NextRequest) {
  try {
    if (!(await getAdmin())) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    try { await ensurePtnSchema(); } catch { /* non-fatal */ }

    const sp = req.nextUrl.searchParams;
    const where: string[] = [];
    const params: unknown[] = [];
    const partenaireId = sp.get('partenaire_id');
    if (partenaireId) { where.push('s.partenaire_id = ?'); params.push(partenaireId); }
    const resp = sp.get('responsable');
    if (resp) { where.push('s.responsable_emc = ?'); params.push(resp); }

    const rows = await queryRows<Row>(
      `SELECT s.*, p.nom_commercial AS partenaire_nom FROM ptn_suivi_commercial s
       LEFT JOIN ptn_partenaires p ON p.id = s.partenaire_id
       ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
       ORDER BY s.date_action DESC, s.id DESC LIMIT 2000`,
      params
    );
    return NextResponse.json({ suivi: rows });
  } catch (err) {
    console.error('[PTN suivi GET]', err);
    return NextResponse.json({ suivi: [] });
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
      `INSERT INTO ptn_suivi_commercial (date_action, partenaire_id, type_interaction, compte_rendu, responsable_emc, date_relance)
       VALUES (?,?,?,?,?,?)`,
      [dateOnly(b.date_action) || new Date().toISOString().slice(0, 10), str(b.partenaire_id), str(b.type_interaction), str(b.compte_rendu), str(b.responsable_emc), dateOnly(b.date_relance)]
    ) as { insertId: number | bigint };

    const rows = await queryRows<Row>('SELECT * FROM ptn_suivi_commercial WHERE id = ?', [Number(result.insertId)]);
    logCrmActivity(admin, 'create', 'ptn_suivi', String(result.insertId), str(b.type_interaction));
    return NextResponse.json({ suivi: rows[0] ?? null }, { status: 201 });
  } catch (err) {
    console.error('[PTN suivi POST]', err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
