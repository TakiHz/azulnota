import { useCallback, useEffect, useState } from 'react';
import {
  FileText,
  LayoutDashboard,
  Menu,
  Package,
  Plus,
  Settings,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import type {
  CatalogItem,
  Client,
  DashboardData,
  Invoice,
  InvoiceStatus,
  InvoiceType,
  Receivable,
} from './types';
import { api } from './lib/api';
import { DashboardView } from './views/DashboardView';
import { InvoicesView } from './views/InvoicesView';
import { ClientsView } from './views/ClientsView';
import { CatalogView } from './views/CatalogView';
import { ReceivablesView } from './views/ReceivablesView';
import { SettingsView } from './views/SettingsView';
import { DanfeModal } from './components/DanfeModal';
import { NewInvoiceModal } from './components/NewInvoiceModal';
import { CancelInvoiceModal } from './components/CancelInvoiceModal';

type SectionId = 'dashboard' | 'invoices' | 'receivables' | 'clients' | 'catalog' | 'settings';

const NAV_ITEMS: Array<{ id: SectionId; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Visão geral', icon: LayoutDashboard },
  { id: 'invoices', label: 'Notas fiscais', icon: FileText },
  { id: 'receivables', label: 'Contas a receber', icon: Wallet },
  { id: 'clients', label: 'Clientes', icon: Users },
  { id: 'catalog', label: 'Produtos e serviços', icon: Package },
  { id: 'settings', label: 'Configurações', icon: Settings },
];

export function App() {
  const [activeSection, setActiveSection] = useState<SectionId>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [receivables, setReceivables] = useState<Receivable[]>([]);
  const [loading, setLoading] = useState(true);

  // Invoice filters
  const [typeFilter, setTypeFilter] = useState<'ALL' | InvoiceType>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | InvoiceStatus>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [selectedDanfe, setSelectedDanfe] = useState<Invoice | null>(null);
  const [newInvoiceOpen, setNewInvoiceOpen] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<Invoice | null>(null);

  const refreshAll = useCallback(async () => {
    const [dashData, invData, cliData, catData, recData] = await Promise.all([
      api.getDashboard(),
      api.getInvoices({ type: typeFilter, status: statusFilter, q: searchQuery }),
      api.getClients(),
      api.getCatalog(),
      api.getReceivables(),
    ]);
    setDashboard(dashData);
    setInvoices(invData);
    setClients(cliData);
    setCatalog(catData);
    setReceivables(recData);
    setLoading(false);
  }, [typeFilter, statusFilter, searchQuery]);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  const handleIssueDraft = async (id: string) => {
    const updated = await api.issueInvoice(id);
    await refreshAll();
    setSelectedDanfe(updated);
  };

  const handleMarkPaid = async (id: string) => {
    await api.markReceivablePaid(id);
    await refreshAll();
  };

  const navigateTo = (id: SectionId) => {
    setActiveSection(id);
    setMobileMenuOpen(false);
  };

  if (loading || !dashboard) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
        Carregando ambiente fiscal...
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col justify-between border-r border-slate-200 bg-white lg:flex">
        <div>
          <div className="flex h-16 items-center gap-2.5 border-b border-slate-200 px-5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-sm font-semibold text-white">
              A
            </div>
            <div>
              <div className="text-sm font-semibold tracking-tight text-slate-900">AzulNota</div>
              <div className="text-[11px] text-slate-500">Gestão Fiscal</div>
            </div>
          </div>

          <div className="p-3">
            <button
              type="button"
              onClick={() => setNewInvoiceOpen(true)}
              className="mb-4 flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700"
            >
              <Plus size={16} strokeWidth={1.75} aria-hidden="true" />
              Nova nota fiscal
            </button>

            <nav aria-label="Navegação principal" className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTo(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors ${
                      active
                        ? 'bg-blue-50 text-blue-700'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        <div className="border-t border-slate-200 p-4 text-xs text-slate-500">
          <div className="font-medium text-slate-700">{dashboard.company.tradeName}</div>
          <div className="mt-0.5 font-mono text-[11px]">{dashboard.company.cnpj}</div>
          <div className="mt-2 inline-block rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-600">
            {dashboard.company.environment === 'PRODUCAO' ? 'Produção SEFAZ' : 'Homologação'}
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-50 flex w-64 flex-col justify-between bg-white p-4 shadow-xl">
            <div>
              <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3">
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600 text-xs font-semibold text-white">
                    A
                  </div>
                  <span className="text-sm font-semibold">AzulNota</span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Fechar menu"
                  className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
                >
                  <X size={18} strokeWidth={1.75} />
                </button>
              </div>
              <nav aria-label="Navegação mobile" className="flex flex-col gap-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigateTo(item.id)}
                      className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium ${
                        active ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir menu"
              className="rounded-lg border border-slate-200 p-2 text-slate-600 lg:hidden"
            >
              <Menu size={18} strokeWidth={1.75} />
            </button>
            <span className="text-sm font-medium text-slate-700 lg:hidden">AzulNota</span>
            <span className="hidden text-xs text-slate-500 lg:inline">
              Regime:{' '}
              <strong className="font-medium text-slate-700">
                {dashboard.company.taxRegime === 'SIMPLES_NACIONAL'
                  ? 'Simples Nacional'
                  : dashboard.company.taxRegime === 'LUCRO_PRESUMIDO'
                    ? 'Lucro Presumido'
                    : 'Lucro Real'}
              </strong>
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden font-mono text-xs text-slate-500 sm:inline">
              Próx. NF-e #{dashboard.company.nextNfeNumber} · NFS-e #{dashboard.company.nextNfseNumber}
            </span>
            <button
              type="button"
              onClick={() => setNewInvoiceOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-600 px-3 py-1.5 text-xs font-medium text-blue-700 transition-colors hover:bg-blue-50 lg:hidden"
            >
              <Plus size={14} strokeWidth={1.75} aria-hidden="true" />
              Emitir
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6 lg:p-8">
          {activeSection === 'dashboard' && (
            <DashboardView
              data={dashboard}
              onOpenNewInvoice={() => setNewInvoiceOpen(true)}
              onOpenDanfe={(inv) => setSelectedDanfe(inv)}
              onGoToInvoices={() => setActiveSection('invoices')}
              onGoToReceivables={() => setActiveSection('receivables')}
              onMarkPaid={handleMarkPaid}
            />
          )}

          {activeSection === 'invoices' && (
            <InvoicesView
              invoices={invoices}
              typeFilter={typeFilter}
              statusFilter={statusFilter}
              searchQuery={searchQuery}
              onTypeFilterChange={setTypeFilter}
              onStatusFilterChange={setStatusFilter}
              onSearchChange={setSearchQuery}
              onOpenNewInvoice={() => setNewInvoiceOpen(true)}
              onOpenDanfe={(inv) => setSelectedDanfe(inv)}
              onIssueDraft={handleIssueDraft}
              onRequestCancel={(inv) => setCancelTarget(inv)}
            />
          )}

          {activeSection === 'receivables' && (
            <ReceivablesView receivables={receivables} onMarkPaid={handleMarkPaid} />
          )}

          {activeSection === 'clients' && <ClientsView clients={clients} onRefresh={refreshAll} />}

          {activeSection === 'catalog' && <CatalogView items={catalog} onRefresh={refreshAll} />}

          {activeSection === 'settings' && (
            <SettingsView company={dashboard.company} onUpdated={refreshAll} />
          )}
        </main>
      </div>

      {/* Dialogs */}
      <DanfeModal
        invoice={selectedDanfe}
        company={dashboard.company}
        onClose={() => setSelectedDanfe(null)}
      />

      <NewInvoiceModal
        open={newInvoiceOpen}
        clients={clients}
        catalog={catalog}
        onClose={() => setNewInvoiceOpen(false)}
        onCreated={refreshAll}
      />

      <CancelInvoiceModal
        invoice={cancelTarget}
        onClose={() => setCancelTarget(null)}
        onCanceled={refreshAll}
      />
    </div>
  );
}

export default App;
