import { defaultConnector, type DataConnector } from '@crm/database';
import type { CreateDealInput, UpdateDealInput } from '../validators/schemas';

export class DealService {
  private repo;
  constructor(connector?: DataConnector) {
    this.repo = connector?.deals || defaultConnector.deals;
  }

  async list(tenantId: number, stageId?: number) {
    return this.repo.listDeals(tenantId, stageId);
  }

  async getById(tenantId: number, id: number) {
    return this.repo.getDealById(tenantId, id);
  }

  async create(tenantId: number, input: CreateDealInput) {
    return this.repo.createDeal(tenantId, {
      title: input.title,
      contactId: input.contactId ?? undefined,
      stageId: input.stageId ?? undefined,
      value: input.value ?? undefined,
      activityId: input.activityId ?? undefined,
      priority: input.priority as any,
      notes: input.notes ?? undefined,
    });
  }

  async update(tenantId: number, id: number, input: UpdateDealInput) {
    return this.repo.updateDeal(tenantId, id, {
      title: input.title,
      contactId: input.contactId ?? undefined,
      stageId: input.stageId ?? undefined,
      value: input.value ?? undefined,
      activityId: input.activityId ?? undefined,
      priority: input.priority as any,
      notes: input.notes ?? undefined,
      sortOrder: input.sortOrder ?? undefined,
    });
  }

  async delete(tenantId: number, id: number) {
    return this.repo.deleteDeal(tenantId, id);
  }

  async getStages(tenantId: number) {
    return this.repo.getStages(tenantId);
  }
}

export const dealService = new DealService();
