import { useCallback, useEffect, useMemo, useState } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import { LoginGate } from './components/auth/LoginGate';
import { ToastContainer, ToastMessage } from './components/common/Toast';
import { WorkspaceShell } from './components/layout/WorkspaceShell';
import { AccountManagerView } from './components/modules/AccountManagerView';
import { AssetLibraryView } from './components/modules/AssetLibraryView';
import { CalendarReminderView } from './components/modules/CalendarReminderView';
import { DashboardView } from './components/modules/DashboardView';
import { ProductionTrackerView } from './components/modules/ProductionTrackerView';
import { SettingsView } from './components/modules/SettingsView';
import { SkillManagerView } from './components/modules/SkillManagerView';
import { StoryboardView } from './components/modules/StoryboardView';
import { VideoStudioView } from './components/modules/VideoStudioView';
import {
  auth,
  formatFirebaseErrorIndonesian,
  signOutFirebase,
  testConnection,
} from './services/firebase';
import {
  MigrationSummary,
  changeProjectStageDoc,
  createAccountDoc,
  createAssetDoc,
  createProjectDoc,
  createReminderDoc,
  createSceneDoc,
  createSkillDoc,
  deleteAccountDoc,
  deleteAssetDoc,
  deleteProjectDoc,
  deleteReminderDoc,
  deleteSceneDoc,
  deleteSkillDoc,
  ensureWorkspaceSettings,
  logUserActivity,
  migrateLocalDataToFirestore,
  saveWorkspaceSettings,
  subscribeUserCollections,
  toggleReminderDoc,
  updateAccountDoc,
  updateProjectDoc,
  updateSceneDoc,
  updateSkillDoc,
} from './services/firestoreRepository';
import {
  getFirebaseIntegrationStatus,
  loadThemePreference,
  persistThemePreference,
  readLegacyLocalDatabase,
  setRegisteredOwnerUid,
} from './services/storageAdapter';
import {
  AIAccount,
  ActivityLog,
  AssetItem,
  HubDatabase,
  HubSettings,
  NavModule,
  ProductionStage,
  ReminderItem,
  SkillRecord,
  StoryboardScene,
  VideoProject,
} from './types/hub';

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadThemePreference());
  const [activeModule, setActiveModule] = useState<NavModule>('dashboard');

  const [accounts, setAccounts] = useState<AIAccount[]>([]);
  const [skills, setSkills] = useState<SkillRecord[]>([]);
  const [projects, setProjects] = useState<VideoProject[]>([]);
  const [scenes, setScenes] = useState<StoryboardScene[]>([]);
  const [reminders, setReminders] = useState<ReminderItem[]>([]);
  const [assets, setAssets] = useState<AssetItem[]>([]);
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [settings, setSettings] = useState<HubSettings>({
    theme: loadThemePreference(),
    locale: 'id-ID',
    timezone: 'Asia/Jakarta',
    creatorName: 'Kreator Studio',
    workspaceLabel: 'Ruang Kerja Utama',
    googleCalendarPlanned: false,
  });

  const [selectedStoryboardProjectId, setSelectedStoryboardProjectId] = useState<string>('');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const firebaseStatus = getFirebaseIntegrationStatus();
  const legacyLocalDb = useMemo(() => readLegacyLocalDatabase(), []);

  const pushToast = useCallback((type: 'success' | 'error', message: string) => {
    const id = uid('toast');
    setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Sync theme to DOM & localStorage
  useEffect(() => {
    persistThemePreference(theme);
  }, [theme]);

  // Startup connection check & Firebase Auth listener
  useEffect(() => {
    testConnection().then((ok) => {
      if (!ok) {
        pushToast('error', 'Koneksi awal ke Cloud Firestore terdeteksi offline.');
      }
    });

    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (firebaseUser) {
        setRegisteredOwnerUid(firebaseUser.uid);
      }
    });
    return () => unsub();
  }, [pushToast]);

  // Subscribe to owner-scoped Firestore collections when authenticated
  useEffect(() => {
    if (!authReady || !user) {
      setAccounts([]);
      setSkills([]);
      setProjects([]);
      setScenes([]);
      setReminders([]);
      setAssets([]);
      setActivities([]);
      return;
    }

    const defaultSettings: HubSettings = {
      theme: loadThemePreference(),
      locale: 'id-ID',
      timezone: 'Asia/Jakarta',
      creatorName: user.displayName || 'Kreator Studio',
      workspaceLabel: 'Ruang Kerja Utama',
      googleCalendarPlanned: false,
    };

    ensureWorkspaceSettings(user.uid, defaultSettings).catch((err) => {
      pushToast('error', formatFirebaseErrorIndonesian(err));
    });

    const unsub = subscribeUserCollections(user.uid, {
      onAccounts: setAccounts,
      onSkills: setSkills,
      onProjects: setProjects,
      onScenes: setScenes,
      onReminders: setReminders,
      onAssets: setAssets,
      onActivities: setActivities,
      onSettings: (remoteSettings) => {
        if (remoteSettings) {
          setSettings(remoteSettings);
          setTheme(remoteSettings.theme);
        }
      },
      onError: (err) => {
        pushToast('error', formatFirebaseErrorIndonesian(err));
      },
    });

    return () => unsub();
  }, [authReady, user, pushToast]);

  // Keep storyboard selection valid when projects load
  useEffect(() => {
    if (projects.length > 0 && !projects.some((p) => p.id === selectedStoryboardProjectId)) {
      setSelectedStoryboardProjectId(projects[0].id);
    }
  }, [projects, selectedStoryboardProjectId]);

  const handleToggleTheme = async () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    setSettings((prev) => ({ ...prev, theme: nextTheme }));
    if (user) {
      try {
        await saveWorkspaceSettings(user.uid, { ...settings, theme: nextTheme });
      } catch (err) {
        pushToast('error', formatFirebaseErrorIndonesian(err));
      }
    }
  };

  const handleSignOut = async () => {
    try {
      await signOutFirebase();
      pushToast('success', 'Anda telah keluar dari akun Google.');
    } catch (err) {
      pushToast('error', formatFirebaseErrorIndonesian(err));
    }
  };

  // Account Actions (Firestore)
  const handleCreateAccount = async (
    payload: Omit<
      AIAccount,
      'id' | 'createdAt' | 'updatedAt' | 'usageHistory' | 'limitedAt' | 'estimatedResetAt'
    >
  ) => {
    if (!user) return;
    const nowIso = new Date().toISOString();
    const isLimited = payload.status === 'limited';
    const resetIso = isLimited
      ? new Date(Date.now() + 5 * 3600 * 1000).toISOString()
      : null;

    const id = uid('acc');
    try {
      await createAccountDoc(user.uid, {
        ...payload,
        id,
        limitedAt: isLimited ? nowIso : null,
        estimatedResetAt: resetIso,
        usageHistory: [
          {
            id: uid('hist'),
            timestamp: nowIso,
            action: 'created',
            note: 'Akun ditambahkan ke Cloud Firestore.',
          },
        ],
      });
      await logUserActivity(
        user.uid,
        'Manajer Akun AI',
        'Akun ditambahkan',
        `${payload.accountLabel} (${payload.provider}) disimpan ke Cloud Firestore.`
      );
      pushToast('success', `Akun "${payload.accountLabel}" berhasil disimpan.`);
    } catch (err) {
      pushToast('error', formatFirebaseErrorIndonesian(err));
    }
  };

  const handleUpdateAccount = async (id: string, payload: Partial<AIAccount>) => {
    if (!user) return;
    const target = accounts.find((a) => a.id === id);
    if (!target) return;
    const nowIso = new Date().toISOString();
    const nextHistory = [
      {
        id: uid('hist'),
        timestamp: nowIso,
        action: 'edited' as const,
        note: 'Informasi akun diperbarui.',
      },
      ...target.usageHistory,
    ].slice(0, 50);

    try {
      await updateAccountDoc(user.uid, id, {
        ...payload,
        usageHistory: nextHistory,
      });
      await logUserActivity(
        user.uid,
        'Manajer Akun AI',
        'Akun diperbarui',
        `Data ${payload.accountLabel ?? target.accountLabel} diperbarui.`
      );
      pushToast('success', `Perubahan pada "${payload.accountLabel ?? target.accountLabel}" disimpan.`);
    } catch (err) {
      pushToast('error', formatFirebaseErrorIndonesian(err));
    }
  };

  const handleDeleteAccount = async (id: string) => {
    if (!user) return;
    const target = accounts.find((a) => a.id === id);
    try {
      await deleteAccountDoc(user.uid, id);
      if (target) {
        await logUserActivity(
          user.uid,
          'Manajer Akun AI',
          'Akun dihapus',
          `${target.accountLabel} dihapus dari Cloud Firestore.`
        );
      }
      pushToast('success', `Akun "${target?.accountLabel ?? ''}" berhasil dihapus.`);
    } catch (err) {
      pushToast('error', formatFirebaseErrorIndonesian(err));
    }
  };

  const handleMarkLimited = async (id: string) => {
    if (!user) return;
    const target = accounts.find((a) => a.id === id);
    if (!target) return;

    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const resetIso = new Date(nowMs + 5 * 3600 * 1000).toISOString();

    const nextHistory = [
      {
        id: uid('hist'),
        timestamp: nowIso,
        action: 'marked_limited' as const,
        note: 'Ditandai Terbatas. Estimasi reset otomatis +5 jam.',
      },
      ...target.usageHistory,
    ].slice(0, 50);

    try {
      await updateAccountDoc(user.uid, id, {
        status: 'limited',
        limitedAt: nowIso,
        estimatedResetAt: resetIso,
        usageHistory: nextHistory,
      });
      await logUserActivity(
        user.uid,
        'Manajer Akun AI',
        'Ditandai Terbatas',
        `${target.accountLabel} ditandai terbatas dengan estimasi reset 5 jam.`
      );
      pushToast('success', `${target.accountLabel} ditandai terbatas (estimasi reset +5 jam).`);
    } catch (err) {
      pushToast('error', formatFirebaseErrorIndonesian(err));
    }
  };

  const handleConfirmReset = async (id: string) => {
    if (!user) return;
    const target = accounts.find((a) => a.id === id);
    if (!target) return;

    const nowIso = new Date().toISOString();
    const nextHistory = [
      {
        id: uid('hist'),
        timestamp: nowIso,
        action: 'manual_reset' as const,
        note: 'Reset dikonfirmasi manual. Status kembali Siap Digunakan.',
      },
      ...target.usageHistory,
    ].slice(0, 50);

    try {
      await updateAccountDoc(user.uid, id, {
        status: 'ready',
        limitedAt: null,
        estimatedResetAt: null,
        usageHistory: nextHistory,
      });
      await logUserActivity(
        user.uid,
        'Manajer Akun AI',
        'Reset dikonfirmasi',
        `${target.accountLabel} dikonfirmasi pulih dan Siap Digunakan.`
      );
      pushToast('success', `${target.accountLabel} dikonfirmasi kembali Siap Digunakan.`);
    } catch (err) {
      pushToast('error', formatFirebaseErrorIndonesian(err));
    }
  };

  const handleAdjustResetTime = async (id: string, newIsoTime: string) => {
    if (!user) return;
    const target = accounts.find((a) => a.id === id);
    if (!target) return;

    const nowIso = new Date().toISOString();
    const isExpired = new Date(newIsoTime).getTime() <= Date.now();
    const nextHistory = [
      {
        id: uid('hist'),
        timestamp: nowIso,
        action: 'adjusted_reset' as const,
        note: 'Estimasi waktu reset disesuaikan manual.',
      },
      ...target.usageHistory,
    ].slice(0, 50);

    try {
      await updateAccountDoc(user.uid, id, {
        status: isExpired ? 'waiting_reset' : 'limited',
        estimatedResetAt: newIsoTime,
        usageHistory: nextHistory,
      });
      await logUserActivity(
        user.uid,
        'Manajer Akun AI',
        'Waktu reset diubah',
        `Estimasi reset ${target.accountLabel} disesuaikan manual.`
      );
      pushToast('success', `Estimasi waktu reset ${target.accountLabel} diperbarui.`);
    } catch (err) {
      pushToast('error', formatFirebaseErrorIndonesian(err));
    }
  };

  // Skill Actions
  const handleCreateSkill = async (
    payload: Omit<SkillRecord, 'id' | 'createdAt' | 'updatedAt'>
  ) => {
    if (!user) return;
    const id = uid('skill');
    try {
      await createSkillDoc(user.uid, { ...payload, id });
      await logUserActivity(
        user.uid,
        'Manajer Skill',
        'Skill ditambahkan',
        `${payload.name} (${payload.category}) disimpan.`
      );
      pushToast('success', `Skill "${payload.name}" berhasil disimpan.`);
    } catch (err) {
      pushToast('error', formatFirebaseErrorIndonesian(err));
    }
  };

  const handleUpdateSkill = async (id: string, payload: Partial<SkillRecord>) => {
    if (!user) return;
    try {
      await updateSkillDoc(user.uid, id, payload);
      await logUserActivity(
        user.uid,
        'Manajer Skill',
        'Skill diperbarui',
        `Perubahan pada ${payload.name ?? 'catatan skill'} disimpan.`
      );
      pushToast('success', 'Perubahan skill berhasil disimpan.');
    } catch (err) {
      pushToast('error', formatFirebaseErrorIndonesian(err));
    }
  };

  const handleDeleteSkill = async (id: string) => {
    if (!user) return;
    const target = skills.find((s) => s.id === id);
    try {
      await deleteSkillDoc(user.uid, id);
      if (target) {
        await logUserActivity(
          user.uid,
          'Manajer Skill',
          'Skill dihapus',
          `${target.name} dihapus.`
        );
      }
      pushToast('success', `Skill "${target?.name ?? ''}" berhasil dihapus.`);
    } catch (err) {
      pushToast('error', formatFirebaseErrorIndonesian(err));
    }
  };

  // Video Project Actions
  const handleCreateProject = async (
    payload: Omit<VideoProject, 'id' | 'createdAt' | 'updatedAt'>
  ) => {
    if (!user) return;
    const id = uid('proj');
    try {
      await createProjectDoc(user.uid, { ...payload, id });
      setSelectedStoryboardProjectId(id);
      await logUserActivity(
        user.uid,
        'Studio Konten Video',
        'Proyek dibuat',
        `${payload.title} (${payload.aspectRatio}) ditambahkan.`
      );
      pushToast('success', `Proyek "${payload.title}" berhasil dibuat.`);
    } catch (err) {
      pushToast('error', formatFirebaseErrorIndonesian(err));
    }
  };

  const handleUpdateProject = async (id: string, payload: Partial<VideoProject>) => {
    if (!user) return;
    try {
      await updateProjectDoc(user.uid, id, payload);
      await logUserActivity(
        user.uid,
        'Studio Konten Video',
        'Proyek diperbarui',
        `Pembaruan proyek ${payload.title ?? ''} disimpan.`
      );
      pushToast('success', 'Proyek video berhasil diperbarui.');
    } catch (err) {
      pushToast('error', formatFirebaseErrorIndonesian(err));
    }
  };

  const handleDeleteProject = async (id: string) => {
    if (!user) return;
    const target = projects.find((p) => p.id === id);
    try {
      // Clean up child scenes first or concurrently
      const childScenes = scenes.filter((s) => s.projectId === id);
      await Promise.all(childScenes.map((s) => deleteSceneDoc(user.uid, s.id)));
      await deleteProjectDoc(user.uid, id);
      if (target) {
        await logUserActivity(
          user.uid,
          'Studio Konten Video',
          'Proyek dihapus',
          `${target.title} dihapus.`
        );
      }
      pushToast('success', `Proyek "${target?.title ?? ''}" berhasil dihapus.`);
    } catch (err) {
      pushToast('error', formatFirebaseErrorIndonesian(err));
    }
  };

  const handleChangeProjectStage = async (projectId: string, newStage: ProductionStage) => {
    if (!user) return;
    const target = projects.find((p) => p.id === projectId);
    try {
      await changeProjectStageDoc(user.uid, projectId, newStage);
      if (target) {
        await logUserActivity(
          user.uid,
          'Pelacak Produksi',
          'Tahap berubah',
          `${target.title} dipindahkan ke tahap ${newStage}.`
        );
      }
      pushToast('success', `Tahap produksi diperbarui ke ${newStage}.`);
    } catch (err) {
      pushToast('error', formatFirebaseErrorIndonesian(err));
    }
  };

  const handleOpenStoryboard = (projectId: string) => {
    setSelectedStoryboardProjectId(projectId);
    setActiveModule('storyboard');
  };

  // Storyboard Scene Actions
  const handleCreateScene = async (payload: Omit<StoryboardScene, 'id'>) => {
    if (!user) return;
    const id = uid('scene');
    try {
      await createSceneDoc(user.uid, { ...payload, id });
      await logUserActivity(
        user.uid,
        'Storyboard',
        'Adegan ditambahkan',
        `Adegan ${payload.sceneNumber} ditambahkan.`
      );
      pushToast('success', `Adegan ${payload.sceneNumber} berhasil ditambahkan.`);
    } catch (err) {
      pushToast('error', formatFirebaseErrorIndonesian(err));
    }
  };

  const handleUpdateScene = async (id: string, payload: Partial<StoryboardScene>) => {
    if (!user) return;
    try {
      await updateSceneDoc(user.uid, id, payload);
      pushToast('success', 'Adegan storyboard diperbarui.');
    } catch (err) {
      pushToast('error', formatFirebaseErrorIndonesian(err));
    }
  };

  const handleDeleteScene = async (id: string) => {
    if (!user) return;
    try {
      await deleteSceneDoc(user.uid, id);
      pushToast('success', 'Adegan storyboard dihapus.');
    } catch (err) {
      pushToast('error', formatFirebaseErrorIndonesian(err));
    }
  };

  // Reminder Actions
  const handleCreateReminder = async (payload: Omit<ReminderItem, 'id'>) => {
    if (!user) return;
    const id = uid('rem');
    try {
      await createReminderDoc(user.uid, { ...payload, id });
      await logUserActivity(
        user.uid,
        'Kalender & Pengingat',
        'Pengingat ditambahkan',
        payload.title
      );
      pushToast('success', `Pengingat "${payload.title}" berhasil ditambahkan.`);
    } catch (err) {
      pushToast('error', formatFirebaseErrorIndonesian(err));
    }
  };

  const handleToggleReminder = async (id: string) => {
    if (!user) return;
    const target = reminders.find((r) => r.id === id);
    if (!target) return;
    try {
      await toggleReminderDoc(user.uid, id, !target.completed);
      pushToast(
        'success',
        !target.completed ? 'Pengingat ditandai selesai.' : 'Pengingat dibuka kembali.'
      );
    } catch (err) {
      pushToast('error', formatFirebaseErrorIndonesian(err));
    }
  };

  const handleDeleteReminder = async (id: string) => {
    if (!user) return;
    try {
      await deleteReminderDoc(user.uid, id);
      pushToast('success', 'Pengingat dihapus.');
    } catch (err) {
      pushToast('error', formatFirebaseErrorIndonesian(err));
    }
  };

  // Asset Actions
  const handleCreateAsset = async (payload: Omit<AssetItem, 'id' | 'createdAt'>) => {
    if (!user) return;
    const id = uid('asset');
    try {
      await createAssetDoc(user.uid, { ...payload, id });
      await logUserActivity(
        user.uid,
        'Pustaka Aset',
        'Aset ditambahkan',
        `${payload.title} (${payload.type}) disimpan.`
      );
      pushToast('success', `Aset "${payload.title}" berhasil ditambahkan.`);
    } catch (err) {
      pushToast('error', formatFirebaseErrorIndonesian(err));
    }
  };

  const handleDeleteAsset = async (id: string) => {
    if (!user) return;
    try {
      await deleteAssetDoc(user.uid, id);
      pushToast('success', 'Aset dihapus dari pustaka.');
    } catch (err) {
      pushToast('error', formatFirebaseErrorIndonesian(err));
    }
  };

  // Settings, Backup & Migration
  const handleUpdateSettings = async (partial: Partial<HubSettings>) => {
    const merged: HubSettings = { ...settings, ...partial };
    setSettings(merged);
    if (partial.theme) setTheme(partial.theme);
    if (!user) return;
    try {
      await saveWorkspaceSettings(user.uid, merged);
      pushToast('success', 'Pengaturan ruang kerja disimpan.');
    } catch (err) {
      pushToast('error', formatFirebaseErrorIndonesian(err));
      throw err;
    }
  };

  const handleMigrateLocalData = async (
    includeSecondary: boolean
  ): Promise<MigrationSummary> => {
    if (!user || !legacyLocalDb) {
      return {
        accountsAdded: 0,
        skillsAdded: 0,
        projectsAdded: 0,
        scenesAdded: 0,
        remindersAdded: 0,
        assetsAdded: 0,
        skippedDuplicates: 0,
      };
    }
    try {
      const summary = await migrateLocalDataToFirestore(user.uid, legacyLocalDb, {
        includeSecondaryCollections: includeSecondary,
      });
      await logUserActivity(
        user.uid,
        'Pengaturan',
        'Migrasi localStorage',
        `${summary.accountsAdded} akun dan ${summary.skillsAdded} skill dimigrasikan ke Firestore.`
      );
      pushToast('success', 'Migrasi data dari localStorage ke Cloud Firestore berhasil.');
      return summary;
    } catch (err) {
      pushToast('error', formatFirebaseErrorIndonesian(err));
      throw err;
    }
  };

  const handleRestoreBackup = async (restored: HubDatabase) => {
    if (!user) return;
    try {
      await migrateLocalDataToFirestore(user.uid, restored, {
        includeSecondaryCollections: true,
      });
      if (restored.settings) {
        const nextSettings: HubSettings = {
          ...settings,
          ...restored.settings,
          locale: 'id-ID',
          timezone: 'Asia/Jakarta',
        };
        await saveWorkspaceSettings(user.uid, nextSettings);
        setSettings(nextSettings);
        setTheme(nextSettings.theme);
      }
      pushToast('success', 'Cadangan JSON berhasil dipulihkan ke Cloud Firestore.');
    } catch (err) {
      pushToast('error', formatFirebaseErrorIndonesian(err));
      throw err;
    }
  };

  // Auth loading state
  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        <div className="text-center">
          <p className="font-display text-base font-semibold">AI Creator Hub</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Memeriksa sesi autentikasi Google...
          </p>
        </div>
      </div>
    );
  }

  // Protected Auth Gate
  if (!user) {
    return (
      <>
        <LoginGate theme={theme} onToggleTheme={handleToggleTheme} />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  const databaseSnapshot: HubDatabase = {
    version: 1,
    accounts,
    skills,
    projects,
    scenes,
    reminders,
    assets,
    activities,
    settings,
  };

  return (
    <>
      <WorkspaceShell
        activeModule={activeModule}
        onNavigate={setActiveModule}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        creatorName={settings.creatorName}
        userEmail={user.email ?? 'Pemilik Terautentikasi'}
        userPhotoUrl={user.photoURL}
        firebaseConfigured={firebaseStatus.configured}
        onSignOut={handleSignOut}
      >
        {activeModule === 'dashboard' && (
          <DashboardView
            accounts={accounts}
            projects={projects}
            reminders={reminders}
            activities={activities}
            legacyLocalCounts={
              legacyLocalDb
                ? {
                    accounts: legacyLocalDb.accounts.length,
                    skills: legacyLocalDb.skills.length,
                  }
                : null
            }
            onNavigate={setActiveModule}
            onConfirmReset={handleConfirmReset}
            onToggleReminder={handleToggleReminder}
          />
        )}

        {activeModule === 'accounts' && (
          <AccountManagerView
            accounts={accounts}
            onCreateAccount={handleCreateAccount}
            onUpdateAccount={handleUpdateAccount}
            onDeleteAccount={handleDeleteAccount}
            onMarkLimited={handleMarkLimited}
            onConfirmReset={handleConfirmReset}
            onAdjustResetTime={handleAdjustResetTime}
          />
        )}

        {activeModule === 'skills' && (
          <SkillManagerView
            skills={skills}
            onCreateSkill={handleCreateSkill}
            onUpdateSkill={handleUpdateSkill}
            onDeleteSkill={handleDeleteSkill}
          />
        )}

        {activeModule === 'studio' && (
          <VideoStudioView
            projects={projects}
            onCreateProject={handleCreateProject}
            onUpdateProject={handleUpdateProject}
            onDeleteProject={handleDeleteProject}
            onOpenStoryboard={handleOpenStoryboard}
          />
        )}

        {activeModule === 'storyboard' && (
          <StoryboardView
            projects={projects}
            scenes={scenes}
            selectedProjectId={selectedStoryboardProjectId}
            onSelectProject={setSelectedStoryboardProjectId}
            onCreateScene={handleCreateScene}
            onUpdateScene={handleUpdateScene}
            onDeleteScene={handleDeleteScene}
          />
        )}

        {activeModule === 'calendar' && (
          <CalendarReminderView
            accounts={accounts}
            projects={projects}
            reminders={reminders}
            onCreateReminder={handleCreateReminder}
            onToggleReminder={handleToggleReminder}
            onDeleteReminder={handleDeleteReminder}
          />
        )}

        {activeModule === 'assets' && (
          <AssetLibraryView
            assets={assets}
            onCreateAsset={handleCreateAsset}
            onDeleteAsset={handleDeleteAsset}
          />
        )}

        {activeModule === 'tracker' && (
          <ProductionTrackerView
            projects={projects}
            onChangeStage={handleChangeProjectStage}
            onOpenStoryboard={handleOpenStoryboard}
          />
        )}

        {activeModule === 'settings' && (
          <SettingsView
            settings={settings}
            database={databaseSnapshot}
            firebaseStatus={firebaseStatus}
            userUid={user.uid}
            userEmail={user.email ?? 'Pemilik Terautentikasi'}
            legacyLocalDb={legacyLocalDb}
            onUpdateSettings={handleUpdateSettings}
            onRestoreBackup={handleRestoreBackup}
            onMigrateLocalData={handleMigrateLocalData}
            onSignOut={handleSignOut}
          />
        )}
      </WorkspaceShell>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}
