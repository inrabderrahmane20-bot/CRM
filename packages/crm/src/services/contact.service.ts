import { defaultConnector, type DataConnector } from '@crm/database';
import type { ContactFilters } from '@crm/core';
import type { CreateContactInput, UpdateContactInput } from '../validators/schemas';

export class ContactService {
  private repo;
  constructor(connector?: DataConnector) {
    this.repo = connector?.contacts || defaultConnector.contacts;
  }

  async list(tenantId: number, filters?: ContactFilters) {
    return this.repo.listContacts(tenantId, filters);
  }

  async getById(tenantId: number, id: number) {
    return this.repo.getContactById(tenantId, id);
  }

  async getByIdWithRelations(tenantId: number, id: number) {
    const contact = await this.repo.getContactById(tenantId, id);
    if (!contact) return null;

    const [deals, interactions] = await Promise.all([
      this.repo.getContactDeals(tenantId, id),
      this.repo.getContactInteractions(tenantId, id),
    ]);

    return { contact, deals, interactions };
  }

  async create(tenantId: number, input: CreateContactInput) {
    return this.repo.createContact(tenantId, {
      fullName: input.fullName,
      firstName: input.firstName,
      lastName: input.lastName,
      email: input.email || undefined,
      phone: input.phone,
      source: input.source as any,
      sourceId: input.sourceId,
      connectorId: input.connectorId,
      status: input.status as any,
      tags: input.tags,
      isVip: input.isVip,
      notes: input.notes,
      activityTitle: input.activityTitle,
      activityCategory: input.activityCategory,
      activitySection: input.activitySection,
      guests: input.guests,
      region: input.region,
      wantedDate: input.wantedDate,
      wantedEndDate: input.wantedEndDate,
      timeSlot: input.timeSlot,
      city: input.city,
      customFields: input.customFields,
    });
  }

  async update(tenantId: number, id: number, input: UpdateContactInput) {
    return this.repo.updateContact(tenantId, id, {
      fullName: input.fullName,
      firstName: input.firstName,
      lastName: input.lastName,
      email: input.email || undefined,
      phone: input.phone,
      source: input.source as any,
      status: input.status as any,
      tags: input.tags,
      isVip: input.isVip,
      notes: input.notes,
      activityTitle: input.activityTitle,
      activityCategory: input.activityCategory,
      activitySection: input.activitySection,
      guests: input.guests,
      region: input.region,
      wantedDate: input.wantedDate,
      wantedEndDate: input.wantedEndDate,
      timeSlot: input.timeSlot,
      city: input.city,
      customFields: input.customFields,
    });
  }

  async delete(tenantId: number, id: number) {
    return this.repo.deleteContact(tenantId, id);
  }
}

export const contactService = new ContactService();
