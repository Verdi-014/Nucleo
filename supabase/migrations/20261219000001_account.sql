-- Núcleo · Fase 1: cuentas, consentimientos, suscripciones y cuota de IA.
-- Regla general: toda tabla con datos de usuario tiene RLS y solo su dueño la ve.

create extension if not exists pgcrypto;

-- Utilidad: updated_at automático
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ───────────────────────── profiles ─────────────────────────
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 60),
  birthdate date,
  timezone text not null default 'Europe/Madrid',
  locale text not null default 'es' check (locale in ('es', 'en')),
  theme text not null default 'system' check (theme in ('system', 'light', 'dark')),
  reduced_motion boolean not null default false,
  pomodoro_work_min smallint not null default 25 check (pomodoro_work_min between 5 and 90),
  pomodoro_break_min smallint not null default 5 check (pomodoro_break_min between 1 and 30),
  -- minutos libres por día de la semana, índice 0 = lunes … 6 = domingo
  free_minutes jsonb not null default '[180,180,180,180,150,240,240]'::jsonb,
  weekly_goals jsonb not null default '{"studyHours":10,"activeBreaks":5,"sleepHours":8}'::jsonb,
  terms_version text,
  terms_accepted_at timestamptz,
  health_data_consent_at timestamptz,
  ai_consent_at timestamptz,
  consent_status text not null default 'not_required'
    check (consent_status in ('not_required', 'pending', 'granted')),
  guardian_email text,
  onboarded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;

create policy "profiles: leer el propio" on public.profiles
  for select using (id = auth.uid());
create policy "profiles: actualizar el propio" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

-- El usuario no puede cambiarse a sí mismo el estado de consentimiento parental
-- ni los campos de aceptación legal: eso lo hace el servidor con la service role.
revoke update on public.profiles from authenticated;
grant update (
  display_name, timezone, locale, theme, reduced_motion,
  pomodoro_work_min, pomodoro_break_min, free_minutes, weekly_goals,
  ai_consent_at, onboarded_at
) on public.profiles to authenticated;

-- Crear perfil al registrarse. Los metadatos llegan desde el formulario de registro
-- (validados en el servidor). Para OAuth (Google) el perfil queda sin fecha de nacimiento
-- y la app pide completar los datos y consentimientos antes de continuar.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  bdate date;
  age int;
begin
  begin
    bdate := nullif(meta ->> 'birthdate', '')::date;
  exception when others then
    bdate := null;
  end;
  if bdate is not null then
    age := date_part('year', age(current_date, bdate));
  end if;

  insert into public.profiles (
    id, display_name, birthdate, terms_version, terms_accepted_at,
    health_data_consent_at, consent_status, guardian_email
  ) values (
    new.id,
    left(coalesce(meta ->> 'display_name', meta ->> 'full_name', meta ->> 'name'), 60),
    bdate,
    meta ->> 'terms_version',
    case when (meta ->> 'terms_accepted')::boolean then now() end,
    case when (meta ->> 'health_consent')::boolean then now() end,
    case when age is not null and age < 14 then 'pending' else 'not_required' end,
    case when age is not null and age < 14 then lower(meta ->> 'guardian_email') end
  );
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ───────────────────────── parental_consents ─────────────────────────
-- Solo accesible con la service role (sin políticas = nadie con anon/authenticated).
create table public.parental_consents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  guardian_email text not null,
  token_hash text not null unique,
  expires_at timestamptz not null,
  confirmed_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create index parental_consents_user_idx on public.parental_consents (user_id);
alter table public.parental_consents enable row level security;

-- ───────────────────────── subscriptions ─────────────────────────
create table public.subscriptions (
  user_id uuid primary key references auth.users (id) on delete cascade,
  stripe_customer_id text unique,
  stripe_subscription_id text unique,
  status text not null default 'inactive',
  price_id text,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  updated_at timestamptz not null default now()
);
create trigger subscriptions_updated_at before update on public.subscriptions
  for each row execute function public.set_updated_at();
alter table public.subscriptions enable row level security;
create policy "subscriptions: leer la propia" on public.subscriptions
  for select using (user_id = auth.uid());
-- Escrituras: solo el webhook de Stripe (service role).

create or replace function public.is_pro(uid uuid default auth.uid())
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.subscriptions s
    where s.user_id = uid
      and s.status in ('active', 'trialing')
      and (s.current_period_end is null or s.current_period_end > now())
  );
$$;

-- ───────────────────────── ai_usage ─────────────────────────
create table public.ai_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null default current_date,
  count int not null default 0,
  window_start timestamptz not null default now(),
  window_count int not null default 0,
  primary key (user_id, day)
);
alter table public.ai_usage enable row level security;
create policy "ai_usage: leer el propio" on public.ai_usage
  for select using (user_id = auth.uid());

-- Consume una unidad de cuota de forma atómica. Devuelve 'ok', 'daily' o 'minute'.
create or replace function public.consume_ai_quota(daily_limit int, per_minute int)
returns text language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  row public.ai_usage;
begin
  if uid is null then
    raise exception 'not authenticated';
  end if;

  insert into public.ai_usage (user_id, day) values (uid, current_date)
  on conflict (user_id, day) do nothing;

  select * into row from public.ai_usage
  where user_id = uid and day = current_date
  for update;

  if row.count >= daily_limit then
    return 'daily';
  end if;

  if row.window_start > now() - interval '1 minute' then
    if row.window_count >= per_minute then
      return 'minute';
    end if;
    update public.ai_usage
      set count = count + 1, window_count = window_count + 1
      where user_id = uid and day = current_date;
  else
    update public.ai_usage
      set count = count + 1, window_start = now(), window_count = 1
      where user_id = uid and day = current_date;
  end if;
  return 'ok';
end $$;

revoke all on function public.consume_ai_quota(int, int) from public, anon;
grant execute on function public.consume_ai_quota(int, int) to authenticated;
