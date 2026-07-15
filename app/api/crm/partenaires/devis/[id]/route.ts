import { NextRequest, NextResponse } from 'next/server';
// Auth-checked route: reads request headers, so it must never be statically rendered.
export const dynamic = 'force-dynamic';
import { query, queryRows, queryOne, withTransaction } from '@/utils/db';
import { logCrmActivity } from '@/utils/crm-log';
import { computeDevisLine, computeDevisTotals } from '@/lib/partenaires';
import { getAdmin, str, num, dateOnly } from '../../_guard';

type Row = Record<string, unknown>;

async function buildDevis(id: number) {
  const devis = await queryOne<Row>('SELECT * FROM ptn_devis WHERE id = ?', [id]);
  if (!devis) return null;
  const rawLines = await queryRows<Row>('SELECT * FROM ptn_devis_lignes WHERE devis_id = ? ORDER BY sort_order ASC, id ASC', [id]);
  const lignes = rawLines.map((l) => ({ ...l, ...computeDevisLine(l.quantite, l.prix_u_achat, l.prix_u_vente) }));
  return { ...devis, lignes, totals: computeDevisTotals(lignes as never) };
}

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    if (!(await getAdmin())) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    const devis = await buildDevis(Number(params.id));
    if (!devis) return NextResponse.json({ error: 'Introuvable' }, { status: 404 });
    return NextResponse.json({ devis });
  } catch (err) {
    console.error('[PTN devis GET one]', err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

// Full replace of header + lines (the editor sends the whole quote).
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const admin = await getAdmin();
    if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    const id = Number(params.id);
    const b = await req.json();

    await withTransaction(async (conn) => {
      const sets: string[] = [];
      const vals: unknown[] = [];
      if ('date_devis' in b) { sets.push('date_devis = ?'); vals.push(dateOnly(b.date_devis)); }
      if ('client_evenement' in b) { sets.push('client_evenement = ?'); vals.push(str(b.client_evenement)); }
      if (sets.length) { vals.push(id); await conn.query(`UPDATE ptn_devis SET ${sets.join(', ')} WHERE id = ?`, vals); }

      if (Array.isArray(b.lignes)) {
        await conn.query('DELETE FROM ptn_devis_lignes WHERE devis_id = ?', [id]);
        let sort = 0;
        for (const l of b.lignes as Row[]) {
          await conn.query(
            `INSERT INTO ptn_devis_lignes (devis_id, catalogue_id, categorie_service, fournisseur, designation_produit, quantite, prix_u_achat, prix_u_vente, sort_order)
             VALUES (?,?,?,?,?,?,?,?,?)`,
            [id, num(l.catalogue_id), str(l.categorie_service), str(l.fournisseur), str(l.designation_produit), num(l.quantite) ?? 1, num(l.prix_u_achat), num(l.prix_u_vente), sort++]
          );
        }
      }
    });

    logCrmActivity(admin, 'update', 'ptn_devis', String(id), str(b.client_evenement));
    return NextResponse.json({ devis: await buildDevis(id) });
  } catch (err) {
    console.error('[PTN devis PATCH]', err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const admin = await getAdmin();
    if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    const id = Number(params.id);
    await query('DELETE FROM ptn_devis_lignes WHERE devis_id = ?', [id]);
    await query('DELETE FROM ptn_devis WHERE id = ?', [id]);
    logCrmActivity(admin, 'delete', 'ptn_devis', params.id, null);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[PTN devis DELETE]', err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
