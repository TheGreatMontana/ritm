import { useEffect, useState, type FormEvent } from 'react';
import { Calendar, Check, Moon } from 'lucide-react';
import { Card } from '../ui/Card';
import { ScaleSelector } from '../ui/ScaleSelector';
import { useAppData } from '../../context/AppDataContext';
import { useI18n } from '../../i18n';
import { getTodayIso } from '../../lib/dates';

export function DailyTriggerForm() {
  const { dailyLogs, upsertDailyLog } = useAppData();
  const { t } = useI18n();

  const [selectedDate, setSelectedDate] = useState<string>(getTodayIso());
  const existing = dailyLogs.find((d) => d.log_date === selectedDate);

  const [sleepInput, setSleepInput] = useState<string>('');
  const [stress, setStress] = useState<number | null>(null);
  const [handTension, setHandTension] = useState<number | null>(null);
  const [discomfort, setDiscomfort] = useState<number | null>(null);
  const [skinCondition, setSkinCondition] = useState<number | null>(null);
  const [note, setNote] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);

  useEffect(() => {
    setSleepInput(
      existing?.sleep_hours !== null && existing?.sleep_hours !== undefined
        ? String(existing.sleep_hours)
        : '',
    );
    setStress(existing?.stress_level ?? null);
    setHandTension(existing?.hand_tension ?? null);
    setDiscomfort(existing?.discomfort_level ?? null);
    setSkinCondition(existing?.skin_condition ?? null);
    setNote(existing?.note ?? '');
    setSavedFlag(false);
  }, [selectedDate, existing]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setSavedFlag(false);

    const normalizedSleep = sleepInput.replace(',', '.').trim();
    const parsedSleep =
      normalizedSleep === '' ? null : Number(normalizedSleep);
    const validSleep =
      parsedSleep !== null &&
      Number.isFinite(parsedSleep) &&
      parsedSleep >= 0 &&
      parsedSleep <= 24
        ? Math.round(parsedSleep * 100) / 100
        : null;

    try {
      await upsertDailyLog(selectedDate, {
        sleep_hours: validSleep,
        stress_level: stress,
        hand_tension: handTension,
        discomfort_level: discomfort,
        skin_condition: skinCondition,
        note: note.trim(),
      });
      setSavedFlag(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-[#1C1C1A]">
            Ежедневный лог триггеров
          </h2>
          <p className="mt-0.5 text-xs text-[#6B6B66]">
            Сон, стресс, напряжение рук, уровень дискомфорта и состояние кожи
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

      <form onSubmit={handleSubmit} className="mt-5 space-y-5">
        {/* Sleep hours */}
        <div className="max-w-xs">
          <label
            htmlFor="trigger-sleep"
            className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[#1C1C1A]"
          >
            <Moon className="h-3.5 w-3.5 text-[#3B6E5C]" />
            <span>Сон (часов)</span>
          </label>
          <input
            id="trigger-sleep"
            type="text"
            inputMode="decimal"
            value={sleepInput}
            onChange={(e) => setSleepInput(e.target.value)}
            placeholder="например, 7.5"
            className="tabular-nums w-full rounded-xl border border-[#E8E8E4] bg-[#FAFAF8] px-3.5 py-2.5 text-sm text-[#1C1C1A] placeholder:text-[#989892] focus:border-[#3B6E5C] focus:bg-white focus:outline-none"
          />
        </div>

        <ScaleSelector
          label="Стресс (1–10)"
          value={stress}
          min={1}
          max={10}
          lowHint="1 — спокойно"
          highHint="10 — высокий"
          onChange={setStress}
        />

        <ScaleSelector
          label="Напряжение рук (1–10)"
          value={handTension}
          min={1}
          max={10}
          lowHint="1 — свободно"
          highHint="10 — сильная скованность"
          onChange={setHandTension}
        />

        <ScaleSelector
          label="Дискомфорт / боль (0–10)"
          value={discomfort}
          min={0}
          max={10}
          lowHint="0 — отсутствует"
          highHint="10 — выраженный"
          onChange={setDiscomfort}
        />

        <ScaleSelector
          label="Состояние кожи (1–5)"
          value={skinCondition}
          min={1}
          max={5}
          lowHint="1 — беспокоит"
          highHint="5 — отлично"
          valueCaption={
            skinCondition !== null
              ? `${skinCondition} · ${t.skinLevels[skinCondition as 1 | 2 | 3 | 4 | 5]}`
              : undefined
          }
          onChange={setSkinCondition}
        />

        <div>
          <label
            htmlFor="trigger-note"
            className="mb-1.5 block text-xs font-medium text-[#1C1C1A]"
          >
            Короткая заметка за день
          </label>
          <textarea
            id="trigger-note"
            rows={2}
            maxLength={1000}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Что влияло на самочувствие, нагрузку или отдых сегодня?"
            className="w-full resize-none rounded-xl border border-[#E8E8E4] bg-[#FAFAF8] px-3.5 py-2.5 text-sm text-[#1C1C1A] placeholder:text-[#989892] focus:border-[#3B6E5C] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-end gap-3">
          {savedFlag && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#3B6E5C]">
              <Check className="h-3.5 w-3.5" />
              <span>Лог сохранён</span>
            </span>
          )}
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-[#3B6E5C] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#2F594A] disabled:opacity-50"
          >
            {saving ? t.common.loading : 'Сохранить лог'}
          </button>
        </div>
      </form>
    </Card>
  );
}
