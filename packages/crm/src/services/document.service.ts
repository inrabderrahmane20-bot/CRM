import { defaultConnector, type DataConnector } from '@crm/database';

export class DocumentService {
  private repo;
  constructor(connector?: DataConnector) {
    this.repo = connector?.documents || defaultConnector.documents;
  }

  async list(tenantId: number, contactId: number) {
    return this.repo.listDocuments(tenantId, contactId);
  }

  async create(tenantId: number, contactId: number, doc: {
    name: string; fileName?: string; fileType?: string; fileSize?: number; fileData: string; uploadedBy?: string | null;
  }) {
    if (!doc.name?.trim()) throw new Error('Le nom du document est requis.');
    if (!doc.fileData) throw new Error('Aucun fichier fourni.');
    if (typeof doc.fileData === 'string' && doc.fileData.length > 8_000_000) {
      throw new Error('Fichier trop volumineux (max 6 Mo).');
    }
    return this.repo.createDocument(tenantId, contactId, doc);
  }

  async delete(tenantId: number, contactId: number, docId: number) {
    if (!docId) throw new Error('doc_id requis');
    return this.repo.deleteDocument(tenantId, contactId, docId);
  }

  async getData(tenantId: number, contactId: number, docId: number) {
    if (!docId) throw new Error('doc_id requis');
    return this.repo.getDocumentWithData(tenantId, contactId, docId);
  }
}

export const documentService = new DocumentService();
