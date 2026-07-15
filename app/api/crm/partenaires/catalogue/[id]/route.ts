import { NextRequest, NextResponse } from 'next/server';
// Auth-checked route: reads request headers, so it must never be statically rendered.
export const dynamic = 'force-dynamic';
import { query, queryOne } from '@/utils/db';
import { logCrmActivity } from '@/utils/crm-log';
import { computeCommission } from '@/lib/partenaires';
import { getAdmin, str, num } from '../../_guard';

type Row = Record<string, unknown>;
function safeJson(s: string): unknown { try { return JSON.parse(s); } catch { return {}; } }

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const admin = await getAdmin();
    if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    const id = Number(params.id);
    const b = await req.json();

    const sets: string[] = [];
    const vals: unknown[] = [];
    const map: Record<string, (v: unknown) => unknown> = {
      type_service: str, designation: str, prix_public: num, prix_emc: num, conditions: str,
    };
    for (const [key, coerce] of Object.entries(map)) {
      if (key in b) { sets.push(`${key} = ?`); vals.push(coerce(b[key])); }
    }
    if ('attributs' in b) {
      sets.push('attributs = ?');
      vals.push(b.attributs && typeof b.attributs === 'object' ? JSON.stringify(b.attributs) : null);
    }
    // Keep the derived `code` in sync when designation changes.
    if ('designation' in b) {
      const cur = await queryOne<Row>(
        'SELECT p.nom_commercial FROM ptn_catalogue c LEFT JOIN ptn_partenaires p ON p.id = c.partenaire_id WHERE c.id = ?', [id]);
      sets.push('code = ?');
      vals.push(`${cur?.nom_commercial ?? ''} | ${str(b.designation)}`);
    }
    if (sets.length === 0) return NextResponse.json({ error: 'Rien à mettre à jour' }, { status: 400 });

    vals.push(id);
    await query(`UPDATE ptn_catalogue SET ${sets.join(', ')} WHERE id = ?`, vals);
    const item = await queryOne<Row>('SELECT * FROM ptn_catalogue WHERE id = ?', [id]);
    logCrmActivity(admin, 'update', 'ptn_catalogue', String(id), item?.designation as string);
    return NextResponse.json({
      item: item ? { ...item, attributs: typeof item.attributs === 'string' && item.attributs ? safeJson(item.attributs) : (item.attributs ?? {}), commission: computeCommission(item.prix_public, item.prix_emc) } : null,
    });
  } catch (err) {
    console.error('[PTN catalogue PATCH]', err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const admin = await getAdmin();
    if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    await query('DELETE FROM ptn_catalogue WHERE id = ?', [Number(params.id)]);
    logCrmActivity(admin, 'delete', 'ptn_catalogue', params.id, null);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[PTN catalogue DELETE]', err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
