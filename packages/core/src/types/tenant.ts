export interface Tenant {
  id: number;
  name: string;
  slug: string;
  plan: TenantPlan;
  config: TenantConfig;
  createdAt: Date;
  updatedAt: Date;
}

export type TenantPlan = 'free' | 'starter' | 'professional' | 'enterprise';

export interface TenantConfig {
  branding?: {
    logo?: string;
    primaryColor?: string;
    companyName?: string;
  };
  features?: Record<string, boolean>;
  limits?: {
    maxUsers?: number;
    maxContacts?: number;
    maxDeals?: number;
    storageMb?: number;
  };
}
