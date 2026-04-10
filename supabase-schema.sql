-- DreamGrid: Supabase Schema
-- Run this in your Supabase SQL Editor

-- ─── Vision Boards ────────────────────────────────────────────────────────────
create table if not exists public.vision_boards (
  id            text primary key,
  user_id       uuid not null references auth.users(id) on delete cascade,
  title         text not null default 'My Vision',
  layout        int  not null default 4 check (layout in (4, 6, 8)),
  slots         jsonb not null default '[]',
  category      text not null default 'Personal'
                  check (category in ('Career','Health','Wealth','Social','Personal')),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

alter table public.vision_boards enable row level security;

create policy "Users own their boards"
  on public.vision_boards for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ─── Goal Trackers ────────────────────────────────────────────────────────────
create table if not exists public.goal_trackers (
  id               text primary key,
  user_id          uuid not null references auth.users(id) on delete cascade,
  vision_board_id  text references public.vision_boards(id) on delete set null,
  title            text not null,
  category         text not null default 'Personal'
                     check (category in ('Career','Health','Wealth','Social','Personal')),
  type             text not null default 'checklist'
                     check (type in ('financial','checklist','habit','units','notes')),
  financial        jsonb,   -- { current, target, label }
  checklist        jsonb,   -- [{ id, text, completed }]
  habit            jsonb,   -- { frequency, targetDays, completedDates[] }
  units            jsonb,   -- { current, target, unit }
  notes            text,
  progress         numeric(5,2) not null default 0 check (progress between 0 and 100),
  completed        boolean not null default false,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

alter table public.goal_trackers enable row level security;

create policy "Users own their trackers"
  on public.goal_trackers for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ─── Auto-update updated_at ───────────────────────────────────────────────────
create or replace function public.handle_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger vision_boards_updated_at
  before update on public.vision_boards
  for each row execute function public.handle_updated_at();

create trigger goal_trackers_updated_at
  before update on public.goal_trackers
  for each row execute function public.handle_updated_at();

-- ─── Storage: vision-images bucket ───────────────────────────────────────────
-- Run in Supabase dashboard: Storage → New bucket → "vision-images" (public)
-- Then add policy: Authenticated users can upload/read their own folder:
--
-- insert policy:
--   (storage.foldername(name))[1] = auth.uid()::text
-- select policy:
--   bucket_id = 'vision-images'



 