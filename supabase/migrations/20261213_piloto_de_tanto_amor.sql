-- Piloto cifra-mapa: De Tanto Amor (sem letra integral; cue = trecho curto)
begin;
insert into public.songs(id,slug,title,artist,key,tempo,strumming_pattern,youtube_url,youtube_id,content,difficulty,category,lang,source,source_url,rights_status,chords,sections,featured,created_at,updated_at)
values('roberto-carlos-de-tanto-amor','roberto-carlos-de-tanto-amor','De Tanto Amor','Roberto Carlos','F',72,'↓ ↓ ↑ ↑ ↓ ↑','https://youtu.be/yqpJbPkxE4Q','yqpJbPkxE4Q','','Médio','MPB','pt','manual-piloto','https://youtu.be/yqpJbPkxE4Q','mapa-sem-letra',
 '["F","C","Eb6","D7","Gm","Bb","E","Am"]'::jsonb,
 '[{"name":"Intro","chords":["F","Eb6","C"],"bars":4,"cue":"(introdução)"},{"name":"Verso","chords":["F","Am","Gm","C"],"bars":8,"cue":"Ah, eu vim aqui…"},{"name":"Refrão","chords":["Bb","F","Gm","C","F"],"bars":8,"cue":"De tanto amor…"},{"name":"Ponte","chords":["D7","Gm","E","Am"],"bars":4,"cue":"(ponte)"},{"name":"Final","chords":["Bb","C","F"],"bars":4,"cue":"De tanto amor…"}]'::jsonb,
 true, now()::text, now()::text)
on conflict (id) do update set slug=excluded.slug,chords=excluded.chords,sections=excluded.sections,featured=true,youtube_url=excluded.youtube_url,youtube_id=excluded.youtube_id,updated_at=now()::text;

insert into public.song_versions(song_id,level,label,key,chords,sections,strumming,tip) values
('roberto-carlos-de-tanto-amor','facil','Fácil — pra começar','F','["F","C","Gm","Bb"]'::jsonb,
 '[{"name":"Verso","chords":["F","C"],"bars":8,"cue":"Ah, eu vim aqui…"},{"name":"Refrão","chords":["Bb","F","C","F"],"bars":8,"cue":"De tanto amor…"}]'::jsonb,
 '↓ ↓ ↓ ↓ (uma batida por compasso)','Só 4 acordes. Toca devagar, uma batida de cada vez, junto com o vídeo.'),
('roberto-carlos-de-tanto-amor','medio','Médio — tocando junto','F','["F","C","Gm","Bb","Am","D7"]'::jsonb,
 '[{"name":"Intro","chords":["F","C"],"bars":4,"cue":"(introdução)"},{"name":"Verso","chords":["F","Am","Gm","C"],"bars":8,"cue":"Ah, eu vim aqui…"},{"name":"Refrão","chords":["Bb","F","Gm","C","F"],"bars":8,"cue":"De tanto amor…"}]'::jsonb,
 '↓ ↓ ↑ ↑ ↓ ↑','Levada de balada. Troca de acorde sem parar a mão direita.'),
('roberto-carlos-de-tanto-amor','elaborado','Elaborado — harmonia completa','F','["F","C","Eb6","D7","Gm","Bb","E","Am"]'::jsonb,
 '[{"name":"Intro","chords":["F","Eb6","C"],"bars":4,"cue":"(introdução)"},{"name":"Verso","chords":["F","Am","Gm","C"],"bars":8,"cue":"Ah, eu vim aqui…"},{"name":"Refrão","chords":["Bb","F","Gm","C","F"],"bars":8,"cue":"De tanto amor…"},{"name":"Ponte","chords":["D7","Gm","E","Am"],"bars":4,"cue":"(ponte)"},{"name":"Final","chords":["Bb","C","F"],"bars":4,"cue":"De tanto amor…"}]'::jsonb,
 '↓ ↓ ↑ ↑ ↓ ↑ + dedilhado na intro','Eb6 e D7 dão a cor original. Capricha na ponte.')
on conflict (song_id,level) do update set chords=excluded.chords,sections=excluded.sections,strumming=excluded.strumming,tip=excluded.tip,label=excluded.label;
commit;
