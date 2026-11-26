import { Check, Play, Plus } from 'lucide-react';
import { Card } from '../ui/Card';
import { ActivityRingsCard } from './ActivityRingsCard';
import { BreakTimerCard } from './BreakTimerCard';
import { QuickCheckInCard } from './QuickCheckInCard';
import { useAppData } from '../../context/AppDataContext';
import { useI18n } from '../../i18n';
import { formatRoutineSchedule, getTodayIso } from '../../lib/dates';
import type { Routine } from '../../types/domain';

interface TodayViewProps {
  onStartFocus: (routine: Routine) => void;
  onGoToRoutines: () => void;
}

export function TodayView({ onStartFocus, onGoToRoutines }: TodayViewProps) {
  const { routines, completions, loading, error, toggleRoutineCompletion } = useAppData();
  const { t } = useI18n();
  const todayIso = getTodayIso();

  const activeRoutines = routines.filter((r) => r.is_active);
  const completedIds = new Set(
    completions.filter((c) => c.log_date === todayIso).map((c) => c.routine_id),
  );

  const totalCount = activeRoutines.length;
  const doneCount = activeRoutines.filter((r) => completedIds.has(r.id)).length;
  const progressPct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  return (
    <div className="space-y-5">
      {error && (
        <div className="rounded-xl border border-[#EED3CE] bg-[#FBEFEE] px-4 py-3 text-xs text-[#A84432]">
          {error}
        </div>
      )}

      {/* Top Hero: Activity Rings */}
      <ActivityRingsCard />

      {/* Balanced 2-column layout on desktop, natural vertical flow on iPhone */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 lg:items-start">
        {/* Left column: Today's Checklist + PC Break Timer */}
        <div className="space-y-5">
          <Card>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-[#1C1C1A]">
                  Рутины на сегодня
                </h2>
                <p className="mt-0.5 text-xs text-[#6B6B66]">
                  {totalCount === 0
                    ? 'Добавьте свои пункты в разделе «Рутины»'
                    : `Выполнено ${doneCount} из ${totalCount} (${progressPct}%)`}
                </p>
              </div>

              <button
                type="button"
                onClick={onGoToRoutines}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[#E8E8E4] bg-[#FAFAF8] px-2.5 py-1.5 text-xs font-medium text-[#6B6B66] transition-all hover:bg-[#F1F1EE] hover:text-[#1C1C1A] active:scale-[0.97]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Настроить</span>
              </button>
            </div>

            {/* Calm progress bar */}
            <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#F1F1EE]">
              <div
                className="h-full rounded-full bg-[#3B6E5C] transition-all duration-500 ease-out"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            {loading ? (
              <div className="mt-5 space-y-2.5">
                {[1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="h-14 animate-pulse rounded-xl border border-[#E8E8E4] bg-[#FAFAF8]"
                  />
                ))}
              </div>
            ) : activeRoutines.length === 0 ? (
              <div className="mt-5 rounded-xl border border-dashed border-[#D7D7D0] bg-[#FAFAF8] px-4 py-6 text-center">
                <p className="text-sm text-[#6B6B66]">Список рутин пока пуст.</p>
                <button
                  type="button"
                  onClick={onGoToRoutines}
                  className="mt-3 inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#3B6E5C] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#2F594A]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Открыть конструктор рутин</span>
                </button>
              </div>
            ) : (
              <ul className="mt-4 divide-y divide-[#F1F1EE]">
                {activeRoutines.map((routine) => {
                  const isDone = completedIds.has(routine.id);
                  return (
                    <li
                      key={routine.id}
                      className="flex items-center justify-between gap-3 py-2.5 first:pt-1 last:pb-0"
                    >
                      <button
                        type="button"
                        onClick={() => void toggleRoutineCompletion(routine.id, todayIso)}
                        className="group flex min-h-[44px] min-w-0 flex-1 items-center gap-3 text-left"
                      >
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition-all duration-200 ${
                            isDone
                              ? 'animate-check-pop border-[#3B6E5C] bg-[#3B6E5C] text-white'
                              : 'border-[#CFCFC8] bg-white group-hover:border-[#3B6E5C] group-active:scale-95'
                          }`}
                        >
                          {isDone && <Check className="h-3.5 w-3.5" strokeWidth={2.6} />}
                        </span>

                        <div className="min-w-0 flex-1">
                          <div
                            className={`text-sm font-medium transition-colors duration-200 ${
                              isDone ? 'text-[#989892] line-through' : 'text-[#1C1C1A]'
                            }`}
                          >
                            {routine.title}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#6B6B66]">
                            <span>{t.categories[routine.category]}</span>
                            {routine.duration_sec > 0 && (
                              <>
                                <span className="text-[#CFCFC8]">·</span>
                                <span className="tabular-nums">
                                  {formatRoutineSchedule({
                                    duration_sec: routine.duration_sec,
                                    sets_count: routine.sets_count,
                                    rest_seconds: routine.rest_seconds,
                                  })}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </button>

                      {routine.duration_sec > 0 && (
                        <button
                          type="button"
                          onClick={() => onStartFocus(routine)}
                          title="Запустить экран фокуса"
                          className="inline-flex h-9 shrink-0 items-center gap-1 rounded-lg border border-[#E8E8E4] bg-[#FAFAF8] px-3 text-xs font-medium text-[#3B6E5C] transition-all hover:border-[#C9DDD4] hover:bg-[#EEF4F1] active:scale-[0.97]"
                        >
                          <Play className="h-3 w-3" />
                          <span className="hidden sm:inline">Фокус</span>
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          <BreakTimerCard />
        </div>

        {/* Right column: Quick Check-In (weight, water, steps +500/+1000, stress, tension) */}
        <QuickCheckInCard />
      </div>
    </div>
  );
}
