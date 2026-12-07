import { useState } from 'react';
import { Plus, Trash2, Users } from 'lucide-react';
import type { Client } from '../types';
import { api } from '../lib/api';
import { maskTaxIdInput } from '../lib/format';

interface ClientsViewProps {
  clients: Client[];
  onRefresh: () => Promise<void>;
}

export function ClientsView({ clients, onRefresh }: ClientsViewProps) {
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [document, setDocument] = useState('');
  const [stateRegistration, setStateRegistration] = useState('ISENTO');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('SP');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await api.createClient({
        name,
        document,
        stateRegistration,
        email,
        phone,
        address,
        city,
        state,
        zipCode: '',
      });
      setName('');
      setDocument('');
      setEmail('');
      setPhone('');
      setAddress('');
      setCity('');
      setShowForm(false);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar cliente.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    await api.deleteClient(id);
    await onRefresh();
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Clientes e tomadores</h1>
          <p className="text-sm text-slate-500">Destinatários de NF-e e tomadores de NFS-e</p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700"
        >
          <Plus size={16} strokeWidth={1.75} aria-hidden="true" />
          {showForm ? 'Fechar formulário' : 'Novo cliente'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-4 text-base font-semibold text-slate-900">Cadastrar cliente</h2>
          {error && (
            <div role="alert" className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {error}
            </div>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label htmlFor="cli-name" className="mb-1 block text-xs font-medium text-slate-700">
                Razão social ou nome completo
              </label>
              <input
                id="cli-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="cli-doc" className="mb-1 block text-xs font-medium text-slate-700">
                CPF ou CNPJ
              </label>
              <input
                id="cli-doc"
                value={document}
                onChange={(e) => setDocument(maskTaxIdInput(e.target.value))}
                placeholder="00.000.000/0001-00"
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="cli-ie" className="mb-1 block text-xs font-medium text-slate-700">
                Inscrição Estadual
              </label>
              <input
                id="cli-ie"
                value={stateRegistration}
                onChange={(e) => setStateRegistration(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="cli-email" className="mb-1 block text-xs font-medium text-slate-700">
                E-mail fiscal
              </label>
              <input
                id="cli-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="cli-phone" className="mb-1 block text-xs font-medium text-slate-700">
                Telefone
              </label>
              <input
                id="cli-phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="cli-addr" className="mb-1 block text-xs font-medium text-slate-700">
                Endereço
              </label>
              <input
                id="cli-addr"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label htmlFor="cli-city" className="mb-1 block text-xs font-medium text-slate-700">
                  Cidade
                </label>
                <input
                  id="cli-city"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="cli-uf" className="mb-1 block text-xs font-medium text-slate-700">
                  UF
                </label>
                <input
                  id="cli-uf"
                  maxLength={2}
                  value={state}
                  onChange={(e) => setState(e.target.value.toUpperCase())}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>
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
              disabled={saving}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? 'Salvando...' : 'Salvar cliente'}
            </button>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {clients.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-12 text-center">
            <Users size={26} strokeWidth={1.5} className="text-slate-400" aria-hidden="true" />
            <div className="text-sm font-medium text-slate-900">Nenhum cliente cadastrado</div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table aria-label="Lista de clientes" className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Razão social
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    CPF / CNPJ
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Cidade / UF
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    E-mail fiscal
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {clients.map((cli) => (
                  <tr key={cli.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-medium text-slate-900">{cli.name}</td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-700">{cli.document}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                      {cli.city || '—'}/{cli.state}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{cli.email || '—'}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => void handleDelete(cli.id)}
                        aria-label={`Excluir ${cli.name}`}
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
