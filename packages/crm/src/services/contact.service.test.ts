import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock the database module before importing the service
vi.mock('@crm/database', () => ({
  defaultConnector: {
    contacts: {
      listContacts: vi.fn().mockResolvedValue([]),
      getContactById: vi.fn().mockResolvedValue(null),
      createContact: vi.fn().mockResolvedValue({ id: 1, clientCode: 'ABC123', fullName: 'Test' }),
      updateContact: vi.fn().mockResolvedValue({ id: 1, fullName: 'Updated' }),
      deleteContact: vi.fn().mockResolvedValue(true),
      getContactDeals: vi.fn().mockResolvedValue([]),
      getContactInteractions: vi.fn().mockResolvedValue([]),
    },
  },
}));

import { ContactService } from '../services/contact.service';
import { defaultConnector } from '@crm/database';

const mockRepo = defaultConnector.contacts as any;

describe('ContactService', () => {
  let service: ContactService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new ContactService();
  });

  describe('list', () => {
    it('returns contacts from repo', async () => {
      mockRepo.listContacts.mockResolvedValue([{ id: 1, fullName: 'Alice' }]);
      const result = await service.list(1, { search: 'Alice' });
      expect(result).toHaveLength(1);
      expect(mockRepo.listContacts).toHaveBeenCalledWith(1, { search: 'Alice' });
    });

    it('passes filters through', async () => {
      await service.list(1, { vipOnly: true, source: 'booking' });
      expect(mockRepo.listContacts).toHaveBeenCalledWith(1, { vipOnly: true, source: 'booking' });
    });
  });

  describe('getById', () => {
    it('returns contact when found', async () => {
      mockRepo.getContactById.mockResolvedValue({ id: 42, fullName: 'Bob' });
      const result = await service.getById(1, 42);
      expect(result).toEqual({ id: 42, fullName: 'Bob' });
    });

    it('returns null when not found', async () => {
      mockRepo.getContactById.mockResolvedValue(null);
      const result = await service.getById(1, 999);
      expect(result).toBeNull();
    });
  });

  describe('getByIdWithRelations', () => {
    it('returns contact with deals and interactions', async () => {
      mockRepo.getContactById.mockResolvedValue({ id: 1, fullName: 'Test' });
      mockRepo.getContactDeals.mockResolvedValue([{ id: 10, title: 'Deal' }]);
      mockRepo.getContactInteractions.mockResolvedValue([{ id: 20, type: 'call' }]);

      const result = await service.getByIdWithRelations(1, 1);
      expect(result).toEqual({
        contact: { id: 1, fullName: 'Test' },
        deals: [{ id: 10, title: 'Deal' }],
        interactions: [{ id: 20, type: 'call' }],
      });
    });

    it('returns null when contact not found', async () => {
      mockRepo.getContactById.mockResolvedValue(null);
      const result = await service.getByIdWithRelations(1, 999);
      expect(result).toBeNull();
    });
  });

  describe('create', () => {
    it('creates contact with mapped fields', async () => {
      mockRepo.createContact.mockResolvedValue({ id: 1, fullName: 'New' });
      const result = await service.create(1, { fullName: 'New', email: 'new@test.com' });
      expect(mockRepo.createContact).toHaveBeenCalledWith(1, expect.objectContaining({
        fullName: 'New',
        email: 'new@test.com',
      }));
    });
  });

  describe('update', () => {
    it('updates contact', async () => {
      mockRepo.updateContact.mockResolvedValue({ id: 1, fullName: 'Updated' });
      const result = await service.update(1, 1, { fullName: 'Updated' });
      expect(mockRepo.updateContact).toHaveBeenCalled();
    });
  });

  describe('delete', () => {
    it('deletes contact', async () => {
      mockRepo.deleteContact.mockResolvedValue(true);
      const result = await service.delete(1, 1);
      expect(result).toBe(true);
      expect(mockRepo.deleteContact).toHaveBeenCalledWith(1, 1);
    });
  });
});
