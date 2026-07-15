import { NextRequest, NextResponse } from 'next/server';
// Auth-checked route: reads request headers, so it must never be statically rendered.
export const dynamic = 'force-dynamic';
import { query, queryRows, queryOne } from '@/utils/db';
import { logCrmActivity } from '@/utils/crm-log';
import { computeSanteCompte, computeCommission, computeMarge } from '@/lib/partenaires';
import { getAdmin, str, num, bit, dateOnly } from '../_guard';

type Row = Record<string, unknown>;

const ALLOWED: Record<string, (v: unknown) => unknown> = {
  nom_commercial: str, categorie: str, sous_categorie: str, ville: str, adresse: str,
  priorite: str, statut: str, commission_standard: num, contrat_signe: bit,
  date_signature: dateOnly, date_expiration: dateOnly, responsable_emc: str,
  dernier_contact: dateOnly, prochaine_relance: dateOnly, site_web: str,
  instagram: str, google_maps: str, notes: str,
};

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    if (!(await getAdmin())) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    const id = params.id;

    const partenaire = await queryOne<Row>('SELECT * FROM ptn_partenaires WHERE id = ?', [id]);
    if (!partenaire) return NextResponse.json({ error: 'Introuvable' }, { status: 404 });

    const [contacts, catalogue, commissions, suivi] = await Promise.all([
      queryRows<Row>('SELECT * FROM ptn_contacts WHERE partenaire_id = ? ORDER BY contact_principal DESC, nom ASC', [id]),
      queryRows<Row>('SELECT * FROM ptn_catalogue WHERE partenaire_id = ? ORDER BY type_service, designation', [id]),
      queryRows<Row>('SELECT * FROM ptn_commissions WHERE partenaire_id = ? ORDER BY date DESC', [id]),
      queryRows<Row>('SELECT * FROM ptn_suivi_commercial WHERE partenaire_id = ? ORDER BY date_action DESC', [id]),
    ]);

    return NextResponse.json({
      partenaire: {
        ...partenaire,
        contrat_signe: Number(partenaire.contrat_signe) === 1,
        tags: typeof partenaire.tags === 'string' && partenaire.tags ? safeJson(partenaire.tags) : (partenaire.tags ?? []),
        sante_compte: computeSanteCompte(partenaire.prochaine_relance),
      },
      contacts: contacts.map((c) => ({ ...c, whatsapp: Number(c.whatsapp) === 1, contact_principal: Number(c.contact_principal) === 1 })),
      catalogue: catalogue.map((c) => ({ ...c, attributs: typeof c.attributs === 'string' && c.attributs ? safeJson(c.attributs) : (c.attributs ?? {}), commission: computeCommission(c.prix_public, c.prix_emc) })),
      commissions: commissions.map((c) => ({ ...c, ...computeMarge(c.prix_achat, c.prix_vente) })),
      suivi,
    });
  } catch (err) {
    console.error('[PTN partenaire GET]', err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const admin = await getAdmin();
    if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    const id = params.id;
    const b = await req.json();

    const sets: string[] = [];
    const vals: unknown[] = [];
    for (const [key, coerce] of Object.entries(ALLOWED)) {
      if (key in b) { sets.push(`${key} = ?`); vals.push(coerce(b[key])); }
    }
    if ('tags' in b) {
      sets.push('tags = ?');
      vals.push(Array.isArray(b.tags) ? JSON.stringify(b.tags) : (str(b.tags) ? JSON.stringify(String(b.tags).split(',').map((t: string) => t.trim()).filter(Boolean)) : null));
    }
    if (sets.length === 0) return NextResponse.json({ error: 'Rien à mettre à jour' }, { status: 400 });

    vals.push(id);
    await query(`UPDATE ptn_partenaires SET ${sets.join(', ')} WHERE id = ?`, vals);
    const partenaire = await queryOne<Row>('SELECT * FROM ptn_partenaires WHERE id = ?', [id]);
    logCrmActivity(admin, 'update', 'ptn_partenaire', id, partenaire?.nom_commercial as string);
    return NextResponse.json({
      partenaire: partenaire
        ? { ...partenaire, contrat_signe: Number(partenaire.contrat_signe) === 1, tags: typeof partenaire.tags === 'string' && partenaire.tags ? safeJson(partenaire.tags) : (partenaire.tags ?? []), sante_compte: computeSanteCompte(partenaire.prochaine_relance) }
        : null,
    });
  } catch (err) {
    console.error('[PTN partenaire PATCH]', err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const admin = await getAdmin();
    if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    const id = params.id;

    // Manual cascade — keep linked children consistent regardless of FK support.
    await query('DELETE FROM ptn_contacts WHERE partenaire_id = ?', [id]);
    await query('DELETE FROM ptn_catalogue WHERE partenaire_id = ?', [id]);
    await query('DELETE FROM ptn_commissions WHERE partenaire_id = ?', [id]);
    await query('DELETE FROM ptn_suivi_commercial WHERE partenaire_id = ?', [id]);
    await query('DELETE FROM ptn_partenaires WHERE id = ?', [id]);
    logCrmActivity(admin, 'delete', 'ptn_partenaire', id, null);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[PTN partenaire DELETE]', err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

function safeJson(s: string): unknown { try { return JSON.parse(s); } catch { return null; } }
