import { z } from 'zod';

export const createContactSchema = z.object({
  fullName: z.string().max(255).optional(),
  firstName: z.string().max(100).optional(),
  lastName: z.string().max(100).optional(),
  email: z.string().email().max(255).optional().or(z.literal('')),
  phone: z.string().max(50).optional(),
  source: z.enum(['manual', 'booking', 'import', 'webhook', 'connector']).optional(),
  sourceId: z.string().max(100).optional(),
  connectorId: z.string().max(100).optional(),
  status: z.enum(['pending_confirmation', 'active', 'inactive', 'refused', 'vip', 'cancelled']).optional(),
  tags: z.array(z.string()).optional(),
  isVip: z.boolean().optional(),
  notes: z.string().optional(),
  activityTitle: z.string().max(255).optional(),
  activityCategory: z.string().max(100).optional(),
  activitySection: z.string().max(100).optional(),
  guests: z.number().int().min(0).optional(),
  region: z.string().max(100).optional(),
  wantedDate: z.string().optional(),
  wantedEndDate: z.string().optional(),
  timeSlot: z.string().max(50).optional(),
  city: z.string().max(100).optional(),
  customFields: z.record(z.unknown()).optional(),
});

export const updateContactSchema = createContactSchema.partial();

export const createDealSchema = z.object({
  title: z.string().min(1, 'Title is required').max(255),
  contactId: z.number().int().positive().optional(),
  stageId: z.number().int().positive().optional(),
  value: z.number().min(0).optional(),
  activityId: z.string().max(191).optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  notes: z.string().optional(),
});

export const updateDealSchema = z.object({
  title: z.string().min(1).max(255).optional(),
  contactId: z.number().int().positive().nullable().optional(),
  stageId: z.number().int().positive().optional(),
  value: z.number().min(0).nullable().optional(),
  activityId: z.string().max(191).nullable().optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  notes: z.string().nullable().optional(),
  sortOrder: z.number().int().min(0).optional(),
});

export const createSupplierSchema = z.object({
  name: z.string().min(1, 'Name is required').max(255),
  contactName: z.string().max(255).optional(),
  email: z.string().email().max(255).optional().or(z.literal('')),
  phone: z.string().max(50).optional(),
  address: z.string().optional(),
  city: z.string().max(100).optional(),
  category: z.string().max(100).optional(),
  notes: z.string().optional(),
  status: z.enum(['active', 'inactive']).optional(),
});

export const updateSupplierSchema = createSupplierSchema.partial();

export const createInteractionSchema = z.object({
  contactId: z.number().int().positive(),
  dealId: z.number().int().positive().optional(),
  type: z.enum(['note', 'call', 'email', 'meeting']),
  content: z.string().min(1, 'Content is required'),
});

export type CreateContactInput = z.infer<typeof createContactSchema>;
export type UpdateContactInput = z.infer<typeof updateContactSchema>;
export type CreateDealInput = z.infer<typeof createDealSchema>;
export type UpdateDealInput = z.infer<typeof updateDealSchema>;
export type CreateSupplierInput = z.infer<typeof createSupplierSchema>;
export type UpdateSupplierInput = z.infer<typeof updateSupplierSchema>;
export type CreateInteractionInput = z.infer<typeof createInteractionSchema>;
