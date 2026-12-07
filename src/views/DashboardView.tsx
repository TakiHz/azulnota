import { ArrowUpRight, CheckCircle2, FileText } from 'lucide-react';
import type { DashboardData, Invoice } from '../types';
import { formatBRL, formatDateBR } from '../lib/format';
import { RevenueChart } from '../components/RevenueChart';
import { StatusBadge } from '../components/StatusBadge';

interface DashboardViewProps {
  data: DashboardData;
  onOpenNewInvoice: () => void;
  onOpenDanfe: (inv: Invoice) => void;
  onGoToInvoices: () => void;
  onGoToReceivables: () => void;
  onMarkPaid: (id: string) => Promise<void>;
}

export function DashboardView({
  data,
  onOpenNewInvoice,
  onOpenDanfe,
  onGoToInvoices,
  onGoToReceivables,
  onMarkPaid,
}: DashboardViewProps) {
  const { kpis, chartSeries, recentInvoices, pendingReceivables } = data;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Visão geral fiscal</h1>
          <p className="text-sm text-slate-500">
            {data.company.tradeName} · CNPJ <span className="font-mono">{data.company.cnpj}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenNewInvoice}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700"
        >
          <FileText size={16} strokeWidth={1.75} aria-hidden="true" />
          Emitir nota fiscal
        </button>
      </div>

      {/* KPI Bento Row */}
      <section aria-label="Indicadores fiscais" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Faturamento autorizado</div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {formatBRL(kpis.totalRevenue)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {kpis.authorizedCount} {kpis.authorizedCount === 1 ? 'nota emitida' : 'notas emitidas'}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Emitido no mês atual</div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-blue-700">
            {formatBRL(kpis.monthRevenue)}
          </div>
          <div className="mt-1 text-xs text-slate-500">NF-e e NFS-e autorizadas</div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">A receber em aberto</div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {formatBRL(kpis.openReceivables)}
          </div>
          <div className="mt-1 text-xs text-slate-500">Integrado ao financeiro</div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Tributos estimados</div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {formatBRL(kpis.estimatedTaxes)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {kpis.draftCount} {kpis.draftCount === 1 ? 'rascunho aguardando' : 'rascunhos aguardando'}
          </div>
        </div>
      </section>

      {/* Main Chart + Receivables Split */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7">
          <RevenueChart data={chartSeries} />
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-900">Recebimentos pendentes</h2>
              <button
                type="button"
                onClick={onGoToReceivables}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline"
              >
                Ver financeiro
                <ArrowUpRight size={14} strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">Títulos gerados pelas notas fiscais</p>

            <div className="mt-4 divide-y divide-slate-100">
              {pendingReceivables.length === 0 ? (
                <p className="py-6 text-sm text-slate-500">Nenhum título em aberto no momento.</p>
              ) : (
                pendingReceivables.map((rec) => (
                  <div key={rec.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-slate-900">{rec.clientName}</div>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono">{rec.invoiceLabel}</span>
                        <span>Venc. {formatDateBR(rec.dueDate)}</span>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2.5">
                      <span className="font-mono text-sm font-medium tabular-nums text-slate-900">
                        {formatBRL(rec.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => void onMarkPaid(rec.id)}
                        title="Registrar recebimento"
                        aria-label={`Marcar ${rec.invoiceLabel} como recebido`}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
                      >
                        <CheckCircle2 size={16} strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Recent Invoices Table */}
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900">Últimas notas fiscais</h2>
          <button
            type="button"
            onClick={onGoToInvoices}
            className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline"
          >
            Todas as notas
            <ArrowUpRight size={14} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table aria-label="Últimas notas fiscais emitidas" className="w-full border-collapse text-left text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500">
              <tr>
                <th scope="col" className="px-5 py-3 font-medium">
                  Número
                </th>
                <th scope="col" className="px-5 py-3 font-medium">
                  Cliente / Tomador
                </th>
                <th scope="col" className="px-5 py-3 font-medium">
                  Emissão
                </th>
                <th scope="col" className="px-5 py-3 font-medium">
                  Situação
                </th>
                <th scope="col" className="px-5 py-3 text-right font-medium">
                  Valor
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentInvoices.map((inv) => (
                <tr
                  key={inv.id}
                  onClick={() => onOpenDanfe(inv)}
                  className="cursor-pointer transition-colors hover:bg-slate-50"
                >
                  <td className="whitespace-nowrap px-5 py-3 font-mono text-xs font-medium text-slate-900">
                    {inv.type === 'NFE' ? 'NF-e' : 'NFS-e'} #{inv.number}
                  </td>
                  <td className="px-5 py-3">
                    <div className="font-medium text-slate-900">{inv.clientSnapshot.name}</div>
                    <div className="font-mono text-xs text-slate-500">{inv.clientSnapshot.document}</div>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 font-mono text-xs text-slate-600">
                    {formatDateBR(inv.issuedAt || inv.createdAt)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3">
                    <StatusBadge status={inv.status} />
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 text-right font-mono font-medium tabular-nums text-slate-900">
                    {formatBRL(inv.totals.netTotal)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
