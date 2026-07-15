import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../../auth/[...nextauth]/authOptions';
import { query, queryOne, queryRows } from '../../../../../utils/db';
import { ensureCrmSchema } from '../../schema';
import { logCrmActivity } from '../../../../../utils/crm-log';

type SessionUser = { isAdmin?: boolean; id?: string; email?: string; name?: string };

const ALLOWED_CONTACT_FIELDS = [
  'full_name', 'first_name', 'last_name', 'email', 'phone',
  'tags', 'is_vip', 'notes', 'status',
  'activity_title', 'activity_category', 'activity_section',
  'guests', 'region', 'wanted_date', 'wanted_end_date', 'time_slot', 'city',
  'source',
];

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!(session?.user as SessionUser)?.isAdmin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    try { await ensureCrmSchema(); } catch { /* non-fatal */ }

    const id = parseInt(params.id, 10);
    const contact = await queryOne<Record<string, unknown>>('SELECT * FROM crm_contacts WHERE id = ?', [id]);
    if (!contact) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    let deals: unknown[] = [], interactions: unknown[] = [], bookings: unknown[] = [];
    try {
      deals = await queryRows(
        `SELECT d.*, s.name as stage_name, s.color as stage_color
         FROM crm_deals d LEFT JOIN crm_pipeline_stages s ON s.id = d.stage_id
         WHERE d.contact_id = ? ORDER BY d.created_at DESC`, [id]
      );
    } catch { /* crm_deals may not exist */ }
    try {
      interactions = await queryRows(
        'SELECT * FROM crm_interactions WHERE contact_id = ? ORDER BY created_at DESC LIMIT 50', [id]
      );
    } catch { /* crm_interactions may not exist */ }

    // Fetch all bookings linked to this contact by email or phone
    try {
      const email = contact.email as string | null;
      const phone = contact.phone as string | null;
      if (email || phone) {
        const conditions: string[] = [];
        const bParams: unknown[] = [];
        if (email) { conditions.push('b.email = ?'); bParams.push(email); }
        if (phone) { conditions.push('b.phone = ?'); bParams.push(phone); }
        bookings = await queryRows(
          `SELECT b.*, a.title_fr AS activity_title, a.title_en AS activity_title_en,
                  a.category AS activity_category, a.price AS activity_price,
                  a.vip_price AS activity_vip_price
           FROM bookings b
           LEFT JOIN activities a ON a.id = b.activity_id
           WHERE ${conditions.join(' OR ')}
           ORDER BY b.created_at DESC LIMIT 200`,
          bParams
        );
      }
    } catch { /* bookings/activities may not exist */ }

    return NextResponse.json({ contact, deals, interactions, bookings });
  } catch (err) {
    console.error('[CRM contact GET]', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!(session?.user as SessionUser)?.isAdmin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    try { await ensureCrmSchema(); } catch { /* non-fatal */ }

    const id = parseInt(params.id, 10);
    const body = await req.json();
    const sets: string[] = [], vals: unknown[] = [];

    for (const key of ALLOWED_CONTACT_FIELDS) {
      if (key in body) {
        sets.push(`${key} = ?`);
        if (key === 'tags') vals.push(body[key] ? JSON.stringify(body[key]) : null);
        else if (key === 'is_vip') vals.push(body[key] ? 1 : 0);
        else vals.push(body[key] ?? null);
      }
    }
    if (sets.length === 0) return NextResponse.json({ error: 'Nothing to update' }, { status: 400 });

    vals.push(id);
    await query(`UPDATE crm_contacts SET ${sets.join(', ')} WHERE id = ?`, vals);
    const contact = await queryOne<Record<string, unknown>>('SELECT * FROM crm_contacts WHERE id = ?', [id]);

    logCrmActivity(session?.user as SessionUser, 'contact.update', 'contact',
      id, (contact?.full_name || contact?.email) as string | null);

    return NextResponse.json({ contact });
  } catch (err) {
    console.error('[CRM contact PATCH]', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!(session?.user as SessionUser)?.isAdmin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    try { await ensureCrmSchema(); } catch { /* non-fatal */ }

    const id = parseInt(params.id, 10);
    const contact = await queryOne<Record<string, unknown>>('SELECT full_name, email FROM crm_contacts WHERE id = ?', [id]);

    try { await query('DELETE FROM crm_interactions WHERE contact_id = ?', [id]); } catch { /* may not exist */ }
    try { await query('DELETE FROM crm_deals WHERE contact_id = ?', [id]); } catch { /* may not exist */ }
    await query('DELETE FROM crm_contacts WHERE id = ?', [id]);

    logCrmActivity(session?.user as SessionUser, 'contact.delete', 'contact',
      id, (contact?.full_name || contact?.email) as string | null);

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[CRM contact DELETE]', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
