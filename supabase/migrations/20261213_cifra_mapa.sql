-- UkeMaster Pro: schema cifra-mapa (2026-12-13)
-- Banco da VPS estava vazio (0 linhas em songs); backup em /root/backups/.
-- Regra: NUNCA letra integral. sections[].cue = trecho curto de referência.
begin;

alter table public.songs add column if not exists slug text;
alter table public.songs add column if not exists source text;
alter table public.songs add column if not exists source_url text;
alter table public.songs add column if not exists rights_status text not null default 'mapa-sem-letra';
alter table public.songs add column if not exists chords jsonb not null default '[]'::jsonb;
alter table public.songs add column if not exists sections jsonb not null default '[]'::jsonb;
alter table public.songs add column if not exists featured boolean not null default false;
create unique index if not exists songs_slug_uidx on public.songs(slug) where slug is not null;
create index if not exists songs_artist_idx on public.songs(lower(artist));
create index if not exists songs_featured_idx on public.songs(featured) where featured;

create table if not exists public.song_versions (
  id bigint generated always as identity primary key,
  song_id text not null references public.songs(id) on delete cascade,
  level text not null check (level in ('facil','medio','elaborado')),
  label text not null,
  key text,
  chords jsonb not null default '[]'::jsonb,
  sections jsonb not null default '[]'::jsonb,
  strumming text,
  tip text,
  created_at timestamptz not null default now(),
  unique(song_id, level)
);

create table if not exists public.trails (
  id text primary key,
  level text not null check (level in ('facil','medio','elaborado')),
  title text not null,
  description text,
  sort_order int not null default 0
);
create table if not exists public.trail_steps (
  id bigint generated always as identity primary key,
  trail_id text not null references public.trails(id) on delete cascade,
  sort_order int not null,
  kind text not null check (kind in ('dica','musica')),
  title text not null,
  body text,
  song_slug text,
  minutes int not null default 5,
  unique(trail_id, sort_order)
);

-- RLS: leitura pública, escrita só service_role/admin (fecha escrita anônima)
alter table public.songs enable row level security;
alter table public.song_versions enable row level security;
alter table public.trails enable row level security;
alter table public.trail_steps enable row level security;
do $$
declare t text;
begin
  foreach t in array array['songs','song_versions','trails','trail_steps'] loop
    execute format('drop policy if exists %I on public.%I', t||'_public_read', t);
    execute format('create policy %I on public.%I for select using (true)', t||'_public_read', t);
    execute format('drop policy if exists %I on public.%I', t||'_anon_write', t);
    execute format('drop policy if exists %I on public.%I', t||'_public_write', t);
  end loop;
end $$;
drop policy if exists songs_all on public.songs;
revoke insert, update, delete on public.songs, public.song_versions, public.trails, public.trail_steps from anon, authenticated;
grant select on public.songs, public.song_versions, public.trails, public.trail_steps to anon, authenticated;
grant all on public.songs, public.song_versions, public.trails, public.trail_steps to service_role;

-- Trilhas iniciais por nível (intuitivo p/ quem não sabe nada)
insert into public.trails(id,level,title,description,sort_order) values
 ('facil-primeiros-acordes','facil','Primeiros acordes','Do zero: segurar o ukulele e tocar tua primeira música.',1),
 ('medio-trocas-ritmo','medio','Trocas e ritmo','Trocar de acorde sem parar e tocar junto com o vídeo.',2),
 ('elaborado-harmonia','elaborado','Harmonia completa','Acordes originais, pestana e dedilhado.',3)
on conflict (id) do nothing;
insert into public.trail_steps(trail_id,sort_order,kind,title,body,song_slug,minutes) values
 ('facil-primeiros-acordes',1,'dica','Conhece teu ukulele','4 cordas: Sol, Dó, Mi, Lá. Afina antes de tocar.',null,3),
 ('facil-primeiros-acordes',2,'dica','Acorde F e C','Dois acordes fáceis. Alterna devagar: F, C, F, C.',null,5),
 ('facil-primeiros-acordes',3,'musica','Toca: De Tanto Amor (fácil)','Segue o mapa e o vídeo, sem pressa.','roberto-carlos-de-tanto-amor',8),
 ('medio-trocas-ritmo',1,'musica','De Tanto Amor (médio)','Agora com Gm e Bb, no ritmo da balada.','roberto-carlos-de-tanto-amor',8),
 ('elaborado-harmonia',1,'musica','De Tanto Amor (elaborado)','Harmonia completa com Eb6 e D7.','roberto-carlos-de-tanto-amor',10)
on conflict (trail_id,sort_order) do nothing;
commit;
