import type {
  IContactRepository, IDealRepository, ISupplierRepository,
  IInteractionRepository, IDocumentRepository, IPartnerRepository,
  IAnalyticsRepository, IAuditRepository, IUserRepository,
} from '@crm/core';
import * as contactRepo from './repositories/contact.repository';
import * as dealRepo from './repositories/deal.repository';
import * as supplierRepo from './repositories/supplier.repository';
import * as interactionRepo from './repositories/interaction.repository';
import * as documentRepo from './repositories/document.repository';
import * as partnerRepo from './repositories/partner.repository';
import * as analyticsRepo from './repositories/analytics.repository';
import * as auditRepo from './repositories/audit.repository';
import * as userRepo from './repositories/user.repository';

export interface DataConnector {
  contacts: IContactRepository;
  deals: IDealRepository;
  suppliers: ISupplierRepository;
  interactions: IInteractionRepository;
  documents: IDocumentRepository;
  partners: IPartnerRepository;
  analytics: IAnalyticsRepository;
  audit: IAuditRepository;
  users: IUserRepository;
}

export class MariaDBConnector implements DataConnector {
  contacts: IContactRepository = contactRepo;
  deals: IDealRepository = dealRepo;
  suppliers: ISupplierRepository = supplierRepo;
  interactions: IInteractionRepository = interactionRepo;
  documents: IDocumentRepository = documentRepo;
  partners: IPartnerRepository = partnerRepo;
  analytics: IAnalyticsRepository = analyticsRepo;
  audit: IAuditRepository = auditRepo;
  users: IUserRepository = userRepo;
}

export const defaultConnector = new MariaDBConnector();
