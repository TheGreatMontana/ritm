import { useState, type FormEvent } from 'react';
import { Coffee, Droplets, Footprints, X } from 'lucide-react';
import type { UserGoals, UserGoalsPatch } from '../../types/domain';

interface GoalsModalProps {
  goals: UserGoals;
  onClose: () => void;
  onSave: (patch: UserGoalsPatch) => Promise<void>;
}

const STEPS_PRESETS = [6000, 8000, 10000, 12000];
const WATER_PRESETS = [6, 8, 10, 12];
const BREAKS_PRESETS = [3, 4, 6, 8];

export function GoalsModal({ goals, onClose, onSave }: GoalsModalProps) {
  const [stepsGoal, setStepsGoal] = useState<number>(goals.steps_goal);
  const [waterGoal, setWaterGoal] = useState<number>(goals.water_goal);
  const [breaksGoal, setBreaksGoal] = useState<number>(goals.breaks_goal);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    if (!Number.isFinite(stepsGoal) || stepsGoal < 500 || stepsGoal > 100000) {
      setError('Цель по шагам должна быть от 500 до 100 000.');
      return;
    }
    if (!Number.isFinite(waterGoal) || waterGoal < 1 || waterGoal > 30) {
      setError('Цель по воде должна быть от 1 до 30 стаканов.');
      return;
    }
    if (!Number.isFinite(breaksGoal) || breaksGoal < 1 || breaksGoal > 24) {
      setError('Цель по перерывам должна быть от 1 до 24.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        steps_goal: Math.round(stepsGoal),
        water_goal: Math.round(waterGoal),
        breaks_goal: Math.round(breaksGoal),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось сохранить цели');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="animate-backdrop-in fixed inset-0 z-50 flex items-end justify-center bg-[#1C1C1A]/35 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Настройка дневных целей"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-modal-in safe-bottom max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-[#E8E8E4] bg-white p-5 shadow-xl sm:rounded-2xl sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#1C1C1A]">
              Дневные цели
            </h2>
            <p className="mt-0.5 text-xs text-[#6B6B66]">
              Используются для расчёта колец дня на вкладке «Сегодня»
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-[#6B6B66] transition-colors hover:bg-[#F1F1EE] hover:text-[#1C1C1A]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          {/* Breaks goal */}
          <div>
            <label
              htmlFor="goal-breaks"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[#1C1C1A]"
            >
              <Coffee className="h-3.5 w-3.5 text-[#B8843B]" />
              <span>Перерывы за ПК (в день)</span>
            </label>
            <input
              id="goal-breaks"
              type="number"
              min={1}
              max={24}
              value={breaksGoal}
              onChange={(e) => setBreaksGoal(Number(e.target.value))}
              className="tabular-nums w-full rounded-xl border border-[#E8E8E4] bg-[#FAFAF8] px-3.5 py-2.5 text-sm text-[#1C1C1A] focus:border-[#3B6E5C] focus:bg-white focus:outline-none"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {BREAKS_PRESETS.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setBreaksGoal(val)}
                  className={`tabular-nums min-h-[34px] rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                    breaksGoal === val
                      ? 'border-[#C9DDD4] bg-[#EEF4F1] text-[#2F594A]'
                      : 'border-[#E8E8E4] bg-white text-[#6B6B66] hover:bg-[#F7F7F5]'
                  }`}
                >
                  {val} пауз
                </button>
              ))}
            </div>
          </div>

          {/* Water goal */}
          <div>
            <label
              htmlFor="goal-water"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[#1C1C1A]"
            >
              <Droplets className="h-3.5 w-3.5 text-[#4B7C93]" />
              <span>Вода (стаканов в день)</span>
            </label>
            <input
              id="goal-water"
              type="number"
              min={1}
              max={30}
              value={waterGoal}
              onChange={(e) => setWaterGoal(Number(e.target.value))}
              className="tabular-nums w-full rounded-xl border border-[#E8E8E4] bg-[#FAFAF8] px-3.5 py-2.5 text-sm text-[#1C1C1A] focus:border-[#3B6E5C] focus:bg-white focus:outline-none"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {WATER_PRESETS.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setWaterGoal(val)}
                  className={`tabular-nums min-h-[34px] rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                    waterGoal === val
                      ? 'border-[#C9DDD4] bg-[#EEF4F1] text-[#2F594A]'
                      : 'border-[#E8E8E4] bg-white text-[#6B6B66] hover:bg-[#F7F7F5]'
                  }`}
                >
                  {val} стак.
                </button>
              ))}
            </div>
          </div>

          {/* Steps goal */}
          <div>
            <label
              htmlFor="goal-steps"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[#1C1C1A]"
            >
              <Footprints className="h-3.5 w-3.5 text-[#A96250]" />
              <span>Шаги (в день)</span>
            </label>
            <input
              id="goal-steps"
              type="number"
              min={500}
              max={100000}
              step={500}
              value={stepsGoal}
              onChange={(e) => setStepsGoal(Number(e.target.value))}
              className="tabular-nums w-full rounded-xl border border-[#E8E8E4] bg-[#FAFAF8] px-3.5 py-2.5 text-sm text-[#1C1C1A] focus:border-[#3B6E5C] focus:bg-white focus:outline-none"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {STEPS_PRESETS.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setStepsGoal(val)}
                  className={`tabular-nums min-h-[34px] rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                    stepsGoal === val
                      ? 'border-[#C9DDD4] bg-[#EEF4F1] text-[#2F594A]'
                      : 'border-[#E8E8E4] bg-white text-[#6B6B66] hover:bg-[#F7F7F5]'
                  }`}
                >
                  {val.toLocaleString('ru-RU')}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-[#EED3CE] bg-[#FBEFEE] px-3.5 py-2.5 text-xs text-[#A84432]">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] rounded-xl border border-[#E8E8E4] bg-white px-4 py-2 text-sm font-medium text-[#6B6B66] transition-colors hover:bg-[#F7F7F5]"
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[42px] rounded-xl bg-[#3B6E5C] px-4 py-2 text-sm font-medium text-white transition-all hover:bg-[#2F594A] active:scale-[0.98] disabled:opacity-50"
            >
              {saving ? 'Сохраняем…' : 'Сохранить'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
