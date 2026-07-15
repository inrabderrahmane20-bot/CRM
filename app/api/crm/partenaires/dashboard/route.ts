import { NextResponse } from 'next/server';
// Auth-checked route: reads request headers, so it must never be statically rendered.
export const dynamic = 'force-dynamic';
import { queryRows } from '@/utils/db';
import { ensurePtnSchema } from '../schema';
import { getAdmin } from '../_guard';

async function safe<T>(fn: () => Promise<T[]>): Promise<T[]> {
  try { return await fn(); } catch { return []; }
}

/**
 * Live KPI cards via SQL aggregates (§6) — never hardcoded.
 */
export async function GET() {
  try {
    if (!(await getAdmin())) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    try { await ensurePtnSchema(); } catch { /* non-fatal */ }

    const [counts, ca, byCategorie, byVille, topPartenaires, relances] = await Promise.all([
      safe(() => queryRows<{ total: number; actifs: number; discussion: number }>(
        `SELECT
           COUNT(*) AS total,
           SUM(CASE WHEN statut = 'Actif' THEN 1 ELSE 0 END) AS actifs,
           SUM(CASE WHEN statut = 'En discussion' THEN 1 ELSE 0 END) AS discussion
         FROM ptn_partenaires`)),
      safe(() => queryRows<{ ca: number; marge: number }>(
        `SELECT COALESCE(SUM(prix_vente),0) AS ca, COALESCE(SUM(prix_vente - prix_achat),0) AS marge FROM ptn_commissions`)),
      safe(() => queryRows<{ categorie: string; cnt: number }>(
        `SELECT COALESCE(categorie,'—') AS categorie, COUNT(*) AS cnt FROM ptn_partenaires GROUP BY categorie ORDER BY cnt DESC`)),
      safe(() => queryRows<{ ville: string; cnt: number }>(
        `SELECT COALESCE(ville,'—') AS ville, COUNT(*) AS cnt FROM ptn_partenaires GROUP BY ville ORDER BY cnt DESC`)),
      safe(() => queryRows<{ partenaire_id: string; nom_commercial: string; ca: number; marge: number }>(
        `SELECT c.partenaire_id, p.nom_commercial,
                COALESCE(SUM(c.prix_vente),0) AS ca,
                COALESCE(SUM(c.prix_vente - c.prix_achat),0) AS marge
         FROM ptn_commissions c LEFT JOIN ptn_partenaires p ON p.id = c.partenaire_id
         GROUP BY c.partenaire_id, p.nom_commercial ORDER BY ca DESC LIMIT 5`)),
      safe(() => queryRows<{ retard: number }>(
        `SELECT COUNT(*) AS retard FROM ptn_partenaires WHERE prochaine_relance IS NOT NULL AND prochaine_relance < CURDATE()`)),
    ]);

    const totalCa = Number(ca[0]?.ca ?? 0);
    const totalMarge = Number(ca[0]?.marge ?? 0);
    const tauxMarge = totalCa !== 0 ? Math.round((totalMarge / totalCa) * 100 * 100) / 100 : 0; // guard ÷0 → 0

    return NextResponse.json({
      total_partenaires: Number(counts[0]?.total ?? 0),
      partenaires_actifs: Number(counts[0]?.actifs ?? 0),
      prospects_discussion: Number(counts[0]?.discussion ?? 0),
      chiffre_affaires_global: totalCa,
      marge_totale: totalMarge,
      taux_marge_moyen: tauxMarge,
      relances_en_retard: Number(relances[0]?.retard ?? 0),
      par_categorie: byCategorie.map((r) => ({ ...r, cnt: Number(r.cnt) })),
      par_ville: byVille.map((r) => ({ ...r, cnt: Number(r.cnt) })),
      top_partenaires: topPartenaires.map((r) => ({ ...r, ca: Number(r.ca), marge: Number(r.marge) })),
    });
  } catch (err) {
    console.error('[PTN dashboard GET]', err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
