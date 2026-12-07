import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { Invoice } from '../types';
import { api } from '../lib/api';

interface CancelInvoiceModalProps {
  invoice: Invoice | null;
  onClose: () => void;
  onCanceled: () => Promise<void> | void;
}

export function CancelInvoiceModal({ invoice, onClose, onCanceled }: CancelInvoiceModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (invoice && !dialog.open) {
      setReason('');
      setError('');
      dialog.showModal();
    } else if (!invoice && dialog.open) {
      dialog.close();
    }
  }, [invoice]);

  if (!invoice) return <dialog ref={dialogRef} className="hidden" />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (reason.trim().length < 15) {
      setError('Informe no mínimo 15 caracteres conforme exigência da SEFAZ.');
      return;
    }
    setLoading(true);
    try {
      await api.cancelInvoice(invoice.id, reason.trim());
      await onCanceled();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível cancelar a nota.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      className="m-auto w-[min(94vw,480px)] rounded-xl border border-slate-200 bg-white p-0 text-slate-900 shadow-xl"
    >
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
        <h2 className="text-base font-semibold text-slate-900">
          Cancelar {invoice.type === 'NFE' ? 'NF-e' : 'NFS-e'} #{invoice.number}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar janela"
          className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100"
        >
          <X size={18} strokeWidth={1.75} />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4 p-5">
        <p className="text-sm text-slate-600">
          O cancelamento inutiliza o documento fiscal e estorna títulos financeiros em aberto vinculados a esta nota.
        </p>

        {error && (
          <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}

        <div className="flex flex-col gap-1.5">
          <label htmlFor="cancel-reason" className="text-xs font-medium text-slate-700">
            Justificativa do cancelamento (mínimo 15 caracteres)
          </label>
          <textarea
            id="cancel-reason"
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Ex.: Erro de digitação na quantidade dos itens solicitados"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            required
          />
          <span className="text-right font-mono text-[11px] text-slate-400">{reason.trim().length}/15</span>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Voltar
          </button>
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-rose-600 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-rose-700 disabled:opacity-50"
          >
            {loading ? 'Cancelando...' : 'Confirmar cancelamento'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
