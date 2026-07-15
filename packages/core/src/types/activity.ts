export interface Interaction {
  id: number;
  tenantId: number;
  contactId: number;
  dealId: number | null;
  type: 'note' | 'call' | 'email' | 'meeting';
  content: string;
  createdAt: Date;
}

export interface CreateInteractionInput {
  contactId: number;
  dealId?: number;
  type: Interaction['type'];
  content: string;
}

export interface Activity {
  id: number;
  tenantId: number;
  adminId: number | null;
  adminEmail: string | null;
  adminName: string | null;
  action: string;
  entityType: string | null;
  entityId: string | null;
  entityName: string | null;
  details: Record<string, unknown> | null;
  createdAt: Date;
}

export interface Task {
  id: number;
  tenantId: number;
  title: string;
  description: string | null;
  contactId: number | null;
  dealId: number | null;
  assignedTo: number | null;
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  priority: 'low' | 'medium' | 'high';
  dueDate: string | null;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface Document {
  id: number;
  tenantId: number;
  contactId: number;
  name: string;
  fileName: string | null;
  fileType: string | null;
  fileSize: number | null;
  fileData: string | null;
  uploadedBy: string | null;
  createdAt: Date;
}
