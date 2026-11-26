import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Film,
  Image as ImageIcon,
  Link2,
  Minus,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { LOTTIE_ANIMATION_KEYS } from '../../assets/lottie/animations';
import { LottieBadge } from '../ui/LottieBadge';
import { RoutineMediaDisplay } from './RoutineMediaDisplay';
import { useI18n } from '../../i18n';
import {
  isSafeHttpUrl,
  validateCustomLottieText,
} from '../../lib/media';
import type {
  LottieAnimationKey,
  Routine,
  RoutineCategory,
  RoutineInput,
  RoutineMediaType,
  SelectableRoutineCategory,
} from '../../types/domain';

interface RoutineFormModalProps {
  initial?: Routine | null;
  onClose: () => void;
  onSubmit: (input: RoutineInput) => Promise<void>;
}

const SELECTABLE_CATEGORIES: SelectableRoutineCategory[] = [
  'break',
  'breathing',
  'movement',
  'warmup',
  'habit',
];

const DURATION_PRESETS = [
  { label: '30с', sec: 30 },
  { label: '45с', sec: 45 },
  { label: '1м', sec: 60 },
  { label: '3м', sec: 180 },
  { label: '5м', sec: 300 },
  { label: '15м', sec: 900 },
];

const REST_PRESETS = [
  { label: '0с', sec: 0 },
  { label: '15с', sec: 15 },
  { label: '30с', sec: 30 },
  { label: '60с', sec: 60 },
];

type MediaTab = 'builtin' | 'upload' | 'external';

function mapToSelectableCategory(cat?: RoutineCategory): SelectableRoutineCategory {
  if (
    cat === 'break' ||
    cat === 'breathing' ||
    cat === 'movement' ||
    cat === 'warmup' ||
    cat === 'habit'
  ) {
    return cat;
  }
  return 'habit';
}

function initialMediaTab(mediaType?: RoutineMediaType): MediaTab {
  if (mediaType === 'custom_lottie') return 'upload';
  if (mediaType === 'gif_url' || mediaType === 'video_url') return 'external';
  return 'builtin';
}

export function RoutineFormModal({
  initial,
  onClose,
  onSubmit,
}: RoutineFormModalProps) {
  const { t } = useI18n();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [title, setTitle] = useState(initial?.title ?? '');
  const [category, setCategory] = useState<SelectableRoutineCategory>(() =>
    mapToSelectableCategory(initial?.category),
  );
  const [durationSec, setDurationSec] = useState<number>(initial?.duration_sec ?? 300);
  const [setsCount, setSetsCount] = useState<number>(initial?.sets_count ?? 1);
  const [restSeconds, setRestSeconds] = useState<number>(initial?.rest_seconds ?? 0);
  const [instructions, setInstructions] = useState<string>(
    initial?.instructions ?? initial?.note ?? '',
  );

  // Visualization state (3 tabs)
  const [mediaTab, setMediaTab] = useState<MediaTab>(() =>
    initialMediaTab(initial?.media_type),
  );
  const [animationKey, setAnimationKey] = useState<LottieAnimationKey>(
    initial?.animation_key ?? 'hourglass',
  );
  const [customLottieJson, setCustomLottieJson] = useState<Record<string, unknown> | null>(
    initial?.custom_lottie_json ?? null,
  );
  const [customFileInfo, setCustomFileInfo] = useState<string | null>(() =>
    initial?.custom_lottie_json
      ? `${Math.max(1, Math.round(JSON.stringify(initial.custom_lottie_json).length / 1024))} КБ`
      : null,
  );
  const [externalKind, setExternalKind] = useState<'gif_url' | 'video_url'>(
    initial?.media_type === 'video_url' ? 'video_url' : 'gif_url',
  );
  const [mediaUrl, setMediaUrl] = useState<string>(initial?.media_url ?? '');

  const [fileError, setFileError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLottieFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    setFileError(null);
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const result = validateCustomLottieText(text, file.size);
      if (!result.ok) {
        setFileError(result.error);
        return;
      }
      setCustomLottieJson(result.data);
      setCustomFileInfo(`${file.name} · ${Math.max(1, Math.round(result.sizeBytes / 1024))} КБ`);
    } catch {
      setFileError('Не удалось прочитать выбранный файл.');
    } finally {
      event.target.value = '';
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError('Введите название активности.');
      return;
    }
    if (!Number.isFinite(durationSec) || durationSec < 0 || durationSec > 7200) {
      setError('Длительность подхода должна быть от 0 до 7200 секунд.');
      return;
    }
    if (!Number.isFinite(setsCount) || setsCount < 1 || setsCount > 10) {
      setError('Количество подходов должно быть от 1 до 10.');
      return;
    }
    if (!Number.isFinite(restSeconds) || restSeconds < 0 || restSeconds > 600) {
      setError('Отдых между подходами должен быть от 0 до 600 секунд.');
      return;
    }

    let resolvedMediaType: RoutineMediaType = 'lottie';
    let resolvedMediaUrl: string | null = null;
    let resolvedCustomJson: Record<string, unknown> | null = null;

    if (mediaTab === 'upload') {
      if (!customLottieJson) {
        setError('Загрузите валидный .json файл Lottie или выберите встроенную анимацию.');
        return;
      }
      resolvedMediaType = 'custom_lottie';
      resolvedCustomJson = customLottieJson;
    } else if (mediaTab === 'external') {
      const trimmedUrl = mediaUrl.trim();
      if (!trimmedUrl || !isSafeHttpUrl(trimmedUrl)) {
        setError('Укажите корректную ссылку, начинающуюся с https:// или http://.');
        return;
      }
      resolvedMediaType = externalKind;
      resolvedMediaUrl = trimmedUrl;
    }

    const cleanInstructions = instructions.trim();
    const shortNote = cleanInstructions
      ? cleanInstructions.split(/\r?\n/)[0].slice(0, 140)
      : '';

    setSubmitting(true);
    try {
      await onSubmit({
        title: title.trim(),
        note: shortNote,
        duration_sec: Math.round(durationSec),
        sets_count: Math.round(setsCount),
        rest_seconds: setsCount > 1 ? Math.round(restSeconds) : 0,
        instructions: cleanInstructions || null,
        category,
        animation_key: animationKey,
        media_type: resolvedMediaType,
        media_url: resolvedMediaUrl,
        custom_lottie_json: resolvedCustomJson,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось сохранить рутину');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="animate-backdrop-in fixed inset-0 z-50 flex items-end justify-center bg-[#1C1C1A]/35 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={initial ? 'Редактировать рутину' : 'Новая рутина'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-modal-in safe-bottom max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-t-3xl border border-[#E8E8E4] bg-white p-5 shadow-xl sm:rounded-2xl sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-[#1C1C1A]">
            {initial ? 'Редактировать рутину' : 'Новая рутина'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-[#6B6B66] transition-colors hover:bg-[#F1F1EE] hover:text-[#1C1C1A]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          {/* Title */}
          <div>
            <label
              htmlFor="routine-title"
              className="mb-1.5 block text-xs font-medium text-[#6B6B66]"
            >
              Название
            </label>
            <input
              id="routine-title"
              type="text"
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Например, Пауза от ноутбука 5 мин"
              className="w-full rounded-xl border border-[#E8E8E4] bg-[#FAFAF8] px-3.5 py-2.5 text-sm text-[#1C1C1A] placeholder:text-[#989892] focus:border-[#3B6E5C] focus:bg-white focus:outline-none"
            />
          </div>

          {/* Categories */}
          <div>
            <span className="mb-2 block text-xs font-medium text-[#6B6B66]">
              Категория
            </span>
            <div className="flex flex-wrap gap-1.5">
              {SELECTABLE_CATEGORIES.map((cat) => {
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`min-h-[36px] rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? 'border-[#3B6E5C] bg-[#EEF4F1] text-[#2F594A]'
                        : 'border-[#E8E8E4] bg-[#FAFAF8] text-[#6B6B66] hover:bg-[#F1F1EE]'
                    }`}
                  >
                    {t.categories[cat]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Intervals block */}
          <div className="rounded-2xl border border-[#E8E8E4] bg-[#FAFAF8] p-4 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {/* Duration per set */}
              <div>
                <label
                  htmlFor="routine-duration"
                  className="mb-1.5 block text-xs font-medium text-[#6B6B66]"
                >
                  Длительность (сек)
                </label>
                <input
                  id="routine-duration"
                  type="number"
                  min={0}
                  max={7200}
                  step={5}
                  value={durationSec}
                  onChange={(e) => setDurationSec(Number(e.target.value))}
                  className="tabular-nums min-h-[40px] w-full rounded-xl border border-[#E8E8E4] bg-white px-3 py-2 text-sm text-[#1C1C1A] focus:border-[#3B6E5C] focus:outline-none"
                />
              </div>

              {/* Sets count */}
              <div>
                <span className="mb-1.5 block text-xs font-medium text-[#6B6B66]">
                  Подходов (1–10)
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSetsCount((v) => Math.max(1, v - 1))}
                    disabled={setsCount <= 1}
                    aria-label="Уменьшить количество подходов"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E8E8E4] bg-white text-[#1C1C1A] hover:bg-[#F1F1EE] disabled:opacity-40"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={setsCount}
                    onChange={(e) =>
                      setSetsCount(Math.min(10, Math.max(1, Number(e.target.value) || 1)))
                    }
                    aria-label="Количество подходов"
                    className="tabular-nums min-h-[40px] w-full rounded-xl border border-[#E8E8E4] bg-white px-2 py-2 text-center text-sm font-medium text-[#1C1C1A] focus:border-[#3B6E5C] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setSetsCount((v) => Math.min(10, v + 1))}
                    disabled={setsCount >= 10}
                    aria-label="Увеличить количество подходов"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#C9DDD4] bg-[#EEF4F1] text-[#2F594A] hover:bg-[#E2EDE8] disabled:opacity-40"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Rest seconds */}
              <div>
                <label
                  htmlFor="routine-rest"
                  className="mb-1.5 block text-xs font-medium text-[#6B6B66]"
                >
                  Отдых между (сек)
                </label>
                <input
                  id="routine-rest"
                  type="number"
                  min={0}
                  max={600}
                  step={5}
                  disabled={setsCount <= 1}
                  value={setsCount > 1 ? restSeconds : 0}
                  onChange={(e) => setRestSeconds(Number(e.target.value))}
                  className="tabular-nums min-h-[40px] w-full rounded-xl border border-[#E8E8E4] bg-white px-3 py-2 text-sm text-[#1C1C1A] focus:border-[#3B6E5C] focus:outline-none disabled:bg-[#F1F1EE] disabled:text-[#989892]"
                />
              </div>
            </div>

            {/* Quick presets row */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#ECECE7] pt-3">
              <div className="flex flex-wrap items-center gap-1">
                <span className="mr-1 text-[11px] text-[#989892]">Подход:</span>
                {DURATION_PRESETS.map((p) => (
                  <button
                    key={p.sec}
                    type="button"
                    onClick={() => setDurationSec(p.sec)}
                    className={`tabular-nums rounded-md border px-2 py-0.5 text-[11px] transition-colors ${
                      durationSec === p.sec
                        ? 'border-[#C9DDD4] bg-[#EEF4F1] text-[#2F594A]'
                        : 'border-[#E8E8E4] bg-white text-[#6B6B66] hover:bg-[#F7F7F5]'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              {setsCount > 1 && (
                <div className="flex flex-wrap items-center gap-1">
                  <span className="mr-1 text-[11px] text-[#989892]">Отдых:</span>
                  {REST_PRESETS.map((p) => (
                    <button
                      key={p.sec}
                      type="button"
                      onClick={() => setRestSeconds(p.sec)}
                      className={`tabular-nums rounded-md border px-2 py-0.5 text-[11px] transition-colors ${
                        restSeconds === p.sec
                          ? 'border-[#E6D5B8] bg-[#FBF5EA] text-[#8A6021]'
                          : 'border-[#E8E8E4] bg-white text-[#6B6B66] hover:bg-[#F7F7F5]'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Personal instructions / checklist */}
          <div>
            <label
              htmlFor="routine-instructions"
              className="mb-1.5 block text-xs font-medium text-[#6B6B66]"
            >
              Личные заметки / чек-лист выполнения (необязательно)
            </label>
            <textarea
              id="routine-instructions"
              rows={3}
              maxLength={2000}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Ваши напоминания по темпу, дыханию или шагам — появятся в экране фокуса"
              className="w-full resize-y rounded-xl border border-[#E8E8E4] bg-[#FAFAF8] px-3.5 py-2.5 text-sm text-[#1C1C1A] placeholder:text-[#989892] focus:border-[#3B6E5C] focus:bg-white focus:outline-none"
            />
          </div>

          {/* 3-tab Visualization Switcher */}
          <div>
            <span className="mb-2 block text-xs font-medium text-[#6B6B66]">
              Визуализация на экране фокуса
            </span>

            <div className="grid grid-cols-3 rounded-xl border border-[#E8E8E4] bg-[#F7F7F5] p-1">
              <button
                type="button"
                onClick={() => setMediaTab('builtin')}
                className={`inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium transition-colors ${
                  mediaTab === 'builtin'
                    ? 'bg-white text-[#1C1C1A] shadow-[0_1px_2px_rgba(0,0,0,0.05)]'
                    : 'text-[#6B6B66] hover:text-[#1C1C1A]'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Встроенные</span>
              </button>

              <button
                type="button"
                onClick={() => setMediaTab('upload')}
                className={`inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium transition-colors ${
                  mediaTab === 'upload'
                    ? 'bg-white text-[#1C1C1A] shadow-[0_1px_2px_rgba(0,0,0,0.05)]'
                    : 'text-[#6B6B66] hover:text-[#1C1C1A]'
                }`}
              >
                <Upload className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Свой .json</span>
              </button>

              <button
                type="button"
                onClick={() => setMediaTab('external')}
                className={`inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium transition-colors ${
                  mediaTab === 'external'
                    ? 'bg-white text-[#1C1C1A] shadow-[0_1px_2px_rgba(0,0,0,0.05)]'
                    : 'text-[#6B6B66] hover:text-[#1C1C1A]'
                }`}
              >
                <Link2 className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Ссылка</span>
              </button>
            </div>

            {/* Tab 1: Built-in Lottie */}
            {mediaTab === 'builtin' && (
              <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
                {LOTTIE_ANIMATION_KEYS.map((key) => {
                  const selected = animationKey === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setAnimationKey(key)}
                      className={`flex flex-col items-center gap-1.5 rounded-xl border p-2.5 text-center transition-colors ${
                        selected
                          ? 'border-[#3B6E5C] bg-[#EEF4F1]/70'
                          : 'border-[#E8E8E4] bg-[#FAFAF8] hover:border-[#D7D7D0]'
                      }`}
                    >
                      <LottieBadge animationKey={key} size={42} playing={selected} />
                      <span className="text-[10px] leading-tight text-[#4C4C47]">
                        {t.animations[key]}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Tab 2: Upload custom Lottie JSON (<= 300 KB) */}
            {mediaTab === 'upload' && (
              <div className="mt-3 rounded-xl border border-[#E8E8E4] bg-[#FAFAF8] p-4">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={(e) => void handleLottieFileChange(e)}
                  className="hidden"
                />

                {customLottieJson ? (
                  <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-24 w-24 items-center justify-center rounded-xl border border-[#E8E8E4] bg-white p-1">
                        <RoutineMediaDisplay
                          mediaType="custom_lottie"
                          animationKey={animationKey}
                          mediaUrl={null}
                          customLottieJson={customLottieJson}
                          title={title}
                          playing
                          variant="preview"
                        />
                      </div>
                      <div className="text-xs">
                        <p className="font-medium text-[#1C1C1A]">
                          Lottie JSON загружен
                        </p>
                        {customFileInfo && (
                          <p className="mt-0.5 text-[#6B6B66]">{customFileInfo}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="min-h-[36px] rounded-lg border border-[#E8E8E4] bg-white px-3 text-xs font-medium text-[#1C1C1A] hover:bg-[#F1F1EE]"
                      >
                        Заменить
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCustomLottieJson(null);
                          setCustomFileInfo(null);
                          setFileError(null);
                        }}
                        aria-label="Удалить загруженный JSON"
                        className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E8E8E4] bg-white text-[#6B6B66] hover:bg-[#FBEFEE] hover:text-[#A84432]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-3 text-center">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#C9DDD4] bg-[#EEF4F1] px-4 py-2 text-xs font-medium text-[#2F594A] transition-colors hover:bg-[#E2EDE8]"
                    >
                      <Upload className="h-4 w-4" />
                      <span>Выбрать .json файл Lottie</span>
                    </button>
                    <p className="mt-2 text-[11px] text-[#989892]">
                      Поддерживается стандартный Lottie JSON размером до 300 КБ
                    </p>
                  </div>
                )}

                {fileError && (
                  <div className="mt-3 rounded-xl border border-[#EED3CE] bg-[#FBEFEE] px-3 py-2 text-xs text-[#A84432]">
                    {fileError}
                  </div>
                )}
              </div>
            )}

            {/* Tab 3: External GIF / Image or Video URL */}
            {mediaTab === 'external' && (
              <div className="mt-3 space-y-3 rounded-xl border border-[#E8E8E4] bg-[#FAFAF8] p-4">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setExternalKind('gif_url')}
                    className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-colors ${
                      externalKind === 'gif_url'
                        ? 'border-[#3B6E5C] bg-[#EEF4F1] text-[#2F594A]'
                        : 'border-[#E8E8E4] bg-white text-[#6B6B66] hover:bg-[#F1F1EE]'
                    }`}
                  >
                    <ImageIcon className="h-3.5 w-3.5" />
                    <span>GIF / Картинка</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setExternalKind('video_url')}
                    className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-colors ${
                      externalKind === 'video_url'
                        ? 'border-[#3B6E5C] bg-[#EEF4F1] text-[#2F594A]'
                        : 'border-[#E8E8E4] bg-white text-[#6B6B66] hover:bg-[#F1F1EE]'
                    }`}
                  >
                    <Film className="h-3.5 w-3.5" />
                    <span>Видео (MP4 / YouTube)</span>
                  </button>
                </div>

                <div>
                  <label
                    htmlFor="routine-media-url"
                    className="mb-1.5 block text-[11px] font-medium text-[#6B6B66]"
                  >
                    {externalKind === 'gif_url'
                      ? 'Прямая https:// ссылка на GIF или картинку'
                      : 'Ссылка на MP4/WebM или YouTube / Vimeo'}
                  </label>
                  <input
                    id="routine-media-url"
                    type="url"
                    maxLength={2048}
                    value={mediaUrl}
                    onChange={(e) => setMediaUrl(e.target.value)}
                    placeholder={
                      externalKind === 'gif_url'
                        ? 'https://example.com/animation.gif'
                        : 'https://youtu.be/... или https://example.com/clip.mp4'
                    }
                    className="w-full rounded-xl border border-[#E8E8E4] bg-white px-3.5 py-2.5 text-sm text-[#1C1C1A] placeholder:text-[#989892] focus:border-[#3B6E5C] focus:outline-none"
                  />
                </div>

                {mediaUrl.trim() && (
                  <div className="flex items-center justify-center rounded-xl border border-[#E8E8E4] bg-white p-3">
                    <RoutineMediaDisplay
                      mediaType={externalKind}
                      animationKey={animationKey}
                      mediaUrl={mediaUrl.trim()}
                      customLottieJson={null}
                      title={title}
                      playing
                      variant="preview"
                    />
                  </div>
                )}
              </div>
            )}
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
              {t.common.cancel}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[42px] rounded-xl bg-[#3B6E5C] px-4 py-2 text-sm font-medium text-white transition-all hover:bg-[#2F594A] active:scale-[0.98] disabled:opacity-50"
            >
              {submitting ? t.common.loading : t.common.save}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
