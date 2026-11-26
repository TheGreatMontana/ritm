-- ============================================================================
-- Ritm PWA — Upgrade 2: Routine Intervals (Sets / Rest), Notes & Custom Media
-- Strictly additive migration (0001 and 0002 remain untouched)
-- ============================================================================

-- 1. Add interval, instructions, and media columns to public.routines
alter table public.routines
  add column if not exists sets_count integer not null default 1,
  add column if not exists rest_seconds integer not null default 0,
  add column if not exists instructions text,
  add column if not exists media_type text not null default 'lottie',
  add column if not exists media_url text,
  add column if not exists custom_lottie_json jsonb;

-- 2. Add safe range & value checks (idempotent)
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'routines_sets_count_check'
      and conrelid = 'public.routines'::regclass
  ) then
    alter table public.routines
      add constraint routines_sets_count_check
      check (sets_count between 1 and 10);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'routines_rest_seconds_check'
      and conrelid = 'public.routines'::regclass
  ) then
    alter table public.routines
      add constraint routines_rest_seconds_check
      check (rest_seconds between 0 and 600);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'routines_instructions_len_check'
      and conrelid = 'public.routines'::regclass
  ) then
    alter table public.routines
      add constraint routines_instructions_len_check
      check (instructions is null or char_length(instructions) <= 2000);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'routines_media_type_check'
      and conrelid = 'public.routines'::regclass
  ) then
    alter table public.routines
      add constraint routines_media_type_check
      check (media_type in ('lottie', 'custom_lottie', 'gif_url', 'video_url'));
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'routines_media_url_len_check'
      and conrelid = 'public.routines'::regclass
  ) then
    alter table public.routines
      add constraint routines_media_url_len_check
      check (media_url is null or char_length(media_url) <= 2048);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'routines_custom_lottie_size_check'
      and conrelid = 'public.routines'::regclass
  ) then
    alter table public.routines
      add constraint routines_custom_lottie_size_check
      check (
        custom_lottie_json is null
        or octet_length(custom_lottie_json::text) <= 350000
      );
  end if;
end $$;

-- 3. Extend category check constraint to include 'warmup' and 'habit'
--    while preserving all legacy values ('hydration', 'focus', 'custom')
do $$
declare
  v_constraint_name text;
begin
  for v_constraint_name in
    select conname
    from pg_constraint
    where conrelid = 'public.routines'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%category%'
  loop
    execute format('alter table public.routines drop constraint %I', v_constraint_name);
  end loop;

  alter table public.routines
    add constraint routines_category_check
    check (
      category in (
        'break',
        'breathing',
        'movement',
        'warmup',
        'habit',
        'hydration',
        'focus',
        'custom'
      )
    );
end $$;
