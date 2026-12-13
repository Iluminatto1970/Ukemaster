select json_build_object('songs', coalesce(json_agg(x order by x->>'artist', x->>'title'),'[]'::json))
from (
  select json_build_object(
    'slug',s.slug,'title',s.title,'artist',s.artist,'key',s.key,
    'chords',s.chords,'sections',s.sections,'source_url',s.source_url,
    'youtube',s.youtube_id,
    'versions',(select json_agg(json_build_object(
        'level',v.level,'label',v.label,'chords',v.chords,'sections',v.sections,
        'strumming',v.strumming,'tip',v.tip)
        order by case v.level when 'facil' then 1 when 'medio' then 2 else 3 end)
      from public.song_versions v where v.song_id=s.id)
  ) x from public.songs s
) t;
