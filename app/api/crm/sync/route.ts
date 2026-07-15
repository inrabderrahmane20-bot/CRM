import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../auth/[...nextauth]/authOptions';
import { getTableColumns, query, queryRows } from '../../../../utils/db';
import { ensureCrmSchema, generateClientCode } from '../schema';
import { INTEGRATIONS } from '../../../../lib/config';

type SessionUser = { isAdmin?: boolean };

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!(session?.user as SessionUser)?.isAdmin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  // Optional integration: importing from a host `bookings` table is OFF by default.
  // When disabled, report a clean no-op so the UI shows a "not configured" state.
  if (!INTEGRATIONS.bookingSync) {
    return NextResponse.json({ created: 0, skipped: 0, total: 0, disabled: true });
  }

  await ensureCrmSchema();

  try {
    const [activityCols, bookingCols] = await Promise.all([
      getTableColumns('activities'),
      getTableColumns('bookings'),
    ]);

    const selectParts = [
      'b.id AS booking_id',
      'b.activity_id',
      bookingCols.has('email')          ? 'b.email AS email'                     : 'NULL AS email',
      bookingCols.has('phone')          ? 'b.phone AS phone'                     : 'NULL AS phone',
      bookingCols.has('guests')         ? 'b.guests AS guests'                   : 'NULL AS guests',
      bookingCols.has('region')         ? 'b.region AS region'                   : 'NULL AS region',
      bookingCols.has('is_vip')         ? 'b.is_vip AS is_vip'                   : '0 AS is_vip',
      bookingCols.has('wanted_date')    ? 'b.wanted_date AS wanted_date'         : 'NULL AS wanted_date',
      bookingCols.has('wanted_end_date')? 'b.wanted_end_date AS wanted_end_date' : 'NULL AS wanted_end_date',
      bookingCols.has('time_slot')      ? 'b.time_slot AS time_slot'             : 'NULL AS time_slot',
      bookingCols.has('notes')          ? 'b.notes AS notes'                     : 'NULL AS notes',
      bookingCols.has('created_at')     ? 'b.created_at AS booking_created_at'   : 'NULL AS booking_created_at',
      'a.title_fr AS activity_title',
      'a.category AS activity_category',
      activityCols.has('section') ? 'a.section AS activity_section' : 'NULL AS activity_section',
      activityCols.has('city')    ? 'a.city AS city'                : 'NULL AS city',
    ];

    const bookings = await queryRows<Record<string, unknown>>(
      `SELECT ${selectParts.join(', ')}
       FROM bookings b
       LEFT JOIN activities a ON a.id = b.activity_id
       ORDER BY b.id DESC
       LIMIT 2000`
    );

    let created = 0;
    let skipped = 0;

    for (const b of bookings) {
      const email = b.email ? String(b.email).trim().toLowerCase() : null;
      const phone = b.phone ? String(b.phone).trim() : null;
      if (!email && !phone) { skipped++; continue; }

      // Check if already imported (by source_id = booking_id)
      const existing = await queryRows<{ id: number }>(
        `SELECT id FROM crm_contacts WHERE source = 'booking' AND source_id = ? LIMIT 1`,
        [String(b.booking_id)]
      );
      if (existing.length > 0) { skipped++; continue; }

      // Also skip if exact email already exists from any source
      if (email) {
        const byEmail = await queryRows<{ id: number }>(
          `SELECT id FROM crm_contacts WHERE email = ? LIMIT 1`,
          [email]
        );
        if (byEmail.length > 0) { skipped++; continue; }
      }

      const fullName = [b.first_name, b.last_name].filter(Boolean).join(' ').trim() || null;
      const clientCode = await generateClientCode();

      await query(
        `INSERT INTO crm_contacts
          (client_code, full_name, email, phone, source, source_id, status, is_vip,
           activity_title, activity_category, activity_section,
           guests, region, wanted_date, wanted_end_date, time_slot, city, booking_data)
         VALUES (?, ?, ?, ?, 'booking', ?, 'pending_confirmation', ?,
                 ?, ?, ?,
                 ?, ?, ?, ?, ?, ?, ?)`,
        [
          clientCode,
          fullName || email || phone,
          email,
          phone,
          String(b.booking_id),
          b.is_vip ? 1 : 0,
          b.activity_title ? String(b.activity_title) : null,
          b.activity_category ? String(b.activity_category) : null,
          b.activity_section ? String(b.activity_section) : null,
          b.guests != null ? Number(b.guests) : null,
          b.region ? String(b.region) : null,
          b.wanted_date ? String(b.wanted_date).split('T')[0] : null,
          b.wanted_end_date ? String(b.wanted_end_date).split('T')[0] : null,
          b.time_slot ? String(b.time_slot) : null,
          b.city ? String(b.city) : null,
          JSON.stringify(b),
        ]
      );
      created++;
    }

    return NextResponse.json({ created, skipped, total: bookings.length });
  } catch (err) {
    console.error('[CRM sync]', err);
    return NextResponse.json({ error: 'Sync failed' }, { status: 500 });
  }
}
