import type {
  QueryParams,
  PaginatedResult,
  SyncOptions,
  SyncResult,
  ConnectionStatus,
  WebhookConfig,
  WebhookRegistration,
  WebhookPayload,
  WebhookResult,
  AuthResult,
  ConnectorCapability,
} from '../types/common';
import type { Contact } from '../types/contact';
import type { Deal } from '../types/deal';
import type { Supplier } from '../types/supplier';
import type { Task, Activity, Document } from '../types/activity';
import type { ConnectorConfig } from '../types/integration';

export interface CRMConnector {
  readonly id: string;
  readonly name: string;
  readonly version: string;
  readonly capabilities: ConnectorCapability[];

  // Lifecycle
  authenticate(config: ConnectorConfig): Promise<AuthResult>;
  disconnect(tenantId: number): Promise<void>;
  testConnection(tenantId: number): Promise<ConnectionStatus>;

  // Sync
  sync(tenantId: number, options: SyncOptions): Promise<SyncResult>;
  getSyncStatus(tenantId: number): Promise<{ running: boolean; lastSync: Date | null }>;

  // Entity operations (return canonical types)
  getContacts(tenantId: number, params: QueryParams): Promise<PaginatedResult<Contact>>;
  getCompanies(tenantId: number, params: QueryParams): Promise<PaginatedResult<Record<string, unknown>>>;
  getDeals(tenantId: number, params: QueryParams): Promise<PaginatedResult<Deal>>;
  getProducts(tenantId: number, params: QueryParams): Promise<PaginatedResult<Record<string, unknown>>>;
  getOrders(tenantId: number, params: QueryParams): Promise<PaginatedResult<Record<string, unknown>>>;
  getInvoices(tenantId: number, params: QueryParams): Promise<PaginatedResult<Record<string, unknown>>>;
  getActivities(tenantId: number, params: QueryParams): Promise<PaginatedResult<Activity>>;
  getTasks(tenantId: number, params: QueryParams): Promise<PaginatedResult<Task>>;

  // Webhooks
  registerWebhook(tenantId: number, config: WebhookConfig): Promise<WebhookRegistration>;
  unregisterWebhook(tenantId: number, webhookId: string): Promise<void>;
  verifyWebhookSignature(payload: string, signature: string): boolean;
  handleWebhook(tenantId: number, payload: WebhookPayload): Promise<WebhookResult>;
}

export type { ConnectorConfig } from '../types/integration';
