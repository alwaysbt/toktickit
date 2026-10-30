export type Role = "REQUESTER" | "IT_STAFF" | "ADMINISTRATOR";

export interface AuthUser {
  id: number;
  email: string;
  fullName: string;
  role: Role;
  mustChangePassword: boolean;
}

export interface StaffUser {
  id: number;
  fullName: string;
  email: string;
  role: Role;
}

export interface AdminUser {
  id: number;
  fullName: string;
  email: string;
  role: Role;
  isActive: boolean;
  mustChangePassword: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface RequesterUser {
  id: number;
  name: string;
  email: string;
  department: string;
  isActive: boolean;
}

export interface Category {
  id: number;
  name: string;
}

export interface RelatedSystem {
  id: number;
  name: string;
  description?: string | null;
  isActive: boolean;
}

export type Priority = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export interface Attachment {
  id: number;
  ticketId: number;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  isRemoved: boolean;
  removalReason?: string | null;
  removedAt?: string | null;
  createdAt: string;
}

export interface PublicComment {
  id: number;
  ticketId: number;
  content: string;
  createdAt: string;
  author: {
    id: number;
    fullName: string;
    role: Role;
  };
}

export interface InternalNote {
  id: number;
  ticketId: number;
  content: string;
  createdAt: string;
  author: {
    id: number;
    fullName: string;
    role: Role;
  };
}

export interface ActionTaken {
  id: number;
  ticketId: number;
  performedById: number;
  performedBy: {
    id: number;
    fullName: string;
    email?: string;
    role: Role;
  };
  actionDateTime: string;
  actionDescription: string;
  result: string;
  followUpRequired: boolean;
  followUpNote?: string | null;
  attachmentNotes?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateActionTakenPayload {
  actionDescription: string;
  result: string;
  followUpRequired?: boolean;
  followUpNote?: string | null;
  attachmentNotes?: string | null;
  actionDateTime?: string;
}

export interface Ticket {
  id: number;
  ticketNumber: string;
  requesterId: number;
  requester?: {
    id: number;
    fullName?: string;
    name?: string;
    email: string;
    department?: string;
  };
  ownerId?: number | null;
  owner?: {
    id: number;
    fullName: string;
    email: string;
  } | null;
  categoryId: number;
  category?: Category | string;
  relatedSystemId: number;
  relatedSystem?: RelatedSystem | string | null;
  summary: string;
  description: string;
  requestedPriority: Priority;
  itPriority?: Priority;
  currentStatus: string;
  requesterResolved?: boolean;
  attachmentCount?: number;
  attachments?: Attachment[];
  publicComments?: PublicComment[];
  internalNotes?: InternalNote[];
  actionsTaken?: ActionTaken[];
  createdAt: string;
  updatedAt: string;
}

export interface StaffQueueQueryParams {
  search?: string;
  status?: string;
  requestedPriority?: string;
  itPriority?: string;
  ownerId?: string | number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  page?: number;
  pageSize?: number;
}

export interface PaginatedStaffTickets {
  items: Ticket[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
