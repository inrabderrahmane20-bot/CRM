import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../auth/[...nextauth]/authOptions';
import { query, queryRows } from '../../../../utils/db';
import { ensureCrmSchema } from '../schema';
import { logCrmActivity } from '../../../../utils/crm-log';

type SessionUser = { isAdmin?: boolean; id?: string; email?: string; name?: string };

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!(session?.user as SessionUser)?.isAdmin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  await ensureCrmSchema();

  const { searchParams } = new URL(req.url);
  const stageId = searchParams.get('stage_id');

  let sql = `SELECT d.*,
    c.full_name  AS contact_name,
    c.email      AS contact_email,
    c.phone      AS contact_phone,
    c.is_vip     AS contact_is_vip,
    s.name       AS stage_name,
    s.color      AS stage_color,
    a.title_fr   AS activity_title
  FROM crm_deals d
  LEFT JOIN crm_contacts c ON c.id = d.contact_id
  LEFT JOIN crm_pipeline_stages s ON s.id = d.stage_id
  LEFT JOIN activities a ON a.id = d.activity_id
  WHERE 1=1`;
  const params: unknown[] = [];

  if (stageId) {
    sql += ` AND d.stage_id = ?`;
    params.push(Number(stageId));
  }

  sql += ` ORDER BY d.stage_id ASC, d.sort_order ASC, d.created_at DESC LIMIT 1000`;
  const deals = await queryRows(sql, params);
  return NextResponse.json({ deals });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!(session?.user as SessionUser)?.isAdmin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  await ensureCrmSchema();

  const body = await req.json();
  const { title, contact_id, stage_id = 1, value, activity_id, priority = 'medium', notes } = body;

  if (!title?.trim()) return NextResponse.json({ error: 'title required' }, { status: 400 });

  const dealInsert = await query(
    `INSERT INTO crm_deals (title, contact_id, stage_id, value, activity_id, priority, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      title.trim(),
      contact_id ? Number(contact_id) : null,
      Number(stage_id),
      value != null && value !== '' ? Number(value) : null,
      activity_id ? String(activity_id) : null,
      priority,
      notes?.trim() || null,
    ]
  ) as { insertId: number };

  // Use insertId from result — LAST_INSERT_ID() is per-connection and unreliable with pooling
  const newDealId = Number(dealInsert?.insertId);
  const rows = await queryRows<Record<string, unknown>>(`
    SELECT d.*, c.full_name AS contact_name, c.email AS contact_email,
      s.name AS stage_name, s.color AS stage_color
    FROM crm_deals d
    LEFT JOIN crm_contacts c ON c.id = d.contact_id
    LEFT JOIN crm_pipeline_stages s ON s.id = d.stage_id
    WHERE d.id = ?`, [newDealId]
  );
  const deal = rows[0] ?? null;

  logCrmActivity(session?.user as SessionUser, 'deal.create', 'deal',
    deal?.id as string | number, title.trim());

  return NextResponse.json({ deal }, { status: 201 });
}
