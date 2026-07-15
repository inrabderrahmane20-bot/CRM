import { NextRequest, NextResponse } from 'next/server';
// Auth-checked route: reads request headers, so it must never be statically rendered.
export const dynamic = 'force-dynamic';
import { query, queryRows, withTransaction } from '@/utils/db';
import { logCrmActivity } from '@/utils/crm-log';
import { computeSanteCompte } from '@/lib/partenaires';
import { ensurePtnSchema, nextPrefixedId } from './schema';
import { getAdmin, str, num, bit, dateOnly } from './_guard';

type Row = Record<string, unknown>;

const decorate = (r: Row): Row => ({
  ...r,
  contrat_signe: Number(r.contrat_signe) === 1,
  tags: typeof r.tags === 'string' && r.tags ? safeJson(r.tags) : (r.tags ?? []),
  sante_compte: computeSanteCompte(r.prochaine_relance),
});

function safeJson(s: string): unknown {
  try { return JSON.parse(s); } catch { return []; }
}

export async function GET(req: NextRequest) {
  try {
    if (!(await getAdmin())) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    try { await ensurePtnSchema(); } catch { /* non-fatal */ }

    const sp = req.nextUrl.searchParams;
    const where: string[] = [];
    const params: unknown[] = [];
    for (const [col, key] of [['categorie', 'categorie'], ['ville', 'ville'], ['priorite', 'priorite'], ['statut', 'statut'], ['responsable_emc', 'responsable']] as const) {
      const v = sp.get(key);
      if (v) { where.push(`${col} = ?`); params.push(v); }
    }
    const search = sp.get('search');
    if (search) { where.push('nom_commercial LIKE ?'); params.push(`%${search}%`); }

    const rows = await queryRows<Row>(
      `SELECT * FROM ptn_partenaires ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY id ASC LIMIT 1000`,
      params
    );
    return NextResponse.json({ partenaires: rows.map(decorate) });
  } catch (err) {
    console.error('[PTN partenaires GET]', err);
    return NextResponse.json({ partenaires: [] });
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await getAdmin();
    if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    try { await ensurePtnSchema(); } catch { /* non-fatal */ }

    const b = await req.json();
    if (!str(b.nom_commercial)) return NextResponse.json({ error: 'Le nom commercial est requis.' }, { status: 400 });

    const tags = Array.isArray(b.tags) ? JSON.stringify(b.tags) : (str(b.tags) ? JSON.stringify(String(b.tags).split(',').map((t: string) => t.trim()).filter(Boolean)) : null);

    const id = await withTransaction(async (conn) => {
      const newId = await nextPrefixedId('ptn_partenaires', 'PTN', conn);
      await conn.query(
        `INSERT INTO ptn_partenaires
          (id, nom_commercial, categorie, sous_categorie, ville, adresse, priorite, statut,
           commission_standard, contrat_signe, date_signature, date_expiration, responsable_emc,
           dernier_contact, prochaine_relance, site_web, instagram, google_maps, tags, notes)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        [
          newId, str(b.nom_commercial), str(b.categorie), str(b.sous_categorie), str(b.ville), str(b.adresse),
          str(b.priorite), str(b.statut) || 'En discussion', num(b.commission_standard), bit(b.contrat_signe),
          dateOnly(b.date_signature), dateOnly(b.date_expiration), str(b.responsable_emc), dateOnly(b.dernier_contact),
          dateOnly(b.prochaine_relance), str(b.site_web), str(b.instagram), str(b.google_maps), tags, str(b.notes),
        ]
      );
      return newId;
    });

    const rows = await queryRows<Row>('SELECT * FROM ptn_partenaires WHERE id = ?', [id]);
    logCrmActivity(admin, 'create', 'ptn_partenaire', id, str(b.nom_commercial));
    return NextResponse.json({ partenaire: rows[0] ? decorate(rows[0]) : null }, { status: 201 });
  } catch (err) {
    console.error('[PTN partenaires POST]', err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
