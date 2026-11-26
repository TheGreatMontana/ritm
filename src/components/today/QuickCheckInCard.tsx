import { useEffect, useRef, useState } from 'react';
import { Droplets, Footprints, Minus, Plus, Scale, Check } from 'lucide-react';
import { Card } from '../ui/Card';
import { ScaleSelector } from '../ui/ScaleSelector';
import { useAppData } from '../../context/AppDataContext';
import { getTodayIso } from '../../lib/dates';

export function QuickCheckInCard() {
  const { dailyLogs, userGoals, upsertDailyLog } = useAppData();
  const todayIso = getTodayIso();
  const todayLog = dailyLogs.find((d) => d.log_date === todayIso);

  const [weightInput, setWeightInput] = useState<string>(
    todayLog?.weight_kg !== null && todayLog?.weight_kg !== undefined
      ? String(todayLog.weight_kg)
      : '',
  );
  const [stepsInput, setStepsInput] = useState<string>(
    todayLog && todayLog.steps > 0 ? String(todayLog.steps) : '',
  );
  const [savedToast, setSavedToast] = useState(false);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setWeightInput(
      todayLog?.weight_kg !== null && todayLog?.weight_kg !== undefined
        ? String(todayLog.weight_kg)
        : '',
    );
  }, [todayLog?.weight_kg]);

  useEffect(() => {
    setStepsInput(
      todayLog && todayLog.steps > 0 ? String(todayLog.steps) : '',
    );
  }, [todayLog?.steps]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const flashSaved = () => {
    setSavedToast(true);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setSavedToast(false), 1800);
  };

  const waterGlasses = todayLog?.water_glasses ?? 0;
  const currentSteps = todayLog?.steps ?? 0;

  const handleWaterChange = async (delta: number) => {
    const next = Math.max(0, Math.min(30, waterGlasses + delta));
    await upsertDailyLog(todayIso, { water_glasses: next });
    flashSaved();
  };

  const handleStepsIncrement = async (delta: number) => {
    const next = Math.max(0, Math.min(200000, currentSteps + delta));
    setStepsInput(next > 0 ? String(next) : '');
    await upsertDailyLog(todayIso, { steps: next });
    flashSaved();
  };

  const handleStepsCommit = async () => {
    const digitsOnly = stepsInput.replace(/\s+/g, '').trim();
    if (digitsOnly === '') {
      if (currentSteps !== 0) {
        await upsertDailyLog(todayIso, { steps: 0 });
        flashSaved();
      }
      return;
    }
    const parsed = Number(digitsOnly);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 200000) {
      return;
    }
    const rounded = Math.round(parsed);
    if (rounded !== currentSteps) {
      await upsertDailyLog(todayIso, { steps: rounded });
      flashSaved();
    }
  };

  const handleWeightCommit = async () => {
    const normalized = weightInput.replace(',', '.').trim();
    if (normalized === '') {
      if (todayLog?.weight_kg !== null && todayLog?.weight_kg !== undefined) {
        await upsertDailyLog(todayIso, { weight_kg: null });
        flashSaved();
      }
      return;
    }
    const parsed = Number(normalized);
    if (!Number.isFinite(parsed) || parsed < 20 || parsed > 300) {
      return;
    }
    const rounded = Math.round(parsed * 100) / 100;
    if (rounded !== todayLog?.weight_kg) {
      await upsertDailyLog(todayIso, { weight_kg: rounded });
      flashSaved();
    }
  };

  const handleStressChange = async (next: number | null) => {
    await upsertDailyLog(todayIso, { stress_level: next });
    flashSaved();
  };

  const handleTensionChange = async (next: number | null) => {
    await upsertDailyLog(todayIso, { muscle_tension: next });
    flashSaved();
  };

  return (
    <Card className="h-full">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-[#1C1C1A]">Быстрый чек-ин</h2>
          <p className="mt-0.5 text-xs text-[#6B6B66]">
            Текущее состояние за сегодня — обновляется в одно касание
          </p>
        </div>

        {savedToast && (
          <span className="animate-check-pop inline-flex items-center gap-1 rounded-full border border-[#C9DDD4] bg-[#EEF4F1] px-2.5 py-1 text-[11px] font-medium text-[#2F594A]">
            <Check className="h-3 w-3" />
            Сохранено
          </span>
        )}
      </div>

      {/* Weight + Water + Steps */}
      <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        {/* Weight */}
        <div className="rounded-xl border border-[#E8E8E4] bg-[#FAFAF8] p-3.5">
          <div className="flex items-center gap-2 text-xs font-medium text-[#6B6B66]">
            <Scale className="h-3.5 w-3.5 text-[#3B6E5C]" />
            <span>Вес (кг)</span>
          </div>
          <div className="mt-2.5 flex items-center gap-2">
            <input
              type="text"
              inputMode="decimal"
              placeholder="например, 72.5"
              value={weightInput}
              onChange={(e) => setWeightInput(e.target.value)}
              onBlur={() => void handleWeightCommit()}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  void handleWeightCommit();
                }
              }}
              className="tabular-nums min-h-[40px] w-full rounded-lg border border-[#E8E8E4] bg-white px-3 py-2 text-sm font-medium text-[#1C1C1A] placeholder:font-normal placeholder:text-[#989892] focus:border-[#3B6E5C] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => void handleWeightCommit()}
              className="min-h-[40px] shrink-0 rounded-lg border border-[#E8E8E4] bg-white px-3 py-2 text-xs font-medium text-[#1C1C1A] transition-all hover:bg-[#F1F1EE] active:scale-[0.97]"
            >
              ОК
            </button>
          </div>
        </div>

        {/* Water glasses */}
        <div className="rounded-xl border border-[#E8E8E4] bg-[#FAFAF8] p-3.5">
          <div className="flex items-center justify-between text-xs font-medium text-[#6B6B66]">
            <span className="flex items-center gap-2">
              <Droplets className="h-3.5 w-3.5 text-[#4B7C93]" />
              <span>Вода</span>
            </span>
            <span className="tabular-nums text-[11px] text-[#989892]">
              цель {userGoals.water_goal} · ~{waterGlasses * 250} мл
            </span>
          </div>
          <div className="mt-2.5 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => void handleWaterChange(-1)}
              disabled={waterGlasses <= 0}
              aria-label="Уменьшить количество стаканов"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#E8E8E4] bg-white text-[#1C1C1A] transition-all hover:bg-[#F1F1EE] active:scale-[0.96] disabled:opacity-40"
            >
              <Minus className="h-4 w-4" />
            </button>

            <div className="tabular-nums text-center">
              <span className="text-2xl font-semibold text-[#1C1C1A]">
                {waterGlasses}
              </span>
              <span className="ml-1 text-xs text-[#6B6B66]">стак.</span>
            </div>

            <button
              type="button"
              onClick={() => void handleWaterChange(1)}
              aria-label="Добавить стакан воды"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#C9DDD4] bg-[#EEF4F1] text-[#2F594A] transition-all hover:bg-[#E2EDE8] active:scale-[0.96]"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Steps quick tracker */}
        <div className="rounded-xl border border-[#E8E8E4] bg-[#FAFAF8] p-3.5 sm:col-span-2">
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#6B6B66]">
            <span className="flex items-center gap-2">
              <Footprints className="h-3.5 w-3.5 text-[#A96250]" />
              <span>Шаги за сегодня</span>
            </span>
            <span className="tabular-nums text-[11px] text-[#989892]">
              цель {userGoals.steps_goal.toLocaleString('ru-RU')}
            </span>
          </div>

          <div className="mt-2.5 flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="flex flex-1 items-center gap-2">
              <input
                type="text"
                inputMode="numeric"
                placeholder="0"
                value={stepsInput}
                onChange={(e) => setStepsInput(e.target.value.replace(/[^\d\s]/g, ''))}
                onBlur={() => void handleStepsCommit()}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    void handleStepsCommit();
                  }
                }}
                aria-label="Количество шагов за сегодня"
                className="tabular-nums min-h-[40px] w-full rounded-lg border border-[#E8E8E4] bg-white px-3 py-2 text-sm font-medium text-[#1C1C1A] placeholder:font-normal placeholder:text-[#989892] focus:border-[#3B6E5C] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => void handleStepsCommit()}
                className="min-h-[40px] shrink-0 rounded-lg border border-[#E8E8E4] bg-white px-3 py-2 text-xs font-medium text-[#1C1C1A] transition-all hover:bg-[#F1F1EE] active:scale-[0.97]"
              >
                ОК
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0">
              <button
                type="button"
                onClick={() => void handleStepsIncrement(500)}
                className="tabular-nums min-h-[40px] rounded-lg border border-[#C9DDD4] bg-[#EEF4F1] px-3.5 py-2 text-xs font-medium text-[#2F594A] transition-all hover:bg-[#E2EDE8] active:scale-[0.97]"
              >
                +500
              </button>
              <button
                type="button"
                onClick={() => void handleStepsIncrement(1000)}
                className="tabular-nums min-h-[40px] rounded-lg border border-[#C9DDD4] bg-[#EEF4F1] px-3.5 py-2 text-xs font-medium text-[#2F594A] transition-all hover:bg-[#E2EDE8] active:scale-[0.97]"
              >
                +1000
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Stress & Muscle Tension scales */}
      <div className="mt-5 space-y-5">
        <ScaleSelector
          label="Уровень стресса"
          value={todayLog?.stress_level ?? null}
          min={1}
          max={10}
          lowHint="1 — спокойно"
          highHint="10 — очень напряжённо"
          onChange={(v) => void handleStressChange(v)}
        />

        <ScaleSelector
          label="Мышечное напряжение / сжатие"
          value={todayLog?.muscle_tension ?? null}
          min={1}
          max={10}
          lowHint="1 — расслабленно"
          highHint="10 — сильная скованность"
          onChange={(v) => void handleTensionChange(v)}
        />
      </div>
    </Card>
  );
}
