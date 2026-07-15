import { NextRequest, NextResponse } from 'next/server';
// Auth-checked route: reads request headers, so it must never be statically rendered.
export const dynamic = 'force-dynamic';
import { query, queryOne } from '@/utils/db';
import { logCrmActivity } from '@/utils/crm-log';
import { getAdmin, str, bit } from '../../_guard';

type Row = Record<string, unknown>;
const ALLOWED: Record<string, (v: unknown) => unknown> = {
  nom: str, fonction: str, telephone: str, whatsapp: bit, email: str, langues: str, contact_principal: bit, notes: str,
};

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const admin = await getAdmin();
    if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    const id = params.id;
    const b = await req.json();

    const current = await queryOne<Row>('SELECT partenaire_id FROM ptn_contacts WHERE id = ?', [id]);
    if (!current) return NextResponse.json({ error: 'Introuvable' }, { status: 404 });

    const sets: string[] = [];
    const vals: unknown[] = [];
    for (const [key, coerce] of Object.entries(ALLOWED)) {
      if (key in b) { sets.push(`${key} = ?`); vals.push(coerce(b[key])); }
    }
    if (sets.length === 0) return NextResponse.json({ error: 'Rien à mettre à jour' }, { status: 400 });

    // Demote other primaries if this one is being promoted.
    if (bit(b.contact_principal) === 1 && 'contact_principal' in b) {
      await query('UPDATE ptn_contacts SET contact_principal = 0 WHERE partenaire_id = ? AND id <> ?', [current.partenaire_id, id]);
    }

    vals.push(id);
    await query(`UPDATE ptn_contacts SET ${sets.join(', ')} WHERE id = ?`, vals);
    const contact = await queryOne<Row>('SELECT * FROM ptn_contacts WHERE id = ?', [id]);
    logCrmActivity(admin, 'update', 'ptn_contact', id, contact?.nom as string);
    return NextResponse.json({ contact: contact ? { ...contact, whatsapp: Number(contact.whatsapp) === 1, contact_principal: Number(contact.contact_principal) === 1 } : null });
  } catch (err) {
    console.error('[PTN contact PATCH]', err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const admin = await getAdmin();
    if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    await query('DELETE FROM ptn_contacts WHERE id = ?', [params.id]);
    logCrmActivity(admin, 'delete', 'ptn_contact', params.id, null);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[PTN contact DELETE]', err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
