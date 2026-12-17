import { createDemoSeed } from '../data/demoSeed';
import { HubDatabase } from '../types/hub';
import { getFirebaseProjectMetadata } from './firebase';

const STORAGE_KEY = 'ai_creator_hub_db_v1';
const THEME_KEY = 'ai_creator_hub_theme';
const OWNER_LOCK_KEY = 'ai_creator_hub_owner_uid';

export interface FirebaseIntegrationStatus {
  configured: boolean;
  projectId: string;
  databaseId: string;
  modeLabel: string;
  detail: string;
}

export function getFirebaseIntegrationStatus(): FirebaseIntegrationStatus {
  const meta = getFirebaseProjectMetadata();
  return {
    configured: true,
    projectId: meta.projectId,
    databaseId: meta.databaseId,
    modeLabel: 'Terhubung ke Firebase Auth & Cloud Firestore',
    detail: `Proyek ${meta.projectId} aktif dengan penyimpanan Cloud Firestore privat per UID pemilik.`,
  };
}

export function loadThemePreference(): 'light' | 'dark' {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored === 'dark' || stored === 'light') return stored;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
  } catch {
    // Ignore storage read errors
  }
  return 'light';
}

export function persistThemePreference(theme: 'light' | 'dark'): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore storage write errors
  }
  if (typeof document !== 'undefined') {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }
}

export function readLegacyLocalDatabase(): HubDatabase | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<HubDatabase>;
    if (!parsed || typeof parsed !== 'object') return null;
    const fallback = createDemoSeed();
    const accounts = Array.isArray(parsed.accounts) ? parsed.accounts : [];
    const skills = Array.isArray(parsed.skills) ? parsed.skills : [];
    const projects = Array.isArray(parsed.projects) ? parsed.projects : [];
    const scenes = Array.isArray(parsed.scenes) ? parsed.scenes : [];
    const reminders = Array.isArray(parsed.reminders) ? parsed.reminders : [];
    const assets = Array.isArray(parsed.assets) ? parsed.assets : [];

    if (
      accounts.length === 0 &&
      skills.length === 0 &&
      projects.length === 0 &&
      reminders.length === 0 &&
      assets.length === 0
    ) {
      return null;
    }

    return {
      version: parsed.version ?? 1,
      accounts,
      skills,
      projects,
      scenes,
      reminders,
      assets,
      activities: Array.isArray(parsed.activities) ? parsed.activities : [],
      settings: {
        ...fallback.settings,
        ...(parsed.settings ?? {}),
        theme: loadThemePreference(),
      },
    };
  } catch {
    return null;
  }
}

export function getRegisteredOwnerUid(): string | null {
  try {
    return localStorage.getItem(OWNER_LOCK_KEY);
  } catch {
    return null;
  }
}

export function setRegisteredOwnerUid(uid: string): void {
  try {
    localStorage.setItem(OWNER_LOCK_KEY, uid);
  } catch {
    // Ignore
  }
}

export function validateBackupPayload(input: unknown): input is HubDatabase {
  if (!input || typeof input !== 'object') return false;
  const candidate = input as Record<string, unknown>;
  return (
    Array.isArray(candidate.accounts) &&
    Array.isArray(candidate.skills) &&
    Array.isArray(candidate.projects) &&
    Array.isArray(candidate.scenes) &&
    Array.isArray(candidate.reminders) &&
    Array.isArray(candidate.assets) &&
    typeof candidate.settings === 'object' &&
    candidate.settings !== null
  );
}
