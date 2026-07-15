export type EntityType = 'contact' | 'company' | 'deal' | 'lead' | 'order' | 'invoice' | 'product' | 'task' | 'activity' | 'message' | 'supplier' | 'partner';

export type EventType =
  | 'contact.created' | 'contact.updated' | 'contact.deleted'
  | 'company.created' | 'company.updated' | 'company.deleted'
  | 'deal.created' | 'deal.updated' | 'deal.deleted' | 'deal.stage_changed'
  | 'lead.created' | 'lead.updated' | 'lead.converted'
  | 'order.created' | 'order.updated' | 'order.paid' | 'order.cancelled'
  | 'invoice.created' | 'invoice.updated' | 'invoice.paid' | 'invoice.overdue'
  | 'product.created' | 'product.updated' | 'product.deleted'
  | 'task.created' | 'task.updated' | 'task.completed'
  | 'activity.logged'
  | 'integration.connected' | 'integration.disconnected' | 'integration.error'
  | 'sync.completed' | 'sync.failed'
  | 'workflow.triggered' | 'workflow.completed' | 'workflow.failed';

export interface CRMEvent<T = unknown> {
  id: string;
  type: EventType;
  tenantId: number;
  entityType: EntityType;
  entityId: string | number;
  data: T;
  metadata?: Record<string, unknown>;
  timestamp: Date;
  source?: string; // connector id, 'ui', 'api', 'automation', etc.
}

export type EventHandler<T = unknown> = (event: CRMEvent<T>) => Promise<void> | void;
