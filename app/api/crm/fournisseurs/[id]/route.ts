import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../../auth/[...nextauth]/authOptions';
import { query, queryOne } from '../../../../../utils/db';

type SessionUser = { isAdmin?: boolean };

const ALLOWED = ['name', 'contact_name', 'email', 'phone', 'address', 'city', 'category', 'notes', 'status'];

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!(session?.user as SessionUser)?.isAdmin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const id = parseInt(params.id, 10);
    const body = await req.json();
    const sets: string[] = [], vals: unknown[] = [];

    for (const key of ALLOWED) {
      if (key in body) {
        sets.push(`${key} = ?`);
        vals.push(body[key] ?? null);
      }
    }
    if (sets.length === 0) return NextResponse.json({ error: 'Nothing to update' }, { status: 400 });

    vals.push(id);
    await query(`UPDATE crm_fournisseurs SET ${sets.join(', ')} WHERE id = ?`, vals);
    const fournisseur = await queryOne('SELECT * FROM crm_fournisseurs WHERE id = ?', [id]);
    return NextResponse.json({ fournisseur });
  } catch (err) {
    console.error('[CRM fournisseur PATCH]', err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!(session?.user as SessionUser)?.isAdmin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const id = parseInt(params.id, 10);
    await query('DELETE FROM crm_fournisseurs WHERE id = ?', [id]);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[CRM fournisseur DELETE]', err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
