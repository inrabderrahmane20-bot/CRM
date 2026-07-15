import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../auth/[...nextauth]/authOptions';
import { queryRows } from '../../../../utils/db';
import { ensureCrmSchema } from '../schema';

type SessionUser = { isAdmin?: boolean };

async function safeQuery<T>(fn: () => Promise<T[]>, fallback: T[] = []): Promise<T[]> {
  try { return await fn(); } catch { return fallback; }
}

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!(session?.user as SessionUser)?.isAdmin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try { await ensureCrmSchema(); } catch { /* non-fatal */ }

  const [
    totalContacts,
    totalDeals,
    dealsByStage,
    dealsMonthly,
    valueByStage,
    recentDeals,
    topActivities,
  ] = await Promise.all([
    safeQuery(() => queryRows<{ cnt: number }>('SELECT COUNT(*) as cnt FROM crm_contacts')),

    safeQuery(() => queryRows<{ cnt: number; total_value: number }>(
      `SELECT COUNT(*) as cnt, COALESCE(SUM(value), 0) as total_value FROM crm_deals`
    )),

    safeQuery(() => queryRows<{ stage_name: string; color: string; cnt: number }>(
      `SELECT s.name as stage_name, s.color, COUNT(d.id) as cnt
       FROM crm_pipeline_stages s
       LEFT JOIN crm_deals d ON d.stage_id = s.id
       GROUP BY s.id, s.name, s.color
       ORDER BY s.sort_order ASC`
    )),

    safeQuery(() => queryRows<{ month: string; cnt: number; total_value: number }>(
      `SELECT DATE_FORMAT(created_at, '%Y-%m') as month,
              COUNT(*) as cnt,
              COALESCE(SUM(value), 0) as total_value
       FROM crm_deals
       WHERE created_at >= DATE_SUB(NOW(), INTERVAL 12 MONTH)
       GROUP BY month
       ORDER BY month ASC`
    )),

    safeQuery(() => queryRows<{ stage_name: string; color: string; total_value: number }>(
      `SELECT s.name as stage_name, s.color,
              COALESCE(SUM(d.value), 0) as total_value
       FROM crm_pipeline_stages s
       LEFT JOIN crm_deals d ON d.stage_id = s.id
       GROUP BY s.id, s.name, s.color
       ORDER BY s.sort_order ASC`
    )),

    safeQuery(() => queryRows<Record<string, unknown>>(
      `SELECT d.*, c.full_name as contact_name, s.name as stage_name, s.color as stage_color
       FROM crm_deals d
       LEFT JOIN crm_contacts c ON c.id = d.contact_id
       LEFT JOIN crm_pipeline_stages s ON s.id = d.stage_id
       ORDER BY d.updated_at DESC LIMIT 5`
    )),

    safeQuery(() => queryRows<{ activity_title: string; cnt: number }>(
      `SELECT a.title_fr as activity_title, COUNT(d.id) as cnt
       FROM crm_deals d
       JOIN activities a ON a.id = d.activity_id
       WHERE d.activity_id IS NOT NULL
       GROUP BY d.activity_id, a.title_fr
       ORDER BY cnt DESC
       LIMIT 5`
    )),
  ]);

  return NextResponse.json({
    totalContacts: Number(totalContacts[0]?.cnt ?? 0),
    totalDeals: Number(totalDeals[0]?.cnt ?? 0),
    totalPipelineValue: Number(totalDeals[0]?.total_value ?? 0),
    dealsByStage,
    dealsMonthly,
    valueByStage,
    recentDeals,
    topActivities,
  });
}
