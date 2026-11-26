import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useAuth } from './AuthContext';
import {
  createDefaultUserGoals,
  createDemoRepository,
  createSupabaseRepository,
  type AppDataSnapshot,
  type DataRepository,
} from '../lib/repository';
import type {
  AiReview,
  BreakPhase,
  DailyLog,
  DailyLogPatch,
  MealLogInput,
  MealPreset,
  MealPresetInput,
  Routine,
  RoutineInput,
  UserGoals,
  UserGoalsPatch,
} from '../types/domain';

interface AppDataContextValue extends AppDataSnapshot {
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  createRoutine: (input: RoutineInput) => Promise<Routine>;
  updateRoutine: (id: string, input: Partial<RoutineInput>) => Promise<Routine>;
  deleteRoutine: (id: string) => Promise<void>;
  toggleRoutineCompletion: (
    routineId: string,
    logDate: string,
    actualDurationSec?: number | null,
  ) => Promise<boolean>;
  markRoutineCompleted: (
    routineId: string,
    logDate: string,
    actualDurationSec?: number | null,
  ) => Promise<void>;
  upsertDailyLog: (logDate: string, patch: DailyLogPatch) => Promise<DailyLog>;
  upsertUserGoals: (patch: UserGoalsPatch) => Promise<UserGoals>;
  createMealLog: (input: MealLogInput) => Promise<void>;
  deleteMealLog: (id: string) => Promise<void>;
  createMealPreset: (input: MealPresetInput) => Promise<MealPreset>;
  deleteMealPreset: (id: string) => Promise<void>;
  recordBreakSession: (
    logDate: string,
    phase: BreakPhase,
    plannedSec: number,
    completedSec: number,
  ) => Promise<void>;
  saveAiReview: (input: {
    period_start: string;
    period_end: string;
    summary_markdown: string;
    review_markdown: string;
    model_name: string;
  }) => Promise<AiReview>;
}

const emptySnapshot: AppDataSnapshot = {
  routines: [],
  completions: [],
  dailyLogs: [],
  mealLogs: [],
  mealPresets: [],
  breakSessions: [],
  aiReviews: [],
  userGoals: createDefaultUserGoals(),
};

const AppDataContext = createContext<AppDataContextValue | null>(null);

export function AppDataProvider({ children }: { children: ReactNode }) {
  const { mode, user } = useAuth();
  const [data, setData] = useState<AppDataSnapshot>(emptySnapshot);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const repo = useMemo<DataRepository | null>(() => {
    if (mode === 'supabase' && user) {
      return createSupabaseRepository(user.id);
    }
    if (mode === 'demo') {
      return createDemoRepository();
    }
    return null;
  }, [mode, user]);

  const refresh = useCallback(async () => {
    if (!repo) {
      setData(emptySnapshot);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const snapshot = await repo.loadAll();
      setData(snapshot);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка загрузки данных');
    } finally {
      setLoading(false);
    }
  }, [repo]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const createRoutine = useCallback(
    async (input: RoutineInput) => {
      if (!repo) throw new Error('Нет активного хранилища');
      const created = await repo.createRoutine(input);
      setData((prev) => ({ ...prev, routines: [...prev.routines, created] }));
      return created;
    },
    [repo],
  );

  const updateRoutine = useCallback(
    async (id: string, input: Partial<RoutineInput>) => {
      if (!repo) throw new Error('Нет активного хранилища');
      const updated = await repo.updateRoutine(id, input);
      setData((prev) => ({
        ...prev,
        routines: prev.routines.map((r) => (r.id === id ? updated : r)),
      }));
      return updated;
    },
    [repo],
  );

  const deleteRoutine = useCallback(
    async (id: string) => {
      if (!repo) throw new Error('Нет активного хранилища');
      await repo.deleteRoutine(id);
      setData((prev) => ({
        ...prev,
        routines: prev.routines.filter((r) => r.id !== id),
        completions: prev.completions.filter((c) => c.routine_id !== id),
      }));
    },
    [repo],
  );

  const toggleRoutineCompletion = useCallback(
    async (routineId: string, logDate: string, actualDurationSec?: number | null) => {
      if (!repo) throw new Error('Нет активного хранилища');
      const res = await repo.toggleCompletion(routineId, logDate, actualDurationSec);
      setData((prev) => {
        if (res.completed && res.record) {
          return { ...prev, completions: [res.record, ...prev.completions] };
        }
        return {
          ...prev,
          completions: prev.completions.filter(
            (c) => !(c.routine_id === routineId && c.log_date === logDate),
          ),
        };
      });
      return res.completed;
    },
    [repo],
  );

  const markRoutineCompleted = useCallback(
    async (routineId: string, logDate: string, actualDurationSec?: number | null) => {
      const already = data.completions.some(
        (c) => c.routine_id === routineId && c.log_date === logDate,
      );
      if (!already) {
        await toggleRoutineCompletion(routineId, logDate, actualDurationSec);
      }
    },
    [data.completions, toggleRoutineCompletion],
  );

  const upsertDailyLog = useCallback(
    async (logDate: string, patch: DailyLogPatch) => {
      if (!repo) throw new Error('Нет активного хранилища');
      const saved = await repo.upsertDailyLog(logDate, patch);
      setData((prev) => {
        const exists = prev.dailyLogs.some((d) => d.log_date === logDate);
        const nextLogs = exists
          ? prev.dailyLogs.map((d) => (d.log_date === logDate ? saved : d))
          : [saved, ...prev.dailyLogs].sort((a, b) =>
              b.log_date.localeCompare(a.log_date),
            );
        return { ...prev, dailyLogs: nextLogs };
      });
      return saved;
    },
    [repo],
  );

  const upsertUserGoals = useCallback(
    async (patch: UserGoalsPatch) => {
      if (!repo) throw new Error('Нет активного хранилища');
      const saved = await repo.upsertUserGoals(patch);
      setData((prev) => ({ ...prev, userGoals: saved }));
      return saved;
    },
    [repo],
  );

  const createMealLog = useCallback(
    async (input: MealLogInput) => {
      if (!repo) throw new Error('Нет активного хранилища');
      const created = await repo.createMealLog(input);
      setData((prev) => ({ ...prev, mealLogs: [created, ...prev.mealLogs] }));
    },
    [repo],
  );

  const deleteMealLog = useCallback(
    async (id: string) => {
      if (!repo) throw new Error('Нет активного хранилища');
      await repo.deleteMealLog(id);
      setData((prev) => ({
        ...prev,
        mealLogs: prev.mealLogs.filter((m) => m.id !== id),
      }));
    },
    [repo],
  );

  const createMealPreset = useCallback(
    async (input: MealPresetInput) => {
      if (!repo) throw new Error('Нет активного хранилища');
      const created = await repo.createMealPreset(input);
      setData((prev) => ({ ...prev, mealPresets: [created, ...prev.mealPresets] }));
      return created;
    },
    [repo],
  );

  const deleteMealPreset = useCallback(
    async (id: string) => {
      if (!repo) throw new Error('Нет активного хранилища');
      await repo.deleteMealPreset(id);
      setData((prev) => ({
        ...prev,
        mealPresets: prev.mealPresets.filter((p) => p.id !== id),
      }));
    },
    [repo],
  );

  const recordBreakSession = useCallback(
    async (
      logDate: string,
      phase: BreakPhase,
      plannedSec: number,
      completedSec: number,
    ) => {
      if (!repo) throw new Error('Нет активного хранилища');
      const created = await repo.recordBreakSession(
        logDate,
        phase,
        plannedSec,
        completedSec,
      );
      setData((prev) => ({
        ...prev,
        breakSessions: [created, ...prev.breakSessions],
      }));
    },
    [repo],
  );

  const saveAiReview = useCallback(
    async (input: {
      period_start: string;
      period_end: string;
      summary_markdown: string;
      review_markdown: string;
      model_name: string;
    }) => {
      if (!repo) throw new Error('Нет активного хранилища');
      const saved = await repo.saveAiReview(input);
      setData((prev) => ({ ...prev, aiReviews: [saved, ...prev.aiReviews] }));
      return saved;
    },
    [repo],
  );

  const value = useMemo<AppDataContextValue>(
    () => ({
      ...data,
      loading,
      error,
      refresh,
      createRoutine,
      updateRoutine,
      deleteRoutine,
      toggleRoutineCompletion,
      markRoutineCompleted,
      upsertDailyLog,
      upsertUserGoals,
      createMealLog,
      deleteMealLog,
      createMealPreset,
      deleteMealPreset,
      recordBreakSession,
      saveAiReview,
    }),
    [
      data,
      loading,
      error,
      refresh,
      createRoutine,
      updateRoutine,
      deleteRoutine,
      toggleRoutineCompletion,
      markRoutineCompleted,
      upsertDailyLog,
      upsertUserGoals,
      createMealLog,
      deleteMealLog,
      createMealPreset,
      deleteMealPreset,
      recordBreakSession,
      saveAiReview,
    ],
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData(): AppDataContextValue {
  const ctx = useContext(AppDataContext);
  if (!ctx) {
    throw new Error('useAppData must be used within AppDataProvider');
  }
  return ctx;
}
