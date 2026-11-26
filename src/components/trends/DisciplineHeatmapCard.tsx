import { useMemo, useState } from 'react';
import { Flame } from 'lucide-react';
import { Card } from '../ui/Card';
import { useAppData } from '../../context/AppDataContext';
import {
  addDaysIso,
  getLastNDates,
  getTodayIso,
  parseLocalDateIso,
} from '../../lib/dates';

interface DayCell {
  iso: string;
  level: 0 | 1 | 2 | 3 | 4;
  routinesDone: number;
  routinesTotal: number;
  breaksDone: number;
  hasCheckIn: boolean;
  steps: number;
  water: number;
}

const LEVEL_COLORS: Record<DayCell['level'], string> = {
  0: '#EFEEEA',
  1: '#D4E4DC',
  2: '#9DC2B2',
  3: '#629682',
  4: '#3B6E5C',
};

const WEEKDAY_LABELS = ['Пн', '', 'Ср', '', 'Пт', '', 'Вс'];

function formatHumanDayRu(iso: string): string {
  const date = parseLocalDateIso(iso);
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'short',
    weekday: 'short',
  }).format(date);
}

function formatMonthShortRu(iso: string): string {
  const date = parseLocalDateIso(iso);
  return new Intl.DateTimeFormat('ru-RU', { month: 'short' })
    .format(date)
    .replace('.', '');
}

export function DisciplineHeatmapCard() {
  const { routines, completions, breakSessions, dailyLogs, mealLogs } = useAppData();
  const todayIso = getTodayIso();
  const [selectedIso, setSelectedIso] = useState<string>(todayIso);

  const { columns, monthHeaders, dayMap, currentStreak, activeDaysCount } = useMemo(() => {
    const activeRoutinesTotal = routines.filter((r) => r.is_active).length;

    const completionsByDate = new Map<string, number>();
    completions.forEach((c) => {
      completionsByDate.set(c.log_date, (completionsByDate.get(c.log_date) ?? 0) + 1);
    });

    const breaksByDate = new Map<string, number>();
    breakSessions.forEach((b) => {
      if (b.phase === 'break') {
        breaksByDate.set(b.log_date, (breaksByDate.get(b.log_date) ?? 0) + 1);
      }
    });

    const mealsByDate = new Map<string, number>();
    mealLogs.forEach((m) => {
      mealsByDate.set(m.log_date, (mealsByDate.get(m.log_date) ?? 0) + 1);
    });

    const logsByDate = new Map(dailyLogs.map((d) => [d.log_date, d]));

    const buildDayCell = (iso: string): DayCell => {
      const log = logsByDate.get(iso);
      const routinesDone = completionsByDate.get(iso) ?? 0;
      const breaksDone = breaksByDate.get(iso) ?? 0;
      const mealsCount = mealsByDate.get(iso) ?? 0;

      const hasCheckIn = Boolean(
        mealsCount > 0 ||
          (log &&
            (log.weight_kg !== null ||
              log.water_glasses > 0 ||
              log.steps > 0 ||
              log.sleep_hours !== null ||
              log.stress_level !== null ||
              log.muscle_tension !== null ||
              log.hand_tension !== null ||
              log.discomfort_level !== null ||
              log.skin_condition !== null ||
              log.note.trim().length > 0)),
      );

      let score = 0;
      if (hasCheckIn) score += 1;
      if (routinesDone >= 1) score += 1;
      if (
        (activeRoutinesTotal > 0 && routinesDone / activeRoutinesTotal >= 0.5) ||
        routinesDone >= 2
      ) {
        score += 1;
      }
      if (
        (activeRoutinesTotal > 0 && routinesDone >= activeRoutinesTotal) ||
        breaksDone >= 1
      ) {
        score += 1;
      }

      const level = Math.min(4, Math.max(0, score)) as DayCell['level'];

      return {
        iso,
        level,
        routinesDone,
        routinesTotal: activeRoutinesTotal,
        breaksDone,
        hasCheckIn,
        steps: log?.steps ?? 0,
        water: log?.water_glasses ?? 0,
      };
    };

    // Exact 84 days (12 weeks) ending today
    const dates84 = getLastNDates(84, todayIso);
    const map = new Map<string, DayCell>();
    dates84.forEach((iso) => {
      map.set(iso, buildDayCell(iso));
    });

    // Align strictly to Monday (0) .. Sunday (6) calendar columns
    const firstWeekday = (parseLocalDateIso(dates84[0]).getDay() + 6) % 7;
    const paddedSlots: Array<DayCell | null> = [
      ...Array.from({ length: firstWeekday }, () => null),
      ...dates84.map((iso) => map.get(iso)!),
    ];
    while (paddedSlots.length % 7 !== 0) {
      paddedSlots.push(null);
    }

    const cols: Array<Array<DayCell | null>> = [];
    for (let i = 0; i < paddedSlots.length; i += 7) {
      cols.push(paddedSlots.slice(i, i + 7));
    }

    // Month captions above columns where month changes
    const months: Array<string> = [];
    let lastMonth = -1;
    cols.forEach((col) => {
      const firstReal = col.find((c): c is DayCell => c !== null);
      if (!firstReal) {
        months.push('');
        return;
      }
      const m = parseLocalDateIso(firstReal.iso).getMonth();
      if (m !== lastMonth) {
        months.push(formatMonthShortRu(firstReal.iso));
        lastMonth = m;
      } else {
        months.push('');
      }
    });

    // Current streak (counts up to 180 days back; tolerates today not yet logged)
    let streak = 0;
    const todayCell = buildDayCell(todayIso);
    let cursor = todayCell.level > 0 ? todayIso : addDaysIso(todayIso, -1);
    for (let step = 0; step < 180; step++) {
      const cell = map.get(cursor) ?? buildDayCell(cursor);
      if (cell.level > 0) {
        streak += 1;
        cursor = addDaysIso(cursor, -1);
      } else {
        break;
      }
    }

    const activeCount = dates84.filter((iso) => (map.get(iso)?.level ?? 0) > 0).length;

    return {
      columns: cols,
      monthHeaders: months,
      dayMap: map,
      currentStreak: streak,
      activeDaysCount: activeCount,
    };
  }, [routines, completions, breakSessions, dailyLogs, mealLogs, todayIso]);

  const activeCell = dayMap.get(selectedIso) ?? dayMap.get(todayIso) ?? null;

  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-[#1C1C1A]">
            Карта дисциплины (12 недель)
          </h2>
          <p className="mt-0.5 text-xs text-[#6B6B66]">
            Учитывает рутины, завершённые перерывы за ПК и дневные чек-ины за последние 84 дня
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#C9DDD4] bg-[#EEF4F1] px-3 py-1 text-xs font-medium text-[#2F594A]">
            <Flame className="h-3.5 w-3.5 text-[#3B6E5C]" />
            <span className="tabular-nums">Серия: {currentStreak} дн.</span>
          </div>
          <span className="tabular-nums rounded-full border border-[#E8E8E4] bg-[#FAFAF8] px-2.5 py-1 text-xs text-[#6B6B66]">
            {activeDaysCount} / 84 дн.
          </span>
        </div>
      </div>

      {/* Calendar grid (fits cleanly on 390px iPhone & desktop) */}
      <div className="mt-5 overflow-x-auto pb-1">
        <div className="min-w-[296px]">
          {/* Month labels row */}
          <div className="mb-1.5 flex items-center gap-1 pl-7">
            {columns.map((_, colIdx) => (
              <div
                key={colIdx}
                className="flex-1 text-[10px] capitalize text-[#989892]"
              >
                {monthHeaders[colIdx]}
              </div>
            ))}
          </div>

          <div className="flex gap-1.5">
            {/* Weekday axis */}
            <div className="grid w-5 shrink-0 grid-rows-7 gap-1 text-[10px] leading-none text-[#989892]">
              {WEEKDAY_LABELS.map((label, idx) => (
                <div key={idx} className="flex items-center">
                  {label}
                </div>
              ))}
            </div>

            {/* 12-week / 84-day cells */}
            <div
              className="grid flex-1 gap-1"
              style={{
                gridTemplateColumns: `repeat(${columns.length}, minmax(0, 1fr))`,
              }}
            >
              {columns.map((col, colIdx) => (
                <div key={colIdx} className="grid grid-rows-7 gap-1">
                  {col.map((cell, rowIdx) => {
                    if (!cell) {
                      return (
                        <div
                          key={`empty-${colIdx}-${rowIdx}`}
                          className="aspect-square w-full rounded-[4px]"
                          aria-hidden="true"
                        />
                      );
                    }

                    const isSelected = cell.iso === selectedIso;
                    const isToday = cell.iso === todayIso;

                    return (
                      <button
                        key={cell.iso}
                        type="button"
                        onMouseEnter={() => setSelectedIso(cell.iso)}
                        onFocus={() => setSelectedIso(cell.iso)}
                        onClick={() => setSelectedIso(cell.iso)}
                        aria-label={`${cell.iso}: рутины ${cell.routinesDone}/${cell.routinesTotal}, перерывы ${cell.breaksDone}`}
                        style={{ backgroundColor: LEVEL_COLORS[cell.level] }}
                        className={`aspect-square w-full rounded-[4px] transition-transform duration-150 hover:scale-110 focus:outline-none ${
                          isSelected
                            ? 'ring-2 ring-[#1C1C1A] ring-offset-1'
                            : isToday
                              ? 'ring-1 ring-[#3B6E5C] ring-offset-1'
                              : ''
                        }`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Selected Day Inspector Tooltip Strip + Intensity Legend */}
      <div className="mt-4 flex flex-col gap-3 border-t border-[#F1F1EE] pt-3 sm:flex-row sm:items-center sm:justify-between">
        {activeCell ? (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#4C4C47]">
            <span className="font-semibold capitalize text-[#1C1C1A]">
              {formatHumanDayRu(activeCell.iso)}
            </span>
            <span className="tabular-nums">
              Рутины: {activeCell.routinesDone}
              {activeCell.routinesTotal > 0 ? `/${activeCell.routinesTotal}` : ''}
            </span>
            <span className="tabular-nums">
              Перерывы ПК: {activeCell.breaksDone}
            </span>
            <span>Чек-ин: {activeCell.hasCheckIn ? 'есть' : 'нет'}</span>
            {activeCell.steps > 0 && (
              <span className="tabular-nums">
                Шаги: {activeCell.steps.toLocaleString('ru-RU')}
              </span>
            )}
          </div>
        ) : (
          <span className="text-xs text-[#989892]">
            Наведите или нажмите на клетку, чтобы увидеть детали дня
          </span>
        )}

        <div className="flex shrink-0 items-center gap-1.5 text-[10px] text-[#989892]">
          <span>Меньше</span>
          {([0, 1, 2, 3, 4] as const).map((lvl) => (
            <span
              key={lvl}
              className="h-3 w-3 rounded-[3px]"
              style={{ backgroundColor: LEVEL_COLORS[lvl] }}
            />
          ))}
          <span>Больше</span>
        </div>
      </div>
    </Card>
  );
}
