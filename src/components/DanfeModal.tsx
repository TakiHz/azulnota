import { useEffect, useRef } from 'react';
import { Download, Printer, X } from 'lucide-react';
import type { Company, Invoice } from '../types';
import { formatAccessKey, formatBRL, formatDateBR, paymentMethodLabel } from '../lib/format';
import { StatusBadge } from './StatusBadge';

interface DanfeModalProps {
  invoice: Invoice | null;
  company: Company | null;
  onClose: () => void;
}

function AccessKeyBarcode({ accessKey }: { accessKey: string }) {
  const digits = (accessKey || '00000000000000000000000000000000000000000000').padEnd(44, '0');
  const bars: Array<{ x: number; w: number }> = [];
  let cursor = 0;
  for (let i = 0; i < digits.length; i++) {
    const val = Number(digits[i]) || 0;
    const w = (val % 3) + 1.2;
    const gap = ((val + i) % 2) + 1.2;
    bars.push({ x: cursor, w });
    cursor += w + gap;
  }

  return (
    <svg
      viewBox={`0 0 ${Math.ceil(cursor)} 38`}
      className="h-9 w-full"
      role="img"
      aria-label="Código de barras da chave de acesso"
    >
      {bars.map((b, idx) => (
        <rect key={idx} x={b.x} y={0} width={b.w} height={38} fill="#0f172a" />
      ))}
    </svg>
  );
}

export function DanfeModal({ invoice, company, onClose }: DanfeModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (invoice && !dialog.open) {
      dialog.showModal();
    } else if (!invoice && dialog.open) {
      dialog.close();
    }
  }, [invoice]);

  if (!invoice || !company) {
    return <dialog ref={dialogRef} className="hidden" />;
  }

  const isNfe = invoice.type === 'NFE';

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      className="m-auto max-h-[92vh] w-[min(96vw,880px)] overflow-y-auto rounded-xl border border-slate-200 bg-white p-0 text-slate-900 shadow-xl"
    >
      <div className="no-print sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-3.5">
        <div className="flex items-center gap-3">
          <h2 className="text-base font-semibold text-slate-900">
            {isNfe ? `DANFE — NF-e #${invoice.number}` : `NFS-e #${invoice.number}`}
          </h2>
          <StatusBadge status={invoice.status} />
        </div>
        <div className="flex items-center gap-2">
          <a
            href={`/api/invoices/${invoice.id}/xml`}
            download={`${invoice.type.toLowerCase()}-${invoice.number}.xml`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            <Download size={16} strokeWidth={1.75} aria-hidden="true" />
            Baixar XML
          </a>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-blue-700"
          >
            <Printer size={16} strokeWidth={1.75} aria-hidden="true" />
            Imprimir / PDF
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar visualização"
            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <X size={18} strokeWidth={1.75} />
          </button>
        </div>
      </div>

      <div id="danfe-print-sheet" className="flex flex-col gap-4 p-6 text-xs text-slate-800">
        {invoice.status === 'CANCELADA' && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-rose-800">
            <span className="font-semibold">DOCUMENTO CANCELADO NA SEFAZ:</span> {invoice.cancelReason}
          </div>
        )}

        {/* Header Emitente + Quadro DANFE */}
        <div className="grid grid-cols-1 gap-3 border border-slate-300 md:grid-cols-12">
          <div className="flex flex-col justify-between gap-1 p-3 md:col-span-5 md:border-r md:border-slate-300">
            <div>
              <div className="text-[11px] font-medium text-slate-500">Identificação do emitente</div>
              <div className="mt-0.5 text-sm font-semibold text-slate-900">{company.legalName}</div>
              <div className="text-slate-600">{company.tradeName}</div>
            </div>
            <div className="mt-2 space-y-0.5 text-[11px] text-slate-600">
              <div>{company.address}</div>
              <div>
                {company.city} - {company.state} · CEP {company.zipCode}
              </div>
              <div className="font-mono">CNPJ: {company.cnpj}</div>
              <div>
                IE: {company.stateRegistration} · IM: {company.municipalRegistration}
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center justify-center border-y border-slate-300 p-3 text-center md:col-span-3 md:border-y-0 md:border-r">
            <div className="text-base font-semibold tracking-tight text-slate-900">
              {isNfe ? 'DANFE' : 'NFS-e'}
            </div>
            <div className="text-[11px] text-slate-500">
              {isNfe ? 'Documento Auxiliar da Nota Fiscal Eletrônica' : 'Nota Fiscal de Serviços Eletrônica'}
            </div>
            <div className="mt-2 font-mono text-sm font-semibold text-slate-900">
              Nº {String(invoice.number).padStart(6, '0')}
            </div>
            <div className="font-mono text-[11px] text-slate-600">Série {invoice.series}</div>
          </div>

          <div className="flex flex-col justify-between gap-2 p-3 md:col-span-4">
            {invoice.accessKey ? (
              <AccessKeyBarcode accessKey={invoice.accessKey} />
            ) : (
              <div className="flex h-9 items-center justify-center rounded border border-dashed border-slate-300 bg-slate-50 text-[10px] text-slate-400">
                Código de barras gerado na autorização
              </div>
            )}
            <div>
              <div className="text-[10px] font-medium text-slate-500">Chave de acesso</div>
              <div className="mt-0.5 break-all font-mono text-[11px] font-medium text-slate-900">
                {formatAccessKey(invoice.accessKey)}
              </div>
            </div>
            <div className="border-t border-slate-200 pt-1.5 text-[11px] text-slate-600">
              Protocolo: <span className="font-mono text-slate-900">{invoice.protocol || 'Pendente'}</span>
            </div>
          </div>
        </div>

        {/* Natureza e Emissão */}
        <div className="grid grid-cols-2 border border-slate-300 sm:grid-cols-4">
          <div className="border-b border-r border-slate-300 p-2.5 sm:border-b-0">
            <div className="text-[10px] text-slate-500">Natureza da operação</div>
            <div className="mt-0.5 font-medium text-slate-900">{invoice.operationNature}</div>
          </div>
          <div className="border-b border-slate-300 p-2.5 sm:border-b-0 sm:border-r">
            <div className="text-[10px] text-slate-500">Data de emissão</div>
            <div className="mt-0.5 font-mono text-slate-900">
              {formatDateBR(invoice.issuedAt || invoice.createdAt)}
            </div>
          </div>
          <div className="border-r border-slate-300 p-2.5">
            <div className="text-[10px] text-slate-500">Forma de pagamento</div>
            <div className="mt-0.5 text-slate-900">{paymentMethodLabel(invoice.paymentMethod)}</div>
          </div>
          <div className="p-2.5">
            <div className="text-[10px] text-slate-500">Vencimento</div>
            <div className="mt-0.5 font-mono text-slate-900">{formatDateBR(invoice.dueDate)}</div>
          </div>
        </div>

        {/* Destinatário */}
        <div className="border border-slate-300 p-3">
          <div className="mb-1.5 text-[11px] font-semibold text-slate-700">
            {isNfe ? 'Destinatário / Remetente' : 'Tomador de serviços'}
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <span className="text-slate-500">Razão Social: </span>
              <span className="font-medium text-slate-900">{invoice.clientSnapshot.name}</span>
            </div>
            <div>
              <span className="text-slate-500">CPF/CNPJ: </span>
              <span className="font-mono text-slate-900">{invoice.clientSnapshot.document}</span>
            </div>
            <div className="sm:col-span-2">
              <span className="text-slate-500">Endereço: </span>
              <span>
                {invoice.clientSnapshot.address} — {invoice.clientSnapshot.city}/{invoice.clientSnapshot.state}
              </span>
            </div>
            <div>
              <span className="text-slate-500">Email: </span>
              <span>{invoice.clientSnapshot.email || '—'}</span>
            </div>
          </div>
        </div>

        {/* Itens */}
        <div className="overflow-x-auto border border-slate-300">
          <table className="w-full border-collapse text-left">
            <thead className="bg-slate-100 text-[11px] text-slate-600">
              <tr>
                <th scope="col" className="border-b border-slate-300 px-2.5 py-2 font-medium">
                  Cód.
                </th>
                <th scope="col" className="border-b border-slate-300 px-2.5 py-2 font-medium">
                  Descrição do produto / serviço
                </th>
                <th scope="col" className="border-b border-slate-300 px-2.5 py-2 font-medium">
                  {isNfe ? 'NCM / CFOP' : 'Cód. Serv.'}
                </th>
                <th scope="col" className="border-b border-slate-300 px-2.5 py-2 text-right font-medium">
                  Qtde
                </th>
                <th scope="col" className="border-b border-slate-300 px-2.5 py-2 text-right font-medium">
                  V. Unit.
                </th>
                <th scope="col" className="border-b border-slate-300 px-2.5 py-2 text-right font-medium">
                  Desc.
                </th>
                <th scope="col" className="border-b border-slate-300 px-2.5 py-2 text-right font-medium">
                  Total
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {invoice.items.map((item) => (
                <tr key={item.itemNumber}>
                  <td className="px-2.5 py-2 font-mono">{item.code}</td>
                  <td className="px-2.5 py-2 font-medium text-slate-900">{item.description}</td>
                  <td className="px-2.5 py-2 font-mono text-slate-600">
                    {isNfe ? `${item.ncm || '—'} / ${item.cfop || '—'}` : item.serviceCode || '01.07'}
                  </td>
                  <td className="px-2.5 py-2 text-right font-mono tabular-nums">
                    {item.quantity} {item.unit}
                  </td>
                  <td className="px-2.5 py-2 text-right font-mono tabular-nums">{formatBRL(item.unitPrice)}</td>
                  <td className="px-2.5 py-2 text-right font-mono tabular-nums text-slate-500">
                    {formatBRL(item.discount)}
                  </td>
                  <td className="px-2.5 py-2 text-right font-mono font-medium tabular-nums text-slate-900">
                    {formatBRL(item.total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Cálculo do Imposto / Totais */}
        <div className="grid grid-cols-2 border border-slate-300 sm:grid-cols-5">
          <div className="border-b border-r border-slate-300 p-2.5 sm:border-b-0">
            <div className="text-[10px] text-slate-500">Subtotal bruto</div>
            <div className="mt-0.5 font-mono font-medium tabular-nums">{formatBRL(invoice.totals.subtotal)}</div>
          </div>
          <div className="border-b border-slate-300 p-2.5 sm:border-b-0 sm:border-r">
            <div className="text-[10px] text-slate-500">Descontos</div>
            <div className="mt-0.5 font-mono tabular-nums">{formatBRL(invoice.totals.discountTotal)}</div>
          </div>
          <div className="border-r border-slate-300 p-2.5">
            <div className="text-[10px] text-slate-500">{isNfe ? 'ICMS estimado' : 'ISS estimado'}</div>
            <div className="mt-0.5 font-mono tabular-nums">
              {formatBRL(isNfe ? invoice.totals.icmsTotal : invoice.totals.issTotal)}
            </div>
          </div>
          <div className="border-r border-slate-300 p-2.5">
            <div className="text-[10px] text-slate-500">Total tributos</div>
            <div className="mt-0.5 font-mono tabular-nums">{formatBRL(invoice.totals.taxTotal)}</div>
          </div>
          <div className="bg-slate-50 p-2.5">
            <div className="text-[10px] font-medium text-slate-600">Valor total da nota</div>
            <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-slate-900">
              {formatBRL(invoice.totals.netTotal)}
            </div>
          </div>
        </div>

        {invoice.notes && (
          <div className="border border-slate-300 p-2.5 text-[11px] text-slate-600">
            <span className="font-medium text-slate-800">Informações complementares: </span>
            {invoice.notes}
          </div>
        )}
      </div>
    </dialog>
  );
}
