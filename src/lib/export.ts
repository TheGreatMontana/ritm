import { getTodayIso } from './dates';
import type { AppDataSnapshot } from './repository';
import type { FullExportPayload } from '../types/domain';

function triggerDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportFullJson(snapshot: AppDataSnapshot): void {
  const payload: FullExportPayload = {
    exported_at: new Date().toISOString(),
    app: 'Ритм PWA',
    version: '1.2.0',
    user_goals: snapshot.userGoals,
    routines: snapshot.routines,
    routine_completions: snapshot.completions,
    daily_logs: snapshot.dailyLogs,
    meal_logs: snapshot.mealLogs,
    meal_presets: snapshot.mealPresets,
    break_sessions: snapshot.breakSessions,
    ai_reviews: snapshot.aiReviews,
  };

  triggerDownload(
    `ritm-export-${getTodayIso()}.json`,
    JSON.stringify(payload, null, 2),
    'application/json;charset=utf-8',
  );
}

function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  const text = String(value);
  if (/[",\r\n;]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

/**
 * Exports a consolidated daily CSV table with UTF-8 BOM for seamless Excel opening on Windows.
 */
export function exportDailyCsv(snapshot: AppDataSnapshot): void {
  const allDates = new Set<string>();
  snapshot.dailyLogs.forEach((d) => allDates.add(d.log_date));
  snapshot.completions.forEach((c) => allDates.add(c.log_date));
  snapshot.mealLogs.forEach((m) => allDates.add(m.log_date));
  snapshot.breakSessions.forEach((b) => allDates.add(b.log_date));

  const sortedDates = Array.from(allDates).sort((a, b) => b.localeCompare(a));
  const logsByDate = new Map(snapshot.dailyLogs.map((d) => [d.log_date, d]));

  const headers = [
    'date',
    'weight_kg',
    'water_glasses',
    'steps',
    'sleep_hours',
    'stress_level',
    'muscle_tension',
    'hand_tension',
    'discomfort_level',
    'skin_condition',
    'routines_completed',
    'pc_breaks_completed',
    'meals_count',
    'meal_triggers',
    'meal_balance_tags',
    'meals_summary',
    'daily_note',
  ];

  const rows: string[] = [headers.join(',')];

  for (const date of sortedDates) {
    const log = logsByDate.get(date);
    const completedCount = snapshot.completions.filter((c) => c.log_date === date).length;
    const breaksCount = snapshot.breakSessions.filter(
      (b) => b.log_date === date && b.phase === 'break',
    ).length;
    const meals = snapshot.mealLogs.filter((m) => m.log_date === date);
    const triggers = Array.from(new Set(meals.flatMap((m) => m.trigger_tags))).join('|');
    const balance = Array.from(new Set(meals.flatMap((m) => m.balance_tags ?? []))).join('|');
    const mealsSummary = meals.map((m) => `${m.meal_type}: ${m.description}`).join(' / ');

    const values = [
      date,
      log?.weight_kg ?? '',
      log?.water_glasses ?? 0,
      log?.steps ?? 0,
      log?.sleep_hours ?? '',
      log?.stress_level ?? '',
      log?.muscle_tension ?? '',
      log?.hand_tension ?? '',
      log?.discomfort_level ?? '',
      log?.skin_condition ?? '',
      completedCount,
      breaksCount,
      meals.length,
      triggers,
      balance,
      mealsSummary,
      log?.note ?? '',
    ];

    rows.push(values.map(escapeCsvCell).join(','));
  }

  const bom = '\uFEFF';
  triggerDownload(
    `ritm-daily-${getTodayIso()}.csv`,
    bom + rows.join('\r\n'),
    'text/csv;charset=utf-8',
  );
}
