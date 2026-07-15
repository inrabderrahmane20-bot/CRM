import type { Contact, ContactFilters, CreateContactInput, UpdateContactInput } from '../types/contact';
import type { Deal, CreateDealInput, UpdateDealInput, PipelineStage } from '../types/deal';
import type { Supplier, CreateSupplierInput, UpdateSupplierInput } from '../types/supplier';
import type {
  Partner, PartnerContact, CatalogueItem, Commission, SuiviCommercial, Devis,
  CreatePartnerInput, UpdatePartnerInput,
  CreatePartnerContactInput, UpdatePartnerContactInput,
  CreateCatalogueInput, UpdateCatalogueInput,
  CreateCommissionInput, UpdateCommissionInput,
  CreateSuiviInput, UpdateSuiviInput,
  CreateDevisInput, UpdateDevisInput,
  PartnerFilters, PartnerDashboard,
} from '../types/partner';

export interface IContactRepository {
  generateClientCode(tenantId: number): Promise<string>;
  listContacts(tenantId: number, filters?: ContactFilters): Promise<Contact[]>;
  getContactById(tenantId: number, id: number): Promise<Contact | null>;
  createContact(tenantId: number, input: CreateContactInput): Promise<Contact>;
  updateContact(tenantId: number, id: number, input: UpdateContactInput): Promise<Contact | null>;
  deleteContact(tenantId: number, id: number): Promise<boolean>;
  getContactDeals(tenantId: number, contactId: number): Promise<unknown[]>;
  getContactInteractions(tenantId: number, contactId: number, limit?: number): Promise<unknown[]>;
}

export interface IDealRepository {
  listDeals(tenantId: number, stageId?: number): Promise<Deal[]>;
  getDealById(tenantId: number, id: number): Promise<Deal | null>;
  createDeal(tenantId: number, input: CreateDealInput): Promise<Deal>;
  updateDeal(tenantId: number, id: number, input: UpdateDealInput): Promise<Deal | null>;
  deleteDeal(tenantId: number, id: number): Promise<boolean>;
  getStages(tenantId: number): Promise<PipelineStage[]>;
}

export interface ISupplierRepository {
  listSuppliers(tenantId: number): Promise<Supplier[]>;
  getSupplierById(tenantId: number, id: number): Promise<Supplier | null>;
  createSupplier(tenantId: number, input: CreateSupplierInput): Promise<Supplier>;
  updateSupplier(tenantId: number, id: number, input: UpdateSupplierInput): Promise<Supplier | null>;
  deleteSupplier(tenantId: number, id: number): Promise<boolean>;
}

export interface IInteractionRepository {
  listInteractions(tenantId: number, contactId: number, limit?: number): Promise<unknown[]>;
  createInteraction(tenantId: number, contactId: number, dealId: number | null, type: string, content: string): Promise<unknown>;
}

export interface IDocumentRepository {
  listDocuments(tenantId: number, contactId: number): Promise<unknown[]>;
  createDocument(
    tenantId: number,
    contactId: number,
    doc: { name: string; fileName?: string; fileType?: string; fileSize?: number; fileData: string; uploadedBy?: string | null }
  ): Promise<unknown>;
  deleteDocument(tenantId: number, contactId: number, docId: number): Promise<boolean>;
  getDocumentWithData(tenantId: number, contactId: number, docId: number): Promise<unknown>;
}

export interface IPartnerRepository {
  listPartners(tenantId: number, filters?: PartnerFilters): Promise<Partner[]>;
  getPartnerById(tenantId: number, id: string): Promise<Partner | null>;
  createPartner(tenantId: number, input: CreatePartnerInput): Promise<Partner>;
  updatePartner(tenantId: number, id: string, input: UpdatePartnerInput): Promise<Partner | null>;
  deletePartner(tenantId: number, id: string): Promise<boolean>;
  getPartnerDetail(tenantId: number, id: string): Promise<{
    partner: Partner;
    contacts: PartnerContact[];
    catalogue: CatalogueItem[];
    commissions: Commission[];
    suivi: SuiviCommercial[];
  } | null>;
  listPartnerContacts(tenantId: number, filters?: { partenaireId?: string; limit?: number }): Promise<PartnerContact[]>;
  createPartnerContact(tenantId: number, input: CreatePartnerContactInput): Promise<PartnerContact>;
  updatePartnerContact(tenantId: number, id: string, input: UpdatePartnerContactInput): Promise<PartnerContact | null>;
  deletePartnerContact(tenantId: number, id: string): Promise<boolean>;
  listCatalogue(tenantId: number, filters?: { partenaireId?: string; typeService?: string; search?: string; limit?: number }): Promise<CatalogueItem[]>;
  createCatalogue(tenantId: number, input: CreateCatalogueInput): Promise<CatalogueItem>;
  updateCatalogue(tenantId: number, id: number, input: UpdateCatalogueInput): Promise<CatalogueItem | null>;
  deleteCatalogue(tenantId: number, id: number): Promise<boolean>;
  listCommissions(tenantId: number, filters?: { partenaireId?: string; statutPaiement?: string; from?: string; to?: string; limit?: number }): Promise<Commission[]>;
  createCommission(tenantId: number, input: CreateCommissionInput): Promise<Commission>;
  updateCommission(tenantId: number, id: number, input: UpdateCommissionInput): Promise<Commission | null>;
  deleteCommission(tenantId: number, id: number): Promise<boolean>;
  listSuivi(tenantId: number, filters?: { partenaireId?: string; responsable?: string; limit?: number }): Promise<SuiviCommercial[]>;
  createSuivi(tenantId: number, input: CreateSuiviInput): Promise<SuiviCommercial>;
  updateSuivi(tenantId: number, id: number, input: UpdateSuiviInput): Promise<SuiviCommercial | null>;
  deleteSuivi(tenantId: number, id: number): Promise<boolean>;
  listDevis(tenantId: number): Promise<Devis[]>;
  getDevisById(tenantId: number, id: number): Promise<Devis | null>;
  createDevis(tenantId: number, input: CreateDevisInput): Promise<Devis>;
  updateDevis(tenantId: number, id: number, input: UpdateDevisInput): Promise<Devis | null>;
  deleteDevis(tenantId: number, id: number): Promise<boolean>;
  getPartnerDashboard(tenantId: number): Promise<PartnerDashboard>;
}

export interface IAnalyticsRepository {
  getAnalytics(tenantId: number): Promise<{
    totalContacts: number;
    totalDeals: number;
    totalPipelineValue: number;
    dealsByStage: Array<{ stage_name: string; color: string; cnt: number }>;
    dealsMonthly: Array<{ month: string; cnt: number; total_value: number }>;
    valueByStage: Array<{ stage_name: string; color: string; total_value: number }>;
    recentDeals: unknown[];
    topActivities: Array<{ activity_title: string; cnt: number }>;
  }>;
}

export interface IAuditRepository {
  logActivity(
    tenantId: number,
    userId: number | null,
    userEmail: string | null,
    userName: string | null,
    action: string,
    entityType: string,
    entityId: string | number | null,
    entityName: string | null,
    details?: Record<string, unknown>
  ): Promise<void>;
  getAuditLog(tenantId: number, limit?: number, adminId?: number): Promise<unknown[]>;
}

export interface IUserRepository {
  listAdmins(tenantId: number): Promise<unknown[]>;
  getAdminById(tenantId: number, id: number): Promise<unknown>;
  getAdminByEmail(email: string): Promise<unknown>;
  createAdmin(tenantId: number, email: string, hashedPassword: string, name: string | null, role: string): Promise<unknown>;
  updateAdmin(tenantId: number, id: number, fields: { email?: string; name?: string; password?: string; adminRole?: string }): Promise<unknown>;
  demoteAdmin(tenantId: number, id: number): Promise<void>;
}
