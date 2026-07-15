/**
 * Shared reference data + computed-field helpers for the "Partenaires" module.
 *
 * This is the single source of truth for the dropdowns across the module (§3 of
 * the spec) and for the financial calculations (§5). It is imported by BOTH the
 * server (route handlers + schema seed) and the client panel, so the UI and the
 * API never drift apart.
 *
 * Currency: MAD · Dates: DD/MM/YYYY (formatting helpers live in the panel).
 */

// ─── Reference data (drives the dropdowns) ────────────────────────────────────

export const PTN_CATEGORIES = [
  'Hébergement',
  'Transport',
  'Activités',
  'Restauration',
  'Musique & Animation',
  'Photo & Vidéo',
  'Bien-être',
  'Lieux Événementiels',
] as const;

export type PtnCategorie = (typeof PTN_CATEGORIES)[number];

/** Catégorie → code used in ID generation (HEB, TR, AC, …). */
export const PTN_CATEGORY_CODES: Record<string, string> = {
  'Hébergement': 'HEB',
  'Transport': 'TR',
  'Activités': 'AC',
  'Restauration': 'RS',
  'Musique & Animation': 'DJ',
  'Photo & Vidéo': 'PH',
  'Bien-être': 'SP',
  'Lieux Événementiels': 'LE',
};

export const PTN_VILLES = [
  { code: 'MAR', name: 'Marrakech' },
  { code: 'AGA', name: 'Agafay' },
  { code: 'ESS', name: 'Essaouira' },
  { code: 'CAS', name: 'Casablanca' },
  { code: 'RAB', name: 'Rabat' },
  { code: 'TAN', name: 'Tanger' },
  { code: 'FES', name: 'Fes' },
  { code: 'OUA', name: 'Ouarzazate' },
] as const;

export const PTN_PRIORITES = [
  { value: 'P1', label: '★★★ P1 - Ultra VIP', stars: 3 },
  { value: 'P2', label: '★★ P2 - Premium', stars: 2 },
  { value: 'P3', label: '★ P3 - Standard', stars: 1 },
] as const;

export const PTN_STATUTS = ['En discussion', 'Actif', 'Suspendu', 'Contrat Expiré'] as const;

export const PTN_RESPONSABLES = ['Sami', 'Elena', 'Youssef', 'Chloé'] as const;

export const PTN_TYPE_INTERACTIONS = [
  'Réunion',
  'Appel',
  'Email',
  'WhatsApp',
  'Visite',
  'Autre',
] as const;

export const PTN_STATUTS_PAIEMENT = ['Dû', 'Payé'] as const;

export const PTN_TVA_RATE = 0.2; // TVA 20 % on devis

// ─── Per-type catalogue attributes (the JSONB extras, §4) ─────────────────────

export type PtnAttrField = {
  key: string;
  label: string;
  type: 'text' | 'number' | 'bool';
};

export const PTN_ATTRIBUT_SCHEMAS: Record<string, PtnAttrField[]> = {
  'Hébergement': [
    { key: 'nom_chambre', label: 'Nom chambre', type: 'text' },
    { key: 'type_chambre', label: 'Type chambre', type: 'text' },
    { key: 'capacite', label: 'Capacité', type: 'number' },
    { key: 'petit_dejeuner', label: 'Petit-déjeuner', type: 'bool' },
    { key: 'piscine', label: 'Piscine', type: 'bool' },
    { key: 'spa', label: 'Spa', type: 'bool' },
  ],
  'Transport': [
    { key: 'vehicule', label: 'Véhicule', type: 'text' },
    { key: 'places', label: 'Places', type: 'number' },
    { key: 'prix_aeroport', label: 'Prix aéroport', type: 'number' },
    { key: 'prix_demi_journee', label: 'Prix demi-journée', type: 'number' },
    { key: 'prix_journee', label: 'Prix journée', type: 'number' },
  ],
  'Activités': [
    { key: 'activite', label: 'Activité', type: 'text' },
    { key: 'duree', label: 'Durée', type: 'text' },
  ],
  'Restauration': [
    { key: 'type', label: 'Type', type: 'text' },
    { key: 'capacite', label: 'Capacité', type: 'number' },
    { key: 'prix_moyen', label: 'Prix moyen', type: 'number' },
  ],
  'Musique & Animation': [
    { key: 'type_animation', label: "Type d'animation", type: 'text' },
    { key: 'tarif_public', label: 'Tarif public', type: 'number' },
    { key: 'tarif_emc', label: 'Tarif EMC', type: 'number' },
  ],
  'Photo & Vidéo': [
    { key: 'type', label: 'Type', type: 'text' },
    { key: 'tarif_demi_journee', label: 'Tarif demi-journée', type: 'number' },
    { key: 'tarif_journee', label: 'Tarif journée', type: 'number' },
    { key: 'drone', label: 'Drone', type: 'bool' },
  ],
  'Bien-être': [
    { key: 'service', label: 'Service', type: 'text' },
    { key: 'duree', label: 'Durée', type: 'text' },
  ],
  'Lieux Événementiels': [
    { key: 'capacite', label: 'Capacité', type: 'number' },
    { key: 'prix_location', label: 'Prix location', type: 'number' },
  ],
};

// ─── Computed-field helpers (§5) ──────────────────────────────────────────────

const toNum = (v: unknown): number | null => {
  if (v === null || typeof v === 'undefined' || v === '') return null;
  const n = typeof v === 'number' ? v : parseFloat(String(v));
  return Number.isFinite(n) ? n : null;
};

/**
 * Catalogue commission = 1 − (prix_emc / prix_public), returned as a percentage.
 *
 * ⚠️ Guards against the source-file bug: if prix_public is 0 or null, return null
 * (never a #REF!/divide-by-zero error). Computed server-side, never hardcoded.
 */
export function computeCommission(prixPublic: unknown, prixEmc: unknown): number | null {
  const pub = toNum(prixPublic);
  const emc = toNum(prixEmc);
  if (pub === null || pub === 0) return null;
  if (emc === null) return null;
  return Math.round((1 - emc / pub) * 100 * 100) / 100; // % rounded to 2 dp
}

/** Realized margin for a commission row. */
export function computeMarge(prixAchat: unknown, prixVente: unknown) {
  const achat = toNum(prixAchat) ?? 0;
  const vente = toNum(prixVente) ?? 0;
  const marge = vente - achat;
  const pourcentage = vente !== 0 ? Math.round((marge / vente) * 100 * 100) / 100 : 0;
  return { marge, pourcentage_marge: pourcentage };
}

/**
 * Santé Compte — derived on read, never stored.
 *  - prochaine_relance empty  → ''      (blank)
 *  - prochaine_relance < today → 'retard' (🚨 RETARD, red)
 *  - otherwise                 → 'ok'    (✅ OK, green)
 */
export function computeSanteCompte(prochaineRelance: unknown): '' | 'retard' | 'ok' {
  if (!prochaineRelance) return '';
  const d = new Date(String(prochaineRelance));
  if (Number.isNaN(d.getTime())) return '';
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  d.setHours(0, 0, 0, 0);
  return d.getTime() < today.getTime() ? 'retard' : 'ok';
}

/** Per-line devis maths. */
export function computeDevisLine(quantite: unknown, prixUAchat: unknown, prixUVente: unknown) {
  const q = toNum(quantite) ?? 0;
  const achat = toNum(prixUAchat) ?? 0;
  const vente = toNum(prixUVente) ?? 0;
  return {
    sous_total_client: q * vente,
    marge_generee: (vente - achat) * q,
  };
}

/** Header totals from an array of lines (each already carrying sous_total/marge). */
export function computeDevisTotals(
  lines: Array<{ sous_total_client?: number; marge_generee?: number }>
) {
  const total_client_ht = lines.reduce((s, l) => s + (toNum(l.sous_total_client) ?? 0), 0);
  const total_marge_emc = lines.reduce((s, l) => s + (toNum(l.marge_generee) ?? 0), 0);
  const tva = total_client_ht * PTN_TVA_RATE;
  const total_ttc = total_client_ht + tva;
  return { total_client_ht, total_marge_emc, tva, total_ttc };
}
