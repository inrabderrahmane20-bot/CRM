import { NextRequest, NextResponse } from 'next/server';
// Auth-checked route: reads request headers, so it must never be statically rendered.
export const dynamic = 'force-dynamic';
import { query, queryOne } from '@/utils/db';
import { logCrmActivity } from '@/utils/crm-log';
import { computeMarge } from '@/lib/partenaires';
import { getAdmin, str, num, dateOnly } from '../../_guard';

type Row = Record<string, unknown>;
const ALLOWED: Record<string, (v: unknown) => unknown> = {
  date: dateOnly, service: str, prix_achat: num, prix_vente: num, statut_paiement: str,
};

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const admin = await getAdmin();
    if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    const id = Number(params.id);
    const b = await req.json();

    const sets: string[] = [];
    const vals: unknown[] = [];
    for (const [key, coerce] of Object.entries(ALLOWED)) {
      if (key in b) { sets.push(`${key} = ?`); vals.push(coerce(b[key])); }
    }
    if (sets.length === 0) return NextResponse.json({ error: 'Rien à mettre à jour' }, { status: 400 });

    vals.push(id);
    await query(`UPDATE ptn_commissions SET ${sets.join(', ')} WHERE id = ?`, vals);
    const c = await queryOne<Row>('SELECT * FROM ptn_commissions WHERE id = ?', [id]);
    logCrmActivity(admin, 'update', 'ptn_commission', String(id), c?.service as string);
    return NextResponse.json({ commission: c ? { ...c, ...computeMarge(c.prix_achat, c.prix_vente) } : null });
  } catch (err) {
    console.error('[PTN commission PATCH]', err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const admin = await getAdmin();
    if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    await query('DELETE FROM ptn_commissions WHERE id = ?', [Number(params.id)]);
    logCrmActivity(admin, 'delete', 'ptn_commission', params.id, null);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[PTN commission DELETE]', err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
