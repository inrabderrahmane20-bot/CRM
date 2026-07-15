import type { Contact, ContactFilters, CreateContactInput, UpdateContactInput } from '../types/contact';
import type { Deal, CreateDealInput, UpdateDealInput } from '../types/deal';
import type { Supplier, CreateSupplierInput, UpdateSupplierInput } from '../types/supplier';
import type { Interaction, CreateInteractionInput, Task } from '../types/activity';
import type { PipelineStage } from '../types/deal';
import type { PaginatedResult } from '../types/common';

export interface IContactService {
  list(tenantId: number, filters?: ContactFilters): Promise<Contact[]>;
  getById(tenantId: number, id: number): Promise<Contact | null>;
  getByIdWithRelations(tenantId: number, id: number): Promise<{
    contact: Contact;
    deals: Deal[];
    interactions: Interaction[];
  } | null>;
  create(tenantId: number, input: CreateContactInput): Promise<Contact>;
  update(tenantId: number, id: number, input: UpdateContactInput): Promise<Contact | null>;
  delete(tenantId: number, id: number): Promise<boolean>;
}

export interface IDealService {
  list(tenantId: number, stageId?: number): Promise<Deal[]>;
  getById(tenantId: number, id: number): Promise<Deal | null>;
  create(tenantId: number, input: CreateDealInput): Promise<Deal>;
  update(tenantId: number, id: number, input: UpdateDealInput): Promise<Deal | null>;
  delete(tenantId: number, id: number): Promise<boolean>;
  getStages(tenantId: number): Promise<PipelineStage[]>;
}

export interface ISupplierService {
  list(tenantId: number): Promise<Supplier[]>;
  getById(tenantId: number, id: number): Promise<Supplier | null>;
  create(tenantId: number, input: CreateSupplierInput): Promise<Supplier>;
  update(tenantId: number, id: number, input: UpdateSupplierInput): Promise<Supplier | null>;
  delete(tenantId: number, id: number): Promise<boolean>;
}

export interface IInteractionService {
  list(tenantId: number, contactId: number, limit?: number): Promise<Interaction[]>;
  create(tenantId: number, input: CreateInteractionInput): Promise<Interaction>;
}

export interface IAnalyticsService {
  getDashboard(tenantId: number): Promise<{
    totalContacts: number;
    totalDeals: number;
    totalPipelineValue: number;
    dealsByStage: Array<{ stage_name: string; color: string; cnt: number }>;
    dealsMonthly: Array<{ month: string; cnt: number; total_value: number }>;
    valueByStage: Array<{ stage_name: string; color: string; total_value: number }>;
    recentDeals: Deal[];
    topActivities: Array<{ activity_title: string; cnt: number }>;
  }>;
}
