# UkeMaster Pro — Mapa atual e recomeço do zero (2026-12-13)

## Sistema atual (auditado em leitura)
- **Site**: React/Vite/TS na Vercel (ukemasterpro.com), SPA com rotas /musica/:id, /trilhas, /dicionario, /afinador, /ritmos; SEO via api/musica (bots), sitemap/robots dinâmicos.
- **Banco em produção**: Supabase na nuvem (connect-src no vercel.json), 257 cifras raspadas com **letra integral**, URLs /musica/scraped-<timestamp>-<random> (ruins p/ SEO).
- **Banco da VPS EletricHost** (Supabase auto-hospedado; Hetzner só rollback desligado): tabelas existem, **0 linhas** em songs/cron_imports/votes. É o destino novo.
- **Raspadores**: src/lib/scraper.ts (CifraClub catálogo 667 artistas, Ultimate-Guitar js-store, U-FRET, UkuTabs), cron Vercel diário /api/scrape-platforms + cron local/VPS. Gravam letra completa em content/simplified/medium.
- **Trilhas**: 60 trilhas estáticas em src/data/learningTrails.ts (acordes, gêneros, técnicas, músicas, rotina, teoria), níveis iniciante/intermediário/avançado, progresso só em localStorage + certificado local. Passos de música apontam p/ acervo por título/categoria.
- **Vídeos**: VideosHub + canal YouTube @ukemasterpro; vídeo "De Tanto Amor" publicado (normal, nunca Shorts).
- **Monetização**: AdSense + Monetag + afiliados + doação + leads. Risco: monetizar página com letra de terceiros.
- **Problemas**: letra integral (direitos), RLS escrita anônima (relatado), slug ruim, catálogo majoritariamente internacional p/ público BR, trilhas desconectadas do progresso real e dos níveis da cifra.

## Novo sistema (cifra-mapa, aluno que não sabe nada)
Princípio: **o lugar de tocar junto**, não cópia de letra.
1. **Cifra-mapa**: estrutura (Intro/Verso/Refrão/Ponte), acordes na ordem com compassos, trecho curto de referência por seção (primeiras palavras), diagramas visuais, tablatura/levada, vídeo incorporado, transposição, rolagem automática.
2. **3 níveis em toda música**: Fácil (acordes simplificados, poucos acordes, linguagem simples), Médio (acordes originais simplificados), Elaborado (harmonia completa). Botão grande, sem jargão.
3. **Trilhas por nível**: Fácil → Médio → Elaborado; cada trilha = ordem de lições curtas + músicas do catálogo novo (por slug), progresso salvo (local primeiro, conta depois), certificado ao concluir.
4. **Catálogo**: raspagem só como índice de demanda (metadados + acordes + estrutura), dedupe por slug legível, fonte registrada, rights_status, canal de takedown visível. Nunca letra integral no banco nem na página.
5. **SEO**: /musica/<artista>-<titulo>, título com acentos, descrição própria, dados estruturados.
6. **Monetização**: anúncios/afiliados fora do conteúdo de terceiros; foco comunidade (YouTube normal + Código Vivo).

## Fica / Sai / Nasce
- **Fica**: marca, domínio, canal YouTube, ideias de trilhas (60), dicionário de acordes, afinador/metronomo/ritmos, VPS EletricHost+Supabase próprio.
- **Sai**: letra integral, URLs scraped-*, escrita anônima, cron que grava letra, monetização sobre letra.
- **Nasce**: schema cifra-mapa (slug/source/rights/chords/sections/versions), raspador de catálogo sem letra, página mapa com 3 níveis + vídeo, trilhas ligadas ao catálogo novo com progresso, piloto "De Tanto Amor".

## Ordem de execução
1. Schema novo na VPS EletricHost + RLS fechada. 2. Piloto De Tanto Amor (3 níveis + vídeo). 3. Carga inicial limitada do catálogo (artistas BR prioritários). 4. Front novo (home+busca+página mapa+trilhas) em preview. 5. Aprovação → troca produção, redirects 301 das URLs antigas, cron novo moderado.
