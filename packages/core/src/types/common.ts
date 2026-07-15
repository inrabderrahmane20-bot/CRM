export interface QueryParams {
  page?: number;
  limit?: number;
  search?: string;
  filters?: Record<string, unknown>;
  sort?: { field: string; direction: 'asc' | 'desc' };
  since?: Date;
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface SyncOptions {
  entityTypes?: string[];
  incremental?: boolean;
  startDate?: Date;
  endDate?: Date;
  dryRun?: boolean;
}

export interface SyncResult {
  created: number;
  updated: number;
  deleted: number;
  skipped: number;
  errors: SyncError[];
  duration: number;
  syncId: string;
}

export interface SyncError {
  entity: string;
  externalId: string;
  message: string;
}

export interface ConnectionStatus {
  connected: boolean;
  lastTested: Date;
  error?: string;
}

export interface WebhookConfig {
  url: string;
  events: string[];
  secret?: string;
}

export interface WebhookRegistration {
  id: string;
  url: string;
  events: string[];
}

export interface WebhookPayload {
  event: string;
  data: unknown;
  timestamp: Date;
  signature?: string;
}

export interface WebhookResult {
  processed: boolean;
  events: string[];
}

export interface AuthResult {
  success: boolean;
  token?: string;
  expiresAt?: Date;
  error?: string;
}

export type ConnectorCapability =
  | 'contacts' | 'companies' | 'deals' | 'products'
  | 'orders' | 'invoices' | 'activities' | 'tasks'
  | 'webhooks' | 'real-time-sync' | 'batch-sync';
