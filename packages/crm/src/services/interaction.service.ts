import { defaultConnector, type DataConnector } from '@crm/database';

export class InteractionService {
  private repo;
  constructor(connector?: DataConnector) {
    this.repo = connector?.interactions || defaultConnector.interactions;
  }

  async list(tenantId: number, contactId: number, limit = 100) {
    return this.repo.listInteractions(tenantId, contactId, limit);
  }

  async create(tenantId: number, contactId: number, dealId: number | null, type: string, content: string) {
    return this.repo.createInteraction(tenantId, contactId, dealId, type, content);
  }
}

export const interactionService = new InteractionService();
