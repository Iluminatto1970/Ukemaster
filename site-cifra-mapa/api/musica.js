// Prerender SEO de /musica/<slug>: mesmo shell/visual da home, com
// title/description/canonical/OG/JSON-LD próprios da música e conteúdo
// textual (acordes por seção) para crawlers. Sem letra integral.
const songs = require('./_songs.json');
const bySlug = new Map(songs.map((s) => [s.slug, s]));

const esc = (t) =>
  String(t || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

module.exports = async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.statusCode = 405; res.setHeader('Allow', 'GET, HEAD'); return res.end(); }
  const slug = /^[a-z0-9-]{1,120}$/.test(String((req.query && req.query.slug) || '')) ? String(req.query.slug) : '';
  const s = bySlug.get(slug);
  if (!s) {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('X-Robots-Tag', 'noindex');
    return res.end(
      '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Música não encontrada — UkeMaster Pro</title></head>' +
        '<body><h1>Música não encontrada</h1><p><a href="https://ukemasterpro.com/">Voltar ao catálogo do UkeMaster Pro</a></p></body></html>'
    );
  }

  const url = `https://ukemasterpro.com/musica/${s.slug}`;
  const title = `${s.title} — ${s.artist} | Cifra de Ukulele Fácil, Médio e Elaborado — UkeMaster Pro`;
  const chords = (s.chords || []).join(', ');
  const desc = `Cifra de ${s.title} (${s.artist}) no ukulele${s.key ? `, tom ${s.key}` : ''}: acordes ${chords}, diagramas e versões fácil, médio e elaborado pra tocar junto.`;

  let shell;
  try {
    const r = await fetch('https://ukemasterpro.com/', { headers: { 'user-agent': 'ukemaster-prerender' }, signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error('shell ' + r.status);
    shell = await r.text();
  } catch (e) {
    shell = '';
  }
  if (!shell || !shell.includes('</head>')) {
    res.statusCode = 302;
    res.setHeader('Location', '/');
    return res.end();
  }

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'MusicRecording',
    name: s.title,
    byArtist: { '@type': 'MusicGroup', name: s.artist },
    url,
    inLanguage: 'pt-BR',
    ...(/^[A-Za-z0-9_-]{6,20}$/.test(String(s.youtube||'')) ? { video: { '@type': 'VideoObject', name: `${s.title} no ukulele`, embedUrl: `https://www.youtube-nocookie.com/embed/${s.youtube}` } } : {}),
  };

  const sectionsHtml = (s.sections || [])
    .map((sec) => `<h2>${esc(sec.name)}</h2><p>${esc((sec.chords || []).join(' → '))}</p>`)
    .join('');

  let html = shell
    .replace(/<title>[^<]*<\/title>/, () => `<title>${esc(title)}</title>`)
    .replace(/<meta name="description" content="[^"]*">/, () => `<meta name="description" content="${esc(desc)}">`)
    .replace(/<link rel="canonical" href="[^"]*">/, () => `<link rel="canonical" href="${url}">`)
    .replace(/<meta property="og:title" content="[^"]*">/, () => `<meta property="og:title" content="${esc(title)}">`)
    .replace(/<meta property="og:description" content="[^"]*">/, () => `<meta property="og:description" content="${esc(desc)}">`)
    .replace(/<meta property="og:url" content="[^"]*">/, () => `<meta property="og:url" content="${url}">`)
    .replace(/<meta property="og:type" content="[^"]*">/, () => '<meta property="og:type" content="music.song">')
    .replace(/<meta name="twitter:title" content="[^"]*">/, () => `<meta name="twitter:title" content="${esc(title)}">`)
    .replace(/<meta name="twitter:description" content="[^"]*">/, () => `<meta name="twitter:description" content="${esc(desc)}">`);

  if (!html.includes('rel="canonical"')) {
    html = html.replace('</head>', `<link rel="canonical" href="${url}"></head>`);
  }
  html = html.replace(
    '</head>',
    `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script></head>`
  );
  html = html.replace(
    '</body>',
    `<noscript><main><h1>${esc(s.title)} — ${esc(s.artist)}</h1>` +
      `<p>Cifra de ukulele${s.key ? ` no tom ${esc(s.key)}` : ''}. Acordes: ${esc(chords)}.</p>` +
      `<p>Mapa de acordes próprio do UkeMaster Pro, em três versões: Fácil (poucos acordes, uma batida por compasso, pra começar), ` +
      `Médio (tocando junto, sem parar a mão direita) e Elaborado (harmonia completa). Siga a estrutura abaixo — intro, verso, refrão e ponte — ` +
      `com os diagramas de posição e a levada na página interativa.</p>` +
      `<h2>Como estudar esta música</h2><p>Comece pela versão Fácil, uma seção de cada vez, em loop, até a troca entre ${(s.chords||[]).slice(0,4).map(esc).join(', ')} ficar automática. ` +
      `Mantenha a mão direita batendo mesmo se a esquerda atrasar: entre no compasso seguinte sem parar o pulso. Depois junte verso e refrão, ` +
      `passe à versão Média com a levada completa e só então à Elaborada. Afine em G4 C4 E4 A4 antes de praticar e use andamento confortável no metrônomo.</p>${sectionsHtml}` +
      `<p><a href="https://ukemasterpro.com/trilhas">Trilhas de aprendizado</a> · <a href="https://ukemasterpro.com/dicionario">Dicionário de acordes</a> · ` +
      `<a href="https://ukemasterpro.com/direitos-autorais.html">Direitos autorais e remoção</a></p></main></noscript></body>`
  );

  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800');
  return res.end(html);
};
