-- First 12 beats (18/12/2026). BPM/key auto-detected, pending confirmation; line proposed from the names.
insert into public.beats (slug, title, line, bpm, musical_key, metadata_estimated, status, duration_sec, position) values
 ('hypnotic-luxury','Hypnotic Luxury','luxury-west-coast',73,null,true,'available',158.0,1),
 ('guitar-rhythm','Guitar Rhythm','luxury-west-coast',79,'F minor',true,'available',158.8,2),
 ('coincidences','COINCIDENCES','luxury-west-coast',76,null,true,'available',153.2,3),
 ('cinematic-grandeur','Cinematic Grandeur','soulful-drumless',79,'B minor',true,'available',192.2,4),
 ('dusty-rhodes-loop','Dusty Rhodes Loop','soulful-drumless',75,'C minor',true,'available',158.0,5),
 ('dusty-soul','Dusty Soul','soulful-drumless',79,'C major',true,'available',100.4,6),
 ('dusty-soul-loop','Dusty Soul Loop','soulful-drumless',85,'A minor',true,'available',136.6,7),
 ('dusty-soul-fragments','Dusty Soul Fragments','soulful-drumless',84,null,true,'available',142.0,8),
 ('gritty-blues','Gritty Blues','soulful-drumless',81,'Eb minor',true,'available',203.5,9),
 ('gritty-soul','Gritty Soul','soulful-drumless',75,null,true,'available',187.6,10),
 ('gritty-underground','Gritty Underground','soulful-drumless',78,null,true,'available',163.0,11),
 ('how-it-feel','HOW IT FEEL','soulful-drumless',79,'F# major',true,'available',91.4,12)
on conflict (slug) do nothing;
