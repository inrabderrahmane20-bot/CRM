import { defaultConnector, type DataConnector } from '@crm/database';
import type {
  PartnerFilters, PartnerDashboard,
  CreatePartnerInput, UpdatePartnerInput,
  CreatePartnerContactInput, UpdatePartnerContactInput,
  CreateCatalogueInput, UpdateCatalogueInput,
  CreateCommissionInput, UpdateCommissionInput,
  CreateSuiviInput, UpdateSuiviInput,
  CreateDevisInput, UpdateDevisInput,
} from '@crm/core';

export class PartnerService {
  private repo;
  constructor(connector?: DataConnector) {
    this.repo = connector?.partners || defaultConnector.partners;
  }

  // ─── Partner CRUD ────────────────────────────────────────────────────────

  async list(tenantId: number, filters?: PartnerFilters) {
    return this.repo.listPartners(tenantId, filters);
  }

  async getById(tenantId: number, id: string) {
    return this.repo.getPartnerById(tenantId, id);
  }

  async getDetail(tenantId: number, id: string) {
    return this.repo.getPartnerDetail(tenantId, id);
  }

  async create(tenantId: number, input: CreatePartnerInput) {
    return this.repo.createPartner(tenantId, {
      nomCommercial: input.nomCommercial,
      categorie: input.categorie,
      sousCategorie: input.sousCategorie,
      ville: input.ville,
      adresse: input.adresse,
      priorite: input.priorite,
      statut: input.statut,
      commissionStandard: input.commissionStandard,
      contratSigne: input.contratSigne,
      dateSignature: input.dateSignature,
      dateExpiration: input.dateExpiration,
      responsableEmc: input.responsableEmc,
      dernierContact: input.dernierContact,
      prochaineRelance: input.prochaineRelance,
      siteWeb: input.siteWeb,
      instagram: input.instagram,
      googleMaps: input.googleMaps,
      tags: input.tags,
      notes: input.notes,
    });
  }

  async update(tenantId: number, id: string, input: UpdatePartnerInput) {
    return this.repo.updatePartner(tenantId, id, {
      nomCommercial: input.nomCommercial,
      categorie: input.categorie,
      sousCategorie: input.sousCategorie,
      ville: input.ville,
      adresse: input.adresse,
      priorite: input.priorite,
      statut: input.statut,
      commissionStandard: input.commissionStandard,
      contratSigne: input.contratSigne,
      dateSignature: input.dateSignature,
      dateExpiration: input.dateExpiration,
      responsableEmc: input.responsableEmc,
      dernierContact: input.dernierContact,
      prochaineRelance: input.prochaineRelance,
      siteWeb: input.siteWeb,
      instagram: input.instagram,
      googleMaps: input.googleMaps,
      tags: input.tags,
      notes: input.notes,
    });
  }

  async delete(tenantId: number, id: string) {
    return this.repo.deletePartner(tenantId, id);
  }

  // ─── Contacts ────────────────────────────────────────────────────────────

  async listContacts(tenantId: number, filters?: { partenaireId?: string; limit?: number }) {
    return this.repo.listPartnerContacts(tenantId, filters);
  }

  async createContact(tenantId: number, input: CreatePartnerContactInput) {
    return this.repo.createPartnerContact(tenantId, {
      partenaireId: input.partenaireId,
      nom: input.nom,
      fonction: input.fonction,
      telephone: input.telephone,
      whatsapp: input.whatsapp,
      email: input.email,
      langues: input.langues,
      contactPrincipal: input.contactPrincipal,
      notes: input.notes,
    });
  }

  async updateContact(tenantId: number, id: string, input: UpdatePartnerContactInput) {
    return this.repo.updatePartnerContact(tenantId, id, {
      nom: input.nom,
      fonction: input.fonction,
      telephone: input.telephone,
      whatsapp: input.whatsapp,
      email: input.email,
      langues: input.langues,
      contactPrincipal: input.contactPrincipal,
      notes: input.notes,
    });
  }

  async deleteContact(tenantId: number, id: string) {
    return this.repo.deletePartnerContact(tenantId, id);
  }

  // ─── Catalogue ───────────────────────────────────────────────────────────

  async listCatalogue(tenantId: number, filters?: { partenaireId?: string; typeService?: string; search?: string; limit?: number }) {
    return this.repo.listCatalogue(tenantId, filters);
  }

  async createCatalogue(tenantId: number, input: CreateCatalogueInput) {
    return this.repo.createCatalogue(tenantId, {
      partenaireId: input.partenaireId,
      typeService: input.typeService,
      designation: input.designation,
      prixPublic: input.prixPublic,
      prixEEmc: input.prixEEmc,
      conditions: input.conditions,
      attributs: input.attributs,
    });
  }

  async updateCatalogue(tenantId: number, id: number, input: UpdateCatalogueInput) {
    return this.repo.updateCatalogue(tenantId, id, {
      typeService: input.typeService,
      designation: input.designation,
      prixPublic: input.prixPublic,
      prixEEmc: input.prixEEmc,
      conditions: input.conditions,
      attributs: input.attributs,
    });
  }

  async deleteCatalogue(tenantId: number, id: number) {
    return this.repo.deleteCatalogue(tenantId, id);
  }

  // ─── Commissions ─────────────────────────────────────────────────────────

  async listCommissions(tenantId: number, filters?: { partenaireId?: string; statutPaiement?: string; from?: string; to?: string; limit?: number }) {
    return this.repo.listCommissions(tenantId, filters);
  }

  async createCommission(tenantId: number, input: CreateCommissionInput) {
    return this.repo.createCommission(tenantId, {
      partenaireId: input.partenaireId,
      date: input.date,
      service: input.service,
      prixAchat: input.prixAchat,
      prixVente: input.prixVente,
      statutPaiement: input.statutPaiement,
    });
  }

  async updateCommission(tenantId: number, id: number, input: UpdateCommissionInput) {
    return this.repo.updateCommission(tenantId, id, {
      date: input.date,
      service: input.service,
      prixAchat: input.prixAchat,
      prixVente: input.prixVente,
      statutPaiement: input.statutPaiement,
    });
  }

  async deleteCommission(tenantId: number, id: number) {
    return this.repo.deleteCommission(tenantId, id);
  }

  // ─── Suivi ───────────────────────────────────────────────────────────────

  async listSuivi(tenantId: number, filters?: { partenaireId?: string; responsable?: string; limit?: number }) {
    return this.repo.listSuivi(tenantId, filters);
  }

  async createSuivi(tenantId: number, input: CreateSuiviInput) {
    return this.repo.createSuivi(tenantId, {
      partenaireId: input.partenaireId,
      dateAction: input.dateAction,
      typeInteraction: input.typeInteraction,
      compteRendu: input.compteRendu,
      responsableEmc: input.responsableEmc,
      dateRelance: input.dateRelance,
    });
  }

  async updateSuivi(tenantId: number, id: number, input: UpdateSuiviInput) {
    return this.repo.updateSuivi(tenantId, id, {
      dateAction: input.dateAction,
      typeInteraction: input.typeInteraction,
      compteRendu: input.compteRendu,
      responsableEmc: input.responsableEmc,
      dateRelance: input.dateRelance,
    });
  }

  async deleteSuivi(tenantId: number, id: number) {
    return this.repo.deleteSuivi(tenantId, id);
  }

  // ─── Devis ───────────────────────────────────────────────────────────────

  async listDevis(tenantId: number) {
    return this.repo.listDevis(tenantId);
  }

  async getDevis(tenantId: number, id: number) {
    return this.repo.getDevisById(tenantId, id);
  }

  async createDevis(tenantId: number, input: CreateDevisInput) {
    return this.repo.createDevis(tenantId, {
      dateDevis: input.dateDevis,
      clientEvenement: input.clientEvenement,
      lignes: input.lignes,
    });
  }

  async updateDevis(tenantId: number, id: number, input: UpdateDevisInput) {
    return this.repo.updateDevis(tenantId, id, {
      dateDevis: input.dateDevis,
      clientEvenement: input.clientEvenement,
      lignes: input.lignes,
    });
  }

  async deleteDevis(tenantId: number, id: number) {
    return this.repo.deleteDevis(tenantId, id);
  }

  // ─── Dashboard ───────────────────────────────────────────────────────────

  async getDashboard(tenantId: number): Promise<PartnerDashboard> {
    return this.repo.getPartnerDashboard(tenantId);
  }
}

export const partnerService = new PartnerService();
