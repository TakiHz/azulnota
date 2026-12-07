import type { InvoiceStatus, ReceivableStatus } from '../types';

const STATUS_STYLES: Record<InvoiceStatus | ReceivableStatus, { label: string; classes: string; dot: string }> = {
  AUTORIZADA: {
    label: 'Autorizada',
    classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dot: 'bg-emerald-600',
  },
  RASCUNHO: {
    label: 'Rascunho',
    classes: 'bg-slate-100 text-slate-700 border-slate-200',
    dot: 'bg-slate-500',
  },
  CANCELADA: {
    label: 'Cancelada',
    classes: 'bg-rose-50 text-rose-700 border-rose-200',
    dot: 'bg-rose-600',
  },
  RECEBIDO: {
    label: 'Recebido',
    classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dot: 'bg-emerald-600',
  },
  EM_ABERTO: {
    label: 'Em aberto',
    classes: 'bg-amber-50 text-amber-800 border-amber-200',
    dot: 'bg-amber-500',
  },
  ATRASADO: {
    label: 'Em atraso',
    classes: 'bg-rose-50 text-rose-700 border-rose-200',
    dot: 'bg-rose-600',
  },
};

export function StatusBadge({ status }: { status: InvoiceStatus | ReceivableStatus }) {
  const cfg = STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium ${cfg.classes}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} aria-hidden="true" />
      {cfg.label}
    </span>
  );
}
