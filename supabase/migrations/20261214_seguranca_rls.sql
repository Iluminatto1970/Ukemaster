-- UkeMaster Pro: segurança RLS (2026-12-14, ordem "corrija tudo")
-- Fecha IDOR: policies antigas `authenticated ALL qual=true` em
-- playlists/repertoires/song_votes/blog_posts/affiliate_links/
-- partner_links/cron_imports/cron_log/scrape_state permitiam a qualquer
-- usuário autenticado (signup aberto + anônimo) ler/alterar/apagar tudo.
-- Backup prévio na VPS: /root/backups/ukemaster-sec-20261214-031240/
-- Modelo:
--  * repertoires/song_votes: dono = auth.uid()::text = user_id
--    (repertório público continua legível; votos legíveis p/ ranking)
--  * playlists/blog_posts/affiliate_links/partner_links: leitura pública
--    (blog/links só enabled), escrita só service_role (admin/backend)
--  * cron_imports/cron_log/scrape_state: sem acesso anon/authenticated;
--    só service_role/postgres (cron semanal usa psql como postgres)
begin;

-- ── repertoires (dono) ──────────────────────────────────────────────
alter table public.repertoires enable row level security;
drop policy if exists repertoires_all on public.repertoires;
drop policy if exists repertoires_select on public.repertoires;
drop policy if exists repertoires_insert_own on public.repertoires;
drop policy if exists repertoires_update_own on public.repertoires;
drop policy if exists repertoires_delete_own on public.repertoires;
create policy repertoires_select on public.repertoires
  for select to anon, authenticated
  using (is_public is true or auth.uid()::text = user_id);
create policy repertoires_insert_own on public.repertoires
  for insert to authenticated
  with check (auth.uid()::text = user_id);
create policy repertoires_update_own on public.repertoires
  for update to authenticated
  using (auth.uid()::text = user_id)
  with check (auth.uid()::text = user_id);
create policy repertoires_delete_own on public.repertoires
  for delete to authenticated
  using (auth.uid()::text = user_id);
revoke all on public.repertoires from anon, authenticated;
grant select on public.repertoires to anon;
grant select, insert, update, delete on public.repertoires to authenticated;
grant all on public.repertoires to service_role;

-- ── song_votes (dono; leitura pública p/ ranking) ───────────────────
alter table public.song_votes enable row level security;
drop policy if exists song_votes_all on public.song_votes;
drop policy if exists song_votes_select on public.song_votes;
drop policy if exists song_votes_insert_own on public.song_votes;
drop policy if exists song_votes_update_own on public.song_votes;
drop policy if exists song_votes_delete_own on public.song_votes;
create policy song_votes_select on public.song_votes
  for select to anon, authenticated using (true);
create policy song_votes_insert_own on public.song_votes
  for insert to authenticated
  with check (auth.uid()::text = user_id);
create policy song_votes_update_own on public.song_votes
  for update to authenticated
  using (auth.uid()::text = user_id)
  with check (auth.uid()::text = user_id);
create policy song_votes_delete_own on public.song_votes
  for delete to authenticated
  using (auth.uid()::text = user_id);
revoke all on public.song_votes from anon, authenticated;
grant select on public.song_votes to anon;
grant select, insert, update, delete on public.song_votes to authenticated;
grant all on public.song_votes to service_role;

-- ── conteúdo curado: leitura pública, escrita só service_role ───────
alter table public.playlists enable row level security;
drop policy if exists playlists_all on public.playlists;
drop policy if exists playlists_select on public.playlists;
create policy playlists_select on public.playlists
  for select to anon, authenticated using (true);
revoke all on public.playlists from anon, authenticated;
grant select on public.playlists to anon, authenticated;
grant all on public.playlists to service_role;

alter table public.blog_posts enable row level security;
drop policy if exists blog_posts_all on public.blog_posts;
drop policy if exists blog_posts_select on public.blog_posts;
create policy blog_posts_select on public.blog_posts
  for select to anon, authenticated using (enabled is true);
revoke all on public.blog_posts from anon, authenticated;
grant select on public.blog_posts to anon, authenticated;
grant all on public.blog_posts to service_role;

alter table public.affiliate_links enable row level security;
drop policy if exists affiliate_links_all on public.affiliate_links;
drop policy if exists affiliate_links_select on public.affiliate_links;
create policy affiliate_links_select on public.affiliate_links
  for select to anon, authenticated using (enabled is true);
revoke all on public.affiliate_links from anon, authenticated;
grant select on public.affiliate_links to anon, authenticated;
grant all on public.affiliate_links to service_role;

alter table public.partner_links enable row level security;
drop policy if exists partner_links_all on public.partner_links;
drop policy if exists partner_links_select on public.partner_links;
create policy partner_links_select on public.partner_links
  for select to anon, authenticated using (enabled is true);
revoke all on public.partner_links from anon, authenticated;
grant select on public.partner_links to anon, authenticated;
grant all on public.partner_links to service_role;

-- ── cron/scrape: nenhum acesso anon/authenticated ───────────────────
alter table public.cron_imports enable row level security;
drop policy if exists cron_imports_all on public.cron_imports;
revoke all on public.cron_imports from anon, authenticated;
grant all on public.cron_imports to service_role;

alter table public.cron_log enable row level security;
drop policy if exists cron_log_all on public.cron_log;
revoke all on public.cron_log from anon, authenticated;
grant all on public.cron_log to service_role;

alter table public.scrape_state enable row level security;
drop policy if exists scrape_state_all on public.scrape_state;
revoke all on public.scrape_state from anon, authenticated;
grant all on public.scrape_state to service_role;

commit;
