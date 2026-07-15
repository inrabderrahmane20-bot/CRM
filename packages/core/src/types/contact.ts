export type ContactStatus = 'pending_confirmation' | 'active' | 'inactive' | 'refused' | 'vip' | 'cancelled';
export type ContactSource = 'manual' | 'booking' | 'import' | 'webhook' | 'connector';

export interface Contact {
  id: number;
  tenantId: number;
  clientCode: string | null;
  firstName: string | null;
  lastName: string | null;
  fullName: string | null;
  email: string | null;
  phone: string | null;
  source: ContactSource;
  sourceId: string | null;
  connectorId: string | null;
  status: ContactStatus;
  tags: string[];
  isVip: boolean;
  notes: string | null;
  activityTitle: string | null;
  activityCategory: string | null;
  activitySection: string | null;
  guests: number | null;
  region: string | null;
  wantedDate: string | null;
  wantedEndDate: string | null;
  timeSlot: string | null;
  city: string | null;
  bookingData: Record<string, unknown> | null;
  customFields: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateContactInput {
  fullName?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  source?: ContactSource;
  sourceId?: string;
  connectorId?: string;
  status?: ContactStatus;
  tags?: string[];
  isVip?: boolean;
  notes?: string;
  activityTitle?: string;
  activityCategory?: string;
  activitySection?: string;
  guests?: number;
  region?: string;
  wantedDate?: string;
  wantedEndDate?: string;
  timeSlot?: string;
  city?: string;
  customFields?: Record<string, unknown>;
}

export interface UpdateContactInput extends Partial<CreateContactInput> {}

export interface ContactFilters {
  search?: string;
  source?: string;
  status?: string;
  vipOnly?: boolean;
  limit?: number;
}
