import { NextResponse } from 'next/server';
// Auth-checked route: reads request headers, so it must never be statically rendered.
export const dynamic = 'force-dynamic';
import {
  PTN_CATEGORIES, PTN_CATEGORY_CODES, PTN_VILLES, PTN_PRIORITES, PTN_STATUTS,
  PTN_RESPONSABLES, PTN_TYPE_INTERACTIONS, PTN_STATUTS_PAIEMENT, PTN_ATTRIBUT_SCHEMAS,
} from '@/lib/partenaires';
import { ensurePtnSchema } from '../schema';
import { getAdmin } from '../_guard';

/** Serves the reference data that drives all module dropdowns (§3). */
export async function GET() {
  if (!(await getAdmin())) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  try { await ensurePtnSchema(); } catch { /* non-fatal */ }
  return NextResponse.json({
    categories: PTN_CATEGORIES,
    category_codes: PTN_CATEGORY_CODES,
    villes: PTN_VILLES,
    priorites: PTN_PRIORITES,
    statuts: PTN_STATUTS,
    responsables: PTN_RESPONSABLES,
    type_interactions: PTN_TYPE_INTERACTIONS,
    statuts_paiement: PTN_STATUTS_PAIEMENT,
    attribut_schemas: PTN_ATTRIBUT_SCHEMAS,
  });
}
