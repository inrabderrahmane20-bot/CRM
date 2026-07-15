import { crmSchema } from '@crm/database';

export class SyncService {
  async syncBookings(tenantId: number) {
    return crmSchema.syncBookingsToContacts(tenantId);
  }
}

export const syncService = new SyncService();
