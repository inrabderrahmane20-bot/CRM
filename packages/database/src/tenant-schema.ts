import { query, queryRows, withTransaction } from './pool';

let tenantSchemaReady = false;
let tenantSchemaInitPromise: Promise<void> | null = null;

async function safe(sql: string): Promise<void> {
  try { await query(sql); } catch { /* best-effort */ }
}

/**
 * Ensures the tenants table exists and the tenant_id columns are added to all CRM tables.
 * Idempotent — safe to run on every startup.
 */
export async function ensureTenantSchema(): Promise<void> {
  if (tenantSchemaReady) return;
  if (!tenantSchemaInitPromise) {
    tenantSchemaInitPromise = _runTenantMigration()
      .catch(err => console.error('[Tenant schema] init error:', err))
      .finally(() => { tenantSchemaInitPromise = null; });
  }
  return tenantSchemaInitPromise;
}

async function _runTenantMigration(): Promise<void> {
  const cs = 'utf8mb4';
  const co = 'utf8mb4_unicode_ci';

  // Create tenants table
  await safe(`CREATE TABLE IF NOT EXISTS crm_tenants (
    id INT NOT NULL AUTO_INCREMENT,
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(100) NOT NULL,
    plan VARCHAR(20) NOT NULL DEFAULT 'free',
    config JSON NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uniq_tenant_slug (slug)
  ) ENGINE=InnoDB DEFAULT CHARSET=${cs} COLLATE=${co}`);

  // Seed default tenant
  await safe("INSERT IGNORE INTO crm_tenants (id, name, slug, plan) VALUES (1, 'Default', 'default', 'enterprise')");

  // Add tenant_id to all CRM tables (idempotent)
  const tablesNeedingTenantId = [
    'users', 'crm_contacts', 'crm_deals', 'crm_fournisseurs',
    'crm_interactions', 'crm_client_documents', 'crm_pipeline_stages',
    'crm_admin_activity', 'ptn_partenaires', 'ptn_contacts',
    'ptn_catalogue', 'ptn_commissions', 'ptn_suivi_commercial',
    'ptn_devis', 'ptn_devis_lignes',
  ];

  for (const table of tablesNeedingTenantId) {
    await safe(`ALTER TABLE ${table} ADD COLUMN IF NOT EXISTS tenant_id INT NOT NULL DEFAULT 1 AFTER id`);
    await safe(`CREATE INDEX IF NOT EXISTS idx_${table}_tenant ON ${table}(tenant_id)`);
  }

  tenantSchemaReady = true;
}

/**
 * Get tenant by slug or ID
 */
export async function getTenant(slugOrId: string | number): Promise<Record<string, unknown> | null> {
  if (typeof slugOrId === 'number') {
    return queryOne('SELECT * FROM crm_tenants WHERE id = ?', [slugOrId]);
  }
  return queryOne('SELECT * FROM crm_tenants WHERE slug = ? OR id = ?', [slugOrId, slugOrId]);
}

async function queryOne<T = Record<string, unknown>>(sql: string, params: unknown[] = []) {
  const rows = await queryRows<T>(sql, params);
  return rows[0] ?? null;
}

/**
 * List all active tenants
 */
export async function listTenants(): Promise<Record<string, unknown>[]> {
  return queryRows('SELECT * FROM crm_tenants WHERE is_active = 1 ORDER BY name ASC');
}
