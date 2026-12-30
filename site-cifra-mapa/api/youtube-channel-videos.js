// Vídeos mais recentes do canal @ukemasterpro via feed RSS oficial do
// YouTube (sem API key). Mesmo mecanismo do portal original
// (api/youtube-channel-videos): o servidor busca o RSS (sem CORS no
// navegador) e o site consome JSON — publicação nova aparece sozinha.
const CHANNEL_ID = 'UC5XGoOjad_ayfsIIP9Habvg';
const FEED = `https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`;

function decode(s) {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();
}

export default async function handler(req, res) {
  if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); res.status(405).json({ channel: '@ukemasterpro', videos: [] }); return; }
  try {
    const r = await fetch(FEED, { headers: { 'user-agent': 'UkeMasterPro/1.0 (+https://ukemasterpro.com)' }, signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error('feed ' + r.status);
    const xml = await r.text();
    const videos = [];
    for (const entry of xml.split('<entry>').slice(1)) {
      const id = (entry.match(/<yt:videoId>([^<]+)<\/yt:videoId>/) || [])[1];
      const title = (entry.match(/<title>([\s\S]*?)<\/title>/) || [])[1];
      const published = (entry.match(/<published>([^<]+)<\/published>/) || [])[1];
      if (!id || !title || !/^[A-Za-z0-9_-]{6,20}$/.test(id)) continue;
      videos.push({
        id,
        title: decode(title),
        url: `https://www.youtube.com/watch?v=${id}`,
        thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
        publishedAt: published || null,
        kind: 'video',
        views: null,
      });
    }
    res.setHeader('Cache-Control', 's-maxage=900, stale-while-revalidate=3600');
    res.status(200).json({ channel: '@ukemasterpro', videos });
  } catch (e) {
    console.error('youtube-channel-videos:', e && e.message);
    res.status(502).json({ channel: '@ukemasterpro', videos: [] });
  }
}
