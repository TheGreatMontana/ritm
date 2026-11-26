import { useState } from 'react';
import {
  FileJson,
  Film,
  Image as ImageIcon,
  Pencil,
  Play,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Card } from '../ui/Card';
import { RoutineFormModal } from './RoutineFormModal';
import { RoutineMediaDisplay } from './RoutineMediaDisplay';
import { useAppData } from '../../context/AppDataContext';
import { useI18n } from '../../i18n';
import { formatRoutineSchedule } from '../../lib/dates';
import { MEDIA_TYPE_LABELS_RU } from '../../lib/media';
import type {
  Routine,
  RoutineMediaType,
  SelectableRoutineCategory,
} from '../../types/domain';

interface RoutinesViewProps {
  onStartFocus: (routine: Routine) => void;
}

type CategoryFilter = 'all' | SelectableRoutineCategory;

const FILTER_CATEGORIES: CategoryFilter[] = [
  'all',
  'break',
  'breathing',
  'movement',
  'warmup',
  'habit',
];

function matchesCategoryFilter(routine: Routine, filter: CategoryFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'habit') {
    return (
      routine.category === 'habit' ||
      routine.category === 'hydration' ||
      routine.category === 'focus' ||
      routine.category === 'custom'
    );
  }
  return routine.category === filter;
}

function MediaTypeBadge({ mediaType }: { mediaType: RoutineMediaType }) {
  const Icon =
    mediaType === 'custom_lottie'
      ? FileJson
      : mediaType === 'gif_url'
        ? ImageIcon
        : mediaType === 'video_url'
          ? Film
          : Sparkles;

  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-[#E8E8E4] bg-[#FAFAF8] px-2 py-0.5 text-[10px] font-medium text-[#6B6B66]">
      <Icon className="h-2.5 w-2.5 text-[#3B6E5C]" />
      <span>{MEDIA_TYPE_LABELS_RU[mediaType]}</span>
    </span>
  );
}

export function RoutinesView({ onStartFocus }: RoutinesViewProps) {
  const { routines, createRoutine, updateRoutine, deleteRoutine } = useAppData();
  const { t } = useI18n();

  const [filter, setFilter] = useState<CategoryFilter>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Routine | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const visibleRoutines = routines.filter((r) => matchesCategoryFilter(r, filter));

  const handleOpenCreate = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (routine: Routine) => {
    setEditing(routine);
    setModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    await deleteRoutine(id);
    setConfirmDeleteId(null);
  };

  return (
    <div className="space-y-5">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#1C1C1A]">
              Личный конструктор рутин
            </h2>
            <p className="mt-0.5 text-xs text-[#6B6B66]">
              Добавляйте свои привычки, паузы и активности с удобными подходами и визуализацией
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#3B6E5C] px-3.5 py-2 text-xs font-medium text-white transition-all hover:bg-[#2F594A] active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" />
            <span>Добавить рутину</span>
          </button>
        </div>

        {/* Horizontal compact category filter strip */}
        <div className="-mx-1 mt-4 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {FILTER_CATEGORIES.map((cat) => {
            const active = filter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setFilter(cat)}
                className={`min-h-[34px] shrink-0 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  active
                    ? 'border-[#3B6E5C] bg-[#EEF4F1] text-[#2F594A]'
                    : 'border-[#E8E8E4] bg-[#FAFAF8] text-[#6B6B66] hover:bg-[#F1F1EE]'
                }`}
              >
                {cat === 'all' ? 'Все' : t.categories[cat]}
              </button>
            );
          })}
        </div>
      </Card>

      {visibleRoutines.length === 0 ? (
        <Card className="text-center">
          <p className="text-sm text-[#6B6B66]">
            В этой категории пока нет ваших рутин.
          </p>
          <button
            type="button"
            onClick={handleOpenCreate}
            className="mt-3 inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#C9DDD4] bg-[#EEF4F1] px-3.5 py-2 text-xs font-medium text-[#2F594A] hover:bg-[#E2EDE8]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Добавить активность</span>
          </button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          {visibleRoutines.map((routine) => {
            const summaryText = routine.instructions?.trim() || routine.note.trim();
            const scheduleBadge = formatRoutineSchedule({
              duration_sec: routine.duration_sec,
              sets_count: routine.sets_count,
              rest_seconds: routine.rest_seconds,
            });

            return (
              <Card key={routine.id} padding="sm" className="flex flex-col justify-between">
                <div className="flex items-start gap-3">
                  <div className="shrink-0 rounded-xl border border-[#E8E8E4] bg-[#FAFAF8] p-1">
                    <RoutineMediaDisplay
                      mediaType={routine.media_type}
                      animationKey={routine.animation_key}
                      mediaUrl={routine.media_url}
                      customLottieJson={routine.custom_lottie_json}
                      title={routine.title}
                      playing={false}
                      variant="compact"
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md bg-[#F1F1EE] px-2 py-0.5 text-[11px] font-medium text-[#6B6B66]">
                        {t.categories[routine.category]}
                      </span>
                      <MediaTypeBadge mediaType={routine.media_type} />
                    </div>

                    <h3 className="mt-1.5 text-sm font-semibold text-[#1C1C1A]">
                      {routine.title}
                    </h3>

                    <div className="mt-1.5">
                      <span className="tabular-nums inline-flex items-center rounded-md border border-[#C9DDD4]/70 bg-[#EEF4F1]/70 px-2 py-0.5 text-[11px] font-medium text-[#2F594A]">
                        {scheduleBadge}
                      </span>
                    </div>

                    {summaryText && (
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#6B6B66]">
                        {summaryText}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#F1F1EE] pt-3">
                  <button
                    type="button"
                    onClick={() => onStartFocus(routine)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#C9DDD4] bg-[#EEF4F1] px-3 py-1.5 text-xs font-medium text-[#2F594A] transition-all hover:bg-[#E2EDE8] active:scale-[0.97]"
                  >
                    <Play className="h-3.5 w-3.5" />
                    <span>Экран фокуса</span>
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(routine)}
                      aria-label="Редактировать"
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-[#6B6B66] transition-colors hover:bg-[#F1F1EE] hover:text-[#1C1C1A]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>

                    {confirmDeleteId === routine.id ? (
                      <button
                        type="button"
                        onClick={() => void handleDelete(routine.id)}
                        className="min-h-[34px] rounded-lg border border-[#EED3CE] bg-[#FBEFEE] px-2.5 py-1 text-[11px] font-medium text-[#A84432]"
                      >
                        Удалить?
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(routine.id)}
                        aria-label="Удалить"
                        className="flex h-9 w-9 items-center justify-center rounded-lg text-[#6B6B66] transition-colors hover:bg-[#FBEFEE] hover:text-[#A84432]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <RoutineFormModal
          initial={editing}
          onClose={() => setModalOpen(false)}
          onSubmit={async (input) => {
            if (editing) {
              await updateRoutine(editing.id, input);
            } else {
              await createRoutine(input);
            }
          }}
        />
      )}
    </div>
  );
}
