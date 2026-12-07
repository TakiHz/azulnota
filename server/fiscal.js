/**
 * Brazilian Fiscal Engine: CPF/CNPJ validation, SEFAZ Mod-11 Access Key,
 * tax calculations (ICMS/ISS/PIS/COFINS), and NF-e / NFS-e XML generation.
 */

export function onlyDigits(value = '') {
  return String(value).replace(/\D/g, '');
}

export function formatTaxId(value = '') {
  const digits = onlyDigits(value);
  if (digits.length === 11) {
    return digits.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4');
  }
  if (digits.length === 14) {
    return digits.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5');
  }
  return value;
}

export function isValidCPF(cpfInput = '') {
  const cpf = onlyDigits(cpfInput);
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += Number(cpf[i]) * (10 - i);
  let check1 = (sum * 10) % 11;
  if (check1 === 10) check1 = 0;
  if (check1 !== Number(cpf[9])) return false;

  sum = 0;
  for (let i = 0; i < 10; i++) sum += Number(cpf[i]) * (11 - i);
  let check2 = (sum * 10) % 11;
  if (check2 === 10) check2 = 0;
  return check2 === Number(cpf[10]);
}

export function isValidCNPJ(cnpjInput = '') {
  const cnpj = onlyDigits(cnpjInput);
  if (cnpj.length !== 14 || /^(\d)\1{13}$/.test(cnpj)) return false;

  const calc = (base, weights) => {
    let sum = 0;
    for (let i = 0; i < weights.length; i++) {
      sum += Number(base[i]) * weights[i];
    }
    const rem = sum % 11;
    return rem < 2 ? 0 : 11 - rem;
  };

  const w1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const w2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const d1 = calc(cnpj.slice(0, 12), w1);
  if (d1 !== Number(cnpj[12])) return false;
  const d2 = calc(cnpj.slice(0, 13), w2);
  return d2 === Number(cnpj[13]);
}

export function isValidTaxId(doc = '') {
  const digits = onlyDigits(doc);
  if (digits.length === 11) return isValidCPF(digits);
  if (digits.length === 14) return isValidCNPJ(digits);
  return false;
}

export function computeMod11(base43) {
  if (!/^\d{43}$/.test(base43)) {
    throw new Error('Base da chave de acesso deve conter exatamente 43 dígitos');
  }
  let weight = 2;
  let sum = 0;
  for (let i = base43.length - 1; i >= 0; i--) {
    sum += Number(base43[i]) * weight;
    weight = weight === 9 ? 2 : weight + 1;
  }
  const rem = sum % 11;
  const dv = rem === 0 || rem === 1 ? 0 : 11 - rem;
  return String(dv);
}

export function generateAccessKey({
  ufCode = '35',
  issuedAt = new Date().toISOString(),
  cnpj,
  model = '55',
  series = 1,
  number = 1,
}) {
  const date = new Date(issuedAt);
  const yy = String(date.getUTCFullYear()).slice(-2);
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  const cleanCnpj = onlyDigits(cnpj).padStart(14, '0').slice(0, 14);
  const mod = String(model).padStart(2, '0').slice(0, 2);
  const ser = String(series).padStart(3, '0').slice(0, 3);
  const nNF = String(number).padStart(9, '0').slice(0, 9);
  const tpEmis = '1';
  const cNF = String(Math.floor(10000000 + Math.random() * 89999999));

  const base43 = `${String(ufCode).padStart(2, '0')}${yy}${mm}${cleanCnpj}${mod}${ser}${nNF}${tpEmis}${cNF}`;
  const dv = computeMod11(base43);
  return `${base43}${dv}`;
}

export function formatAccessKey(key = '') {
  return onlyDigits(key).replace(/(\d{4})(?=\d)/g, '$1 ').trim();
}

export function round2(num) {
  return Math.round((Number(num) + Number.EPSILON) * 100) / 100;
}

export function calculateInvoiceTotals(items = [], type = 'NFE', taxRegime = 'SIMPLES_NACIONAL') {
  let subtotal = 0;
  let discountTotal = 0;
  let icmsTotal = 0;
  let issTotal = 0;
  let pisTotal = 0;
  let cofinsTotal = 0;

  const normalizedItems = items.map((item, idx) => {
    const quantity = Math.max(0.01, Number(item.quantity) || 1);
    const unitPrice = Math.max(0, Number(item.unitPrice) || 0);
    const gross = round2(quantity * unitPrice);
    const discount = Math.min(gross, Math.max(0, Number(item.discount) || 0));
    const net = round2(gross - discount);

    const defaultRate = type === 'NFSE' ? 5 : taxRegime === 'SIMPLES_NACIONAL' ? 6 : 18;
    const taxRate = item.taxRate !== undefined ? Math.max(0, Number(item.taxRate) || 0) : defaultRate;

    let itemIcms = 0;
    let itemIss = 0;
    let itemPis = 0;
    let itemCofins = 0;

    if (type === 'NFSE') {
      itemIss = round2(net * (taxRate / 100));
      if (taxRegime !== 'SIMPLES_NACIONAL') {
        itemPis = round2(net * 0.0065);
        itemCofins = round2(net * 0.03);
      }
    } else {
      itemIcms = round2(net * (taxRate / 100));
      if (taxRegime !== 'SIMPLES_NACIONAL') {
        itemPis = round2(net * 0.0165);
        itemCofins = round2(net * 0.076);
      }
    }

    subtotal = round2(subtotal + gross);
    discountTotal = round2(discountTotal + discount);
    icmsTotal = round2(icmsTotal + itemIcms);
    issTotal = round2(issTotal + itemIss);
    pisTotal = round2(pisTotal + itemPis);
    cofinsTotal = round2(cofinsTotal + itemCofins);

    return {
      itemNumber: idx + 1,
      catalogItemId: item.catalogItemId || null,
      code: item.code || `IT-${String(idx + 1).padStart(3, '0')}`,
      description: String(item.description || '').trim(),
      ncm: item.ncm || (type === 'NFE' ? '84713019' : ''),
      cfop: item.cfop || (type === 'NFE' ? '5102' : ''),
      serviceCode: item.serviceCode || (type === 'NFSE' ? '01.07' : ''),
      unit: item.unit || (type === 'NFSE' ? 'SV' : 'UN'),
      quantity: round2(quantity),
      unitPrice: round2(unitPrice),
      discount: round2(discount),
      total: net,
      taxRate: round2(taxRate),
    };
  });

  const netTotal = round2(subtotal - discountTotal);
  const taxTotal = round2(icmsTotal + issTotal + pisTotal + cofinsTotal);

  return {
    items: normalizedItems,
    totals: {
      subtotal,
      discountTotal,
      netTotal,
      icmsTotal,
      issTotal,
      pisTotal,
      cofinsTotal,
      taxTotal,
    },
  };
}

function escapeXml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function generateInvoiceXml(invoice, company) {
  const issuedIso = invoice.issuedAt || invoice.createdAt || new Date().toISOString();
  const emitterCnpj = onlyDigits(company.cnpj);
  const clientDoc = onlyDigits(invoice.clientSnapshot.document);
  const docTag = clientDoc.length === 11 ? `<CPF>${clientDoc}</CPF>` : `<CNPJ>${clientDoc}</CNPJ>`;

  if (invoice.type === 'NFSE') {
    const itemsXml = invoice.items
      .map(
        (it) => `      <ItemServico>
        <Codigo>${escapeXml(it.serviceCode || '01.07')}</Codigo>
        <Discriminacao>${escapeXml(it.description)}</Discriminacao>
        <Quantidade>${it.quantity.toFixed(2)}</Quantidade>
        <ValorUnitario>${it.unitPrice.toFixed(2)}</ValorUnitario>
        <ValorTotal>${it.total.toFixed(2)}</ValorTotal>
      </ItemServico>`
      )
      .join('\n');

    return `<?xml version="1.0" encoding="UTF-8"?>
<CompNfse xmlns="http://www.abrasf.org.br/nfse.xsd">
  <Nfse versao="2.04">
    <InfNfse Id="nfse_${invoice.number}">
      <Numero>${invoice.number}</Numero>
      <CodigoVerificacao>${escapeXml(invoice.verificationCode || invoice.accessKey.slice(-8))}</CodigoVerificacao>
      <DataEmissao>${issuedIso}</DataEmissao>
      <Ambiente>${company.environment === 'PRODUCAO' ? '1' : '2'}</Ambiente>
      <Status>${escapeXml(invoice.status)}</Status>
      <PrestadorServico>
        <RazaoSocial>${escapeXml(company.legalName)}</RazaoSocial>
        <NomeFantasia>${escapeXml(company.tradeName)}</NomeFantasia>
        <CNPJ>${emitterCnpj}</CNPJ>
        <InscricaoMunicipal>${escapeXml(company.municipalRegistration || '')}</InscricaoMunicipal>
        <Municipio>${escapeXml(company.city)} - ${escapeXml(company.state)}</Municipio>
      </PrestadorServico>
      <TomadorServico>
        <RazaoSocial>${escapeXml(invoice.clientSnapshot.name)}</RazaoSocial>
        ${docTag}
        <Email>${escapeXml(invoice.clientSnapshot.email || '')}</Email>
        <Endereco>${escapeXml(invoice.clientSnapshot.address || '')}</Endereco>
      </TomadorServico>
      <Servico>
        <Valores>
          <ValorServicos>${invoice.totals.subtotal.toFixed(2)}</ValorServicos>
          <ValorDesconto>${invoice.totals.discountTotal.toFixed(2)}</ValorDesconto>
          <ValorIss>${invoice.totals.issTotal.toFixed(2)}</ValorIss>
          <ValorLiquidoNfse>${invoice.totals.netTotal.toFixed(2)}</ValorLiquidoNfse>
        </Valores>
${itemsXml}
      </Servico>
    </InfNfse>
  </Nfse>
</CompNfse>`;
  }

  const key = invoice.accessKey || generateAccessKey({
    ufCode: company.ufCode || '35',
    issuedAt: issuedIso,
    cnpj: company.cnpj,
    model: '55',
    series: invoice.series,
    number: invoice.number,
  });

  const detXml = invoice.items
    .map(
      (it) => `      <det nItem="${it.itemNumber}">
        <prod>
          <cProd>${escapeXml(it.code)}</cProd>
          <xProd>${escapeXml(it.description)}</xProd>
          <NCM>${escapeXml(it.ncm || '84713019')}</NCM>
          <CFOP>${escapeXml(it.cfop || '5102')}</CFOP>
          <uCom>${escapeXml(it.unit)}</uCom>
          <qCom>${it.quantity.toFixed(4)}</qCom>
          <vUnCom>${it.unitPrice.toFixed(2)}</vUnCom>
          <vProd>${(it.quantity * it.unitPrice).toFixed(2)}</vProd>
          <vDesc>${it.discount.toFixed(2)}</vDesc>
        </prod>
        <imposto>
          <ICMS>
            <ICMSSN102>
              <orig>0</orig>
              <CSOSN>102</CSOSN>
              <pICMS>${it.taxRate.toFixed(2)}</pICMS>
            </ICMSSN102>
          </ICMS>
        </imposto>
      </det>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<nfeProc versao="4.00" xmlns="http://www.portalfiscal.inf.br/nfe">
  <NFe>
    <infNFe Id="NFe${key}" versao="4.00">
      <ide>
        <cUF>${escapeXml(company.ufCode || '35')}</cUF>
        <natOp>${escapeXml(invoice.operationNature || 'Venda de mercadoria')}</natOp>
        <mod>55</mod>
        <serie>${invoice.series}</serie>
        <nNF>${invoice.number}</nNF>
        <dhEmi>${issuedIso}</dhEmi>
        <tpAmb>${company.environment === 'PRODUCAO' ? '1' : '2'}</tpAmb>
      </ide>
      <emit>
        <CNPJ>${emitterCnpj}</CNPJ>
        <xNome>${escapeXml(company.legalName)}</xNome>
        <xFant>${escapeXml(company.tradeName)}</xFant>
        <IE>${escapeXml(onlyDigits(company.stateRegistration || ''))}</IE>
        <enderEmit>
          <xLgr>${escapeXml(company.address || '')}</xLgr>
          <xMun>${escapeXml(company.city || '')}</xMun>
          <UF>${escapeXml(company.state || 'SP')}</UF>
        </enderEmit>
      </emit>
      <dest>
        ${docTag}
        <xNome>${escapeXml(invoice.clientSnapshot.name)}</xNome>
        <email>${escapeXml(invoice.clientSnapshot.email || '')}</email>
        <enderDest>
          <xLgr>${escapeXml(invoice.clientSnapshot.address || '')}</xLgr>
          <xMun>${escapeXml(invoice.clientSnapshot.city || '')}</xMun>
          <UF>${escapeXml(invoice.clientSnapshot.state || 'SP')}</UF>
        </enderDest>
      </dest>
${detXml}
      <total>
        <ICMSTot>
          <vProd>${invoice.totals.subtotal.toFixed(2)}</vProd>
          <vDesc>${invoice.totals.discountTotal.toFixed(2)}</vDesc>
          <vICMS>${invoice.totals.icmsTotal.toFixed(2)}</vICMS>
          <vPIS>${invoice.totals.pisTotal.toFixed(2)}</vPIS>
          <vCOFINS>${invoice.totals.cofinsTotal.toFixed(2)}</vCOFINS>
          <vNF>${invoice.totals.netTotal.toFixed(2)}</vNF>
        </ICMSTot>
      </total>
    </infNFe>
  </NFe>
  <protNFe versao="4.00">
    <infProt>
      <chNFe>${key}</chNFe>
      <dhRecbto>${issuedIso}</dhRecbto>
      <nProt>${escapeXml(invoice.protocol || '135260000184920')}</nProt>
      <cStat>${invoice.status === 'CANCELADA' ? '101' : '100'}</cStat>
      <xMotivo>${invoice.status === 'CANCELADA' ? 'Cancelamento de NF-e homologado' : 'Autorizado o uso da NF-e'}</xMotivo>
    </infProt>
  </protNFe>
</nfeProc>`;
}
