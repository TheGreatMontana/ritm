import { supabase } from './supabase';
import type {
  AiReview,
  BreakPhase,
  BreakSession,
  DailyLog,
  DailyLogPatch,
  MealLog,
  MealLogInput,
  MealPreset,
  MealPresetInput,
  Routine,
  RoutineCompletion,
  RoutineInput,
  RoutineMediaType,
  UserGoals,
  UserGoalsPatch,
} from '../types/domain';

const VALID_MEDIA_TYPES = new Set<RoutineMediaType>([
  'lottie',
  'custom_lottie',
  'gif_url',
  'video_url',
]);

function normalizeRoutine(raw: Partial<Routine> & Pick<Routine, 'id' | 'user_id' | 'title'>): Routine {
  const now = new Date().toISOString();
  const setsRaw = Number(raw.sets_count ?? 1);
  const restRaw = Number(raw.rest_seconds ?? 0);
  const durRaw = Number(raw.duration_sec ?? 300);

  return {
    id: raw.id,
    user_id: raw.user_id,
    title: raw.title,
    note: raw.note ?? '',
    duration_sec: Number.isFinite(durRaw) ? Math.max(0, Math.round(durRaw)) : 300,
    sets_count: Number.isFinite(setsRaw)
      ? Math.min(10, Math.max(1, Math.round(setsRaw)))
      : 1,
    rest_seconds: Number.isFinite(restRaw)
      ? Math.min(600, Math.max(0, Math.round(restRaw)))
      : 0,
    instructions:
      typeof raw.instructions === 'string' && raw.instructions.trim()
        ? raw.instructions
        : null,
    category: raw.category ?? 'break',
    animation_key: raw.animation_key ?? 'hourglass',
    media_type:
      raw.media_type && VALID_MEDIA_TYPES.has(raw.media_type)
        ? raw.media_type
        : 'lottie',
    media_url:
      typeof raw.media_url === 'string' && raw.media_url.trim()
        ? raw.media_url.trim()
        : null,
    custom_lottie_json:
      raw.custom_lottie_json && typeof raw.custom_lottie_json === 'object'
        ? raw.custom_lottie_json
        : null,
    sort_order: Number(raw.sort_order ?? 0),
    is_active: raw.is_active ?? true,
    created_at: raw.created_at ?? now,
    updated_at: raw.updated_at ?? now,
  };
}

const DEMO_STORAGE_KEY = 'ritm_demo_store_v1';
const DEMO_USER_ID = '00000000-0000-0000-0000-000000000001';

export const DEFAULT_GOALS = {
  steps_goal: 8000,
  water_goal: 8,
  breaks_goal: 4,
} as const;

export function createDefaultUserGoals(userId: string = DEMO_USER_ID): UserGoals {
  return {
    user_id: userId,
    steps_goal: DEFAULT_GOALS.steps_goal,
    water_goal: DEFAULT_GOALS.water_goal,
    breaks_goal: DEFAULT_GOALS.breaks_goal,
    updated_at: new Date().toISOString(),
  };
}

export interface AppDataSnapshot {
  routines: Routine[];
  completions: RoutineCompletion[];
  dailyLogs: DailyLog[];
  mealLogs: MealLog[];
  mealPresets: MealPreset[];
  breakSessions: BreakSession[];
  aiReviews: AiReview[];
  userGoals: UserGoals;
}

function createUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `local-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

/**
 * Strictly neutral, non-medical starter routines per product boundaries.
 */
function buildDefaultDemoRoutines(): Routine[] {
  const now = new Date().toISOString();
  return [
    normalizeRoutine({
      id: createUuid(),
      user_id: DEMO_USER_ID,
      title: 'Пауза от ноутбука 5 мин',
      note: 'Встать из-за стола, перевести взгляд вдаль и отдохнуть от экрана.',
      duration_sec: 300,
      sets_count: 1,
      rest_seconds: 0,
      instructions: null,
      category: 'break',
      animation_key: 'hourglass',
      media_type: 'lottie',
      media_url: null,
      custom_lottie_json: null,
      sort_order: 1,
      is_active: true,
      created_at: now,
      updated_at: now,
    }),
    normalizeRoutine({
      id: createUuid(),
      user_id: DEMO_USER_ID,
      title: 'Спокойное дыхание 3 мин',
      note: 'Ровные спокойные вдохи и удлинённые выдохи в комфортном темпе.',
      duration_sec: 180,
      sets_count: 1,
      rest_seconds: 0,
      instructions: null,
      category: 'breathing',
      animation_key: 'breath',
      media_type: 'lottie',
      media_url: null,
      custom_lottie_json: null,
      sort_order: 2,
      is_active: true,
      created_at: now,
      updated_at: now,
    }),
    normalizeRoutine({
      id: createUuid(),
      user_id: DEMO_USER_ID,
      title: 'Короткая прогулка 15 мин',
      note: 'Неспешная прогулка на свежем воздухе без телефона в руках.',
      duration_sec: 900,
      sets_count: 1,
      rest_seconds: 0,
      instructions: null,
      category: 'movement',
      animation_key: 'wave',
      media_type: 'lottie',
      media_url: null,
      custom_lottie_json: null,
      sort_order: 3,
      is_active: true,
      created_at: now,
      updated_at: now,
    }),
    normalizeRoutine({
      id: createUuid(),
      user_id: DEMO_USER_ID,
      title: 'Стакан воды',
      note: 'Небольшая пауза, чтобы выпить стакан чистой воды.',
      duration_sec: 60,
      sets_count: 1,
      rest_seconds: 0,
      instructions: null,
      category: 'habit',
      animation_key: 'drop',
      media_type: 'lottie',
      media_url: null,
      custom_lottie_json: null,
      sort_order: 4,
      is_active: true,
      created_at: now,
      updated_at: now,
    }),
  ];
}

function readDemoStore(): AppDataSnapshot {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppDataSnapshot>;
      const fallbackGoals = createDefaultUserGoals(DEMO_USER_ID);
      return {
        routines: (parsed.routines ?? []).map((r) => normalizeRoutine(r)),
        completions: parsed.completions ?? [],
        dailyLogs: (parsed.dailyLogs ?? []).map((d) => ({
          ...d,
          steps: typeof d.steps === 'number' && Number.isFinite(d.steps) ? d.steps : 0,
        })),
        mealLogs: (parsed.mealLogs ?? []).map((m) => ({
          ...m,
          trigger_tags: Array.isArray(m.trigger_tags) ? m.trigger_tags : [],
          balance_tags: Array.isArray(m.balance_tags) ? m.balance_tags : [],
        })),
        mealPresets: (parsed.mealPresets ?? []).map((p) => ({
          ...p,
          trigger_tags: Array.isArray(p.trigger_tags) ? p.trigger_tags : [],
          balance_tags: Array.isArray(p.balance_tags) ? p.balance_tags : [],
        })),
        breakSessions: parsed.breakSessions ?? [],
        aiReviews: parsed.aiReviews ?? [],
        userGoals: parsed.userGoals
          ? {
              ...fallbackGoals,
              ...parsed.userGoals,
            }
          : fallbackGoals,
      };
    }
  } catch {
    // fall through to fresh store
  }

  const initial: AppDataSnapshot = {
    routines: buildDefaultDemoRoutines(),
    completions: [],
    dailyLogs: [],
    mealLogs: [],
    mealPresets: [],
    breakSessions: [],
    aiReviews: [],
    userGoals: createDefaultUserGoals(DEMO_USER_ID),
  };
  writeDemoStore(initial);
  return initial;
}

function writeDemoStore(data: AppDataSnapshot): void {
  try {
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore quota errors
  }
}

export interface DataRepository {
  loadAll(): Promise<AppDataSnapshot>;
  createRoutine(input: RoutineInput): Promise<Routine>;
  updateRoutine(id: string, input: Partial<RoutineInput>): Promise<Routine>;
  deleteRoutine(id: string): Promise<void>;
  toggleCompletion(
    routineId: string,
    logDate: string,
    actualDurationSec?: number | null,
  ): Promise<{ completed: boolean; record?: RoutineCompletion }>;
  upsertDailyLog(logDate: string, patch: DailyLogPatch): Promise<DailyLog>;
  upsertUserGoals(patch: UserGoalsPatch): Promise<UserGoals>;
  createMealLog(input: MealLogInput): Promise<MealLog>;
  deleteMealLog(id: string): Promise<void>;
  createMealPreset(input: MealPresetInput): Promise<MealPreset>;
  deleteMealPreset(id: string): Promise<void>;
  recordBreakSession(
    logDate: string,
    phase: BreakPhase,
    plannedSec: number,
    completedSec: number,
  ): Promise<BreakSession>;
  saveAiReview(input: {
    period_start: string;
    period_end: string;
    summary_markdown: string;
    review_markdown: string;
    model_name: string;
  }): Promise<AiReview>;
}

export function createDemoRepository(): DataRepository {
  return {
    async loadAll() {
      return readDemoStore();
    },

    async createRoutine(input) {
      const store = readDemoStore();
      const now = new Date().toISOString();
      const maxOrder = store.routines.reduce((acc, r) => Math.max(acc, r.sort_order), 0);
      const created = normalizeRoutine({
        id: createUuid(),
        user_id: DEMO_USER_ID,
        title: input.title.trim(),
        note: input.note.trim(),
        duration_sec: input.duration_sec,
        sets_count: input.sets_count,
        rest_seconds: input.rest_seconds,
        instructions: input.instructions?.trim() || null,
        category: input.category,
        animation_key: input.animation_key,
        media_type: input.media_type,
        media_url: input.media_url?.trim() || null,
        custom_lottie_json: input.custom_lottie_json ?? null,
        sort_order: maxOrder + 1,
        is_active: true,
        created_at: now,
        updated_at: now,
      });
      store.routines = [...store.routines, created];
      writeDemoStore(store);
      return created;
    },

    async updateRoutine(id, input) {
      const store = readDemoStore();
      const now = new Date().toISOString();
      let updated: Routine | null = null;
      store.routines = store.routines.map((r) => {
        if (r.id !== id) return r;
        updated = normalizeRoutine({
          ...r,
          ...input,
          title: input.title !== undefined ? input.title.trim() : r.title,
          note: input.note !== undefined ? input.note.trim() : r.note,
          instructions:
            input.instructions !== undefined
              ? (input.instructions?.trim() || null)
              : r.instructions,
          media_url:
            input.media_url !== undefined
              ? (input.media_url?.trim() || null)
              : r.media_url,
          updated_at: now,
        });
        return updated;
      });
      if (!updated) throw new Error('Рутина не найдена');
      writeDemoStore(store);
      return updated;
    },

    async deleteRoutine(id) {
      const store = readDemoStore();
      store.routines = store.routines.filter((r) => r.id !== id);
      store.completions = store.completions.filter((c) => c.routine_id !== id);
      writeDemoStore(store);
    },

    async toggleCompletion(routineId, logDate, actualDurationSec = null) {
      const store = readDemoStore();
      const existing = store.completions.find(
        (c) => c.routine_id === routineId && c.log_date === logDate,
      );
      if (existing) {
        store.completions = store.completions.filter((c) => c.id !== existing.id);
        writeDemoStore(store);
        return { completed: false };
      }
      const record: RoutineCompletion = {
        id: createUuid(),
        user_id: DEMO_USER_ID,
        routine_id: routineId,
        log_date: logDate,
        actual_duration_sec: actualDurationSec,
        completed_at: new Date().toISOString(),
      };
      store.completions = [record, ...store.completions];
      writeDemoStore(store);
      return { completed: true, record };
    },

    async upsertDailyLog(logDate, patch) {
      const store = readDemoStore();
      const now = new Date().toISOString();
      const existing = store.dailyLogs.find((d) => d.log_date === logDate);
      if (existing) {
        const updated: DailyLog = {
          ...existing,
          ...patch,
          updated_at: now,
        };
        store.dailyLogs = store.dailyLogs.map((d) => (d.id === existing.id ? updated : d));
        writeDemoStore(store);
        return updated;
      }

      const created: DailyLog = {
        id: createUuid(),
        user_id: DEMO_USER_ID,
        log_date: logDate,
        weight_kg: patch.weight_kg ?? null,
        water_glasses: patch.water_glasses ?? 0,
        steps: patch.steps ?? 0,
        sleep_hours: patch.sleep_hours ?? null,
        stress_level: patch.stress_level ?? null,
        muscle_tension: patch.muscle_tension ?? null,
        hand_tension: patch.hand_tension ?? null,
        discomfort_level: patch.discomfort_level ?? null,
        skin_condition: patch.skin_condition ?? null,
        note: patch.note ?? '',
        created_at: now,
        updated_at: now,
      };
      store.dailyLogs = [created, ...store.dailyLogs].sort((a, b) =>
        b.log_date.localeCompare(a.log_date),
      );
      writeDemoStore(store);
      return created;
    },

    async upsertUserGoals(patch) {
      const store = readDemoStore();
      const updated: UserGoals = {
        ...store.userGoals,
        ...patch,
        user_id: DEMO_USER_ID,
        updated_at: new Date().toISOString(),
      };
      store.userGoals = updated;
      writeDemoStore(store);
      return updated;
    },

    async createMealLog(input) {
      const store = readDemoStore();
      const now = new Date().toISOString();
      const created: MealLog = {
        id: createUuid(),
        user_id: DEMO_USER_ID,
        log_date: input.log_date,
        logged_at: now,
        meal_type: input.meal_type,
        description: input.description.trim(),
        satiety: input.satiety,
        trigger_tags: input.trigger_tags,
        balance_tags: input.balance_tags,
        note: input.note.trim(),
        created_at: now,
        updated_at: now,
      };
      store.mealLogs = [created, ...store.mealLogs];
      writeDemoStore(store);
      return created;
    },

    async deleteMealLog(id) {
      const store = readDemoStore();
      store.mealLogs = store.mealLogs.filter((m) => m.id !== id);
      writeDemoStore(store);
    },

    async createMealPreset(input) {
      const store = readDemoStore();
      const created: MealPreset = {
        id: createUuid(),
        user_id: DEMO_USER_ID,
        title: input.title.trim(),
        meal_type: input.meal_type,
        description: input.description.trim(),
        trigger_tags: input.trigger_tags,
        balance_tags: input.balance_tags,
        created_at: new Date().toISOString(),
      };
      store.mealPresets = [created, ...store.mealPresets];
      writeDemoStore(store);
      return created;
    },

    async deleteMealPreset(id) {
      const store = readDemoStore();
      store.mealPresets = store.mealPresets.filter((p) => p.id !== id);
      writeDemoStore(store);
    },

    async recordBreakSession(logDate, phase, plannedSec, completedSec) {
      const store = readDemoStore();
      const record: BreakSession = {
        id: createUuid(),
        user_id: DEMO_USER_ID,
        log_date: logDate,
        phase,
        planned_sec: plannedSec,
        completed_sec: completedSec,
        completed_at: new Date().toISOString(),
      };
      store.breakSessions = [record, ...store.breakSessions];
      writeDemoStore(store);
      return record;
    },

    async saveAiReview(input) {
      const store = readDemoStore();
      const record: AiReview = {
        id: createUuid(),
        user_id: DEMO_USER_ID,
        ...input,
        created_at: new Date().toISOString(),
      };
      store.aiReviews = [record, ...store.aiReviews];
      writeDemoStore(store);
      return record;
    },
  };
}

function requireClient() {
  if (!supabase) {
    throw new Error('Supabase client is not configured');
  }
  return supabase;
}

export function createSupabaseRepository(userId: string): DataRepository {
  return {
    async loadAll() {
      const client = requireClient();

      // Seed strictly neutral starter routines once for a brand-new user
      const { count } = await client
        .from('routines')
        .select('id', { count: 'exact', head: true });
      if (count === 0) {
        await client.rpc('seed_default_routines');
      }

      const [
        routinesRes,
        completionsRes,
        dailyLogsRes,
        mealLogsRes,
        breakSessionsRes,
        aiReviewsRes,
        userGoalsRes,
        mealPresetsRes,
      ] = await Promise.all([
        client
          .from('routines')
          .select('*')
          .order('sort_order', { ascending: true })
          .order('created_at', { ascending: true }),
        client
          .from('routine_completions')
          .select('*')
          .order('log_date', { ascending: false })
          .limit(500),
        client
          .from('daily_logs')
          .select('*')
          .order('log_date', { ascending: false })
          .limit(180),
        client
          .from('meal_logs')
          .select('*')
          .order('log_date', { ascending: false })
          .order('logged_at', { ascending: false })
          .limit(300),
        client
          .from('break_sessions')
          .select('*')
          .order('completed_at', { ascending: false })
          .limit(300),
        client
          .from('ai_reviews')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(20),
        client.from('user_goals').select('*').maybeSingle(),
        client
          .from('meal_presets')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(50),
      ]);

      const firstErr =
        routinesRes.error ??
        completionsRes.error ??
        dailyLogsRes.error ??
        mealLogsRes.error ??
        breakSessionsRes.error ??
        aiReviewsRes.error;
      if (firstErr) {
        throw new Error(firstErr.message);
      }

      const defaultGoals = createDefaultUserGoals(userId);
      const rawGoals = userGoalsRes.error ? null : (userGoalsRes.data as Partial<UserGoals> | null);

      return {
        routines: ((routinesRes.data ?? []) as Routine[]).map((r) => normalizeRoutine(r)),
        completions: (completionsRes.data ?? []) as RoutineCompletion[],
        dailyLogs: ((dailyLogsRes.data ?? []) as DailyLog[]).map((d) => ({
          ...d,
          weight_kg: d.weight_kg !== null ? Number(d.weight_kg) : null,
          sleep_hours: d.sleep_hours !== null ? Number(d.sleep_hours) : null,
          steps: d.steps !== null && d.steps !== undefined ? Number(d.steps) : 0,
        })),
        mealLogs: ((mealLogsRes.data ?? []) as MealLog[]).map((m) => ({
          ...m,
          trigger_tags: Array.isArray(m.trigger_tags) ? m.trigger_tags : [],
          balance_tags: Array.isArray(m.balance_tags) ? m.balance_tags : [],
        })),
        mealPresets: mealPresetsRes.error
          ? []
          : ((mealPresetsRes.data ?? []) as MealPreset[]).map((p) => ({
              ...p,
              trigger_tags: Array.isArray(p.trigger_tags) ? p.trigger_tags : [],
              balance_tags: Array.isArray(p.balance_tags) ? p.balance_tags : [],
            })),
        breakSessions: (breakSessionsRes.data ?? []) as BreakSession[],
        aiReviews: (aiReviewsRes.data ?? []) as AiReview[],
        userGoals: rawGoals
          ? {
              user_id: rawGoals.user_id ?? userId,
              steps_goal: Number(rawGoals.steps_goal ?? defaultGoals.steps_goal),
              water_goal: Number(rawGoals.water_goal ?? defaultGoals.water_goal),
              breaks_goal: Number(rawGoals.breaks_goal ?? defaultGoals.breaks_goal),
              updated_at: rawGoals.updated_at ?? defaultGoals.updated_at,
            }
          : defaultGoals,
      };
    },

    async createRoutine(input) {
      const client = requireClient();
      const { data, error } = await client
        .from('routines')
        .insert({
          user_id: userId,
          title: input.title.trim(),
          note: input.note.trim(),
          duration_sec: input.duration_sec,
          sets_count: input.sets_count,
          rest_seconds: input.rest_seconds,
          instructions: input.instructions?.trim() || null,
          category: input.category,
          animation_key: input.animation_key,
          media_type: input.media_type,
          media_url: input.media_url?.trim() || null,
          custom_lottie_json: input.custom_lottie_json ?? null,
        })
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Не удалось создать рутину');
      return normalizeRoutine(data as Routine);
    },

    async updateRoutine(id, input) {
      const client = requireClient();
      const payload: Record<string, unknown> = {};
      if (input.title !== undefined) payload.title = input.title.trim();
      if (input.note !== undefined) payload.note = input.note.trim();
      if (input.duration_sec !== undefined) payload.duration_sec = input.duration_sec;
      if (input.sets_count !== undefined) payload.sets_count = input.sets_count;
      if (input.rest_seconds !== undefined) payload.rest_seconds = input.rest_seconds;
      if (input.instructions !== undefined) {
        payload.instructions = input.instructions?.trim() || null;
      }
      if (input.category !== undefined) payload.category = input.category;
      if (input.animation_key !== undefined) payload.animation_key = input.animation_key;
      if (input.media_type !== undefined) payload.media_type = input.media_type;
      if (input.media_url !== undefined) {
        payload.media_url = input.media_url?.trim() || null;
      }
      if (input.custom_lottie_json !== undefined) {
        payload.custom_lottie_json = input.custom_lottie_json;
      }

      const { data, error } = await client
        .from('routines')
        .update(payload)
        .eq('id', id)
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Не удалось обновить рутину');
      return normalizeRoutine(data as Routine);
    },

    async deleteRoutine(id) {
      const client = requireClient();
      const { error } = await client.from('routines').delete().eq('id', id);
      if (error) throw new Error(error.message);
    },

    async toggleCompletion(routineId, logDate, actualDurationSec = null) {
      const client = requireClient();
      const { data: existing, error: fetchError } = await client
        .from('routine_completions')
        .select('id')
        .eq('routine_id', routineId)
        .eq('log_date', logDate)
        .maybeSingle();

      if (fetchError) throw new Error(fetchError.message);

      if (existing) {
        const { error: delErr } = await client
          .from('routine_completions')
          .delete()
          .eq('id', existing.id);
        if (delErr) throw new Error(delErr.message);
        return { completed: false };
      }

      const { data, error: insErr } = await client
        .from('routine_completions')
        .insert({
          user_id: userId,
          routine_id: routineId,
          log_date: logDate,
          actual_duration_sec: actualDurationSec,
        })
        .select('*')
        .single();

      if (insErr || !data) {
        throw new Error(insErr?.message ?? 'Не удалось отметить выполнение');
      }
      return { completed: true, record: data as RoutineCompletion };
    },

    async upsertDailyLog(logDate, patch) {
      const client = requireClient();
      const { data, error } = await client
        .from('daily_logs')
        .upsert(
          {
            user_id: userId,
            log_date: logDate,
            ...patch,
          },
          { onConflict: 'user_id,log_date' },
        )
        .select('*')
        .single();
      if (error || !data) {
        throw new Error(error?.message ?? 'Не удалось сохранить дневной чек-ин');
      }
      const row = data as DailyLog;
      return {
        ...row,
        weight_kg: row.weight_kg !== null ? Number(row.weight_kg) : null,
        sleep_hours: row.sleep_hours !== null ? Number(row.sleep_hours) : null,
        steps: row.steps !== null && row.steps !== undefined ? Number(row.steps) : 0,
      };
    },

    async upsertUserGoals(patch) {
      const client = requireClient();
      const { data, error } = await client
        .from('user_goals')
        .upsert(
          {
            user_id: userId,
            ...patch,
          },
          { onConflict: 'user_id' },
        )
        .select('*')
        .single();
      if (error || !data) {
        throw new Error(error?.message ?? 'Не удалось сохранить дневные цели');
      }
      const row = data as UserGoals;
      return {
        user_id: row.user_id,
        steps_goal: Number(row.steps_goal),
        water_goal: Number(row.water_goal),
        breaks_goal: Number(row.breaks_goal),
        updated_at: row.updated_at,
      };
    },

    async createMealLog(input) {
      const client = requireClient();
      const { data, error } = await client
        .from('meal_logs')
        .insert({
          user_id: userId,
          log_date: input.log_date,
          meal_type: input.meal_type,
          description: input.description.trim(),
          satiety: input.satiety,
          trigger_tags: input.trigger_tags,
          balance_tags: input.balance_tags,
          note: input.note.trim(),
        })
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Не удалось сохранить приём пищи');
      const row = data as MealLog;
      return {
        ...row,
        trigger_tags: Array.isArray(row.trigger_tags) ? row.trigger_tags : [],
        balance_tags: Array.isArray(row.balance_tags) ? row.balance_tags : [],
      };
    },

    async deleteMealLog(id) {
      const client = requireClient();
      const { error } = await client.from('meal_logs').delete().eq('id', id);
      if (error) throw new Error(error.message);
    },

    async createMealPreset(input) {
      const client = requireClient();
      const { data, error } = await client
        .from('meal_presets')
        .insert({
          user_id: userId,
          title: input.title.trim(),
          meal_type: input.meal_type,
          description: input.description.trim(),
          trigger_tags: input.trigger_tags,
          balance_tags: input.balance_tags,
        })
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Не удалось сохранить шаблон');
      const row = data as MealPreset;
      return {
        ...row,
        trigger_tags: Array.isArray(row.trigger_tags) ? row.trigger_tags : [],
        balance_tags: Array.isArray(row.balance_tags) ? row.balance_tags : [],
      };
    },

    async deleteMealPreset(id) {
      const client = requireClient();
      const { error } = await client.from('meal_presets').delete().eq('id', id);
      if (error) throw new Error(error.message);
    },

    async recordBreakSession(logDate, phase, plannedSec, completedSec) {
      const client = requireClient();
      const { data, error } = await client
        .from('break_sessions')
        .insert({
          user_id: userId,
          log_date: logDate,
          phase,
          planned_sec: plannedSec,
          completed_sec: completedSec,
        })
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Не удалось сохранить сессию');
      return data as BreakSession;
    },

    async saveAiReview(input) {
      const client = requireClient();
      const { data, error } = await client
        .from('ai_reviews')
        .insert({
          user_id: userId,
          ...input,
        })
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Не удалось сохранить AI-разбор');
      return data as AiReview;
    },
  };
}
