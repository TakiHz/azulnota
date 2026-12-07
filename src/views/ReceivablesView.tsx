import { CheckCircle2, Wallet } from 'lucide-react';
import { useState } from 'react';
import type { Receivable, ReceivableStatus } from '../types';
import { formatBRL, formatDateBR, paymentMethodLabel } from '../lib/format';
import { StatusBadge } from '../components/StatusBadge';

interface ReceivablesViewProps {
  receivables: Receivable[];
  onMarkPaid: (id: string) => Promise<void>;
}

export function ReceivablesView({ receivables, onMarkPaid }: ReceivablesViewProps) {
  const [filter, setFilter] = useState<'ALL' | ReceivableStatus>('ALL');

  const filtered = filter === 'ALL' ? receivables : receivables.filter((r) => r.status === filter);

  const openTotal = receivables
    .filter((r) => r.status === 'EM_ABERTO' || r.status === 'ATRASADO')
    .reduce((acc, r) => acc + r.amount, 0);
  const receivedTotal = receivables
    .filter((r) => r.status === 'RECEBIDO')
    .reduce((acc, r) => acc + r.amount, 0);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">Contas a receber</h1>
        <p className="text-sm text-slate-500">Conciliação automática com notas fiscais autorizadas</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Total em aberto e atrasado</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {formatBRL(openTotal)}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Total recebido</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-emerald-700">
            {formatBRL(receivedTotal)}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-3">
        {(
          [
            { id: 'ALL', label: 'Todos os títulos' },
            { id: 'EM_ABERTO', label: 'Em aberto' },
            { id: 'ATRASADO', label: 'Em atraso' },
            { id: 'RECEBIDO', label: 'Recebidos' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
              filter === tab.id ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-12 text-center">
            <Wallet size={26} strokeWidth={1.5} className="text-slate-400" aria-hidden="true" />
            <div className="text-sm font-medium text-slate-900">Nenhum lançamento nesta categoria</div>
          </div>
        ) : (
          <>
            <div className="divide-y divide-slate-100 md:hidden">
              {filtered.map((rec) => (
                <div key={rec.id} className="flex flex-col gap-2 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-mono text-xs font-medium text-slate-500">{rec.invoiceLabel}</div>
                      <div className="truncate text-sm font-medium text-slate-900">{rec.clientName}</div>
                      <div className="mt-0.5 text-xs text-slate-500">
                        {paymentMethodLabel(rec.paymentMethod)} · Venc. {formatDateBR(rec.dueDate)}
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <StatusBadge status={rec.status} />
                      <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-slate-900">
                        {formatBRL(rec.amount)}
                      </div>
                    </div>
                  </div>
                  {rec.status !== 'RECEBIDO' && (
                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        onClick={() => void onMarkPaid(rec.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700"
                      >
                        <CheckCircle2 size={13} strokeWidth={1.75} aria-hidden="true" />
                        Registrar recebimento
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="hidden overflow-x-auto md:block">
              <table aria-label="Contas a receber" className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Origem fiscal
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Cliente
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Forma
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Vencimento
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Situação
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    Valor
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    Baixa
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-medium text-slate-900">
                      {rec.invoiceLabel}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">{rec.clientName}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                      {paymentMethodLabel(rec.paymentMethod)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-600">
                      {formatDateBR(rec.dueDate)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <StatusBadge status={rec.status} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-mono font-medium tabular-nums text-slate-900">
                      {formatBRL(rec.amount)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      {rec.status === 'RECEBIDO' ? (
                        <span className="font-mono text-xs text-slate-400">
                          Pago {formatDateBR(rec.paidAt)}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void onMarkPaid(rec.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 transition-colors hover:bg-emerald-100"
                        >
                          <CheckCircle2 size={13} strokeWidth={1.75} aria-hidden="true" />
                          Receber
                        </button>
                      )}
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
