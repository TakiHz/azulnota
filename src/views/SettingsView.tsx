import { useState } from 'react';
import type { Company } from '../types';
import { api } from '../lib/api';
import { maskTaxIdInput } from '../lib/format';

interface SettingsViewProps {
  company: Company;
  onUpdated: () => Promise<void>;
}

export function SettingsView({ company, onUpdated }: SettingsViewProps) {
  const [form, setForm] = useState<Company>(company);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg('');
    setErrorMsg('');
    setSaving(true);
    try {
      await api.updateCompany(form);
      await onUpdated();
      setStatusMsg('Configurações fiscais atualizadas.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao salvar configurações.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">Configurações fiscais</h1>
        <p className="text-sm text-slate-500">Dados do emitente, regime tributário e numeração SEFAZ</p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-6 rounded-xl border border-slate-200 bg-white p-6">
        {statusMsg && (
          <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-700">
            {statusMsg}
          </div>
        )}
        {errorMsg && (
          <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="cmp-legal" className="mb-1 block text-xs font-medium text-slate-700">
              Razão social
            </label>
            <input
              id="cmp-legal"
              value={form.legalName}
              onChange={(e) => setForm({ ...form, legalName: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              required
            />
          </div>
          <div>
            <label htmlFor="cmp-trade" className="mb-1 block text-xs font-medium text-slate-700">
              Nome fantasia
            </label>
            <input
              id="cmp-trade"
              value={form.tradeName}
              onChange={(e) => setForm({ ...form, tradeName: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              required
            />
          </div>
          <div>
            <label htmlFor="cmp-cnpj" className="mb-1 block text-xs font-medium text-slate-700">
              CNPJ
            </label>
            <input
              id="cmp-cnpj"
              value={form.cnpj}
              onChange={(e) => setForm({ ...form, cnpj: maskTaxIdInput(e.target.value) })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
              required
            />
          </div>
          <div>
            <label htmlFor="cmp-regime" className="mb-1 block text-xs font-medium text-slate-700">
              Regime tributário
            </label>
            <select
              id="cmp-regime"
              value={form.taxRegime}
              onChange={(e) =>
                setForm({ ...form, taxRegime: e.target.value as Company['taxRegime'] })
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            >
              <option value="SIMPLES_NACIONAL">Simples Nacional</option>
              <option value="LUCRO_PRESUMIDO">Lucro Presumido</option>
              <option value="LUCRO_REAL">Lucro Real</option>
            </select>
          </div>
          <div>
            <label htmlFor="cmp-ie" className="mb-1 block text-xs font-medium text-slate-700">
              Inscrição Estadual (IE)
            </label>
            <input
              id="cmp-ie"
              value={form.stateRegistration}
              onChange={(e) => setForm({ ...form, stateRegistration: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="cmp-im" className="mb-1 block text-xs font-medium text-slate-700">
              Inscrição Municipal (IM)
            </label>
            <input
              id="cmp-im"
              value={form.municipalRegistration}
              onChange={(e) => setForm({ ...form, municipalRegistration: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="cmp-nfe-num" className="mb-1 block text-xs font-medium text-slate-700">
              Próximo número NF-e
            </label>
            <input
              id="cmp-nfe-num"
              type="number"
              min="1"
              value={form.nextNfeNumber}
              onChange={(e) => setForm({ ...form, nextNfeNumber: Number(e.target.value) })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="cmp-env" className="mb-1 block text-xs font-medium text-slate-700">
              Ambiente de transmissão
            </label>
            <select
              id="cmp-env"
              value={form.environment}
              onChange={(e) =>
                setForm({ ...form, environment: e.target.value as Company['environment'] })
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            >
              <option value="HOMOLOGACAO">Homologação (Sem valor fiscal)</option>
              <option value="PRODUCAO">Produção</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-200 pt-4">
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? 'Salvando...' : 'Salvar configurações'}
          </button>
        </div>
      </form>
    </div>
  );
}
