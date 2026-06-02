-- Ejecuta esto en el SQL Editor de tu proyecto Supabase.
-- Crea la tabla del ranking y deja que cualquiera lea/inserte (es un juego público).

create table if not exists public.scores (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) <= 24),
  seconds numeric not null check (seconds >= 0),
  reps integer not null default 0 check (reps >= 0),
  created_at timestamptz not null default now()
);

create index if not exists scores_seconds_idx on public.scores (seconds desc);

alter table public.scores enable row level security;

-- Lectura pública del ranking
drop policy if exists "scores readable by anyone" on public.scores;
create policy "scores readable by anyone"
  on public.scores for select
  using (true);

-- Inserción pública (cualquiera puede mandar su marca con la anon key)
drop policy if exists "anyone can insert a score" on public.scores;
create policy "anyone can insert a score"
  on public.scores for insert
  with check (
    char_length(name) <= 24
    and seconds >= 0 and seconds <= 3600
    and reps >= 0
  );
