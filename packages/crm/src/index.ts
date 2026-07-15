import { contactService } from './services/contact.service';
import { dealService } from './services/deal.service';
import { supplierService } from './services/supplier.service';
import { analyticsService } from './services/analytics.service';
import { partnerService } from './services/partner.service';
import { interactionService } from './services/interaction.service';
import { documentService } from './services/document.service';
import { syncService } from './services/sync.service';

export { contactService, ContactService } from './services/contact.service';
export { dealService, DealService } from './services/deal.service';
export { supplierService, SupplierService } from './services/supplier.service';
export { analyticsService, AnalyticsService } from './services/analytics.service';
export { partnerService, PartnerService } from './services/partner.service';
export { interactionService, InteractionService } from './services/interaction.service';
export { documentService, DocumentService } from './services/document.service';
export { syncService, SyncService } from './services/sync.service';

export { createContactSchema, updateContactSchema, createDealSchema, updateDealSchema, createSupplierSchema, updateSupplierSchema, createInteractionSchema } from './validators/schemas';
export type { CreateContactInput, UpdateContactInput, CreateDealInput, UpdateDealInput, CreateSupplierInput, UpdateSupplierInput, CreateInteractionInput } from './validators/schemas';

export { createPartnerSchema, updatePartnerSchema, createPartnerContactSchema, updatePartnerContactSchema, createCatalogueSchema, updateCatalogueSchema, createCommissionSchema, updateCommissionSchema, createSuiviSchema, updateSuiviSchema, createDevisSchema, updateDevisSchema } from './validators/partner-schemas';
export type { CreatePartnerInput, UpdatePartnerInput, CreatePartnerContactInput, UpdatePartnerContactInput, CreateCatalogueInput, UpdateCatalogueInput, CreateCommissionInput, UpdateCommissionInput, CreateSuiviInput, UpdateSuiviInput, CreateDevisInput, UpdateDevisInput } from './validators/partner-schemas';
