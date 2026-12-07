import { Ban, Download, Eye, FileText, Plus, Search, Send } from 'lucide-react';
import type { Invoice, InvoiceStatus, InvoiceType } from '../types';
import { formatBRL, formatDateBR } from '../lib/format';
import { StatusBadge } from '../components/StatusBadge';

interface InvoicesViewProps {
  invoices: Invoice[];
  typeFilter: 'ALL' | InvoiceType;
  statusFilter: 'ALL' | InvoiceStatus;
  searchQuery: string;
  onTypeFilterChange: (val: 'ALL' | InvoiceType) => void;
  onStatusFilterChange: (val: 'ALL' | InvoiceStatus) => void;
  onSearchChange: (val: string) => void;
  onOpenNewInvoice: () => void;
  onOpenDanfe: (inv: Invoice) => void;
  onIssueDraft: (id: string) => Promise<void>;
  onRequestCancel: (inv: Invoice) => void;
}

export function InvoicesView({
  invoices,
  typeFilter,
  statusFilter,
  searchQuery,
  onTypeFilterChange,
  onStatusFilterChange,
  onSearchChange,
  onOpenNewInvoice,
  onOpenDanfe,
  onIssueDraft,
  onRequestCancel,
}: InvoicesViewProps) {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Notas fiscais</h1>
          <p className="text-sm text-slate-500">Emissão, DANFE, download de XML e histórico SEFAZ</p>
        </div>
        <button
          type="button"
          onClick={onOpenNewInvoice}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700"
        >
          <Plus size={16} strokeWidth={1.75} aria-hidden="true" />
          Nova nota fiscal
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filtrar modelo de nota">
          {(
            [
              { id: 'ALL', label: 'Todas' },
              { id: 'NFE', label: 'NF-e Produto' },
              { id: 'NFSE', label: 'NFS-e Serviço' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={typeFilter === tab.id}
              onClick={() => onTypeFilterChange(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                typeFilter === tab.id
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative">
            <Search
              size={16}
              strokeWidth={1.75}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Buscar número, cliente ou CNPJ"
              aria-label="Buscar notas fiscais"
              className="w-full rounded-lg border border-slate-300 py-1.5 pl-9 pr-3 text-sm focus:border-blue-600 focus:outline-none sm:w-64"
            />
          </div>

          <select
            aria-label="Filtrar por situação"
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value as 'ALL' | InvoiceStatus)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-blue-600 focus:outline-none"
          >
            <option value="ALL">Todas as situações</option>
            <option value="AUTORIZADA">Autorizada</option>
            <option value="RASCUNHO">Rascunho</option>
            <option value="CANCELADA">Cancelada</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {invoices.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
            <FileText size={28} strokeWidth={1.5} className="text-slate-400" aria-hidden="true" />
            <div className="text-sm font-medium text-slate-900">Nenhuma nota fiscal encontrada</div>
            <p className="text-xs text-slate-500">Ajuste os filtros ou emita uma nova nota fiscal.</p>
          </div>
        ) : (
          <>
            <div className="divide-y divide-slate-100 md:hidden">
              {invoices.map((inv) => (
                <div key={inv.id} className="flex flex-col gap-2.5 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-mono text-xs font-semibold text-slate-900">
                        {inv.type === 'NFE' ? 'NF-e' : 'NFS-e'} #{inv.number}
                      </div>
                      <div className="text-sm font-medium text-slate-900">{inv.clientSnapshot.name}</div>
                      <div className="font-mono text-xs text-slate-500">
                        {formatDateBR(inv.issuedAt || inv.createdAt)}
                      </div>
                    </div>
                    <div className="text-right">
                      <StatusBadge status={inv.status} />
                      <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-slate-900">
                        {formatBRL(inv.totals.netTotal)}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onOpenDanfe(inv)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700"
                    >
                      <Eye size={14} strokeWidth={1.75} aria-hidden="true" />
                      DANFE
                    </button>
                    <a
                      href={`/api/invoices/${inv.id}/xml`}
                      download={`${inv.type.toLowerCase()}-${inv.number}.xml`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700"
                    >
                      <Download size={14} strokeWidth={1.75} aria-hidden="true" />
                      XML
                    </a>
                    {inv.status === 'RASCUNHO' && (
                      <button
                        type="button"
                        onClick={() => void onIssueDraft(inv.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-medium text-white"
                      >
                        <Send size={13} strokeWidth={1.75} aria-hidden="true" />
                        Emitir
                      </button>
                    )}
                    {inv.status === 'AUTORIZADA' && (
                      <button
                        type="button"
                        onClick={() => onRequestCancel(inv)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-medium text-rose-600"
                      >
                        <Ban size={13} strokeWidth={1.75} aria-hidden="true" />
                        Cancelar
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="hidden overflow-x-auto md:block">
              <table aria-label="Lista de notas fiscais" className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Documento
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Cliente / Destinatário
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Emissão
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Situação
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    Valor líquido
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoices.map((inv) => (
                  <tr key={inv.id} className="transition-colors hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="font-mono text-xs font-semibold text-slate-900">
                        {inv.type === 'NFE' ? 'NF-e' : 'NFS-e'} #{inv.number}
                      </div>
                      <div className="font-mono text-[11px] text-slate-400">Série {inv.series}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{inv.clientSnapshot.name}</div>
                      <div className="font-mono text-xs text-slate-500">{inv.clientSnapshot.document}</div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-600">
                      {formatDateBR(inv.issuedAt || inv.createdAt)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <StatusBadge status={inv.status} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-mono font-medium tabular-nums text-slate-900">
                      {formatBRL(inv.totals.netTotal)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenDanfe(inv)}
                          title="Visualizar DANFE"
                          aria-label={`Visualizar DANFE da nota ${inv.number}`}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
                        >
                          <Eye size={15} strokeWidth={1.75} />
                        </button>
                        <a
                          href={`/api/invoices/${inv.id}/xml`}
                          download={`${inv.type.toLowerCase()}-${inv.number}.xml`}
                          title="Baixar XML"
                          aria-label={`Baixar XML da nota ${inv.number}`}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
                        >
                          <Download size={15} strokeWidth={1.75} />
                        </a>
                        {inv.status === 'RASCUNHO' && (
                          <button
                            type="button"
                            onClick={() => void onIssueDraft(inv.id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-blue-700"
                          >
                            <Send size={13} strokeWidth={1.75} aria-hidden="true" />
                            Emitir
                          </button>
                        )}
                        {inv.status === 'AUTORIZADA' && (
                          <button
                            type="button"
                            onClick={() => onRequestCancel(inv)}
                            title="Cancelar nota"
                            aria-label={`Cancelar nota ${inv.number}`}
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-500 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Ban size={15} strokeWidth={1.75} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>
    </div>
  );
}
