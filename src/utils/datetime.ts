const JAKARTA_TZ = 'Asia/Jakarta';
const ID_LOCALE = 'id-ID';

export function formatJakartaDateTime(isoString: string | null | undefined): string {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return (
    new Intl.DateTimeFormat(ID_LOCALE, {
      timeZone: JAKARTA_TZ,
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(date) + ' WIB'
  );
}

export function formatJakartaTime(isoString: string | null | undefined): string {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return (
    new Intl.DateTimeFormat(ID_LOCALE, {
      timeZone: JAKARTA_TZ,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(date) + ' WIB'
  );
}

export function formatJakartaDate(isoString: string | null | undefined): string {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(ID_LOCALE, {
    timeZone: JAKARTA_TZ,
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatCountdown(targetIso: string | null | undefined, nowMs: number): {
  label: string;
  remainingMs: number;
  expired: boolean;
} {
  if (!targetIso) {
    return { label: '—', remainingMs: 0, expired: false };
  }
  const targetMs = new Date(targetIso).getTime();
  if (Number.isNaN(targetMs)) {
    return { label: '—', remainingMs: 0, expired: false };
  }
  const diff = targetMs - nowMs;
  if (diff <= 0) {
    return { label: '00:00:00', remainingMs: 0, expired: true };
  }
  const totalSeconds = Math.floor(diff / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    label: `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`,
    remainingMs: diff,
    expired: false,
  };
}

export function toJakartaInputDateTime(isoString: string | null | undefined): string {
  const date = isoString ? new Date(isoString) : new Date();
  if (Number.isNaN(date.getTime())) return '';
  const parts = new Intl.DateTimeFormat('sv-SE', {
    timeZone: JAKARTA_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);

  const map: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== 'literal') map[part.type] = part.value;
  }
  return `${map.year}-${map.month}-${map.day}T${map.hour}:${map.minute}`;
}

export function fromJakartaInputDateTime(localValue: string): string | null {
  if (!localValue) return null;
  // Treat entered datetime-local string as Asia/Jakarta (+07:00)
  const parsed = new Date(`${localValue}:00+07:00`);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString();
}
