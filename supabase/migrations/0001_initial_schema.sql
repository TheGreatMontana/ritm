-- ============================================================================
-- Ritm PWA — Initial PostgreSQL Schema & Row Level Security (Supabase)
-- Non-medical personal tracker: routines, PC breaks, meal diary, trigger trends
-- Strictly single-owner access via auth.uid() RLS on every table
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- Shared trigger to maintain updated_at timestamps
-- ----------------------------------------------------------------------------
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 1. routines — User-defined personal routines & habits (CRUD constructor)
-- ----------------------------------------------------------------------------
create table if not exists public.routines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 120),
  note text not null default '' check (char_length(note) <= 500),
  duration_sec integer not null default 300 check (duration_sec >= 0 and duration_sec <= 7200),
  category text not null default 'break' check (
    category in ('break', 'breathing', 'movement', 'hydration', 'focus', 'custom')
  ),
  animation_key text not null default 'hourglass' check (
    animation_key in ('hourglass', 'breath', 'wave', 'drop', 'pulse')
  ),
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_routines_user_order
  on public.routines (user_id, is_active, sort_order, created_at);

drop trigger if exists trg_routines_updated_at on public.routines;
create trigger trg_routines_updated_at
  before update on public.routines
  for each row execute function public.handle_updated_at();

alter table public.routines enable row level security;

create policy "routines_select_own"
  on public.routines for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "routines_insert_own"
  on public.routines for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "routines_update_own"
  on public.routines for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "routines_delete_own"
  on public.routines for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- ----------------------------------------------------------------------------
-- 2. routine_completions — Daily completion records for routines
-- ----------------------------------------------------------------------------
create table if not exists public.routine_completions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  routine_id uuid not null references public.routines(id) on delete cascade,
  log_date date not null default current_date,
  actual_duration_sec integer null check (actual_duration_sec is null or actual_duration_sec >= 0),
  completed_at timestamptz not null default now(),
  constraint uq_routine_completions_user_routine_date unique (user_id, routine_id, log_date)
);

create index if not exists idx_routine_completions_user_date
  on public.routine_completions (user_id, log_date desc);

alter table public.routine_completions enable row level security;

create policy "routine_completions_select_own"
  on public.routine_completions for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "routine_completions_insert_own"
  on public.routine_completions for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1
      from public.routines r
      where r.id = routine_id
        and r.user_id = (select auth.uid())
    )
  );

create policy "routine_completions_update_own"
  on public.routine_completions for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1
      from public.routines r
      where r.id = routine_id
        and r.user_id = (select auth.uid())
    )
  );

create policy "routine_completions_delete_own"
  on public.routine_completions for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- ----------------------------------------------------------------------------
-- 3. daily_logs — Daily check-ins and wellbeing / trigger journal
-- ----------------------------------------------------------------------------
create table if not exists public.daily_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  log_date date not null default current_date,
  weight_kg numeric(5, 2) null check (weight_kg is null or (weight_kg >= 20 and weight_kg <= 300)),
  water_glasses smallint not null default 0 check (water_glasses >= 0 and water_glasses <= 30),
  sleep_hours numeric(4, 2) null check (sleep_hours is null or (sleep_hours >= 0 and sleep_hours <= 24)),
  stress_level smallint null check (stress_level is null or stress_level between 1 and 10),
  muscle_tension smallint null check (muscle_tension is null or muscle_tension between 1 and 10),
  hand_tension smallint null check (hand_tension is null or hand_tension between 1 and 10),
  discomfort_level smallint null check (discomfort_level is null or discomfort_level between 0 and 10),
  skin_condition smallint null check (skin_condition is null or skin_condition between 1 and 5),
  note text not null default '' check (char_length(note) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint uq_daily_logs_user_date unique (user_id, log_date)
);

create index if not exists idx_daily_logs_user_date
  on public.daily_logs (user_id, log_date desc);

drop trigger if exists trg_daily_logs_updated_at on public.daily_logs;
create trigger trg_daily_logs_updated_at
  before update on public.daily_logs
  for each row execute function public.handle_updated_at();

alter table public.daily_logs enable row level security;

create policy "daily_logs_select_own"
  on public.daily_logs for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "daily_logs_insert_own"
  on public.daily_logs for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "daily_logs_update_own"
  on public.daily_logs for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "daily_logs_delete_own"
  on public.daily_logs for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- ----------------------------------------------------------------------------
-- 4. meal_logs — Personal nutrition & trigger tag diary (non-restrictive)
-- ----------------------------------------------------------------------------
create table if not exists public.meal_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  log_date date not null default current_date,
  logged_at timestamptz not null default now(),
  meal_type text not null check (meal_type in ('breakfast', 'lunch', 'dinner', 'snack')),
  description text not null check (char_length(trim(description)) between 1 and 500),
  satiety smallint null check (satiety is null or satiety between 1 and 5),
  trigger_tags text[] not null default '{}',
  note text not null default '' check (char_length(note) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_meal_logs_user_date
  on public.meal_logs (user_id, log_date desc, logged_at desc);

drop trigger if exists trg_meal_logs_updated_at on public.meal_logs;
create trigger trg_meal_logs_updated_at
  before update on public.meal_logs
  for each row execute function public.handle_updated_at();

alter table public.meal_logs enable row level security;

create policy "meal_logs_select_own"
  on public.meal_logs for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "meal_logs_insert_own"
  on public.meal_logs for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "meal_logs_update_own"
  on public.meal_logs for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "meal_logs_delete_own"
  on public.meal_logs for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- ----------------------------------------------------------------------------
-- 5. break_sessions — PC work/break timer completions
-- ----------------------------------------------------------------------------
create table if not exists public.break_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  log_date date not null default current_date,
  phase text not null check (phase in ('work', 'break')),
  planned_sec integer not null check (planned_sec > 0 and planned_sec <= 14400),
  completed_sec integer not null check (completed_sec >= 0 and completed_sec <= 14400),
  completed_at timestamptz not null default now()
);

create index if not exists idx_break_sessions_user_date
  on public.break_sessions (user_id, log_date desc, completed_at desc);

alter table public.break_sessions enable row level security;

create policy "break_sessions_select_own"
  on public.break_sessions for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "break_sessions_insert_own"
  on public.break_sessions for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "break_sessions_delete_own"
  on public.break_sessions for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- ----------------------------------------------------------------------------
-- 6. ai_reviews — Stored weekly Gemini pattern reviews
-- ----------------------------------------------------------------------------
create table if not exists public.ai_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  period_start date not null,
  period_end date not null,
  summary_markdown text not null,
  review_markdown text not null,
  model_name text not null default 'gemini-3.8-flash',
  created_at timestamptz not null default now()
);

create index if not exists idx_ai_reviews_user_created
  on public.ai_reviews (user_id, created_at desc);

alter table public.ai_reviews enable row level security;

create policy "ai_reviews_select_own"
  on public.ai_reviews for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "ai_reviews_insert_own"
  on public.ai_reviews for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "ai_reviews_delete_own"
  on public.ai_reviews for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- ----------------------------------------------------------------------------
-- 7. Helper RPC: Seed neutral baseline routines on first visit (idempotent)
-- Only neutral non-medical habits: laptop break, calm breathing, short walk, water
-- ----------------------------------------------------------------------------
create or replace function public.seed_default_routines()
returns integer
language plpgsql
security invoker
as $$
declare
  v_uid uuid := auth.uid();
  v_existing integer;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  select count(*) into v_existing
  from public.routines
  where user_id = v_uid;

  if v_existing > 0 then
    return 0;
  end if;

  insert into public.routines (user_id, title, note, duration_sec, category, animation_key, sort_order)
  values
    (v_uid, 'Пауза от ноутбука 5 мин', 'Встать из-за стола, перевести взгляд вдаль и отдохнуть от экрана.', 300, 'break', 'hourglass', 1),
    (v_uid, 'Спокойное дыхание 3 мин', 'Ровные спокойные вдохи и удлинённые выдохи в комфортном темпе.', 180, 'breathing', 'breath', 2),
    (v_uid, 'Короткая прогулка 15 мин', 'Неспешная прогулка на свежем воздухе без телефона в руках.', 900, 'movement', 'wave', 3),
    (v_uid, 'Стакан воды', 'Небольшая пауза, чтобы выпить стакан чистой воды.', 60, 'hydration', 'drop', 4);

  return 4;
end;
$$;
