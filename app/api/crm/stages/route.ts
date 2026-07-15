import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../auth/[...nextauth]/authOptions';
import { queryRows } from '../../../../utils/db';
import { ensureCrmSchema } from '../schema';

type SessionUser = { isAdmin?: boolean };

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!(session?.user as SessionUser)?.isAdmin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  await ensureCrmSchema();

  const stages = await queryRows(
    'SELECT * FROM crm_pipeline_stages ORDER BY sort_order ASC'
  );
  return NextResponse.json({ stages });
}
