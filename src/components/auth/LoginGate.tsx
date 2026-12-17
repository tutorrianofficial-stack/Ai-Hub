import React, { useState } from 'react';
import { Lock, Moon, ShieldCheck, Sun } from 'lucide-react';
import { formatFirebaseErrorIndonesian, signInWithGooglePopup } from '../../services/firebase';

interface LoginGateProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  ownerMismatchMessage?: string | null;
}

export const LoginGate: React.FC<LoginGateProps> = ({
  theme,
  onToggleTheme,
  ownerMismatchMessage,
}) => {
  const [loading, setLoading] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(ownerMismatchMessage ?? null);

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setErrorText(null);
    try {
      await signInWithGooglePopup();
    } catch (error) {
      setErrorText(formatFirebaseErrorIndonesian(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-between bg-slate-50 px-4 py-6 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white dark:bg-indigo-600">
            <span className="font-display text-sm font-bold tracking-tight">AC</span>
          </div>
          <span className="font-display text-base font-semibold tracking-tight">
            AI Creator Hub
          </span>
        </div>
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </div>

      <main className="mx-auto my-12 w-full max-w-md rounded-xl border border-slate-200 bg-white p-7 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
          <Lock className="h-5 w-5" />
        </div>

        <h1 className="mt-4 font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Masuk ke Ruang Kerja Pribadi
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          AI Creator Hub dilindungi dengan Firebase Authentication. Seluruh data akun AI, Claude Skills, proyek video, dan jadwal produksi Anda tersimpan privat di Cloud Firestore.
        </p>

        {(errorText || ownerMismatchMessage) && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs leading-relaxed text-red-700 dark:border-red-900/70 dark:bg-red-950/50 dark:text-red-300">
            {errorText || ownerMismatchMessage}
          </div>
        )}

        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={loading}
          className="mt-6 flex w-full items-center justify-center gap-3 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-700 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-indigo-600"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="currentColor"
              d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81"
            />
          </svg>
          <span>{loading ? 'Menghubungkan ke Google...' : 'Masuk dengan Google'}</span>
        </button>

        <div className="mt-5 flex items-start gap-2 border-t border-slate-100 pt-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span>
            Akses pemilik tunggal (single-owner). Hanya UID terautentikasi Anda yang dapat membaca dan menulis koleksi data di Firestore.
          </span>
        </div>
      </main>

      <footer className="mx-auto w-full max-w-5xl text-center text-xs text-slate-500 dark:text-slate-400">
        AI Creator Hub · Autentikasi Google & Cloud Firestore
      </footer>
    </div>
  );
};
