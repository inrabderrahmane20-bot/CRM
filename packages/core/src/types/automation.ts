export interface Workflow {
  id: number;
  tenantId: number;
  name: string;
  description: string | null;
  isActive: boolean;
  trigger: WorkflowTrigger;
  conditions: WorkflowCondition[];
  actions: WorkflowAction[];
  lastRunAt: Date | null;
  runCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface WorkflowTrigger {
  type: TriggerType;
  entityType: string;
  config?: Record<string, unknown>;
}

export type TriggerType =
  | 'record_created'
  | 'record_updated'
  | 'field_changed'
  | 'status_changed'
  | 'scheduled'
  | 'webhook_received';

export interface WorkflowCondition {
  field: string;
  operator: ConditionOperator;
  value: unknown;
  logic?: 'and' | 'or';
}

export type ConditionOperator =
  | 'equals' | 'not_equals'
  | 'contains' | 'not_contains'
  | 'gt' | 'gte' | 'lt' | 'lte'
  | 'is_empty' | 'is_not_empty'
  | 'in' | 'not_in';

export interface WorkflowAction {
  type: ActionType;
  config: Record<string, unknown>;
}

export type ActionType =
  | 'send_email'
  | 'create_task'
  | 'assign_user'
  | 'update_field'
  | 'notify_team'
  | 'create_record'
  | 'webhook_call'
  | 'wait';

export interface AutomationLog {
  id: number;
  tenantId: number;
  workflowId: number;
  triggerEvent: string;
  status: 'success' | 'failed' | 'partial';
  actionsExecuted: number;
  error: string | null;
  startedAt: Date;
  completedAt: Date | null;
}
