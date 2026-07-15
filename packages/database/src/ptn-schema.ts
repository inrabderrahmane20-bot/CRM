import { query, queryRows } from './pool';

let ptnSchemaReady = false;
let ptnSchemaInitPromise: Promise<void> | null = null;

const PTN_CATEGORIES_SEED = [
  'Hébergement', 'Transport', 'Activités', 'Restauration',
  'Musique & Animation', 'Photo & Vidéo', 'Bien-être', 'Lieux Événementiels',
];

const PTN_VILLES_SEED = [
  { name: 'Marrakech', code: 'MRK' },
  { name: 'Casablanca', code: 'CASA' },
  { name: 'Fès', code: 'FES' },
  { name: 'Tanger', code: 'TNG' },
  { name: 'Agadir', code: 'AGA' },
  { name: 'Essaouira', code: 'ESS' },
  { name: 'Rabat', code: 'RBA' },
];

const PTN_PRIORITES_SEED = [
  { value: 'P1', label: 'P1 - Haute' },
  { value: 'P2', label: 'P2 - Moyenne' },
  { value: 'P3', label: 'P3 - Basse' },
];

const PTN_STATUTS_SEED = ['En discussion', 'Actif', 'Suspendu', 'Contrat Expiré'];
const PTN_RESPONSABLES_SEED = ['Widad', 'Younes', 'Autre'];

async function safe(sql: string): Promise<void> {
  try { await query(sql); } catch { /* best-effort */ }
}

async function _runSchema(): Promise<void> {
  const cs = 'utf8mb4';
  const co = 'utf8mb4_unicode_ci';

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

  await safe(`CREATE TABLE IF NOT EXISTS ptn_partenaires (
    id VARCHAR(16) NOT NULL,
    tenant_id INT NOT NULL DEFAULT 1,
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
    KEY idx_ptn_part_ville (ville),
    KEY idx_ptn_partenaires_tenant (tenant_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=${cs} COLLATE=${co}`);

  await safe(`CREATE TABLE IF NOT EXISTS ptn_contacts (
    id VARCHAR(16) NOT NULL,
    tenant_id INT NOT NULL DEFAULT 1,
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
    KEY idx_ptn_contacts_part (partenaire_id),
    KEY idx_ptn_contacts_tenant (tenant_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=${cs} COLLATE=${co}`);

  await safe(`CREATE TABLE IF NOT EXISTS ptn_catalogue (
    id INT NOT NULL AUTO_INCREMENT,
    tenant_id INT NOT NULL DEFAULT 1,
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
    KEY idx_ptn_cat_type (type_service),
    KEY idx_ptn_catalogue_tenant (tenant_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=${cs} COLLATE=${co}`);

  await safe(`CREATE TABLE IF NOT EXISTS ptn_commissions (
    id INT NOT NULL AUTO_INCREMENT,
    tenant_id INT NOT NULL DEFAULT 1,
    date DATE NULL,
    partenaire_id VARCHAR(16) NOT NULL,
    service VARCHAR(255) NULL,
    prix_achat DECIMAL(12,2) NULL,
    prix_vente DECIMAL(12,2) NULL,
    statut_paiement VARCHAR(10) NOT NULL DEFAULT 'Dû',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_ptn_comm_part (partenaire_id),
    KEY idx_ptn_comm_date (date),
    KEY idx_ptn_commissions_tenant (tenant_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=${cs} COLLATE=${co}`);

  await safe(`CREATE TABLE IF NOT EXISTS ptn_suivi_commercial (
    id INT NOT NULL AUTO_INCREMENT,
    tenant_id INT NOT NULL DEFAULT 1,
    date_action DATE NULL,
    partenaire_id VARCHAR(16) NOT NULL,
    type_interaction VARCHAR(40) NULL,
    compte_rendu TEXT NULL,
    responsable_emc VARCHAR(120) NULL,
    date_relance DATE NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_ptn_suivi_part (partenaire_id),
    KEY idx_ptn_suivi_relance (date_relance),
    KEY idx_ptn_suivi_tenant (tenant_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=${cs} COLLATE=${co}`);

  await safe(`CREATE TABLE IF NOT EXISTS ptn_devis (
    id INT NOT NULL AUTO_INCREMENT,
    tenant_id INT NOT NULL DEFAULT 1,
    date_devis DATE NULL,
    client_evenement VARCHAR(255) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_ptn_devis_date (date_devis),
    KEY idx_ptn_devis_tenant (tenant_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=${cs} COLLATE=${co}`);

  await safe(`CREATE TABLE IF NOT EXISTS ptn_devis_lignes (
    id INT NOT NULL AUTO_INCREMENT,
    tenant_id INT NOT NULL DEFAULT 1,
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
    KEY idx_ptn_dl_devis (devis_id),
    KEY idx_ptn_devis_lignes_tenant (tenant_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=${cs} COLLATE=${co}`);

  await seedParametres();
  ptnSchemaReady = true;
}

async function seedParametres(): Promise<void> {
  const rows: Array<[string, string, string | null, string | null, number]> = [];
  PTN_CATEGORIES_SEED.forEach((c, i) => rows.push(['categorie', c, c, null, i]));
  PTN_VILLES_SEED.forEach((v, i) => rows.push(['ville', v.name, v.name, v.code, i]));
  PTN_PRIORITES_SEED.forEach((p, i) => rows.push(['priorite', p.value, p.label, null, i]));
  PTN_STATUTS_SEED.forEach((s, i) => rows.push(['statut', s, s, null, i]));
  PTN_RESPONSABLES_SEED.forEach((r, i) => rows.push(['responsable', r, r, null, i]));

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

export async function nextPrefixedId(
  table: 'ptn_partenaires' | 'ptn_contacts',
  prefix: 'PTN' | 'CON',
): Promise<string> {
  const sql = `SELECT id FROM ${table} WHERE id LIKE ? ORDER BY CAST(SUBSTRING(id, 5) AS UNSIGNED) DESC LIMIT 1`;
  const params = [`${prefix}-%`];
  const rows = await queryRows<{ id?: string }>(sql, params);
  let n = 0;
  const last = Array.isArray(rows) ? rows[0]?.id : undefined;
  if (last) {
    const m = String(last).match(/(\d+)$/);
    if (m) n = parseInt(m[1], 10);
  }
  return `${prefix}-${String(n + 1).padStart(3, '0')}`;
}
