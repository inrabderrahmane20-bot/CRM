import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../../auth/[...nextauth]/authOptions';
import { query, queryOne, queryRows } from '../../../../../utils/db';
import { ensureCrmSchema } from '../../schema';
import { logCrmActivity } from '../../../../../utils/crm-log';

type SessionUser = { isAdmin?: boolean; id?: string; email?: string; name?: string };

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!(session?.user as SessionUser)?.isAdmin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  await ensureCrmSchema();

  const id = parseInt(params.id, 10);
  const body = await req.json();
  const allowed = ['title', 'contact_id', 'stage_id', 'value', 'activity_id', 'priority', 'notes', 'sort_order'];
  const sets: string[] = [];
  const vals: unknown[] = [];

  for (const key of allowed) {
    if (key in body) {
      sets.push(`${key} = ?`);
      if (['contact_id', 'stage_id', 'sort_order'].includes(key)) {
        vals.push(body[key] != null ? Number(body[key]) : null);
      } else if (key === 'value') {
        vals.push(body[key] != null && body[key] !== '' ? Number(body[key]) : null);
      } else {
        vals.push(body[key] ?? null);
      }
    }
  }

  if (sets.length === 0) return NextResponse.json({ error: 'Nothing to update' }, { status: 400 });

  vals.push(id);
  await query(`UPDATE crm_deals SET ${sets.join(', ')} WHERE id = ?`, vals);

  const rows = await queryRows<Record<string, unknown>>(`
    SELECT d.*, c.full_name AS contact_name, c.email AS contact_email,
      c.phone AS contact_phone, c.is_vip AS contact_is_vip,
      s.name AS stage_name, s.color AS stage_color,
      a.title_fr AS activity_title
    FROM crm_deals d
    LEFT JOIN crm_contacts c ON c.id = d.contact_id
    LEFT JOIN crm_pipeline_stages s ON s.id = d.stage_id
    LEFT JOIN activities a ON a.id = d.activity_id
    WHERE d.id = ?`,
    [id]
  );
  const deal = rows[0] ?? null;

  // Only log meaningful updates (not silent sort_order drag-and-drop reorders)
  if (!('sort_order' in body && Object.keys(body).length === 1)) {
    logCrmActivity(session?.user as SessionUser, 'deal.update', 'deal',
      id, deal?.title as string | null);
  }

  return NextResponse.json({ deal });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!(session?.user as SessionUser)?.isAdmin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  await ensureCrmSchema();

  const id = parseInt(params.id, 10);
  const deal = await queryOne<Record<string, unknown>>('SELECT title FROM crm_deals WHERE id = ?', [id]);

  await query('DELETE FROM crm_interactions WHERE deal_id = ?', [id]);
  await query('DELETE FROM crm_deals WHERE id = ?', [id]);

  logCrmActivity(session?.user as SessionUser, 'deal.delete', 'deal',
    id, deal?.title as string | null);

  return NextResponse.json({ success: true });
}
