import React, { useEffect, useMemo, useState } from 'react';
import {
  Clock,
  Edit3,
  Eye,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import {
  AIAccount,
  AIProvider,
  AccountStatus,
  SubscriptionType,
} from '../../types/hub';
import {
  formatCountdown,
  formatJakartaDateTime,
  fromJakartaInputDateTime,
  toJakartaInputDateTime,
} from '../../utils/datetime';
import { Modal } from '../common/Modal';
import { AccountStatusLabel } from '../common/StatusIndicator';

const PROVIDERS: AIProvider[] = [
  'Claude',
  'ChatGPT',
  'Gemini',
  'Midjourney',
  'Runway',
  'ElevenLabs',
  'Kling AI',
  'Sora',
  'Lainnya',
];

const SUBSCRIPTIONS: SubscriptionType[] = [
  'Free',
  'Plus',
  'Pro',
  'Team',
  'Enterprise',
  'API Tier',
];

type SortOption = 'reset_soon' | 'label_asc' | 'provider_asc' | 'updated_desc';

interface AccountManagerViewProps {
  accounts: AIAccount[];
  onCreateAccount: (
    payload: Omit<
      AIAccount,
      'id' | 'createdAt' | 'updatedAt' | 'usageHistory' | 'limitedAt' | 'estimatedResetAt'
    >
  ) => void;
  onUpdateAccount: (id: string, payload: Partial<AIAccount>) => void;
  onDeleteAccount: (id: string) => void;
  onMarkLimited: (id: string) => void;
  onConfirmReset: (id: string) => void;
  onAdjustResetTime: (id: string, newIsoTime: string) => void;
}

export const AccountManagerView: React.FC<AccountManagerViewProps> = ({
  accounts,
  onCreateAccount,
  onUpdateAccount,
  onDeleteAccount,
  onMarkLimited,
  onConfirmReset,
  onAdjustResetTime,
}) => {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | AccountStatus>('all');
  const [providerFilter, setProviderFilter] = useState<'all' | AIProvider>('all');
  const [sortBy, setSortBy] = useState<SortOption>('reset_soon');
  const [pageSize, setPageSize] = useState<number>(25);
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Modals
  const [formOpen, setFormOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<AIAccount | null>(null);
  const [detailAccount, setDetailAccount] = useState<AIAccount | null>(null);
  const [adjustAccount, setAdjustAccount] = useState<AIAccount | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AIAccount | null>(null);
  const [adjustDateTimeInput, setAdjustDateTimeInput] = useState('');

  // Form fields
  const [provider, setProvider] = useState<AIProvider>('Claude');
  const [accountLabel, setAccountLabel] = useState('');
  const [email, setEmail] = useState('');
  const [subscriptionType, setSubscriptionType] = useState<SubscriptionType>('Pro');
  const [status, setStatus] = useState<AccountStatus>('ready');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const counts = useMemo(() => {
    return {
      all: accounts.length,
      ready: accounts.filter((a) => a.status === 'ready').length,
      limited: accounts.filter((a) => a.status === 'limited').length,
      waiting_reset: accounts.filter((a) => a.status === 'waiting_reset').length,
    };
  }, [accounts]);

  const filteredAccounts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = accounts.filter((acc) => {
      if (statusFilter !== 'all' && acc.status !== statusFilter) return false;
      if (providerFilter !== 'all' && acc.provider !== providerFilter) return false;
      if (!q) return true;
      return (
        acc.accountLabel.toLowerCase().includes(q) ||
        acc.email.toLowerCase().includes(q) ||
        acc.provider.toLowerCase().includes(q) ||
        acc.notes.toLowerCase().includes(q)
      );
    });

    list.sort((a, b) => {
      if (sortBy === 'label_asc') {
        return a.accountLabel.localeCompare(b.accountLabel, 'id');
      }
      if (sortBy === 'provider_asc') {
        return a.provider.localeCompare(b.provider, 'id');
      }
      if (sortBy === 'updated_desc') {
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      }
      // reset_soon: limited/waiting first ordered by estimatedResetAt, then ready
      const priority = (s: AccountStatus) => (s === 'waiting_reset' ? 0 : s === 'limited' ? 1 : 2);
      const pa = priority(a.status);
      const pb = priority(b.status);
      if (pa !== pb) return pa - pb;
      if (a.estimatedResetAt && b.estimatedResetAt) {
        return new Date(a.estimatedResetAt).getTime() - new Date(b.estimatedResetAt).getTime();
      }
      return a.accountLabel.localeCompare(b.accountLabel, 'id');
    });

    return list;
  }, [accounts, searchQuery, statusFilter, providerFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredAccounts.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedAccounts = filteredAccounts.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, statusFilter, providerFilter, sortBy, pageSize]);

  const openCreateModal = () => {
    setEditingAccount(null);
    setProvider('Claude');
    setAccountLabel('');
    setEmail('');
    setSubscriptionType('Pro');
    setStatus('ready');
    setNotes('');
    setFormError('');
    setFormOpen(true);
  };

  const openEditModal = (acc: AIAccount) => {
    setEditingAccount(acc);
    setProvider(acc.provider);
    setAccountLabel(acc.accountLabel);
    setEmail(acc.email);
    setSubscriptionType(acc.subscriptionType);
    setStatus(acc.status);
    setNotes(acc.notes);
    setFormError('');
    setFormOpen(true);
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountLabel.trim() || !email.trim()) {
      setFormError('Label akun dan alamat email wajib diisi.');
      return;
    }

    if (editingAccount) {
      onUpdateAccount(editingAccount.id, {
        provider,
        accountLabel: accountLabel.trim(),
        email: email.trim(),
        subscriptionType,
        status,
        notes: notes.trim(),
      });
    } else {
      onCreateAccount({
        provider,
        accountLabel: accountLabel.trim(),
        email: email.trim(),
        subscriptionType,
        status,
        notes: notes.trim(),
      });
    }
    setFormOpen(false);
  };

  const openAdjustModal = (acc: AIAccount) => {
    setAdjustAccount(acc);
    const baseIso = acc.estimatedResetAt ?? new Date(Date.now() + 5 * 3600 * 1000).toISOString();
    setAdjustDateTimeInput(toJakartaInputDateTime(baseIso));
  };

  const handleSaveAdjust = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustAccount) return;
    const iso = fromJakartaInputDateTime(adjustDateTimeInput);
    if (!iso) return;
    onAdjustResetTime(adjustAccount.id, iso);
    setAdjustAccount(null);
  };

  const handleRequestDelete = (acc: AIAccount) => {
    setDeleteTarget(acc);
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    onDeleteAccount(deleteTarget.id);
    if (detailAccount?.id === deleteTarget.id) setDetailAccount(null);
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Manajer Akun AI
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Kelola 100+ akun AI di Cloud Firestore, pantau hitung mundur reset 5 jam, dan catat riwayat pemakaian tanpa menyimpan kata sandi.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-indigo-600 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Tambah Akun AI</span>
        </button>
      </div>

      {/* Security Banner */}
      <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
        <span>
          <strong>Kebijakan Keamanan Inventaris:</strong> Sistem ini hanya menyimpan label, email, paket langganan, dan status kuota. Kata sandi, cookie autentikasi, dan token sesi tidak pernah disimpan.
        </span>
      </div>

      {/* Filter & Controls Toolbar */}
      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Segmented Status Filter */}
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
            {(
              [
                { key: 'all', label: `Semua (${counts.all})` },
                { key: 'ready', label: `Siap (${counts.ready})` },
                { key: 'limited', label: `Terbatas (${counts.limited})` },
                { key: 'waiting_reset', label: `Menunggu Reset (${counts.waiting_reset})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap tabular-nums ${
                  statusFilter === tab.key
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Menampilkan {paginatedAccounts.length} dari {filteredAccounts.length} akun
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari label akun, email, provider, atau catatan..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-900"
            />
          </div>

          <div>
            <select
              aria-label="Filter berdasarkan provider"
              value={providerFilter}
              onChange={(e) => setProviderFilter(e.target.value as 'all' | AIProvider)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100"
            >
              <option value="all">Semua Provider</option>
              {PROVIDERS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              aria-label="Urutkan akun"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100"
            >
              <option value="reset_soon">Urutkan: Prioritas Reset</option>
              <option value="label_asc">Urutkan: Label (A–Z)</option>
              <option value="provider_asc">Urutkan: Provider (A–Z)</option>
              <option value="updated_desc">Urutkan: Terbaru Diperbarui</option>
            </select>
          </div>
        </div>
      </div>

      {/* Table Container */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        {paginatedAccounts.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              {accounts.length === 0
                ? 'Belum ada catatan akun AI di Cloud Firestore.'
                : 'Tidak ada akun yang sesuai dengan pencarian atau filter.'}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {accounts.length === 0
                ? 'Tambahkan akun baru atau impor data dari localStorage melalui menu Pengaturan.'
                : 'Ubah kata kunci filter atau tambahkan catatan akun baru.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                  <th className="px-4 py-3">Akun & Email</th>
                  <th className="px-4 py-3">Provider</th>
                  <th className="px-4 py-3">Paket</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Hitung Mundur / Estimasi Reset</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {paginatedAccounts.map((acc) => {
                  const countdown = formatCountdown(acc.estimatedResetAt, nowMs);
                  return (
                    <tr
                      key={acc.id}
                      className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
                    >
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {acc.accountLabel}
                        </div>
                        <div className="font-mono text-xs text-slate-500 dark:text-slate-400">
                          {acc.email}
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-slate-700 dark:text-slate-300">
                        {acc.provider}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-xs text-slate-600 dark:text-slate-400">
                        {acc.subscriptionType}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <AccountStatusLabel status={acc.status} />
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {acc.status === 'ready' ? (
                          <span className="text-xs text-slate-400 dark:text-slate-500">—</span>
                        ) : (
                          <div>
                            <div
                              className={`font-mono text-xs font-semibold tabular-nums ${
                                countdown.expired
                                  ? 'text-amber-700 dark:text-amber-400'
                                  : 'text-slate-900 dark:text-slate-100'
                              }`}
                            >
                              {countdown.expired ? '00:00:00 · Siap Dicek' : countdown.label}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              {formatJakartaDateTime(acc.estimatedResetAt)}
                            </div>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
                          {acc.status === 'ready' ? (
                            <button
                              type="button"
                              onClick={() => onMarkLimited(acc.id)}
                              className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300 dark:hover:bg-red-950/70"
                            >
                              <Clock className="h-3 w-3" />
                              <span>Tandai Terbatas</span>
                            </button>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => onConfirmReset(acc.id)}
                                className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-950/70"
                              >
                                <RotateCcw className="h-3 w-3" />
                                <span>Konfirmasi Reset</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => openAdjustModal(acc)}
                                title="Sesuaikan estimasi waktu reset"
                                aria-label={`Sesuaikan waktu reset ${acc.accountLabel}`}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                              >
                                <SlidersHorizontal className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}

                          <button
                            type="button"
                            onClick={() => setDetailAccount(acc)}
                            title="Lihat detail & riwayat"
                            aria-label={`Lihat detail ${acc.accountLabel}`}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(acc)}
                            title="Edit akun"
                            aria-label={`Edit ${acc.accountLabel}`}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRequestDelete(acc)}
                            title="Hapus akun"
                            aria-label={`Hapus ${acc.accountLabel}`}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 text-red-600 hover:bg-red-50 dark:border-slate-700 dark:text-red-400 dark:hover:bg-red-950/40"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        <div className="flex flex-col gap-3 border-t border-slate-200 px-4 py-3 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <span>Baris per halaman:</span>
            <select
              aria-label="Jumlah baris per halaman"
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
              className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value={15}>15</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </div>

          <div className="flex items-center gap-2 tabular-nums">
            <span>
              Halaman {safePage} dari {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="rounded-md border border-slate-200 px-2.5 py-1 font-medium text-slate-700 disabled:opacity-40 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Sebelumnya
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-md border border-slate-200 px-2.5 py-1 font-medium text-slate-700 disabled:opacity-40 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Berikutnya
            </button>
          </div>
        </div>
      </div>

      {/* Add / Edit Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingAccount ? 'Edit Catatan Akun AI' : 'Tambah Akun AI Baru'}
        subtitle="Jangan pernah memasukkan kata sandi, cookie, atau token autentikasi."
      >
        <form onSubmit={handleSubmitForm} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Provider AI
              </label>
              <select
                value={provider}
                onChange={(e) => setProvider(e.target.value as AIProvider)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {PROVIDERS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Jenis Langganan
              </label>
              <select
                value={subscriptionType}
                onChange={(e) => setSubscriptionType(e.target.value as SubscriptionType)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {SUBSCRIPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Label Akun
            </label>
            <input
              type="text"
              value={accountLabel}
              onChange={(e) => setAccountLabel(e.target.value)}
              placeholder="Contoh: Claude Node 15 — Riset Naskah"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Email Akun
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@domain.id"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Status Saat Ini
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as AccountStatus)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="ready">Siap Digunakan</option>
              <option value="limited">Terbatas</option>
              <option value="waiting_reset">Menunggu Reset</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Catatan Penggunaan (Opsional)
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Catatan peruntukan akun, batas kuota, atau proyek terkait..."
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700"
            >
              {editingAccount ? 'Simpan Perubahan' : 'Simpan Akun'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Detail & Usage History Modal */}
      <Modal
        open={Boolean(detailAccount)}
        onClose={() => setDetailAccount(null)}
        title={detailAccount?.accountLabel ?? 'Detail Akun'}
        subtitle={
          detailAccount
            ? `${detailAccount.provider} · ${detailAccount.subscriptionType} · ${detailAccount.email}`
            : ''
        }
      >
        {detailAccount && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-800/50">
              <div>
                <span className="text-slate-500 dark:text-slate-400">Status Saat Ini</span>
                <div className="mt-1">
                  <AccountStatusLabel status={detailAccount.status} />
                </div>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400">Estimasi Reset</span>
                <div className="mt-1 font-mono text-slate-900 dark:text-slate-100">
                  {formatJakartaDateTime(detailAccount.estimatedResetAt)}
                </div>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400">Terakhir Terbatas</span>
                <div className="mt-1 font-mono text-slate-900 dark:text-slate-100">
                  {formatJakartaDateTime(detailAccount.limitedAt)}
                </div>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400">Catatan</span>
                <div className="mt-1 text-slate-700 dark:text-slate-300">
                  {detailAccount.notes || 'Tidak ada catatan.'}
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Riwayat Penggunaan & Status
              </h3>
              <div className="mt-2 max-h-64 overflow-y-auto divide-y divide-slate-200 rounded-lg border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                {detailAccount.usageHistory.length === 0 ? (
                  <p className="px-4 py-3 text-xs text-slate-500">Belum ada riwayat.</p>
                ) : (
                  detailAccount.usageHistory.map((entry) => (
                    <div key={entry.id} className="px-4 py-2.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          {entry.note}
                        </span>
                        <span className="font-mono text-[11px] text-slate-400 whitespace-nowrap">
                          {formatJakartaDateTime(entry.timestamp)}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Manual Reset Time Adjustment Modal */}
      <Modal
        open={Boolean(adjustAccount)}
        onClose={() => setAdjustAccount(null)}
        title="Sesuaikan Estimasi Waktu Reset"
        subtitle={
          adjustAccount
            ? `Atur ulang waktu perkiraan kuota pulih untuk ${adjustAccount.accountLabel} (WIB).`
            : ''
        }
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleSaveAdjust} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Estimasi Waktu Reset (Asia/Jakarta — WIB)
            </label>
            <input
              type="datetime-local"
              value={adjustDateTimeInput}
              onChange={(e) => setAdjustDateTimeInput(e.target.value)}
              required
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setAdjustAccount(null)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700"
            >
              Simpan Waktu Reset
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Konfirmasi Hapus Akun AI"
        subtitle="Tindakan ini akan menghapus catatan akun dari Cloud Firestore secara permanen."
        maxWidthClass="max-w-md"
      >
        {deleteTarget && (
          <div className="space-y-4">
            <p className="text-sm text-slate-700 dark:text-slate-300">
              Apakah Anda yakin ingin menghapus akun{' '}
              <strong className="text-slate-900 dark:text-slate-100">
                {deleteTarget.accountLabel}
              </strong>{' '}
              ({deleteTarget.provider} · <span className="font-mono">{deleteTarget.email}</span>)?
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="rounded-lg bg-red-600 px-4 py-2 text-xs font-medium text-white hover:bg-red-700"
              >
                Ya, Hapus Akun
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
