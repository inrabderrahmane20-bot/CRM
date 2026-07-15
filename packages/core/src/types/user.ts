export type UserRole = 'super_admin' | 'admin' | 'manager' | 'sales' | 'viewer' | 'dashboard_only';

export type Permission =
  | 'contacts.read' | 'contacts.write' | 'contacts.delete'
  | 'companies.read' | 'companies.write' | 'companies.delete'
  | 'deals.read' | 'deals.write' | 'deals.delete'
  | 'leads.read' | 'leads.write' | 'leads.delete'
  | 'orders.read' | 'orders.write' | 'orders.delete'
  | 'invoices.read' | 'invoices.write' | 'invoices.delete'
  | 'products.read' | 'products.write' | 'products.delete'
  | 'tasks.read' | 'tasks.write' | 'tasks.delete'
  | 'analytics.read'
  | 'automation.read' | 'automation.write'
  | 'integrations.read' | 'integrations.write'
  | 'users.read' | 'users.write' | 'users.delete'
  | 'settings.read' | 'settings.write'
  | 'audit.read';

export interface User {
  id: number;
  tenantId: number;
  email: string;
  name: string | null;
  password?: string;
  role: UserRole;
  permissions: Permission[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export const ROLE_HIERARCHY: Record<UserRole, number> = {
  super_admin: 100,
  admin: 80,
  manager: 60,
  sales: 40,
  viewer: 20,
  dashboard_only: 0,
};

export const DEFAULT_ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  super_admin: Object.entries({
    contacts: ['read', 'write', 'delete'] as const,
    companies: ['read', 'write', 'delete'] as const,
    deals: ['read', 'write', 'delete'] as const,
    leads: ['read', 'write', 'delete'] as const,
    orders: ['read', 'write', 'delete'] as const,
    invoices: ['read', 'write', 'delete'] as const,
    products: ['read', 'write', 'delete'] as const,
    tasks: ['read', 'write', 'delete'] as const,
    analytics: ['read'] as const,
    automation: ['read', 'write'] as const,
    integrations: ['read', 'write'] as const,
    users: ['read', 'write', 'delete'] as const,
    settings: ['read', 'write'] as const,
    audit: ['read'] as const,
  }).flatMap(([entity, actions]) => actions.map(a => `${entity}.${a}` as Permission)),
  admin: ['contacts', 'companies', 'deals', 'leads', 'orders', 'invoices', 'products', 'tasks', 'analytics', 'automation', 'integrations']
    .flatMap(e => ['read', 'write', 'delete'].map(a => `${e}.${a}` as Permission)),
  manager: ['contacts', 'companies', 'deals', 'leads', 'orders', 'invoices', 'products', 'tasks', 'analytics']
    .flatMap(e => ['read', 'write'].map(a => `${e}.${a}` as Permission)),
  sales: ['contacts', 'deals', 'leads', 'tasks', 'activities']
    .flatMap(e => ['read', 'write'].map(a => `${e}.${a}` as Permission)),
  viewer: ['contacts', 'companies', 'deals', 'leads', 'analytics']
    .flatMap(e => ['read'] as const).map(a => a as Permission),
  dashboard_only: [],
};
