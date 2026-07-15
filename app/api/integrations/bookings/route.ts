import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../auth/[...nextauth]/authOptions';
import { getTableColumns, queryRows } from '../../../../utils/db';
import { INTEGRATIONS } from '../../../../lib/config';

// Optional integration: read a HOST system's `bookings` table (joined to `activities`
// for context). Read-only. Disabled by default; set CRM_ENABLE_ACTIVITIES=true and
// point DATABASE_URL at a database that contains these tables.

type SessionUser = { isAdmin?: boolean };

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!(session?.user as SessionUser | undefined)?.isAdmin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  if (!INTEGRATIONS.activities) {
    return NextResponse.json({ bookings: [], disabled: true }, { status: 200 });
  }

  try {
    const [activityCols, bookingCols] = await Promise.all([
      getTableColumns('activities'),
      getTableColumns('bookings'),
    ]);
    const selectParts = [
      'b.id AS id',
      'b.activity_id AS activity_id',
      bookingCols.has('email') ? 'b.email AS email' : 'NULL AS email',
      bookingCols.has('guests') ? 'b.guests AS guests' : 'NULL AS guests',
      bookingCols.has('region') ? 'b.region AS region' : 'NULL AS region',
      bookingCols.has('is_vip') ? 'b.is_vip AS is_vip' : '0 AS is_vip',
      bookingCols.has('wanted_date') ? 'b.wanted_date AS wanted_date' : 'NULL AS wanted_date',
      bookingCols.has('wanted_end_date') ? 'b.wanted_end_date AS wanted_end_date' : 'NULL AS wanted_end_date',
      bookingCols.has('time_slot') ? 'b.time_slot AS time_slot' : 'NULL AS time_slot',
      bookingCols.has('notes') ? 'b.notes AS notes' : 'NULL AS notes',
      bookingCols.has('phone') ? 'b.phone AS phone' : 'NULL AS phone',
      bookingCols.has('created_at') ? 'b.created_at AS created_at' : 'NULL AS created_at',
      'a.title_en AS title_en',
      'a.title_fr AS title_fr',
      'a.category AS category',
      activityCols.has('section') ? 'a.section AS section' : 'NULL AS section',
      activityCols.has('city') ? 'a.city AS city' : 'NULL AS city',
    ];

    const orderBy = bookingCols.has('created_at') ? 'b.created_at DESC, b.id DESC' : 'b.id DESC';
    const bookings = await queryRows<Record<string, unknown>>(
      `SELECT ${selectParts.join(', ')}
       FROM bookings b
       LEFT JOIN activities a ON a.id = b.activity_id
       ORDER BY ${orderBy}
       LIMIT 500`
    );
    return NextResponse.json({ bookings }, { status: 200 });
  } catch (error) {
    console.error('[integrations/bookings GET]', error);
    return NextResponse.json({ bookings: [] }, { status: 200 });
  }
}
