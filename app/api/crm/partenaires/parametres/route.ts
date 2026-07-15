import { NextResponse } from 'next/server';
import { requireTenant } from '@/packages/auth/src';
import { ensurePtnSchema } from '@/packages/database/src/ptn-schema';
export const dynamic = 'force-dynamic';
import {
  PTN_CATEGORIES, PTN_CATEGORY_CODES, PTN_VILLES, PTN_PRIORITES, PTN_STATUTS,
  PTN_RESPONSABLES, PTN_TYPE_INTERACTIONS, PTN_STATUTS_PAIEMENT, PTN_ATTRIBUT_SCHEMAS,
} from '@/lib/partenaires';

/** Serves the reference data that drives all module dropdowns (§3). */
export async function GET() {
  try {
    await requireTenant();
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
  } catch (err: any) {
    if (err.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
