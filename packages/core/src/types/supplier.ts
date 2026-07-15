export interface Supplier {
  id: number;
  tenantId: number;
  name: string;
  contactName: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  category: string | null;
  notes: string | null;
  status: 'active' | 'inactive';
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateSupplierInput {
  name: string;
  contactName?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  category?: string;
  notes?: string;
  status?: 'active' | 'inactive';
}

export interface UpdateSupplierInput extends Partial<CreateSupplierInput> {}
