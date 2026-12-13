#!/usr/bin/env node
// Importa o catálogo ATUAL em produção (ukemasterpro.com, 257 cifras do sitemap)
// convertendo para cifra-mapa: extrai acordes/seções/progressão, DESCARTA a letra
// (só cue de até 4 palavras por seção). Dedupe contra slugs existentes.
// Uso: node importar-producao.mjs --skip slugs-existentes.json --out producao.json
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const UA = 'UkeMasterPro-Migracao/1.0 (+https://ukemasterpro.com; contato iluminattos@gmail.com)';
const args = {};
for (let i = 2; i < process.argv.length; i += 2) args[process.argv[i].replace(/^--/, '')] = process.argv[i + 1];
const skip = new Set(args.skip && existsSync(args.skip) ? JSON.parse(readFileSync(args.skip, 'utf8')) : []);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const slugify = s => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const unesc = s => s.replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ');
const validChord = c => /^[A-G][#b]?(?:m(?!aj)|maj|min|M|dim|aug|sus|add)?\d{0,2}M?(?:sus\d|add\d{1,2})?(?:[#b]\d{1,2}){0,2}(?:\/[A-G][#b]?)?$/.test(c);
const SECTION = /^(intro|introdução|verso|verse|pré-refrão|pre-refrao|refrão|refrao|chorus|ponte|bridge|final|outro|solo|interlúdio|interludio|parte\s*\d*|estrofe)\b/i;

const sm = await (await fetch('https://ukemasterpro.com/sitemap.xml', { headers: { 'user-agent': UA } })).text();
const ids = [...sm.matchAll(/ukemasterpro\.com\/musica\/([^<]+)/g)].map(m => m[1]);
console.log('sitemap musicas:', ids.length);
const rows = []; let duplicadas = 0, pendentes = 0;
for (const id of ids) {
  await sleep(350);
  let html;
  try {
    const r = await fetch(`https://ukemasterpro.com/api/musica?id=${id}`, { headers: { 'user-agent': UA } });
    if (r.status === 403 || r.status === 429) { console.log('BLOQUEIO', r.status); break; }
    if (!r.ok) { pendentes++; continue; }
    html = await r.text();
  } catch { pendentes++; continue; }
  const titleM = html.match(/<title>([^<]+)<\/title>/);
  const h1 = html.match(/<h1[^>]*>([^<]+)<\/h1>/);
  // título "Música - Artista | Cifra..."
  let title = '', artist = '';
  if (titleM) {
    const t = unesc(titleM[1]).replace(/\s*\|\s*Cifra.*$/i, '');
    const idx = t.lastIndexOf(' - ');
    if (idx > 0) { title = t.slice(0, idx).trim(); artist = t.slice(idx + 3).trim(); }
  }
  if (!title && h1) title = unesc(h1[1]).trim();
  if (artist && title.toLowerCase().startsWith(artist.toLowerCase() + ' ')) title = title.slice(artist.length).trim();
  const keyM = html.match(/Tom\s+([A-G][#b]?m?)/);
  // corpo em <pre> ou texto: linhas com [Acorde]
  const pre = html.match(/<pre[^>]*>([\s\S]*?)<\/pre>/i);
  const body = unesc((pre ? pre[1] : html).replace(/<[^>]+>/g, '\n'));
  const chords = [], sections = [], progression = [];
  let cur = null;
  const newSection = name => { cur = { name, chords: [] }; sections.push(cur); };
  for (const raw of body.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const secLine = line.replace(/[\[\]:]/g, '').trim();
    if (SECTION.test(secLine) && secLine.length <= 30 && !/\[[A-G]/.test(line)) { newSection(secLine); continue; }
    let found = [...line.matchAll(/\[([^\]]{1,10})\]/g)].map(m => m[1].trim()).filter(validChord);
    if (!found.length) { const toks = line.replace(/,/g,' ').split(/\s+/).filter(Boolean); if (toks.length && toks.length<=10 && toks.every(t=>validChord(t.replace(/\*+$/,''))||/^x\d+$/i.test(t)||/^\(.*\)$/.test(t))) found = toks.filter(t=>validChord(t.replace(/\*+$/,''))).map(t=>t.replace(/\*+$/,'')); }
    const rest = found.length && !line.includes('[') ? '' : line.replace(/\[[^\]]*\]/g, '').trim();
    if (found.length && rest.length <= 2) {
      // linha só de acordes = progressão
      if (!cur) newSection('Progressão da música');
      for (const c of found) {
        if (!chords.includes(c)) chords.push(c);
        if (progression[progression.length - 1] !== c) progression.push(c);
        if (cur.chords[cur.chords.length - 1] !== c && cur.chords.length < 32) cur.chords.push(c);
      }
    } else if (found.length && rest.length > 2) {
      // acordes inline na letra: extrai acorde, descarta letra (cue curta)
      if (!cur) newSection('Progressão da música');
      if (!cur.cue) cur.cue = rest.split(/\s+/).slice(0, 4).join(' ');
      for (const c of found) {
        if (!chords.includes(c)) chords.push(c);
        if (cur.chords[cur.chords.length - 1] !== c && cur.chords.length < 32) cur.chords.push(c);
      }
    } else if (cur && !cur.cue && rest.length > 2 && !/Confira a cifra|Abrir cifra/i.test(rest)) {
      cur.cue = rest.split(/\s+/).slice(0, 4).join(' ');
    }
  }
  const secs = sections.filter(s => s.chords.length).slice(0, 10);
  if (!title || !artist || chords.length < 2 || !secs.length) { pendentes++; console.log('pendente', id, title, artist, chords.length); continue; }
  const slug = `${slugify(artist)}-${slugify(title)}`;
  if (skip.has(slug) || rows.some(r => r.slug === slug)) { duplicadas++; continue; }
  rows.push({ slug, title, artist, source: 'ukemasterpro-producao', source_url: `https://ukemasterpro.com/api/musica?id=${id}`, key: keyM ? keyM[1] : null, chords, sections: secs });
}
writeFileSync(args.out || 'producao.json', JSON.stringify({ total: rows.length, duplicadas, pendentes, sitemap: ids.length, rows }, null, 1));
console.log('TOTAL novas com cifra', rows.length, '| duplicadas', duplicadas, '| pendentes', pendentes, '| sitemap', ids.length);
