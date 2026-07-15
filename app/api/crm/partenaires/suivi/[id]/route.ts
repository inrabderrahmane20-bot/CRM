import { NextRequest, NextResponse } from 'next/server';
// Auth-checked route: reads request headers, so it must never be statically rendered.
export const dynamic = 'force-dynamic';
import { query, queryOne } from '@/utils/db';
import { logCrmActivity } from '@/utils/crm-log';
import { getAdmin, str, dateOnly } from '../../_guard';

type Row = Record<string, unknown>;
const ALLOWED: Record<string, (v: unknown) => unknown> = {
  date_action: dateOnly, type_interaction: str, compte_rendu: str, responsable_emc: str, date_relance: dateOnly,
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
    await query(`UPDATE ptn_suivi_commercial SET ${sets.join(', ')} WHERE id = ?`, vals);
    const s = await queryOne<Row>('SELECT * FROM ptn_suivi_commercial WHERE id = ?', [id]);
    logCrmActivity(admin, 'update', 'ptn_suivi', String(id), s?.type_interaction as string);
    return NextResponse.json({ suivi: s });
  } catch (err) {
    console.error('[PTN suivi PATCH]', err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const admin = await getAdmin();
    if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    await query('DELETE FROM ptn_suivi_commercial WHERE id = ?', [Number(params.id)]);
    logCrmActivity(admin, 'delete', 'ptn_suivi', params.id, null);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[PTN suivi DELETE]', err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
