import fs from 'node:fs';
import path from 'node:path';
import { calculateInvoiceTotals, generateAccessKey } from './fiscal.js';

function createSeedData() {
  const company = {
    legalName: 'Vértice Soluções Digitais e Comércio Ltda',
    tradeName: 'Vértice Tecnologia',
    cnpj: '42.819.503/0001-33',
    stateRegistration: '118.492.301.114',
    municipalRegistration: '6.491.820-2',
    taxRegime: 'SIMPLES_NACIONAL',
    ufCode: '35',
    state: 'SP',
    city: 'São Paulo',
    address: 'Av. Paulista, 1439, Conj. 82 — Bela Vista',
    zipCode: '01311-200',
    email: 'fiscal@verticetech.com.br',
    phone: '(11) 3090-4410',
    nfeSeries: 1,
    nfseSeries: 1,
    nextNfeNumber: 1048,
    nextNfseNumber: 315,
    environment: 'HOMOLOGACAO',
  };

  const clients = [
    {
      id: 'cli-1',
      name: 'Horizonte Logística Integrada S.A.',
      document: '18.432.790/0001-40',
      stateRegistration: '240.819.302.119',
      email: 'financeiro@horizontelog.com.br',
      phone: '(11) 4002-8910',
      address: 'Rua Vergueiro, 2253 — Vila Mariana',
      city: 'São Paulo',
      state: 'SP',
      zipCode: '04101-100',
    },
    {
      id: 'cli-2',
      name: 'Café Serra Alta Torrefação Ltda',
      document: '31.904.218/0001-02',
      stateRegistration: '452.103.991.110',
      email: 'compras@cafeserraalta.com.br',
      phone: '(31) 3281-1904',
      address: 'Av. Raja Gabaglia, 1890 — Estoril',
      city: 'Belo Horizonte',
      state: 'MG',
      zipCode: '30494-170',
    },
    {
      id: 'cli-3',
      name: 'Clínica MedPrime Diagnósticos Ltda',
      document: '27.614.889/0001-53',
      stateRegistration: 'ISENTO',
      email: 'contabilidade@medprime.med.br',
      phone: '(21) 3544-7100',
      address: 'Av. das Américas, 3434 — Barra da Tijuca',
      city: 'Rio de Janeiro',
      state: 'RJ',
      zipCode: '22640-102',
    },
    {
      id: 'cli-4',
      name: 'Construtora Alvorada Sul Engenharia Ltda',
      document: '09.541.320/0001-23',
      stateRegistration: '091.482.100-4',
      email: 'nfe@alvoradasul.eng.br',
      phone: '(41) 3014-6620',
      address: 'Rua Visconde de Nácar, 1440 — Centro',
      city: 'Curitiba',
      state: 'PR',
      zipCode: '80410-201',
    },
  ];

  const catalog = [
    {
      id: 'cat-1',
      kind: 'SERVICO',
      code: 'SRV-001',
      name: 'Licenciamento e Suporte ERP Mensal',
      unit: 'SV',
      unitPrice: 2450.0,
      ncm: '',
      cfop: '',
      serviceCode: '01.05',
      taxRate: 5.0,
    },
    {
      id: 'cat-2',
      kind: 'SERVICO',
      code: 'SRV-002',
      name: 'Consultoria de Integração Fiscal e API',
      unit: 'HR',
      unitPrice: 280.0,
      ncm: '',
      cfop: '',
      serviceCode: '01.07',
      taxRate: 5.0,
    },
    {
      id: 'cat-3',
      kind: 'PRODUTO',
      code: 'PRD-101',
      name: 'Terminal PDV Touch Dual Screen 15"',
      unit: 'UN',
      unitPrice: 3290.0,
      ncm: '84714100',
      cfop: '5102',
      serviceCode: '',
      taxRate: 6.0,
    },
    {
      id: 'cat-4',
      kind: 'PRODUTO',
      code: 'PRD-102',
      name: 'Leitor Código de Barras 2D Sem Fio',
      unit: 'UN',
      unitPrice: 485.0,
      ncm: '84719012',
      cfop: '5102',
      serviceCode: '',
      taxRate: 6.0,
    },
    {
      id: 'cat-5',
      kind: 'PRODUTO',
      code: 'PRD-103',
      name: 'Impressora Térmica Não Fiscal 80mm USB/Eth',
      unit: 'UN',
      unitPrice: 890.0,
      ncm: '84433299',
      cfop: '5102',
      serviceCode: '',
      taxRate: 6.0,
    },
  ];

  const rawInvoices = [
    {
      id: 'nf-1043',
      type: 'NFE',
      number: 1043,
      series: 1,
      status: 'AUTORIZADA',
      clientId: 'cli-2',
      operationNature: 'Venda de mercadoria adquirida ou recebida de terceiros',
      paymentMethod: 'BOLETO',
      dueDate: '2026-10-18',
      issuedAt: '2026-10-08T14:20:00Z',
      rawItems: [
        { catalogItemId: 'cat-3', code: 'PRD-101', description: 'Terminal PDV Touch Dual Screen 15"', ncm: '84714100', cfop: '5102', unit: 'UN', quantity: 2, unitPrice: 3290, discount: 180, taxRate: 6 },
        { catalogItemId: 'cat-5', code: 'PRD-103', description: 'Impressora Térmica Não Fiscal 80mm USB/Eth', ncm: '84433299', cfop: '5102', unit: 'UN', quantity: 2, unitPrice: 890, discount: 0, taxRate: 6 },
      ],
      notes: 'Pedido #PV-4910. Entrega via transportadora Jadlog.',
    },
    {
      id: 'nf-312',
      type: 'NFSE',
      number: 312,
      series: 1,
      status: 'AUTORIZADA',
      clientId: 'cli-1',
      operationNature: 'Prestação de serviços de tecnologia',
      paymentMethod: 'PIX',
      dueDate: '2026-11-10',
      issuedAt: '2026-11-04T11:05:00Z',
      rawItems: [
        { catalogItemId: 'cat-1', code: 'SRV-001', description: 'Licenciamento e Suporte ERP Mensal', serviceCode: '01.05', unit: 'SV', quantity: 1, unitPrice: 2450, discount: 0, taxRate: 5 },
        { catalogItemId: 'cat-2', code: 'SRV-002', description: 'Consultoria de Integração Fiscal e API', serviceCode: '01.07', unit: 'HR', quantity: 12, unitPrice: 280, discount: 150, taxRate: 5 },
      ],
      notes: 'Competência 11/2026 — Retenção ISS conforme LC 116.',
    },
    {
      id: 'nf-1044',
      type: 'NFE',
      number: 1044,
      series: 1,
      status: 'AUTORIZADA',
      clientId: 'cli-4',
      operationNature: 'Venda de mercadoria',
      paymentMethod: 'BOLETO',
      dueDate: '2026-11-22',
      issuedAt: '2026-11-12T16:40:00Z',
      rawItems: [
        { catalogItemId: 'cat-3', code: 'PRD-101', description: 'Terminal PDV Touch Dual Screen 15"', ncm: '84714100', cfop: '5102', unit: 'UN', quantity: 3, unitPrice: 3290, discount: 300, taxRate: 6 },
        { catalogItemId: 'cat-4', code: 'PRD-102', description: 'Leitor Código de Barras 2D Sem Fio', ncm: '84719012', cfop: '5102', unit: 'UN', quantity: 4, unitPrice: 485, discount: 0, taxRate: 6 },
      ],
      notes: 'Equipamentos para frente de caixa obra Centro.',
    },
    {
      id: 'nf-313',
      type: 'NFSE',
      number: 313,
      series: 1,
      status: 'CANCELADA',
      clientId: 'cli-3',
      operationNature: 'Prestação de serviços de tecnologia',
      paymentMethod: 'PIX',
      dueDate: '2026-11-28',
      issuedAt: '2026-11-19T09:15:00Z',
      canceledAt: '2026-11-19T14:30:00Z',
      cancelReason: 'Emissão realizada com CNPJ da matriz incorreto; substituída pela NFS-e 314.',
      rawItems: [
        { catalogItemId: 'cat-1', code: 'SRV-001', description: 'Licenciamento e Suporte ERP Mensal', serviceCode: '01.05', unit: 'SV', quantity: 1, unitPrice: 2450, discount: 0, taxRate: 5 },
      ],
      notes: '',
    },
    {
      id: 'nf-314',
      type: 'NFSE',
      number: 314,
      series: 1,
      status: 'AUTORIZADA',
      clientId: 'cli-3',
      operationNature: 'Prestação de serviços de tecnologia',
      paymentMethod: 'PIX',
      dueDate: '2026-12-10',
      issuedAt: '2026-12-01T10:12:00Z',
      rawItems: [
        { catalogItemId: 'cat-1', code: 'SRV-001', description: 'Licenciamento e Suporte ERP Mensal', serviceCode: '01.05', unit: 'SV', quantity: 1, unitPrice: 2450, discount: 0, taxRate: 5 },
        { catalogItemId: 'cat-2', code: 'SRV-002', description: 'Consultoria de Integração Fiscal e API', serviceCode: '01.07', unit: 'HR', quantity: 8, unitPrice: 280, discount: 0, taxRate: 5 },
      ],
      notes: 'Substituta da NFS-e 313 — contrato mensal MedPrime.',
    },
    {
      id: 'nf-1045',
      type: 'NFE',
      number: 1045,
      series: 1,
      status: 'AUTORIZADA',
      clientId: 'cli-1',
      operationNature: 'Venda de mercadoria',
      paymentMethod: 'BOLETO',
      dueDate: '2026-12-18',
      issuedAt: '2026-12-03T15:50:00Z',
      rawItems: [
        { catalogItemId: 'cat-4', code: 'PRD-102', description: 'Leitor Código de Barras 2D Sem Fio', ncm: '84719012', cfop: '5102', unit: 'UN', quantity: 6, unitPrice: 485, discount: 90, taxRate: 6 },
        { catalogItemId: 'cat-5', code: 'PRD-103', description: 'Impressora Térmica Não Fiscal 80mm USB/Eth', ncm: '84433299', cfop: '5102', unit: 'UN', quantity: 3, unitPrice: 890, discount: 0, taxRate: 6 },
      ],
      notes: 'Lote adicional centro de distribuição Zona Sul.',
    },
    {
      id: 'nf-1046',
      type: 'NFE',
      number: 1046,
      series: 1,
      status: 'AUTORIZADA',
      clientId: 'cli-2',
      operationNature: 'Venda de mercadoria',
      paymentMethod: 'CARTAO',
      dueDate: '2026-12-20',
      issuedAt: '2026-12-05T11:30:00Z',
      rawItems: [
        { catalogItemId: 'cat-3', code: 'PRD-101', description: 'Terminal PDV Touch Dual Screen 15"', ncm: '84714100', cfop: '5102', unit: 'UN', quantity: 1, unitPrice: 3290, discount: 0, taxRate: 6 },
      ],
      notes: 'Unidade extra loja Savassi.',
    },
    {
      id: 'nf-1047',
      type: 'NFE',
      number: 1047,
      series: 1,
      status: 'RASCUNHO',
      clientId: 'cli-4',
      operationNature: 'Venda de mercadoria',
      paymentMethod: 'BOLETO',
      dueDate: '2026-12-28',
      issuedAt: null,
      createdAt: '2026-12-06T17:10:00Z',
      rawItems: [
        { catalogItemId: 'cat-5', code: 'PRD-103', description: 'Impressora Térmica Não Fiscal 80mm USB/Eth', ncm: '84433299', cfop: '5102', unit: 'UN', quantity: 5, unitPrice: 890, discount: 150, taxRate: 6 },
      ],
      notes: 'Aguardando confirmação de endereço de entrega.',
    },
  ];

  const invoices = rawInvoices.map((inv) => {
    const client = clients.find((c) => c.id === inv.clientId);
    const { items, totals } = calculateInvoiceTotals(inv.rawItems, inv.type, company.taxRegime);
    const isAuthorized = inv.status === 'AUTORIZADA' || inv.status === 'CANCELADA';
    const accessKey = isAuthorized
      ? generateAccessKey({
          ufCode: company.ufCode,
          issuedAt: inv.issuedAt,
          cnpj: company.cnpj,
          model: inv.type === 'NFE' ? '55' : '99',
          series: inv.series,
          number: inv.number,
        })
      : '';

    return {
      id: inv.id,
      type: inv.type,
      number: inv.number,
      series: inv.series,
      status: inv.status,
      clientId: client.id,
      clientSnapshot: { ...client },
      operationNature: inv.operationNature,
      paymentMethod: inv.paymentMethod,
      dueDate: inv.dueDate,
      createdAt: inv.createdAt || inv.issuedAt,
      issuedAt: inv.issuedAt,
      canceledAt: inv.canceledAt || null,
      cancelReason: inv.cancelReason || '',
      accessKey,
      protocol: isAuthorized ? `13526000${String(inv.number).padStart(7, '0')}` : '',
      verificationCode: inv.type === 'NFSE' && isAuthorized ? accessKey.slice(-8).toUpperCase() : '',
      items,
      totals,
      notes: inv.notes,
    };
  });

  const receivables = [
    {
      id: 'rec-1043',
      invoiceId: 'nf-1043',
      invoiceLabel: 'NF-e #1043',
      clientName: 'Café Serra Alta Torrefação Ltda',
      dueDate: '2026-10-18',
      amount: invoices[0].totals.netTotal,
      paymentMethod: 'BOLETO',
      status: 'RECEBIDO',
      paidAt: '2026-10-17T15:00:00Z',
    },
    {
      id: 'rec-312',
      invoiceId: 'nf-312',
      invoiceLabel: 'NFS-e #312',
      clientName: 'Horizonte Logística Integrada S.A.',
      dueDate: '2026-11-10',
      amount: invoices[1].totals.netTotal,
      paymentMethod: 'PIX',
      status: 'RECEBIDO',
      paidAt: '2026-11-10T10:20:00Z',
    },
    {
      id: 'rec-1044',
      invoiceId: 'nf-1044',
      invoiceLabel: 'NF-e #1044',
      clientName: 'Construtora Alvorada Sul Engenharia Ltda',
      dueDate: '2026-11-22',
      amount: invoices[2].totals.netTotal,
      paymentMethod: 'BOLETO',
      status: 'ATRASADO',
      paidAt: null,
    },
    {
      id: 'rec-314',
      invoiceId: 'nf-314',
      invoiceLabel: 'NFS-e #314',
      clientName: 'Clínica MedPrime Diagnósticos Ltda',
      dueDate: '2026-12-10',
      amount: invoices[4].totals.netTotal,
      paymentMethod: 'PIX',
      status: 'EM_ABERTO',
      paidAt: null,
    },
    {
      id: 'rec-1045',
      invoiceId: 'nf-1045',
      invoiceLabel: 'NF-e #1045',
      clientName: 'Horizonte Logística Integrada S.A.',
      dueDate: '2026-12-18',
      amount: invoices[5].totals.netTotal,
      paymentMethod: 'BOLETO',
      status: 'EM_ABERTO',
      paidAt: null,
    },
    {
      id: 'rec-1046',
      invoiceId: 'nf-1046',
      invoiceLabel: 'NF-e #1046',
      clientName: 'Café Serra Alta Torrefação Ltda',
      dueDate: '2026-12-20',
      amount: invoices[6].totals.netTotal,
      paymentMethod: 'CARTAO',
      status: 'RECEBIDO',
      paidAt: '2026-12-05T11:32:00Z',
    },
  ];

  // Historical baseline months (Jul-Sep) for 6-month revenue chart
  const historicalSeries = [
    { key: '2026-07', label: 'Jul', revenue: 14200, taxes: 810 },
    { key: '2026-08', label: 'Ago', revenue: 18450, taxes: 1052 },
    { key: '2026-09', label: 'Set', revenue: 16900, taxes: 963 },
  ];

  return { company, clients, catalog, invoices, receivables, historicalSeries };
}

export class Store {
  constructor(filePath = path.resolve(process.cwd(), 'data', 'db.json')) {
    this.filePath = filePath;
    this.data = this.#load();
  }

  #load() {
    if (this.filePath && fs.existsSync(this.filePath)) {
      try {
        const raw = fs.readFileSync(this.filePath, 'utf8');
        return JSON.parse(raw);
      } catch {
        // Re-seed if corrupted
      }
    }
    const seed = createSeedData();
    this.#save(seed);
    return seed;
  }

  #save(nextData = this.data) {
    if (!this.filePath) return;
    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(this.filePath, JSON.stringify(nextData, null, 2), 'utf8');
  }

  commit() {
    this.#save(this.data);
  }
}
