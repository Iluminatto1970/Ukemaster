#!/usr/bin/env node
// Raspador de CATÁLOGO cifra-mapa — fonte Ultimate-Guitar (respondeu 200 da VPS;
// CifraClub/UkuTabs/Letras deram 403 em 2026-12-13, registrados, sem forçar).
// Extrai SOMENTE metadados + acordes [ch] + nomes de seção. NUNCA letra.
// Ritmo moderado, UA identificável, para a fonte em bloqueio (403/429).
import { writeFileSync } from 'node:fs';
const UA = 'UkeMasterPro-Catalogo/1.0 (+https://ukemasterpro.com; contato iluminattos@gmail.com)';
const ARTISTS = [
 'Roberto Carlos','Legião Urbana','Bob Marley','Tim Maia','Raul Seixas','Chico Buarque',
 'Caetano Veloso','Gilberto Gil','Djavan','Natiruts','O Rappa','Skank','Jota Quest',
 'Los Hermanos','Charlie Brown Jr','Capital Inicial',
];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const slugify = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const unesc = s => s.replace(/&quot;/g,'"').replace(/&#039;/g,"'").replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>');
async function get(url){
  const r = await fetch(url,{headers:{'user-agent':UA,'accept-language':'pt-BR'}});
  if(r.status===403||r.status===429) throw new Error(`BLOQUEIO ${r.status} ${url}`);
  if(!r.ok) return null;
  return await r.text();
}
function store(html){
  const m = html.match(/class="js-store" data-content="([^"]+)"/);
  if(!m) return null;
  try { return JSON.parse(unesc(m[1])); } catch { return null; }
}
function results(data){
  // procura recursivamente arrays de resultados com tab_url
  const out=[];
  (function walk(o){
    if(!o||typeof o!=='object') return;
    if(Array.isArray(o)){ o.forEach(walk); return; }
    if(o.tab_url && o.song_name) out.push(o);
    Object.values(o).forEach(walk);
  })(data);
  return out;
}
function parseTab(html){
  const data = store(html);
  let content='', tonality=null;
  (function walk(o){
    if(!o||typeof o!=='object') return;
    if(typeof o.content==='string' && o.content.includes('[ch]')) content=o.content;
    if(o.tonality_name) tonality=o.tonality_name;
    Object.values(o).forEach(walk);
  })(data);
  if(!content){
    const raw = unesc(html);
    content = raw;
  }
  const chords=[]; const sections=[]; let cur=null;
  for(const line of content.split(/\r?\n/)){
    const sec = line.match(/^\s*\[([A-Za-zÀ-ÿ][^\]]{1,30})\]\s*$/);
    if(sec && !/^(ch|\/ch|tab|\/tab)$/i.test(sec[1])){
      cur={name:sec[1].trim(),chords:[]}; sections.push(cur); continue;
    }
    for(const m of line.matchAll(/\[ch\]([^\[]+?)\[\/ch\]/g)){
      const c=m[1].trim();
      if(!chords.includes(c)) chords.push(c);
      if(cur && !cur.chords.includes(c)) cur.chords.push(c);
    }
  }
  return {chords, sections:sections.filter(s=>s.chords.length).slice(0,10), key:tonality||null};
}
const perArtist = Number(process.argv[2]||5);
const outFile = process.argv[3]||'catalogo-ug.json';
const rows=[]; const seen=new Set();
for(const artist of ARTISTS){
  let html;
  try{ html = await get(`https://www.ultimate-guitar.com/search.php?search_type=title&value=${encodeURIComponent(artist)}`); }
  catch(e){ console.log('PARA FONTE:',e.message); break; }
  if(!html){ console.log('sem busca',artist); continue; }
  const res = results(store(html))
    .filter(r=>/chords|ukulele/i.test(r.type||'') && slugify(r.artist_name||'').includes(slugify(artist).split('-')[0]))
    .sort((a,b)=>((/ukulele/i.test(b.type)?1:0)-(/ukulele/i.test(a.type)?1:0)) || ((b.votes||0)-(a.votes||0)));
  const picked=[]; const songsSeen=new Set();
  for(const r of res){
    const s=slugify(r.song_name);
    if(songsSeen.has(s)) continue;
    songsSeen.add(s); picked.push(r);
    if(picked.length>=perArtist) break;
  }
  console.log(artist, picked.length, 'musicas');
  for(const r of picked){
    const slug=`${slugify(r.artist_name)}-${slugify(r.song_name)}`;
    if(seen.has(slug)) continue;
    await sleep(1800);
    let page;
    try{ page = await get(r.tab_url); }
    catch(e){ console.log('PARA FONTE:',e.message); process.exitCode=2; break; }
    if(!page) continue;
    const {chords,sections,key} = parseTab(page);
    if(!chords.length){ console.log('  pula sem acordes',r.song_name); continue; }
    seen.add(slug);
    rows.push({slug,title:r.song_name,artist:r.artist_name,source:'ultimate-guitar',source_url:r.tab_url,key,chords,sections});
    console.log(' ',r.song_name,'|',chords.join(' '));
  }
  await sleep(2000);
}
writeFileSync(outFile, JSON.stringify({total:rows.length,rows},null,1));
console.log('TOTAL',rows.length,'->',outFile);
