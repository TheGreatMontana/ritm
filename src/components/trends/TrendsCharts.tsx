import { useMemo, useState } from 'react';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card } from '../ui/Card';
import { useAppData } from '../../context/AppDataContext';
import { addDaysIso, formatShortDateRu, getLastNDates } from '../../lib/dates';

type RangeDays = 7 | 30;

interface ChartPoint {
  date: string;
  label: string;
  weight: number | null;
  weightMa7: number | null;
  sleep: number | null;
  stress: number | null;
  discomfort: number | null;
}

function calcMean(nums: Array<number | null>): string {
  const valid = nums.filter((n): n is number => n !== null);
  if (valid.length === 0) return '—';
  return (valid.reduce((s, n) => s + n, 0) / valid.length).toFixed(1);
}

function formatWeightDelta(delta: number): string {
  if (Math.abs(delta) < 0.05) return '0.0 кг';
  const sign = delta > 0 ? '+' : '−';
  return `${sign}${Math.abs(delta).toFixed(1)} кг`;
}

export function TrendsCharts() {
  const { dailyLogs, completions } = useAppData();
  const [range, setRange] = useState<RangeDays>(7);

  const {
    series,
    weightPointsCount,
    weightTrendDelta,
    wellbeingPointsCount,
    completionsInPeriod,
  } = useMemo(() => {
    const dates = getLastNDates(range);
    const dateSet = new Set(dates);
    const byDate = new Map(dailyLogs.map((d) => [d.log_date, d]));

    const weightDates = dailyLogs
      .filter((d) => d.weight_kg !== null)
      .map((d) => d.log_date)
      .sort();
    const earliestWeightDate = weightDates[0] ?? null;

    const points: ChartPoint[] = dates.map((iso) => {
      const log = byDate.get(iso);

      // True 7-day trailing moving average across all available dailyLogs
      let weightMa7: number | null = null;
      if (earliestWeightDate && iso >= earliestWeightDate) {
        const windowWeights: number[] = [];
        for (let offset = 0; offset < 7; offset++) {
          const w = byDate.get(addDaysIso(iso, -offset))?.weight_kg;
          if (typeof w === 'number' && Number.isFinite(w)) {
            windowWeights.push(w);
          }
        }
        if (windowWeights.length > 0) {
          const avg =
            windowWeights.reduce((sum, w) => sum + w, 0) / windowWeights.length;
          weightMa7 = Math.round(avg * 100) / 100;
        }
      }

      return {
        date: iso,
        label: formatShortDateRu(iso),
        weight: log?.weight_kg ?? null,
        weightMa7,
        sleep: log?.sleep_hours ?? null,
        stress: log?.stress_level ?? null,
        discomfort: log?.discomfort_level ?? null,
      };
    });

    const maPoints = points
      .map((p) => p.weightMa7)
      .filter((v): v is number => v !== null);
    const rawWeightPoints = points
      .map((p) => p.weight)
      .filter((v): v is number => v !== null);

    let delta: number | null = null;
    if (maPoints.length >= 2) {
      delta = maPoints[maPoints.length - 1] - maPoints[0];
    } else if (rawWeightPoints.length >= 2) {
      delta = rawWeightPoints[rawWeightPoints.length - 1] - rawWeightPoints[0];
    }

    return {
      series: points,
      weightPointsCount: rawWeightPoints.length,
      weightTrendDelta: delta,
      wellbeingPointsCount: points.filter(
        (p) => p.sleep !== null || p.stress !== null || p.discomfort !== null,
      ).length,
      completionsInPeriod: completions.filter((c) => dateSet.has(c.log_date)).length,
    };
  }, [dailyLogs, completions, range]);

  return (
    <div className="space-y-5">
      {/* Range switcher & quick KPI strip */}
      <Card padding="sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#1C1C1A]">Динамика и графики</h2>
            <p className="text-xs text-[#6B6B66]">
              Визуальные наблюдения за выбранный период
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-[#E8E8E4] bg-[#F7F7F5] p-1">
            {([7, 30] as const).map((days) => (
              <button
                key={days}
                type="button"
                onClick={() => setRange(days)}
                className={`rounded-lg px-3 py-1 text-xs font-medium transition-colors ${
                  range === days
                    ? 'bg-white text-[#1C1C1A] shadow-[0_1px_2px_rgba(0,0,0,0.05)]'
                    : 'text-[#6B6B66] hover:text-[#1C1C1A]'
                }`}
              >
                {days} дней
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-xl border border-[#E8E8E4] bg-[#FAFAF8] px-3 py-2.5">
            <div className="text-[11px] text-[#6B6B66]">Средний сон</div>
            <div className="tabular-nums mt-0.5 text-lg font-semibold text-[#1C1C1A]">
              {calcMean(series.map((s) => s.sleep))}
              <span className="ml-1 text-xs font-normal text-[#989892]">ч</span>
            </div>
          </div>
          <div className="rounded-xl border border-[#E8E8E4] bg-[#FAFAF8] px-3 py-2.5">
            <div className="text-[11px] text-[#6B6B66]">Средний стресс</div>
            <div className="tabular-nums mt-0.5 text-lg font-semibold text-[#1C1C1A]">
              {calcMean(series.map((s) => s.stress))}
              <span className="ml-1 text-xs font-normal text-[#989892]">/10</span>
            </div>
          </div>
          <div className="rounded-xl border border-[#E8E8E4] bg-[#FAFAF8] px-3 py-2.5">
            <div className="text-[11px] text-[#6B6B66]">Дискомфорт</div>
            <div className="tabular-nums mt-0.5 text-lg font-semibold text-[#1C1C1A]">
              {calcMean(series.map((s) => s.discomfort))}
              <span className="ml-1 text-xs font-normal text-[#989892]">/10</span>
            </div>
          </div>
          <div className="rounded-xl border border-[#E8E8E4] bg-[#FAFAF8] px-3 py-2.5">
            <div className="text-[11px] text-[#6B6B66]">Рутин выполнено</div>
            <div className="tabular-nums mt-0.5 text-lg font-semibold text-[#3B6E5C]">
              {completionsInPeriod}
            </div>
          </div>
        </div>
      </Card>

      {/* Chart 1: Weight + 7-day Moving Average */}
      <Card>
        <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[#1C1C1A]">
              Динамика веса и тренд (7д)
            </h3>
            <p className="text-xs text-[#6B6B66]">
              Скользящее среднее за 7 дней сглаживает суточные колебания воды
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {weightTrendDelta !== null && (
              <span className="tabular-nums rounded-full border border-[#C9DDD4] bg-[#EEF4F1] px-2.5 py-0.5 text-[11px] font-medium text-[#2F594A]">
                Тренд {range}д: {formatWeightDelta(weightTrendDelta)}
              </span>
            )}
            <span className="tabular-nums text-xs text-[#989892]">
              {weightPointsCount} замеров
            </span>
          </div>
        </div>

        <div className="mb-3 flex flex-wrap items-center gap-4 text-[11px] text-[#6B6B66]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full border border-[#8B8B85] bg-white" />
            Замеры дня
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-4 rounded-full bg-[#3B6E5C]" />
            Среднее за 7 дней
          </span>
        </div>

        {weightPointsCount === 0 ? (
          <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-[#E8E8E4] bg-[#FAFAF8] px-4 text-center text-xs text-[#989892]">
            Добавьте вес в «Быстром чек-ине» на вкладке «Сегодня», чтобы увидеть замеры и линию 7-дневного среднего.
          </div>
        ) : (
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={series} margin={{ top: 8, right: 12, left: -14, bottom: 0 }}>
                <CartesianGrid stroke="#F1F1EE" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#989892', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  interval={range === 30 ? 4 : 0}
                />
                <YAxis
                  domain={['auto', 'auto']}
                  tick={{ fill: '#989892', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid #E8E8E4',
                    backgroundColor: '#FFFFFF',
                    fontSize: 12,
                    boxShadow: '0 4px 12px rgba(28,28,26,0.06)',
                  }}
                  formatter={(value, name) => [
                    value !== null && value !== undefined ? `${value} кг` : '—',
                    name === 'weightMa7' ? 'Среднее 7д' : 'Замер дня',
                  ]}
                />
                <Line
                  type="monotone"
                  dataKey="weight"
                  name="weight"
                  stroke="#C9C9C1"
                  strokeWidth={1.3}
                  strokeDasharray="3 3"
                  dot={{ r: 3.5, fill: '#FFFFFF', stroke: '#8B8B85', strokeWidth: 1.5 }}
                  activeDot={{ r: 4.5, fill: '#FFFFFF', stroke: '#6B6B66', strokeWidth: 1.5 }}
                  connectNulls
                />
                <Line
                  type="monotone"
                  dataKey="weightMa7"
                  name="weightMa7"
                  stroke="#3B6E5C"
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 5, fill: '#2F594A', stroke: '#FFFFFF', strokeWidth: 2 }}
                  connectNulls
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      {/* Chart 2: Stress / Sleep vs Discomfort */}
      <Card>
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[#1C1C1A]">
              Стресс / Сон vs Дискомфорт
            </h3>
            <p className="text-xs text-[#6B6B66]">
              Сопоставление часов сна со стрессом и уровнем дискомфорта за {range} дней
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#6B6B66]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#C9DDD4]" />
              Сон (ч)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#5C6F7E]" />
              Стресс
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#B4533C]" />
              Дискомфорт
            </span>
          </div>
        </div>

        {wellbeingPointsCount === 0 ? (
          <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-[#E8E8E4] bg-[#FAFAF8] px-4 text-center text-xs text-[#989892]">
            Заполните ежедневный лог выше, чтобы сравнить сон, стресс и дискомфорт по дням.
          </div>
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={series}
                margin={{ top: 8, right: 6, left: -18, bottom: 0 }}
              >
                <CartesianGrid stroke="#F1F1EE" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#989892', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  interval={range === 30 ? 4 : 0}
                />
                <YAxis
                  yAxisId="scale"
                  domain={[0, 10]}
                  ticks={[0, 2, 4, 6, 8, 10]}
                  tick={{ fill: '#989892', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="sleep"
                  orientation="right"
                  domain={[0, 12]}
                  ticks={[0, 4, 8, 12]}
                  tick={{ fill: '#989892', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid #E8E8E4',
                    backgroundColor: '#FFFFFF',
                    fontSize: 12,
                    boxShadow: '0 4px 12px rgba(28,28,26,0.06)',
                  }}
                />
                <Bar
                  yAxisId="sleep"
                  dataKey="sleep"
                  name="Сон (ч)"
                  fill="#C9DDD4"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={24}
                />
                <Line
                  yAxisId="scale"
                  type="monotone"
                  dataKey="stress"
                  name="Стресс (1–10)"
                  stroke="#5C6F7E"
                  strokeWidth={2}
                  dot={{ r: 3, fill: '#5C6F7E', strokeWidth: 0 }}
                  connectNulls
                />
                <Line
                  yAxisId="scale"
                  type="monotone"
                  dataKey="discomfort"
                  name="Дискомфорт (0–10)"
                  stroke="#B4533C"
                  strokeWidth={2}
                  dot={{ r: 3, fill: '#B4533C', strokeWidth: 0 }}
                  connectNulls
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>
    </div>
  );
}
