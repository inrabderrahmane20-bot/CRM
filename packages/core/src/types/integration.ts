export interface Integration {
  id: number;
  tenantId: number;
  connectorId: string;
  name: string;
  status: IntegrationStatus;
  config: Record<string, unknown>;
  encryptedSecrets?: string;
  lastSyncAt: Date | null;
  lastSyncStatus: SyncStatus | null;
  syncInterval: number; // minutes
  createdAt: Date;
  updatedAt: Date;
}

export type IntegrationStatus = 'pending' | 'connected' | 'error' | 'disabled';
export type SyncStatus = 'success' | 'partial' | 'failed' | 'in_progress';

export interface Webhook {
  id: number;
  tenantId: number;
  integrationId: number;
  url: string;
  secret: string | null;
  events: string[];
  isActive: boolean;
  lastTriggeredAt: Date | null;
  createdAt: Date;
}

export interface SyncLog {
  id: number;
  tenantId: number;
  integrationId: number;
  syncId: string;
  entityType: string;
  created: number;
  updated: number;
  deleted: number;
  skipped: number;
  errors: string | null;
  duration: number;
  startedAt: Date;
  completedAt: Date | null;
}

export interface ConnectorConfig {
  baseUrl?: string;
  authType: 'api_key' | 'bearer' | 'oauth2' | 'basic' | 'none';
  credentials?: Record<string, string>;
  fieldMappings?: Record<string, string>;
  endpointMappings?: Record<string, string>;
  paginationStyle?: 'offset' | 'cursor' | 'page';
  webhookSecret?: string;
}
