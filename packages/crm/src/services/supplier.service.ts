import { defaultConnector, type DataConnector } from '@crm/database';
import type { CreateSupplierInput, UpdateSupplierInput } from '../validators/schemas';

export class SupplierService {
  private repo;
  constructor(connector?: DataConnector) {
    this.repo = connector?.suppliers || defaultConnector.suppliers;
  }

  async list(tenantId: number) {
    return this.repo.listSuppliers(tenantId);
  }

  async getById(tenantId: number, id: number) {
    return this.repo.getSupplierById(tenantId, id);
  }

  async create(tenantId: number, input: CreateSupplierInput) {
    return this.repo.createSupplier(tenantId, {
      name: input.name,
      contactName: input.contactName,
      email: input.email || undefined,
      phone: input.phone,
      address: input.address,
      city: input.city,
      category: input.category,
      notes: input.notes,
      status: input.status as any,
    });
  }

  async update(tenantId: number, id: number, input: UpdateSupplierInput) {
    return this.repo.updateSupplier(tenantId, id, {
      name: input.name,
      contactName: input.contactName,
      email: input.email || undefined,
      phone: input.phone,
      address: input.address,
      city: input.city,
      category: input.category,
      notes: input.notes,
      status: input.status as any,
    });
  }

  async delete(tenantId: number, id: number) {
    return this.repo.deleteSupplier(tenantId, id);
  }
}

export const supplierService = new SupplierService();
