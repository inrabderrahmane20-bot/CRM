import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../../../auth/[...nextauth]/authOptions';
import { query, queryOne, queryRows } from '../../../../../../utils/db';
import { ensureCrmSchema } from '../../../schema';
import { logCrmActivity } from '../../../../../../utils/crm-log';

type SessionUser = { isAdmin?: boolean; id?: string; email?: string; name?: string };

const VALID_INTERACTION_TYPES = ['note', 'call', 'email', 'meeting'];

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!(session?.user as SessionUser)?.isAdmin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  await ensureCrmSchema();

  const id = parseInt(params.id, 10);
  const interactions = await queryRows(
    'SELECT * FROM crm_interactions WHERE contact_id = ? ORDER BY created_at DESC LIMIT 100',
    [id]
  );
  return NextResponse.json({ interactions });
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!(session?.user as SessionUser)?.isAdmin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  await ensureCrmSchema();

  const contactId = parseInt(params.id, 10);
  const body = await req.json();
  const { type = 'note', content, deal_id } = body;

  if (!content?.trim()) return NextResponse.json({ error: 'content required' }, { status: 400 });
  if (!VALID_INTERACTION_TYPES.includes(type)) return NextResponse.json({ error: 'invalid type' }, { status: 400 });

  await query(
    'INSERT INTO crm_interactions (contact_id, deal_id, type, content) VALUES (?, ?, ?, ?)',
    [contactId, deal_id ? Number(deal_id) : null, type, content.trim()]
  );

  const rows = await queryRows<Record<string, unknown>>(
    'SELECT * FROM crm_interactions WHERE id = LAST_INSERT_ID()'
  );

  const contact = await queryOne<Record<string, unknown>>(
    'SELECT full_name, email FROM crm_contacts WHERE id = ?', [contactId]
  );

  logCrmActivity(session?.user as SessionUser, 'interaction.create', 'interaction',
    contactId, (contact?.full_name || contact?.email) as string | null,
    { type, preview: content.trim().substring(0, 80) });

  return NextResponse.json({ interaction: rows[0] ?? null }, { status: 201 });
}
