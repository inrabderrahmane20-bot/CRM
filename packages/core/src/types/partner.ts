export type PartnerStatus = 'En discussion' | 'Actif' | 'Suspendu' | 'Contrat Expiré';
export type PartnerPriority = 'P1' | 'P2' | 'P3';
export type PartnerCategorie =
  | 'Hébergement'
  | 'Transport'
  | 'Activités'
  | 'Restauration'
  | 'Musique & Animation'
  | 'Photo & Vidéo'
  | 'Bien-être'
  | 'Lieux Événementiels';

export interface Partner {
  id: string;
  tenantId: number;
  nomCommercial: string;
  categorie: PartnerCategorie | null;
  sousCategorie: string | null;
  ville: string | null;
  adresse: string | null;
  priorite: PartnerPriority | null;
  statut: PartnerStatus;
  commissionStandard: number | null;
  contratSigne: boolean;
  dateSignature: string | null;
  dateExpiration: string | null;
  responsableEmc: string | null;
  dernierContact: string | null;
  prochaineRelance: string | null;
  siteWeb: string | null;
  instagram: string | null;
  googleMaps: string | null;
  tags: string[];
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface PartnerContact {
  id: string;
  tenantId: number;
  partenaireId: string;
  nom: string;
  fonction: string | null;
  telephone: string | null;
  whatsapp: boolean;
  email: string | null;
  langues: string | null;
  contactPrincipal: boolean;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CatalogueItem {
  id: number;
  tenantId: number;
  code: string | null;
  partenaireId: string;
  typeService: string;
  designation: string;
  prixEPublic: number | null;
  prixEEmc: number | null;
  conditions: string | null;
  attributs: Record<string, unknown>;
  commission: number | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface Commission {
  id: number;
  tenantId: number;
  date: string | null;
  partenaireId: string;
  service: string | null;
  prixAchat: number | null;
  prixVente: number | null;
  statutPaiement: string;
  marge: number;
  pourcentageMarge: number;
  createdAt: Date;
}

export interface SuiviCommercial {
  id: number;
  tenantId: number;
  dateAction: string | null;
  partenaireId: string;
  typeInteraction: string | null;
  compteRendu: string | null;
  responsableEmc: string | null;
  dateRelance: string | null;
  createdAt: Date;
}

export interface DevisLigne {
  id: number;
  tenantId: number;
  devisId: number;
  catalogueId: number | null;
  categorieService: string | null;
  fournisseur: string | null;
  designationProduit: string | null;
  quantite: number;
  prixAchat: number | null;
  prixVente: number | null;
  sortOrder: number;
  sousTotalClient: number;
  margeGeneree: number;
}

export interface Devis {
  id: number;
  tenantId: number;
  dateDevis: string | null;
  clientEvenement: string | null;
  lignes: DevisLigne[];
  totals: {
    totalClientHt: number;
    totalMargeEmc: number;
    tva: number;
    totalTtc: number;
  };
  nbLignes: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreatePartnerInput {
  nomCommercial: string;
  categorie?: PartnerCategorie | null;
  sousCategorie?: string | null;
  ville?: string | null;
  adresse?: string | null;
  priorite?: PartnerPriority | null;
  statut?: PartnerStatus;
  commissionStandard?: number | null;
  contratSigne?: boolean;
  dateSignature?: string | null;
  dateExpiration?: string | null;
  responsableEmc?: string | null;
  dernierContact?: string | null;
  prochaineRelance?: string | null;
  siteWeb?: string | null;
  instagram?: string | null;
  googleMaps?: string | null;
  tags?: string[];
  notes?: string | null;
}

export interface UpdatePartnerInput extends Partial<CreatePartnerInput> {}

export interface CreatePartnerContactInput {
  partenaireId: string;
  nom: string;
  fonction?: string | null;
  telephone?: string | null;
  whatsapp?: boolean;
  email?: string | null;
  langues?: string | null;
  contactPrincipal?: boolean;
  notes?: string | null;
}

export interface UpdatePartnerContactInput extends Partial<Omit<CreatePartnerContactInput, 'partenaireId'>> {}

export interface CreateCatalogueInput {
  partenaireId: string;
  typeService: string;
  designation: string;
  prixPublic?: number | null;
  prixEEmc?: number | null;
  conditions?: string | null;
  attributs?: Record<string, unknown>;
}

export interface UpdateCatalogueInput extends Partial<Omit<CreateCatalogueInput, 'partenaireId'>> {}

export interface CreateCommissionInput {
  partenaireId: string;
  date?: string | null;
  service?: string | null;
  prixAchat?: number | null;
  prixVente?: number | null;
  statutPaiement?: string;
}

export interface UpdateCommissionInput extends Partial<Omit<CreateCommissionInput, 'partenaireId'>> {}

export interface CreateSuiviInput {
  partenaireId: string;
  dateAction?: string | null;
  typeInteraction?: string | null;
  compteRendu?: string | null;
  responsableEmc?: string | null;
  dateRelance?: string | null;
}

export interface UpdateSuiviInput extends Partial<Omit<CreateSuiviInput, 'partenaireId'>> {}

export interface CreateDevisInput {
  dateDevis?: string | null;
  clientEvenement?: string | null;
  lignes?: Array<{
    catalogueId?: number | null;
    categorieService?: string | null;
    fournisseur?: string | null;
    designationProduit?: string | null;
    quantite?: number;
    prixAchat?: number | null;
    prixVente?: number | null;
  }>;
}

export interface UpdateDevisInput {
  dateDevis?: string | null;
  clientEvenement?: string | null;
  lignes?: Array<{
    id?: number;
    catalogueId?: number | null;
    categorieService?: string | null;
    fournisseur?: string | null;
    designationProduit?: string | null;
    quantite?: number;
    prixAchat?: number | null;
    prixVente?: number | null;
    sortOrder?: number;
  }>;
}

export interface PartnerFilters {
  search?: string;
  categorie?: string;
  ville?: string;
  priorite?: string;
  statut?: string;
  responsable?: string;
  limit?: number;
}

export interface PartnerDashboard {
  totalPartenaires: number;
  partenairesActifs: number;
  prospectsDiscussion: number;
  chiffreAffairesGlobal: number;
  margeTotale: number;
  tauxMargeMoyen: number;
  relancesEnRetard: number;
  parCategorie: Array<{ categorie: string; cnt: number }>;
  parVille: Array<{ ville: string; cnt: number }>;
  topPartenaires: Array<{ partenaireId: string; nomCommercial: string; ca: number; marge: number }>;
}
