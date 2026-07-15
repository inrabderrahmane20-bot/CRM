import { NextRequest, NextResponse } from 'next/server';
// Auth-checked route: reads request headers, so it must never be statically rendered.
export const dynamic = 'force-dynamic';
import { query, queryRows, queryOne } from '@/utils/db';
import { logCrmActivity } from '@/utils/crm-log';
import { computeCommission, PTN_CATEGORIES } from '@/lib/partenaires';
import { ensurePtnSchema } from '../schema';
import { getAdmin, str, num } from '../_guard';

type Row = Record<string, unknown>;
const decorate = (r: Row): Row => ({
  ...r,
  attributs: typeof r.attributs === 'string' && r.attributs ? safeJson(r.attributs) : (r.attributs ?? {}),
  commission: computeCommission(r.prix_public, r.prix_emc),
});
function safeJson(s: string): unknown { try { return JSON.parse(s); } catch { return {}; } }

export async function GET(req: NextRequest) {
  try {
    if (!(await getAdmin())) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    try { await ensurePtnSchema(); } catch { /* non-fatal */ }

    const sp = req.nextUrl.searchParams;
    const where: string[] = [];
    const params: unknown[] = [];
    const type = sp.get('type_service');
    if (type) { where.push('c.type_service = ?'); params.push(type); }
    const partenaireId = sp.get('partenaire_id');
    if (partenaireId) { where.push('c.partenaire_id = ?'); params.push(partenaireId); }
    const search = sp.get('search');
    if (search) { where.push('(c.designation LIKE ? OR p.nom_commercial LIKE ?)'); params.push(`%${search}%`, `%${search}%`); }

    const rows = await queryRows<Row>(
      `SELECT c.*, p.nom_commercial AS partenaire_nom FROM ptn_catalogue c
       LEFT JOIN ptn_partenaires p ON p.id = c.partenaire_id
       ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
       ORDER BY c.type_service, c.designation LIMIT 2000`,
      params
    );
    return NextResponse.json({ catalogue: rows.map(decorate) });
  } catch (err) {
    console.error('[PTN catalogue GET]', err);
    return NextResponse.json({ catalogue: [] });
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await getAdmin();
    if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    try { await ensurePtnSchema(); } catch { /* non-fatal */ }

    const b = await req.json();
    if (!str(b.partenaire_id)) return NextResponse.json({ error: 'Le partenaire est requis.' }, { status: 400 });
    if (!str(b.type_service) || !PTN_CATEGORIES.includes(String(b.type_service) as never)) {
      return NextResponse.json({ error: 'Type de service invalide.' }, { status: 400 });
    }
    if (!str(b.designation)) return NextResponse.json({ error: 'La désignation est requise.' }, { status: 400 });

    const partner = await queryOne<Row>('SELECT nom_commercial FROM ptn_partenaires WHERE id = ?', [str(b.partenaire_id)]);
    const code = `${partner?.nom_commercial ?? ''} | ${str(b.designation)}`;
    const attributs = b.attributs && typeof b.attributs === 'object' ? JSON.stringify(b.attributs) : null;

    const result = await query(
      `INSERT INTO ptn_catalogue (code, partenaire_id, type_service, designation, prix_public, prix_emc, conditions, attributs)
       VALUES (?,?,?,?,?,?,?,?)`,
      [code, str(b.partenaire_id), str(b.type_service), str(b.designation), num(b.prix_public), num(b.prix_emc), str(b.conditions), attributs]
    ) as { insertId: number | bigint };

    const rows = await queryRows<Row>('SELECT * FROM ptn_catalogue WHERE id = ?', [Number(result.insertId)]);
    logCrmActivity(admin, 'create', 'ptn_catalogue', String(result.insertId), str(b.designation));
    return NextResponse.json({ item: rows[0] ? decorate(rows[0]) : null }, { status: 201 });
  } catch (err) {
    console.error('[PTN catalogue POST]', err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
