import { describe, it, expect } from 'vitest';

// Test Zod schemas directly (no mocking needed)
import {
  createContactSchema,
  updateContactSchema,
  createDealSchema,
  createSupplierSchema,
  createInteractionSchema,
} from './schemas';
import {
  createPartnerSchema,
  createCatalogueSchema,
  createCommissionSchema,
  createSuiviSchema,
  createDevisSchema,
} from './partner-schemas';

describe('Contact Schemas', () => {
  describe('createContactSchema', () => {
    it('accepts minimal input', () => {
      const result = createContactSchema.safeParse({});
      expect(result.success).toBe(true);
    });

    it('accepts full input', () => {
      const result = createContactSchema.safeParse({
        fullName: 'John Doe',
        firstName: 'John',
        lastName: 'Doe',
        email: 'john@example.com',
        phone: '+1234567890',
        source: 'manual',
        status: 'active',
        isVip: true,
        tags: ['vip', 'enterprise'],
        notes: 'Important client',
      });
      expect(result.success).toBe(true);
    });

    it('rejects invalid email', () => {
      const result = createContactSchema.safeParse({ email: 'not-an-email' });
      expect(result.success).toBe(false);
    });

    it('rejects invalid source', () => {
      const result = createContactSchema.safeParse({ source: 'invalid_source' });
      expect(result.success).toBe(false);
    });

    it('rejects invalid status', () => {
      const result = createContactSchema.safeParse({ status: 'unknown' });
      expect(result.success).toBe(false);
    });
  });

  describe('updateContactSchema', () => {
    it('accepts partial updates', () => {
      const result = updateContactSchema.safeParse({ fullName: 'Updated' });
      expect(result.success).toBe(true);
    });

    it('accepts empty update', () => {
      const result = updateContactSchema.safeParse({});
      expect(result.success).toBe(true);
    });
  });
});

describe('Deal Schemas', () => {
  describe('createDealSchema', () => {
    it('requires title', () => {
      const result = createDealSchema.safeParse({});
      expect(result.success).toBe(false);
    });

    it('accepts minimal deal', () => {
      const result = createDealSchema.safeParse({ title: 'New Deal' });
      expect(result.success).toBe(true);
    });

    it('accepts full deal', () => {
      const result = createDealSchema.safeParse({
        title: 'Big Deal',
        contactId: 1,
        stageId: 2,
        value: 50000,
        priority: 'high',
        notes: 'Important deal',
      });
      expect(result.success).toBe(true);
    });

    it('rejects invalid priority', () => {
      const result = createDealSchema.safeParse({ title: 'Deal', priority: 'urgent' });
      expect(result.success).toBe(false);
    });
  });
});

describe('Supplier Schemas', () => {
  describe('createSupplierSchema', () => {
    it('requires name', () => {
      const result = createSupplierSchema.safeParse({});
      expect(result.success).toBe(false);
    });

    it('accepts minimal supplier', () => {
      const result = createSupplierSchema.safeParse({ name: 'Acme Corp' });
      expect(result.success).toBe(true);
    });
  });
});

describe('Interaction Schemas', () => {
  describe('createInteractionSchema', () => {
    it('requires contactId and content', () => {
      const result = createInteractionSchema.safeParse({});
      expect(result.success).toBe(false);
    });

    it('accepts valid interaction', () => {
      const result = createInteractionSchema.safeParse({
        contactId: 1,
        type: 'call',
        content: 'Called about the project',
      });
      expect(result.success).toBe(true);
    });

    it('rejects invalid type', () => {
      const result = createInteractionSchema.safeParse({
        contactId: 1,
        type: 'text',
        content: 'Hello',
      });
      expect(result.success).toBe(false);
    });
  });
});

describe('Partner Schemas', () => {
  describe('createPartnerSchema', () => {
    it('requires nomCommercial', () => {
      const result = createPartnerSchema.safeParse({});
      expect(result.success).toBe(false);
    });

    it('accepts minimal partner', () => {
      const result = createPartnerSchema.safeParse({ nomCommercial: 'Hotel Atlas' });
      expect(result.success).toBe(true);
    });

    it('accepts full partner', () => {
      const result = createPartnerSchema.safeParse({
        nomCommercial: 'Hotel Atlas',
        categorie: 'Hébergement',
        ville: 'Marrakech',
        priorite: 'P1',
        statut: 'Actif',
        commissionStandard: 15,
      });
      expect(result.success).toBe(true);
    });
  });

  describe('createCatalogueSchema', () => {
    it('requires partenaireId, typeService, designation', () => {
      const result = createCatalogueSchema.safeParse({});
      expect(result.success).toBe(false);
    });

    it('accepts valid catalogue item', () => {
      const result = createCatalogueSchema.safeParse({
        partenaireId: 'PTN-001',
        typeService: 'Chambre',
        designation: 'Suite Royale',
        prixPublic: 2500,
        prixEEmc: 1800,
      });
      expect(result.success).toBe(true);
    });
  });

  describe('createCommissionSchema', () => {
    it('accepts valid commission', () => {
      const result = createCommissionSchema.safeParse({
        partenaireId: 'PTN-001',
        date: '2025-01-15',
        service: 'Chambre 4 nuits',
        prixAchat: 7200,
        prixVente: 9000,
        statutPaiement: 'Payé',
      });
      expect(result.success).toBe(true);
    });
  });

  describe('createDevisSchema', () => {
    it('accepts empty devis', () => {
      const result = createDevisSchema.safeParse({});
      expect(result.success).toBe(true);
    });

    it('accepts devis with lignes', () => {
      const result = createDevisSchema.safeParse({
        dateDevis: '2025-01-15',
        clientEvenement: 'Mariage Dupont',
        lignes: [
          {
            categorieService: 'Hébergement',
            designationProduit: 'Suite 2 nuits',
            quantite: 1,
            prixAchat: 3600,
            prixVente: 4500,
          },
        ],
      });
      expect(result.success).toBe(true);
    });
  });
});
