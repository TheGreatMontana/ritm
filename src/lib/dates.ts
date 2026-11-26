/**
 * Local-calendar ISO date utilities (YYYY-MM-DD in the user's local timezone).
 */
export function toLocalDateIso(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayIso(): string {
  return toLocalDateIso(new Date());
}

export function parseLocalDateIso(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

export function addDaysIso(iso: string, deltaDays: number): string {
  const date = parseLocalDateIso(iso);
  date.setDate(date.getDate() + deltaDays);
  return toLocalDateIso(date);
}

export function getLastNDates(days: number, endIso: string = getTodayIso()): string[] {
  const result: string[] = [];
  for (let i = days - 1; i >= 0; i--) {
    result.push(addDaysIso(endIso, -i));
  }
  return result;
}

export function formatLongDateRu(iso: string): string {
  const date = parseLocalDateIso(iso);
  return new Intl.DateTimeFormat('ru-RU', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(date);
}

export function formatShortDateRu(iso: string): string {
  const date = parseLocalDateIso(iso);
  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit',
  }).format(date);
}

export function formatTimeRu(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  return new Intl.DateTimeFormat('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatDurationHuman(seconds: number): string {
  if (seconds <= 0) return 'без таймера';
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) return `${secs} сек`;
  if (secs === 0) return `${mins} мин`;
  return `${mins} мин ${secs} сек`;
}

export function formatRoutineSchedule(params: {
  duration_sec: number;
  sets_count: number;
  rest_seconds: number;
}): string {
  const { duration_sec, sets_count, rest_seconds } = params;
  if (sets_count <= 1) {
    return formatDurationHuman(duration_sec);
  }
  const perSet = formatDurationHuman(duration_sec);
  if (rest_seconds > 0) {
    return `${sets_count} × ${perSet} · отдых ${formatDurationHuman(rest_seconds)}`;
  }
  return `${sets_count} × ${perSet}`;
}

export function formatTimerClock(seconds: number): string {
  const clamped = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
