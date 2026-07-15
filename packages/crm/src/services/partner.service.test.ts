import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock database
vi.mock('@crm/database', () => ({
  defaultConnector: {
    partners: {
      listPartners: vi.fn().mockResolvedValue([]),
      getPartnerById: vi.fn().mockResolvedValue(null),
      getPartnerDetail: vi.fn().mockResolvedValue(null),
      createPartner: vi.fn().mockResolvedValue({ id: 'PTN-001', nomCommercial: 'Test' }),
      updatePartner: vi.fn().mockResolvedValue({ id: 'PTN-001', nomCommercial: 'Updated' }),
      deletePartner: vi.fn().mockResolvedValue(true),
      listPartnerContacts: vi.fn().mockResolvedValue([]),
      createPartnerContact: vi.fn().mockResolvedValue({ id: 'CON-001' }),
      updatePartnerContact: vi.fn().mockResolvedValue({ id: 'CON-001' }),
      deletePartnerContact: vi.fn().mockResolvedValue(true),
      listCatalogue: vi.fn().mockResolvedValue([]),
      createCatalogue: vi.fn().mockResolvedValue({ id: 1 }),
      updateCatalogue: vi.fn().mockResolvedValue({ id: 1 }),
      deleteCatalogue: vi.fn().mockResolvedValue(true),
      listCommissions: vi.fn().mockResolvedValue([]),
      createCommission: vi.fn().mockResolvedValue({ id: 1 }),
      updateCommission: vi.fn().mockResolvedValue({ id: 1 }),
      deleteCommission: vi.fn().mockResolvedValue(true),
      listDevis: vi.fn().mockResolvedValue([]),
      getDevisById: vi.fn().mockResolvedValue(null),
      createDevis: vi.fn().mockResolvedValue({ id: 1 }),
      updateDevis: vi.fn().mockResolvedValue({ id: 1 }),
      deleteDevis: vi.fn().mockResolvedValue(true),
      listSuivi: vi.fn().mockResolvedValue([]),
      createSuivi: vi.fn().mockResolvedValue({ id: 1 }),
      updateSuivi: vi.fn().mockResolvedValue({ id: 1 }),
      deleteSuivi: vi.fn().mockResolvedValue(true),
      getPartnerDashboard: vi.fn().mockResolvedValue({ totalPartners: 0, byCategorie: [], byStatut: [] }),
    },
  },
}));

import { PartnerService } from '../services/partner.service';
import { defaultConnector } from '@crm/database';

const mockRepo = defaultConnector.partners as any;

describe('PartnerService', () => {
  let service: PartnerService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new PartnerService();
  });

  describe('list', () => {
    it('returns partners from repo', async () => {
      mockRepo.listPartners.mockResolvedValue([{ id: 'PTN-001', nomCommercial: 'Hotel' }]);
      const result = await service.list(1, { search: 'Hotel' });
      expect(result).toHaveLength(1);
      expect(mockRepo.listPartners).toHaveBeenCalledWith(1, { search: 'Hotel' });
    });
  });

  describe('getDetail', () => {
    it('returns full partner detail', async () => {
      mockRepo.getPartnerDetail.mockResolvedValue({
        partner: { id: 'PTN-001' },
        contacts: [],
        catalogue: [],
        commissions: [],
        suivi: [],
        devis: [],
      });
      const result = await service.getDetail(1, 'PTN-001');
      expect(result).not.toBeNull();
      expect(mockRepo.getPartnerDetail).toHaveBeenCalledWith(1, 'PTN-001');
    });

    it('returns null when not found', async () => {
      mockRepo.getPartnerDetail.mockResolvedValue(null);
      const result = await service.getDetail(1, 'PTN-999');
      expect(result).toBeNull();
    });
  });

  describe('create', () => {
    it('creates partner', async () => {
      mockRepo.createPartner.mockResolvedValue({ id: 'PTN-001', nomCommercial: 'New' });
      const result = await service.create(1, { nomCommercial: 'New Hotel' });
      expect(mockRepo.createPartner).toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('updates partner', async () => {
      mockRepo.updatePartner.mockResolvedValue({ id: 'PTN-001', nomCommercial: 'Updated' });
      const result = await service.update(1, 'PTN-001', { nomCommercial: 'Updated' });
      expect(mockRepo.updatePartner).toHaveBeenCalled();
    });
  });

  describe('delete', () => {
    it('deletes partner', async () => {
      mockRepo.deletePartner.mockResolvedValue(true);
      const result = await service.delete(1, 'PTN-001');
      expect(result).toBe(true);
    });
  });

  describe('getDashboard', () => {
    it('returns dashboard data', async () => {
      mockRepo.getPartnerDashboard.mockResolvedValue({
        totalPartners: 15,
        byCategorie: [{ categorie: 'Hébergement', count: 8 }],
        byStatut: [{ statut: 'Actif', count: 12 }],
      });
      const result = await service.getDashboard(1);
      expect(result.totalPartners).toBe(15);
    });
  });

  describe('contacts CRUD', () => {
    it('lists contacts', async () => {
      await service.listContacts(1, { partenaireId: 'PTN-001' });
      expect(mockRepo.listPartnerContacts).toHaveBeenCalledWith(1, { partenaireId: 'PTN-001' });
    });

    it('creates contact', async () => {
      await service.createContact(1, { partenaireId: 'PTN-001', nom: 'John' });
      expect(mockRepo.createPartnerContact).toHaveBeenCalled();
    });
  });

  describe('catalogue CRUD', () => {
    it('lists catalogue', async () => {
      await service.listCatalogue(1, 'PTN-001');
      expect(mockRepo.listCatalogue).toHaveBeenCalledWith(1, 'PTN-001');
    });
  });

  describe('devis CRUD', () => {
    it('lists devis', async () => {
      await service.listDevis(1);
      expect(mockRepo.listDevis).toHaveBeenCalledWith(1);
    });

    it('gets devis detail', async () => {
      mockRepo.getDevisById.mockResolvedValue({ id: 1, lignes: [] });
      await service.getDevis(1, 1);
      expect(mockRepo.getDevisById).toHaveBeenCalledWith(1, 1);
    });
  });
});
