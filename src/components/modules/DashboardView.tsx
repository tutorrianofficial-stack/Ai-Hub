import React, { useEffect, useState } from 'react';
import { ArrowRight, Check, Info } from 'lucide-react';
import {
  AIAccount,
  ActivityLog,
  NavModule,
  ReminderItem,
  VideoProject,
} from '../../types/hub';
import {
  formatCountdown,
  formatJakartaDateTime,
} from '../../utils/datetime';
import { AccountStatusLabel, ProductionStageLabel } from '../common/StatusIndicator';

interface DashboardViewProps {
  accounts: AIAccount[];
  projects: VideoProject[];
  reminders: ReminderItem[];
  activities: ActivityLog[];
  legacyLocalCounts: { accounts: number; skills: number } | null;
  onNavigate: (module: NavModule) => void;
  onConfirmReset: (accountId: string) => void;
  onToggleReminder: (reminderId: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  accounts,
  projects,
  reminders,
  activities,
  legacyLocalCounts,
  onNavigate,
  onConfirmReset,
  onToggleReminder,
}) => {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const totalAccounts = accounts.length;
  const readyAccounts = accounts.filter((a) => a.status === 'ready').length;
  const limitedAccounts = accounts.filter((a) => a.status === 'limited').length;
  const waitingAccounts = accounts.filter(
    (a) =>
      a.status === 'waiting_reset' ||
      (a.status === 'limited' &&
        Boolean(a.estimatedResetAt) &&
        new Date(a.estimatedResetAt!).getTime() <= nowMs)
  ).length;
  const totalProjects = projects.length;

  const attentionAccounts = accounts
    .filter((a) => a.status === 'limited' || a.status === 'waiting_reset')
    .sort((a, b) => {
      const ta = a.estimatedResetAt ? new Date(a.estimatedResetAt).getTime() : 0;
      const tb = b.estimatedResetAt ? new Date(b.estimatedResetAt).getTime() : 0;
      return ta - tb;
    });

  const upcomingReminders = [...reminders]
    .filter((r) => !r.completed)
    .sort((a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime())
    .slice(0, 5);

  const recentProjects = [...projects]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 4);

  const recentActivities = activities.slice(0, 6);

  const kpis = [
    {
      label: 'Total Akun AI',
      value: totalAccounts,
      note: 'Tersimpan di Firestore',
      accent: 'text-slate-900 dark:text-slate-100',
    },
    {
      label: 'Siap Digunakan',
      value: readyAccounts,
      note: 'Kuota sesi tersedia',
      accent: 'text-emerald-700 dark:text-emerald-400',
    },
    {
      label: 'Sedang Terbatas',
      value: limitedAccounts,
      note: 'Hitung mundur 5 jam',
      accent: 'text-red-700 dark:text-red-400',
    },
    {
      label: 'Siap Dicek / Reset',
      value: waitingAccounts,
      note: 'Perlu konfirmasi manual',
      accent: 'text-amber-700 dark:text-amber-400',
    },
    {
      label: 'Total Proyek Video',
      value: totalProjects,
      note: 'Ide hingga terbit',
      accent: 'text-indigo-700 dark:text-indigo-400',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Ringkasan Ruang Kerja
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Pantau ketersediaan akun AI, jadwal reset kuota, dan progres produksi video secara real-time.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('accounts')}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-indigo-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <span>Kelola Akun AI</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('studio')}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-indigo-600 whitespace-nowrap"
          >
            <span>Buka Studio Video</span>
          </button>
        </div>
      </div>

      {/* Legacy localStorage Migration Prompt */}
      {legacyLocalCounts && (legacyLocalCounts.accounts > 0 || legacyLocalCounts.skills > 0) && (
        <div className="flex flex-col gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-xs text-slate-700 sm:flex-row sm:items-center sm:justify-between dark:border-indigo-900/60 dark:bg-indigo-950/30 dark:text-slate-200">
          <div className="flex items-start gap-2.5 sm:items-center">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600 sm:mt-0 dark:text-indigo-400" />
            <span>
              <strong>Data Lokal Ditemukan:</strong> Tersedia {legacyLocalCounts.accounts} akun AI dan {legacyLocalCounts.skills} skill di <code className="font-mono">localStorage</code> yang dapat diimpor sekali jalan ke Cloud Firestore tanpa menghapus data lokal.
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="inline-flex items-center gap-1 font-medium text-indigo-700 hover:underline dark:text-indigo-300 whitespace-nowrap shrink-0"
          >
            <span>Buka Alat Migrasi</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* 5-Column KPI Strip */}
      <section aria-label="Ringkasan Metrik Utama" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {kpis.map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
          >
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{item.label}</p>
            <p className={`mt-2 font-mono text-2xl font-semibold tabular-nums ${item.accent}`}>
              {item.value}
            </p>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{item.note}</p>
          </div>
        ))}
      </section>

      {/* Main 2-Column Dashboard Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left 7 cols */}
        <div className="space-y-6 lg:col-span-7">
          {/* Limited / Waiting Reset Accounts */}
          <section className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Akun Terbatas & Menunggu Reset
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Hitung mundur langsung menuju estimasi waktu reset (WIB).
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('accounts')}
                className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400 whitespace-nowrap"
              >
                Lihat Semua
              </button>
            </div>

            {attentionAccounts.length === 0 ? (
              <div className="px-5 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                Seluruh akun AI saat ini berstatus Siap Digunakan.
              </div>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {attentionAccounts.slice(0, 6).map((acc) => {
                  const countdown = formatCountdown(acc.estimatedResetAt, nowMs);
                  return (
                    <div
                      key={acc.id}
                      className="flex flex-col gap-3 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                            {acc.accountLabel}
                          </span>
                          <span className="text-xs text-slate-400" aria-hidden="true">·</span>
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            {acc.provider} · {acc.subscriptionType}
                          </span>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                          <AccountStatusLabel status={acc.status} />
                          <span className="text-xs text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            Estimasi reset: {formatJakartaDateTime(acc.estimatedResetAt)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3 sm:justify-end shrink-0">
                        <span
                          className={`font-mono text-sm font-semibold tabular-nums ${
                            countdown.expired
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {countdown.expired ? 'Siap Dicek' : countdown.label}
                        </span>
                        <button
                          type="button"
                          onClick={() => onConfirmReset(acc.id)}
                          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
                        >
                          Konfirmasi Reset
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Upcoming Reminders */}
          <section className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Pengingat Mendatang
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Jadwal reset akun dan tenggat produksi terdekat.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('calendar')}
                className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400 whitespace-nowrap"
              >
                Buka Kalender
              </button>
            </div>

            {upcomingReminders.length === 0 ? (
              <div className="px-5 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                Belum ada pengingat aktif. Tambahkan jadwal baru di Kalender & Pengingat.
              </div>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {upcomingReminders.map((rem) => (
                  <div
                    key={rem.id}
                    className="flex items-start justify-between gap-4 px-5 py-3.5"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {rem.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {formatJakartaDateTime(rem.dateTime)}
                        {rem.notes ? ` · ${rem.notes}` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleReminder(rem.id)}
                      aria-label={`Tandai selesai: ${rem.title}`}
                      className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Selesai</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right 5 cols */}
        <div className="space-y-6 lg:col-span-5">
          {/* Active Video Projects */}
          <section className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Proyek Video Terbaru
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Status lintas platform dan rasio aspek.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('tracker')}
                className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400 whitespace-nowrap"
              >
                Pelacak
              </button>
            </div>
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {recentProjects.map((proj) => (
                <div key={proj.id} className="px-5 py-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {proj.title}
                    </p>
                    <ProductionStageLabel stage={proj.status} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {proj.platform} · {proj.aspectRatio} · {proj.duration} · {proj.style}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Recent Activities */}
          <section className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Aktivitas Terbaru
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Catatan perubahan lokal terbaru di ruang kerja Anda.
              </p>
            </div>
            {recentActivities.length === 0 ? (
              <div className="px-5 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                Belum ada aktivitas tercatat.
              </div>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {recentActivities.map((act) => (
                  <div key={act.id} className="px-5 py-3">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-slate-700 dark:text-slate-200">
                        {act.module} · {act.action}
                      </span>
                      <span className="font-mono text-[11px] tabular-nums text-slate-400 dark:text-slate-500 whitespace-nowrap">
                        {formatJakartaDateTime(act.timestamp)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{act.detail}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
