import { getLastNDates, getTodayIso } from './dates';
import type {
  BreakSession,
  DailyLog,
  MealBalanceTag,
  MealLog,
  MealTriggerTag,
  Routine,
  RoutineCompletion,
} from '../types/domain';

const TRIGGER_LABELS_RU: Record<MealTriggerTag, string> = {
  sweet: 'сладкое',
  late_dinner: 'поздний ужин',
  caffeine: 'кофеин',
  overeating: 'переедание',
};

function avg(values: Array<number | null | undefined>): string {
  const valid = values.filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
  if (valid.length === 0) return 'нет данных';
  const mean = valid.reduce((sum, v) => sum + v, 0) / valid.length;
  return mean.toFixed(1);
}

export interface WeeklySummaryInput {
  routines: Routine[];
  completions: RoutineCompletion[];
  dailyLogs: DailyLog[];
  mealLogs: MealLog[];
  breakSessions: BreakSession[];
  endDateIso?: string;
}

export interface WeeklySummaryResult {
  periodStart: string;
  periodEnd: string;
  markdown: string;
  clipboardPromptMarkdown: string;
}

/**
 * Generates a strictly anonymized 7-day Markdown summary (no email, no user IDs).
 */
export function buildWeeklySummaryMarkdown(input: WeeklySummaryInput): WeeklySummaryResult {
  const endDate = input.endDateIso ?? getTodayIso();
  const dates = getLastNDates(7, endDate);
  const dateSet = new Set(dates);
  const periodStart = dates[0];
  const periodEnd = dates[dates.length - 1];

  const activeRoutines = input.routines.filter((r) => r.is_active);
  const logsByDate = new Map<string, DailyLog>();
  input.dailyLogs.forEach((log) => {
    if (dateSet.has(log.log_date)) {
      logsByDate.set(log.log_date, log);
    }
  });

  const periodLogs = dates
    .map((d) => logsByDate.get(d))
    .filter((l): l is DailyLog => Boolean(l));

  const periodCompletions = input.completions.filter((c) => dateSet.has(c.log_date));
  const periodMeals = input.mealLogs.filter((m) => dateSet.has(m.log_date));
  const periodBreaks = input.breakSessions.filter(
    (b) => dateSet.has(b.log_date) && b.phase === 'break',
  );
  const periodWorkBlocks = input.breakSessions.filter(
    (b) => dateSet.has(b.log_date) && b.phase === 'work',
  );

  const weights = periodLogs
    .map((l) => l.weight_kg)
    .filter((w): w is number => typeof w === 'number');
  const weightLine =
    weights.length >= 2
      ? `${weights[0].toFixed(1)} кг -> ${weights[weights.length - 1].toFixed(1)} кг (среднее: ${avg(weights)} кг)`
      : weights.length === 1
        ? `${weights[0].toFixed(1)} кг (1 замер)`
        : 'нет замеров';

  const triggerCounts: Record<MealTriggerTag, number> = {
    sweet: 0,
    late_dinner: 0,
    caffeine: 0,
    overeating: 0,
  };
  const balanceCounts: Record<MealBalanceTag, number> = {
    protein: 0,
    veggies: 0,
    whole_food: 0,
  };
  periodMeals.forEach((meal) => {
    meal.trigger_tags.forEach((tag) => {
      if (tag in triggerCounts) {
        triggerCounts[tag] += 1;
      }
    });
    (meal.balance_tags ?? []).forEach((tag) => {
      if (tag in balanceCounts) {
        balanceCounts[tag] += 1;
      }
    });
  });

  const totalPossibleCompletions = activeRoutines.length * 7;
  const routinePct =
    totalPossibleCompletions > 0
      ? Math.round((periodCompletions.length / totalPossibleCompletions) * 100)
      : 0;

  const lines: string[] = [
    `# Обезличенная сводка за 7 дней (${periodStart} — ${periodEnd})`,
    '',
    '## Сводные показатели',
    `- Выполнение рутин: ${periodCompletions.length} из ${totalPossibleCompletions} (${routinePct}%)`,
    `- Таймер за ПК: ${periodWorkBlocks.length} рабочих блоков, ${periodBreaks.length} завершённых перерывов`,
    `- Средний сон: ${avg(periodLogs.map((l) => l.sleep_hours))} ч`,
    `- Средний стресс (1–10): ${avg(periodLogs.map((l) => l.stress_level))}`,
    `- Среднее мышечное напряжение (1–10): ${avg(periodLogs.map((l) => l.muscle_tension))}`,
    `- Среднее напряжение рук (1–10): ${avg(periodLogs.map((l) => l.hand_tension))}`,
    `- Средний дискомфорт (0–10): ${avg(periodLogs.map((l) => l.discomfort_level))}`,
    `- Среднее состояние кожи (1–5): ${avg(periodLogs.map((l) => l.skin_condition))}`,
    `- Средняя вода: ${avg(periodLogs.map((l) => l.water_glasses))} стак./день`,
    `- Средние шаги: ${avg(periodLogs.map((l) => (l.steps > 0 ? l.steps : null)))} шагов/день`,
    `- Вес: ${weightLine}`,
    `- Записей питания: ${periodMeals.length} (триггеры: сладкое — ${triggerCounts.sweet}, поздний ужин — ${triggerCounts.late_dinner}, кофеин — ${triggerCounts.caffeine}, переедание — ${triggerCounts.overeating}; баланс: белок — ${balanceCounts.protein}, овощи — ${balanceCounts.veggies}, цельная еда — ${balanceCounts.whole_food})`,
    '',
    '## По дням',
    '| Дата | Сон (ч) | Стресс | Напр. мышц | Напр. рук | Дискомфорт | Кожа | Вода | Шаги | Вес | Рутины | Паузы ПК | Триггеры еды |',
    '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |',
  ];

  for (const date of dates) {
    const log = logsByDate.get(date);
    const doneCount = periodCompletions.filter((c) => c.log_date === date).length;
    const dayBreaks = periodBreaks.filter((b) => b.log_date === date).length;
    const dayMeals = periodMeals.filter((m) => m.log_date === date);
    const dayTriggers = Array.from(
      new Set(dayMeals.flatMap((m) => m.trigger_tags.map((t) => TRIGGER_LABELS_RU[t]))),
    );

    lines.push(
      `| ${date} | ${log?.sleep_hours ?? '—'} | ${log?.stress_level ?? '—'} | ${log?.muscle_tension ?? '—'} | ${log?.hand_tension ?? '—'} | ${log?.discomfort_level ?? '—'} | ${log?.skin_condition ?? '—'} | ${log?.water_glasses ?? 0} | ${log?.steps ?? 0} | ${log?.weight_kg ?? '—'} | ${doneCount}/${activeRoutines.length} | ${dayBreaks} | ${dayTriggers.length > 0 ? dayTriggers.join(', ') : '—'} |`,
    );
  }

  const notes = dates
    .map((date) => {
      const log = logsByDate.get(date);
      return log?.note.trim() ? `- **${date}**: ${log.note.trim()}` : null;
    })
    .filter((item): item is string => Boolean(item));

  if (notes.length > 0) {
    lines.push('', '## Короткие заметки', ...notes);
  }

  const markdown = lines.join('\n');

  const clipboardPromptMarkdown = [
    'Проанализируй мою обезличенную сводку за 7 дней как спокойный аналитик личного режима.',
    'Строгие правила ответа:',
    '1. Ищи практические паттерны в логах (сон, перерывы за ПК, стресс, напряжение, дисциплина привычек, пищевые триггеры).',
    '2. Дай 3–5 конкретных наблюдений и мягких идей по организации дня и отдыха.',
    '3. НЕ ставь медицинские диагнозы, НЕ назначай лечебные комплексы упражнений, препараты или жёсткие диеты.',
    '',
    markdown,
  ].join('\n');

  return {
    periodStart,
    periodEnd,
    markdown,
    clipboardPromptMarkdown,
  };
}
