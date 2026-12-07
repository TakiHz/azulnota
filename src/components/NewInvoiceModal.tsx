import { useEffect, useRef, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import type { CatalogItem, Client, InvoiceType } from '../types';
import { api } from '../lib/api';
import { formatBRL } from '../lib/format';

interface NewInvoiceModalProps {
  open: boolean;
  clients: Client[];
  catalog: CatalogItem[];
  onClose: () => void;
  onCreated: () => Promise<void> | void;
}

interface DraftLine {
  catalogItemId: string;
  code: string;
  description: string;
  ncm: string;
  cfop: string;
  serviceCode: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  taxRate: number;
}

function emptyLine(type: InvoiceType): DraftLine {
  return {
    catalogItemId: '',
    code: '',
    description: '',
    ncm: type === 'NFE' ? '84713019' : '',
    cfop: type === 'NFE' ? '5102' : '',
    serviceCode: type === 'NFSE' ? '01.07' : '',
    unit: type === 'NFSE' ? 'SV' : 'UN',
    quantity: 1,
    unitPrice: 0,
    discount: 0,
    taxRate: type === 'NFSE' ? 5 : 6,
  };
}

export function NewInvoiceModal({ open, clients, catalog, onClose, onCreated }: NewInvoiceModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [type, setType] = useState<InvoiceType>('NFE');
  const [clientId, setClientId] = useState<string>('');
  const [operationNature, setOperationNature] = useState('Venda de mercadoria');
  const [paymentMethod, setPaymentMethod] = useState('PIX');
  const [dueDate, setDueDate] = useState(() => new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [lines, setLines] = useState<DraftLine[]>([emptyLine('NFE')]);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setError('');
      if (!clientId && clients[0]) setClientId(clients[0].id);
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open, clients, clientId]);

  const handleTypeSwitch = (nextType: InvoiceType) => {
    setType(nextType);
    setOperationNature(nextType === 'NFE' ? 'Venda de mercadoria' : 'Prestação de serviços de tecnologia');
    setLines([emptyLine(nextType)]);
  };

  const handleCatalogSelect = (idx: number, catalogId: string) => {
    const found = catalog.find((c) => c.id === catalogId);
    if (!found) return;
    setLines((prev) =>
      prev.map((line, i) =>
        i === idx
          ? {
              catalogItemId: found.id,
              code: found.code,
              description: found.name,
              ncm: found.ncm,
              cfop: found.cfop || '5102',
              serviceCode: found.serviceCode || '01.07',
              unit: found.unit,
              quantity: 1,
              unitPrice: found.unitPrice,
              discount: 0,
              taxRate: found.taxRate,
            }
          : line
      )
    );
  };

  const updateLine = (idx: number, patch: Partial<DraftLine>) => {
    setLines((prev) => prev.map((l, i) => (i === idx ? { ...l, ...patch } : l)));
  };

  const subtotal = lines.reduce((acc, l) => acc + Math.max(0, l.quantity) * Math.max(0, l.unitPrice), 0);
  const discounts = lines.reduce((acc, l) => acc + Math.max(0, l.discount), 0);
  const netTotal = Math.max(0, subtotal - discounts);
  const estTaxes = lines.reduce((acc, l) => {
    const lineNet = Math.max(0, l.quantity * l.unitPrice - l.discount);
    return acc + lineNet * (l.taxRate / 100);
  }, 0);

  const submitInvoice = async (emitNow: boolean) => {
    setError('');
    if (!clientId) {
      setError('Selecione um cliente ou tomador.');
      return;
    }
    if (lines.some((l) => !l.description.trim() || l.quantity <= 0)) {
      setError('Preencha descrição e quantidade positiva em todos os itens.');
      return;
    }
    setSubmitting(true);
    try {
      await api.createInvoice({
        type,
        clientId,
        operationNature,
        paymentMethod,
        dueDate,
        items: lines,
        notes,
        emitNow,
      });
      await onCreated();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao salvar nota fiscal.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      className="m-auto max-h-[92vh] w-[min(96vw,840px)] overflow-y-auto rounded-xl border border-slate-200 bg-white p-0 text-slate-900 shadow-xl"
    >
      <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
        <h2 className="text-lg font-semibold text-slate-900">Nova nota fiscal</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar janela"
          className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
        >
          <X size={18} strokeWidth={1.75} />
        </button>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submitInvoice(true);
        }}
        className="flex flex-col gap-5 p-6"
      >
        {error && (
          <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
            {error}
          </div>
        )}

        {/* Tipo de Nota */}
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-slate-700">Modelo do documento</span>
          <div className="inline-grid w-full grid-cols-2 rounded-lg border border-slate-200 bg-slate-50 p-1 sm:w-auto sm:min-w-[320px]">
            <button
              type="button"
              onClick={() => handleTypeSwitch('NFE')}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                type === 'NFE' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              NF-e (Produto)
            </button>
            <button
              type="button"
              onClick={() => handleTypeSwitch('NFSE')}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                type === 'NFSE' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              NFS-e (Serviço)
            </button>
          </div>
        </div>

        {/* Cliente e Condições */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="nf-client" className="text-xs font-medium text-slate-700">
              {type === 'NFE' ? 'Destinatário' : 'Tomador do serviço'}
            </label>
            <select
              id="nf-client"
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              required
            >
              <option value="">Selecione um cliente</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.document})
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="nf-nature" className="text-xs font-medium text-slate-700">
              Natureza da operação
            </label>
            <input
              id="nf-nature"
              type="text"
              value={operationNature}
              onChange={(e) => setOperationNature(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="nf-payment" className="text-xs font-medium text-slate-700">
              Forma de recebimento
            </label>
            <select
              id="nf-payment"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            >
              <option value="PIX">Pix</option>
              <option value="BOLETO">Boleto bancário</option>
              <option value="CARTAO">Cartão de crédito</option>
              <option value="DINHEIRO">À vista / Caixa</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="nf-due" className="text-xs font-medium text-slate-700">
              Vencimento financeiro
            </label>
            <input
              id="nf-due"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-blue-600 focus:outline-none"
              required
            />
          </div>
        </div>

        {/* Itens */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-900">
              {type === 'NFE' ? 'Produtos' : 'Serviços prestados'}
            </span>
            <button
              type="button"
              onClick={() => setLines((prev) => [...prev, emptyLine(type)])}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              <Plus size={14} strokeWidth={1.75} aria-hidden="true" />
              Adicionar item
            </button>
          </div>

          <div className="flex flex-col gap-3">
            {lines.map((line, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 gap-2.5 rounded-lg border border-slate-200 bg-slate-50/60 p-3 sm:grid-cols-12"
              >
                <div className="sm:col-span-5">
                  <label className="mb-1 block text-[11px] font-medium text-slate-600">Catálogo rápido</label>
                  <select
                    value={line.catalogItemId}
                    onChange={(e) => handleCatalogSelect(idx, e.target.value)}
                    className="mb-2 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-blue-600 focus:outline-none"
                  >
                    <option value="">Selecionar do catálogo ou digitar abaixo</option>
                    {catalog
                      .filter((c) => (type === 'NFE' ? c.kind === 'PRODUTO' : c.kind === 'SERVICO'))
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.code} — {c.name} ({formatBRL(c.unitPrice)})
                        </option>
                      ))}
                  </select>
                  <input
                    type="text"
                    placeholder="Descrição do item"
                    value={line.description}
                    onChange={(e) => updateLine(idx, { description: e.target.value })}
                    className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:border-blue-600 focus:outline-none"
                    required
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[11px] font-medium text-slate-600">Qtde</label>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={line.quantity}
                    onChange={(e) => updateLine(idx, { quantity: Number(e.target.value) })}
                    className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-right font-mono text-sm tabular-nums focus:border-blue-600 focus:outline-none"
                    required
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[11px] font-medium text-slate-600">Valor unit. (R$)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={line.unitPrice}
                    onChange={(e) => updateLine(idx, { unitPrice: Number(e.target.value) })}
                    className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-right font-mono text-sm tabular-nums focus:border-blue-600 focus:outline-none"
                    required
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[11px] font-medium text-slate-600">Desconto (R$)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={line.discount}
                    onChange={(e) => updateLine(idx, { discount: Number(e.target.value) })}
                    className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-right font-mono text-sm tabular-nums focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div className="flex items-end justify-end sm:col-span-1">
                  {lines.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setLines((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Remover item"
                      className="rounded-md p-2 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 size={16} strokeWidth={1.75} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="nf-notes" className="text-xs font-medium text-slate-700">
            Informações complementares (opcional)
          </label>
          <textarea
            id="nf-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Dados do pedido, retenções ou observações para o cliente"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
          />
        </div>

        {/* Resumo e Ações */}
        <div className="flex flex-col justify-between gap-4 border-t border-slate-200 pt-4 sm:flex-row sm:items-center">
          <div className="flex flex-wrap gap-5 text-sm">
            <div>
              <div className="text-xs text-slate-500">Valor líquido</div>
              <div className="font-mono text-lg font-semibold tabular-nums text-slate-900">
                {formatBRL(netTotal)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Tributos estimados</div>
              <div className="font-mono text-sm font-medium tabular-nums text-slate-600">
                {formatBRL(estTaxes)}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5">
            <button
              type="button"
              disabled={submitting}
              onClick={() => void submitInvoice(false)}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
            >
              Salvar rascunho
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
            >
              {submitting ? 'Transmitindo...' : 'Emitir nota fiscal'}
            </button>
          </div>
        </div>
      </form>
    </dialog>
  );
}
