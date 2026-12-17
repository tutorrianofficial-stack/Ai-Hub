import React, { useRef, useState } from 'react';
import {
  ArrowRightLeft,
  Database,
  Download,
  LogOut,
  Moon,
  ShieldCheck,
  Sun,
  Upload,
} from 'lucide-react';
import { HubDatabase, HubSettings } from '../../types/hub';
import { MigrationSummary } from '../../services/firestoreRepository';
import {
  FirebaseIntegrationStatus,
  validateBackupPayload,
} from '../../services/storageAdapter';
import { Modal } from '../common/Modal';

interface SettingsViewProps {
  settings: HubSettings;
  database: HubDatabase;
  firebaseStatus: FirebaseIntegrationStatus;
  userUid: string;
  userEmail: string;
  legacyLocalDb: HubDatabase | null;
  onUpdateSettings: (partial: Partial<HubSettings>) => Promise<void> | void;
  onRestoreBackup: (restored: HubDatabase) => Promise<void>;
  onMigrateLocalData: (includeSecondary: boolean) => Promise<MigrationSummary>;
  onSignOut: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  database,
  firebaseStatus,
  userUid,
  userEmail,
  legacyLocalDb,
  onUpdateSettings,
  onRestoreBackup,
  onMigrateLocalData,
  onSignOut,
}) => {
  const [creatorName, setCreatorName] = useState(settings.creatorName);
  const [workspaceLabel, setWorkspaceLabel] = useState(settings.workspaceLabel);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // Migration state
  const [migrateConfirmOpen, setMigrateConfirmOpen] = useState(false);
  const [includeSecondary, setIncludeSecondary] = useState(true);
  const [migrating, setMigrating] = useState(false);

  // Restore confirmation state
  const [pendingRestore, setPendingRestore] = useState<HubDatabase | null>(null);
  const [restoring, setRestoring] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await onUpdateSettings({
        creatorName: creatorName.trim() || 'Kreator Studio',
        workspaceLabel: workspaceLabel.trim() || 'Ruang Kerja Utama',
      });
      setFeedback({ type: 'success', text: 'Profil ruang kerja berhasil disimpan ke Cloud Firestore.' });
    } catch {
      setFeedback({ type: 'error', text: 'Gagal menyimpan profil ke Cloud Firestore.' });
    }
  };

  const handleExportBackup = () => {
    const json = JSON.stringify(database, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ai-creator-hub-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setFeedback({ type: 'success', text: 'Berkas cadangan JSON berhasil diunduh.' });
  };

  const handleImportFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!validateBackupPayload(parsed)) {
        setFeedback({
          type: 'error',
          text: 'Struktur berkas JSON tidak valid untuk AI Creator Hub.',
        });
        return;
      }
      setPendingRestore(parsed);
    } catch {
      setFeedback({ type: 'error', text: 'Gagal membaca berkas JSON cadangan.' });
    } finally {
      e.target.value = '';
    }
  };

  const handleConfirmRestore = async () => {
    if (!pendingRestore) return;
    setRestoring(true);
    try {
      await onRestoreBackup(pendingRestore);
      setCreatorName(pendingRestore.settings.creatorName);
      setWorkspaceLabel(pendingRestore.settings.workspaceLabel);
      setPendingRestore(null);
      setFeedback({
        type: 'success',
        text: 'Data dari berkas JSON berhasil dipulihkan ke Cloud Firestore tanpa duplikasi.',
      });
    } catch {
      setFeedback({ type: 'error', text: 'Gagal memulihkan cadangan ke Cloud Firestore.' });
    } finally {
      setRestoring(false);
    }
  };

  const handleConfirmMigration = async () => {
    setMigrating(true);
    try {
      const result = await onMigrateLocalData(includeSecondary);
      setMigrateConfirmOpen(false);
      setFeedback({
        type: 'success',
        text: `Migrasi selesai: ${result.accountsAdded} akun AI, ${result.skillsAdded} skill, ${result.projectsAdded} proyek, ${result.scenesAdded} adegan, ${result.remindersAdded} pengingat, dan ${result.assetsAdded} aset ditambahkan (${result.skippedDuplicates} duplikat dilewati). Data localStorage tetap dipertahankan.`,
      });
    } catch {
      setFeedback({
        type: 'error',
        text: 'Terjadi kesalahan saat memigrasikan data localStorage ke Cloud Firestore.',
      });
    } finally {
      setMigrating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Pengaturan
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Kelola tema, sesi pemilik akun Google, migrasi data dari localStorage, dan cadangan Cloud Firestore.
        </p>
      </div>

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-medium leading-relaxed ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300'
              : 'border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Theme & Regional & Profile */}
        <section className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Tampilan & Lokalisasi
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Preferensi tema tersimpan di browser dan profil ruang kerja di Cloud Firestore.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onUpdateSettings({ theme: 'light' })}
              className={`flex items-center justify-center gap-2 rounded-lg border px-4 py-3 text-xs font-medium transition-colors ${
                settings.theme === 'light'
                  ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300'
                  : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <Sun className="h-4 w-4" />
              <span>Mode Terang</span>
            </button>

            <button
              type="button"
              onClick={() => onUpdateSettings({ theme: 'dark' })}
              className={`flex items-center justify-center gap-2 rounded-lg border px-4 py-3 text-xs font-medium transition-colors ${
                settings.theme === 'dark'
                  ? 'border-indigo-500 bg-indigo-950/50 text-indigo-300'
                  : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <Moon className="h-4 w-4" />
              <span>Mode Gelap</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-800/50">
            <div>
              <span className="text-slate-500 dark:text-slate-400">Bahasa / Lokal</span>
              <p className="mt-1 font-medium text-slate-900 dark:text-slate-100">
                Indonesia (id-ID)
              </p>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400">Zona Waktu</span>
              <p className="mt-1 font-mono font-medium text-slate-900 dark:text-slate-100">
                Asia/Jakarta (WIB / UTC+7)
              </p>
            </div>
          </div>

          <form
            onSubmit={handleSaveProfile}
            className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800"
          >
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Nama Kreator
              </label>
              <input
                type="text"
                value={creatorName}
                onChange={(e) => setCreatorName(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Label Ruang Kerja
              </label>
              <input
                type="text"
                value={workspaceLabel}
                onChange={(e) => setWorkspaceLabel(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700"
            >
              Simpan Profil
            </button>
          </form>
        </section>

        {/* Right Column: Auth, Migration, Backup */}
        <div className="space-y-6">
          {/* Firebase Auth & Firestore Status */}
          <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <Database className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600 dark:text-indigo-400" />
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Firebase Authentication & Cloud Firestore
                  </h2>
                  <p className="mt-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    {firebaseStatus.modeLabel}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300 whitespace-nowrap shrink-0"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Keluar</span>
              </button>
            </div>

            <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-800/50">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 dark:text-slate-400">Email Pemilik</span>
                <span className="font-medium text-slate-900 dark:text-slate-100 truncate">
                  {userEmail}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 dark:text-slate-400">UID Pemilik</span>
                <span className="font-mono text-[11px] text-slate-700 dark:text-slate-300 truncate">
                  {userUid}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 dark:text-slate-400">Proyek Firebase</span>
                <span className="font-mono text-[11px] text-slate-700 dark:text-slate-300">
                  {firebaseStatus.projectId}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-2 text-xs text-slate-500 dark:text-slate-400">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>
                Seluruh koleksi (<code className="font-mono">users/{userUid}/...</code>) dilindungi aturan keamanan Cloud Firestore privat per UID pemilik.
              </span>
            </div>
          </section>

          {/* One-Time Data Migration Tool */}
          <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start gap-3">
              <ArrowRightLeft className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600 dark:text-indigo-400" />
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Alat Migrasi Data Lokal (localStorage → Firestore)
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  Impor akun AI, Claude Skills, dan data ruang kerja yang tersimpan di <code className="font-mono">localStorage</code> browser ini ke Cloud Firestore tanpa duplikasi. Data lokal tidak akan dihapus otomatis.
                </p>
              </div>
            </div>

            {legacyLocalDb ? (
              <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-800/50">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Akun AI Lokal</span>
                    <p className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {legacyLocalDb.accounts.length}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Skill Lokal</span>
                    <p className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {legacyLocalDb.skills.length}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Proyek & Lainnya</span>
                    <p className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {legacyLocalDb.projects.length +
                        legacyLocalDb.reminders.length +
                        legacyLocalDb.assets.length}
                    </p>
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={includeSecondary}
                    onChange={(e) => setIncludeSecondary(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>
                    Sertakan Proyek Video, Storyboard, Pengingat, dan Pustaka Aset
                  </span>
                </label>

                <button
                  type="button"
                  onClick={() => setMigrateConfirmOpen(true)}
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700"
                >
                  <ArrowRightLeft className="h-3.5 w-3.5" />
                  <span>Migrasikan ke Cloud Firestore</span>
                </button>
              </div>
            ) : (
              <p className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                Tidak ada data lama yang terdeteksi di <code className="font-mono">localStorage</code> browser ini.
              </p>
            )}
          </section>

          {/* Backup & Restore */}
          <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Cadangan & Pemulihan Data (Backup & Restore)
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Ekspor seluruh data Cloud Firestore ke berkas JSON atau pulihkan cadangan JSON secara aman.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleExportBackup}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Ekspor JSON</span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                onChange={handleImportFileSelect}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Pulihkan JSON</span>
              </button>
            </div>
          </section>
        </div>
      </div>

      {/* Confirm Migration Modal */}
      <Modal
        open={migrateConfirmOpen}
        onClose={() => !migrating && setMigrateConfirmOpen(false)}
        title="Konfirmasi Migrasi Data ke Cloud Firestore"
        subtitle="Pastikan Anda ingin menyalin catatan dari localStorage ke akun Google aktif."
        maxWidthClass="max-w-md"
      >
        {legacyLocalDb && (
          <div className="space-y-4">
            <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              Sistem akan mengimpor hingga{' '}
              <strong>{legacyLocalDb.accounts.length} akun AI</strong> dan{' '}
              <strong>{legacyLocalDb.skills.length} skill</strong>
              {includeSecondary
                ? ` beserta ${legacyLocalDb.projects.length} proyek video, ${legacyLocalDb.scenes.length} adegan storyboard, ${legacyLocalDb.reminders.length} pengingat, dan ${legacyLocalDb.assets.length} aset`
                : ''}{' '}
              ke koleksi privat <code className="font-mono text-xs">users/{userUid}</code>.
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Catatan yang sudah ada akan dilewati untuk mencegah duplikasi, dan data di <code className="font-mono">localStorage</code> tidak akan dihapus.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={migrating}
                onClick={() => setMigrateConfirmOpen(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={migrating}
                onClick={handleConfirmMigration}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {migrating ? 'Memigrasikan...' : 'Ya, Mulai Migrasi'}
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Confirm Restore JSON Modal */}
      <Modal
        open={Boolean(pendingRestore)}
        onClose={() => !restoring && setPendingRestore(null)}
        title="Konfirmasi Pemulihan Berkas JSON"
        maxWidthClass="max-w-md"
      >
        {pendingRestore && (
          <div className="space-y-4">
            <p className="text-sm text-slate-700 dark:text-slate-300">
              Berkas cadangan berisi <strong>{pendingRestore.accounts.length} akun AI</strong>,{' '}
              <strong>{pendingRestore.skills.length} skill</strong>, dan{' '}
              <strong>{pendingRestore.projects.length} proyek video</strong>. Data baru akan ditambahkan ke Cloud Firestore tanpa menimpa duplikat.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={restoring}
                onClick={() => setPendingRestore(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={restoring}
                onClick={handleConfirmRestore}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {restoring ? 'Memulihkan...' : 'Pulihkan ke Firestore'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
