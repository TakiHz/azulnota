import type { CatalogItem, Client, Company, DashboardData, Invoice, Receivable } from '../types';

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
    ...init,
  });
  if (!res.ok) {
    let message = `Erro ${res.status}`;
    try {
      const body = await res.json();
      if (body?.error) message = body.error;
    } catch {
      // ignore json parse error
    }
    throw new Error(message);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

export const api = {
  getDashboard: () => request<DashboardData>('/api/dashboard'),
  getCompany: () => request<Company>('/api/company'),
  updateCompany: (data: Partial<Company>) =>
    request<Company>('/api/company', { method: 'PUT', body: JSON.stringify(data) }),

  getClients: () => request<Client[]>('/api/clients'),
  createClient: (data: Omit<Client, 'id'>) =>
    request<Client>('/api/clients', { method: 'POST', body: JSON.stringify(data) }),
  deleteClient: (id: string) => request<void>(`/api/clients/${id}`, { method: 'DELETE' }),

  getCatalog: () => request<CatalogItem[]>('/api/catalog'),
  createCatalogItem: (data: Omit<CatalogItem, 'id'>) =>
    request<CatalogItem>('/api/catalog', { method: 'POST', body: JSON.stringify(data) }),
  deleteCatalogItem: (id: string) => request<void>(`/api/catalog/${id}`, { method: 'DELETE' }),

  getInvoices: (params?: { type?: string; status?: string; q?: string }) => {
    const sp = new URLSearchParams();
    if (params?.type && params.type !== 'ALL') sp.set('type', params.type);
    if (params?.status && params.status !== 'ALL') sp.set('status', params.status);
    if (params?.q) sp.set('q', params.q);
    const qs = sp.toString();
    return request<Invoice[]>(`/api/invoices${qs ? `?${qs}` : ''}`);
  },
  createInvoice: (payload: {
    type: 'NFE' | 'NFSE';
    clientId: string;
    operationNature: string;
    paymentMethod: string;
    dueDate: string;
    items: Array<{
      catalogItemId?: string | null;
      code?: string;
      description: string;
      ncm?: string;
      cfop?: string;
      serviceCode?: string;
      unit: string;
      quantity: number;
      unitPrice: number;
      discount: number;
      taxRate: number;
    }>;
    notes: string;
    emitNow: boolean;
  }) => request<Invoice>('/api/invoices', { method: 'POST', body: JSON.stringify(payload) }),
  issueInvoice: (id: string) => request<Invoice>(`/api/invoices/${id}/issue`, { method: 'POST' }),
  cancelInvoice: (id: string, reason: string) =>
    request<Invoice>(`/api/invoices/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),

  getReceivables: () => request<Receivable[]>('/api/receivables'),
  markReceivablePaid: (id: string) =>
    request<Receivable>(`/api/receivables/${id}/pay`, { method: 'PATCH' }),
};
