-- ============================================================================
-- Ritm PWA — Upgrade 3: Meal Balance Tags & 1-Tap Meal Presets
-- Strictly additive migration (0001, 0002, and 0003 remain untouched)
-- ============================================================================

-- 1. Add neutral composition tags to meal_logs (same text[] type as trigger_tags)
alter table public.meal_logs
  add column if not exists balance_tags text[] not null default '{}';

-- 2. Create meal_presets table with strict per-user RLS
create table if not exists public.meal_presets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 80),
  meal_type text not null check (meal_type in ('breakfast', 'lunch', 'dinner', 'snack')),
  description text not null default '' check (char_length(description) <= 500),
  trigger_tags text[] not null default '{}',
  balance_tags text[] not null default '{}',
  created_at timestamptz not null default now()
);

create index if not exists idx_meal_presets_user_created
  on public.meal_presets (user_id, created_at desc);

alter table public.meal_presets enable row level security;

drop policy if exists "meal_presets_select_own" on public.meal_presets;
create policy "meal_presets_select_own"
  on public.meal_presets for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "meal_presets_insert_own" on public.meal_presets;
create policy "meal_presets_insert_own"
  on public.meal_presets for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "meal_presets_update_own" on public.meal_presets;
create policy "meal_presets_update_own"
  on public.meal_presets for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "meal_presets_delete_own" on public.meal_presets;
create policy "meal_presets_delete_own"
  on public.meal_presets for delete
  to authenticated
  using ((select auth.uid()) = user_id);
