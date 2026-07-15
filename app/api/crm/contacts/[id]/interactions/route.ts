import { NextRequest, NextResponse } from 'next/server';
import { requireTenant } from '@/packages/auth/src';
import { interactionService, createInteractionSchema } from '@/packages/crm/src';
import { ensureCrmSchema } from '@/packages/database/src';
import { logCrmActivity } from '@/utils/crm-log';

type SessionUser = { isAdmin?: boolean; id?: string; email?: string; name?: string };

const VALID_INTERACTION_TYPES = ['note', 'call', 'email', 'meeting'];

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { session, tenantId } = await requireTenant();
    try { await ensureCrmSchema(); } catch { /* non-fatal */ }
    const contactId = parseInt(params.id, 10);
    const interactions = await interactionService.list(tenantId, contactId);
    return NextResponse.json({ interactions });
  } catch (err: any) {
    if (err.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('[CRM interactions GET]', err);
    return NextResponse.json({ interactions: [] });
  }
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { session, tenantId } = await requireTenant();
    try { await ensureCrmSchema(); } catch { /* non-fatal */ }
    const contactId = parseInt(params.id, 10);
    const body = await req.json();
    const { type = 'note', content, deal_id } = body;

    if (!content?.trim()) return NextResponse.json({ error: 'content required' }, { status: 400 });
    if (!VALID_INTERACTION_TYPES.includes(type)) return NextResponse.json({ error: 'invalid type' }, { status: 400 });

    const interaction = await interactionService.create(
      tenantId, contactId, deal_id ? Number(deal_id) : null, type, content.trim()
    );

    logCrmActivity(session as SessionUser, 'interaction.create', 'interaction',
      contactId, null, { type, preview: content.trim().substring(0, 80) });

    return NextResponse.json({ interaction }, { status: 201 });
  } catch (err: any) {
    if (err.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('[CRM interactions POST]', err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
