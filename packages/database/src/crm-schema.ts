import { query, queryRows, getTableColumns } from './pool';
import { generateClientCode } from './repositories/contact.repository';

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
    `ALTER TABLE crm_contacts ADD COLUMN IF NOT EXISTS tenant_id INT NOT NULL DEFAULT 1 AFTER id`,
    `ALTER TABLE crm_contacts ADD COLUMN IF NOT EXISTS connector_id VARCHAR(100) NULL AFTER source_id`,
    `ALTER TABLE crm_contacts ADD COLUMN IF NOT EXISTS custom_fields LONGTEXT NULL AFTER booking_data`,
  ]) { await safe(col); }

  await safe(`ALTER TABLE crm_contacts ADD UNIQUE KEY uniq_client_code (client_code)`);
  await safe(`CREATE INDEX IF NOT EXISTS idx_contacts_tenant ON crm_contacts(tenant_id)`);

  await safe(`CREATE TABLE IF NOT EXISTS crm_client_documents (
    id INT NOT NULL AUTO_INCREMENT,
    tenant_id INT NOT NULL DEFAULT 1,
    contact_id INT NOT NULL,
    name VARCHAR(255) NOT NULL,
    file_name VARCHAR(255) NULL,
    file_type VARCHAR(100) NULL,
    file_size INT NULL,
    file_data LONGTEXT NULL,
    uploaded_by VARCHAR(255) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_cdocs_contact_id (contact_id),
    KEY idx_cdocs_tenant (tenant_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=${cs} COLLATE=${co}`);

  await safe(`CREATE TABLE IF NOT EXISTS crm_fournisseurs (
    id INT NOT NULL AUTO_INCREMENT,
    tenant_id INT NOT NULL DEFAULT 1,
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
    KEY idx_fournisseurs_status (status),
    KEY idx_fournisseurs_tenant (tenant_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=${cs} COLLATE=${co}`);

  await safe(`CREATE TABLE IF NOT EXISTS crm_pipeline_stages (
    id INT NOT NULL AUTO_INCREMENT,
    tenant_id INT NOT NULL DEFAULT 1,
    name VARCHAR(100) NOT NULL,
    color VARCHAR(50) NOT NULL DEFAULT '#6B7280',
    sort_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_stages_tenant (tenant_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=${cs} COLLATE=${co}`);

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
  await safe(`ALTER TABLE crm_pipeline_stages ADD UNIQUE KEY uniq_stage_name (name)`);

  await safe(`CREATE TABLE IF NOT EXISTS crm_deals (
    id INT NOT NULL AUTO_INCREMENT,
    tenant_id INT NOT NULL DEFAULT 1,
    contact_id INT NULL,
    title VARCHAR(255) NOT NULL,
    stage_id INT NOT NULL DEFAULT 1,
    value DECIMAL(10,2) NULL,
    activity_id VARCHAR(191) NULL,
    priority VARCHAR(20) NOT NULL DEFAULT 'medium',
    notes LONGTEXT NULL,
    sort_order INT NOT NULL DEFAULT 0,
    connector_id VARCHAR(100) NULL,
    external_id VARCHAR(255) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_crm_deals_contact_id (contact_id),
    KEY idx_crm_deals_stage_id (stage_id),
    KEY idx_deals_tenant (tenant_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=${cs} COLLATE=${co}`);

  await safe(`CREATE TABLE IF NOT EXISTS crm_interactions (
    id INT NOT NULL AUTO_INCREMENT,
    tenant_id INT NOT NULL DEFAULT 1,
    contact_id INT NOT NULL,
    deal_id INT NULL,
    type VARCHAR(20) NOT NULL DEFAULT 'note',
    content LONGTEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_crm_interactions_contact_id (contact_id),
    KEY idx_crm_interactions_deal_id (deal_id),
    KEY idx_interactions_tenant (tenant_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=${cs} COLLATE=${co}`);

  await safe(`CREATE TABLE IF NOT EXISTS crm_admin_activity (
    id INT NOT NULL AUTO_INCREMENT,
    tenant_id INT NOT NULL DEFAULT 1,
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
    KEY idx_crm_activity_created_at (created_at),
    KEY idx_admin_activity_tenant (tenant_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=${cs} COLLATE=${co}`);

  for (const s of DEFAULT_STAGES) {
    await safe(`INSERT IGNORE INTO crm_pipeline_stages (tenant_id, name, color, sort_order) VALUES (1, '${s.name.replace(/'/g, "''")}', '${s.color}', ${s.sort_order})`);
  }

  crmSchemaReady = true;
}

export async function ensureCrmSchema(): Promise<void> {
  if (crmSchemaReady) return;
  if (!crmSchemaInitPromise) {
    crmSchemaInitPromise = _runSchema().catch(err => {
      console.error('[CRM schema] init error:', err);
    }).finally(() => {
      crmSchemaInitPromise = null;
    });
  }
  return crmSchemaInitPromise;
}

export { generateClientCode } from './repositories/contact.repository';

export async function syncBookingsToContacts(tenantId: number): Promise<{ created: number; skipped: number; total: number; disabled?: boolean }> {
  const [activityCols, bookingCols] = await Promise.all([
    getTableColumns('activities'),
    getTableColumns('bookings'),
  ]);

  const selectParts = [
    'b.id AS booking_id',
    'b.activity_id',
    bookingCols.has('email')          ? 'b.email AS email'                     : 'NULL AS email',
    bookingCols.has('phone')          ? 'b.phone AS phone'                     : 'NULL AS phone',
    bookingCols.has('guests')         ? 'b.guests AS guests'                   : 'NULL AS guests',
    bookingCols.has('region')         ? 'b.region AS region'                   : 'NULL AS region',
    bookingCols.has('is_vip')         ? 'b.is_vip AS is_vip'                   : '0 AS is_vip',
    bookingCols.has('wanted_date')    ? 'b.wanted_date AS wanted_date'         : 'NULL AS wanted_date',
    bookingCols.has('wanted_end_date')? 'b.wanted_end_date AS wanted_end_date' : 'NULL AS wanted_end_date',
    bookingCols.has('time_slot')      ? 'b.time_slot AS time_slot'             : 'NULL AS time_slot',
    bookingCols.has('notes')          ? 'b.notes AS notes'                     : 'NULL AS notes',
    bookingCols.has('created_at')     ? 'b.created_at AS booking_created_at'   : 'NULL AS booking_created_at',
    'a.title_fr AS activity_title',
    'a.category AS activity_category',
    activityCols.has('section') ? 'a.section AS activity_section' : 'NULL AS activity_section',
    activityCols.has('city')    ? 'a.city AS city'                : 'NULL AS city',
  ];

  const bookings = await queryRows<Record<string, unknown>>(
    `SELECT ${selectParts.join(', ')}
     FROM bookings b
     LEFT JOIN activities a ON a.id = b.activity_id
     ORDER BY b.id DESC
     LIMIT 2000`
  );

  let created = 0;
  let skipped = 0;

  for (const b of bookings) {
    const email = b.email ? String(b.email).trim().toLowerCase() : null;
    const phone = b.phone ? String(b.phone).trim() : null;
    if (!email && !phone) { skipped++; continue; }

    const existing = await queryRows<{ id: number }>(
      `SELECT id FROM crm_contacts WHERE source = 'booking' AND source_id = ? AND tenant_id = ? LIMIT 1`,
      [String(b.booking_id), tenantId]
    );
    if (existing.length > 0) { skipped++; continue; }

    if (email) {
      const byEmail = await queryRows<{ id: number }>(
        `SELECT id FROM crm_contacts WHERE email = ? AND tenant_id = ? LIMIT 1`,
        [email, tenantId]
      );
      if (byEmail.length > 0) { skipped++; continue; }
    }

    const fullName = [b.first_name, b.last_name].filter(Boolean).join(' ').trim() || null;
    const clientCode = await generateClientCode(tenantId);

    await query(
      `INSERT INTO crm_contacts
        (tenant_id, client_code, full_name, email, phone, source, source_id, status, is_vip,
         activity_title, activity_category, activity_section,
         guests, region, wanted_date, wanted_end_date, time_slot, city, booking_data)
       VALUES (?, ?, ?, ?, ?, 'booking', ?, 'pending_confirmation', ?,
               ?, ?, ?,
               ?, ?, ?, ?, ?, ?, ?)`,
      [
        tenantId,
        clientCode,
        fullName || email || phone,
        email,
        phone,
        String(b.booking_id),
        b.is_vip ? 1 : 0,
        b.activity_title ? String(b.activity_title) : null,
        b.activity_category ? String(b.activity_category) : null,
        b.activity_section ? String(b.activity_section) : null,
        b.guests != null ? Number(b.guests) : null,
        b.region ? String(b.region) : null,
        b.wanted_date ? String(b.wanted_date).split('T')[0] : null,
        b.wanted_end_date ? String(b.wanted_end_date).split('T')[0] : null,
        b.time_slot ? String(b.time_slot) : null,
        b.city ? String(b.city) : null,
        JSON.stringify(b),
      ]
    );
    created++;
  }

  return { created, skipped, total: bookings.length };
}
