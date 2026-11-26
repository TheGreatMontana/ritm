-- ============================================================================
-- Ritm PWA — Upgrade 1: Daily Steps & Activity Rings Goals
-- Strictly additive migration (0001_initial_schema.sql remains untouched)
-- ============================================================================

-- 1. Add steps counter to daily_logs
alter table public.daily_logs
  add column if not exists steps integer not null default 0;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'daily_logs_steps_check'
      and conrelid = 'public.daily_logs'::regclass
  ) then
    alter table public.daily_logs
      add constraint daily_logs_steps_check
      check (steps >= 0 and steps <= 200000);
  end if;
end $$;

-- 2. Create user_goals table with strict per-user RLS
create table if not exists public.user_goals (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  steps_goal integer not null default 8000 check (steps_goal between 500 and 100000),
  water_goal integer not null default 8 check (water_goal between 1 and 30),
  breaks_goal integer not null default 4 check (breaks_goal between 1 and 24),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_user_goals_updated_at on public.user_goals;
create trigger trg_user_goals_updated_at
  before update on public.user_goals
  for each row execute function public.handle_updated_at();

alter table public.user_goals enable row level security;

drop policy if exists "user_goals_select_own" on public.user_goals;
create policy "user_goals_select_own"
  on public.user_goals for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "user_goals_insert_own" on public.user_goals;
create policy "user_goals_insert_own"
  on public.user_goals for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "user_goals_update_own" on public.user_goals;
create policy "user_goals_update_own"
  on public.user_goals for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "user_goals_delete_own" on public.user_goals;
create policy "user_goals_delete_own"
  on public.user_goals for delete
  to authenticated
  using ((select auth.uid()) = user_id);
