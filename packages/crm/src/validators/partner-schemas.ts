import { z } from 'zod';

const ptnCategories = [
  'Hébergement', 'Transport', 'Activités', 'Restauration',
  'Musique & Animation', 'Photo & Vidéo', 'Bien-être', 'Lieux Événementiels',
] as const;

const ptnStatuts = ['En discussion', 'Actif', 'Suspendu', 'Contrat Expiré'] as const;
const ptnPriorites = ['P1', 'P2', 'P3'] as const;

// ─── Partner ──────────────────────────────────────────────────────────────────

export const createPartnerSchema = z.object({
  nomCommercial: z.string().min(1, 'Le nom commercial est requis').max(255),
  categorie: z.enum(ptnCategories).nullable().optional(),
  sousCategorie: z.string().max(120).nullable().optional(),
  ville: z.string().max(60).nullable().optional(),
  adresse: z.string().nullable().optional(),
  priorite: z.enum(ptnPriorites).nullable().optional(),
  statut: z.enum(ptnStatuts).optional(),
  commissionStandard: z.number().min(0).max(100).nullable().optional(),
  contratSigne: z.boolean().optional(),
  dateSignature: z.string().nullable().optional(),
  dateExpiration: z.string().nullable().optional(),
  responsableEmc: z.string().max(120).nullable().optional(),
  dernierContact: z.string().nullable().optional(),
  prochaineRelance: z.string().nullable().optional(),
  siteWeb: z.string().max(255).nullable().optional(),
  instagram: z.string().max(255).nullable().optional(),
  googleMaps: z.string().max(500).nullable().optional(),
  tags: z.array(z.string()).optional(),
  notes: z.string().nullable().optional(),
});

export const updatePartnerSchema = createPartnerSchema.partial();

// ─── Partner Contact ──────────────────────────────────────────────────────────

export const createPartnerContactSchema = z.object({
  partenaireId: z.string().min(1, 'Le partenaire est requis'),
  nom: z.string().min(1, 'Le nom est requis').max(255),
  fonction: z.string().max(160).nullable().optional(),
  telephone: z.string().max(60).nullable().optional(),
  whatsapp: z.boolean().optional(),
  email: z.string().email().max(255).nullable().optional().or(z.literal('')),
  langues: z.string().max(160).nullable().optional(),
  contactPrincipal: z.boolean().optional(),
  notes: z.string().nullable().optional(),
});

export const updatePartnerContactSchema = createPartnerContactSchema.omit({ partenaireId: true }).partial();

// ─── Catalogue ────────────────────────────────────────────────────────────────

export const createCatalogueSchema = z.object({
  partenaireId: z.string().min(1, 'Le partenaire est requis'),
  typeService: z.string().min(1, 'Le type de service est requis').max(60),
  designation: z.string().min(1, 'La désignation est requise').max(255),
  prixPublic: z.number().min(0).nullable().optional(),
  prixEEmc: z.number().min(0).nullable().optional(),
  conditions: z.string().nullable().optional(),
  attributs: z.record(z.unknown()).optional(),
});

export const updateCatalogueSchema = createCatalogueSchema.omit({ partenaireId: true }).partial();

// ─── Commission ───────────────────────────────────────────────────────────────

export const createCommissionSchema = z.object({
  partenaireId: z.string().min(1, 'Le partenaire est requis'),
  date: z.string().nullable().optional(),
  service: z.string().max(255).nullable().optional(),
  prixAchat: z.number().min(0).nullable().optional(),
  prixVente: z.number().min(0).nullable().optional(),
  statutPaiement: z.string().max(10).optional(),
});

export const updateCommissionSchema = createCommissionSchema.omit({ partenaireId: true }).partial();

// ─── Suivi Commercial ─────────────────────────────────────────────────────────

export const createSuiviSchema = z.object({
  partenaireId: z.string().min(1, 'Le partenaire est requis'),
  dateAction: z.string().nullable().optional(),
  typeInteraction: z.string().max(40).nullable().optional(),
  compteRendu: z.string().nullable().optional(),
  responsableEmc: z.string().max(120).nullable().optional(),
  dateRelance: z.string().nullable().optional(),
});

export const updateSuiviSchema = createSuiviSchema.omit({ partenaireId: true }).partial();

// ─── Devis ────────────────────────────────────────────────────────────────────

const devisLigneSchema = z.object({
  catalogueId: z.number().int().nullable().optional(),
  categorieService: z.string().max(60).nullable().optional(),
  fournisseur: z.string().max(255).nullable().optional(),
  designationProduit: z.string().max(255).nullable().optional(),
  quantite: z.number().int().min(1).optional(),
  prixAchat: z.number().min(0).nullable().optional(),
  prixVente: z.number().min(0).nullable().optional(),
});

export const createDevisSchema = z.object({
  dateDevis: z.string().nullable().optional(),
  clientEvenement: z.string().max(255).nullable().optional(),
  lignes: z.array(devisLigneSchema).optional(),
});

export const updateDevisSchema = z.object({
  dateDevis: z.string().nullable().optional(),
  clientEvenement: z.string().max(255).nullable().optional(),
  lignes: z.array(devisLigneSchema.extend({ id: z.number().int().optional(), sortOrder: z.number().int().min(0).optional() })).optional(),
});

// ─── Export types ─────────────────────────────────────────────────────────────

export type CreatePartnerInput = z.infer<typeof createPartnerSchema>;
export type UpdatePartnerInput = z.infer<typeof updatePartnerSchema>;
export type CreatePartnerContactInput = z.infer<typeof createPartnerContactSchema>;
export type UpdatePartnerContactInput = z.infer<typeof updatePartnerContactSchema>;
export type CreateCatalogueInput = z.infer<typeof createCatalogueSchema>;
export type UpdateCatalogueInput = z.infer<typeof updateCatalogueSchema>;
export type CreateCommissionInput = z.infer<typeof createCommissionSchema>;
export type UpdateCommissionInput = z.infer<typeof updateCommissionSchema>;
export type CreateSuiviInput = z.infer<typeof createSuiviSchema>;
export type UpdateSuiviInput = z.infer<typeof updateSuiviSchema>;
export type CreateDevisInput = z.infer<typeof createDevisSchema>;
export type UpdateDevisInput = z.infer<typeof updateDevisSchema>;
