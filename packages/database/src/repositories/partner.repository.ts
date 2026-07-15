import type * as mariadb from 'mariadb';
import { query, queryRows, queryOne, withTransaction } from '../pool';
import type {
  Partner, PartnerContact, CatalogueItem, Commission, SuiviCommercial, Devis, DevisLigne,
  CreatePartnerInput, UpdatePartnerInput,
  CreatePartnerContactInput, UpdatePartnerContactInput,
  CreateCatalogueInput, UpdateCatalogueInput,
  CreateCommissionInput, UpdateCommissionInput,
  CreateSuiviInput, UpdateSuiviInput,
  CreateDevisInput, UpdateDevisInput,
  PartnerFilters, PartnerDashboard,
} from '@crm/core';

const toNum = (v: unknown): number | null => {
  if (v === null || v === undefined || v === '') return null;
  const n = typeof v === 'number' ? v : parseFloat(String(v));
  return Number.isFinite(n) ? n : null;
};

const computeCommission = (prixPublic: unknown, prixEmc: unknown): number | null => {
  const pub = toNum(prixPublic);
  const emc = toNum(prixEmc);
  if (pub === null || pub === 0) return null;
  if (emc === null) return null;
  return Math.round((1 - emc / pub) * 100 * 100) / 100;
};

const computeMarge = (prixAchat: unknown, prixVente: unknown) => {
  const achat = toNum(prixAchat) ?? 0;
  const vente = toNum(prixVente) ?? 0;
  const marge = vente - achat;
  const pourcentage = vente !== 0 ? Math.round((marge / vente) * 100 * 100) / 100 : 0;
  return { marge, pourcentageMarge: pourcentage };
};

const computeDevisLine = (quantite: unknown, prixUAchat: unknown, prixUVente: unknown) => {
  const q = toNum(quantite) ?? 0;
  const achat = toNum(prixUAchat) ?? 0;
  const vente = toNum(prixUVente) ?? 0;
  return { sousTotalClient: q * vente, margeGeneree: (vente - achat) * q };
};

const computeDevisTotals = (lines: Array<{ sousTotalClient?: number; margeGeneree?: number }>) => {
  const totalClientHt = lines.reduce((s, l) => s + (toNum(l.sousTotalClient) ?? 0), 0);
  const totalMargeEmc = lines.reduce((s, l) => s + (toNum(l.margeGeneree) ?? 0), 0);
  const tva = totalClientHt * 0.2;
  const totalTtc = totalClientHt + tva;
  return { totalClientHt, totalMargeEmc, tva, totalTtc };
};

function safeJson(s: string | null | unknown): unknown {
  if (typeof s !== 'string') return s ?? null;
  try { return JSON.parse(s); } catch { return null; }
}

// ─── Partners ─────────────────────────────────────────────────────────────────

function mapPartner(row: Record<string, unknown>): Partner {
  return {
    id: row.id as string,
    tenantId: Number(row.tenant_id),
    nomCommercial: row.nom_commercial as string,
    categorie: row.categorie as Partner['categorie'],
    sousCategorie: row.sous_categorie as string | null,
    ville: row.ville as string | null,
    adresse: row.adresse as string | null,
    priorite: row.priorite as Partner['priorite'],
    statut: (row.statut as Partner['statut']) || 'En discussion',
    commissionStandard: toNum(row.commission_standard),
    contratSigne: Number(row.contrat_signe) === 1,
    dateSignature: row.date_signature as string | null,
    dateExpiration: row.date_expiration as string | null,
    responsableEmc: row.responsable_emc as string | null,
    dernierContact: row.dernier_contact as string | null,
    prochaineRelance: row.prochaine_relance as string | null,
    siteWeb: row.site_web as string | null,
    instagram: row.instagram as string | null,
    googleMaps: row.google_maps as string | null,
    tags: row.tags ? (typeof row.tags === 'string' ? (safeJson(row.tags) as string[]) ?? [] : row.tags as string[]) : [],
    notes: row.notes as string | null,
    createdAt: new Date(row.created_at as string),
    updatedAt: new Date(row.updated_at as string),
  };
}

function mapPartnerContact(row: Record<string, unknown>): PartnerContact {
  return {
    id: row.id as string,
    tenantId: Number(row.tenant_id),
    partenaireId: row.partenaire_id as string,
    nom: row.nom as string,
    fonction: row.fonction as string | null,
    telephone: row.telephone as string | null,
    whatsapp: Number(row.whatsapp) === 1,
    email: row.email as string | null,
    langues: row.langues as string | null,
    contactPrincipal: Number(row.contact_principal) === 1,
    notes: row.notes as string | null,
    createdAt: new Date(row.created_at as string),
    updatedAt: new Date(row.updated_at as string),
  };
}

function mapCatalogue(row: Record<string, unknown>): CatalogueItem {
  return {
    id: Number(row.id),
    tenantId: Number(row.tenant_id),
    code: row.code as string | null,
    partenaireId: row.partenaire_id as string,
    typeService: row.type_service as string,
    designation: row.designation as string,
    prixEPublic: toNum(row.prix_public),
    prixEEmc: toNum(row.prix_emc),
    conditions: row.conditions as string | null,
    attributs: row.attributs ? (typeof row.attributs === 'string' ? (safeJson(row.attributs) as Record<string, unknown>) ?? {} : row.attributs as Record<string, unknown>) : {},
    commission: computeCommission(row.prix_public, row.prix_emc),
    createdAt: new Date(row.created_at as string),
    updatedAt: new Date(row.updated_at as string),
  };
}

function mapCommission(row: Record<string, unknown>): Commission {
  const m = computeMarge(row.prix_achat, row.prix_vente);
  return {
    id: Number(row.id),
    tenantId: Number(row.tenant_id),
    date: row.date as string | null,
    partenaireId: row.partenaire_id as string,
    service: row.service as string | null,
    prixAchat: toNum(row.prix_achat),
    prixVente: toNum(row.prix_vente),
    statutPaiement: (row.statut_paiement as string) || 'Dû',
    marge: m.marge,
    pourcentageMarge: m.pourcentageMarge,
    createdAt: new Date(row.created_at as string),
  };
}

function mapSuivi(row: Record<string, unknown>): SuiviCommercial {
  return {
    id: Number(row.id),
    tenantId: Number(row.tenant_id),
    dateAction: row.date_action as string | null,
    partenaireId: row.partenaire_id as string,
    typeInteraction: row.type_interaction as string | null,
    compteRendu: row.compte_rendu as string | null,
    responsableEmc: row.responsable_emc as string | null,
    dateRelance: row.date_relance as string | null,
    createdAt: new Date(row.created_at as string),
  };
}

function mapDevisLigne(row: Record<string, unknown>): DevisLigne {
  const line = computeDevisLine(row.quantite, row.prix_u_achat, row.prix_u_vente);
  return {
    id: Number(row.id),
    tenantId: Number(row.tenant_id),
    devisId: Number(row.devis_id),
    catalogueId: row.catalogue_id != null ? Number(row.catalogue_id) : null,
    categorieService: row.categorie_service as string | null,
    fournisseur: row.fournisseur as string | null,
    designationProduit: row.designation_produit as string | null,
    quantite: Number(row.quantite) || 1,
    prixAchat: toNum(row.prix_u_achat),
    prixVente: toNum(row.prix_u_vente),
    sortOrder: Number(row.sort_order) || 0,
    sousTotalClient: line.sousTotalClient,
    margeGeneree: line.margeGeneree,
  };
}

// ─── ID Generation ────────────────────────────────────────────────────────────

async function nextPrefixedId(
  table: string,
  prefix: string,
  conn?: mariadb.Connection,
  tenantId?: number,
): Promise<string> {
  const sql = `SELECT id FROM ${table} WHERE id LIKE ?${tenantId ? ' AND tenant_id = ?' : ''} ORDER BY CAST(SUBSTRING(id, ${prefix.length + 2}) AS UNSIGNED) DESC LIMIT 1`;
  const params: unknown[] = [`${prefix}-%`];
  if (tenantId) params.push(tenantId);
  const rows = conn
    ? ((await conn.query(sql, params)) as Array<{ id?: string }>)
    : await queryRows<{ id?: string }>(sql, params);
  let n = 0;
  const last = Array.isArray(rows) ? rows[0]?.id : undefined;
  if (last) {
    const m = String(last).match(/(\d+)$/);
    if (m) n = parseInt(m[1], 10);
  }
  return `${prefix}-${String(n + 1).padStart(3, '0')}`;
}

// ─── Partner CRUD ─────────────────────────────────────────────────────────────

export async function listPartners(tenantId: number, filters?: PartnerFilters): Promise<Partner[]> {
  const where = ['p.tenant_id = ?'];
  const params: unknown[] = [tenantId];

  if (filters?.search) {
    where.push('p.nom_commercial LIKE ?');
    params.push(`%${filters.search}%`);
  }
  if (filters?.categorie) {
    where.push('p.categorie = ?');
    params.push(filters.categorie);
  }
  if (filters?.ville) {
    where.push('p.ville = ?');
    params.push(filters.ville);
  }
  if (filters?.priorite) {
    where.push('p.priorite = ?');
    params.push(filters.priorite);
  }
  if (filters?.statut) {
    where.push('p.statut = ?');
    params.push(filters.statut);
  }
  if (filters?.responsable) {
    where.push('p.responsable_emc = ?');
    params.push(filters.responsable);
  }

  const limit = filters?.limit || 1000;
  const rows = await queryRows(
    `SELECT p.* FROM ptn_partenaires p WHERE ${where.join(' AND ')} ORDER BY p.id ASC LIMIT ${limit}`,
    params,
  );
  return rows.map(mapPartner);
}

export async function getPartnerById(tenantId: number, id: string): Promise<Partner | null> {
  const row = await queryOne('SELECT * FROM ptn_partenaires WHERE id = ? AND tenant_id = ?', [id, tenantId]);
  return row ? mapPartner(row) : null;
}

export async function createPartner(tenantId: number, input: CreatePartnerInput): Promise<Partner> {
  return withTransaction(async (conn) => {
    const newId = await nextPrefixedId('ptn_partenaires', 'PTN', conn, tenantId);
    const tags = input.tags ? JSON.stringify(input.tags) : null;
    await conn.query(
      `INSERT INTO ptn_partenaires
        (id, tenant_id, nom_commercial, categorie, sous_categorie, ville, adresse, priorite, statut,
         commission_standard, contrat_signe, date_signature, date_expiration, responsable_emc,
         dernier_contact, prochaine_relance, site_web, instagram, google_maps, tags, notes)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [
        newId, tenantId, input.nomCommercial, input.categorie ?? null, input.sousCategorie ?? null,
        input.ville ?? null, input.adresse ?? null, input.priorite ?? null, input.statut || 'En discussion',
        input.commissionStandard ?? null, input.contratSigne ? 1 : 0,
        input.dateSignature ?? null, input.dateExpiration ?? null, input.responsableEmc ?? null,
        input.dernierContact ?? null, input.prochaineRelance ?? null, input.siteWeb ?? null,
        input.instagram ?? null, input.googleMaps ?? null, tags, input.notes ?? null,
      ],
    );
    return getPartnerById(tenantId, newId) as Promise<Partner>;
  });
}

export async function updatePartner(tenantId: number, id: string, input: UpdatePartnerInput): Promise<Partner | null> {
  const allowed = [
    'nom_commercial', 'categorie', 'sous_categorie', 'ville', 'adresse', 'priorite', 'statut',
    'commission_standard', 'contrat_signe', 'date_signature', 'date_expiration', 'responsable_emc',
    'dernier_contact', 'prochaine_relance', 'site_web', 'instagram', 'google_maps', 'notes',
  ];

  const fieldMap: Record<string, string> = {
    nom_commercial: 'nomCommercial', sous_categorie: 'sousCategorie', commission_standard: 'commissionStandard',
    contrat_signe: 'contratSigne', date_signature: 'dateSignature', date_expiration: 'dateExpiration',
    responsable_emc: 'responsableEmc', dernier_contact: 'dernierContact', prochaine_relance: 'prochaineRelance',
    site_web: 'siteWeb', google_maps: 'googleMaps',
  };

  const sets: string[] = [];
  const vals: unknown[] = [];

  for (const col of allowed) {
    const camelKey = fieldMap[col] || col;
    if (camelKey in input) {
      sets.push(`${col} = ?`);
      if (col === 'contrat_signe') vals.push((input as any).contratSigne ? 1 : 0);
      else vals.push((input as any)[camelKey] ?? null);
    }
  }

  if ('tags' in input) {
    sets.push('tags = ?');
    vals.push(input.tags ? JSON.stringify(input.tags) : null);
  }

  if (sets.length === 0) return getPartnerById(tenantId, id);
  vals.push(id, tenantId);
  await query(`UPDATE ptn_partenaires SET ${sets.join(', ')} WHERE id = ? AND tenant_id = ?`, vals);
  return getPartnerById(tenantId, id);
}

export async function deletePartner(tenantId: number, id: string): Promise<boolean> {
  await query('DELETE FROM ptn_contacts WHERE partenaire_id = ? AND tenant_id = ?', [id, tenantId]);
  await query('DELETE FROM ptn_catalogue WHERE partenaire_id = ? AND tenant_id = ?', [id, tenantId]);
  await query('DELETE FROM ptn_commissions WHERE partenaire_id = ? AND tenant_id = ?', [id, tenantId]);
  await query('DELETE FROM ptn_suivi_commercial WHERE partenaire_id = ? AND tenant_id = ?', [id, tenantId]);
  const result = await query('DELETE FROM ptn_partenaires WHERE id = ? AND tenant_id = ?', [id, tenantId]) as { affectedRows?: number };
  return (result?.affectedRows ?? 0) > 0;
}

export async function getPartnerDetail(tenantId: number, id: string) {
  const partner = await getPartnerById(tenantId, id);
  if (!partner) return null;

  const [contacts, catalogue, commissions, suivi] = await Promise.all([
    queryRows('SELECT * FROM ptn_contacts WHERE partenaire_id = ? AND tenant_id = ? ORDER BY contact_principal DESC, nom ASC', [id, tenantId]),
    queryRows('SELECT * FROM ptn_catalogue WHERE partenaire_id = ? AND tenant_id = ? ORDER BY type_service, designation', [id, tenantId]),
    queryRows('SELECT * FROM ptn_commissions WHERE partenaire_id = ? AND tenant_id = ? ORDER BY date DESC', [id, tenantId]),
    queryRows('SELECT * FROM ptn_suivi_commercial WHERE partenaire_id = ? AND tenant_id = ? ORDER BY date_action DESC', [id, tenantId]),
  ]);

  return {
    partner,
    contacts: contacts.map(mapPartnerContact),
    catalogue: catalogue.map(mapCatalogue),
    commissions: commissions.map(mapCommission),
    suivi: suivi.map(mapSuivi),
  };
}

// ─── Partner Contacts ─────────────────────────────────────────────────────────

export async function listPartnerContacts(tenantId: number, filters?: { partenaireId?: string; limit?: number }): Promise<PartnerContact[]> {
  const where = ['c.tenant_id = ?'];
  const params: unknown[] = [tenantId];

  if (filters?.partenaireId) {
    where.push('c.partenaire_id = ?');
    params.push(filters.partenaireId);
  }

  const limit = filters?.limit || 1000;
  const rows = await queryRows(
    `SELECT c.* FROM ptn_contacts c WHERE ${where.join(' AND ')} ORDER BY c.contact_principal DESC, c.nom ASC LIMIT ${limit}`,
    params,
  );
  return rows.map(mapPartnerContact);
}

export async function createPartnerContact(tenantId: number, input: CreatePartnerContactInput): Promise<PartnerContact> {
  return withTransaction(async (conn) => {
    const newId = await nextPrefixedId('ptn_contacts', 'CON', conn, tenantId);
    if (input.contactPrincipal) {
      await conn.query('UPDATE ptn_contacts SET contact_principal = 0 WHERE partenaire_id = ? AND tenant_id = ?', [input.partenaireId, tenantId]);
    }
    await conn.query(
      `INSERT INTO ptn_contacts (id, tenant_id, partenaire_id, nom, fonction, telephone, whatsapp, email, langues, contact_principal, notes)
       VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
      [
        newId, tenantId, input.partenaireId, input.nom, input.fonction ?? null,
        input.telephone ?? null, input.whatsapp ? 1 : 0, input.email ?? null,
        input.langues ?? null, input.contactPrincipal ? 1 : 0, input.notes ?? null,
      ],
    );
    const row = await queryOne('SELECT * FROM ptn_contacts WHERE id = ? AND tenant_id = ?', [newId, tenantId]);
    return mapPartnerContact(row!);
  });
}

export async function updatePartnerContact(tenantId: number, id: string, input: UpdatePartnerContactInput): Promise<PartnerContact | null> {
  const allowed = ['nom', 'fonction', 'telephone', 'whatsapp', 'email', 'langues', 'contact_principal', 'notes'];
  const fieldMap: Record<string, string> = { contact_principal: 'contactPrincipal' };

  const sets: string[] = [];
  const vals: unknown[] = [];

  for (const col of allowed) {
    const camelKey = fieldMap[col] || col;
    if (camelKey in input) {
      sets.push(`${col} = ?`);
      if (col === 'whatsapp') vals.push((input as any).whatsapp ? 1 : 0);
      else if (col === 'contact_principal') vals.push((input as any).contactPrincipal ? 1 : 0);
      else vals.push((input as any)[camelKey] ?? null);
    }
  }

  if (sets.length === 0) {
    const row = await queryOne('SELECT * FROM ptn_contacts WHERE id = ? AND tenant_id = ?', [id, tenantId]);
    return row ? mapPartnerContact(row) : null;
  }
  vals.push(id, tenantId);
  await query(`UPDATE ptn_contacts SET ${sets.join(', ')} WHERE id = ? AND tenant_id = ?`, vals);
  const row = await queryOne('SELECT * FROM ptn_contacts WHERE id = ? AND tenant_id = ?', [id, tenantId]);
  return row ? mapPartnerContact(row) : null;
}

export async function deletePartnerContact(tenantId: number, id: string): Promise<boolean> {
  const result = await query('DELETE FROM ptn_contacts WHERE id = ? AND tenant_id = ?', [id, tenantId]) as { affectedRows?: number };
  return (result?.affectedRows ?? 0) > 0;
}

// ─── Catalogue ────────────────────────────────────────────────────────────────

export async function listCatalogue(tenantId: number, filters?: { partenaireId?: string; typeService?: string; search?: string; limit?: number }): Promise<CatalogueItem[]> {
  const where = ['c.tenant_id = ?'];
  const params: unknown[] = [tenantId];

  if (filters?.partenaireId) {
    where.push('c.partenaire_id = ?');
    params.push(filters.partenaireId);
  }
  if (filters?.typeService) {
    where.push('c.type_service = ?');
    params.push(filters.typeService);
  }
  if (filters?.search) {
    where.push('(c.designation LIKE ? OR p.nom_commercial LIKE ?)');
    params.push(`%${filters.search}%`, `%${filters.search}%`);
  }

  const limit = filters?.limit || 2000;
  const rows = await queryRows(
    `SELECT c.* FROM ptn_catalogue c
     LEFT JOIN ptn_partenaires p ON p.id = c.partenaire_id
     WHERE ${where.join(' AND ')} ORDER BY c.type_service, c.designation LIMIT ${limit}`,
    params,
  );
  return rows.map(mapCatalogue);
}

export async function createCatalogue(tenantId: number, input: CreateCatalogueInput): Promise<CatalogueItem> {
  const partner = await queryOne('SELECT nom_commercial FROM ptn_partenaires WHERE id = ? AND tenant_id = ?', [input.partenaireId, tenantId]);
  const code = `${(partner as any)?.nom_commercial ?? ''} | ${input.designation}`;
  const attributs = input.attributs ? JSON.stringify(input.attributs) : null;

  const result = await query(
    `INSERT INTO ptn_catalogue (tenant_id, code, partenaire_id, type_service, designation, prix_public, prix_emc, conditions, attributs)
     VALUES (?,?,?,?,?,?,?,?,?)`,
    [tenantId, code, input.partenaireId, input.typeService, input.designation,
     input.prixPublic ?? null, input.prixEEmc ?? null, input.conditions ?? null, attributs],
  ) as { insertId: number | bigint };

  const row = await queryOne('SELECT * FROM ptn_catalogue WHERE id = ?', [Number(result.insertId)]);
  return mapCatalogue(row!);
}

export async function updateCatalogue(tenantId: number, id: number, input: UpdateCatalogueInput): Promise<CatalogueItem | null> {
  const allowed = ['type_service', 'designation', 'prix_public', 'prix_emc', 'conditions'];
  const fieldMap: Record<string, string> = { prix_public: 'prixPublic', prix_emc: 'prixEEmc' };

  const sets: string[] = [];
  const vals: unknown[] = [];

  for (const col of allowed) {
    const camelKey = fieldMap[col] || col;
    if (camelKey in input) {
      sets.push(`${col} = ?`);
      vals.push((input as any)[camelKey] ?? null);
    }
  }

  if ('attributs' in input) {
    sets.push('attributs = ?');
    vals.push(input.attributs ? JSON.stringify(input.attributs) : null);
  }

  if (sets.length === 0) {
    const row = await queryOne('SELECT * FROM ptn_catalogue WHERE id = ? AND tenant_id = ?', [id, tenantId]);
    return row ? mapCatalogue(row) : null;
  }
  vals.push(id, tenantId);
  await query(`UPDATE ptn_catalogue SET ${sets.join(', ')} WHERE id = ? AND tenant_id = ?`, vals);
  const row = await queryOne('SELECT * FROM ptn_catalogue WHERE id = ? AND tenant_id = ?', [id, tenantId]);
  return row ? mapCatalogue(row) : null;
}

export async function deleteCatalogue(tenantId: number, id: number): Promise<boolean> {
  const result = await query('DELETE FROM ptn_catalogue WHERE id = ? AND tenant_id = ?', [id, tenantId]) as { affectedRows?: number };
  return (result?.affectedRows ?? 0) > 0;
}

// ─── Commissions ──────────────────────────────────────────────────────────────

export async function listCommissions(tenantId: number, filters?: { partenaireId?: string; statutPaiement?: string; from?: string; to?: string; limit?: number }): Promise<Commission[]> {
  const where = ['c.tenant_id = ?'];
  const params: unknown[] = [tenantId];

  if (filters?.partenaireId) {
    where.push('c.partenaire_id = ?');
    params.push(filters.partenaireId);
  }
  if (filters?.statutPaiement) {
    where.push('c.statut_paiement = ?');
    params.push(filters.statutPaiement);
  }
  if (filters?.from) {
    where.push('c.date >= ?');
    params.push(filters.from);
  }
  if (filters?.to) {
    where.push('c.date <= ?');
    params.push(filters.to);
  }

  const limit = filters?.limit || 2000;
  const rows = await queryRows(
    `SELECT c.* FROM ptn_commissions c WHERE ${where.join(' AND ')} ORDER BY c.date DESC, c.id DESC LIMIT ${limit}`,
    params,
  );
  return rows.map(mapCommission);
}

export async function createCommission(tenantId: number, input: CreateCommissionInput): Promise<Commission> {
  const result = await query(
    `INSERT INTO ptn_commissions (tenant_id, date, partenaire_id, service, prix_achat, prix_vente, statut_paiement)
     VALUES (?,?,?,?,?,?,?)`,
    [tenantId, input.date || new Date().toISOString().slice(0, 10), input.partenaireId,
     input.service ?? null, input.prixAchat ?? null, input.prixVente ?? null,
     input.statutPaiement || 'Dû'],
  ) as { insertId: number | bigint };

  const row = await queryOne('SELECT * FROM ptn_commissions WHERE id = ?', [Number(result.insertId)]);
  return mapCommission(row!);
}

export async function updateCommission(tenantId: number, id: number, input: UpdateCommissionInput): Promise<Commission | null> {
  const allowed = ['date', 'service', 'prix_achat', 'prix_vente', 'statut_paiement'];
  const fieldMap: Record<string, string> = { prix_achat: 'prixAchat', prix_vente: 'prixVente', statut_paiement: 'statutPaiement' };

  const sets: string[] = [];
  const vals: unknown[] = [];

  for (const col of allowed) {
    const camelKey = fieldMap[col] || col;
    if (camelKey in input) {
      sets.push(`${col} = ?`);
      vals.push((input as any)[camelKey] ?? null);
    }
  }

  if (sets.length === 0) {
    const row = await queryOne('SELECT * FROM ptn_commissions WHERE id = ? AND tenant_id = ?', [id, tenantId]);
    return row ? mapCommission(row) : null;
  }
  vals.push(id, tenantId);
  await query(`UPDATE ptn_commissions SET ${sets.join(', ')} WHERE id = ? AND tenant_id = ?`, vals);
  const row = await queryOne('SELECT * FROM ptn_commissions WHERE id = ? AND tenant_id = ?', [id, tenantId]);
  return row ? mapCommission(row) : null;
}

export async function deleteCommission(tenantId: number, id: number): Promise<boolean> {
  const result = await query('DELETE FROM ptn_commissions WHERE id = ? AND tenant_id = ?', [id, tenantId]) as { affectedRows?: number };
  return (result?.affectedRows ?? 0) > 0;
}

// ─── Suivi Commercial ─────────────────────────────────────────────────────────

export async function listSuivi(tenantId: number, filters?: { partenaireId?: string; responsable?: string; limit?: number }): Promise<SuiviCommercial[]> {
  const where = ['s.tenant_id = ?'];
  const params: unknown[] = [tenantId];

  if (filters?.partenaireId) {
    where.push('s.partenaire_id = ?');
    params.push(filters.partenaireId);
  }
  if (filters?.responsable) {
    where.push('s.responsable_emc = ?');
    params.push(filters.responsable);
  }

  const limit = filters?.limit || 2000;
  const rows = await queryRows(
    `SELECT s.* FROM ptn_suivi_commercial s WHERE ${where.join(' AND ')} ORDER BY s.date_action DESC, s.id DESC LIMIT ${limit}`,
    params,
  );
  return rows.map(mapSuivi);
}

export async function createSuivi(tenantId: number, input: CreateSuiviInput): Promise<SuiviCommercial> {
  const result = await query(
    `INSERT INTO ptn_suivi_commercial (tenant_id, date_action, partenaire_id, type_interaction, compte_rendu, responsable_emc, date_relance)
     VALUES (?,?,?,?,?,?,?)`,
    [tenantId, input.dateAction || new Date().toISOString().slice(0, 10), input.partenaireId,
     input.typeInteraction ?? null, input.compteRendu ?? null, input.responsableEmc ?? null,
     input.dateRelance ?? null],
  ) as { insertId: number | bigint };

  const row = await queryOne('SELECT * FROM ptn_suivi_commercial WHERE id = ?', [Number(result.insertId)]);
  return mapSuivi(row!);
}

export async function updateSuivi(tenantId: number, id: number, input: UpdateSuiviInput): Promise<SuiviCommercial | null> {
  const allowed = ['date_action', 'type_interaction', 'compte_rendu', 'responsable_emc', 'date_relance'];
  const fieldMap: Record<string, string> = { date_action: 'dateAction', type_interaction: 'typeInteraction', compte_rendu: 'compteRendu', responsable_emc: 'responsableEmc', date_relance: 'dateRelance' };

  const sets: string[] = [];
  const vals: unknown[] = [];

  for (const col of allowed) {
    const camelKey = fieldMap[col] || col;
    if (camelKey in input) {
      sets.push(`${col} = ?`);
      vals.push((input as any)[camelKey] ?? null);
    }
  }

  if (sets.length === 0) {
    const row = await queryOne('SELECT * FROM ptn_suivi_commercial WHERE id = ? AND tenant_id = ?', [id, tenantId]);
    return row ? mapSuivi(row) : null;
  }
  vals.push(id, tenantId);
  await query(`UPDATE ptn_suivi_commercial SET ${sets.join(', ')} WHERE id = ? AND tenant_id = ?`, vals);
  const row = await queryOne('SELECT * FROM ptn_suivi_commercial WHERE id = ? AND tenant_id = ?', [id, tenantId]);
  return row ? mapSuivi(row) : null;
}

export async function deleteSuivi(tenantId: number, id: number): Promise<boolean> {
  const result = await query('DELETE FROM ptn_suivi_commercial WHERE id = ? AND tenant_id = ?', [id, tenantId]) as { affectedRows?: number };
  return (result?.affectedRows ?? 0) > 0;
}

// ─── Devis ────────────────────────────────────────────────────────────────────

export async function listDevis(tenantId: number): Promise<Devis[]> {
  const devisRows = await queryRows('SELECT * FROM ptn_devis WHERE tenant_id = ? ORDER BY id DESC LIMIT 1000', [tenantId]);
  if (devisRows.length === 0) return [];

  const allLines = await queryRows('SELECT * FROM ptn_devis_lignes WHERE tenant_id = ? ORDER BY sort_order ASC, id ASC', [tenantId]);

  const byDevis = new Map<number, Record<string, unknown>[]>();
  for (const l of allLines) {
    const did = Number(l.devis_id);
    if (!byDevis.has(did)) byDevis.set(did, []);
    byDevis.get(did)!.push(l);
  }

  return devisRows.map((d) => {
    const lines = (byDevis.get(Number(d.id)) ?? []).map(mapDevisLigne);
    return {
      id: Number(d.id),
      tenantId: Number(d.tenant_id),
      dateDevis: d.date_devis as string | null,
      clientEvenement: d.client_evenement as string | null,
      lignes: lines,
      totals: computeDevisTotals(lines),
      nbLignes: lines.length,
      createdAt: new Date(d.created_at as string),
      updatedAt: new Date(d.updated_at as string),
    };
  });
}

export async function getDevisById(tenantId: number, id: number): Promise<Devis | null> {
  const d = await queryOne('SELECT * FROM ptn_devis WHERE id = ? AND tenant_id = ?', [id, tenantId]);
  if (!d) return null;

  const lines = (await queryRows('SELECT * FROM ptn_devis_lignes WHERE devis_id = ? AND tenant_id = ? ORDER BY sort_order ASC, id ASC', [id, tenantId]))
    .map(mapDevisLigne);

  return {
    id: Number(d.id),
    tenantId: Number(d.tenant_id),
    dateDevis: d.date_devis as string | null,
    clientEvenement: d.client_evenement as string | null,
    lignes: lines,
    totals: computeDevisTotals(lines),
    nbLignes: lines.length,
    createdAt: new Date(d.created_at as string),
    updatedAt: new Date(d.updated_at as string),
  };
}

export async function createDevis(tenantId: number, input: CreateDevisInput): Promise<Devis> {
  return withTransaction(async (conn) => {
    const res = (await conn.query(
      'INSERT INTO ptn_devis (tenant_id, date_devis, client_evenement) VALUES (?, ?, ?)',
      [tenantId, input.dateDevis || new Date().toISOString().slice(0, 10), input.clientEvenement ?? null],
    )) as { insertId: number | bigint };
    const devisId = Number(res.insertId);

    let sort = 0;
    const lignes = input.lignes ?? [];
    for (const l of lignes) {
      await conn.query(
        `INSERT INTO ptn_devis_lignes (tenant_id, devis_id, catalogue_id, categorie_service, fournisseur, designation_produit, quantite, prix_u_achat, prix_u_vente, sort_order)
         VALUES (?,?,?,?,?,?,?,?,?,?)`,
        [tenantId, devisId, l.catalogueId ?? null, l.categorieService ?? null, l.fournisseur ?? null,
         l.designationProduit ?? null, l.quantite ?? 1, l.prixAchat ?? null, l.prixVente ?? null, sort++],
      );
    }

    return getDevisById(tenantId, devisId) as Promise<Devis>;
  });
}

export async function updateDevis(tenantId: number, id: number, input: UpdateDevisInput): Promise<Devis | null> {
  const existing = await queryOne('SELECT * FROM ptn_devis WHERE id = ? AND tenant_id = ?', [id, tenantId]);
  if (!existing) return null;

  return withTransaction(async (conn) => {
    const sets: string[] = [];
    const vals: unknown[] = [];
    if ('dateDevis' in input) { sets.push('date_devis = ?'); vals.push(input.dateDevis ?? null); }
    if ('clientEvenement' in input) { sets.push('client_evenement = ?'); vals.push(input.clientEvenement ?? null); }

    if (sets.length > 0) {
      vals.push(id, tenantId);
      await conn.query(`UPDATE ptn_devis SET ${sets.join(', ')} WHERE id = ? AND tenant_id = ?`, vals);
    }

    if (input.lignes) {
      await conn.query('DELETE FROM ptn_devis_lignes WHERE devis_id = ? AND tenant_id = ?', [id, tenantId]);
      let sort = 0;
      for (const l of input.lignes) {
        await conn.query(
          `INSERT INTO ptn_devis_lignes (tenant_id, devis_id, catalogue_id, categorie_service, fournisseur, designation_produit, quantite, prix_u_achat, prix_u_vente, sort_order)
           VALUES (?,?,?,?,?,?,?,?,?,?)`,
          [tenantId, id, l.catalogueId ?? null, l.categorieService ?? null, l.fournisseur ?? null,
           l.designationProduit ?? null, l.quantite ?? 1, l.prixAchat ?? null, l.prixVente ?? null, l.sortOrder ?? sort++],
        );
      }
    }

    return getDevisById(tenantId, id);
  });
}

export async function deleteDevis(tenantId: number, id: number): Promise<boolean> {
  await query('DELETE FROM ptn_devis_lignes WHERE devis_id = ? AND tenant_id = ?', [id, tenantId]);
  const result = await query('DELETE FROM ptn_devis WHERE id = ? AND tenant_id = ?', [id, tenantId]) as { affectedRows?: number };
  return (result?.affectedRows ?? 0) > 0;
}

// ─── Dashboard ────────────────────────────────────────────────────────────────

async function safe<T>(fn: () => Promise<T[]>): Promise<T[]> {
  try { return await fn(); } catch { return []; }
}

export async function getPartnerDashboard(tenantId: number): Promise<PartnerDashboard> {
  const [counts, ca, byCategorie, byVille, topPartenaires, relances] = await Promise.all([
    safe(() => queryRows<{ total: number; actifs: number; discussion: number }>(
      `SELECT COUNT(*) AS total,
              SUM(CASE WHEN statut = 'Actif' THEN 1 ELSE 0 END) AS actifs,
              SUM(CASE WHEN statut = 'En discussion' THEN 1 ELSE 0 END) AS discussion
       FROM ptn_partenaires WHERE tenant_id = ?`, [tenantId])),
    safe(() => queryRows<{ ca: number; marge: number }>(
      `SELECT COALESCE(SUM(prix_vente),0) AS ca, COALESCE(SUM(prix_vente - prix_achat),0) AS marge
       FROM ptn_commissions WHERE tenant_id = ?`, [tenantId])),
    safe(() => queryRows<{ categorie: string; cnt: number }>(
      `SELECT COALESCE(categorie,'—') AS categorie, COUNT(*) AS cnt
       FROM ptn_partenaires WHERE tenant_id = ? GROUP BY categorie ORDER BY cnt DESC`, [tenantId])),
    safe(() => queryRows<{ ville: string; cnt: number }>(
      `SELECT COALESCE(ville,'—') AS ville, COUNT(*) AS cnt
       FROM ptn_partenaires WHERE tenant_id = ? GROUP BY ville ORDER BY cnt DESC`, [tenantId])),
    safe(() => queryRows<{ partenaire_id: string; nom_commercial: string; ca: number; marge: number }>(
      `SELECT c.partenaire_id, p.nom_commercial,
              COALESCE(SUM(c.prix_vente),0) AS ca,
              COALESCE(SUM(c.prix_vente - c.prix_achat),0) AS marge
       FROM ptn_commissions c LEFT JOIN ptn_partenaires p ON p.id = c.partenaire_id
       WHERE c.tenant_id = ? GROUP BY c.partenaire_id, p.nom_commercial ORDER BY ca DESC LIMIT 5`, [tenantId])),
    safe(() => queryRows<{ retard: number }>(
      `SELECT COUNT(*) AS retard FROM ptn_partenaires
       WHERE tenant_id = ? AND prochaine_relance IS NOT NULL AND prochaine_relance < CURDATE()`, [tenantId])),
  ]);

  const totalCa = Number(ca[0]?.ca ?? 0);
  const totalMarge = Number(ca[0]?.marge ?? 0);
  const tauxMarge = totalCa !== 0 ? Math.round((totalMarge / totalCa) * 100 * 100) / 100 : 0;

  return {
    totalPartenaires: Number(counts[0]?.total ?? 0),
    partenairesActifs: Number(counts[0]?.actifs ?? 0),
    prospectsDiscussion: Number(counts[0]?.discussion ?? 0),
    chiffreAffairesGlobal: totalCa,
    margeTotale: totalMarge,
    tauxMargeMoyen: tauxMarge,
    relancesEnRetard: Number(relances[0]?.retard ?? 0),
    parCategorie: byCategorie.map((r) => ({ categorie: r.categorie, cnt: Number(r.cnt) })),
    parVille: byVille.map((r) => ({ ville: r.ville, cnt: Number(r.cnt) })),
    topPartenaires: topPartenaires.map((r) => ({ partenaireId: r.partenaire_id, nomCommercial: r.nom_commercial, ca: Number(r.ca), marge: Number(r.marge) })),
  };
}
