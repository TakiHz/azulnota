export type InvoiceType = 'NFE' | 'NFSE';
export type InvoiceStatus = 'AUTORIZADA' | 'RASCUNHO' | 'CANCELADA';
export type PaymentMethod = 'PIX' | 'BOLETO' | 'CARTAO' | 'DINHEIRO';
export type ReceivableStatus = 'EM_ABERTO' | 'RECEBIDO' | 'ATRASADO';

export interface Company {
  legalName: string;
  tradeName: string;
  cnpj: string;
  stateRegistration: string;
  municipalRegistration: string;
  taxRegime: 'SIMPLES_NACIONAL' | 'LUCRO_PRESUMIDO' | 'LUCRO_REAL';
  ufCode: string;
  state: string;
  city: string;
  address: string;
  zipCode: string;
  email: string;
  phone: string;
  nfeSeries: number;
  nfseSeries: number;
  nextNfeNumber: number;
  nextNfseNumber: number;
  environment: 'HOMOLOGACAO' | 'PRODUCAO';
}

export interface Client {
  id: string;
  name: string;
  document: string;
  stateRegistration: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
}

export interface CatalogItem {
  id: string;
  kind: 'PRODUTO' | 'SERVICO';
  code: string;
  name: string;
  unit: string;
  unitPrice: number;
  ncm: string;
  cfop: string;
  serviceCode: string;
  taxRate: number;
}

export interface InvoiceItem {
  itemNumber: number;
  catalogItemId?: string | null;
  code: string;
  description: string;
  ncm: string;
  cfop: string;
  serviceCode: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  total: number;
  taxRate: number;
}

export interface InvoiceTotals {
  subtotal: number;
  discountTotal: number;
  netTotal: number;
  icmsTotal: number;
  issTotal: number;
  pisTotal: number;
  cofinsTotal: number;
  taxTotal: number;
}

export interface Invoice {
  id: string;
  type: InvoiceType;
  number: number;
  series: number;
  status: InvoiceStatus;
  clientId: string;
  clientSnapshot: Client;
  operationNature: string;
  paymentMethod: PaymentMethod;
  dueDate: string;
  createdAt: string;
  issuedAt: string | null;
  canceledAt: string | null;
  cancelReason: string;
  accessKey: string;
  protocol: string;
  verificationCode: string;
  items: InvoiceItem[];
  totals: InvoiceTotals;
  notes: string;
}

export interface Receivable {
  id: string;
  invoiceId: string;
  invoiceLabel: string;
  clientName: string;
  dueDate: string;
  amount: number;
  paymentMethod: PaymentMethod;
  status: ReceivableStatus;
  paidAt: string | null;
}

export interface DashboardData {
  company: Company;
  kpis: {
    totalRevenue: number;
    monthRevenue: number;
    authorizedCount: number;
    draftCount: number;
    estimatedTaxes: number;
    openReceivables: number;
  };
  chartSeries: Array<{
    key: string;
    label: string;
    revenue: number;
    taxes: number;
  }>;
  recentInvoices: Invoice[];
  pendingReceivables: Receivable[];
}
