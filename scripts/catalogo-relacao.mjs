#!/usr/bin/env node
// Raspador cifra-mapa a partir da RELAÇÃO de músicas/artistas (relacao-musicas.json).
// Fonte: Ultimate-Guitar (responde 200 da VPS; CifraClub/UkuTabs/Letras 403 em
// 2026-12-13, registrados, sem forçar/contornar). Extrai SOMENTE metadados +
// acordes [ch] + nomes de seção + progressão na ordem. NUNCA letra.
// Música só entra COM CIFRA aproveitável (>=2 acordes e seção com progressão);
// sem cifra = pendente, fora do banco/site. Ritmo moderado, para em 403/429.
// Uso: node catalogo-relacao.mjs --per 5 --max 180 --out out.json --skip slugs.json
//      node catalogo-relacao.mjs --next 12 --per 5 --out out.json --skip slugs.json --state fila-state.json
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const UA = 'UkeMasterPro-Catalogo/1.0 (+https://ukemasterpro.com; contato iluminattos@gmail.com)';
const args = {};
for (let i = 2; i < process.argv.length; i += 2) args[process.argv[i].replace(/^--/, '')] = process.argv[i + 1];
const perArtist = Number(args.per || 5), maxTotal = Number(args.max || 9999);
const outFile = args.out || 'catalogo-relacao-out.json';
const relacao = JSON.parse(readFileSync(new URL('./relacao-musicas.json', import.meta.url), 'utf8')).artists
  .map(a => typeof a === 'string' ? { artist: a } : a);
const skip = new Set(args.skip && existsSync(args.skip) ? JSON.parse(readFileSync(args.skip, 'utf8')) : []);
let queue = relacao;
if (args.next) {
  const stateFile = args.state || 'fila-state.json';
  const state = existsSync(stateFile) ? JSON.parse(readFileSync(stateFile, 'utf8')) : { cursor: 0, ciclos: 0 };
  const n = Number(args.next);
  queue = [];
  for (let i = 0; i < n; i++) queue.push(relacao[(state.cursor + i) % relacao.length]);
  state.cursor = (state.cursor + n) % relacao.length;
  if (state.cursor < n) state.ciclos = (state.ciclos || 0) + 1;
  state.ultimaRodada = new Date().toISOString();
  writeFileSync(stateFile, JSON.stringify(state, null, 1));
  console.log('FILA proximos', n, 'cursor->', state.cursor);
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
const slugify = s => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const unesc = s => s.replace(/&quot;/g, '"').replace(/&#039;/g, "'").replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
async function get(url) {
  const r = await fetch(url, { headers: { 'user-agent': UA, 'accept-language': 'pt-BR' } });
  if (r.status === 403 || r.status === 429) throw new Error(`BLOQUEIO ${r.status} ${url}`);
  if (!r.ok) return null;
  return await r.text();
}
function store(html) {
  const m = html && html.match(/class="js-store" data-content="([^"]+)"/);
  if (!m) return null;
  try { return JSON.parse(unesc(m[1])); } catch { return null; }
}
function results(data) {
  const out = [];
  (function walk(o) {
    if (!o || typeof o !== 'object') return;
    if (Array.isArray(o)) { o.forEach(walk); return; }
    if (o.tab_url && o.song_name) out.push(o);
    Object.values(o).forEach(walk);
  })(data);
  return out;
}
const validChord = c => /^[A-G][#b]?[A-Za-z0-9+°/()-]{0,7}$/.test(c);
function parseTab(html) {
  const data = store(html);
  let content = '', tonality = null;
  (function walk(o) {
    if (!o || typeof o !== 'object') return;
    if (typeof o.content === 'string' && o.content.includes('[ch]')) content = o.content;
    if (o.tonality_name) tonality = o.tonality_name;
    Object.values(o).forEach(walk);
  })(data);
  if (!content) content = unesc(html || '');
  const chords = [], sections = [], progression = [];
  let cur = null;
  for (const line of content.split(/\r?\n/)) {
    const sec = line.match(/^\s*\[([A-Za-zÀ-ÿ][^\]]{1,30})\]\s*$/);
    if (sec && !/^(ch|\/ch|tab|\/tab)$/i.test(sec[1])) {
      cur = { name: sec[1].trim(), chords: [] }; sections.push(cur); continue;
    }
    for (const m of line.matchAll(/\[ch\]([^\[]+?)\[\/ch\]/g)) {
      const c = m[1].trim();
      if (!validChord(c)) continue;
      if (!chords.includes(c)) chords.push(c);
      // progressão NA ORDEM (colapsa repetições seguidas) = a cifra da seção
      if (progression[progression.length - 1] !== c) progression.push(c);
      if (cur && cur.chords[cur.chords.length - 1] !== c && cur.chords.length < 32) cur.chords.push(c);
    }
  }
  let secs = sections.filter(s => s.chords.length >= 1).slice(0, 10);
  if (!secs.length && progression.length >= 2)
    secs = [{ name: 'Progressão da música', chords: progression.slice(0, 32) }];
  return { chords, sections: secs, key: tonality || null };
}
const rows = [], seen = new Set(skip);
let pendentes = 0, bloqueado = false;
outer:
for (const item of queue) {
  if (rows.length >= maxTotal) break;
  const artist = item.artist, accept = item.accept || [slugify(artist).split('-')[0]];
  let html;
  try { html = await get(`https://www.ultimate-guitar.com/search.php?search_type=title&value=${encodeURIComponent(item.search || artist)}`); }
  catch (e) { console.log('PARA FONTE:', e.message); bloqueado = true; break; }
  if (!html) { console.log('sem busca', artist); continue; }
  const res = results(store(html))
    .filter(r => /chords|ukulele/i.test(r.type || '') && accept.some(a => slugify(r.artist_name).includes(a)))
    .sort((a, b) => ((/ukulele/i.test(b.type) ? 1 : 0) - (/ukulele/i.test(a.type) ? 1 : 0)) || ((b.votes || 0) - (a.votes || 0)));
  let got = 0; const songsSeen = new Set();
  for (const r of res) {
    if (got >= perArtist || rows.length >= maxTotal) break;
    const sKey = slugify(r.song_name);
    if (songsSeen.has(sKey)) continue;
    songsSeen.add(sKey);
    const slug = `${slugify(r.artist_name)}-${sKey}`;
    if (seen.has(slug)) continue;
    await sleep(1400);
    let page;
    try { page = await get(r.tab_url); }
    catch (e) { console.log('PARA FONTE:', e.message); bloqueado = true; break outer; }
    if (!page) { pendentes++; continue; }
    const { chords, sections, key } = parseTab(page);
    if (chords.length < 2 || !sections.length) { pendentes++; console.log('  pendente sem cifra', artist, '-', r.song_name); continue; }
    seen.add(slug); got++;
    rows.push({ slug, title: r.song_name, artist: r.artist_name, source: 'ultimate-guitar', source_url: r.tab_url, key, chords, sections });
    console.log(artist, '|', r.song_name, '|', chords.join(' '), '| secoes', sections.length);
  }
  console.log('==', artist, got, 'novas com cifra');
  await sleep(1200);
}
writeFileSync(outFile, JSON.stringify({ total: rows.length, pendentes, bloqueado, rows }, null, 1));
console.log('TOTAL', rows.length, 'com cifra | pendentes sem cifra', pendentes, '| bloqueado', bloqueado, '->', outFile);
