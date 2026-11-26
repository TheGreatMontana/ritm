import { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Bell,
  BellOff,
  Volume2,
  VolumeX,
  SkipForward,
  Coffee,
  Monitor,
} from 'lucide-react';
import { Card } from '../ui/Card';
import { LottieBadge } from '../ui/LottieBadge';
import { useAppData } from '../../context/AppDataContext';
import { formatTimerClock, getTodayIso } from '../../lib/dates';
import {
  getNotificationPermission,
  playGentleChime,
  requestNotificationPermission,
  sendBreakNotification,
  type NotificationPermissionState,
} from '../../lib/notifications';
import type { BreakPhase } from '../../types/domain';

interface Preset {
  label: string;
  workMin: number;
  breakMin: number;
}

const PRESETS: Preset[] = [
  { label: '45 / 5', workMin: 45, breakMin: 5 },
  { label: '50 / 10', workMin: 50, breakMin: 10 },
  { label: '25 / 5', workMin: 25, breakMin: 5 },
];

export function BreakTimerCard() {
  const { breakSessions, recordBreakSession } = useAppData();
  const todayIso = getTodayIso();

  const [workMin, setWorkMin] = useState(45);
  const [breakMin, setBreakMin] = useState(5);
  const [phase, setPhase] = useState<BreakPhase>('work');
  const [remainingSec, setRemainingSec] = useState(45 * 60);
  const [running, setRunning] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [notifPermission, setNotifPermission] = useState<NotificationPermissionState>(
    () => getNotificationPermission(),
  );
  const [lastEventBanner, setLastEventBanner] = useState<string | null>(null);

  const endAtRef = useRef<number | null>(null);
  const plannedSec = (phase === 'work' ? workMin : breakMin) * 60;

  const todayCompletedBreaks = breakSessions.filter(
    (s) => s.log_date === todayIso && s.phase === 'break',
  ).length;
  const todayCompletedWork = breakSessions.filter(
    (s) => s.log_date === todayIso && s.phase === 'work',
  ).length;

  useEffect(() => {
    if (!running) {
      document.title = 'Ритм — Привычки и перерывы';
      return;
    }

    const phaseLabel = phase === 'work' ? 'Работа' : 'Перерыв';
    document.title = `${formatTimerClock(remainingSec)} · ${phaseLabel} — Ритм`;

    return () => {
      document.title = 'Ритм — Привычки и перерывы';
    };
  }, [running, remainingSec, phase]);

  useEffect(() => {
    if (!running) return;

    const intervalId = window.setInterval(() => {
      if (endAtRef.current === null) return;
      const diffSec = Math.ceil((endAtRef.current - Date.now()) / 1000);

      if (diffSec <= 0) {
        window.clearInterval(intervalId);
        endAtRef.current = null;
        setRunning(false);

        const finishedPhase = phase;
        const finishedPlanned = (finishedPhase === 'work' ? workMin : breakMin) * 60;

        void recordBreakSession(todayIso, finishedPhase, finishedPlanned, finishedPlanned);

        if (soundEnabled) {
          playGentleChime();
        }

        if (finishedPhase === 'work') {
          sendBreakNotification(
            'Время сделать перерыв',
            `Рабочий блок ${workMin} мин завершён. Отдохните от экрана ${breakMin} мин.`,
          );
          setLastEventBanner(`Рабочий блок завершён — можно начать паузу ${breakMin} мин.`);
          setPhase('break');
          setRemainingSec(breakMin * 60);
        } else {
          sendBreakNotification(
            'Перерыв завершён',
            `Пауза ${breakMin} мин закончилась. Можно спокойно вернуться к делам.`,
          );
          setLastEventBanner(`Перерыв завершён — готов новый блок ${workMin} мин.`);
          setPhase('work');
          setRemainingSec(workMin * 60);
        }
      } else {
        setRemainingSec(diffSec);
      }
    }, 500);

    return () => window.clearInterval(intervalId);
  }, [running, phase, workMin, breakMin, soundEnabled, recordBreakSession, todayIso]);

  const handleToggleRun = () => {
    setLastEventBanner(null);
    if (running) {
      endAtRef.current = null;
      setRunning(false);
    } else {
      endAtRef.current = Date.now() + remainingSec * 1000;
      setRunning(true);
    }
  };

  const handleReset = () => {
    endAtRef.current = null;
    setRunning(false);
    setLastEventBanner(null);
    setRemainingSec((phase === 'work' ? workMin : breakMin) * 60);
  };

  const handleSwitchPhase = (nextPhase: BreakPhase) => {
    endAtRef.current = null;
    setRunning(false);
    setLastEventBanner(null);
    setPhase(nextPhase);
    setRemainingSec((nextPhase === 'work' ? workMin : breakMin) * 60);
  };

  const handleApplyPreset = (preset: Preset) => {
    endAtRef.current = null;
    setRunning(false);
    setLastEventBanner(null);
    setWorkMin(preset.workMin);
    setBreakMin(preset.breakMin);
    setPhase('work');
    setRemainingSec(preset.workMin * 60);
  };

  const handleEnableNotifications = async () => {
    const permission = await requestNotificationPermission();
    setNotifPermission(permission);
    if (permission === 'granted') {
      sendBreakNotification(
        'Уведомления включены',
        'Ритм напомнит системным уведомлением, когда пора сделать перерыв.',
      );
    }
  };

  const progressPct =
    plannedSec > 0 ? Math.min(100, Math.max(0, ((plannedSec - remainingSec) / plannedSec) * 100)) : 0;

  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-[#1C1C1A]">
            Таймер работы и перерывов
          </h2>
          <p className="mt-0.5 text-xs text-[#6B6B66]">
            Цикл {workMin} мин за ПК / {breakMin} мин пауза · сегодня: {todayCompletedWork} раб.,{' '}
            {todayCompletedBreaks} пауз
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSoundEnabled((v) => !v)}
            title={soundEnabled ? 'Выключить мягкий сигнал' : 'Включить мягкий сигнал'}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E8E8E4] bg-[#FAFAF8] text-[#6B6B66] transition-colors hover:bg-[#F1F1EE] hover:text-[#1C1C1A]"
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>

          {notifPermission === 'default' && (
            <button
              type="button"
              onClick={() => void handleEnableNotifications()}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#C9DDD4] bg-[#EEF4F1] px-2.5 text-xs font-medium text-[#2F594A] transition-colors hover:bg-[#E2EDE8]"
            >
              <Bell className="h-3.5 w-3.5" />
              <span>Уведомления</span>
            </button>
          )}
          {notifPermission === 'granted' && (
            <span
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E8E8E4] bg-[#FAFAF8] px-2.5 text-[11px] text-[#3B6E5C]"
              title="Браузерные уведомления активны"
            >
              <Bell className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Активны</span>
            </span>
          )}
          {notifPermission === 'denied' && (
            <span
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E8E8E4] bg-[#FAFAF8] px-2.5 text-[11px] text-[#989892]"
              title="Разрешите уведомления в настройках браузера"
            >
              <BellOff className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Откл.</span>
            </span>
          )}
        </div>
      </div>

      {/* Phase segmented switch */}
      <div className="mt-4 grid w-full grid-cols-2 rounded-xl border border-[#E8E8E4] bg-[#F7F7F5] p-1 sm:inline-flex sm:w-auto">
        <button
          type="button"
          onClick={() => handleSwitchPhase('work')}
          className={`inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
            phase === 'work'
              ? 'bg-white text-[#1C1C1A] shadow-[0_1px_2px_rgba(0,0,0,0.05)]'
              : 'text-[#6B6B66] hover:text-[#1C1C1A]'
          }`}
        >
          <Monitor className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">За ПК ({workMin}м)</span>
        </button>
        <button
          type="button"
          onClick={() => handleSwitchPhase('break')}
          className={`inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
            phase === 'break'
              ? 'bg-white text-[#2F594A] shadow-[0_1px_2px_rgba(0,0,0,0.05)]'
              : 'text-[#6B6B66] hover:text-[#1C1C1A]'
          }`}
        >
          <Coffee className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">Перерыв ({breakMin}м)</span>
        </button>
      </div>

      {/* Center visual timer + Lottie */}
      <div className="mt-5 flex flex-col items-center gap-4 sm:flex-row sm:justify-between">
        <div className="flex items-center gap-4">
          <LottieBadge
            animationKey={phase === 'work' ? 'pulse' : 'hourglass'}
            size={76}
            playing={running}
          />
          <div>
            <div className="tabular-nums text-4xl font-semibold tracking-tight text-[#1C1C1A]">
              {formatTimerClock(remainingSec)}
            </div>
            <p className="mt-1 text-xs text-[#6B6B66]">
              {phase === 'work'
                ? running
                  ? 'Спокойная концентрация. Напомним о паузе.'
                  : 'Готов к запуску рабочего интервала.'
                : running
                  ? 'Отведите взгляд от экрана и немного разомнитесь.'
                  : 'Короткий перерыв без экрана.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleRun}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#3B6E5C] px-4 text-sm font-medium text-white transition-colors hover:bg-[#2F594A]"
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
            onClick={handleReset}
            aria-label="Сбросить таймер"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E8E8E4] bg-[#FAFAF8] text-[#6B6B66] transition-colors hover:bg-[#F1F1EE] hover:text-[#1C1C1A]"
          >
            <RotateCcw className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => handleSwitchPhase(phase === 'work' ? 'break' : 'work')}
            aria-label="Переключить фазу"
            title="Переключить на следующую фазу"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E8E8E4] bg-[#FAFAF8] text-[#6B6B66] transition-colors hover:bg-[#F1F1EE] hover:text-[#1C1C1A]"
          >
            <SkipForward className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Linear progress track */}
      <div className="mt-5 h-1.5 w-full overflow-hidden rounded-full bg-[#F1F1EE]">
        <div
          className="h-full rounded-full bg-[#3B6E5C] transition-all duration-500"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {lastEventBanner && (
        <div className="mt-3 rounded-xl border border-[#C9DDD4] bg-[#EEF4F1] px-3.5 py-2 text-xs text-[#2F594A]">
          {lastEventBanner}
        </div>
      )}

      {/* Presets */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#F1F1EE] pt-3">
        <span className="text-[11px] text-[#989892]">Ритм (работа / пауза, мин):</span>
        <div className="flex flex-wrap items-center gap-1.5">
          {PRESETS.map((preset) => {
            const isSelected = workMin === preset.workMin && breakMin === preset.breakMin;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => handleApplyPreset(preset)}
                className={`tabular-nums rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                  isSelected
                    ? 'border-[#C9DDD4] bg-[#EEF4F1] text-[#2F594A]'
                    : 'border-[#E8E8E4] bg-white text-[#6B6B66] hover:bg-[#F7F7F5]'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>
    </Card>
  );
}
