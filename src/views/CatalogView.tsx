import { useState } from 'react';
import { Package, Plus, Trash2 } from 'lucide-react';
import type { CatalogItem } from '../types';
import { api } from '../lib/api';
import { formatBRL } from '../lib/format';

interface CatalogViewProps {
  items: CatalogItem[];
  onRefresh: () => Promise<void>;
}

export function CatalogView({ items, onRefresh }: CatalogViewProps) {
  const [showForm, setShowForm] = useState(false);
  const [kind, setKind] = useState<'PRODUTO' | 'SERVICO'>('PRODUTO');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('UN');
  const [unitPrice, setUnitPrice] = useState(0);
  const [ncm, setNcm] = useState('84713019');
  const [cfop, setCfop] = useState('5102');
  const [serviceCode, setServiceCode] = useState('01.07');
  const [taxRate, setTaxRate] = useState(6);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.createCatalogItem({
      kind,
      code: code || (kind === 'PRODUTO' ? `PRD-${items.length + 101}` : `SRV-${items.length + 1}`),
      name,
      unit,
      unitPrice,
      ncm: kind === 'PRODUTO' ? ncm : '',
      cfop: kind === 'PRODUTO' ? cfop : '',
      serviceCode: kind === 'SERVICO' ? serviceCode : '',
      taxRate,
    });
    setName('');
    setCode('');
    setUnitPrice(0);
    setShowForm(false);
    await onRefresh();
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Produtos e serviços</h1>
          <p className="text-sm text-slate-500">Catálogo com NCM, CFOP e alíquotas padrão</p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700"
        >
          <Plus size={16} strokeWidth={1.75} aria-hidden="true" />
          {showForm ? 'Fechar formulário' : 'Novo item'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div>
              <label htmlFor="cat-kind" className="mb-1 block text-xs font-medium text-slate-700">
                Tipo
              </label>
              <select
                id="cat-kind"
                value={kind}
                onChange={(e) => {
                  const next = e.target.value as 'PRODUTO' | 'SERVICO';
                  setKind(next);
                  setUnit(next === 'PRODUTO' ? 'UN' : 'SV');
                  setTaxRate(next === 'PRODUTO' ? 6 : 5);
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              >
                <option value="PRODUTO">Produto (NF-e)</option>
                <option value="SERVICO">Serviço (NFS-e)</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="cat-name" className="mb-1 block text-xs font-medium text-slate-700">
                Descrição
              </label>
              <input
                id="cat-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="cat-price" className="mb-1 block text-xs font-medium text-slate-700">
                Valor unitário (R$)
              </label>
              <input
                id="cat-price"
                type="number"
                min="0"
                step="0.01"
                value={unitPrice}
                onChange={(e) => setUnitPrice(Number(e.target.value))}
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-right font-mono text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="cat-code" className="mb-1 block text-xs font-medium text-slate-700">
                Código interno
              </label>
              <input
                id="cat-code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="PRD-104"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="cat-unit" className="mb-1 block text-xs font-medium text-slate-700">
                Unidade
              </label>
              <input
                id="cat-unit"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm uppercase focus:border-blue-600 focus:outline-none"
              />
            </div>
            {kind === 'PRODUTO' ? (
              <>
                <div>
                  <label htmlFor="cat-ncm" className="mb-1 block text-xs font-medium text-slate-700">
                    NCM
                  </label>
                  <input
                    id="cat-ncm"
                    value={ncm}
                    onChange={(e) => setNcm(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="cat-cfop" className="mb-1 block text-xs font-medium text-slate-700">
                    CFOP
                  </label>
                  <input
                    id="cat-cfop"
                    value={cfop}
                    onChange={(e) => setCfop(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </>
            ) : (
              <div>
                <label htmlFor="cat-srv" className="mb-1 block text-xs font-medium text-slate-700">
                  Cód. LC 116
                </label>
                <input
                  id="cat-srv"
                  value={serviceCode}
                  onChange={(e) => setServiceCode(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
            )}
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              Salvar item
            </button>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {items.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-12 text-center">
            <Package size={26} strokeWidth={1.5} className="text-slate-400" aria-hidden="true" />
            <div className="text-sm font-medium text-slate-900">Catálogo vazio</div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table aria-label="Catálogo de produtos e serviços" className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Código
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Descrição
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Classificação fiscal
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    Alíquota
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    Preço unit.
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-700">{item.code}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{item.name}</div>
                      <div className="text-xs text-slate-500">
                        {item.kind === 'PRODUTO' ? 'Produto' : 'Serviço'} · {item.unit}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-600">
                      {item.kind === 'PRODUTO'
                        ? `NCM ${item.ncm || '—'} · CFOP ${item.cfop || '—'}`
                        : `LC 116: ${item.serviceCode || '01.07'}`}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-xs tabular-nums text-slate-600">
                      {item.taxRate.toFixed(1)}%
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-mono font-medium tabular-nums text-slate-900">
                      {formatBRL(item.unitPrice)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={async () => {
                          await api.deleteCatalogItem(item.id);
                          await onRefresh();
                        }}
                        aria-label={`Remover ${item.name}`}
                        className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 size={15} strokeWidth={1.75} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
