-- Phase 1: Multi-Tenant Foundation Migration
-- Adds tenant_id to all CRM tables for row-level tenant isolation.
-- Uses idempotent DDL (ADD COLUMN IF NOT EXISTS) — safe to run multiple times.

-- 1. Create the tenants table
CREATE TABLE IF NOT EXISTS crm_tenants (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Seed a default tenant for existing data
INSERT IGNORE INTO crm_tenants (id, name, slug, plan) VALUES (1, 'Default', 'default', 'enterprise');

-- 3. Add tenant_id to all existing tables
-- Each ALTER is idempotent (IF NOT EXISTS) and best-effort (swallowed on error)

-- users
SET @sql = (SELECT IF(
  (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' AND COLUMN_NAME = 'tenant_id') = 0,
  'ALTER TABLE users ADD COLUMN tenant_id INT NOT NULL DEFAULT 1 AFTER id',
  'SELECT 1'
));
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- crm_contacts
SET @sql = (SELECT IF(
  (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'crm_contacts' AND COLUMN_NAME = 'tenant_id') = 0,
  'ALTER TABLE crm_contacts ADD COLUMN tenant_id INT NOT NULL DEFAULT 1 AFTER id',
  'SELECT 1'
));
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- crm_deals
SET @sql = (SELECT IF(
  (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'crm_deals' AND COLUMN_NAME = 'tenant_id') = 0,
  'ALTER TABLE crm_deals ADD COLUMN tenant_id INT NOT NULL DEFAULT 1 AFTER id',
  'SELECT 1'
));
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- crm_fournisseurs
SET @sql = (SELECT IF(
  (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'crm_fournisseurs' AND COLUMN_NAME = 'tenant_id') = 0,
  'ALTER TABLE crm_fournisseurs ADD COLUMN tenant_id INT NOT NULL DEFAULT 1 AFTER id',
  'SELECT 1'
));
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- crm_interactions
SET @sql = (SELECT IF(
  (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'crm_interactions' AND COLUMN_NAME = 'tenant_id') = 0,
  'ALTER TABLE crm_interactions ADD COLUMN tenant_id INT NOT NULL DEFAULT 1 AFTER id',
  'SELECT 1'
));
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- crm_client_documents
SET @sql = (SELECT IF(
  (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'crm_client_documents' AND COLUMN_NAME = 'tenant_id') = 0,
  'ALTER TABLE crm_client_documents ADD COLUMN tenant_id INT NOT NULL DEFAULT 1 AFTER id',
  'SELECT 1'
));
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- crm_pipeline_stages
SET @sql = (SELECT IF(
  (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'crm_pipeline_stages' AND COLUMN_NAME = 'tenant_id') = 0,
  'ALTER TABLE crm_pipeline_stages ADD COLUMN tenant_id INT NOT NULL DEFAULT 1 AFTER id',
  'SELECT 1'
));
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- crm_admin_activity
SET @sql = (SELECT IF(
  (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'crm_admin_activity' AND COLUMN_NAME = 'tenant_id') = 0,
  'ALTER TABLE crm_admin_activity ADD COLUMN tenant_id INT NOT NULL DEFAULT 1 AFTER id',
  'SELECT 1'
));
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- ptn_partenaires
SET @sql = (SELECT IF(
  (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'ptn_partenaires' AND COLUMN_NAME = 'tenant_id') = 0,
  'ALTER TABLE ptn_partenaires ADD COLUMN tenant_id INT NOT NULL DEFAULT 1 AFTER id',
  'SELECT 1'
));
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- ptn_contacts
SET @sql = (SELECT IF(
  (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'ptn_contacts' AND COLUMN_NAME = 'tenant_id') = 0,
  'ALTER TABLE ptn_contacts ADD COLUMN tenant_id INT NOT NULL DEFAULT 1 AFTER id',
  'SELECT 1'
));
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- ptn_catalogue
SET @sql = (SELECT IF(
  (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'ptn_catalogue' AND COLUMN_NAME = 'tenant_id') = 0,
  'ALTER TABLE ptn_catalogue ADD COLUMN tenant_id INT NOT NULL DEFAULT 1 AFTER id',
  'SELECT 1'
));
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- ptn_commissions
SET @sql = (SELECT IF(
  (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'ptn_commissions' AND COLUMN_NAME = 'tenant_id') = 0,
  'ALTER TABLE ptn_commissions ADD COLUMN tenant_id INT NOT NULL DEFAULT 1 AFTER id',
  'SELECT 1'
));
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- ptn_suivi_commercial
SET @sql = (SELECT IF(
  (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'ptn_suivi_commercial' AND COLUMN_NAME = 'tenant_id') = 0,
  'ALTER TABLE ptn_suivi_commercial ADD COLUMN tenant_id INT NOT NULL DEFAULT 1 AFTER id',
  'SELECT 1'
));
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- ptn_devis
SET @sql = (SELECT IF(
  (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'ptn_devis' AND COLUMN_NAME = 'tenant_id') = 0,
  'ALTER TABLE ptn_devis ADD COLUMN tenant_id INT NOT NULL DEFAULT 1 AFTER id',
  'SELECT 1'
));
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- ptn_devis_lignes
SET @sql = (SELECT IF(
  (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'ptn_devis_lignes' AND COLUMN_NAME = 'tenant_id') = 0,
  'ALTER TABLE ptn_devis_lignes ADD COLUMN tenant_id INT NOT NULL DEFAULT 1 AFTER id',
  'SELECT 1'
));
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- ptn_parametres (shared reference data — no tenant_id needed, or add for future multi-tenant custom params)

-- 4. Add indexes for tenant isolation queries
CREATE INDEX IF NOT EXISTS idx_users_tenant ON users(tenant_id);
CREATE INDEX IF NOT EXISTS idx_contacts_tenant ON crm_contacts(tenant_id);
CREATE INDEX IF NOT EXISTS idx_deals_tenant ON crm_deals(tenant_id);
CREATE INDEX IF NOT EXISTS idx_fournisseurs_tenant ON crm_fournisseurs(tenant_id);
CREATE INDEX IF NOT EXISTS idx_interactions_tenant ON crm_interactions(tenant_id);
CREATE INDEX IF NOT EXISTS idx_documents_tenant ON crm_client_documents(tenant_id);
CREATE INDEX IF NOT EXISTS idx_stages_tenant ON crm_pipeline_stages(tenant_id);
CREATE INDEX IF NOT EXISTS idx_admin_activity_tenant ON crm_admin_activity(tenant_id);
CREATE INDEX IF NOT EXISTS idx_ptn_partenaires_tenant ON ptn_partenaires(tenant_id);
CREATE INDEX IF NOT EXISTS idx_ptn_contacts_tenant ON ptn_contacts(tenant_id);
CREATE INDEX IF NOT EXISTS idx_ptn_catalogue_tenant ON ptn_catalogue(tenant_id);
CREATE INDEX IF NOT EXISTS idx_ptn_commissions_tenant ON ptn_commissions(tenant_id);
CREATE INDEX IF NOT EXISTS idx_ptn_suivi_tenant ON ptn_suivi_commercial(tenant_id);
CREATE INDEX IF NOT EXISTS idx_ptn_devis_tenant ON ptn_devis(tenant_id);
CREATE INDEX IF NOT EXISTS idx_ptn_devis_lignes_tenant ON ptn_devis_lignes(tenant_id);
