import { query, queryRows } from '../../../utils/db';

let crmSchemaReady = false;
let crmSchemaInitPromise: Promise<void> | null = null;

export const CRM_CONTACT_STATUSES = ['pending_confirmation', 'active', 'inactive', 'refused', 'vip', 'cancelled'] as const;

const DEFAULT_STAGES = [
  { name: 'Nouvelle Demande', color: '#3B82F6', sort_order: 1 },
  { name: 'Qualifié',          color: '#8B5CF6', sort_order: 2 },
  { name: 'Proposition',       color: '#F59E0B', sort_order: 3 },
  { name: 'Réservé',           color: '#10B981', sort_order: 4 },
  { name: 'Terminé',           color: '#6366F1', sort_order: 5 },
  { name: 'Annulé',            color: '#EF4444', sort_order: 6 },
];

// ─── Unique 6-char client code generator ─────────────────────────────────────
const CLIENT_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no I/O/0/1

export async function generateClientCode(): Promise<string> {
  for (let attempt = 0; attempt < 200; attempt++) {
    const code = Array.from({ length: 6 }, () =>
      CLIENT_CODE_CHARS[Math.floor(Math.random() * CLIENT_CODE_CHARS.length)]
    ).join('');
    try {
      const rows = await queryRows<{ id: number }>(
        'SELECT id FROM crm_contacts WHERE client_code = ? LIMIT 1', [code]
      );
      if (rows.length === 0) return code;
    } catch {
      return code; // table doesn't exist yet — return anyway, schema will catch it
    }
  }
  throw new Error('Could not generate unique client code');
}

// Runs a DDL statement and swallows any error — schema migrations are best-effort
async function safe(sql: string): Promise<void> {
  try { await query(sql); } catch { /* best-effort */ }
}

async function _runSchema(): Promise<void> {
  const cs = 'utf8mb4';
  const co = 'utf8mb4_unicode_ci';

  await safe(`CREATE TABLE IF NOT EXISTS crm_contacts (
    id INT NOT NULL AUTO_INCREMENT,
    full_name VARCHAR(255) NULL,
    first_name VARCHAR(100) NULL,
    last_name VARCHAR(100) NULL,
    email VARCHAR(255) NULL,
    phone VARCHAR(50) NULL,
    source VARCHAR(50) NOT NULL DEFAULT 'manual',
    source_id VARCHAR(100) NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'active',
    tags LONGTEXT NULL,
    is_vip TINYINT(1) NOT NULL DEFAULT 0,
    notes LONGTEXT NULL,
    activity_title VARCHAR(255) NULL,
    activity_category VARCHAR(100) NULL,
    activity_section VARCHAR(100) NULL,
    guests INT NULL,
    region VARCHAR(100) NULL,
    wanted_date DATE NULL,
    wanted_end_date DATE NULL,
    time_slot VARCHAR(50) NULL,
    city VARCHAR(100) NULL,
    booking_data LONGTEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_crm_contacts_email (email),
    KEY idx_crm_contacts_source (source),
    KEY idx_crm_contacts_status (status)
  ) ENGINE=InnoDB DEFAULT CHARSET=${cs} COLLATE=${co}`);

  // Idempotent column additions for existing installs
  for (const col of [
    `ALTER TABLE crm_contacts ADD COLUMN IF NOT EXISTS first_name VARCHAR(100) NULL AFTER full_name`,
    `ALTER TABLE crm_contacts ADD COLUMN IF NOT EXISTS last_name VARCHAR(100) NULL AFTER first_name`,
    `ALTER TABLE crm_contacts ADD COLUMN IF NOT EXISTS status VARCHAR(50) NOT NULL DEFAULT 'active' AFTER source_id`,
    `ALTER TABLE crm_contacts ADD COLUMN IF NOT EXISTS activity_title VARCHAR(255) NULL AFTER notes`,
    `ALTER TABLE crm_contacts ADD COLUMN IF NOT EXISTS activity_category VARCHAR(100) NULL AFTER activity_title`,
    `ALTER TABLE crm_contacts ADD COLUMN IF NOT EXISTS activity_section VARCHAR(100) NULL AFTER activity_category`,
    `ALTER TABLE crm_contacts ADD COLUMN IF NOT EXISTS guests INT NULL AFTER activity_section`,
    `ALTER TABLE crm_contacts ADD COLUMN IF NOT EXISTS region VARCHAR(100) NULL AFTER guests`,
    `ALTER TABLE crm_contacts ADD COLUMN IF NOT EXISTS wanted_date DATE NULL AFTER region`,
    `ALTER TABLE crm_contacts ADD COLUMN IF NOT EXISTS wanted_end_date DATE NULL AFTER wanted_date`,
    `ALTER TABLE crm_contacts ADD COLUMN IF NOT EXISTS time_slot VARCHAR(50) NULL AFTER wanted_end_date`,
    `ALTER TABLE crm_contacts ADD COLUMN IF NOT EXISTS city VARCHAR(100) NULL AFTER time_slot`,
    `ALTER TABLE crm_contacts ADD COLUMN IF NOT EXISTS booking_data LONGTEXT NULL AFTER city`,
    `ALTER TABLE crm_contacts ADD COLUMN IF NOT EXISTS client_code VARCHAR(6) NULL`,
  ]) { await safe(col); }

  // Unique index on client_code (allows multiple NULLs in MySQL — safe)
  await safe(`ALTER TABLE crm_contacts ADD UNIQUE KEY uniq_client_code (client_code)`);

  // ── Client documents ──────────────────────────────────────────────────────
  await safe(`CREATE TABLE IF NOT EXISTS crm_client_documents (
    id INT NOT NULL AUTO_INCREMENT,
    contact_id INT NOT NULL,
    name VARCHAR(255) NOT NULL,
    file_name VARCHAR(255) NULL,
    file_type VARCHAR(100) NULL,
    file_size INT NULL,
    file_data LONGTEXT NULL,
    uploaded_by VARCHAR(255) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_cdocs_contact_id (contact_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=${cs} COLLATE=${co}`);

  // ── Fournisseurs ──────────────────────────────────────────────────────────
  await safe(`CREATE TABLE IF NOT EXISTS crm_fournisseurs (
    id INT NOT NULL AUTO_INCREMENT,
    name VARCHAR(255) NOT NULL,
    contact_name VARCHAR(255) NULL,
    email VARCHAR(255) NULL,
    phone VARCHAR(50) NULL,
    address TEXT NULL,
    city VARCHAR(100) NULL,
    category VARCHAR(100) NULL,
    notes TEXT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'active',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_fournisseurs_status (status)
  ) ENGINE=InnoDB DEFAULT CHARSET=${cs} COLLATE=${co}`);

  await safe(`CREATE TABLE IF NOT EXISTS crm_pipeline_stages (
    id INT NOT NULL AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    color VARCHAR(50) NOT NULL DEFAULT '#6B7280',
    sort_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id)
  ) ENGINE=InnoDB DEFAULT CHARSET=${cs} COLLATE=${co}`);

  // Remove duplicate stages first (keep lowest id per name), then enforce uniqueness
  await safe(`
    UPDATE crm_deals d
    INNER JOIN crm_pipeline_stages s ON s.id = d.stage_id
    INNER JOIN (SELECT name, MIN(id) AS keep_id FROM crm_pipeline_stages GROUP BY name) c
      ON c.name = s.name
    SET d.stage_id = c.keep_id
    WHERE d.stage_id <> c.keep_id
  `);
  await safe(`
    DELETE s FROM crm_pipeline_stages s
    INNER JOIN (SELECT name, MIN(id) AS keep_id FROM crm_pipeline_stages GROUP BY name) c
      ON c.name = s.name
    WHERE s.id <> c.keep_id
  `);
  // Add unique key after duplicates are gone so the constraint can succeed
  await safe(`ALTER TABLE crm_pipeline_stages ADD UNIQUE KEY uniq_stage_name (name)`);

  await safe(`CREATE TABLE IF NOT EXISTS crm_deals (
    id INT NOT NULL AUTO_INCREMENT,
    contact_id INT NULL,
    title VARCHAR(255) NOT NULL,
    stage_id INT NOT NULL DEFAULT 1,
    value DECIMAL(10,2) NULL,
    activity_id VARCHAR(191) NULL,
    priority VARCHAR(20) NOT NULL DEFAULT 'medium',
    notes LONGTEXT NULL,
    sort_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_crm_deals_contact_id (contact_id),
    KEY idx_crm_deals_stage_id (stage_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=${cs} COLLATE=${co}`);

  await safe(`CREATE TABLE IF NOT EXISTS crm_interactions (
    id INT NOT NULL AUTO_INCREMENT,
    contact_id INT NOT NULL,
    deal_id INT NULL,
    type VARCHAR(20) NOT NULL DEFAULT 'note',
    content LONGTEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_crm_interactions_contact_id (contact_id),
    KEY idx_crm_interactions_deal_id (deal_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=${cs} COLLATE=${co}`);

  await safe(`CREATE TABLE IF NOT EXISTS crm_admin_activity (
    id INT NOT NULL AUTO_INCREMENT,
    admin_id INT NULL,
    admin_email VARCHAR(255) NULL,
    admin_name VARCHAR(255) NULL,
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(50) NULL,
    entity_id VARCHAR(100) NULL,
    entity_name VARCHAR(255) NULL,
    details LONGTEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_crm_activity_admin_id (admin_id),
    KEY idx_crm_activity_created_at (created_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=${cs} COLLATE=${co}`);

  // Seed default stages (INSERT IGNORE is safe across concurrent processes)
  for (const s of DEFAULT_STAGES) {
    await safe(`INSERT IGNORE INTO crm_pipeline_stages (name, color, sort_order) VALUES ('${s.name.replace(/'/g, "''")}', '${s.color}', ${s.sort_order})`);
  }

  crmSchemaReady = true;
}

export async function ensureCrmSchema(): Promise<void> {
  if (crmSchemaReady) return;
  // Process-level mutex: prevent concurrent schema runs in the same worker
  if (!crmSchemaInitPromise) {
    crmSchemaInitPromise = _runSchema().catch(err => {
      console.error('[CRM schema] init error:', err);
    }).finally(() => {
      crmSchemaInitPromise = null;
    });
  }
  return crmSchemaInitPromise;
}
