import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  calculateInvoiceTotals,
  computeMod11,
  generateAccessKey,
  generateInvoiceXml,
  isValidCNPJ,
  isValidCPF,
} from '../server/fiscal.js';
import { createApp } from '../server/index.js';

test('CPF and CNPJ validation', () => {
  assert.equal(isValidCNPJ('42.819.503/0001-33'), true);
  assert.equal(isValidCNPJ('11.111.111/1111-11'), false);
  assert.equal(isValidCNPJ('42.819.503/0001-34'), false);
  assert.equal(isValidCPF('52998224725'), true);
  assert.equal(isValidCPF('11111111111'), false);
});

test('Access Key 44 digits with Mod-11 check digit', () => {
  const key = generateAccessKey({
    ufCode: '35',
    issuedAt: '2026-12-06T12:00:00Z',
    cnpj: '42.819.503/0001-33',
    model: '55',
    series: 1,
    number: 1048,
  });
  assert.match(key, /^\d{44}$/);
  assert.equal(computeMod11(key.slice(0, 43)), key[43]);
});

test('Invoice tax calculations clamp discounts and compute ISS/ICMS', () => {
  const res = calculateInvoiceTotals(
    [{ description: 'Consultoria', quantity: 2, unitPrice: 500, discount: 100, taxRate: 5 }],
    'NFSE',
    'SIMPLES_NACIONAL'
  );
  assert.equal(res.totals.subtotal, 1000);
  assert.equal(res.totals.discountTotal, 100);
  assert.equal(res.totals.netTotal, 900);
  assert.equal(res.totals.issTotal, 45);
  assert.equal(res.totals.taxTotal, 45);
});

test('API lifecycle: create draft, issue NF-e, download XML, cancel with SEFAZ reason check', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'azulnota-test-'));
  const dbPath = path.join(tmpDir, 'db.json');
  const app = createApp({ dbPath });
  const server = app.listen(0);
  const port = server.address().port;
  const base = `http://127.0.0.1:${port}`;

  try {
    const dashRes = await fetch(`${base}/api/dashboard`);
    assert.equal(dashRes.status, 200);
    const dash = await dashRes.json();
    assert.ok(dash.kpis.authorizedCount >= 1);

    // Create draft NF-e
    const createRes = await fetch(`${base}/api/invoices`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'NFE',
        clientId: 'cli-1',
        paymentMethod: 'PIX',
        dueDate: '2026-12-30',
        emitNow: false,
        items: [{ description: 'Terminal PDV', quantity: 1, unitPrice: 1500, discount: 0, taxRate: 6 }],
      }),
    });
    assert.equal(createRes.status, 201);
    const draft = await createRes.json();
    assert.equal(draft.status, 'RASCUNHO');

    // Issue draft
    const issueRes = await fetch(`${base}/api/invoices/${draft.id}/issue`, { method: 'POST' });
    assert.equal(issueRes.status, 200);
    const issued = await issueRes.json();
    assert.equal(issued.status, 'AUTORIZADA');
    assert.match(issued.accessKey, /^\d{44}$/);

    // Verify linked receivable was created
    const recRes = await fetch(`${base}/api/receivables`);
    const receivables = await recRes.json();
    assert.ok(receivables.some((r) => r.invoiceId === draft.id && r.status === 'EM_ABERTO'));

    // Download XML
    const xmlRes = await fetch(`${base}/api/invoices/${draft.id}/xml`);
    assert.equal(xmlRes.status, 200);
    const xmlText = await xmlRes.text();
    assert.ok(xmlText.includes('<nfeProc'));
    assert.ok(xmlText.includes(issued.accessKey));

    // Reject short cancel reason
    const badCancel = await fetch(`${base}/api/invoices/${draft.id}/cancel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: 'Curto' }),
    });
    assert.equal(badCancel.status, 400);

    // Valid cancel
    const okCancel = await fetch(`${base}/api/invoices/${draft.id}/cancel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: 'Cancelamento por erro na quantidade informada pelo cliente.' }),
    });
    assert.equal(okCancel.status, 200);
    const canceled = await okCancel.json();
    assert.equal(canceled.status, 'CANCELADA');
  } finally {
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('XML generation escapes special characters safely', () => {
  const xml = generateInvoiceXml(
    {
      type: 'NFSE',
      number: 1,
      series: 1,
      status: 'AUTORIZADA',
      accessKey: '12345678901234567890123456789012345678901234',
      clientSnapshot: { name: 'A & B <Tech>', document: '18.432.790/0001-20', email: '', address: '' },
      items: [{ description: 'Serviço "Premium"', quantity: 1, unitPrice: 100, total: 100, serviceCode: '01.07' }],
      totals: { subtotal: 100, discountTotal: 0, issTotal: 5, netTotal: 100 },
    },
    { legalName: 'Emitente & Cia', tradeName: 'Emitente', cnpj: '42.819.503/0001-33', city: 'São Paulo', state: 'SP' }
  );
  assert.ok(xml.includes('A &amp; B &lt;Tech&gt;'));
  assert.ok(xml.includes('Serviço &quot;Premium&quot;'));
});
