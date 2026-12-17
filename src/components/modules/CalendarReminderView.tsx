import React, { useMemo, useState } from 'react';
import { Bell, Calendar, Check, Plus, Trash2 } from 'lucide-react';
import { AIAccount, ReminderItem, ReminderType, VideoProject } from '../../types/hub';
import {
  formatJakartaDate,
  formatJakartaDateTime,
  formatJakartaTime,
  fromJakartaInputDateTime,
  toJakartaInputDateTime,
} from '../../utils/datetime';
import { Modal } from '../common/Modal';

interface CalendarReminderViewProps {
  accounts: AIAccount[];
  projects: VideoProject[];
  reminders: ReminderItem[];
  onCreateReminder: (payload: Omit<ReminderItem, 'id'>) => void;
  onToggleReminder: (id: string) => void;
  onDeleteReminder: (id: string) => void;
}

export const CalendarReminderView: React.FC<CalendarReminderViewProps> = ({
  accounts,
  projects,
  reminders,
  onCreateReminder,
  onToggleReminder,
  onDeleteReminder,
}) => {
  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [dateTimeInput, setDateTimeInput] = useState(() =>
    toJakartaInputDateTime(new Date(Date.now() + 2 * 3600 * 1000).toISOString())
  );
  const [type, setType] = useState<ReminderType>('production');
  const [notes, setNotes] = useState('');
  const [permissionState, setPermissionState] = useState<string>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  });

  const resetSchedule = useMemo(() => {
    return accounts
      .filter((a) => (a.status === 'limited' || a.status === 'waiting_reset') && a.estimatedResetAt)
      .sort(
        (a, b) =>
          new Date(a.estimatedResetAt!).getTime() - new Date(b.estimatedResetAt!).getTime()
      );
  }, [accounts]);

  const productionSchedules = useMemo(() => {
    return projects
      .filter((p) => Boolean(p.scheduledDate))
      .sort(
        (a, b) =>
          new Date(a.scheduledDate!).getTime() - new Date(b.scheduledDate!).getTime()
      );
  }, [projects]);

  const sortedReminders = useMemo(() => {
    return [...reminders].sort(
      (a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime()
    );
  }, [reminders]);

  const handleRequestNotification = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPermissionState('unsupported');
      return;
    }
    try {
      const result = await Notification.requestPermission();
      setPermissionState(result);
    } catch {
      setPermissionState('denied');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const iso = fromJakartaInputDateTime(dateTimeInput) ?? new Date().toISOString();
    onCreateReminder({
      title: title.trim(),
      dateTime: iso,
      type,
      notes: notes.trim(),
      completed: false,
    });
    setTitle('');
    setNotes('');
    setFormOpen(false);
  };

  const reminderTypeLabel: Record<ReminderType, string> = {
    reset: 'Reset Akun AI',
    production: 'Produksi Konten',
    publish: 'Jadwal Publikasi',
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Kalender & Pengingat
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Pantau estimasi reset akun AI dan jadwal produksi konten dalam zona waktu Asia/Jakarta (WIB).
          </p>
        </div>
        <button
          type="button"
          onClick={() => setFormOpen(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-indigo-700 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Tambah Pengingat</span>
        </button>
      </div>

      {/* Future Integration Architecture Cards (Honest Status) */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-start gap-3">
            <Calendar className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600 dark:text-indigo-400" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Integrasi Google Calendar
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Status saat ini: <strong>Belum Terhubung</strong>. Modul ini disiapkan untuk sinkronisasi OAuth Google Calendar pada fase berikutnya agar jadwal tayang dan estimasi reset tersinkron otomatis.
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <Bell className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Notifikasi Browser
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  Status izin:{' '}
                  <strong>
                    {permissionState === 'granted'
                      ? 'Izin Diberikan (Penjadwalan latar belakang menunggu Service Worker)'
                      : permissionState === 'denied'
                        ? 'Ditolak oleh Browser'
                        : permissionState === 'unsupported'
                          ? 'Tidak Didukung Perangkat Ini'
                          : 'Belum Diaktifkan'}
                  </strong>
                  . Pengingat belum mengirim notifikasi push otomatis sebelum izin dan integrasi aktif.
                </p>
              </div>
            </div>
            {permissionState === 'default' && (
              <button
                type="button"
                onClick={handleRequestNotification}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                Minta Izin
              </button>
            )}
          </div>
        </section>
      </div>

      {/* Main Schedule Columns */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Manual Reminders */}
        <section className="rounded-xl border border-slate-200 bg-white lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Daftar Pengingat & Jadwal Produksi
            </h2>
          </div>

          {sortedReminders.length === 0 ? (
            <div className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              Belum ada pengingat yang dibuat.
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {sortedReminders.map((rem) => (
                <div
                  key={rem.id}
                  className="flex items-start justify-between gap-4 px-5 py-3.5"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400">
                      <span>{reminderTypeLabel[rem.type]}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{formatJakartaDateTime(rem.dateTime)}</span>
                    </div>
                    <p
                      className={`mt-1 text-sm font-medium ${
                        rem.completed
                          ? 'line-through text-slate-400 dark:text-slate-500'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {rem.title}
                    </p>
                    {rem.notes && (
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {rem.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleReminder(rem.id)}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium ${
                        rem.completed
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300'
                          : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>{rem.completed ? 'Selesai' : 'Tandai'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteReminder(rem.id)}
                      aria-label={`Hapus pengingat ${rem.title}`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Automatic Account Reset & Project Target Dates */}
        <div className="space-y-6 lg:col-span-5">
          <section className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Estimasi Reset Akun AI
              </h2>
            </div>
            {resetSchedule.length === 0 ? (
              <div className="px-5 py-6 text-xs text-slate-500 dark:text-slate-400">
                Tidak ada jadwal reset tertunda.
              </div>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {resetSchedule.slice(0, 6).map((acc) => (
                  <div key={acc.id} className="flex items-center justify-between gap-3 px-5 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                        {acc.accountLabel}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{acc.provider}</p>
                    </div>
                    <div className="text-right font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300 shrink-0">
                      <div>{formatJakartaTime(acc.estimatedResetAt)}</div>
                      <div className="text-[11px] text-slate-400">
                        {formatJakartaDate(acc.estimatedResetAt)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Target Jadwal Proyek Video
              </h2>
            </div>
            {productionSchedules.length === 0 ? (
              <div className="px-5 py-6 text-xs text-slate-500 dark:text-slate-400">
                Belum ada proyek dengan tanggal target.
              </div>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {productionSchedules.map((proj) => (
                  <div key={proj.id} className="px-5 py-3">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {proj.title}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {proj.status} · {formatJakartaDateTime(proj.scheduledDate)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Add Reminder Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title="Tambah Pengingat Baru"
        subtitle="Semua waktu menggunakan zona waktu Asia/Jakarta (WIB)."
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Judul Pengingat
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              placeholder="Contoh: Cek kuota Claude Node 07"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Jenis
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as ReminderType)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="production">Produksi Konten</option>
                <option value="reset">Reset Akun AI</option>
                <option value="publish">Jadwal Publikasi</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Waktu (WIB)
              </label>
              <input
                type="datetime-local"
                value={dateTimeInput}
                onChange={(e) => setDateTimeInput(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Catatan (Opsional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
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
              Simpan Pengingat
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
