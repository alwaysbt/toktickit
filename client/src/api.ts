import type { RequesterUser, Category, RelatedSystem, Ticket, Priority, Attachment, AuthUser, StaffQueueQueryParams, PaginatedStaffTickets } from "./types";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

export type { Category, Ticket, Priority, Attachment, AuthUser, StaffQueueQueryParams, PaginatedStaffTickets };

const TOKEN_KEY = "toktickit_auth_token";

export function getAuthToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function removeAuthToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

function getAuthHeaders(extraHeaders: Record<string, string> = {}): Record<string, string> {
  const token = getAuthToken();
  const headers: Record<string, string> = { ...extraHeaders };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
}

export interface SystemStatus {
  online: boolean;
  categories: Category[];
}

export interface HealthResponse {
  status: string;
  service: string;
}

export interface PaginatedTickets {
  data: Ticket[];
  pagination: {
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };
}

export interface TicketQueryParams {
  requesterId?: number;
  search?: string;
  categoryId?: number;
  requestedPriority?: string;
  currentStatus?: string;
  page?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

// ---------------------------------------------------------------------------
// Authentication API Calls
// ---------------------------------------------------------------------------

export async function login(email: string, password: string): Promise<{ token: string; user: AuthUser }> {
  const res = await fetch(`${API_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || "Invalid email or password");
  }

  setAuthToken(data.token);
  return data;
}

export async function logout(): Promise<void> {
  try {
    await fetch(`${API_URL}/api/auth/logout`, {
      method: "POST",
      headers: getAuthHeaders(),
    });
  } finally {
    removeAuthToken();
  }
}

export async function getMe(): Promise<AuthUser> {
  const res = await fetch(`${API_URL}/api/auth/me`, {
    headers: getAuthHeaders(),
  });

  if (!res.ok) {
    removeAuthToken();
    throw new Error("Session expired or invalid");
  }

  const data = await res.json();
  return data.user;
}

export async function changePassword(
  currentPassword: string,
  newPassword: string,
  confirmPassword: string
): Promise<{ message: string; user: AuthUser; token: string }> {
  const res = await fetch(`${API_URL}/api/auth/change-password`, {
    method: "POST",
    headers: getAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
  });

  const data = await res.json();
  if (!res.ok) {
    const errorMsg = data?.details?.[0]?.message || data?.message || "Failed to change password";
    throw new Error(errorMsg);
  }

  if (data.token) {
    setAuthToken(data.token);
  }

  return data;
}

// ---------------------------------------------------------------------------
// Standard Reference & Ticket API Calls
// ---------------------------------------------------------------------------

export async function checkHealth(): Promise<HealthResponse> {
  const res = await fetch(`${API_URL}/api/health`);
  if (!res.ok) {
    throw new Error("Unable to connect to TokTickIT API");
  }
  return res.json();
}

export async function checkSystem(): Promise<SystemStatus> {
  const healthRes = await fetch(`${API_URL}/api/health`);
  if (!healthRes.ok) {
    throw new Error("Unable to connect to TokTickIT API");
  }
  const catRes = await fetch(`${API_URL}/api/categories`);
  if (!catRes.ok) {
    throw new Error("Unable to connect to TokTickIT API");
  }
  const categories: Category[] = await catRes.json();
  return { online: true, categories };
}

export async function fetchRequesters(activeOnly: boolean = true): Promise<RequesterUser[]> {
  const res = await fetch(`${API_URL}/api/requesters?activeOnly=${activeOnly}`, {
    headers: getAuthHeaders(),
  });
  if (!res.ok) {
    throw new Error("Failed to load development requesters");
  }
  return res.json();
}

export async function fetchCategories(): Promise<Category[]> {
  const res = await fetch(`${API_URL}/api/categories`, {
    headers: getAuthHeaders(),
  });
  if (!res.ok) {
    throw new Error("Failed to load categories");
  }
  return res.json();
}

export async function fetchRelatedSystems(): Promise<RelatedSystem[]> {
  const res = await fetch(`${API_URL}/api/related-systems`, {
    headers: getAuthHeaders(),
  });
  if (!res.ok) {
    throw new Error("Failed to load related systems");
  }
  return res.json();
}

export async function createTicket(formData: FormData): Promise<Ticket> {
  const res = await fetch(`${API_URL}/api/tickets`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: formData,
  });

  const data = await res.json();
  if (!res.ok) {
    const errorMsg = data?.details?.[0]?.message || data?.message || "Failed to create ticket";
    throw new Error(errorMsg);
  }

  return data;
}

export async function fetchTickets(params: TicketQueryParams): Promise<PaginatedTickets> {
  const query = new URLSearchParams();
  if (params.requesterId) query.append("requesterId", String(params.requesterId));

  if (params.search) query.append("search", params.search);
  if (params.categoryId) query.append("categoryId", String(params.categoryId));
  if (params.requestedPriority) query.append("requestedPriority", params.requestedPriority);
  if (params.currentStatus) query.append("currentStatus", params.currentStatus);
  if (params.page) query.append("page", String(params.page));
  if (params.pageSize) query.append("pageSize", String(params.pageSize));
  if (params.sortBy) query.append("sortBy", params.sortBy);
  if (params.sortOrder) query.append("sortOrder", params.sortOrder);

  const res = await fetch(`${API_URL}/api/tickets?${query.toString()}`, {
    headers: getAuthHeaders(),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to load tickets");
  }

  return res.json();
}

export async function fetchTicketDetail(id: number, requesterId?: number): Promise<Ticket> {
  const query = requesterId ? `?requesterId=${requesterId}` : "";
  const res = await fetch(`${API_URL}/api/tickets/${id}${query}`, {
    headers: getAuthHeaders(),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || `Failed to load ticket details (HTTP ${res.status})`);
  }
  return res.json();
}

export async function indicateResolved(ticketId: number): Promise<{ message: string; requesterResolved: boolean }> {
  const res = await fetch(`${API_URL}/api/tickets/${ticketId}/resolve-intent`, {
    method: "PATCH",
    headers: getAuthHeaders({ "Content-Type": "application/json" }),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to update resolution intent");
  }
  return res.json();
}

export async function uploadAttachment(ticketId: number, file: File, requesterId?: number): Promise<Attachment> {
  const formData = new FormData();
  if (requesterId) formData.append("requesterId", String(requesterId));
  formData.append("file", file);

  const res = await fetch(`${API_URL}/api/tickets/${ticketId}/attachments`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: formData,
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || "Failed to upload attachment");
  }
  return data;
}

export async function removeAttachment(
  attachmentId: number,
  removalReason: string,
  requesterId?: number
): Promise<Attachment> {
  const res = await fetch(`${API_URL}/api/attachments/${attachmentId}/remove`, {
    method: "PATCH",
    headers: getAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({
      requesterId,
      removalReason,
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || "Failed to remove attachment");
  }
  return data;
}

export function getAttachmentDownloadUrl(attachmentId: number, requesterId?: number): string {
  const query = requesterId ? `?requesterId=${requesterId}` : "";
  return `${API_URL}/api/attachments/${attachmentId}/download${query}`;
}

// ---------------------------------------------------------------------------
// IT Staff Ticket Queue API Calls
// ---------------------------------------------------------------------------

export async function fetchStaffTickets(
  params: StaffQueueQueryParams = {}
): Promise<PaginatedStaffTickets> {
  const query = new URLSearchParams();
  if (params.search) query.append("search", params.search);
  if (params.status && params.status !== "ALL") query.append("status", params.status);
  if (params.requestedPriority && params.requestedPriority !== "ALL") {
    query.append("requestedPriority", params.requestedPriority);
  }
  if (params.itPriority && params.itPriority !== "ALL") {
    query.append("itPriority", params.itPriority);
  }
  if (params.ownerId !== undefined && params.ownerId !== "" && params.ownerId !== "ALL") {
    query.append("ownerId", String(params.ownerId));
  }
  if (params.sortBy) query.append("sortBy", params.sortBy);
  if (params.sortOrder) query.append("sortOrder", params.sortOrder);
  if (params.page) query.append("page", String(params.page));
  if (params.pageSize) query.append("pageSize", String(params.pageSize));

  const res = await fetch(`${API_URL}/api/staff/tickets?${query.toString()}`, {
    headers: getAuthHeaders(),
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || `Failed to fetch staff tickets: ${res.statusText}`);
  }

  const json = await res.json();
  return {
    items: json.items || json.data || [],
    total: json.total || 0,
    page: json.page || 1,
    pageSize: json.pageSize || 10,
    totalPages: json.totalPages || 1,
  };
}
