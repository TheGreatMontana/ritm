import { useEffect, useState } from 'react';
import { Settings } from 'lucide-react';
import { Card } from '../ui/Card';
import { GoalsModal } from './GoalsModal';
import { useAppData } from '../../context/AppDataContext';
import { getTodayIso } from '../../lib/dates';

interface RingMetric {
  id: string;
  label: string;
  current: number;
  target: number;
  unit: string;
  color: string;
  track: string;
  radius: number;
}

function formatNumberRu(n: number): string {
  return n.toLocaleString('ru-RU');
}

export function ActivityRingsCard() {
  const {
    routines,
    completions,
    breakSessions,
    dailyLogs,
    userGoals,
    upsertUserGoals,
  } = useAppData();

  const [goalsModalOpen, setGoalsModalOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => setMounted(true));
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const todayIso = getTodayIso();
  const activeRoutines = routines.filter((r) => r.is_active);
  const completedRoutineIds = new Set(
    completions.filter((c) => c.log_date === todayIso).map((c) => c.routine_id),
  );
  const routinesDone = activeRoutines.filter((r) =>
    completedRoutineIds.has(r.id),
  ).length;
  const routinesTotal = activeRoutines.length;

  const breaksDone = breakSessions.filter(
    (s) => s.log_date === todayIso && s.phase === 'break',
  ).length;

  const todayLog = dailyLogs.find((d) => d.log_date === todayIso);
  const waterDone = todayLog?.water_glasses ?? 0;
  const stepsDone = todayLog?.steps ?? 0;

  const rings: RingMetric[] = [
    {
      id: 'routines',
      label: 'Рутины',
      current: routinesDone,
      target: routinesTotal,
      unit: '',
      color: '#3B6E5C',
      track: '#E7EFEA',
      radius: 74,
    },
    {
      id: 'breaks',
      label: 'Перерывы за ПК',
      current: breaksDone,
      target: userGoals.breaks_goal,
      unit: '',
      color: '#B8843B',
      track: '#F3EBDF',
      radius: 60,
    },
    {
      id: 'water',
      label: 'Вода',
      current: waterDone,
      target: userGoals.water_goal,
      unit: 'стак.',
      color: '#4B7C93',
      track: '#E6EFF3',
      radius: 46,
    },
    {
      id: 'steps',
      label: 'Шаги',
      current: stepsDone,
      target: userGoals.steps_goal,
      unit: '',
      color: '#A96250',
      track: '#F3E8E5',
      radius: 32,
    },
  ];

  const ratios = rings.map((r) =>
    r.target > 0 ? Math.min(1, r.current / r.target) : 0,
  );
  const overallPct = Math.round(
    (ratios.reduce((sum, ratio) => sum + ratio, 0) / rings.length) * 100,
  );
  const closedCount = rings.filter(
    (r) => r.target > 0 && r.current >= r.target,
  ).length;

  return (
    <>
      <Card>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#1C1C1A]">Кольца дня</h2>
            <p className="mt-0.5 text-xs text-[#6B6B66]">
              Закрыто {closedCount} из 4 целей · ритм дня {overallPct}%
            </p>
          </div>

          <button
            type="button"
            onClick={() => setGoalsModalOpen(true)}
            aria-label="Настроить цели дня"
            title="Настроить цели дня"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#E8E8E4] bg-[#FAFAF8] text-[#6B6B66] transition-all hover:border-[#D7D7D0] hover:bg-[#F1F1EE] hover:text-[#1C1C1A] active:scale-[0.96]"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:gap-7">
          {/* Concentric SVG Activity Rings */}
          <div className="relative flex h-[176px] w-[176px] shrink-0 items-center justify-center">
            <svg
              viewBox="0 0 176 176"
              className="h-full w-full -rotate-90"
              role="img"
              aria-label={`Кольца дня: общий прогресс ${overallPct}%`}
            >
              {rings.map((ring, idx) => {
                const circumference = 2 * Math.PI * ring.radius;
                const ratio = mounted ? ratios[idx] : 0;
                const dashOffset = circumference * (1 - ratio);

                return (
                  <g key={ring.id}>
                    <circle
                      cx="88"
                      cy="88"
                      r={ring.radius}
                      fill="none"
                      stroke={ring.track}
                      strokeWidth="9.5"
                    />
                    <circle
                      cx="88"
                      cy="88"
                      r={ring.radius}
                      fill="none"
                      stroke={ring.color}
                      strokeWidth="9.5"
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      strokeDashoffset={dashOffset}
                      className="ring-stroke-transition"
                    />
                  </g>
                );
              })}
            </svg>

            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="tabular-nums text-lg font-semibold leading-none text-[#1C1C1A]">
                {overallPct}%
              </span>
            </div>
          </div>

          {/* Compact numeric summary grid */}
          <div className="grid w-full flex-1 grid-cols-2 gap-2.5">
            {rings.map((ring, idx) => {
              const pct = Math.round(ratios[idx] * 100);
              const isClosed = ring.target > 0 && ring.current >= ring.target;

              return (
                <div
                  key={ring.id}
                  className="rounded-xl border border-[#E8E8E4] bg-[#FAFAF8] px-3 py-2.5 transition-colors hover:border-[#DCDCD6]"
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="flex min-w-0 items-center gap-1.5 text-xs font-medium text-[#4C4C47]">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: ring.color }}
                      />
                      <span className="truncate">{ring.label}</span>
                    </span>
                    <span
                      className="tabular-nums shrink-0 text-[11px] font-medium"
                      style={{ color: isClosed ? ring.color : '#989892' }}
                    >
                      {pct}%
                    </span>
                  </div>

                  <div className="tabular-nums mt-1.5 flex items-baseline gap-1 text-sm font-semibold text-[#1C1C1A]">
                    <span>{formatNumberRu(ring.current)}</span>
                    <span className="text-xs font-normal text-[#989892]">
                      / {formatNumberRu(ring.target)}
                      {ring.unit ? ` ${ring.unit}` : ''}
                    </span>
                  </div>

                  <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-[#ECECE7]">
                    <div
                      className="h-full rounded-full transition-all duration-500 ease-out"
                      style={{
                        width: `${mounted ? pct : 0}%`,
                        backgroundColor: ring.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </Card>

      {goalsModalOpen && (
        <GoalsModal
          goals={userGoals}
          onClose={() => setGoalsModalOpen(false)}
          onSave={async (patch) => {
            await upsertUserGoals(patch);
          }}
        />
      )}
    </>
  );
}
