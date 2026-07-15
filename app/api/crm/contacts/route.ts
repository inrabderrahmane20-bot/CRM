import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../auth/[...nextauth]/authOptions';
import { query, queryRows } from '../../../../utils/db';
import { ensureCrmSchema, generateClientCode } from '../schema';
import { logCrmActivity } from '../../../../utils/crm-log';

type SessionUser = { isAdmin?: boolean; id?: string; email?: string; name?: string };

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!(session?.user as SessionUser)?.isAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    try { await ensureCrmSchema(); } catch { /* non-fatal */ }

    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search') || '';
    const source = searchParams.get('source') || '';
    const vipOnly = searchParams.get('vip') === '1';

    let sql = `SELECT * FROM crm_contacts WHERE 1=1`;
    const params: unknown[] = [];

    if (search) {
      // Search by name, email, phone, OR client_code
      sql += ` AND (full_name LIKE ? OR email LIKE ? OR phone LIKE ? OR client_code LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (source) {
      sql += ` AND source = ?`;
      params.push(source);
    }
    if (vipOnly) {
      sql += ` AND is_vip = 1`;
    }
    sql += ` ORDER BY created_at DESC LIMIT 500`;

    const contacts = await queryRows(sql, params);
    return NextResponse.json({ contacts });
  } catch (err) {
    console.error('[CRM contacts GET]', err);
    return NextResponse.json({ contacts: [] });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!(session?.user as SessionUser)?.isAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    try { await ensureCrmSchema(); } catch { /* non-fatal */ }

    const body = await req.json();
    const {
      full_name, first_name, last_name, email, phone,
      source = 'manual', source_id, tags, is_vip, notes,
      status = 'pending_confirmation',
      activity_title, activity_category, activity_section,
      guests, region, wanted_date, wanted_end_date, time_slot, city,
    } = body;

    const clientCode = await generateClientCode();

    const insertResult = await query(
      `INSERT INTO crm_contacts
        (client_code, full_name, first_name, last_name, email, phone, source, source_id, tags, is_vip, notes,
         status, activity_title, activity_category, activity_section,
         guests, region, wanted_date, wanted_end_date, time_slot, city)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        clientCode,
        full_name?.trim() || null,
        first_name?.trim() || null,
        last_name?.trim() || null,
        email?.trim() || null,
        phone?.trim() || null,
        source,
        source_id ? String(source_id) : null,
        tags ? JSON.stringify(tags) : null,
        is_vip ? 1 : 0,
        notes?.trim() || null,
        status || 'active',
        activity_title?.trim() || null,
        activity_category?.trim() || null,
        activity_section?.trim() || null,
        guests != null ? Number(guests) : null,
        region?.trim() || null,
        wanted_date || null,
        wanted_end_date || null,
        time_slot?.trim() || null,
        city?.trim() || null,
      ]
    ) as { insertId: number };

    const newId = Number(insertResult?.insertId);
    const rows = await queryRows<Record<string, unknown>>(
      'SELECT * FROM crm_contacts WHERE id = ?', [newId]
    );
    const contact = rows[0] ?? null;

    logCrmActivity(session?.user as SessionUser, 'contact.create', 'contact',
      newId, full_name?.trim() || email?.trim() || null);

    return NextResponse.json({ contact }, { status: 201 });
  } catch (err) {
    console.error('[CRM contacts POST]', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
