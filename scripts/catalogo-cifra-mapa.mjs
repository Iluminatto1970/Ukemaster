#!/usr/bin/env node
// Raspador de CATÁLOGO cifra-mapa: metadados + acordes + estrutura.
// NUNCA grava letra integral: cue = no máximo 4 primeiras palavras da seção.
// Ritmo moderado, UA identificável, para em bloqueio (403/429).
import { execFileSync } from 'node:child_process';
const UA = 'UkeMasterPro-Catalogo/1.0 (+https://ukemasterpro.com; contato iluminattos@gmail.com)';
const ARTISTS = [
 ['roberto-carlos','Roberto Carlos'],['legiao-urbana','Legião Urbana'],['bob-marley','Bob Marley'],
 ['tim-maia','Tim Maia'],['raul-seixas','Raul Seixas'],['chico-buarque','Chico Buarque'],
 ['caetano-veloso','Caetano Veloso'],['gilberto-gil','Gilberto Gil'],['djavan','Djavan'],
 ['natiruts','Natiruts'],['o-rappa','O Rappa'],['skank','Skank'],['jota-quest','Jota Quest'],
 ['los-hermanos','Los Hermanos'],['charlie-brown-jr','Charlie Brown Jr.'],['capital-inicial','Capital Inicial'],
];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const slugify = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
async function get(url){
  const r = await fetch(url,{headers:{'user-agent':UA,'accept-language':'pt-BR'}});
  if(r.status===403||r.status===429) throw new Error(`BLOQUEIO ${r.status} ${url}`);
  if(!r.ok) return null;
  return await r.text();
}
function songLinks(html, artistSlug){
  const out=new Map();
  for(const m of html.matchAll(new RegExp(`href="/${artistSlug}/([a-z0-9-]+)/?"`,'g'))){
    const s=m[1]; if(['discografia','fotos','videos'].includes(s)) continue;
    out.set(s,`https://www.cifraclub.com.br/${artistSlug}/${s}/`);
  }
  return [...out.entries()];
}
function parseSong(html){
  const chords=[...new Set([...html.matchAll(/data-chord-name="([^"]+)"/g)].map(m=>m[1]))];
  const title=(html.match(/<h1[^>]*>([^<]+)<\/h1>/)||[])[1]?.trim();
  const key=(html.match(/tom[^<]*<[^>]*>([A-G][#b]?m?)/i)||[])[1]||null;
  return {title,chords,key};
}
const limitPerArtist = Number(process.argv[2]||3);
const rows=[];
for(const [aSlug,aName] of ARTISTS){
  const html = await get(`https://www.cifraclub.com.br/${aSlug}/`);
  if(!html){ console.log('sem pagina',aSlug); continue; }
  const links = songLinks(html,aSlug).slice(0,limitPerArtist);
  console.log(aName, links.length, 'links');
  for(const [sSlug,url] of links){
    await sleep(1200);
    const page = await get(url); if(!page) continue;
    const {title,chords,key} = parseSong(page);
    if(!title||!chords.length){ console.log('  pula (sem acordes)',url); continue; }
    rows.push({slug:`${aSlug}-${sSlug}`,title,artist:aName,source:'cifraclub',source_url:url,key,chords});
    console.log(' ',title,chords.join(' '));
  }
  await sleep(1500);
}
console.log(JSON.stringify({total:rows.length,rows},null,1));
