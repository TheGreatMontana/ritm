import { useState, type FormEvent } from 'react';
import {
  Bookmark,
  Calendar,
  Check,
  Leaf,
  Plus,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { Card } from '../ui/Card';
import { ScaleSelector } from '../ui/ScaleSelector';
import { useAppData } from '../../context/AppDataContext';
import { useI18n } from '../../i18n';
import { formatTimeRu, getLastNDates, getTodayIso } from '../../lib/dates';
import type {
  MealBalanceTag,
  MealPreset,
  MealTriggerTag,
  MealType,
} from '../../types/domain';

const MEAL_TYPES: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack'];
const BALANCE_TAGS: MealBalanceTag[] = ['protein', 'veggies', 'whole_food'];
const TRIGGER_TAGS: MealTriggerTag[] = [
  'sweet',
  'late_dinner',
  'caffeine',
  'overeating',
];

export function NutritionView() {
  const {
    mealLogs,
    mealPresets,
    createMealLog,
    deleteMealLog,
    createMealPreset,
    deleteMealPreset,
  } = useAppData();
  const { t } = useI18n();

  const [selectedDate, setSelectedDate] = useState<string>(getTodayIso());
  const [mealType, setMealType] = useState<MealType>('breakfast');
  const [description, setDescription] = useState('');
  const [satiety, setSatiety] = useState<number | null>(3);
  const [balanceTags, setBalanceTags] = useState<MealBalanceTag[]>([]);
  const [triggerTags, setTriggerTags] = useState<MealTriggerTag[]>([]);
  const [note, setNote] = useState('');

  // Save as preset controls
  const [saveAsPreset, setSaveAsPreset] = useState(false);
  const [presetTitle, setPresetTitle] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [quickToast, setQuickToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const flashToast = (message: string) => {
    setQuickToast(message);
    window.setTimeout(() => {
      setQuickToast((curr) => (curr === message ? null : curr));
    }, 2200);
  };

  const toggleBalanceTag = (tag: MealBalanceTag) => {
    setBalanceTags((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag],
    );
  };

  const toggleTriggerTag = (tag: MealTriggerTag) => {
    setTriggerTags((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag],
    );
  };

  const handleApplyPresetToForm = (preset: MealPreset) => {
    setMealType(preset.meal_type);
    setDescription(preset.description || preset.title);
    setBalanceTags([...preset.balance_tags]);
    setTriggerTags([...preset.trigger_tags]);
    setError(null);
    flashToast(`Подставлено в форму: ${preset.title}`);
  };

  const handleQuickLogPreset = async (preset: MealPreset) => {
    setError(null);
    try {
      await createMealLog({
        log_date: selectedDate,
        meal_type: preset.meal_type,
        description: preset.description || preset.title,
        satiety: 3,
        trigger_tags: [...preset.trigger_tags],
        balance_tags: [...preset.balance_tags],
        note: '',
      });
      flashToast(`Добавлено в 1 клик: ${preset.title}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось добавить по шаблону');
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!description.trim()) {
      setError('Опишите коротко приём пищи.');
      return;
    }

    setSubmitting(true);
    try {
      await createMealLog({
        log_date: selectedDate,
        meal_type: mealType,
        description: description.trim(),
        satiety,
        trigger_tags: triggerTags,
        balance_tags: balanceTags,
        note: note.trim(),
      });

      if (saveAsPreset) {
        const cleanPresetTitle =
          presetTitle.trim() || description.trim().slice(0, 48);
        await createMealPreset({
          title: cleanPresetTitle,
          meal_type: mealType,
          description: description.trim(),
          trigger_tags: triggerTags,
          balance_tags: balanceTags,
        });
        flashToast(`Записано и сохранено в шаблоны: ${cleanPresetTitle}`);
      }

      setDescription('');
      setNote('');
      setBalanceTags([]);
      setTriggerTags([]);
      setSatiety(3);
      setSaveAsPreset(false);
      setPresetTitle('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось сохранить запись');
    } finally {
      setSubmitting(false);
    }
  };

  const dayMeals = mealLogs.filter((m) => m.log_date === selectedDate);

  // 7-day calm informational counts
  const last7 = new Set(getLastNDates(7));
  const weekBalanceCounts = BALANCE_TAGS.map((tag) => ({
    tag,
    count: mealLogs.filter(
      (m) => last7.has(m.log_date) && (m.balance_tags ?? []).includes(tag),
    ).length,
  }));
  const weekTagCounts = TRIGGER_TAGS.map((tag) => ({
    tag,
    count: mealLogs.filter(
      (m) => last7.has(m.log_date) && m.trigger_tags.includes(tag),
    ).length,
  }));

  return (
    <div className="space-y-5">
      {/* 1-Tap Quick Meal Presets Strip */}
      <Card padding="sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Bookmark className="h-4 w-4 text-[#3B6E5C]" />
            <h2 className="text-sm font-semibold text-[#1C1C1A]">
              Быстрые шаблоны
            </h2>
            <span className="text-[11px] text-[#989892]">
              тап — в форму · «+» — сразу в дневник
            </span>
          </div>

          {quickToast && (
            <span className="animate-check-pop inline-flex items-center gap-1 rounded-full border border-[#C9DDD4] bg-[#EEF4F1] px-2.5 py-1 text-[11px] font-medium text-[#2F594A]">
              <Check className="h-3 w-3" />
              {quickToast}
            </span>
          )}
        </div>

        {mealPresets.length === 0 ? (
          <p className="mt-2.5 text-xs text-[#989892]">
            Отметьте «Сохранить как шаблон» при записи приёма пищи, чтобы добавлять привычные блюда в 1 касание.
          </p>
        ) : (
          <div className="mt-3 flex flex-wrap gap-2">
            {mealPresets.map((preset) => (
              <div
                key={preset.id}
                className="inline-flex max-w-full items-center overflow-hidden rounded-full border border-[#E8E8E4] bg-[#FAFAF8] transition-colors hover:border-[#C9DDD4]"
              >
                <button
                  type="button"
                  onClick={() => handleApplyPresetToForm(preset)}
                  title="Подставить шаблон в форму"
                  className="flex min-h-[34px] max-w-[200px] items-center gap-1.5 px-3 py-1 text-left text-xs font-medium text-[#1C1C1A] transition-colors hover:bg-[#F1F1EE]"
                >
                  <span className="truncate">{preset.title}</span>
                  <span className="shrink-0 text-[10px] font-normal text-[#989892]">
                    · {t.mealTypes[preset.meal_type]}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleQuickLogPreset(preset)}
                  title={`Записать «${preset.title}» за ${selectedDate} в 1 клик`}
                  aria-label={`Быстро записать ${preset.title}`}
                  className="flex min-h-[34px] items-center justify-center border-l border-[#E8E8E4] bg-[#EEF4F1] px-2.5 text-[#2F594A] transition-colors hover:bg-[#E0ECE6] active:scale-95"
                >
                  <Zap className="h-3 w-3" />
                </button>

                <button
                  type="button"
                  onClick={() => void deleteMealPreset(preset.id)}
                  title="Удалить шаблон"
                  aria-label={`Удалить шаблон ${preset.title}`}
                  className="flex min-h-[34px] items-center justify-center border-l border-[#E8E8E4] px-2 text-[#989892] transition-colors hover:bg-[#FBEFEE] hover:text-[#A84432]"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        {/* Quick meal log form */}
        <Card className="lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#1C1C1A]">
                Быстрая запись питания
              </h2>
              <p className="mt-0.5 text-xs text-[#6B6B66]">
                Спокойный дневник сытости, состава и наблюдений без жёстких ограничений
              </p>
            </div>

            <label className="inline-flex items-center gap-2 rounded-xl border border-[#E8E8E4] bg-[#FAFAF8] px-3 py-1.5 text-xs text-[#4C4C47]">
              <Calendar className="h-3.5 w-3.5 text-[#3B6E5C]" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="tabular-nums bg-transparent text-xs font-medium text-[#1C1C1A] focus:outline-none"
              />
            </label>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {/* Meal type selector */}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {MEAL_TYPES.map((type) => {
                const active = mealType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setMealType(type)}
                    className={`min-h-[38px] rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                      active
                        ? 'border-[#3B6E5C] bg-[#EEF4F1] text-[#2F594A]'
                        : 'border-[#E8E8E4] bg-[#FAFAF8] text-[#6B6B66] hover:bg-[#F1F1EE]'
                    }`}
                  >
                    {t.mealTypes[type]}
                  </button>
                );
              })}
            </div>

            <div>
              <label
                htmlFor="meal-description"
                className="mb-1.5 block text-xs font-medium text-[#6B6B66]"
              >
                Что было в приёме пищи
              </label>
              <input
                id="meal-description"
                type="text"
                maxLength={500}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Например, омлет с зеленью, салат, цельнозерновой тост"
                className="w-full rounded-xl border border-[#E8E8E4] bg-[#FAFAF8] px-3.5 py-2.5 text-sm text-[#1C1C1A] placeholder:text-[#989892] focus:border-[#3B6E5C] focus:bg-white focus:outline-none"
              />
            </div>

            <ScaleSelector
              label="Чувство сытости после еды"
              value={satiety}
              min={1}
              max={5}
              lowHint="1 — ещё голодно"
              highHint="5 — тяжесть"
              valueCaption={
                satiety !== null
                  ? `${satiety} · ${t.satietyLevels[satiety as 1 | 2 | 3 | 4 | 5]}`
                  : undefined
              }
              onChange={setSatiety}
            />

            {/* Neutral Balance Tags (separate from trigger tags) */}
            <div>
              <span className="mb-2 flex items-center gap-1.5 text-xs font-medium text-[#6B6B66]">
                <Leaf className="h-3.5 w-3.5 text-[#3B6E5C]" />
                <span>Баланс состава (нейтральные отметки)</span>
              </span>
              <div className="flex flex-wrap gap-2">
                {BALANCE_TAGS.map((tag) => {
                  const selected = balanceTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleBalanceTag(tag)}
                      aria-pressed={selected}
                      className={`min-h-[34px] rounded-full border px-3 py-1.5 text-xs font-medium transition-all active:scale-[0.97] ${
                        selected
                          ? 'border-[#3B6E5C] bg-[#EEF4F1] text-[#2F594A]'
                          : 'border-[#E8E8E4] bg-[#FAFAF8] text-[#6B6B66] hover:bg-[#F1F1EE]'
                      }`}
                    >
                      {t.mealBalanceTags[tag]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Trigger tags */}
            <div>
              <span className="mb-2 block text-xs font-medium text-[#6B6B66]">
                Теги триггеров (если актуально)
              </span>
              <div className="flex flex-wrap gap-2">
                {TRIGGER_TAGS.map((tag) => {
                  const selected = triggerTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleTriggerTag(tag)}
                      aria-pressed={selected}
                      className={`min-h-[34px] rounded-full border px-3 py-1.5 text-xs font-medium transition-all active:scale-[0.97] ${
                        selected
                          ? 'border-[#DFC99B] bg-[#FDF6E9] text-[#8F5C12]'
                          : 'border-[#E8E8E4] bg-[#FAFAF8] text-[#6B6B66] hover:bg-[#F1F1EE]'
                      }`}
                    >
                      {t.mealTriggers[tag]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="meal-note"
                className="mb-1.5 block text-xs font-medium text-[#6B6B66]"
              >
                Заметка (необязательно)
              </label>
              <input
                id="meal-note"
                type="text"
                maxLength={500}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Например, ел спокойно без телефона"
                className="w-full rounded-xl border border-[#E8E8E4] bg-[#FAFAF8] px-3.5 py-2.5 text-sm text-[#1C1C1A] placeholder:text-[#989892] focus:border-[#3B6E5C] focus:bg-white focus:outline-none"
              />
            </div>

            {/* Save as 1-tap preset option */}
            <div className="rounded-xl border border-[#E8E8E4] bg-[#FAFAF8] p-3">
              <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-[#1C1C1A]">
                <input
                  type="checkbox"
                  checked={saveAsPreset}
                  onChange={(e) => setSaveAsPreset(e.target.checked)}
                  className="h-4 w-4 rounded border-[#CFCFC8] accent-[#3B6E5C]"
                />
                <span>Сохранить как быстрый шаблон</span>
              </label>

              {saveAsPreset && (
                <div className="animate-tab-enter mt-2.5">
                  <input
                    type="text"
                    maxLength={80}
                    value={presetTitle}
                    onChange={(e) => setPresetTitle(e.target.value)}
                    placeholder="Короткое название шаблона (например, Завтрак: омлет)"
                    className="w-full rounded-lg border border-[#E8E8E4] bg-white px-3 py-2 text-xs text-[#1C1C1A] placeholder:text-[#989892] focus:border-[#3B6E5C] focus:outline-none"
                  />
                </div>
              )}
            </div>

            {error && (
              <div className="rounded-xl border border-[#EED3CE] bg-[#FBEFEE] px-3.5 py-2 text-xs text-[#A84432]">
                {error}
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#3B6E5C] px-4 py-2.5 text-sm font-medium text-white transition-all hover:bg-[#2F594A] active:scale-[0.98] disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
                <span>{submitting ? t.common.loading : 'Добавить запись'}</span>
              </button>
            </div>
          </form>
        </Card>

        {/* Selected Day Entries + 7-day overview */}
        <div className="space-y-5 lg:col-span-5">
          <Card>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#1C1C1A]">
                Записи за {selectedDate === getTodayIso() ? 'сегодня' : selectedDate}
              </h3>
              <span className="tabular-nums text-xs text-[#989892]">
                {dayMeals.length} записей
              </span>
            </div>

            {dayMeals.length === 0 ? (
              <p className="mt-4 text-sm text-[#989892]">
                За выбранный день записей пока нет.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-[#F1F1EE]">
                {dayMeals.map((meal) => {
                  const mealBalance = meal.balance_tags ?? [];
                  return (
                    <li
                      key={meal.id}
                      className="flex items-start justify-between gap-3 py-3.5 first:pt-1 last:pb-0"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md bg-[#EEF4F1] px-2 py-0.5 text-[11px] font-medium text-[#2F594A]">
                            {t.mealTypes[meal.meal_type]}
                          </span>
                          <span className="tabular-nums text-[11px] text-[#989892]">
                            {formatTimeRu(meal.logged_at)}
                          </span>
                          {meal.satiety !== null && (
                            <span className="text-[11px] text-[#6B6B66]">
                              · {t.satietyLevels[meal.satiety as 1 | 2 | 3 | 4 | 5]}
                            </span>
                          )}
                        </div>

                        <p className="mt-1.5 text-sm text-[#1C1C1A]">{meal.description}</p>

                        {meal.note && (
                          <p className="mt-1 text-xs text-[#6B6B66]">{meal.note}</p>
                        )}

                        {(mealBalance.length > 0 || meal.trigger_tags.length > 0) && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {mealBalance.map((tag) => (
                              <span
                                key={tag}
                                className="rounded-full border border-[#C9DDD4] bg-[#EEF4F1] px-2.5 py-0.5 text-[11px] text-[#2F594A]"
                              >
                                {t.mealBalanceTags[tag]}
                              </span>
                            ))}
                            {meal.trigger_tags.map((tag) => (
                              <span
                                key={tag}
                                className="rounded-full border border-[#E8DEC8] bg-[#FDF6E9] px-2.5 py-0.5 text-[11px] text-[#8F5C12]"
                              >
                                {t.mealTriggers[tag]}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => void deleteMealLog(meal.id)}
                        aria-label="Удалить запись"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#989892] transition-colors hover:bg-[#FBEFEE] hover:text-[#A84432]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          {/* Calm 7-day balance & trigger overview */}
          <Card padding="sm" className="space-y-3">
            <div>
              <span className="text-xs font-medium text-[#6B6B66]">
                Баланс состава за 7 дней
              </span>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {weekBalanceCounts.map(({ tag, count }) => (
                  <span
                    key={tag}
                    className="tabular-nums inline-flex items-center gap-1.5 rounded-full border border-[#C9DDD4]/70 bg-[#EEF4F1]/60 px-2.5 py-1 text-xs text-[#2F594A]"
                  >
                    <span>{t.mealBalanceTags[tag]}</span>
                    <span className="font-semibold">{count}</span>
                  </span>
                ))}
              </div>
            </div>

            <div className="border-t border-[#F1F1EE] pt-3">
              <span className="text-xs font-medium text-[#6B6B66]">
                Теги триггеров за 7 дней
              </span>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {weekTagCounts.map(({ tag, count }) => (
                  <span
                    key={tag}
                    className="tabular-nums inline-flex items-center gap-1.5 rounded-full border border-[#E8E8E4] bg-[#FAFAF8] px-2.5 py-1 text-xs text-[#4C4C47]"
                  >
                    <span>{t.mealTriggers[tag]}</span>
                    <span className="font-semibold text-[#1C1C1A]">{count}</span>
                  </span>
                ))}
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
