import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  calculateInvoiceTotals,
  formatTaxId,
  generateAccessKey,
  generateInvoiceXml,
  isValidTaxId,
} from './fiscal.js';
import { Store } from './store.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

export function createApp({ dbPath } = {}) {
  const app = express();
  const store = new Store(dbPath);

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'azulnota', timestamp: new Date().toISOString() });
  });

  app.get('/api/dashboard', (_req, res) => {
    const { invoices, receivables, historicalSeries, company } = store.data;
    const authorized = invoices.filter((i) => i.status === 'AUTORIZADA');
    const drafts = invoices.filter((i) => i.status === 'RASCUNHO');

    const now = new Date();
    const currentMonthKey = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
    const authorizedThisMonth = authorized.filter((i) => (i.issuedAt || '').startsWith(currentMonthKey));

    const monthRevenue = authorizedThisMonth.reduce((acc, i) => acc + i.totals.netTotal, 0);
    const totalRevenue = authorized.reduce((acc, i) => acc + i.totals.netTotal, 0);
    const estimatedTaxes = authorized.reduce((acc, i) => acc + i.totals.taxTotal, 0);
    const openReceivables = receivables
      .filter((r) => r.status === 'EM_ABERTO' || r.status === 'ATRASADO')
      .reduce((acc, r) => acc + r.amount, 0);

    // Aggregate Oct-Dec from live authorized invoices + historical Jul-Sep
    const monthBuckets = new Map();
    const monthNames = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
    for (const h of historicalSeries) {
      monthBuckets.set(h.key, { ...h });
    }
    for (const inv of authorized) {
      const key = (inv.issuedAt || '').slice(0, 7);
      if (!key) continue;
      if (!monthBuckets.has(key)) {
        const [, mm] = key.split('-');
        monthBuckets.set(key, { key, label: monthNames[Number(mm) - 1] || key, revenue: 0, taxes: 0 });
      }
      const bucket = monthBuckets.get(key);
      bucket.revenue = Math.round((bucket.revenue + inv.totals.netTotal) * 100) / 100;
      bucket.taxes = Math.round((bucket.taxes + inv.totals.taxTotal) * 100) / 100;
    }

    const chartSeries = Array.from(monthBuckets.values())
      .sort((a, b) => a.key.localeCompare(b.key))
      .slice(-6);

    const recentInvoices = [...invoices]
      .sort((a, b) => String(b.issuedAt || b.createdAt).localeCompare(String(a.issuedAt || a.createdAt)))
      .slice(0, 5);

    const pendingReceivables = receivables
      .filter((r) => r.status === 'EM_ABERTO' || r.status === 'ATRASADO')
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .slice(0, 5);

    res.json({
      company,
      kpis: {
        totalRevenue,
        monthRevenue,
        authorizedCount: authorized.length,
        draftCount: drafts.length,
        estimatedTaxes,
        openReceivables,
      },
      chartSeries,
      recentInvoices,
      pendingReceivables,
    });
  });

  app.get('/api/company', (_req, res) => {
    res.json(store.data.company);
  });

  app.put('/api/company', (req, res) => {
    const body = req.body || {};
    if (body.cnpj && !isValidTaxId(body.cnpj)) {
      return res.status(400).json({ error: 'CNPJ do emitente inválido.' });
    }
    store.data.company = {
      ...store.data.company,
      ...body,
      cnpj: body.cnpj ? formatTaxId(body.cnpj) : store.data.company.cnpj,
      nfeSeries: Math.max(1, Number(body.nfeSeries || store.data.company.nfeSeries)),
      nfseSeries: Math.max(1, Number(body.nfseSeries || store.data.company.nfseSeries)),
      nextNfeNumber: Math.max(1, Number(body.nextNfeNumber || store.data.company.nextNfeNumber)),
      nextNfseNumber: Math.max(1, Number(body.nextNfseNumber || store.data.company.nextNfseNumber)),
    };
    store.commit();
    res.json(store.data.company);
  });

  // Clients CRUD
  app.get('/api/clients', (_req, res) => {
    res.json(store.data.clients);
  });

  app.post('/api/clients', (req, res) => {
    const { name, document, stateRegistration, email, phone, address, city, state, zipCode } = req.body || {};
    if (!name || !String(name).trim()) {
      return res.status(400).json({ error: 'Razão social ou nome é obrigatório.' });
    }
    if (!isValidTaxId(document || '')) {
      return res.status(400).json({ error: 'CPF ou CNPJ inválido.' });
    }
    const client = {
      id: `cli-${Date.now()}`,
      name: String(name).trim(),
      document: formatTaxId(document),
      stateRegistration: String(stateRegistration || 'ISENTO').trim(),
      email: String(email || '').trim(),
      phone: String(phone || '').trim(),
      address: String(address || '').trim(),
      city: String(city || '').trim(),
      state: String(state || 'SP').trim().toUpperCase().slice(0, 2),
      zipCode: String(zipCode || '').trim(),
    };
    store.data.clients.unshift(client);
    store.commit();
    res.status(201).json(client);
  });

  app.put('/api/clients/:id', (req, res) => {
    const idx = store.data.clients.findIndex((c) => c.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Cliente não encontrado.' });
    const body = req.body || {};
    if (body.document && !isValidTaxId(body.document)) {
      return res.status(400).json({ error: 'CPF ou CNPJ inválido.' });
    }
    store.data.clients[idx] = {
      ...store.data.clients[idx],
      ...body,
      document: body.document ? formatTaxId(body.document) : store.data.clients[idx].document,
    };
    store.commit();
    res.json(store.data.clients[idx]);
  });

  app.delete('/api/clients/:id', (req, res) => {
    const idx = store.data.clients.findIndex((c) => c.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Cliente não encontrado.' });
    store.data.clients.splice(idx, 1);
    store.commit();
    res.status(204).end();
  });

  // Catalog CRUD
  app.get('/api/catalog', (_req, res) => {
    res.json(store.data.catalog);
  });

  app.post('/api/catalog', (req, res) => {
    const { kind, code, name, unit, unitPrice, ncm, cfop, serviceCode, taxRate } = req.body || {};
    if (!name || !String(name).trim()) {
      return res.status(400).json({ error: 'Descrição do item é obrigatória.' });
    }
    const item = {
      id: `cat-${Date.now()}`,
      kind: kind === 'SERVICO' ? 'SERVICO' : 'PRODUTO',
      code: String(code || `IT-${store.data.catalog.length + 1}`).trim(),
      name: String(name).trim(),
      unit: String(unit || (kind === 'SERVICO' ? 'SV' : 'UN')).trim().toUpperCase(),
      unitPrice: Math.max(0, Number(unitPrice) || 0),
      ncm: String(ncm || '').trim(),
      cfop: String(cfop || '').trim(),
      serviceCode: String(serviceCode || '').trim(),
      taxRate: Math.max(0, Number(taxRate ?? 5)),
    };
    store.data.catalog.unshift(item);
    store.commit();
    res.status(201).json(item);
  });

  app.delete('/api/catalog/:id', (req, res) => {
    const idx = store.data.catalog.findIndex((c) => c.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Item não encontrado.' });
    store.data.catalog.splice(idx, 1);
    store.commit();
    res.status(204).end();
  });

  // Invoices
  app.get('/api/invoices', (req, res) => {
    const { type, status, q } = req.query;
    let list = [...store.data.invoices];
    if (type && type !== 'ALL') {
      list = list.filter((i) => i.type === type);
    }
    if (status && status !== 'ALL') {
      list = list.filter((i) => i.status === status);
    }
    if (q && String(q).trim()) {
      const needle = String(q).toLowerCase().trim();
      list = list.filter(
        (i) =>
          String(i.number).includes(needle) ||
          i.clientSnapshot.name.toLowerCase().includes(needle) ||
          i.clientSnapshot.document.toLowerCase().includes(needle) ||
          (i.accessKey || '').includes(needle)
      );
    }
    list.sort((a, b) => String(b.issuedAt || b.createdAt).localeCompare(String(a.issuedAt || a.createdAt)));
    res.json(list);
  });

  app.get('/api/invoices/:id', (req, res) => {
    const inv = store.data.invoices.find((i) => i.id === req.params.id);
    if (!inv) return res.status(404).json({ error: 'Nota fiscal não encontrada.' });
    res.json(inv);
  });

  function authorizeInvoice(invoice) {
    const company = store.data.company;
    const nowIso = new Date().toISOString();
    invoice.status = 'AUTORIZADA';
    invoice.issuedAt = nowIso;
    invoice.accessKey = generateAccessKey({
      ufCode: company.ufCode || '35',
      issuedAt: nowIso,
      cnpj: company.cnpj,
      model: invoice.type === 'NFE' ? '55' : '99',
      series: invoice.series,
      number: invoice.number,
    });
    invoice.protocol = `13526000${String(invoice.number).padStart(7, '0')}`;
    invoice.verificationCode = invoice.type === 'NFSE' ? invoice.accessKey.slice(-8).toUpperCase() : '';

    // Create linked financial receivable if not already present
    const exists = store.data.receivables.some((r) => r.invoiceId === invoice.id);
    if (!exists) {
      const isPaidImmediate = invoice.paymentMethod === 'DINHEIRO';
      store.data.receivables.unshift({
        id: `rec-${Date.now()}`,
        invoiceId: invoice.id,
        invoiceLabel: `${invoice.type === 'NFE' ? 'NF-e' : 'NFS-e'} #${invoice.number}`,
        clientName: invoice.clientSnapshot.name,
        dueDate: invoice.dueDate || nowIso.slice(0, 10),
        amount: invoice.totals.netTotal,
        paymentMethod: invoice.paymentMethod || 'BOLETO',
        status: isPaidImmediate ? 'RECEBIDO' : 'EM_ABERTO',
        paidAt: isPaidImmediate ? nowIso : null,
      });
    }
  }

  app.post('/api/invoices', (req, res) => {
    const { type = 'NFE', clientId, operationNature, paymentMethod = 'BOLETO', dueDate, items, notes, emitNow = false } =
      req.body || {};

    const client = store.data.clients.find((c) => c.id === clientId);
    if (!client) {
      return res.status(400).json({ error: 'Selecione um cliente/destinatário válido.' });
    }
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Adicione ao menos um produto ou serviço.' });
    }
    const invalidItem = items.find((i) => !i.description || Number(i.quantity) <= 0 || Number(i.unitPrice) < 0);
    if (invalidItem) {
      return res.status(400).json({ error: 'Todos os itens precisam de descrição e quantidade positiva.' });
    }

    const company = store.data.company;
    const isNfe = type === 'NFE';
    const number = isNfe ? company.nextNfeNumber++ : company.nextNfseNumber++;
    const series = isNfe ? company.nfeSeries : company.nfseSeries;
    const calc = calculateInvoiceTotals(items, isNfe ? 'NFE' : 'NFSE', company.taxRegime);

    const invoice = {
      id: `nf-${number}-${Date.now().toString().slice(-4)}`,
      type: isNfe ? 'NFE' : 'NFSE',
      number,
      series,
      status: 'RASCUNHO',
      clientId: client.id,
      clientSnapshot: { ...client },
      operationNature:
        String(operationNature || '').trim() || (isNfe ? 'Venda de mercadoria' : 'Prestação de serviços de tecnologia'),
      paymentMethod,
      dueDate: dueDate || new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
      createdAt: new Date().toISOString(),
      issuedAt: null,
      canceledAt: null,
      cancelReason: '',
      accessKey: '',
      protocol: '',
      verificationCode: '',
      items: calc.items,
      totals: calc.totals,
      notes: String(notes || '').trim(),
    };

    if (emitNow) {
      authorizeInvoice(invoice);
    }

    store.data.invoices.unshift(invoice);
    store.commit();
    res.status(201).json(invoice);
  });

  app.post('/api/invoices/:id/issue', (req, res) => {
    const inv = store.data.invoices.find((i) => i.id === req.params.id);
    if (!inv) return res.status(404).json({ error: 'Nota fiscal não encontrada.' });
    if (inv.status !== 'RASCUNHO') {
      return res.status(400).json({ error: 'Apenas notas em rascunho podem ser emitidas.' });
    }
    authorizeInvoice(inv);
    store.commit();
    res.json(inv);
  });

  app.post('/api/invoices/:id/cancel', (req, res) => {
    const inv = store.data.invoices.find((i) => i.id === req.params.id);
    if (!inv) return res.status(404).json({ error: 'Nota fiscal não encontrada.' });
    if (inv.status !== 'AUTORIZADA') {
      return res.status(400).json({ error: 'Apenas notas autorizadas podem ser canceladas.' });
    }
    const reason = String(req.body?.reason || '').trim();
    if (reason.length < 15) {
      return res.status(400).json({ error: 'A justificativa SEFAZ deve conter no mínimo 15 caracteres.' });
    }
    inv.status = 'CANCELADA';
    inv.canceledAt = new Date().toISOString();
    inv.cancelReason = reason;

    // Cancel linked unpaid receivables
    store.data.receivables = store.data.receivables.filter(
      (r) => !(r.invoiceId === inv.id && r.status !== 'RECEBIDO')
    );

    store.commit();
    res.json(inv);
  });

  app.get('/api/invoices/:id/xml', (req, res) => {
    const inv = store.data.invoices.find((i) => i.id === req.params.id);
    if (!inv) return res.status(404).json({ error: 'Nota fiscal não encontrada.' });
    const xml = generateInvoiceXml(inv, store.data.company);
    const filename = `${inv.type.toLowerCase()}-${inv.number}.xml`;
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(xml);
  });

  // Receivables
  app.get('/api/receivables', (_req, res) => {
    const sorted = [...store.data.receivables].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
    res.json(sorted);
  });

  app.patch('/api/receivables/:id/pay', (req, res) => {
    const rec = store.data.receivables.find((r) => r.id === req.params.id);
    if (!rec) return res.status(404).json({ error: 'Título não encontrado.' });
    rec.status = 'RECEBIDO';
    rec.paidAt = new Date().toISOString();
    store.commit();
    res.json(rec);
  });

  // Serve built React SPA in production
  const distDir = path.join(rootDir, 'dist');
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  return app;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 3001);
  const app = createApp();
  app.listen(port, () => {
    console.log(`AzulNota server listening on http://localhost:${port}`);
  });
}
