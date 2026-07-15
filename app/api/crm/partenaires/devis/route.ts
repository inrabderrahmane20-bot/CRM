import { NextRequest, NextResponse } from 'next/server';
// Auth-checked route: reads request headers, so it must never be statically rendered.
export const dynamic = 'force-dynamic';
import { queryRows, withTransaction } from '@/utils/db';
import { logCrmActivity } from '@/utils/crm-log';
import { computeDevisLine, computeDevisTotals } from '@/lib/partenaires';
import { ensurePtnSchema } from '../schema';
import { getAdmin, str, num, dateOnly } from '../_guard';

type Row = Record<string, unknown>;

export async function GET(_req: NextRequest) {
  try {
    if (!(await getAdmin())) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    try { await ensurePtnSchema(); } catch { /* non-fatal */ }

    const devis = await queryRows<Row>('SELECT * FROM ptn_devis ORDER BY id DESC LIMIT 1000');
    const allLines = await queryRows<Row>('SELECT * FROM ptn_devis_lignes ORDER BY sort_order ASC, id ASC');

    const byDevis = new Map<number, Row[]>();
    for (const l of allLines) {
      const did = Number(l.devis_id);
      const line = { ...l, ...computeDevisLine(l.quantite, l.prix_u_achat, l.prix_u_vente) };
      if (!byDevis.has(did)) byDevis.set(did, []);
      byDevis.get(did)!.push(line);
    }

    const out = devis.map((d) => {
      const lines = byDevis.get(Number(d.id)) ?? [];
      return { ...d, lignes: lines, totals: computeDevisTotals(lines as never), nb_lignes: lines.length };
    });
    return NextResponse.json({ devis: out });
  } catch (err) {
    console.error('[PTN devis GET]', err);
    return NextResponse.json({ devis: [] });
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await getAdmin();
    if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    try { await ensurePtnSchema(); } catch { /* non-fatal */ }

    const b = await req.json();
    const lignes: Row[] = Array.isArray(b.lignes) ? b.lignes : [];

    const devisId = await withTransaction(async (conn) => {
      const res = (await conn.query(
        'INSERT INTO ptn_devis (date_devis, client_evenement) VALUES (?, ?)',
        [dateOnly(b.date_devis) || new Date().toISOString().slice(0, 10), str(b.client_evenement)]
      )) as { insertId: number | bigint };
      const id = Number(res.insertId);

      let sort = 0;
      for (const l of lignes) {
        await conn.query(
          `INSERT INTO ptn_devis_lignes (devis_id, catalogue_id, categorie_service, fournisseur, designation_produit, quantite, prix_u_achat, prix_u_vente, sort_order)
           VALUES (?,?,?,?,?,?,?,?,?)`,
          [id, num(l.catalogue_id), str(l.categorie_service), str(l.fournisseur), str(l.designation_produit), num(l.quantite) ?? 1, num(l.prix_u_achat), num(l.prix_u_vente), sort++]
        );
      }
      return id;
    });

    logCrmActivity(admin, 'create', 'ptn_devis', String(devisId), str(b.client_evenement));
    return NextResponse.json({ id: devisId }, { status: 201 });
  } catch (err) {
    console.error('[PTN devis POST]', err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
