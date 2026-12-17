import React, { useState } from 'react';
import {
  BookOpen,
  CalendarClock,
  Clapperboard,
  FolderKanban,
  Images,
  KeyRound,
  LayoutDashboard,
  LayoutList,
  Menu,
  Moon,
  Settings,
  Sun,
  WifiOff,
  X,
} from 'lucide-react';
import { NavModule } from '../../types/hub';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { PWAInstallButton } from '../common/PWAInstallButton';

export interface NavItemConfig {
  id: NavModule;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const NAV_ITEMS: NavItemConfig[] = [
  { id: 'dashboard', label: 'Dasbor', shortLabel: 'Dasbor', icon: LayoutDashboard },
  { id: 'accounts', label: 'Manajer Akun AI', shortLabel: 'Akun AI', icon: KeyRound },
  { id: 'skills', label: 'Manajer Skill', shortLabel: 'Skill', icon: BookOpen },
  { id: 'studio', label: 'Studio Konten Video', shortLabel: 'Studio Video', icon: Clapperboard },
  { id: 'storyboard', label: 'Storyboard', shortLabel: 'Storyboard', icon: LayoutList },
  { id: 'calendar', label: 'Kalender & Pengingat', shortLabel: 'Kalender', icon: CalendarClock },
  { id: 'assets', label: 'Pustaka Aset', shortLabel: 'Pustaka Aset', icon: Images },
  { id: 'tracker', label: 'Pelacak Produksi', shortLabel: 'Produksi', icon: FolderKanban },
  { id: 'settings', label: 'Pengaturan', shortLabel: 'Pengaturan', icon: Settings },
];

interface WorkspaceShellProps {
  activeModule: NavModule;
  onNavigate: (module: NavModule) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  creatorName: string;
  userEmail: string;
  userPhotoUrl?: string | null;
  firebaseConfigured: boolean;
  onSignOut: () => void;
  children: React.ReactNode;
}

export const WorkspaceShell: React.FC<WorkspaceShellProps> = ({
  activeModule,
  onNavigate,
  theme,
  onToggleTheme,
  creatorName,
  userEmail,
  userPhotoUrl,
  firebaseConfigured,
  onSignOut,
  children,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const isOnline = useOnlineStatus();

  const currentNav = NAV_ITEMS.find((item) => item.id === activeModule) ?? NAV_ITEMS[0];

  const handleSelect = (mod: NavModule) => {
    onNavigate(mod);
    setMobileOpen(false);
  };

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col justify-between bg-white px-3 py-4 dark:bg-slate-900">
      <div>
        <div className="flex items-center justify-between px-2.5 pb-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-white dark:bg-indigo-600">
              <span className="font-display text-sm font-bold tracking-tight">AC</span>
            </div>
            <span className="font-display text-base font-semibold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap truncate">
              AI Creator Hub
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Tutup menu navigasi"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 lg:hidden dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav aria-label="Navigasi Utama" className="mt-1 space-y-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = item.id === activeModule;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-indigo-600 ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive
                      ? 'text-indigo-600 dark:text-indigo-400'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
        <PWAInstallButton />

        <button
          type="button"
          onClick={onToggleTheme}
          className="flex w-full items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-indigo-600 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
        >
          <span className="flex items-center gap-2">
            {theme === 'dark' ? (
              <Sun className="h-3.5 w-3.5 text-amber-400" />
            ) : (
              <Moon className="h-3.5 w-3.5 text-slate-500" />
            )}
            <span>{theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}</span>
          </span>
          <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500">
            {theme === 'dark' ? 'Gelap' : 'Terang'}
          </span>
        </button>

        <div className="px-1 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
          <div className="truncate font-medium text-slate-700 dark:text-slate-300">
            {userEmail}
          </div>
          <div>
            {firebaseConfigured
              ? 'Cloud Firestore · Privat Terenkripsi'
              : 'Penyimpanan: Mode Demo Lokal'}
          </div>
        </div>

        <button
          type="button"
          onClick={onSignOut}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-red-50 hover:text-red-700 hover:border-red-200 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-red-950/40 dark:hover:text-red-300 dark:hover:border-red-900/60 whitespace-nowrap"
        >
          <span>Keluar Akun</span>
        </button>
      </div>
    </div>
  );

  const avatarSrc =
    userPhotoUrl || '/src/assets/images/avatar_creator_profile_1797473544296.jpg';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-[260px] lg:border-r lg:border-slate-200 dark:lg:border-slate-800">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu navigasi"
        >
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] border-r border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-h-screen flex-1 flex-col lg:pl-[260px]">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-sm sm:px-6 dark:border-slate-800 dark:bg-slate-900/95">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Buka menu navigasi"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-400 dark:text-slate-500 whitespace-nowrap">
                AI Creator Hub
              </span>
              <span className="hidden sm:inline text-slate-300 dark:text-slate-700" aria-hidden="true">
                /
              </span>
              <span className="font-display font-semibold text-slate-900 dark:text-slate-100 truncate">
                {currentNav.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-indigo-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => handleSelect('settings')}
              className="flex items-center gap-2.5 rounded-lg py-1 pl-1 pr-2 text-left transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-indigo-600 dark:hover:bg-slate-800"
            >
              {!avatarError ? (
                <img
                  src={avatarSrc}
                  alt={creatorName}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarError(true)}
                  className="h-7 w-7 rounded-full object-cover border border-slate-200 dark:border-slate-700"
                />
              ) : (
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-600 text-xs font-semibold text-white">
                  {creatorName.slice(0, 2).toUpperCase()}
                </div>
              )}
              <span className="hidden sm:inline text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap">
                {creatorName}
              </span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>

      {!isOnline && (
        <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900 shadow-lg dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200">
          <WifiOff className="h-3.5 w-3.5 shrink-0" />
          <span>Mode Offline — Data lokal browser tetap dapat diakses.</span>
        </div>
      )}
    </div>
  );
};
