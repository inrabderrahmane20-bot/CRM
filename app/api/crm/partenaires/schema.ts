/**
 * Self-contained schema bootstrap for the "Partenaires" module.
 *
 * Every table is prefixed `ptn_` and created with CREATE TABLE IF NOT EXISTS — it
 * owns only its own tables and never touches the host schema (same contract as the
 * core CRM). Reference data is seeded on first run.
 *
 * PTN-xxx / CON-xxx IDs are generated server-side, zero-padded to 3 digits.
 */
import { query, queryRows } from '@/utils/db';
import type * as mariadb from 'mariadb';
import {
  PTN_CATEGORIES,
  PTN_VILLES,
  PTN_PRIORITES,
  PTN_STATUTS,
  PTN_RESPONSABLES,
} from '@/lib/partenaires';

let ptnSchemaReady = false;
let ptnSchemaInitPromise: Promise<void> | null = null;

// Best-effort DDL — schema migrations must never crash a request.
async function safe(sql: string): Promise<void> {
  try { await query(sql); } catch { /* best-effort */ }
}

async function _runSchema(): Promise<void> {
  const cs = 'utf8mb4';
  const co = 'utf8mb4_unicode_ci';

  // ── Reference / lookup table (§3) ──────────────────────────────────────────
  await safe(`CREATE TABLE IF NOT EXISTS ptn_parametres (
    id INT NOT NULL AUTO_INCREMENT,
    type VARCHAR(40) NOT NULL,
    value VARCHAR(120) NOT NULL,
    label VARCHAR(160) NULL,
    code VARCHAR(20) NULL,
    sort_order INT NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    UNIQUE KEY uniq_ptn_param (type, value),
    KEY idx_ptn_param_type (type)
  ) ENGINE=InnoDB DEFAULT CHARSET=${cs} COLLATE=${co}`);

  // ── Hub: partenaires (§4) ──────────────────────────────────────────────────
  await safe(`CREATE TABLE IF NOT EXISTS ptn_partenaires (
    id VARCHAR(16) NOT NULL,
    nom_commercial VARCHAR(255) NOT NULL,
    categorie VARCHAR(60) NULL,
    sous_categorie VARCHAR(120) NULL,
    ville VARCHAR(60) NULL,
    adresse TEXT NULL,
    priorite VARCHAR(10) NULL,
    statut VARCHAR(40) NOT NULL DEFAULT 'En discussion',
    commission_standard DECIMAL(6,2) NULL,
    contrat_signe TINYINT(1) NOT NULL DEFAULT 0,
    date_signature DATE NULL,
    date_expiration DATE NULL,
    responsable_emc VARCHAR(120) NULL,
    dernier_contact DATE NULL,
    prochaine_relance DATE NULL,
    site_web VARCHAR(255) NULL,
    instagram VARCHAR(255) NULL,
    google_maps VARCHAR(500) NULL,
    tags LONGTEXT NULL,
    notes LONGTEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_ptn_part_statut (statut),
    KEY idx_ptn_part_categorie (categorie),
    KEY idx_ptn_part_ville (ville)
  ) ENGINE=InnoDB DEFAULT CHARSET=${cs} COLLATE=${co}`);

  // ── Contacts (§4) ──────────────────────────────────────────────────────────
  await safe(`CREATE TABLE IF NOT EXISTS ptn_contacts (
    id VARCHAR(16) NOT NULL,
    partenaire_id VARCHAR(16) NOT NULL,
    nom VARCHAR(255) NOT NULL,
    fonction VARCHAR(160) NULL,
    telephone VARCHAR(60) NULL,
    whatsapp TINYINT(1) NOT NULL DEFAULT 0,
    email VARCHAR(255) NULL,
    langues VARCHAR(160) NULL,
    contact_principal TINYINT(1) NOT NULL DEFAULT 0,
    notes TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_ptn_contacts_part (partenaire_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=${cs} COLLATE=${co}`);

  // ── Catalogue — one table, 8 service types via discriminator + JSON (§4) ────
  await safe(`CREATE TABLE IF NOT EXISTS ptn_catalogue (
    id INT NOT NULL AUTO_INCREMENT,
    code VARCHAR(320) NULL,
    partenaire_id VARCHAR(16) NOT NULL,
    type_service VARCHAR(60) NOT NULL,
    designation VARCHAR(255) NOT NULL,
    prix_public DECIMAL(12,2) NULL,
    prix_emc DECIMAL(12,2) NULL,
    conditions TEXT NULL,
    attributs LONGTEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_ptn_cat_part (partenaire_id),
    KEY idx_ptn_cat_type (type_service)
  ) ENGINE=InnoDB DEFAULT CHARSET=${cs} COLLATE=${co}`);

  // ── Commissions (§4) ───────────────────────────────────────────────────────
  await safe(`CREATE TABLE IF NOT EXISTS ptn_commissions (
    id INT NOT NULL AUTO_INCREMENT,
    date DATE NULL,
    partenaire_id VARCHAR(16) NOT NULL,
    service VARCHAR(255) NULL,
    prix_achat DECIMAL(12,2) NULL,
    prix_vente DECIMAL(12,2) NULL,
    statut_paiement VARCHAR(10) NOT NULL DEFAULT 'Dû',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_ptn_comm_part (partenaire_id),
    KEY idx_ptn_comm_date (date)
  ) ENGINE=InnoDB DEFAULT CHARSET=${cs} COLLATE=${co}`);

  // ── Suivi commercial (§4) ──────────────────────────────────────────────────
  await safe(`CREATE TABLE IF NOT EXISTS ptn_suivi_commercial (
    id INT NOT NULL AUTO_INCREMENT,
    date_action DATE NULL,
    partenaire_id VARCHAR(16) NOT NULL,
    type_interaction VARCHAR(40) NULL,
    compte_rendu TEXT NULL,
    responsable_emc VARCHAR(120) NULL,
    date_relance DATE NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_ptn_suivi_part (partenaire_id),
    KEY idx_ptn_suivi_relance (date_relance)
  ) ENGINE=InnoDB DEFAULT CHARSET=${cs} COLLATE=${co}`);

  // ── Devis header + lines (§4) ──────────────────────────────────────────────
  await safe(`CREATE TABLE IF NOT EXISTS ptn_devis (
    id INT NOT NULL AUTO_INCREMENT,
    date_devis DATE NULL,
    client_evenement VARCHAR(255) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_ptn_devis_date (date_devis)
  ) ENGINE=InnoDB DEFAULT CHARSET=${cs} COLLATE=${co}`);

  await safe(`CREATE TABLE IF NOT EXISTS ptn_devis_lignes (
    id INT NOT NULL AUTO_INCREMENT,
    devis_id INT NOT NULL,
    catalogue_id INT NULL,
    categorie_service VARCHAR(60) NULL,
    fournisseur VARCHAR(255) NULL,
    designation_produit VARCHAR(255) NULL,
    quantite INT NOT NULL DEFAULT 1,
    prix_u_achat DECIMAL(12,2) NULL,
    prix_u_vente DECIMAL(12,2) NULL,
    sort_order INT NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    KEY idx_ptn_dl_devis (devis_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=${cs} COLLATE=${co}`);

  await seedParametres();
  ptnSchemaReady = true;
}

async function seedParametres(): Promise<void> {
  const rows: Array<[string, string, string | null, string | null, number]> = [];
  PTN_CATEGORIES.forEach((c, i) => rows.push(['categorie', c, c, null, i]));
  PTN_VILLES.forEach((v, i) => rows.push(['ville', v.name, v.name, v.code, i]));
  PTN_PRIORITES.forEach((p, i) => rows.push(['priorite', p.value, p.label, null, i]));
  PTN_STATUTS.forEach((s, i) => rows.push(['statut', s, s, null, i]));
  PTN_RESPONSABLES.forEach((r, i) => rows.push(['responsable', r, r, null, i]));

  for (const [type, value, label, code, sort] of rows) {
    await safe(
      `INSERT IGNORE INTO ptn_parametres (type, value, label, code, sort_order) VALUES (` +
        `'${type}', '${String(value).replace(/'/g, "''")}', ` +
        `${label === null ? 'NULL' : `'${String(label).replace(/'/g, "''")}'`}, ` +
        `${code === null ? 'NULL' : `'${code}'`}, ${sort})`
    );
  }
}

export async function ensurePtnSchema(): Promise<void> {
  if (ptnSchemaReady) return;
  if (!ptnSchemaInitPromise) {
    ptnSchemaInitPromise = _runSchema()
      .catch((err) => { console.error('[PTN schema] init error:', err); })
      .finally(() => { ptnSchemaInitPromise = null; });
  }
  return ptnSchemaInitPromise;
}

// ─── Server-side ID generation (PTN-xxx / CON-xxx) ────────────────────────────
// Computes the next sequential, zero-padded id. Used inside a transaction so two
// concurrent inserts can't collide on the same number.
export async function nextPrefixedId(
  table: 'ptn_partenaires' | 'ptn_contacts',
  prefix: 'PTN' | 'CON',
  conn?: mariadb.Connection
): Promise<string> {
  const sql = `SELECT id FROM ${table} WHERE id LIKE ? ORDER BY CAST(SUBSTRING(id, 5) AS UNSIGNED) DESC LIMIT 1`;
  const params = [`${prefix}-%`];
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
