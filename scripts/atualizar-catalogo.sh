#!/bin/bash
# UkeMaster Pro: expansão semanal pela RELAÇÃO de músicas (fila persistente).
# Raspa os próximos 12 artistas da fila (UG, ritmo moderado, para em bloqueio),
# importa só músicas COM cifra (3 versões) e exporta o site. Sem letra integral.
set -e
cd /root/ukemaster-catalogo
echo "$(date -u +%FT%TZ) inicio" >> raspagem-cron.log
docker exec supabase-db psql -U postgres -Atc "select coalesce(json_agg(slug),'[]'::json) from public.songs;" > slugs-existentes.json
node catalogo-relacao.mjs --next 12 --per 5 --max 60 --out catalogo-semana.json --skip slugs-existentes.json --state fila-state.json >> raspagem-cron.log 2>&1 || true
python3 -c "import json,html; d=json.load(open('catalogo-semana.json')); rows=d['rows']; [r.update(title=html.unescape(r['title']),artist=html.unescape(r['artist'])) for r in rows]; json.dump({'total':len(rows),'rows':rows},open('catalogo-semana-final.json','w'),ensure_ascii=False)"
node importar-catalogo.mjs catalogo-semana-final.json > importar-semana.sql
docker exec -i supabase-db psql -U postgres -v ON_ERROR_STOP=1 -q < importar-semana.sql
docker exec -i supabase-db psql -U postgres -At < exportar-site.sql > catalogo-site.json
echo "$(date -u +%FT%TZ) catalogo atualizado: $(docker exec supabase-db psql -U postgres -Atc 'select count(*) from public.songs;') musicas" >> raspagem-cron.log
