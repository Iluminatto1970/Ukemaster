#!/usr/bin/env node
// Importador catálogo cifra-mapa: JSON do raspador -> SQL idempotente p/ VPS.
// Uso: node importar-catalogo.mjs catalogo.json > importar.sql
// NUNCA letra integral: só metadados + acordes (sections vazias até curadoria).
import { readFileSync } from 'node:fs';
const data = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const rows = data.rows || data;
const q = s => s == null ? 'null' : `'${String(s).replace(/'/g, "''")}'`;
const j = v => `${q(JSON.stringify(v))}::jsonb`;
// Fácil: acordes simples (sem extensão/pestana complexa), máx. 4 — heurística inicial, curadoria depois.
const simple = c => /^[A-G][#b]?m?$/.test(c);
console.log('begin;');
for (const r of rows) {
  if (!r.slug || !r.title || !r.chords?.length || r.chords.length<2 || !r.sections?.length) { console.error('pendente sem cifra, fora:', r.slug); continue; }
  const facil = [...new Set(r.chords.filter(simple))].slice(0, 4);
  console.log(`insert into public.songs(id,slug,title,artist,key,content,difficulty,category,lang,source,source_url,rights_status,chords,sections,featured,created_at,updated_at) values(${q(r.slug)},${q(r.slug)},${q(r.title)},${q(r.artist)},${q(r.key)},'',${q(facil.length && facil.length <= 4 ? 'Fácil' : 'Médio')},'Catálogo','pt',${q(r.source)},${q(r.source_url)},'mapa-sem-letra',${j(r.chords)},${j(r.sections||[])},false,now()::text,now()::text) on conflict (id) do update set title=excluded.title,artist=excluded.artist,key=excluded.key,source=excluded.source,source_url=excluded.source_url,chords=excluded.chords,sections=excluded.sections,updated_at=now()::text;`);
  const facilSecs = (r.sections||[]).map(sec=>({name:sec.name,chords:[...new Set((sec.chords||[]).filter(simple))].slice(0,6).length?[...new Set((sec.chords||[]).filter(simple))].slice(0,6):(sec.chords||[]).slice(0,4)}));
  const versions = [
    ['facil', 'Fácil — pra começar', facil.length ? facil : r.chords.slice(0, 4), facilSecs, 'Poucos acordes. Toca devagar, uma batida de cada vez.'],
    ['medio', 'Médio — tocando junto', r.chords.slice(0, 6), r.sections||[], 'Acordes principais da música, trocando sem parar.'],
    ['elaborado', 'Elaborado — harmonia completa', r.chords, r.sections||[], 'Todos os acordes da harmonia original.'],
  ];
  for (const [level, label, chords, secs, tip] of versions) {
    console.log(`insert into public.song_versions(song_id,level,label,key,chords,sections,strumming,tip) values(${q(r.slug)},${q(level)},${q(label)},${q(r.key)},${j(chords)},${j(secs)},'↓ ↓ ↑ ↑ ↓ ↑',${q(tip)}) on conflict (song_id,level) do update set chords=excluded.chords,sections=excluded.sections,tip=excluded.tip,label=excluded.label;`);
  }
}
console.log('commit;');
console.log(`-- total linhas entrada: ${rows.length}`);
