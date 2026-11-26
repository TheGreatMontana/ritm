import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  FileText,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  X,
} from 'lucide-react';
import { RoutineMediaDisplay } from './RoutineMediaDisplay';
import { useAppData } from '../../context/AppDataContext';
import { useI18n } from '../../i18n';
import { formatTimerClock, getTodayIso } from '../../lib/dates';
import { playGentleChime, sendBreakNotification } from '../../lib/notifications';
import type { Routine } from '../../types/domain';

interface FocusTimerModalProps {
  routine: Routine;
  onClose: () => void;
}

type IntervalPhase = 'active' | 'rest';

export function FocusTimerModal({ routine, onClose }: FocusTimerModalProps) {
  const { markRoutineCompleted } = useAppData();
  const { t } = useI18n();
  const todayIso = getTodayIso();

  const setsTotal = Math.max(1, routine.sets_count || 1);
  const activeSec = Math.max(5, routine.duration_sec || 60);
  const restSec = setsTotal > 1 ? Math.max(0, routine.rest_seconds || 0) : 0;

  const [phase, setPhase] = useState<IntervalPhase>('active');
  const [currentSet, setCurrentSet] = useState<number>(1);
  const [remainingSec, setRemainingSec] = useState<number>(activeSec);
  const [running, setRunning] = useState<boolean>(true);
  const [finished, setFinished] = useState<boolean>(false);
  const [notesOpen, setNotesOpen] = useState<boolean>(false);

  const endAtRef = useRef<number | null>(Date.now() + activeSec * 1000);
  const startedAtRef = useRef<number>(Date.now());

  const notesContent = routine.instructions?.trim() || routine.note.trim() || '';

  const finishRoutine = useCallback(() => {
    endAtRef.current = null;
    setRemainingSec(0);
    setRunning(false);
    setFinished(true);
    playGentleChime();
    sendBreakNotification('Рутина завершена', routine.title);
    const elapsedSec = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
    void markRoutineCompleted(routine.id, todayIso, elapsedSec);
  }, [markRoutineCompleted, routine.id, routine.title, todayIso]);

  const advancePhase = useCallback(
    (playChime: boolean) => {
      if (phase === 'active') {
        if (currentSet < setsTotal) {
          if (playChime) playGentleChime();
          if (restSec > 0) {
            setPhase('rest');
            setRemainingSec(restSec);
            endAtRef.current = Date.now() + restSec * 1000;
            setRunning(true);
            return;
          }
          setCurrentSet((s) => s + 1);
          setPhase('active');
          setRemainingSec(activeSec);
          endAtRef.current = Date.now() + activeSec * 1000;
          setRunning(true);
          return;
        }
        finishRoutine();
        return;
      }

      // Leaving rest phase -> start next active set
      if (playChime) playGentleChime();
      setCurrentSet((s) => Math.min(setsTotal, s + 1));
      setPhase('active');
      setRemainingSec(activeSec);
      endAtRef.current = Date.now() + activeSec * 1000;
      setRunning(true);
    },
    [phase, currentSet, setsTotal, restSec, activeSec, finishRoutine],
  );

  useEffect(() => {
    if (!running || finished) return;

    const id = window.setInterval(() => {
      if (endAtRef.current === null) return;
      const diff = Math.ceil((endAtRef.current - Date.now()) / 1000);
      if (diff <= 0) {
        window.clearInterval(id);
        advancePhase(true);
      } else {
        setRemainingSec(diff);
      }
    }, 250);

    return () => window.clearInterval(id);
  }, [running, finished, advancePhase]);

  const handleToggle = () => {
    if (finished) return;
    if (running) {
      endAtRef.current = null;
      setRunning(false);
    } else {
      endAtRef.current = Date.now() + remainingSec * 1000;
      setRunning(true);
    }
  };

  const handleSkipPhase = () => {
    if (finished) return;
    advancePhase(false);
  };

  const handleReset = () => {
    setFinished(false);
    setPhase('active');
    setCurrentSet(1);
    setRemainingSec(activeSec);
    endAtRef.current = null;
    startedAtRef.current = Date.now();
    setRunning(false);
  };

  const handleCompleteNow = async () => {
    endAtRef.current = null;
    setRunning(false);
    setFinished(true);
    const elapsedSec = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
    await markRoutineCompleted(routine.id, todayIso, elapsedSec);
    onClose();
  };

  const currentPhaseTotal = phase === 'active' ? activeSec : Math.max(1, restSec);
  const progressPct = Math.min(
    100,
    Math.max(0, ((currentPhaseTotal - remainingSec) / currentPhaseTotal) * 100),
  );

  const isRest = phase === 'rest' && !finished;
  const isMediaWide =
    routine.media_type === 'gif_url' || routine.media_type === 'video_url';

  return (
    <div
      className={`animate-backdrop-in safe-top safe-bottom fixed inset-0 z-50 flex flex-col overflow-y-auto transition-colors duration-300 ${
        isRest ? 'bg-[#F6F3EC]' : 'bg-[#F7F7F5]'
      }`}
      role="dialog"
      aria-modal="true"
      aria-label={`Фокус: ${routine.title}`}
    >
      {/* Top status bar */}
      <div className="mx-auto flex w-full max-w-2xl items-center justify-between gap-2 px-4 py-4 sm:px-5">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
              isRest
                ? 'border-[#E6D5B8] bg-[#FBF5EA] text-[#8A6021]'
                : 'border-[#C9DDD4] bg-[#EEF4F1] text-[#2F594A]'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isRest ? 'bg-[#B8843B]' : 'bg-[#3B6E5C]'
              }`}
            />
            <span>{finished ? 'Завершено' : isRest ? 'Отдых' : 'Активность'}</span>
          </span>

          {setsTotal > 1 && (
            <span className="tabular-nums rounded-full border border-[#E8E8E4] bg-white px-3 py-1 text-xs font-medium text-[#4C4C47]">
              Подход {currentSet} из {setsTotal}
            </span>
          )}

          <span className="hidden rounded-full border border-[#E8E8E4] bg-white px-3 py-1 text-xs text-[#6B6B66] sm:inline-flex">
            {t.categories[routine.category]}
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E8E8E4] bg-white text-[#6B6B66] transition-colors hover:text-[#1C1C1A]"
          aria-label="Закрыть экран фокуса"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Main centered focus canvas */}
      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center px-5 pb-8 text-center">
        {/* Media stage */}
        {isMediaWide ? (
          <div className="flex w-full max-w-md items-center justify-center rounded-2xl border border-[#E8E8E4] bg-white p-3 shadow-[0_2px_10px_rgba(28,28,26,0.03)]">
            <RoutineMediaDisplay
              mediaType={routine.media_type}
              animationKey={routine.animation_key}
              mediaUrl={routine.media_url}
              customLottieJson={routine.custom_lottie_json}
              title={routine.title}
              playing={running && !finished && !isRest}
              variant="stage"
            />
          </div>
        ) : (
          <div
            className={`flex h-44 w-44 items-center justify-center rounded-full border bg-white shadow-[0_2px_10px_rgba(28,28,26,0.03)] transition-colors duration-300 sm:h-48 sm:w-48 ${
              isRest ? 'border-[#E6D5B8]' : 'border-[#E8E8E4]'
            }`}
          >
            <RoutineMediaDisplay
              mediaType={routine.media_type}
              animationKey={isRest ? 'breath' : routine.animation_key}
              mediaUrl={routine.media_url}
              customLottieJson={routine.custom_lottie_json}
              title={routine.title}
              playing={running && !finished}
              variant="stage"
            />
          </div>
        )}

        <h2 className="mt-6 text-xl font-semibold tracking-tight text-[#1C1C1A]">
          {routine.title}
        </h2>

        {isRest && (
          <p className="mt-1.5 text-xs font-medium text-[#8A6021]">
            Спокойный отдых перед подходом {Math.min(setsTotal, currentSet + 1)} из {setsTotal}
          </p>
        )}

        <div className="tabular-nums mt-5 text-6xl font-semibold tracking-tight text-[#1C1C1A]">
          {formatTimerClock(remainingSec)}
        </div>

        {/* Phase progress bar */}
        <div className="mt-5 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-[#E8E8E4]">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${progressPct}%`,
              backgroundColor: isRest ? '#B8843B' : '#3B6E5C',
            }}
          />
        </div>

        {/* Controls */}
        {finished ? (
          <div className="mt-7 space-y-3">
            <div className="animate-check-pop inline-flex items-center gap-1.5 rounded-full border border-[#C9DDD4] bg-[#EEF4F1] px-4 py-1.5 text-sm font-medium text-[#2F594A]">
              <Check className="h-4 w-4" />
              <span>Отмечено выполненным за сегодня</span>
            </div>
            <div>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] rounded-xl bg-[#3B6E5C] px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#2F594A]"
              >
                Готово
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-7 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={handleToggle}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#3B6E5C] px-5 text-sm font-medium text-white transition-all hover:bg-[#2F594A] active:scale-[0.98]"
            >
              {running ? (
                <>
                  <Pause className="h-4 w-4" />
                  <span>Пауза</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  <span>Старт</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleSkipPhase}
              title="Пропустить текущую фазу"
              className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-[#E8E8E4] bg-white px-3.5 text-xs font-medium text-[#4C4C47] transition-all hover:bg-[#F1F1EE] active:scale-[0.98]"
            >
              <SkipForward className="h-4 w-4" />
              <span>Пропустить</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              aria-label="Сбросить"
              title="Сбросить с начала"
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#E8E8E4] bg-white text-[#6B6B66] transition-colors hover:bg-[#F1F1EE]"
            >
              <RotateCcw className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => void handleCompleteNow()}
              className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-[#C9DDD4] bg-[#EEF4F1] px-4 text-xs font-medium text-[#2F594A] transition-all hover:bg-[#E2EDE8] active:scale-[0.98]"
            >
              <Check className="h-4 w-4" />
              <span>Завершить</span>
            </button>
          </div>
        )}

        {/* Collapsible Personal Instructions / Notes */}
        {notesContent && (
          <div className="mt-6 w-full max-w-md text-left">
            <button
              type="button"
              onClick={() => setNotesOpen((v) => !v)}
              className="flex w-full items-center justify-between rounded-xl border border-[#E8E8E4] bg-white px-4 py-2.5 text-xs font-medium text-[#4C4C47] transition-colors hover:bg-[#FAFAF8]"
            >
              <span className="inline-flex items-center gap-2">
                <FileText className="h-3.5 w-3.5 text-[#3B6E5C]" />
                <span>Личные заметки</span>
              </span>
              {notesOpen ? (
                <ChevronUp className="h-4 w-4 text-[#989892]" />
              ) : (
                <ChevronDown className="h-4 w-4 text-[#989892]" />
              )}
            </button>

            {notesOpen && (
              <div className="animate-tab-enter mt-2 whitespace-pre-wrap rounded-xl border border-[#E8E8E4] bg-white px-4 py-3 text-xs leading-relaxed text-[#4C4C47]">
                {notesContent}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
