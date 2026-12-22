-- La belle appli — Scènes à embranchements (22/12/2026)
-- Table à part, jamais chargée avec le reste : le serveur ne renvoie au joueur que les passages débloqués.
-- À exécuter une fois dans l'éditeur SQL de Supabase (peut être relancé sans risque).

create table if not exists public.scenes_emb (
  id text not null primary key,
  mj text not null, joueur text, pj text not null, ev text not null,
  etat text not null default 'prep' check (etat in ('prep','joue','relire')),
  meta jsonb not null default '{}'::jsonb,   -- nom, debut, duree, per
  arbre jsonb not null default '{}'::jsonb,  -- dep, q1, o1[{id,lab,txt,m,q,o[]}], tr, c2, q2, o2[{id,lab,txt}], fin
  choix jsonb not null default '[]'::jsonb,  -- identifiants des options retenues, dans l'ordre
  updated_at timestamptz not null default now());
alter table public.scenes_emb enable row level security;
revoke all on public.scenes_emb from public, anon, authenticated;

-- Compte reconnu : code de la table + jeton remis après le PIN
create or replace function public.xp_emb_who(p_code text, p_player text, p_token text)
 returns void language plpgsql stable security definer set search_path to 'public'
as $f$
begin
  if not public.xp_ok(p_code) then raise exception 'code invalide' using errcode = '28000'; end if;
  if not exists (select 1 from public.pin_tokens where token = p_token and player = p_player) then
    raise exception 'identité non reconnue' using errcode = '28000'; end if;
end $f$;

create or replace function public.xp_emb_opt(l jsonb, i text)
 returns jsonb language sql immutable set search_path to 'public'
as $f$ select x from jsonb_array_elements(coalesce(l, '[]'::jsonb)) x where x->>'id' = i limit 1 $f$;

-- Options montrées au joueur : identifiant et libellé seulement
create or replace function public.xp_emb_labs(l jsonb)
 returns jsonb language sql immutable set search_path to 'public'
as $f$ select coalesce(jsonb_agg(jsonb_build_object('id', x.v->>'id', 'lab', x.v->>'lab') order by x.n), '[]'::jsonb)
       from jsonb_array_elements(coalesce(l, '[]'::jsonb)) with ordinality x(v, n) $f$;

-- Chemin suivi : { fil:[{c?,t}], q?, o?, fini } — le même calcul que emPath (js/chronique.js)
create or replace function public.xp_emb_chemin(a jsonb, c jsonb)
 returns jsonb language plpgsql immutable set search_path to 'public'
as $f$
declare fil jsonb := jsonb_build_array(jsonb_build_object('t', coalesce(a->>'dep', '')));
  x jsonb; y jsonb; l2 jsonb; q2 text; m text;
begin
  if jsonb_array_length(c) = 0 then
    return jsonb_build_object('fil', fil, 'q', coalesce(a->>'q1', ''), 'o', public.xp_emb_labs(a->'o1'), 'fini', false); end if;
  x := public.xp_emb_opt(a->'o1', c->>0);
  if x is null then return null; end if;
  m := coalesce(x->>'m', 't');
  fil := fil || jsonb_build_object('c', x->>'lab', 't', coalesce(x->>'txt', ''));
  if m = 'f' then return jsonb_build_object('fil', fil, 'fini', true); end if;
  if m = 'p' then l2 := x->'o'; q2 := x->>'q';
  else
    fil := fil || jsonb_build_object('t', coalesce(a->>'tr', ''));
    if not coalesce((a->>'c2')::boolean, false) then return jsonb_build_object('fil', fil, 'fini', true); end if;
    l2 := a->'o2'; q2 := a->>'q2';
  end if;
  if jsonb_array_length(c) < 2 then
    return jsonb_build_object('fil', fil, 'q', coalesce(q2, ''), 'o', public.xp_emb_labs(l2), 'fini', false); end if;
  y := public.xp_emb_opt(l2, c->>1);
  if y is null then return null; end if;
  fil := fil || jsonb_build_object('c', y->>'lab', 't', coalesce(y->>'txt', ''));
  if m = 't' and btrim(coalesce(a->>'fin', '')) <> '' then fil := fil || jsonb_build_object('t', a->>'fin'); end if;
  return jsonb_build_object('fil', fil, 'fini', true);
end $f$;

-- Une liste d'options est complète : 2 à 5, identifiants uniques, libellés et textes remplis
create or replace function public.xp_emb_olist(l jsonb)
 returns boolean language sql immutable set search_path to 'public'
as $f$ select count(*) between 2 and 5 and count(distinct x->>'id') = count(*)
         and coalesce(bool_and(btrim(coalesce(x->>'lab', '')) <> '' and btrim(coalesce(x->>'txt', '')) <> ''), false)
       from jsonb_array_elements(coalesce(l, '[]'::jsonb)) x $f$;

create or replace function public.xp_emb_complet(a jsonb)
 returns boolean language sql immutable set search_path to 'public'
as $f$
  select btrim(coalesce(a->>'dep', '')) <> '' and btrim(coalesce(a->>'q1', '')) <> '' and public.xp_emb_olist(a->'o1')
    and not exists (select 1 from jsonb_array_elements(coalesce(a->'o1', '[]'::jsonb)) x
                    where x->>'m' = 'p' and (btrim(coalesce(x->>'q', '')) = '' or not public.xp_emb_olist(x->'o')))
    and (not exists (select 1 from jsonb_array_elements(coalesce(a->'o1', '[]'::jsonb)) x where coalesce(x->>'m', 't') = 't')
         or (btrim(coalesce(a->>'tr', '')) <> ''
             and (not coalesce((a->>'c2')::boolean, false) or (btrim(coalesce(a->>'q2', '')) <> '' and public.xp_emb_olist(a->'o2')))))
$f$;

-- Vue d'une scène : MJ auteur = tout ; joueur = son chemin et le choix en cours
create or replace function public.xp_emb_vue(r public.scenes_emb, tout boolean)
 returns json language sql stable set search_path to 'public'
as $f$
  select json_build_object('id', r.id, 'mj', r.mj, 'joueur', r.joueur, 'pj', r.pj, 'ev', r.ev, 'etat', r.etat, 'meta', r.meta,
    'n', jsonb_array_length(r.choix), 'chemin', public.xp_emb_chemin(r.arbre, r.choix),
    'arbre', case when tout then r.arbre end, 'choix', case when tout then r.choix end)
$f$;

create or replace function public.xp_emb_liste(p_code text, p_player text, p_token text)
 returns json language plpgsql stable security definer set search_path to 'public'
as $f$
begin
  perform public.xp_emb_who(p_code, p_player, p_token);
  return coalesce((select json_agg(json_build_object('id', s.id, 'mj', s.mj, 'joueur', s.joueur, 'pj', s.pj, 'ev', s.ev, 'etat', s.etat,
      'meta', s.meta, 'n', jsonb_array_length(s.choix), 'complet', case when s.mj = p_player then public.xp_emb_complet(s.arbre) end) order by s.updated_at)
    from public.scenes_emb s where s.mj = p_player or (s.joueur = p_player and s.etat <> 'prep')), '[]'::json);
end $f$;

create or replace function public.xp_emb_lire(p_code text, p_player text, p_token text, p_id text)
 returns json language plpgsql stable security definer set search_path to 'public'
as $f$
declare r public.scenes_emb%rowtype;
begin
  perform public.xp_emb_who(p_code, p_player, p_token);
  select * into r from public.scenes_emb where id = p_id;
  if not found or not (r.mj = p_player or (r.joueur = p_player and r.etat <> 'prep')) then return null; end if;
  return public.xp_emb_vue(r, r.mj = p_player);
end $f$;

-- 22/12 : ce qui ne change plus après l'envoi — les questions, options et enchaînements déjà affichés au joueur. Les textes restent modifiables (même calcul que emLock, js/chronique.js, hors textes).
create or replace function public.xp_emb_fixe(a jsonb, c jsonb)
 returns jsonb language plpgsql immutable set search_path to 'public'
as $f$
declare r jsonb := jsonb_build_object('q1', coalesce(a->>'q1', ''), 'o1', public.xp_emb_labs(a->'o1')); x jsonb; m text;
begin
  if jsonb_array_length(c) = 0 then return r; end if;
  x := public.xp_emb_opt(a->'o1', c->>0);
  if x is null then return null; end if;
  m := coalesce(x->>'m', 't');
  r := r || jsonb_build_object('m', m);
  if m = 'p' then r := r || jsonb_build_object('q2', coalesce(x->>'q', ''), 'o2', public.xp_emb_labs(x->'o'));
  elsif m = 't' and coalesce((a->>'c2')::boolean, false) then r := r || jsonb_build_object('q2', coalesce(a->>'q2', ''), 'o2', public.xp_emb_labs(a->'o2')); end if;
  return r;
end $f$;

-- Créer ou modifier (MJ auteur). Après l'envoi : les choix affichés au joueur ne changent plus (xp_emb_fixe) ; les textes, déjà lus compris, restent modifiables.
create or replace function public.xp_emb_set(p_code text, p_player text, p_token text, p_id text, p_pj text, p_ev text, p_meta jsonb, p_arbre jsonb)
 returns json language plpgsql security definer set search_path to 'public'
as $f$
declare r public.scenes_emb%rowtype;
begin
  perform public.xp_emb_who(p_code, p_player, p_token);
  if length(p_arbre::text) > 400000 then return json_build_object('ok', false, 'err', 'taille'); end if;
  select * into r from public.scenes_emb where id = p_id for update;
  if not found then
    if not exists (select 1 from public.docs where coll = 'players' and id = p_player
                   and data->>'role' = 'MJ' and not coalesce((data->>'parti')::boolean, false)) then
      return json_build_object('ok', false, 'err', 'forbidden'); end if;
    insert into public.scenes_emb (id, mj, pj, ev, meta, arbre) values (p_id, p_player, p_pj, p_ev, p_meta, p_arbre);
    return json_build_object('ok', true);
  end if;
  if r.mj <> p_player then return json_build_object('ok', false, 'err', 'forbidden'); end if;
  if r.etat = 'prep' then
    update public.scenes_emb set pj = p_pj, ev = p_ev, meta = p_meta, arbre = p_arbre, updated_at = now() where id = p_id;
    return json_build_object('ok', true);
  end if;
  if public.xp_emb_fixe(p_arbre, r.choix) is distinct from public.xp_emb_fixe(r.arbre, r.choix) then
    return json_build_object('ok', false, 'err', 'lu'); end if;
  if not public.xp_emb_complet(p_arbre) then return json_build_object('ok', false, 'err', 'manque'); end if;
  update public.scenes_emb set ev = p_ev, meta = p_meta, arbre = p_arbre, updated_at = now() where id = p_id;
  return json_build_object('ok', true);
end $f$;

create or replace function public.xp_emb_envoyer(p_code text, p_player text, p_token text, p_id text)
 returns json language plpgsql security definer set search_path to 'public'
as $f$
declare r public.scenes_emb%rowtype; j text;
begin
  perform public.xp_emb_who(p_code, p_player, p_token);
  select * into r from public.scenes_emb where id = p_id for update;
  if not found or r.mj <> p_player then return json_build_object('ok', false, 'err', 'forbidden'); end if;
  if r.etat <> 'prep' then return json_build_object('ok', false, 'err', 'deja'); end if;
  if not public.xp_emb_complet(r.arbre) then return json_build_object('ok', false, 'err', 'manque'); end if;
  select id into j from public.docs where coll = 'players' and not coalesce((data->>'parti')::boolean, false)
    and jsonb_typeof(data->'persos') = 'array' and data->'persos' ? r.pj order by (id = p_player), id limit 1;
  if j is null then return json_build_object('ok', false, 'err', 'joueur'); end if;
  update public.scenes_emb set etat = 'joue', joueur = j, choix = '[]'::jsonb, updated_at = now() where id = p_id;
  return json_build_object('ok', true, 'joueur', j);
end $f$;

create or replace function public.xp_emb_choisir(p_code text, p_player text, p_token text, p_id text, p_n int, p_opt text)
 returns json language plpgsql security definer set search_path to 'public'
as $f$
declare r public.scenes_emb%rowtype; c jsonb;
begin
  perform public.xp_emb_who(p_code, p_player, p_token);
  select * into r from public.scenes_emb where id = p_id for update;
  if not found or r.etat = 'prep' or r.joueur is distinct from p_player then return json_build_object('ok', false, 'err', 'forbidden'); end if;
  if r.etat <> 'joue' or p_n is distinct from jsonb_array_length(r.choix) + 1 then return json_build_object('ok', false, 'err', 'deja'); end if;
  c := public.xp_emb_chemin(r.arbre, r.choix);
  if c is null or public.xp_emb_opt(c->'o', p_opt) is null then return json_build_object('ok', false, 'err', 'option'); end if;
  r.choix := r.choix || to_jsonb(p_opt);
  c := public.xp_emb_chemin(r.arbre, r.choix);
  if (c->>'fini')::boolean then r.etat := 'relire'; end if;
  update public.scenes_emb set choix = r.choix, etat = r.etat, updated_at = now() where id = p_id;
  return json_build_object('ok', true, 'sc', public.xp_emb_vue(r, false));
end $f$;

-- Annuler le choix n° p_n et ceux qui suivent (MJ auteur)
create or replace function public.xp_emb_annuler(p_code text, p_player text, p_token text, p_id text, p_n int)
 returns json language plpgsql security definer set search_path to 'public'
as $f$
declare r public.scenes_emb%rowtype;
begin
  perform public.xp_emb_who(p_code, p_player, p_token);
  select * into r from public.scenes_emb where id = p_id for update;
  if not found or r.mj <> p_player then return json_build_object('ok', false, 'err', 'forbidden'); end if;
  if r.etat = 'prep' or p_n is null or p_n < 1 or p_n > jsonb_array_length(r.choix) then return json_build_object('ok', false, 'err', 'deja'); end if;
  update public.scenes_emb set etat = 'joue', updated_at = now(),
    choix = coalesce((select jsonb_agg(x.v order by x.n) from jsonb_array_elements(r.choix) with ordinality x(v, n) where x.n < p_n), '[]'::jsonb) where id = p_id;
  return json_build_object('ok', true);
end $f$;

-- Valider : le récit devient une scène de la Chronique, la ligne (et les textes non lus) disparaît
create or replace function public.xp_emb_valider(p_code text, p_player text, p_token text, p_id text, p_ev text)
 returns json language plpgsql security definer set search_path to 'public'
as $f$
declare r public.scenes_emb%rowtype; c jsonb; d jsonb; sid text; t text; iso text := to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
begin
  perform public.xp_emb_who(p_code, p_player, p_token);
  select * into r from public.scenes_emb where id = p_id for update;
  if not found or r.mj <> p_player then return json_build_object('ok', false, 'err', 'forbidden'); end if;
  if r.etat <> 'relire' then return json_build_object('ok', false, 'err', 'deja'); end if;
  if not exists (select 1 from public.docs where coll = 'fiches' and id = p_ev and data->>'genre' = 'evenement') then
    return json_build_object('ok', false, 'err', 'ev'); end if;
  c := public.xp_emb_chemin(r.arbre, r.choix);
  if c is null or not (c->>'fini')::boolean then return json_build_object('ok', false, 'err', 'manque'); end if;
  select string_agg(btrim(x.v->>'t', E' \n'), E'\n\n' order by x.n) into t from jsonb_array_elements(c->'fil') with ordinality x(v, n);
  sid := 'f-' || encode(extensions.gen_random_bytes(5), 'hex');
  d := jsonb_build_object('id', sid, 'genre', 'scene', 'ev', p_ev, 'vis', 'rev', 'eye', jsonb_build_object('desc', true, 'sait', true),
    'par', p_player, 'cree', iso, 'modif', iso, 'nom', coalesce(r.meta->>'nom', ''), 'pj', jsonb_build_array(r.pj), 'desc', t);
  if r.meta ? 'debut' then d := d || jsonb_build_object('debut', r.meta->'debut'); end if;
  if r.meta ? 'duree' then d := d || jsonb_build_object('duree', r.meta->'duree'); end if;
  if r.meta ? 'per' and p_ev = r.ev then d := d || jsonb_build_object('per', r.meta->'per'); end if;
  insert into public.docs (coll, id, data, updated_at) values ('fiches', sid, d, now());
  delete from public.scenes_emb where id = p_id;
  return json_build_object('ok', true, 'sid', sid, 'fiche', d);
end $f$;

create or replace function public.xp_emb_suppr(p_code text, p_player text, p_token text, p_id text)
 returns json language plpgsql security definer set search_path to 'public'
as $f$
begin
  perform public.xp_emb_who(p_code, p_player, p_token);
  delete from public.scenes_emb where id = p_id and mj = p_player;
  return json_build_object('ok', found);
end $f$;

-- Pour la fonction notify : titre, PJ et personnes concernées, demandés par l'une des deux
create or replace function public.xp_emb_notif(p_code text, p_player text, p_token text, p_id text)
 returns json language plpgsql stable security definer set search_path to 'public'
as $f$
begin
  perform public.xp_emb_who(p_code, p_player, p_token);
  return (select json_build_object('nom', s.meta->>'nom', 'pj', s.pj, 'mj', s.mj, 'joueur', s.joueur, 'etat', s.etat)
          from public.scenes_emb s where s.id = p_id and p_player in (s.mj, s.joueur) and s.etat <> 'prep');
end $f$;

-- ---------- Droits d'exécution ----------
revoke all on function public.xp_emb_who(text,text,text), public.xp_emb_opt(jsonb,text), public.xp_emb_labs(jsonb),
  public.xp_emb_chemin(jsonb,jsonb), public.xp_emb_fixe(jsonb,jsonb), public.xp_emb_olist(jsonb), public.xp_emb_complet(jsonb), public.xp_emb_vue(public.scenes_emb,boolean)
  from public, anon, authenticated;
grant execute on function public.xp_emb_liste(text,text,text), public.xp_emb_lire(text,text,text,text),
  public.xp_emb_set(text,text,text,text,text,text,jsonb,jsonb), public.xp_emb_envoyer(text,text,text,text),
  public.xp_emb_choisir(text,text,text,text,int,text), public.xp_emb_annuler(text,text,text,text,int),
  public.xp_emb_valider(text,text,text,text,text), public.xp_emb_suppr(text,text,text,text), public.xp_emb_notif(text,text,text,text)
to anon, authenticated;
notify pgrst, 'reload schema';
