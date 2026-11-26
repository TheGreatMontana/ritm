export type NavTab = 'today' | 'routines' | 'nutrition' | 'trends';

export type RoutineCategory =
  | 'break'
  | 'breathing'
  | 'movement'
  | 'warmup'
  | 'habit'
  | 'hydration'
  | 'focus'
  | 'custom';

export type SelectableRoutineCategory =
  | 'break'
  | 'breathing'
  | 'movement'
  | 'warmup'
  | 'habit';

export type RoutineMediaType =
  | 'lottie'
  | 'custom_lottie'
  | 'gif_url'
  | 'video_url';

export type LottieAnimationKey =
  | 'hourglass'
  | 'breath'
  | 'wave'
  | 'drop'
  | 'pulse';

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export type MealTriggerTag =
  | 'sweet'
  | 'late_dinner'
  | 'caffeine'
  | 'overeating';

export type MealBalanceTag = 'protein' | 'veggies' | 'whole_food';

export type BreakPhase = 'work' | 'break';

export interface Routine {
  id: string;
  user_id: string;
  title: string;
  note: string;
  duration_sec: number;
  sets_count: number;
  rest_seconds: number;
  instructions: string | null;
  category: RoutineCategory;
  animation_key: LottieAnimationKey;
  media_type: RoutineMediaType;
  media_url: string | null;
  custom_lottie_json: Record<string, unknown> | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface RoutineInput {
  title: string;
  note: string;
  duration_sec: number;
  sets_count: number;
  rest_seconds: number;
  instructions: string | null;
  category: RoutineCategory;
  animation_key: LottieAnimationKey;
  media_type: RoutineMediaType;
  media_url: string | null;
  custom_lottie_json: Record<string, unknown> | null;
}

export interface RoutineCompletion {
  id: string;
  user_id: string;
  routine_id: string;
  log_date: string; // YYYY-MM-DD
  actual_duration_sec: number | null;
  completed_at: string;
}

export interface DailyLog {
  id: string;
  user_id: string;
  log_date: string; // YYYY-MM-DD
  weight_kg: number | null;
  water_glasses: number;
  steps: number;
  sleep_hours: number | null;
  stress_level: number | null; // 1..10
  muscle_tension: number | null; // 1..10
  hand_tension: number | null; // 1..10
  discomfort_level: number | null; // 0..10
  skin_condition: number | null; // 1..5
  note: string;
  created_at: string;
  updated_at: string;
}

export interface DailyLogPatch {
  weight_kg?: number | null;
  water_glasses?: number;
  steps?: number;
  sleep_hours?: number | null;
  stress_level?: number | null;
  muscle_tension?: number | null;
  hand_tension?: number | null;
  discomfort_level?: number | null;
  skin_condition?: number | null;
  note?: string;
}

export interface UserGoals {
  user_id: string;
  steps_goal: number;
  water_goal: number;
  breaks_goal: number;
  updated_at: string;
}

export interface UserGoalsPatch {
  steps_goal?: number;
  water_goal?: number;
  breaks_goal?: number;
}

export interface MealLog {
  id: string;
  user_id: string;
  log_date: string; // YYYY-MM-DD
  logged_at: string;
  meal_type: MealType;
  description: string;
  satiety: number | null; // 1..5
  trigger_tags: MealTriggerTag[];
  balance_tags: MealBalanceTag[];
  note: string;
  created_at: string;
  updated_at: string;
}

export interface MealLogInput {
  log_date: string;
  meal_type: MealType;
  description: string;
  satiety: number | null;
  trigger_tags: MealTriggerTag[];
  balance_tags: MealBalanceTag[];
  note: string;
}

export interface MealPreset {
  id: string;
  user_id: string;
  title: string;
  meal_type: MealType;
  description: string;
  trigger_tags: MealTriggerTag[];
  balance_tags: MealBalanceTag[];
  created_at: string;
}

export interface MealPresetInput {
  title: string;
  meal_type: MealType;
  description: string;
  trigger_tags: MealTriggerTag[];
  balance_tags: MealBalanceTag[];
}

export interface BreakSession {
  id: string;
  user_id: string;
  log_date: string; // YYYY-MM-DD
  phase: BreakPhase;
  planned_sec: number;
  completed_sec: number;
  completed_at: string;
}

export interface AiReview {
  id: string;
  user_id: string;
  period_start: string;
  period_end: string;
  summary_markdown: string;
  review_markdown: string;
  model_name: string;
  created_at: string;
}

export interface FullExportPayload {
  exported_at: string;
  app: string;
  version: string;
  user_goals: UserGoals;
  routines: Routine[];
  routine_completions: RoutineCompletion[];
  daily_logs: DailyLog[];
  meal_logs: MealLog[];
  meal_presets: MealPreset[];
  break_sessions: BreakSession[];
  ai_reviews: AiReview[];
}
