// Pool & connection
export { getPool, query, queryDirect, queryRows, queryOne, withTransaction } from './pool';
export { getDbEnvStatus, serializeDbError, parseJsonValue, getTableColumns, hasColumn, pickColumns, buildInClause, ensureDbSchema } from './pool';

// Tenant schema
export { ensureTenantSchema, getTenant, listTenants } from './tenant-schema';

// CRM schema (table creation + booking sync)
export * as crmSchema from './crm-schema';
export { ensureCrmSchema, generateClientCode, syncBookingsToContacts, CRM_CONTACT_STATUSES } from './crm-schema';

// Partner schema
export * as ptnSchema from './ptn-schema';
export { ensurePtnSchema, nextPrefixedId } from './ptn-schema';

// Repositories
export * as contactRepo from './repositories/contact.repository';
export * as dealRepo from './repositories/deal.repository';
export * as supplierRepo from './repositories/supplier.repository';
export * as interactionRepo from './repositories/interaction.repository';
export * as documentRepo from './repositories/document.repository';
export * as analyticsRepo from './repositories/analytics.repository';
export * as auditRepo from './repositories/audit.repository';
export * as userRepo from './repositories/user.repository';
export * as partnerRepo from './repositories/partner.repository';

// Connector abstraction
export { MariaDBConnector, defaultConnector } from './connector';
export type { DataConnector } from './connector';
export { getConnector, setConnector } from './registry';
