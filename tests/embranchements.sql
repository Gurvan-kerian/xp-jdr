-- Test des fonctions xp_emb_* sur une base d'essai VIDE (jamais la base de la table), après schema-complet.sql.
-- Usage : psql -v ON_ERROR_STOP=1 -f tests/embranchements.sql — tout est annulé à la fin (rollback).
begin;
insert into settings values ('code_hash', encode(sha256('T'), 'hex'));
insert into pins (player, hash) values ('mj','x'),('mj2','x'),('jo','x'),('al','x');
insert into pin_tokens (token, player) values ('tm','mj'),('tm2','mj2'),('tj','jo'),('ta','al');
insert into docs (coll, id, data) values ('players','mj','{"role":"MJ","persos":[]}'),('players','mj2','{"role":"MJ","persos":[]}'),
 ('players','jo','{"role":"Joueur","persos":["k"]}'),('players','al','{"role":"Joueur","persos":["s"]}'),('fiches','e1','{"genre":"evenement","nom":"Ev"}');
create temp table a(v jsonb);
insert into a values ('{"dep":"D","q1":"Q1","c2":true,"q2":"Q2","tr":"TRONC","fin":"FIN",
 "o1":[{"id":"a","lab":"A","txt":"ta","m":"t"},{"id":"b","lab":"B","txt":"tb","m":"f"},{"id":"c","lab":"C","txt":"SECRETC","m":"p","q":"QC","o":[{"id":"x","lab":"X","txt":"tx"},{"id":"y","lab":"Y","txt":"ty"}]}],
 "o2":[{"id":"d","lab":"DD","txt":"td"},{"id":"e","lab":"EE","txt":"te"}]}');
create function pg_temp.ok(b boolean, m text) returns void language plpgsql as $$ begin if b is not true then raise exception 'ÉCHEC : %', m; end if; raise notice 'ok %', m; end $$;
create function pg_temp.ko(q text, m text) returns void language plpgsql as $$ begin begin execute q; exception when others then raise notice 'ok %', m; return; end; raise exception 'ÉCHEC : %', m; end $$;
select pg_temp.ko($$select xp_emb_liste('faux','mj','tm')$$, 'code faux refusé');
select pg_temp.ko($$select xp_emb_liste('T','mj','tj')$$, 'jeton d''un autre compte refusé');
select pg_temp.ko($$select xp_emb_liste('T','mj',null)$$, 'jeton absent refusé');
select pg_temp.ok(xp_emb_set('T','jo','tj','s1','k','e1','{"nom":"N"}',v)->>'err'='forbidden','un joueur ne crée pas') from a;
select pg_temp.ok((xp_emb_set('T','mj','tm','s1','k','e1','{"nom":"N","debut":{"a":1900,"m":5,"j":8}}',v)->>'ok')::boolean,'le MJ crée') from a;
select pg_temp.ok(xp_emb_lire('T','jo','tj','s1') is null and xp_emb_lire('T','mj2','tm2','s1') is null,'en préparation : invisible du joueur et des autres MJ');
select pg_temp.ok(xp_emb_set('T','mj2','tm2','s1','k','e1','{}','{}')->>'err'='forbidden','un autre MJ ne modifie pas');
select pg_temp.ok((xp_emb_set('T','mj','tm','s2','zz','e1','{"nom":"N"}',v)->>'ok')::boolean and xp_emb_envoyer('T','mj','tm','s2')->>'err'='joueur','PJ sans joueur : envoi refusé') from a;
select pg_temp.ok((xp_emb_set('T','mj','tm','s3','k','e1','{"nom":"N"}',v||'{"tr":" "}')->>'ok')::boolean and xp_emb_envoyer('T','mj','tm','s3')->>'err'='manque','texte manquant : envoi refusé') from a;
select pg_temp.ok(xp_emb_choisir('T','jo','tj','s1',1,'a')->>'err'='forbidden','pas de choix avant l''envoi');
select pg_temp.ok(xp_emb_envoyer('T','mj','tm','s1')->>'joueur'='jo','envoi au joueur du PJ');
select pg_temp.ok(xp_emb_lire('T','jo','tj','s1')::text !~ 'SECRETC|TRONC|FIN|"ta"' and xp_emb_lire('T','jo','tj','s1')->'arbre' is not null and xp_emb_lire('T','jo','tj','s1')->>'arbre' is null,'le joueur ne reçoit que le départ et les libellés');
select pg_temp.ok(xp_emb_lire('T','jo','tj','s1')::text !~ '"m": *"','la suite d''une option n''est pas indiquée');
select pg_temp.ok(xp_emb_lire('T','al','ta','s1') is null and json_array_length(xp_emb_liste('T','al','ta'))=0 and json_array_length(xp_emb_liste('T','mj2','tm2'))=0,'autres comptes : rien');
select pg_temp.ok(xp_emb_choisir('T','al','ta','s1',1,'a')->>'err'='forbidden','un autre joueur ne choisit pas');
select pg_temp.ok(xp_emb_choisir('T','jo','tj','s1',1,'zz')->>'err'='option','option inconnue refusée');
select pg_temp.ok(xp_emb_choisir('T','jo','tj','s1',2,'a')->>'err'='deja','étape sautée refusée');
select pg_temp.ok((xp_emb_choisir('T','jo','tj','s1',1,'a')->>'ok')::boolean,'premier choix');
select pg_temp.ok(xp_emb_choisir('T','jo','tj','s1',1,'b')->>'err'='deja','choix déjà fait refusé');
select pg_temp.ok(xp_emb_lire('T','jo','tj','s1')::text ~ 'TRONC' and xp_emb_lire('T','jo','tj','s1')::text !~ 'SECRETC|FIN','la suite est débloquée, pas le reste');
select pg_temp.ok((xp_emb_set('T','mj','tm','s1','k','e1','{"nom":"N"}',jsonb_set(v,'{o1,0,txt}','"ta2"')||'{"dep":"D2","tr":"AUTRE"}')->>'ok')::boolean,'textes déjà débloqués modifiables') from a;
select pg_temp.ok(xp_emb_lire('T','jo','tj','s1')::text ~ 'D2.*ta2.*AUTRE','le joueur reçoit les textes corrigés');
select pg_temp.ok(xp_emb_set('T','mj','tm','s1','k','e1','{"nom":"N"}',v||'{"tr":" "}')->>'err'='manque','texte vidé refusé') from a;
select pg_temp.ok(bool_and(xp_emb_set('T','mj','tm','s1','k','e1','{"nom":"N"}',w)->>'err'='lu'),'question, option, enchaînement affichés : verrouillés')
 from a, lateral (values (v||'{"q1":"Z"}'),(v||'{"q2":"Z"}'),(v||'{"c2":false}'),(jsonb_set(v,'{o1,1,lab}','"Z"')),(jsonb_set(v,'{o1,0,m}','"f"')),(jsonb_set(v,'{o2,0,lab}','"Z"')),(v #- '{o2,1}' || '{}')) t(w);
select pg_temp.ok((xp_emb_set('T','mj','tm','s1','k','e1','{"nom":"N"}',jsonb_set(v,'{o1,2,q}','"QC2"'))->>'ok')::boolean,'question d''une branche non prise modifiable') from a;
select pg_temp.ok((xp_emb_set('T','mj','tm','s1','k','e1','{"nom":"N","debut":{"a":1900,"m":5,"j":8}}',v||'{"fin":"FIN2"}')->>'ok')::boolean,'passage non lu corrigé') from a;
select pg_temp.ok(xp_emb_valider('T','mj','tm','s1','e1')->>'err'='deja','pas de validation avant la fin');
select pg_temp.ok(xp_emb_annuler('T','jo','tj','s1',1)->>'err'='forbidden','le joueur n''annule pas');
select pg_temp.ok(xp_emb_choisir('T','jo','tj','s1',2,'d')->'sc'->>'etat'='relire','fin du chemin : à relire');
select pg_temp.ok((xp_emb_annuler('T','mj','tm','s1',1)->>'ok')::boolean,'le MJ annule');
select pg_temp.ok((select choix='[]' and etat='joue' from scenes_emb where id='s1'),'annuler le premier annule tout');
select pg_temp.ok((xp_emb_choisir('T','jo','tj','s1',1,'c')->'sc'->'chemin'->>'q')='QC' and xp_emb_choisir('T','jo','tj','s1',2,'y')->'sc'->>'etat'='relire','option avec son propre choix');
select xp_emb_annuler('T','mj','tm','s1',2);
select pg_temp.ok((select choix='["c"]' from scenes_emb where id='s1'),'annuler le deuxième garde le premier');
select xp_emb_annuler('T','mj','tm','s1',1);
select pg_temp.ok(xp_emb_choisir('T','jo','tj','s1',1,'b')->'sc'->>'etat'='relire','option qui s''arrête là');
select xp_emb_annuler('T','mj','tm','s1',1);select xp_emb_choisir('T','jo','tj','s1',1,'a');select xp_emb_choisir('T','jo','tj','s1',2,'e');
select pg_temp.ok(xp_emb_notif('T','jo','tj','s1')->>'mj'='mj' and xp_emb_notif('T','al','ta','s1') is null,'notification : seulement pour les personnes concernées');
select pg_temp.ok(xp_emb_valider('T','mj','tm','s1','zz')->>'err'='ev','événement disparu : refus');
select pg_temp.ok((xp_emb_valider('T','mj','tm','s1','e1')->>'ok')::boolean,'validation');
select pg_temp.ok((select data->>'desc'=E'D\n\nta\n\nTRONC\n\nte\n\nFIN2' and data->'pj'='["k"]' and data->>'par'='mj' and data->'debut'->>'j'='8' from docs where coll='fiches' and data->>'genre'='scene'),'scène créée : texte continu, sans titres de choix');
select pg_temp.ok(not exists(select 1 from scenes_emb where id='s1') and not exists(select 1 from docs where data::text ~ 'SECRETC'),'branches supprimées, jamais dans docs');
select pg_temp.ok(not (xp_emb_suppr('T','mj2','tm2','s2')->>'ok')::boolean and (xp_emb_suppr('T','mj','tm','s2')->>'ok')::boolean,'suppression par son auteur seulement');
set role anon;
select pg_temp.ko('select * from public.scenes_emb','table illisible en direct');
select pg_temp.ko($$select public.xp_emb_chemin('{}','[]')$$,'fonctions internes fermées');
select pg_temp.ko($$select public.xp_emb_fixe('{}','[]')$$,'xp_emb_fixe fermée');
rollback;
