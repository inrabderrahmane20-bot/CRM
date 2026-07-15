export type DealPriority = 'low' | 'medium' | 'high';

export interface Deal {
  id: number;
  tenantId: number;
  contactId: number | null;
  title: string;
  stageId: number;
  value: number | null;
  activityId: string | null;
  priority: DealPriority;
  notes: string | null;
  sortOrder: number;
  connectorId: string | null;
  externalId: string | null;
  createdAt: Date;
  updatedAt: Date;
  // Joined fields
  contactName?: string | null;
  contactEmail?: string | null;
  contactPhone?: string | null;
  contactIsVip?: boolean;
  stageName?: string;
  stageColor?: string;
  activityTitle?: string | null;
}

export interface PipelineStage {
  id: number;
  tenantId: number;
  name: string;
  color: string;
  sortOrder: number;
}

export interface CreateDealInput {
  title: string;
  contactId?: number;
  stageId?: number;
  value?: number;
  activityId?: string;
  priority?: DealPriority;
  notes?: string;
}

export interface UpdateDealInput {
  title?: string;
  contactId?: number;
  stageId?: number;
  value?: number;
  activityId?: string;
  priority?: DealPriority;
  notes?: string;
  sortOrder?: number;
}
