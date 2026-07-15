import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../auth/[...nextauth]/authOptions';
import { getTableColumns, queryRows } from '../../../../utils/db';
import { INTEGRATIONS } from '../../../../lib/config';

// Optional integration: read a HOST system's `activities` catalogue so deals can be
// linked to an activity. Read-only. Disabled by default; set CRM_ENABLE_ACTIVITIES=true.

type SessionUser = { isAdmin?: boolean };

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!(session?.user as SessionUser | undefined)?.isAdmin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  if (!INTEGRATIONS.activities) {
    return NextResponse.json({ activities: [], disabled: true }, { status: 200 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const limit = Math.min(parseInt(searchParams.get('limit') || '200', 10) || 200, 1000);

    const cols = await getTableColumns('activities');
    const parts = [
      'id',
      'category',
      cols.has('section') ? 'section' : 'NULL AS section',
      cols.has('city') ? 'city' : 'NULL AS city',
      cols.has('title_fr') ? 'title_fr' : 'NULL AS title_fr',
      cols.has('title_en') ? 'title_en' : 'NULL AS title_en',
      cols.has('price') ? 'price' : 'NULL AS price',
    ];
    const orderBy = cols.has('updated_at') ? 'updated_at DESC' : 'id DESC';
    const activities = await queryRows<Record<string, unknown>>(
      `SELECT ${parts.join(', ')} FROM activities ORDER BY ${orderBy} LIMIT ?`,
      [limit]
    );
    return NextResponse.json({ activities }, { status: 200 });
  } catch (error) {
    console.error('[integrations/activities GET]', error);
    return NextResponse.json({ activities: [] }, { status: 200 });
  }
}
