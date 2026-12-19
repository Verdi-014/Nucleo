-- Núcleo · Esquema de dominio: estudios, organización y bienestar.
-- Patrón en todas las tablas:
--   · user_id con default auth.uid() y borrado en cascada con la cuenta
--   · RLS: cada usuario solo lee y escribe sus filas
--   · claves foráneas compuestas (id, user_id) para que nadie pueda enlazar
--     filas propias con filas de otra persona

-- Crea la política estándar "solo el dueño" para una tabla.
create or replace function public._owner_policy(tbl regclass)
returns void language plpgsql as $$
begin
  execute format('alter table %s enable row level security', tbl);
  execute format(
    'create policy "solo el dueño" on %s for all to authenticated
       using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))',
    tbl
  );
end $$;

-- Fecha local de la app (España). Las vistas y agregados usan esta zona.
create or replace function public.local_date(ts timestamptz)
returns date language sql immutable as $$
  select (ts at time zone 'Europe/Madrid')::date
$$;

-- ═════════════════════════ ESTUDIOS ═════════════════════════
create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  color text not null default '#2f5bd3' check (color ~ '^#[0-9a-fA-F]{6}$'),
  teacher text check (char_length(teacher) <= 80),
  -- [{ "weekday": 0-6 (0 = lunes), "start": "09:00", "end": "10:30", "room": "A2" }]
  schedule jsonb not null default '[]'::jsonb check (jsonb_typeof(schedule) = 'array'),
  target_grade numeric(4, 2) check (target_grade between 0 and 10),
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  unique (id, user_id)
);
select public._owner_policy('public.subjects');
create index subjects_user_idx on public.subjects (user_id) where not archived;

create table public.assessments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  subject_id uuid not null,
  kind text not null default 'exam' check (kind in ('exam', 'assignment', 'quiz', 'other')),
  title text not null check (char_length(title) between 1 and 120),
  due_on date not null,
  weight numeric(5, 2) not null default 0 check (weight between 0 and 100),
  grade numeric(4, 2) check (grade between 0 and 10),
  status text not null default 'pending' check (status in ('pending', 'done', 'graded')),
  is_final boolean not null default false,
  created_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (subject_id, user_id) references public.subjects (id, user_id) on delete cascade
);
select public._owner_policy('public.assessments');
create index assessments_user_due_idx on public.assessments (user_id, due_on);

create table public.pomodoro_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  subject_id uuid,
  started_at timestamptz not null default now(),
  duration_min smallint not null check (duration_min between 1 and 180),
  foreign key (subject_id, user_id) references public.subjects (id, user_id) on delete set null (subject_id)
);
select public._owner_policy('public.pomodoro_sessions');
create index pomodoro_user_started_idx on public.pomodoro_sessions (user_id, started_at desc);

create table public.decks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  subject_id uuid,
  name text not null check (char_length(name) between 1 and 80),
  created_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (subject_id, user_id) references public.subjects (id, user_id) on delete set null (subject_id)
);
select public._owner_policy('public.decks');

create table public.flashcards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  deck_id uuid not null,
  front text not null check (char_length(front) between 1 and 500),
  back text not null check (char_length(back) between 1 and 1000),
  ease numeric(4, 2) not null default 2.5 check (ease >= 1.3),
  interval_days int not null default 0 check (interval_days >= 0),
  repetitions int not null default 0 check (repetitions >= 0),
  due_on date not null default public.local_date(now()),
  last_reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (deck_id, user_id) references public.decks (id, user_id) on delete cascade
);
select public._owner_policy('public.flashcards');
create index flashcards_due_idx on public.flashcards (user_id, deck_id, due_on);

-- Límite de flashcards del plan gratuito (mantener igual que FREE_FLASHCARD_LIMIT).
create or replace function public.free_flashcard_limit() returns int language sql immutable as $$ select 100 $$;

create or replace function public.enforce_flashcard_limit()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.is_pro(new.user_id)
     and (select count(*) from public.flashcards where user_id = new.user_id) >= public.free_flashcard_limit() then
    raise exception 'FREE_FLASHCARD_LIMIT' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger flashcards_limit before insert on public.flashcards
  for each row execute function public.enforce_flashcard_limit();

create table public.card_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  card_id uuid not null,
  quality smallint not null check (quality between 0 and 5),
  reviewed_at timestamptz not null default now(),
  foreign key (card_id, user_id) references public.flashcards (id, user_id) on delete cascade
);
select public._owner_policy('public.card_reviews');

create table public.study_blocks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  assessment_id uuid,
  subject_id uuid,
  date date not null,
  minutes smallint not null check (minutes between 5 and 480),
  topic text check (char_length(topic) <= 120),
  done boolean not null default false,
  source text not null default 'manual' check (source in ('plan', 'ai', 'manual')),
  created_at timestamptz not null default now(),
  foreign key (assessment_id, user_id) references public.assessments (id, user_id) on delete cascade,
  foreign key (subject_id, user_id) references public.subjects (id, user_id) on delete set null (subject_id)
);
select public._owner_policy('public.study_blocks');
create index study_blocks_user_date_idx on public.study_blocks (user_id, date);

-- Búsqueda en español sin distinguir tildes ("energia" encuentra "energía")
create extension if not exists unaccent with schema extensions;
create text search configuration public.es_unaccent (copy = pg_catalog.spanish);
alter text search configuration public.es_unaccent
  alter mapping for hword, hword_part, word with extensions.unaccent, spanish_stem;

create table public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  subject_id uuid,
  title text not null check (char_length(title) between 1 and 120),
  body text not null default '' check (char_length(body) <= 50000),
  search tsvector generated always as (
    setweight(to_tsvector('public.es_unaccent'::regconfig, coalesce(title, '')), 'A') ||
    setweight(to_tsvector('public.es_unaccent'::regconfig, coalesce(body, '')), 'B')
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (subject_id, user_id) references public.subjects (id, user_id) on delete set null (subject_id)
);
select public._owner_policy('public.notes');
create index notes_search_idx on public.notes using gin (search);
create trigger notes_updated_at before update on public.notes
  for each row execute function public.set_updated_at();

-- ═════════════════════════ ORGANIZACIÓN ═════════════════════════
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  parent_id uuid,
  title text not null check (char_length(title) between 1 and 200),
  notes text check (char_length(notes) <= 2000),
  priority smallint not null default 2 check (priority between 1 and 3),
  due_on date,
  estimated_min smallint check (estimated_min between 0 and 960),
  subject_id uuid,
  status text not null default 'todo' check (status in ('inbox', 'todo', 'done')),
  completed_at timestamptz,
  -- { "freq": "daily" | "weekly" | "monthly", "weekdays": [0..6] }
  recurrence jsonb,
  pinned_on date,
  created_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (parent_id, user_id) references public.tasks (id, user_id) on delete cascade,
  foreign key (subject_id, user_id) references public.subjects (id, user_id) on delete set null (subject_id)
);
select public._owner_policy('public.tasks');
create index tasks_user_status_due_idx on public.tasks (user_id, status, due_on);
create index tasks_parent_idx on public.tasks (parent_id);

create table public.weekly_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  week_start date not null,
  answers jsonb not null default '{}'::jsonb,
  overloaded boolean not null default false,
  planned_min int not null default 0,
  free_min int not null default 0,
  created_at timestamptz not null default now(),
  unique (user_id, week_start)
);
select public._owner_policy('public.weekly_reviews');

-- ═════════════════════════ BIENESTAR (datos sensibles) ═════════════════════════
create table public.checkins (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date date not null,
  mood smallint check (mood between 1 and 5),
  stress smallint check (stress between 1 and 5),
  energy smallint check (energy between 1 and 5),
  note text check (char_length(note) <= 500),
  updated_at timestamptz not null default now(),
  primary key (user_id, date)
);
select public._owner_policy('public.checkins');
create trigger checkins_updated_at before update on public.checkins
  for each row execute function public.set_updated_at();

create table public.health_logs (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date date not null,
  sleep_hours numeric(3, 1) check (sleep_hours between 0 and 16),
  water_glasses smallint check (water_glasses between 0 and 30),
  meals jsonb not null default '{}'::jsonb,
  movement_min smallint check (movement_min between 0 and 600),
  primary key (user_id, date)
);
select public._owner_policy('public.health_logs');

create table public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  unique (id, user_id)
);
select public._owner_policy('public.habits');

create table public.habit_logs (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  habit_id uuid not null,
  date date not null,
  primary key (habit_id, date),
  foreign key (habit_id, user_id) references public.habits (id, user_id) on delete cascade
);
select public._owner_policy('public.habit_logs');

create table public.wellness_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('breathing', 'active_break')),
  duration_min smallint not null check (duration_min between 1 and 60),
  taken_at timestamptz not null default now()
);
select public._owner_policy('public.wellness_sessions');
create index wellness_user_taken_idx on public.wellness_sessions (user_id, taken_at desc);

create table public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date date not null default public.local_date(now()),
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
select public._owner_policy('public.journal_entries');
create index journal_user_date_idx on public.journal_entries (user_id, date desc);

-- ═════════════════════════ ACTIVIDAD (racha) ═════════════════════════
-- security_invoker: la vista aplica la RLS de quien consulta.
create view public.activity_days with (security_invoker = true) as
  select user_id, date from public.checkins
  union select user_id, date from public.health_logs
  union select user_id, date from public.habit_logs
  union select user_id, public.local_date(completed_at) from public.tasks where completed_at is not null
  union select user_id, public.local_date(started_at) from public.pomodoro_sessions
  union select user_id, public.local_date(reviewed_at) from public.card_reviews
  union select user_id, public.local_date(taken_at) from public.wellness_sessions
  union select user_id, date from public.journal_entries;

grant select on public.activity_days to authenticated;

drop function public._owner_policy(regclass);
