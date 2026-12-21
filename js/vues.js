/* La belle appli — vues : XP, personnages, joueurs, règles */
/* --- vues --- */
const kankaBtn=()=>''; /* UX1 : liens Kanka retirés de l'affichage (identifiants gardés en base) */
/* ---------- UX1 (28/11/2026) : liste des personnages ---------- */
function teamStage(c){const p=rangInfo(c);if(!p||p.done||!actif(c))return '';return `<span class="muted small">${esc(p.next)}${p.blocked?' : hors de portée':p.ready?' : pouvoir à acquérir':' dans '+p.total+' XP'}</span>`;}
/* Correctif recette lot 1 (28/11) : titre de profil le plus proche (XP pour atteindre 22 points de compétences, PP manquants) */
function titrePath(c,pr){if(c.type!=='PJ'||ppBought(c).some(a=>a.ppel.id==='titre:'+pr.nom))return null;
  const cs=(pr.comps||[]).map(x=>({nom:x.nom,cur:x.cur||0,max:x.max,from:x.cur||0,k:0}));let sum=cs.reduce((t,x)=>t+x.cur,0),cost=0;
  while(sum<PPT_PTS){let b=null;for(const x of cs){if(x.max!=null&&x.cur>=x.max)continue;const k=lvlCost('comp',x.cur+1);if(!b||k<b.k)b={x,k};}if(!b)return null;cost+=b.k;b.x.k+=b.k;b.x.cur++;sum++;}
  return{prof:pr.nom,nom:prOf(pr.nom).titre.nom,cost,pp:Math.max(0,PPT_COST-ppHave(pr)),have:ppHave(pr),steps:cs.filter(x=>x.cur>x.from)};}
function titreBest(c){let b=null;for(const pr of c.profils||[]){const t=titrePath(c,pr);if(t&&(!b||t.cost<b.cost||(t.cost===b.cost&&t.pp<b.pp)))b=t;}return b;}
function titreTxt(t){return t.cost?`dans ${t.cost} XP${t.pp?' + '+ppFmt(t.pp)+' PP':''}`:t.pp?`: il manque ${ppFmt(t.pp)} PP`:': à acheter';}
function teamTitre(c){if(!actif(c))return '';const t=titreBest(c);return t?`<span class="muted small">${esc(t.nom)} ${esc(titreTxt(t))}</span>`:'';}
function titreBlock(c){const t=titreBest(c);if(!t)return '';const k=c.id+'|titre',open=!!(S.rkOpen&&S.rkOpen[k]);
  let h=`<button class="goal" data-act="rkOpen" data-k="${esc(k)}" aria-expanded="${open}"><span><b>${esc(t.nom)} ${open?'▴':'▾'}</b> ${esc(titreTxt(t))}</span></button>`; /* passe UX (Z2-1) : titre et choix fusionnés */
  if(!open)return h;
  h+=`<div class="card goald">${t.steps.length?`<ul class="rkpath" style="margin-left:0;list-style:none">${t.steps.map(x=>`<li style="display:flex;justify-content:space-between;gap:8px"><span>${esc(x.nom)} ${x.from} → ${x.cur}</span><span class="num">${x.k} XP</span></li>`).join('')}</ul>`:''}
  <div style="display:flex;justify-content:space-between;margin-top:8px;padding-top:8px;border-top:1px solid var(--line)"><span>Points de compétences</span><b class="num">${PPT_PTS} / ${PPT_PTS}${t.cost?' · '+t.cost+' XP':''}</b></div>
  <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px"><span>PP ${esc(profLab(t.prof,c))} : ${esc(ppFmt(t.have))} / ${PPT_COST}</span><button type="button" class="lnk" data-act="ppOpen" data-prof="${esc(t.prof)}">Achats en PP ›</button></div></div>`;
  return h;}
function teamCard(c){
  const s=summary(c,S.events),off=!actif(c),img=portrait(c),o=owners(c);
  const sub=[c.race,rangOf(c),o.length?o.map(p=>p.nom).join(', '):''].filter(Boolean).map(esc).join(' · ');
  const fe=off?'':pnjOf(c).filter(vis).map(f=>`<button type="button" class="tfeal" data-act="sel" data-id="${f.id}"><span>Féal · ${esc(f.court)}</span><span class="muted small">${summary(f,S.events).dispo} XP</span></button>`).join('');
  return `<div class="tcw"><button type="button" class="tcard${off?' off':''}" data-act="sel" data-id="${c.id}"><span class="tph">${img?`<img src="${img}" alt="">`:`<span class="ini">${esc((c.court||'?').slice(0,1))}</span>`}</span><span class="tmain"><span class="nm">${esc(c.court)}${sigPicto('perso',c.id)}</span><span class="muted small">${sub}${c.cache?' · masqué aux autres':''}${off?' · '+esc(STATUTS[c.statut]||''):''}</span>${off?'':`<span class="tpl">${teamStage(c)}</span>${teamTitre(c)}`}</span><span class="txp"><b class="num">${s.dispo}</b><small>XP</small></span></button>${fe}</div>`;}
function cwCard(b){const I=(b.d||{}).ident||{},st=crSteps(b),n=Math.min(b.etape||0,st.length-1),own=S.players[b.par];
  return `<div class="tcw"><button type="button" class="tcard" data-act="cwOpen" data-id="${esc(b.id)}"><span class="tph"><span class="ini">+</span></span><span class="tmain"><span class="nm">${esc((I.court||'').trim()||(b.kind==='feal'?'Nouveau féal':'Nouveau PJ'))} <span class="pill ${b.statut==='attente'?'acc':'plan'}">${b.statut==='attente'?'En attente':'Brouillon'}</span></span><span class="muted small">${b.kind==='feal'?'Féal':'PJ'}${b.d&&b.d.race?' · '+esc(b.d.race):''} · étape ${n+1} / ${st.length}${isTech()&&own?' · par '+esc(own.nom):''}</span>${b.com&&b.statut==='brouillon'?`<span class="small bad">Renvoyé par le MJ</span>`:''}</span></button><button type="button" class="lnk cwtdel" data-act="cwDelAsk" data-id="${esc(b.id)}" aria-label="Supprimer le brouillon">Supprimer</button></div>`;}
/* ---------- Rang d'héritage (20/12) : rang calculé (herCalc), étoiles jouées + la prochaine, dépenses par tous les joueurs ---------- */
function herNow(){const n=starCount(S.events);return {n,...herCalc(n,(S.heritage||{}).deps,PRM.herBase,PRM.herMax)};}
const HER_SVG='M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z';
const herStar=(k,on,t)=>`<span class="hrs ${k}${on?' on':''}"${t?` title="${esc(t)}"`:''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${HER_SVG}"/></svg></span>`;
const HER_T={g:'+1 au rang',n:'sans effet sur le rang',c:'+1 perdu : rang maximum atteint'};
/* 3 derniers événements visibles (date de leur dernière session, tous types) */
function herEvs(){const last={};for(const e of S.events||[]){if(!e.session||!e.evt)continue;const f=S.fiches&&S.fiches[e.evt];if(!f||f.genre!=='evenement'||!fiSee(f))continue;const d=e.date||'';if(last[e.evt]==null||d>last[e.evt])last[e.evt]=d;}
  return Object.keys(last).sort((a,b)=>last[b].localeCompare(last[a])).slice(0,3).map(id=>S.fiches[id]);}
function herEvLab(f){if(!f)return '';const n=chNumOf(f);return (f.type||'Événement')+(n?' '+n:'')+' · '+(f.nom||'');}
function heritageRow(){const H=herNow();return `<button type="button" class="crow hrrow" data-act="herOpen"><span class="cmain"><span class="t">Rang d'héritage ${H.rang}</span></span><span class="hst">★ ${H.n}</span><span class="chev" aria-hidden="true">›</span></button>`;}
function heritageSheet(){const H=herNow(),can=isUser(),D=((S.heritage||{}).deps||[]),E=herEvs(),err=S.herErr||'';
  const st=H.st.map((k,i)=>herStar(k,i<H.n,`Étoile ${i+1}${i<H.n?'':' (prochain scénario)'} : ${HER_T[k]}`)).join('');
  const lg=[['g',1,'Joué, +1'],['g',0,'Prochain, +1'],['n',1,'Joué, sans effet'],['c',1,'Joué, perdu (rang maximum)']].map(([k,o,l])=>`<span class="hrlg">${herStar(k,o)}${l}</span>`).join('');
  const last=D.length?D[D.length-1]:null;
  const hist=D.slice().reverse().map(d=>{const f=d.evt&&S.fiches&&S.fiches[d.evt];const lab=d.lab||(f&&fiSee(f)?herEvLab(f):'');return `<div class="hrhl"><span>−${+d.q}${lab?` <span class="muted">· ${esc(lab)}</span>`:''}</span>${can&&d===last&&!d.ant?`<button type="button" class="btn ghost" style="padding:4px 10px" data-act="herUndo" data-id="${esc(d.id)}">Annuler</button>`:''}</div>`;}).join('');
  return `<div class="sheet-bg" data-act="closeSheet"></div><div class="sheet" role="dialog" aria-modal="true" aria-label="Rang d'héritage"><div class="in"><div class="blkhd"><h2 style="flex:1;margin:0">Rang d'héritage</h2><button type="button" class="ibtn sm" data-act="closeSheet" aria-label="Fermer">✕</button></div>
  <div class="hrrk"><b class="num">${H.rang}</b><small>sur ${H.max}</small></div>
  <div class="muted small">Départ ${H.base} + ${H.earned} gagné${H.earned>1?'s':''}${H.lost?` (${H.lost} perdu${H.lost>1?'s':''} au rang ${H.max})`:''} − ${H.spent} dépensé${H.spent>1?'s':''}</div>
  <div class="hrst" role="img" aria-label="${H.n} étoile${H.n>1?'s':''} jouée${H.n>1?'s':''} et la prochaine">${st}</div>
  <div class="hrlgs">${lg}</div>
  ${can?`<div class="hrdep"><div class="field"><label for="herQ">Points</label><input id="herQ" type="number" inputmode="numeric" min="1" value="${esc(S.herQ||'1')}"></div><div class="field" style="flex:1;min-width:0"><label for="herEv">Événement</label><select id="herEv"><option value="">Choisir…</option>${E.map(f=>`<option value="${esc(f.id)}"${S.herEv===f.id?' selected':''}>${esc(herEvLab(f))}</option>`).join('')}</select></div><button type="button" class="btn" data-act="herDep">Dépenser</button></div>
  <div class="small bad" aria-live="polite">${esc(err)}</div>`:''}
  ${D.length?`<details class="hrh"><summary class="muted small">${H.spent} point${H.spent>1?'s':''} dépensé${H.spent>1?'s':''} · historique</summary>${hist}</details>`:''}
  <div class="muted small" style="margin-top:6px">Une étoile par scénario joué. +1 par étoile de 1 à 5, puis une étoile sur 2 de 6 à 15, puis une sur 3 ; rang ${H.max} au plus (un +1 au maximum est perdu). Tous les joueurs peuvent dépenser des points.</div></div></div>`;}
function viewTeam(){
  if(S.teamSel==='pnj'){S.teamSel='pj';S.view='univers';S.uni='pnj';return viewUnivers();} /* UX1 : liste des PNJ déplacée dans l'Univers */
  if(!ids().length&&!(ME&&S.players[ME]&&!S.visit))return emptyState();
  const P=pjIds().filter(i=>vis(S.chars[i])),act=P.filter(i=>actif(S.chars[i])),arc=P.filter(i=>!actif(S.chars[i]));
  const al=L=>L.slice().sort((a,b)=>(S.chars[a].court||'').localeCompare(S.chars[b].court||'','fr'));
  const can=ME&&S.players[ME]&&!S.visit;
  let h=`<div class="pghead"><h2>Personnages</h2>${can?`<button type="button" class="pbtn big" data-act="teamNew" aria-label="Nouveau personnage">+</button>`:''}</div>`;
  h+=`<section class="card xpsec">${heritageRow()}</section>`;
  const B=cwList();
  if(isTech()){h+=`<div class="tgrid">${al(act).map(i=>teamCard(S.chars[i])).join('')}${B.map(cwCard).join('')}</div>`;}
  else{const mine=act.filter(i=>ME&&owners(S.chars[i]).some(p=>p.id===ME)),oth=al(act.filter(i=>!mine.includes(i))),mb=B.filter(b=>b.par===ME);
    if(mine.length||mb.length)h+=`<h3 class="tgh">Mes personnages</h3><div class="tgrid">${mine.map(i=>teamCard(S.chars[i])).join('')}${mb.map(cwCard).join('')}</div>`;
    if(oth.length)h+=`<h3 class="tgh">La cour de la Ronce</h3><div class="tgrid">${oth.map(i=>teamCard(S.chars[i])).join('')}${B.filter(b=>b.par!==ME).map(cwCard).join('')}</div>`;}
  if(arc.length)h+=`<h3 class="tgh">Archives</h3><div class="tgrid">${al(arc).map(i=>teamCard(S.chars[i])).join('')}</div>`;
  if(typeof ronTeamBlk==='function')h+=ronTeamBlk(); /* 05/12 : galerie commune (La galerie d'Albert Villefort depuis le 12/12), 4 dernières images */
  return h;
}
function teamNewSheet(){return `<div class="sheet-bg" data-act="closeSheet"></div><div class="sheet" role="dialog" aria-modal="true" aria-label="Nouveau personnage"><div class="in"><div class="blkhd"><h2 style="flex:1;margin:0">Nouveau personnage</h2><button type="button" class="ibtn sm" data-act="closeSheet" aria-label="Fermer">✕</button></div>
  <button type="button" class="crow" data-act="cwNew" data-v="pj"><span class="cmain"><span class="t">Personnage joueur</span><span class="s">Assistant de création</span></span><span class="chev" aria-hidden="true">›</span></button>
  <button type="button" class="crow" data-act="cwNew" data-v="feal"><span class="cmain"><span class="t">Féal</span><span class="s">Rattaché à un de tes PJ</span></span><span class="chev" aria-hidden="true">›</span></button></div></div>`;}
function emptyState(){
  const msg=S.sync==='local'?"Les données sont partagées par la base du groupe, qui n'est pas accessible depuis cette vue. Ouvre la page depuis claude.ai avec ton compte.":S.ready?"Aucun personnage visible pour l'instant. Tu peux en créer un dans l'onglet Joueurs.":"Chargement des personnages…";
  return `<div class="card empty">${esc(msg)}</div>`;
}
const PORTRAITS=['kerian','maral','massetoc','rowen','sloan','theodule'];
function portrait(c){{const g=typeof gaPortrait==='function'?gaPortrait(c):undefined;if(g!==undefined)return g;} /* lot 6 : rôle Portrait de la galerie */
  if(S.ptr&&c&&S.ptr[c.id])return S.ptr[c.id];const k=String(c.court||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');return PORTRAITS.includes(k)?'portraits/'+k+'.jpg':null;}
/* Pictogrammes des valeurs dérivées (nom complet en infobulle) */
const DER_ICO={'PdV':'<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
'Esquive':'<circle cx="15.5" cy="4" r="2"/><path d="M10 21l3-6 3 2v4"/><path d="M13 15l1.5-6 3.5 3 3 .5"/><path d="M14.5 9L11 10l-2 3"/><path d="M2.5 9h4M1.5 12.5h4.5M2.5 16h4"/>',
'Parade':'<path d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6z"/>',
'Résistance physique':'<path d="M3 12h18"/><rect x="4" y="8" width="3" height="8" rx="1"/><rect x="17" y="8" width="3" height="8" rx="1"/><path d="M2 10v4M22 10v4"/>',
'Résistance psychique':'<path d="M12 5a3 3 0 0 0-5.6 1.4A3 3 0 0 0 4 10a3 3 0 0 0 1.5 4.6A3 3 0 0 0 9 19a3 3 0 0 0 3-2z"/><path d="M12 5a3 3 0 0 1 5.6 1.4A3 3 0 0 1 20 10a3 3 0 0 1-1.5 4.6A3 3 0 0 1 15 19a3 3 0 0 1-3-2z"/><path d="M12 5v12"/>',
'Initiative':'<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
'Base mêlée':'<path d="M14.5 17.5L3 6V3h3l11.5 11.5"/><path d="M13 19l6-6"/><path d="M16 16l4 4"/><path d="M19 21l2-2"/><path d="M9.5 6.5L13 3h3v3l-3.5 3.5"/><path d="M5 14l-1.5 1.5"/>',
'Base tir':'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="0.8" fill="currentColor"/>'};
const derIco=n=>`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${DER_ICO[n]||''}</svg>`;
/* « Achetable maintenant » : la ligne peut-elle être achetée avec le dispo ? */
function canBuyKey(c,key,dispo){const r=ref(c,key);if(!r)return false;const cu=r.o.cur||0;if(r.max!=null&&cu>=r.max)return false;if(r.kind==='art'&&aoGate(c,key,cu+1))return false;return lvlCostC(c,r.kind,cu+1)-(typeof ENS_KINDS!=='undefined'&&ENS_KINDS.has(r.kind)?2:0)<=dispo;} /* 21/12 : comme le bouton, l'enseignement (−2 au plus) rend l'achat possible ; jamais pour un art obscur */
const GSHORT={'Féerie':'Féerie','Une caractéristique':'Caract.','Une compétence':'Comp.','Atouts féeriques':'Atouts'};
function goalBlock(c,s){const p=rangInfo(c);if(!p)return '';const open=!!(S.goalOpen&&S.goalOpen[c.id]);
  if(p.done)return `<div class="goal done"><b>Rang Légendaire</b> · atteint</div>`;
  const sum=p.gauges.map(g=>{const ok=g.cost===0&&g.cur>=g.target;return `${GSHORT[g.label]||g.label} ${ok?'✓':g.cur+'/'+g.target}`;}).join(' · ');
  const etat=p.blocked?'maximum trop bas':p.ready?'Acquérir le pouvoir '+p.next.toLowerCase():p.total+' XP restants';
  let h=`<button class="goal${p.ready?' ready':''}" data-act="goalToggle" data-id="${esc(c.id)}" aria-expanded="${open}"><span><b>Rang ${esc(p.next)}</b> ${p.blocked?'· '+etat:p.ready?'· '+etat:'dans '+p.total+' XP'} ›</span><span class="gg">${esc(sum)} ${open?'▴':'▾'}</span></button>`;
  if(!open)return h;
  h+=`<div class="card goald"><div class="muted small" style="margin-bottom:6px">${p.ready?`Les quatre critères sont réunis : il reste à acquérir le pouvoir ${p.next.toLowerCase()} (Capacités féeriques › Féerie). Le MJ le dévoile.`:'Il faut réunir les quatre critères.'}</div>`+p.gauges.map(g=>{const done=g.cost===0&&g.cur>=g.target;
    return `<div class="gauge${done?' done':''}"><span>${esc(g.label)}${g.via?`<br><span class="muted small">le moins cher : ${esc(g.via)}</span>`:''}</span>${bar(g.cur,g.target)}<span class="lv">${g.cur}<small>/${g.target}</small> <span class="pill ${done?'good':g.blocked?'bad':''}">${done?'OK':g.blocked?'max trop bas':g.cost+' XP'}</span></span></div>`;}).join('');
  if(!p.ready){h+=`<div style="display:flex;justify-content:space-between;margin-top:8px;padding-top:8px;border-top:1px solid var(--line)"><b>Total restant</b><b class="num">${p.blocked?'—':p.total+' XP'}</b></div>`;
    if(!p.blocked)h+=`<div class="muted small">${p.total<=s.dispo?'Finançable avec les XP disponibles.':'Il manque '+(p.total-s.dispo)+' XP par rapport au solde disponible.'}</div>`;}
  return h+`</div>`;}
function viewSheet(){
  if(!ids().length)return emptyState();
  const id=S.sel&&S.chars[S.sel]&&vis(S.chars[S.sel])?S.sel:ids()[0];S.sel=id;const c=S.chars[id],s=summary(c,S.events);
  if(c.type==='PNJ')return (isFeal(c)?shHead(c,s):pnSheetHead(c,s))+pnSheetBody(c,s,id); /* UX1 : le féal prend l'en-tête du PJ ; lot 4 : fiche PNJ (fiches.js) */
  let h=shHead(c,s);
  const tab=shTabOf(c);
  h+=shTabsBar(c,tab);
  if(tab!=='prog')return h+viewSheetTab(c,tab);
  return h+viewProg(c,s,id);}
/* UX1 (28/11/2026) : en-tête commun des fiches PJ et féal */
function shPickList(id){const L=pjIds().filter(i=>vis(S.chars[i])&&actif(S.chars[i])).concat(ids().filter(i=>isFeal(S.chars[i])&&vis(S.chars[i])).sort((a,b)=>(S.chars[a].court||'').localeCompare(S.chars[b].court||'','fr')));
  return `<div class="shpick card">${L.map(i=>{const c=S.chars[i],img=portrait(c);return `<button type="button" class="shpk" data-act="sel" data-id="${i}" aria-pressed="${i===id}"><span class="tph">${img?`<img src="${img}" alt="">`:`<span class="ini">${esc((c.court||'?').slice(0,1))}</span>`}</span><span class="small">${esc(c.court)}</span></button>`;}).join('')}</div>`;}
/* Passe UX (Z1-2) : confirmation en ligne de la suppression d'un personnage */
function cDelConf(c){if(S.cDelAsk!==c.id||!cCanDel(c))return '';return `<div class="delconf"><div><b>Supprimer « ${esc(c.court||c.nom)} » ?</b> La fiche${c.type==='PJ'?', les achats et les gains de ce personnage seront supprimés définitivement. Pour garder l\'historique, passe plutôt son statut à « Décédé » ou « Retiré ».':' sera supprimée définitivement ; les liens deviendront du texte simple.'}</div><div class="acts"><button class="btn" data-act="cDelNo">Annuler</button><button class="btn danger" data-act="cDelOk" data-id="${esc(c.id)}">Confirmer</button></div></div>`;}
function shHead(c,s){const id=c.id,im=portrait(c),inner=im?`<img src="${im}" alt="">`:`<span class="ini">${esc((c.court||'?').slice(0,1))}</span>`,fe=c.type==='PNJ';
  /* Passe UX (A1-A3, 01/12/2026) : ligne du haut = fil d'Ariane « Personnages › Kerian » (› Carnets si un carnet est ouvert), grille ▾ sur le portrait,
     icônes à droite (signalement · crayon · corbeille) ; dessous portrait réduit, nom + XP sur une ligne, « race · joueur » ; ligne « Féal de … » retirée */
  const jo=shTabOf(c)==='jour'&&S.jrOpen&&typeof jrOf==='function'&&jrOf(c).concat(typeof jrAideOf==='function'?jrAideOf(c):[]).some(j=>j.id===S.jrOpen);
  const nm=esc(c.court||c.nom);
  let h=`<div class="shtop ux2top">${crumb(['Personnages','data-act="tab" data-v="team"'],jo?[nm,'data-act="jrBack"']:[nm],jo?['Carnets','data-act="jrBack"']:null)}<button type="button" class="shpkb" data-act="shPick" aria-expanded="${!!S.shPick}" aria-label="Changer de personnage"><span class="tph sm">${inner}</span>▾</button><span class="ux2sp"></span>${sigBtn('perso',c.id)}${canEditC(c)?`<button type="button" class="ibtn" data-act="pcOpen" data-id="${id}" data-sh="1" aria-label="Modifier l'identité">${ICON.crayon}</button>`:''}${cCanDel(c)?`<button type="button" class="ibtn del" data-act="cDel" data-id="${id}" aria-label="Supprimer ${esc(c.court)}">${ICON.corbeille}</button>`:''}</div>`+cDelConf(c);
  if(S.shPick&&!(typeof document!=='undefined'&&document.body&&document.body.classList&&document.body.classList.contains('shstuck')))h+=shPickList(id); /* 01/12 : liste ouverte depuis la barre collée quand la fiche est défilée */
  const idm=!fe&&!isHum(c)&&S.forme==='m'&&(c.idm||'').trim(),o=owners(c);
  const sub=fe?[raceLk(c),esc(rangOf(c)),'féal de '+lk({t:'perso',id:c.pj},S.chars[c.pj].court)]:[c.race?raceLk(c):'',o.length?esc(o.map(p=>p.nom).join(', ')):''];
  h+=`<div class="shid">${`<span class="shmed">${inner}</span>`}
    <div class="shidt"><div class="shname"><span>${esc(idm||c.nom||c.court)}</span><span class="shxpw"><button type="button" class="shxp" data-act="xpdOpen" data-id="${id}" aria-label="XP de ${esc(c.court)} : ${s.dispo} disponibles"><b class="num">${s.dispo}</b><small>XP dispo</small></button>${s.manque?`<span class="shxpm">manque ${s.manque} pour les prévus</span>`:''}</span></div>${idm?`<div class="shreal">identité masquée · vrai nom : ${esc(c.nom)}</div>`:''}${(c.surnom||'').trim()?`<div class="shsur">« ${esc(c.surnom.trim())} »</div>`:''}<div class="muted small">${sub.filter(Boolean).join(' · ')}${actif(c)?'':' · '+(STATUTS[c.statut]||'')}${c.cache?' · masqué aux autres':''}</div></div></div>`;
  return h;}
function xpdSheet(g){const c=S.chars[g.id];if(!c)return '';const s=summary(c,S.events),r=(l,v,cl)=>`<div class="xprow"><span class="cmain">${l}</span><b class="${cl||''}">${v}</b></div>`;
  return `<div class="sheet-bg" data-act="closeSheet"></div><div class="sheet" role="dialog" aria-modal="true" aria-label="XP de ${esc(c.court)}"><div class="in"><div class="blkhd"><h2 style="flex:1;margin:0">XP de ${esc(c.court)}</h2><button type="button" class="ibtn sm" data-act="closeSheet" aria-label="Fermer">✕</button></div>
  ${r('Disponibles',s.dispo)}${r('Prévus',s.prevu)}${r('Manquants',s.manque,s.manque?'bad':'')}${r('Gagnés',s.gains)}${r('Dépensés',s.spent)}
  <div class="actions"><button type="button" class="btn" data-act="xpdHist" data-id="${c.id}">Voir l'historique ›</button></div></div></div>`;}
/* Onglet Progrès (PJ) et Progression (féal, lot 4) */
/* Médaillons du haut : les PJ, puis les PNJ rattachés à un PJ (lot 4, médaillons plus petits) */
function shChips(id){const L=pjIds().concat(ids().filter(i=>isFeal(S.chars[i])).sort((a,b)=>(S.chars[a].court||'').localeCompare(S.chars[b].court||'','fr')));
  return `<div class="pchips">${L.map(i=>{const c=S.chars[i],img=portrait(c),f=c.type==='PNJ';return `<button class="pchip${f?' pchf':''}" data-act="sel" data-id="${i}" aria-pressed="${i===id}" aria-label="${esc(c.court)}${f?' (féal de '+esc(S.chars[c.pj].court)+')':''}"><span class="ph">${img?`<img src="${img}" alt="">`:`<span class="ini">${esc((c.court||'?').slice(0,1))}</span>`}</span><span class="pn">${esc(c.court)}</span></button>`;}).join('')}</div>`;}
/* Passe UX (Z2-3, 01/12/2026) : historique des achats — groupe « Création » replié en bas, 5 dernières lignes, nom principal = précision,
   profil en petit gris (PP), pastille « n XP » / « n PP » / « Gain en partie », date de saisie réelle, libellés nettoyés à l'affichage seulement, « Filtres ▾ » */
const HIST_ORTHO=[[/^F[ée]{1,2}rie\b/i,'Féerie'],[/^Art de la Guerre\b/,'Art de la guerre']];
function histLine(c,a){const L=String(a.label||'');let nom=L,sub='',pill='',k='xp';
  const pp=a.pp!=null||/^pp:/.test(a.key||'');
  if(pp){k='pp';const m=/^PP\s+(.+?)\s+-\s+[\d.,]+\s+-\s+(.*)$/.exec(L);let el=m?m[2]:L;const prof=(a.ppel&&a.ppel.prof)||(m?m[1]:(a.key||'').slice(3));
    el=el.replace(/\s*·\s*création\s*$/,'').replace(/\s*\(en jeu, déjà payé\)\s*$/,'').trim();const i=el.lastIndexOf(' : ');
    nom=i>0?el.slice(i+3):el;sub=(i>0?el.slice(0,i)+' — ':'')+(prof?profLab(prof,c):'');pill=ppFmt(+a.pp||0)+' PP';}
  else{nom=L.replace(/^Gain en jeu\s*·\s*/,'').replace(/^Dépense\s*·\s*/,'').replace(/\s*·\s*offerte? par .*$/,'').replace(/\s*·\s*création\s*$/,'').trim();
    for(const [r,v] of HIST_ORTHO)nom=nom.replace(r,v);
    if(a.gain||(!(+a.cout)&&!a.crea)){k='gain';pill='Gain en partie';}else pill=(+a.cout||0)+' XP';}
  return {nom,sub,pill,k,np:!!a.ppNP};}
function histRow(c,a){const x=histLine(c,a);const nm=x.np?esc(x.nom.replace(/non précisé$/,''))+'<i style="font-weight:400">non précisé</i>':esc(x.nom);
  return `<button class="row hrow" data-act="achatEdit" data-id="${a.id}"><span class="hmain"><span class="t">${nm}</span>${x.sub?`<span class="muted small hsub">${esc(x.sub)}</span>`:''}${a.date?`<span class="muted small">${fmtDate(a.date)}${a.motif?' · '+esc(a.motif):''}</span>`:a.motif?`<span class="muted small">${esc(a.motif)}</span>`:''}</span><span class="hpill ${x.k}">${esc(x.pill)}</span></button>`;}
/* Spécialités offertes par un atout (« · offerte par Spécialités typiques ») : comprises dans la ligne de l'atout, pas listées (utilisateur, 01/12) */
const histOff=a=>/·\s*offertes?\s+par\s/i.test(a.label||'');
function histBlock(c,s,id,PJ){const all=[...(c.achats||[])].reverse().filter(a=>!histOff(a)),F=(S.histF||{})[id]||'',ppTot=all.reduce((t,a)=>t+(a.pp!=null?(+a.pp||0):0),0);
  const okF=a=>{if(!F)return true;const k=histLine(c,a).k;return k===F;};
  const cre=all.filter(a=>a.crea).filter(okF),cur=all.filter(a=>!a.crea).filter(okF),shown=S.hist[id]?cur:cur.slice(0,5);
  const flt=['','xp','pp','gain'].map((v,i)=>`<button type="button" class="chip" data-act="histF" data-id="${esc(id)}" data-v="${v}" aria-pressed="${F===v}">${['Tout','XP','PP','Gains en partie'][i]}</button>`).join('');
  let HI=`<div class="hhd"><span class="muted small">${s.spent} XP${ppTot?' · '+ppFmt(ppTot)+' PP':''} dépensés</span><button type="button" class="qbtn" data-act="xpHelp" data-k="hist" aria-label="Aide">?</button>${listBar('',flt,F?1:0,'','hist-'+id)}</div>`;
  if((S.xpHelp||{}).hist)HI+=`<div class="qtip2">Touche un achat pour le modifier ou l'annuler.</div>`;
  HI+=shown.map(a=>histRow(c,a)).join('')||(cre.length?'':'<div class="muted">Aucun achat.</div>');
  if(cur.length>5)HI+=`<div style="margin-top:8px"><button class="btn ghost" data-act="histToggle">${S.hist[id]?'Réduire':'Tout afficher ('+cur.length+')'}</button></div>`;
  if(cre.length){const pc=cre.reduce((t,a)=>t+(+a.pp||0),0),xc=cre.reduce((t,a)=>t+(+a.cout||0),0),o=!!(S.histCre||{})[id];
    HI+=`<div class="hcre"><button type="button" class="hcreh" data-act="histCre" data-id="${esc(id)}" aria-expanded="${o}"><span>Création</span><span class="muted small">${[pc?ppFmt(pc)+' PP':'',xc?xc+' XP':''].filter(Boolean).join(' · ')||cre.length+' achats'}</span><span class="chev" aria-hidden="true">${o?'⌃':'⌄'}</span></button>${o?cre.map(a=>histRow(c,a)).join(''):''}</div>`;}
  return PJ?`<div id="pg-hist">${cBlk('pg-hist','Historique',all.length+' achats',HI)}</div>`:cBlk('pn-hist','Historique des achats',all.length+' achats',HI);}
function viewProg(c,s,id){let h='';
  if(c.type==='PNJ'){
    if(canEditC(c))h+=`<div class="pghead" style="margin-top:0"><span></span><button type="button" class="btn" data-act="pnjXpOpen">+ XP</button></div>`; /* UX1 : fenêtre au lieu du formulaire permanent */
  }
  if(c.type==='PJ')h+=goalBlock(c,s);
  const OB=!!S.onlyBuy,ir=key=>OB&&!canBuyKey(c,key,s.dispo)?'':itemRow(c,key,s.dispo),none='<div class="muted small" style="padding:6px 2px">Rien d\'achetable ici pour l\'instant.</div>';
  const PJ=c.type==='PJ',card=(t,inner,k,sum)=>cBlk((PJ?'pg-':'fp-')+k,t,sum==null?'':sum,inner||none); /* passe UX (Z2-11) : féal en sections repliables */
  const nMax=keys=>keys.filter(k=>{const r=ref(c,k);return r&&r.max!=null&&(r.o.cur||0)>=r.max;}).length,mxS=keys=>{const n=nMax(keys);return n?n+' au max':'';};
  const L1=[],L2=[];
  if(PJ)h+=titreBlock(c); /* correctif recette lot 1 : chemin vers le titre de profil le plus proche (remplace le bandeau des PP) */
  h+=`<div class="flt">${PJ?`<button type="button" class="qbtn" data-act="xpHelp" data-k="prog" aria-label="Aide : ♡ prévu, +n, ★ max">?</button><span style="flex:1"></span>`:''}<span>Achetable maintenant</span><button class="tgb" data-act="onlyBuy" role="switch" aria-checked="${OB}" aria-label="Afficher seulement ce qui est achetable maintenant"><span class="tg${OB?' on':''}"></span></button></div>${PJ&&(S.xpHelp||{}).prog?`<div class="qtip2">♡ = prévu : prévoit un niveau (le coût s'ajoute aux XP prévus). « +n » achète un niveau pour n XP ; grisé quand les XP disponibles ne suffisent pas. ★ max : valeur au maximum.</div>`:''}`;
  if(c.type==='PJ'){
    const fe=ir('feerie');
    L1.push(card('Capacités féeriques',fe+(fe?pwSection(c):'')+ir('masque')+(OB?'':staticRow('Tricherie',tricherie(c),'calculée'))+ir('atout'),'fee',mxS(['feerie','masque','atout'])));
    L1.push(aoProgBlock(c,s,ir)); /* arts obscurs : invisible tant qu'aucun art n'est débloqué */
    const fo=ir('fortune');
    L1.push(card('Ressources générales',fo,'res')); /* passe UX (Z2-2) : composition de la Fortune retirée */
  }
  (PJ?L1:{push:x=>{h+=x;}}).push(card('Caractéristiques',CARACS.map(n=>{const r=ir('carac:'+n);return r?r+(()=>{const src=fxIntSrc(c,'car:'+n);return src.length?`<div class="muted small fxnote">${esc(n)} : dont ${src.map(esc).join(', ')}</div>`:'';})():'';}).join(''),'car',mxS(CARACS.map(n=>'carac:'+n))));
  /* passe UX (Z2-11) : traits du féal dans l'onglet Portrait */
  let PB='';
  /* 29/11 : carte « Spécialités » retirée de Progrès (PJ et féaux) ; les spécialités restent sous leur compétence */
  let anyP=false;
  for(const pr of c.profils||[]){
    const rk=rankOf(c,pr),nr=nextRank(c,pr);
    let body='';
    if(c.type==='PJ'){body=(pr.comps||[]).map(x=>ir('comp:'+x.nom)).join('');if(OB&&!body)continue;
      const ko=c.id+'|'+pr.nom,ro=!!(S.rkOpen&&S.rkOpen[ko]);
      body+=nr?`<button type="button" class="lnk rklink" data-act="rkOpen" data-k="${esc(ko)}" aria-expanded="${ro}">Rang ${rk+1} dans ${nr.cost} XP ›</button>${ro?`<ul class="rkpath">${nr.steps.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}`:`<div class="muted small" style="padding-top:6px">Rang suivant hors de portée (maxima atteints).</div>`;}
    else{body=ir('prof:'+pr.nom);if(OB&&!body)continue;if(pr.subs&&pr.subs.length)body+=`<div class="tags">${pr.subs.map(x=>`<span class="pill">${esc(x)}</span>`).join('')}</div>`;anyP=true;PB+=body;continue;} /* passe UX (Z2-11) : féal, une ligne par profil */
    anyP=true;
    if(c.type==='PJ'&&rk>=4)body=titreLine(c,pr)+body;
    if(PJ){const k='pr-'+pr.nom,fold=OB?false:shFolded(k,true),pp=ppHave(pr);
      PB+=`<section class="rblk"><div class="rbh"><button type="button" class="rbt" data-act="shFold" data-k="${esc(k)}" data-e="1" aria-expanded="${!fold}"><span class="tt"><span class="t">${esc(profLab(pr.nom,c))}${profMMh(c,pr.nom)}</span><span class="n">rang ${rk}</span></span></button>${pp>0?`<button type="button" class="ppgold" data-act="ppOpen" data-prof="${esc(pr.nom)}" aria-label="${esc(ppFmt(pp))} PP à dépenser pour ${esc(profLab(pr.nom,c))}">${esc(ppFmt(pp))} PP</button>`:''}<button type="button" class="rbchev" data-act="shFold" data-k="${esc(k)}" data-e="1" tabindex="-1" aria-hidden="true">${fold?'⌄':'⌃'}</button></div>${fold?'':`<div class="rbb">${body}</div>`}</section>`;continue;}
    h+=`<div class="card" style="margin-bottom:10px"><div class="prof-head"><b>${esc(profLab(pr.nom,c))}${profMMh(c,pr.nom)}</b><span style="display:flex;gap:8px;align-items:center"><span class="pill acc">rang ${rk}</span>`+
      (c.type==='PJ'?`<button class="ppf${ppHave(pr)>0?' on':''}" data-act="ppOpen" data-prof="${esc(pr.nom)}" aria-label="Points de personnage ${esc(profLab(pr.nom,c))} : ${pr.note??0}"><small>PP</small>${esc(ppFmt(pr.note??0))}</button>`:'')+`</span></div>${body}</div>`;
  }
  if(OB&&!anyP)PB+=none;
  if(PJ)L2.push(cBlk('pg-comp','Compétences',String((c.profils||[]).length)+' profils',PB));else h+=cBlk('fp-prof','Profils',String((c.profils||[]).length),PB||none);
  if(c.type==='PJ'){
    const fu=(c.futiles||[]).map(f=>ir('fut:'+f.nom)).join('');
    let FU=(fu||(OB?none:'<div class="muted">Aucune.</div>'));
    if(!OB){if(S.futForm.open)FU+=`<div class="frow" style="margin-top:10px"><div class="field"><label for="fn">Nom</label><input id="fn" type="text" data-fut="nom" value="${esc(S.futForm.nom)}"></div><div class="field"><label for="fm">Niveau max</label><input id="fm" type="number" min="1" max="12" data-fut="max" value="${esc(S.futForm.max)}"></div></div><div class="actions"><button class="btn pri" data-act="futSave">Ajouter</button><button class="btn" data-act="futCancel">Annuler</button></div>`;
    else FU+=`<div style="margin-top:10px"><button class="btn" data-act="futOpen">+ Ajouter une compétence futile</button></div>`;}
    L2.push(cBlk('pg-fut','Compétences futiles',String((c.futiles||[]).length),FU));
    const pnjs=pnjOf(c);
    L2.push(cBlk('pg-aut','Autres dépenses','',AUTRES.filter(n=>n!=='PNJ'||pnjs.length).map(n=>`<div class="irow" style="grid-template-columns:minmax(0,1fr) 60px"><button class="rmain" data-act="openAutre" data-nom="${n}" style="grid-template-columns:minmax(0,1fr) auto"><span class="nm">${autreLab(n)}${n==='PNJ'?`<span class="nsub">vers ${pnjs.map(x=>esc(x.court)).join(', ')}</span>`:n==='Domaine'?'<span class="nsub">transfert</span>':''}</span><span class="lv">${autreTotal(c,n)}<small> XP</small></span></button><button class="plus${s.dispo>0?' ok':''}" data-act="autrePlus" data-nom="${n}"${s.dispo>0?'':' disabled'} aria-label="Dépenser des XP en ${autreLab(n)}">+</button></div>`).join('')));
    h+=`<div class="pg2col"><div>${L1.join('')}</div><div>${L2.join('')}</div></div>`;
  }
  h+=histBlock(c,s,id,PJ);
  return h;
}
/* Onglet « Fiche complète » : consultation, sans achat */
function viewSheetFull(c){const fm=S.forme||'d',fxl=fxOf(c),x=raceRecOf(c),fee=c.type==='PJ'&&!isHum(c);let h='';
  const val=n=>`<b class="num">${n}</b>`,row=(a,b)=>`<div class="fr"><span>${a}</span>${val(b)}</div>`;
  const fxLines=(k,nom)=>fxl.filter(e=>e.kind===k&&nrmA(e.src)===nrmA(nom)).map(e=>`<div class="fxs${fxOn(e,fm)?'':' off'}">Effet : ${esc(fxLabel(e))}${fxQ(e.quand)==='d'?' · démasqué seulement':''}${e.t!=='rap'&&e.txt?' · '+esc(e.txt):''}</div>`).join('');
  const item=(nom,desc,fx)=>`<div class="fi"><b>${esc(nom)}</b>${desc?`<div class="s">${esc(desc)}</div>`:''}${fx||''}</div>`;
  const spl=key=>{const L=specsOf(c).filter(y=>y.cible===key&&!(key==='comp:Culture'&&isLangOf(c,y.nom)));return L.length?`<div class="fsp">${L.map(y=>{const i=specInfo(y.nom);return esc(y.nom)+(i&&i[2]?'*':'');}).join(', ')}</div>`:'';};
  if(!isHum(c))h+=`<div class="formesw"><span>Forme ${fm==='d'?'démasquée':'masquée'}</span><button class="tgb" data-act="forme" data-v="${fm==='d'?'m':'d'}" role="switch" aria-checked="${fm==='d'}" aria-label="Forme démasquée"><span class="tg${fm==='d'?' on':''}"></span></button></div>`; /* UX1 : interrupteur */
  h+=`<h2>Caractéristiques dérivées</h2><div class="dg">`+derived(c,fm).map(([n,v,b,src])=>{const tip=derFormula(c,fm,n);
    const ab=(src||[]).map(y=>{const m=y.match(/^([+−-]?\d+)\s+(.*)$/);return m?m[1]+' '+m[2].slice(0,4)+'.':y;}).join(' ');
    return `<button class="dt" data-act="derTip" data-n="${esc(n)}" title="${esc(tip)}" aria-label="${esc(tip)} : ${v}">${derIco(n)}<b class="num">${v}</b>${ab?`<small>${esc(ab)}</small>`:''}${S.derTip===n?`<span class="dtip" role="tooltip">${esc(tip)}</span>`:''}</button>`;}).join('')+`</div>`;
  if(fee){const own=c.pw||[],pal=own.some(o=>o.i===7)?'Légendaire':own.some(o=>o.i===6)?'Profond':'';
    let b=(pal?`<div class="muted small" style="padding-bottom:4px">Palier ${pal}</div>`:'')+row('Féerie',lv(c,'feerie'))+row('Masque',lv(c,'masque'))+row('Tricherie',tricherie(c));
    if(x&&own.length){b+=`<div class="muted small" style="margin-top:8px">Pouvoirs</div>`+[...own].sort((a,z)=>a.i-z.i).map(o=>{const p=pwCat(o.id),v=varOf(p,o.v||raceVarAt(x,o.i)),meta=[pwNat(o.id)?NAT_L[pwNat(o.id)].toLowerCase():'',p.type?TYPE_L[p.type]||p.type:''].filter(Boolean).join(' · ');
      const fl=(L,t)=>(L||[]).map(e=>`<div class="fxs${fxOn(e,fm)?'':' off'}">Effet : ${esc(fxLabel(e))}${fxQ(e.quand)==='d'?' · démasqué seulement':''}${v?` <span class="muted">· ${t}</span>`:''}</div>`).join('');
      const op=!!(S.pwF&&S.pwF[c.id+'|'+o.id]);
      return `<div class="fi fil">${illThumb('pw',o.id,48)}<div style="flex:1"><b>${pwLk(x,o.i,o.id)}</b>${meta?` <span class="muted small">${esc(meta)}</span>`:''}${op?(p.desc?`<div class="s">${esc(p.desc)}</div>`:'')+fl(p.fx,'commun')+(v?fl(v.fx,'sous-type'):''):''}</div><button type="button" class="ibtn sm" data-act="pwF" data-k="${esc(c.id+'|'+o.id)}" aria-expanded="${op}" aria-label="Détail">${op?'⌃':'⌄'}</button></div>`;}).join('');}
    h+=`<h2>Capacités féeriques</h2><div class="card">${b}</div>`;}
  if(x&&c.type==='PJ'){
    const av=(x.av||[]).filter(e=>e&&e[0]),dv=(x.dv||[]).filter(e=>e&&e[0]);
    if(av.length||dv.length)h+=`<h2>Avantages et désavantages</h2><div class="card">${av.length?`<div class="fsub">Avantages</div>`+av.map(e=>item(e[0],e[1],fxLines('av',e[0]))).join(''):''}${dv.length?`<div class="fsub">Désavantages</div>`+dv.map(e=>item(e[0],e[1],fxLines('dv',e[0]))).join(''):''}</div>`;
    const cap=(x.cap||[]).filter(e=>e&&e[0]).map(e=>{const cid=capIdByName(S.capacites||{},e[0]),th=cid?illThumb('cap',cid,48):'',nm=capLk(e);return th?`<div class="fi fil">${th}<div><b>${nm}</b>${e[1]?`<div class="s">${esc(e[1])}</div>`:''}${fxLines('cap',e[0])}</div></div>`:`<div class="fi"><b>${nm}</b>${e[1]?`<div class="s">${esc(e[1])}</div>`:''}${fxLines('cap',e[0])}</div>`;}).join('')+(c.accru?`<div class="fi"><b>${accLk(c.accru)}</b><div class="fxs${fm==='d'?'':' off'}">Effet : ${esc(c.accru)} +1 · démasqué seulement</div></div>`:'');
    if(cap)h+=`<h2>Capacités naturelles</h2><div class="card">${cap}</div>`;
    const at=atoutsOf(c).filter(a=>a&&a.nom);
    if(at.length)h+=`<h2>Atouts féeriques</h2><div class="card">${at.map(a=>{const d=(x.at||[]).find(e=>e&&nrmA(e[0])===nrmA(a.nom));
      /* lot 4 : sous l'atout « Spécialités typiques », les 2 spécialités de la race (fiche de race, onglet Création) */
      const ty=isTyp(a.nom)?((RACES[c.race]||{}).t||[]).filter(e=>e&&e[0]):null;
      const tyH=ty?`<div class="fsp">${ty.length?ty.map(([sp,cp])=>esc(sp)+(cp?` <span class="muted">(${esc(cp)})</span>`:'')).join(', '):'<span class="muted">2 spécialités à rattacher</span>'}</div>`:'';
      return item(a.nom,d&&d[1],fxLines('at',a.nom)+tyH);}).join('')}</div>`;}
  if(c.type==='PJ'){const f=lv(c,'fortune');h+=`<h2>Fortune</h2><div class="card">${row(FORTUNE[f]?esc(FORTUNE[f][0]):'Fortune',f)}</div>`;}
  h+=`<h2>Caractéristiques</h2><div class="card fgrid">${CARACS.map(n=>row(esc(n),lv(c,'carac:'+n)+(c.accru===n&&fm==='d'?1:0))).join('')}</div>`;
  {const T=traitsOf(c);if(T.length)h+=`<h2>Traits de caractère</h2><div class="card"><div class="fxl">${T.map(([n,s])=>`<span class="rchip">${esc(n)} <small class="muted">· ${esc(s)}</small></span>`).join('')}</div></div>`;}
  h+=`<h2>Profils</h2>`+(c.profils||[]).map(pr=>{let b=`<div class="fr"><b>${esc(profLab(pr.nom,c))}${profMMh(c,pr.nom)}</b><span class="muted">rang ${rankOf(c,pr)}</span></div>`;
    if(c.type==='PJ')b+=(pr.comps||[]).map(y=>row(esc(y.nom),lv(c,'comp:'+y.nom))+spl('comp:'+y.nom)).join('');
    else{b+=spl('prof:'+pr.nom);if(pr.subs&&pr.subs.length)b+=`<div class="fsp">${pr.subs.map(esc).join(', ')}</div>`;}
    return `<div class="card" style="margin-bottom:10px">${b}</div>`;}).join('');
  if(c.type==='PJ'&&(c.futiles||[]).length)h+=`<h2>Compétences futiles</h2><div class="card">${c.futiles.map(f=>row(esc(f.nom),lv(c,'fut:'+f.nom))+spl('fut:'+f.nom)).join('')}</div>`;
  if(c.type==='PJ')h+=ppFullBlock(c);
  return h;}
const allPJ=()=>Object.values(S.chars).filter(c=>c.type==='PJ'&&actif(c)&&!c.cache).map(c=>c.id);
const lp=l=>l.persos!=null?l.persos:(l.nature==='Scénario'||l.nature==='Groupe')?allPJ():[];
const lockedLine=l=>l.nature==='Groupe'&&l.persos==null;
function viewLegacyForm(){
  let h='';
  const f=S.form;if(!f.date)f.date=today();
  const formChars=pjIds().filter(i=>actif(S.chars[i]));
  const editing=!!f.editId;
  h+=`<h2 style="margin-top:4px">${editing?'Modifier le gain':'Nouveau gain d\'XP'}</h2><div class="card"${editing?' style="border-color:var(--accent)"':''}><div class="frow"><div class="field"><label for="gty">Type</label><select id="gty" data-f="type">${TYPES.map(t=>`<option${t===(f.type||'Scénario')?' selected':''}>${t}</option>`).join('')}</select></div><div class="field"><label for="gt">Intitulé</label><input id="gt" type="text" data-f="titre" placeholder="ex. S12. Titre du scénario" value="${esc(f.titre)}"></div><div class="field"><label for="gd">Date</label><input id="gd" type="date" data-f="date" value="${esc(f.date)}"></div></div>`;
  f.lines.forEach((ln,i)=>{
    h+=`<div style="border-top:1px solid var(--line);padding-top:10px;margin-top:10px"><div class="frow"><div class="field"><label for="gn${i}">Nature</label><select id="gn${i}" data-l="${i}" data-k="nature">${NATURES.map(n=>`<option${n===ln.nature?' selected':''}>${n}</option>`).join('')}</select></div><div class="field"><label for="gm${i}">XP par personnage</label><input id="gm${i}" type="number" inputmode="numeric" min="0" data-l="${i}" data-k="montant" value="${esc(ln.montant)}"></div></div>
    <div class="chips" style="flex-wrap:wrap;overflow:visible">${formChars.map(id=>`<button class="chip" data-act="lineChar" data-l="${i}" data-id="${id}" aria-pressed="${lp(ln).includes(id)}"${lockedLine(ln)?' disabled':''}>${esc(S.chars[id].court)}</button>`).join('')}</div>${lockedLine(ln)?'<div class="muted small">Groupe : s\'applique à tous les PJ.</div>':''}
    <div class="actions" style="margin-bottom:4px">${lockedLine(ln)?'':`<button class="btn ghost" data-act="lineAll" data-l="${i}">Tous les PJ</button><button class="btn ghost" data-act="lineNone" data-l="${i}">Aucun</button>`}${f.lines.length>1?`<button class="btn ghost" data-act="lineDel" data-l="${i}">Retirer la ligne</button>`:''}</div></div>`;
  });
  const valid=f.titre.trim()&&(f.lines.some(l=>+l.montant>0&&lp(l).length)||(editing&&(f.keep||[]).length));
  h+=`<div class="actions" style="margin-top:10px"><button class="btn" data-act="lineAdd">+ Autre nature</button>${editing?'<button class="btn ghost" data-act="gainCancel">Annuler</button>':''}<button class="btn pri" data-act="gainSave"${valid?'':' disabled'}>${editing?'Enregistrer les modifications':'Enregistrer le gain'}</button></div></div>`;
  return h;
}

const sessList=()=>S.events.filter(e=>e.session&&!e.rattrapage).slice().sort((a,b)=>(b.date||'').localeCompare(a.date||'')||S.events.indexOf(b)-S.events.indexOf(a));
const sessById=id=>S.events.find(e=>e.id===id&&e.session);
function curSession(){const L=sessList();if(S.curSess&&L.some(e=>e.id===S.curSess))return sessById(S.curSess);return L[0]||null;}
/* PJ présents d'une session : liste enregistrée, sinon déduite (PJ ayant du Scénario, à défaut un gain quelconque) */
function presents(e){if(!e)return [];const isPJ=i=>S.chars[i]&&S.chars[i].type==='PJ';if(Array.isArray(e.pj))return e.pj.filter(isPJ);
  const sc=[...new Set(e.entries.filter(x=>x.nature==='Scénario'&&x.montant&&isPJ(x.perso)).map(x=>x.perso))];if(sc.length)return sc;
  return [...new Set(e.entries.filter(x=>x.montant&&isPJ(x.perso)).map(x=>x.perso))];}
const orderPJ=a=>{const o=pjIds();return [...a].sort((x,y)=>{const i=o.indexOf(x),j=o.indexOf(y);return (i<0?99:i)-(j<0?99:j);});};
/* Destinataires d'une ligne de saisie dans une session : Scénario → présents, Groupe → PJ actifs, Individuel → choix parmi les présents */
function slp(l,cs){if(l.nature==='Fief'){const f=typeof fgLineFief==='function'?fgLineFief(l):'';return f?['fief:'+f]:[];} /* lot 7 : XP versée au fief */
  if(l.nature==='Scénario')return presents(cs);if(l.nature==='Groupe')return allPJ();const pr=presents(cs);return (l.persos||[]).filter(p=>pr.includes(p));}
/* Modifier par nature : Scénario → présents ; Groupe → PJ qui l'ont déjà (sinon PJ actifs) ; Individuel → présents + ceux qui en ont */
function natTargets(e,n){if(n==='Scénario')return presents(e);const has=[...new Set(e.entries.filter(x=>x.nature===n&&x.montant&&S.chars[x.perso]&&S.chars[x.perso].type==='PJ').map(x=>x.perso))];return has.length?has:allPJ();}
function natList(e,g){return orderPJ([...new Set([...presents(e),...Object.keys(g.vals).filter(i=>+g.vals[i])])]).filter(i=>S.chars[i]&&vis(S.chars[i]));}
function modeOf(a){const c={};let b=null;for(const v of a){c[v]=(c[v]||0)+1;if(b===null||c[v]>c[b])b=v;}return b;}
/* Début d'intitulé proposé : numéro suivant le plus grand déjà utilisé pour ce type */
function sessPrefix(type){
  const re=type==='Scénario'?/^S\.?\s*0*(\d+)/i:type==='Interscénario'?/^\[\s*Int\.?\s*0*(\d+)/i:null;if(!re)return '';
  let n=0;for(const e of S.events)if(e.session&&evType(e)===type){const m=(e.titre||'').match(re);if(m)n=Math.max(n,+m[1]);}
  return type==='Scénario'?'S'+String(n+1).padStart(2,'0')+'. ':'[Int. '+String(n+1).padStart(3,'0')+'] ';
}
const sessLabel=e=>e?esc((h=>(h.num?h.num+' · ':'')+h.t)(chSessHead(e)))+(e.date?' · '+fmtDate(e.date):e.textuelle?' · Session textuelle':''):'';
const sessChildren=id=>S.events.filter(e=>e.sessionId===id);
function sessOptions(sel,req){return (req&&sessList().length?'':`<option value="">Aucune session</option>`)+sessList().map(e=>`<option value="${e.id}"${e.id===sel?' selected':''}>${sessLabel(e)}</option>`).join('');}
function pnjAttached(){return Object.values(S.chars).filter(c=>c.type==='PNJ'&&c.pj&&S.chars[c.pj]&&vis(c)).sort((a,b)=>(a.court||'').localeCompare(b.court||''));}
/* UX1 : événements d'un type, plus récent (numéro le plus haut) en tête */
const xpEvOf=type=>chEvs().filter(f=>{const x=chEvNum(f);return x?x.type===type:f.type===type;}).sort((a,b)=>((chEvNum(b)||{}).n||0)-((chEvNum(a)||{}).n||0));
const xpLinked=t=>t!=='Autre';
function sdOk(g){if(g.kind==='sm'){const e=sessById(g.id);return (!!(e&&e.evt&&S.fiches[e.evt])&&(g.type===evType(e)||!S.events.some(x=>x.session&&x.evt===e.evt&&x.id!==e.id)))||!!(g.titre||'').trim();} /* UX2 : l'événement de sa seule session suit le type */
  if(!xpLinked(g.type)||(g.type==='Vie du fief'&&!g.evt))return !!(g.titre||'').trim();return g.evt==='__new'?!!(g.evNom||'').trim():!!(g.evt&&S.fiches[g.evt]);}
/* ---------- UX1 (28/11/2026) : page XP — Bilan, Sessions, session ouverte ---------- */
const XP_PILL=e=>{const h=chSessHead(e);return h.num?`<span class="chsn ${h.cl}">${esc(h.num)}</span>`:'';}; /* passe UX (Z3-4) : plus de « · » isolé */
const xpNum=d=>String(Math.round(d*10)/10).replace('.',',');
function xpNextN(type){let n=0;for(const f of Object.values(S.fiches||{}))if(f.genre==='evenement'){const x=chEvNum(f);if(x&&x.type===type)n=Math.max(n,x.n);}return n+1;}
function xpBilan(){const list=pjIds().map(i=>S.chars[i]).filter(c=>c&&vis(c)),gt=gainsTable(list,S.events);
  const extra=[];for(const e of S.events)for(const en of e.entries){const ch=S.chars[en.perso];if(ch&&ch.type==='PJ'&&!NATURES.includes(en.nature)&&!extra.includes(en.nature))extra.push(en.nature);}
  const nat=NATURES.concat(extra),rows=gt.rows.slice().sort((a,b)=>b.total-a.total);
  const on=r=>actif(r.c)&&!r.c.horsMoyenne,off=rows.filter(r=>!on(r));S.xpDet=S.xpDet||{};
  const ec=r=>{const d=Math.round(r.delta*10)/10;return on(r)?(d>0?'+'+xpNum(d):d<0?'−'+xpNum(-d):'0'):'';};
  let ph=rows.filter(on).map(r=>{const c=r.c,det=S.xpDet[c.id];
    return `<div class="xpbr${r.alert?' alert':''}"><button type="button" class="crow" data-act="xpDet" data-id="${c.id}" aria-expanded="${!!det}"><span class="cmain"><span class="t">${esc(c.court)}</span></span>${r.alert?`<span class="xpwarn">⚠ ${ec(r)}</span>`:`<span class="muted small">${ec(r)}</span>`}<b class="xptot">${r.total}</b></button>${r.alert&&rattrapage(gt.rows,r)?`<button type="button" class="lnk" data-act="ratOpen" data-id="${c.id}">Rattraper</button>`:''}${det?`<div class="xpdet muted small">${nat.filter(n=>r.by[n]).map(n=>`${esc(n)} ${r.by[n]}`).join(' · ')}</div>`:''}</div>`;}).join('');
  ph+=`<div class="xpavg muted small"><span>Moyenne du groupe · ${xpNum(gt.avg)}</span>${off.length?`<span>${off.map(r=>esc(r.c.court)+' : '+r.total).join(', ')} (hors moyenne)</span>`:''}</div>`;
  const tb=`<div class="tbl"><table><thead><tr><th>PJ</th>${nat.map(n=>`<th>${esc(n)}</th>`).join('')}<th>Total</th><th>Écart</th><th></th></tr></thead><tbody>${rows.map(r=>`<tr class="${r.alert?'alert':on(r)?'':'off'}"><td>${esc(r.c.court)}${on(r)?'':' <span class="pill">hors moyenne</span>'}</td>${nat.map(n=>`<td>${r.by[n]||'·'}</td>`).join('')}<td><b>${r.total}</b></td><td>${r.alert?'⚠ ':''}${ec(r)}</td><td>${r.alert&&rattrapage(gt.rows,r)?`<button type="button" class="lnk" data-act="ratOpen" data-id="${r.c.id}">Rattraper</button>`:''}</td></tr>`).join('')}<tr class="avg"><td>Moyenne du groupe</td>${nat.map(()=>'<td></td>').join('')}<td><b>${xpNum(gt.avg)}</b></td><td></td><td></td></tr></tbody></table></div>`;
  return `<section class="card xpsec"><div class="blkhd"><h3>Bilan</h3><button type="button" class="qbtn" data-act="xpHelp" data-k="bil" aria-label="Aide">?</button></div>${(S.xpHelp||{}).bil?`<div class="qtip2">⚠ : PJ actif dont le total est inférieur d'au moins ${GAP} XP à la moyenne. « Rattraper » propose l'XP qui le ramène au PJ juste devant. Toucher une ligne : détail par nature.</div>`:''}<div class="only-ph">${ph}</div><div class="only-pc">${tb}</div></section>`;}
function xpSessList(){const F=S.xpF||{t:[],p:''},L=sessList().filter(e=>(!F.t.length||F.t.includes(evType(e)))&&(!F.p||presents(e).includes(F.p)||e.entries.some(x=>x.perso===F.p)));
  let fl='';if(S.xpFo){const chip=(act,v,lab,on)=>`<button type="button" class="chip" data-act="${act}" data-v="${esc(v)}" aria-pressed="${on}">${esc(lab)}</button>`;
    fl=`<div class="chips" style="flex-wrap:wrap;overflow:visible;margin:6px 0">${TYPES.map(t=>chip('xpFt',t,t,F.t.includes(t))).join('')}</div><div class="chips" style="flex-wrap:wrap;overflow:visible;margin:0 0 6px">${chip('xpFp','','Tous les PJ',!F.p)}${pjIds().filter(i=>vis(S.chars[i])).map(i=>chip('xpFp',i,S.chars[i].court,F.p===i)).join('')}</div>`;}
  let yr=null;const rows=L.map(e=>{const y=e.date?String(e.date).slice(0,4):'',hd=y!==yr?`<div class="xpyr">${y||'Sans date'}</div>`:'';yr=y;return hd+`<button type="button" class="crow" data-act="xpOpen" data-id="${e.id}">${XP_PILL(e)}<span class="cmain"><span class="t">${esc(chSessHead(e).t)}</span><span class="s">${e.date?fmtDate(e.date):'sans date'} · ${presents(e).length} PJ</span></span><span class="chev" aria-hidden="true">›</span></button>`;}).join('');
  return `<section class="card xpsec"><div class="blkhd"><h3>Sessions · ${L.length}</h3><button type="button" class="chip" data-act="xpFo" aria-expanded="${!!S.xpFo}">Filtres ▾</button></div>${fl}${rows||'<div class="muted small">Aucune session.</div>'}</section>`;}
function xpSessView(e){const h=chSessHead(e),f=e.evt&&S.fiches[e.evt],ed=isUser(),pr=orderPJ(presents(e)).filter(i=>vis(S.chars[i]));
  const kids=sessChildren(e.id),blocked=kids.filter(k=>!(k.secret&&k.secret.k==='bonus')).length,others=f?sessList().filter(x=>x.evt===f.id&&x.id!==e.id).length:0;
  /* passe UX (Z3-2) : en-tête A1 (crayon et corbeille sur la ligne du fil d'Ariane), numéro affiché une seule fois */
  let o=`<div class="ux2top">${crumb(['XP','data-act="xpClose"'])}<span class="ux2sp"></span>${ed?`<button type="button" class="ibtn" data-act="sessEditId" data-id="${e.id}" aria-label="Modifier la session">${ICON.crayon}</button><button type="button" class="ibtn del" data-act="xpDelAsk" data-id="${e.id}" aria-label="Supprimer la session"${blocked?' disabled':''}>${ICON.corbeille}</button>`:''}</div>`;
  o+=`<div class="ttlrow"><div class="ttl"><h2 class="xph">${XP_PILL(e)} ${esc(h.t)}</h2><div class="muted small">${esc(evType(e))} · ${e.date?fmtDate(e.date):'sans date'} · ${pr.length} PJ</div></div></div>`;
  if(S.xpDel===e.id)o+=`<div class="delconf" role="alert"><span><b>Supprimer cette session ?</b> L'XP saisie dedans sera retirée pour tous les personnages.</span>${f&&!others?`<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" data-xpdelev="1"${S.xpDelEv?' checked':''}> Supprimer aussi l'événement « ${esc(f.nom)} »${(n=>n?` et ${n>1?'ses '+n+' scènes':'sa scène'}`:'')(chScAll(f.id).length)} (aucune autre session)</label>`:''}<div class="acts"><button type="button" class="btn" data-act="xpDelNo">Annuler</button><button type="button" class="btn danger" data-act="xpDelOk" data-id="${e.id}">Confirmer</button></div></div>`;
  if(blocked)o+=`<div class="muted small">Suppression impossible tant que ${blocked} découverte${blocked>1?'s sont rattachées':' est rattachée'} à cette session.</div>`;
  const pv=c=>{const ch=S.chars[c];return ch&&ch.type==='PJ'&&vis(ch);},ord=pjIds(),by={};
  for(const en of e.entries){if(!pv(en.perso))continue;(by[en.nature]=by[en.nature]||{});by[en.nature][en.perso]=(by[en.nature][en.perso]||0)+en.montant;}
  const nats=NATURES.filter(n=>by[n]).concat(Object.keys(by).filter(n=>!NATURES.includes(n)));
  let body='';for(const n of nats){const x=by[n],ps=Object.keys(x).filter(p=>x[p]).sort((a,b)=>ord.indexOf(a)-ord.indexOf(b));if(!ps.length)continue;const vals=[...new Set(ps.map(p=>x[p]))],nm=p=>esc(S.chars[p].court);
    const act=pjIds().filter(i=>actif(S.chars[i])&&vis(S.chars[i]));
    const who=vals.length===1?`<div class="xprow"><span class="cmain">${n==='Groupe'&&ps.length>=act.length?'Tous les PJ actifs, présents ou non':ps.map(nm).join(', ')}</span><b>${vals[0]}${ps.length>1?' chacun':''}</b></div>`:ps.map(p=>`<div class="xprow"><span class="cmain">${nm(p)}</span><b>${x[p]}</b></div>`).join('');
    body+=`<div class="xpnat"><div class="xpnh"><span>${esc(n)}</span>${ed?`<button type="button" class="ibtn sm" data-act="natEdit" data-id="${e.id}" data-n="${esc(n)}" aria-label="Modifier ${esc(n)}">${ICON.crayon}</button>`:''}</div>${who}</div>`;}
  body+=typeof fgSessBlock==='function'?fgSessBlock(e):'';
  body+=kids.map(k=>{const ents=k.entries.filter(en=>pv(en.perso));if(!ents.length)return '';return `<div class="xpnat"><div class="xpnh"><span>${jTitle(k)}</span></div><div class="muted small">${[...new Set(ents.map(en=>en.nature+' +'+en.montant))].join(' · ')} · se corrige depuis Univers › ${k.creature?'Races':'Secrets'}</div></div>`;}).join('');
  {const P=pnjAttached().map(c=>({c,sh:pnjShares(c,S.events).find(x=>x.sess===e.id)})).filter(x=>x.sh);
    if(P.length)body+=`<div class="xpnat"><div class="xpnh"><span>Part des PNJ</span><button type="button" class="qbtn" data-act="xpHelp" data-k="pnj" aria-label="Aide">?</button></div>${(S.xpHelp||{}).pnj?`<div class="qtip2">Féal rattaché : 50 % des gains de son PJ dans la session s'il a participé activement, 25 % sinon (interrupteur), arrondi à l'inférieur.</div>`:''}${P.map(({c,sh})=>`<div class="xprow"><span class="cmain">${esc(c.court)} <span class="muted small">· féal de ${esc(S.chars[c.pj].court)} · ${sh.pct} %</span></span><b>${sh.montant}</b>${ed?`<button class="tgl" role="switch" aria-checked="${sh.on}" aria-label="${esc(c.court)} a participé activement" data-act="pnjToggle" data-id="${c.id}" data-s="${e.id}"><i></i></button>`:''}</div>`).join('')}</div>`;}
  {const tot={};for(const en of e.entries)if(pv(en.perso))tot[en.perso]=(tot[en.perso]||0)+en.montant;const ks=Object.keys(tot).filter(p=>tot[p]).sort((a,b)=>ord.indexOf(a)-ord.indexOf(b));
    if(ks.length&&nats.length)body+=`<div class="xptot2 small"><b>Total</b> : ${ks.map(p=>esc(S.chars[p].court)+' '+tot[p]).join(' · ')}</div>`;} /* passe UX (Z3-3) */
  o+=`<section class="card xpsec"><div class="blkhd"><h3>XP attribués</h3>${ed?`<button type="button" class="pbtn" data-act="xpAddOpen" data-id="${e.id}" aria-label="Ajouter des XP">+</button>`:''}</div>${body||'<div class="muted small">Aucun XP pour l\'instant.</div>'}</section>`;
  if(f)o+=`<section class="card xpsec"><div class="xpmeta"><span class="cmain">Événement : ${esc(f.nom)}</span></div><button type="button" class="lnk" data-act="xpEvGo" data-id="${f.id}">Voir dans la Chronique ›</button></section>`;
  return o;}
function viewGains(){
  if(!ids().length)return emptyState();
  if(S.form.editId)return viewLegacyForm()+gainsTableAndJournal();
  const se=S.xpSess&&sessById(S.xpSess);if(se)return xpSessView(se);
  return `<div class="pghead"><h2>XP</h2>${isUser()?`<button type="button" class="pbtn big" data-act="sessNew" aria-label="Nouvelle session">+</button>`:''}</div>`+xpBilan()+xpSessList();
}
/* Fenêtre « + XP » : reprend le formulaire d'ajout existant (S.form, sessAdd) dans une feuille */
function xpAddSheet(g){const cs=sessById(g.sid);if(!cs)return '';S.curSess=cs.id;const f=S.form,pr=orderPJ(presents(cs));
  let h='';f.lines.forEach((ln,i)=>{
    h+=`<div style="${i?'border-top:1px solid var(--line);padding-top:10px;margin-top:10px':''}"><div class="frow"><div class="field"><label for="gn${i}">Nature</label><select id="gn${i}" data-l="${i}" data-k="nature">${NATURES.concat(typeof fgFiefs==='function'&&fgFiefs().length?['Fief']:[]).map(n=>`<option${n===ln.nature?' selected':''}>${n}</option>`).join('')}</select></div><div class="field"><label for="gm${i}">${ln.nature==='Fief'?'XP au fief':'Montant par PJ'}</label><input id="gm${i}" type="number" inputmode="numeric" min="0" data-l="${i}" data-k="montant" value="${esc(ln.montant)}"></div></div>`;
    if(ln.nature==='Groupe')h+=`<div class="muted small" style="margin:6px 0 4px">Tous les PJ actifs, présents ou non (${allPJ().length}).</div>`;
    else if(ln.nature==='Fief')h+=fgFormLine(ln,i);
    else if(ln.nature==='Scénario')h+=`<div class="muted small" style="margin:6px 0 4px">${pr.length?'PJ présents : '+pr.filter(id=>vis(S.chars[id])).map(id=>esc(S.chars[id].court)).join(', ')+'.':'Aucun PJ présent : coche-les dans la session (crayon).'}</div>`;
    else{const sel=slp(ln,cs);h+=`<div class="chips" style="flex-wrap:wrap;overflow:visible;margin-top:6px">${pr.filter(id=>vis(S.chars[id])).map(id=>`<button class="chip" data-act="slChar" data-l="${i}" data-id="${id}" aria-pressed="${sel.includes(id)}">${esc(S.chars[id].court)}</button>`).join('')}</div>`;}
    if(f.lines.length>1)h+=`<div class="actions" style="margin-bottom:4px"><button class="btn ghost" data-act="lineDel" data-l="${i}">Retirer la ligne</button></div>`;
    h+=`</div>`;});
  const add=[];for(const l of f.lines){const m=+l.montant;if(m>0)for(const pp of slp(l,cs))add.push([pp,m]);}
  const rs=add.length?add.map(([p,m])=>(String(p).startsWith('fief:')?'Fief':esc((S.chars[p]||{}).court||p))+' +'+m).join(', '):'';
  return `<div class="sheet-bg" data-act="closeSheet"></div><div class="sheet" role="dialog" aria-modal="true" aria-label="Ajouter des XP"><div class="in"><div class="blkhd"><h2 style="flex:1;margin:0">Ajouter des XP</h2><button type="button" class="ibtn sm" data-act="closeSheet" aria-label="Fermer">✕</button></div>${h}<button type="button" class="lnk xpadd2" data-act="lineAdd">+ Autre nature</button>${rs?`<div class="small">${rs}.</div>`:''}<div class="actions"><button class="btn" data-act="closeSheet">Annuler</button><button class="btn pri" data-act="sessAdd"${add.length?'':' disabled'}>Ajouter</button></div></div></div>`;}
function gainsTableAndJournal(){
  let h='';
  const list=pjIds().map(i=>S.chars[i]);
  const gt=gainsTable(list,S.events);
  const extra=[];for(const e of S.events)for(const en of e.entries){const ch=S.chars[en.perso];if(ch&&ch.type==='PJ'&&!NATURES.includes(en.nature)&&!extra.includes(en.nature))extra.push(en.nature);}
  const nat=NATURES.concat(extra);
  h+=`<h2>XP gagnée par nature</h2><div class="card"><div class="muted small" style="margin-bottom:8px">⚠ signale un PJ dont le total est inférieur d'au moins ${GAP} XP à la moyenne du groupe (${(Math.round(gt.avg*10)/10).toString().replace('.',',')}).</div><div class="tbl"><table><thead><tr><th>Perso</th>${nat.map(n=>`<th>${esc(n)}</th>`).join('')}<th>Total</th><th>Écart</th></tr></thead><tbody>`+
    gt.rows.map(r=>{const c=r.c,off=!actif(c)||c.horsMoyenne;const d=Math.round(r.delta);
      const rt=r.alert?rattrapage(gt.rows,r):null;
      return `<tr class="${r.alert?'alert':off?'off':''}"><td>${r.alert?'<span aria-label="Alerte">⚠</span> ':''}${esc(c.court)}${rt?` <button class="ratbtn" data-act="ratOpen" data-id="${c.id}" title="Rattrapage d'XP" aria-label="Rattrapage d'XP pour ${esc(c.court)}">↑</button>`:''}${!actif(c)?' <span class="pill">'+(STATUTS[c.statut]||'')+'</span>':''}${c.horsMoyenne&&actif(c)?' <span class="pill">hors moyenne</span>':''}</td>${nat.map(n=>`<td>${r.by[n]||'·'}</td>`).join('')}<td><b>${r.total}</b></td><td>${off?'·':(d>0?'+'+d:d<0?'−'+(-d):'0')}</td></tr>`;}).join('')+
    `<tr class="avg"><td>Moyenne du groupe</td>${nat.map(()=>'<td></td>').join('')}<td><b>${Math.round(gt.avg*10)/10}</b></td><td></td></tr></tbody></table></div></div>`;

  h+=`<h2>Journal</h2><div class="card">`;
  const pv=c=>{const ch=S.chars[c];return ch&&ch.type==='PJ'&&vis(ch);};
  const grpTags=ents=>{const grp={};for(const en of ents){const k=en.nature+' +'+en.montant;(grp[k]=grp[k]||[]).push(S.chars[en.perso].court);}return grp;};
  const top=[...S.events].reverse().filter(e=>!e.sessionId||!sessById(e.sessionId));
  const first=top.find(e=>e.session);S.jOpen=S.jOpen||{};
  h+=top.map(e=>{
    if(e.session){
      const open=e.id in S.jOpen?S.jOpen[e.id]:e===first;
      if(!open)return `<div class="sess${chSessHead(e).cl?' evg '+chSessHead(e).cl:''}"><div class="shead stog" data-act="sessToggle" data-id="${e.id}" role="button" tabindex="0" aria-expanded="false"><span class="chev" aria-hidden="true">›</span><div style="min-width:0"><div class="t" style="font-size:17px">${chSessT(e)}</div><div class="muted small">${[e.date?fmtDate(e.date):e.textuelle?'Session textuelle':'',esc(evType(e))].filter(Boolean).join(' · ')}</div>${(()=>{const pr=orderPJ(presents(e)).filter(i=>vis(S.chars[i]));return pr.length?`<div class="muted small" style="margin-top:2px">👥 ${pr.map(i=>esc(S.chars[i].court)).join(', ')}</div>`:'';})()}${chSessLine(e)}</div></div></div>`;
      const kids=sessChildren(e.id);
      let body='';
      const NCL={Scénario:'n-sc',Groupe:'n-gr',Individuel:'n-in'},ord=pjIds(),by={};
      for(const en of e.entries){if(!pv(en.perso))continue;(by[en.nature]=by[en.nature]||{});by[en.nature][en.perso]=(by[en.nature][en.perso]||0)+en.montant;}
      const nats=NATURES.filter(n=>by[n]).concat(Object.keys(by).filter(n=>!NATURES.includes(n)));
      for(const n of nats){const o=by[n],ps=Object.keys(o).filter(p=>o[p]).sort((a,b)=>ord.indexOf(a)-ord.indexOf(b));if(!ps.length)continue;const cl=NCL[n]||'acc',nm=p=>esc(S.chars[p].court);
        const btn=`<button class="btn ghost" style="padding:4px 10px;flex:none" data-act="natEdit" data-id="${e.id}" data-n="${esc(n)}">Modifier</button>`;
        if(n==='Individuel'){body+=`<div class="nb"><div class="nbh"><b>${esc(n)}</b>${btn}</div><div class="nbl">${ps.map(p=>`<span class="xpi">${nm(p)} <span class="xpn">+${o[p]}</span></span>`).join(', ')}</div></div>`;continue;}
        const g={};for(const p of ps)(g[o[p]]=g[o[p]]||[]).push(p);const ks=Object.keys(g).sort((a,b)=>b-a);
        body+=`<div class="nb"><div class="nbh"><span class="nt"><b>${esc(n)}</b>${ks.length===1?`<span class="xpn">+${ks[0]}</span>`:''}</span>${btn}</div><div class="nbl">${ks.length===1?`<span class="muted small">${g[ks[0]].map(nm).join(', ')}</span>`:ks.map(m=>`<div><span class="xpn">+${m}</span> <span class="muted small">${g[m].map(nm).join(', ')}</span></div>`).join('')}</div></div>`;}
      body+=typeof fgSessBlock==='function'?fgSessBlock(e):''; /* lot 7 */
      body+=kids.map(k=>{const ents=k.entries.filter(en=>pv(en.perso));if(!ents.length)return '';const g=grpTags(ents);return `<div class="sline"><div style="min-width:0"><div>${jTitle(k)}</div><div class="tags">${Object.keys(g).map(x=>`<span class="pill acc">${esc(x)}</span><span class="muted small">${g[x].length===allPJ().length?'tous les PJ actifs':esc(g[x].join(', '))}</span>`).join(' ')}</div></div><span class="locked" style="max-width:110px;text-align:right">Se corrige depuis Univers › ${k.creature?'Races':'Secrets'}</span></div>`;}).join('');
      {const pn=[];let calc=false,rep=false;
        for(const en of e.entries){const ch=S.chars[en.perso];if(!ch||ch.type!=='PNJ'||!vis(ch)||!en.montant)continue;const x=pn.find(y=>y.id===en.perso&&y.n===en.nature);if(x)x.m+=en.montant;else pn.push({id:en.perso,n:en.nature,m:en.montant});rep=true;}
        for(const c of Object.values(S.chars)){if(c.type!=='PNJ'||!vis(c))continue;const sh=pnjShares(c,S.events).find(x=>x.sess===e.id);if(sh&&sh.montant){pn.push({id:c.id,n:sh.nature,m:sh.montant});calc=true;}}
        if(pn.length)body+=`<div class="nb"><div class="nbh"><b>PNJ</b><span class="locked" style="text-align:right">${calc&&rep?'Calculée ou reprise':calc?'Calculée automatiquement':'Reprise de l\'ancien journal'}</span></div><div class="nbl">${pn.map(x=>{const m=(x.n||'').match(/\((\d+) %\)/);return `<div>${esc(S.chars[x.id].court)} <span class="xpn">+${x.m}</span>${m?' ('+m[1]+' %)':''}</div>`;}).join('')}</div></div>`;}
      const blocked=kids.filter(k=>!(k.secret&&k.secret.k==='bonus')).length;
      return `<div class="sess open${chSessHead(e).cl?' evg '+chSessHead(e).cl:''}"><div class="shead stog" data-act="sessToggle" data-id="${e.id}" role="button" tabindex="0" aria-expanded="true"><span class="chev" aria-hidden="true">›</span><div style="min-width:0"><div class="t" style="font-size:17px">${chSessT(e)}</div><div class="muted small">${[e.date?fmtDate(e.date):e.textuelle?'Session textuelle':'',esc(evType(e))].filter(Boolean).join(' · ')}</div>${(()=>{const pr=orderPJ(presents(e)).filter(i=>vis(S.chars[i]));return pr.length?`<div class="muted small" style="margin-top:2px">👥 ${pr.map(i=>esc(S.chars[i].court)).join(', ')}</div>`:'';})()}${chSessLine(e)}</div><button class="btn ghost" style="padding:4px 10px;flex:none" data-act="sessEditId" data-id="${e.id}">Modifier</button></div>${body||'<div class="muted small" style="padding:6px 0">Aucun gain pour l\'instant.</div>'}${blocked?`<div class="muted small" style="margin-top:6px">Suppression impossible tant que ${blocked} découverte${blocked>1?'s sont rattachées':' est rattachée'} à cette session.</div>`:''}</div>`;
    }
    const ents=e.entries.filter(en=>pv(en.perso));if(!ents.length)return '';
    const g=grpTags(ents);
    const tags=Object.keys(g).map(k=>`<span class="pill acc">${esc(k)}</span><span class="muted small">${esc(g[k].join(', '))}</span>`).join(' ');
    return `<div class="ev"><div style="min-width:0"><div class="t">${jTitle(e)}</div><div class="muted small">${e.date?fmtDate(e.date):'sans date'} · ${esc(evTypeL(e))}</div><div class="tags">${tags}</div></div>${e.secret||e.creature?`<span class="locked" style="flex:none;max-width:120px;text-align:right">Se corrige depuis Univers › ${e.creature?'Races':'Secrets'}</span>`:`<span style="display:flex;gap:6px;flex:none"><button class="btn ghost" style="padding:4px 10px" data-act="gainEdit" data-id="${e.id}">Modifier</button><button class="btn ghost" style="padding:4px 10px" data-act="gainDel" data-id="${e.id}">Supprimer</button></span>`}</div>`;
  }).join('')||'<div class="muted">Aucun gain enregistré.</div>';
  h+=`</div>`;
  return h;
}
/* UX3 (28/11/2026) : la page ne gère que la table ; identité et notifications dans le menu Plus */
const LOCK_IC=on=>`<svg class="plk${on?'':' no'}" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="${on?'M8 11V8a4 4 0 018 0v3':'M8 11V8a4 4 0 017.5-2'}"/></svg>`;
function viewPlayers(){
  const pl=playersSorted(),G=isGest(),vc=ids().map(i=>S.chars[i]);
  const av=txt=>`<span class="av2">${esc((txt||'?').slice(0,1))}</span>`;
  const row=p=>{const mine=vc.filter(c=>(p.persos||[]).includes(c.id)&&vis(c)).map(c=>c.court).join(', ');
    const tags=(p.role==='MJ'?' <span class="tag2 mj">MJ</span>':'')+(hasGest(p)&&p.role!=='MJ'?' <span class="tag2 g">gestion</span>':'')+(p.id===ME?' <span class="tag2">toi</span>':'');
    const has=S.id&&S.id.pins&&S.id.pins.has(p.id),pin=G&&pinOn()?`<span class="lk2" role="img" aria-label="${has?'PIN défini':'Pas de PIN'}" title="${has?'PIN défini':'Pas de PIN'}">${LOCK_IC(has)}</span>`:'';
    return `<button class="lrow" data-act="plOpen" data-pid="${esc(p.id)}">${av(p.nom)}<span class="lm"><span class="lt">${esc(p.nom)}${tags}</span><span class="ls">${mine?esc(mine):'<span class="muted">Aucun personnage</span>'}</span></span>${pin}<span class="chev">›</span></button>`;};
  const on=pl.filter(p=>!p.parti),gone=pl.filter(p=>p.parti);
  let h=`<div class="pghead"><h2 style="margin:4px 0 0;flex:1">Joueurs</h2>${G?`<button type="button" class="pbtn big" data-act="newPOpen" aria-label="Nouveau joueur">+</button>`:''}</div>`;
  h+=`<div class="card lcard">${on.map(row).join('')||'<div class="empty">Aucun joueur.</div>'}</div>`;
  if(gone.length)h+=`<details class="plgone"><summary>Partis de la table · ${gone.length}</summary><div class="card lcard">${gone.map(row).join('')}</div></details>`;
  if(G&&!pinOn())h+=`<div class="muted small" style="margin-top:8px">Codes PIN inactifs : le script <b>3_pin.sql</b> n'est pas installé dans Supabase.</div>`;
  return h;
}
/* Droits dans l'onglet Joueurs : chacun sa fiche et ses personnages ; le reste avec les droits de gestion */
const canEditP=p=>!!p&&!S.visit&&(isGest()||p.id===ME);
const canEditC=c=>!!c&&isUser()&&vis(c); /* UX1 : tout le visible est modifiable par tout joueur identifié (PJ des autres, féaux, PNJ) */
function plSheet(g){const p=S.players[g.id];if(!p)return null;const G=isGest(),ed=canEditP(p),last=gestCount()<=1,on=hasGest(p),arm=S.confirm==='pin:'+p.id;
  const mine=Object.values(S.chars).filter(c=>(p.persos||[]).includes(c.id)&&vis(c)).sort((a,b)=>(a.court||'').localeCompare(b.court||''));
  const opt=(lab,body)=>`<div class="optrow2"><span>${lab}</span>${body}</div>`;
  let h=`<div class="sheet-bg" data-act="closeSheet"></div><div class="sheet" role="dialog" aria-modal="true" aria-label="Fiche de ${esc(p.nom)}"><div class="in"><div class="shd"><h2>${esc(p.nom)}</h2>${G&&!lastMJ(p)&&p.id!==ME?`<button type="button" class="ibtn del" data-act="pDel" data-pid="${p.id}" aria-label="Supprimer le joueur">${ICON.corbeille}</button>`:''}<button class="x" data-act="closeSheet" aria-label="Fermer">✕</button></div>
    <div class="frow"><div class="field"><label for="pn-${p.id}">Nom</label>${ed?`<input id="pn-${p.id}" type="text" data-pf="nom" data-pid="${p.id}" value="${esc(p.nom)}">`:`<div class="ro2">${esc(p.nom)}</div>`}</div><div class="field"><label for="pr-${p.id}">Rôle</label>${lastMJ(p)?`<div class="ro2">MJ <span class="tag2">non modifiable</span></div><div class="muted small" style="margin-top:4px">Droits de gestion automatiques pour le MJ</div>`:G?`<select id="pr-${p.id}" data-pf="role" data-pid="${p.id}">${['Joueur','MJ'].map(r=>`<option${(p.role||'Joueur')===r?' selected':''}>${r}</option>`).join('')}</select>`:`<div class="ro2">${esc(p.role||'Joueur')}</div>`}</div></div>
    <div class="grp2">Personnages</div>${mine.length?`<div class="plist2">${mine.map(c=>`<button class="lrow" ${lnkAttrs({t:'perso',id:c.id})} data-close="1"><span class="av2">${portrait(c)?`<img src="${portrait(c)}" alt="">`:esc((c.court||'?').slice(0,1))}</span><span class="lm"><span class="lt">${esc(c.court)}${c.cache?' <span class="tag2">masqué</span>':''}</span><span class="ls">${c.type}${c.race?' · '+esc(c.race):''}</span></span><span class="chev">›</span></button>`).join('')}</div>`:'<div class="muted small">Aucun personnage.</div>'}`;
  let o='';
  if(G)o+=opt('Parti de la table', /* UX3 : réservé au MJ */`<button class="tgb" data-act="partiToggle" data-pid="${p.id}" role="switch" aria-checked="${!!p.parti}" aria-label="Parti de la table"${lastMJ(p)?' disabled title="Il y a toujours au moins un MJ"':''}><span class="tg${p.parti?' on':''}"></span></button>`);
  if(G)o+=opt('Droits de gestion'+(p.role==='MJ'?' <span class="muted small">(d\'office pour le MJ)</span>':''),`<button class="tgb" data-act="gestToggle" data-pid="${p.id}" role="switch" aria-checked="${on}" aria-label="Droits de gestion"${p.role==='MJ'?' disabled title="Le MJ a les droits de gestion d\'office"':on&&last?' disabled title="Il faut toujours au moins une personne avec ces droits"':''}><span class="tg${on?' on':''}"></span></button>`);
  if(G&&pinOn()){const has=S.id.pins&&S.id.pins.has(p.id);o+=opt(`Code PIN <span class="pst2 ${has?'ok':'no'}">${has?'défini':'pas encore de PIN'}</span>`,has?(arm?`<button class="btn" style="color:var(--bad)" data-act="pinResetOk" data-pid="${esc(p.id)}">Confirmer</button>`:`<button class="btn ghost" data-act="pinReset" data-pid="${esc(p.id)}">Réinitialiser</button>`):'');}
  if(o)h+=`<div class="grp2">Options</div>${o}`;
  if(p.role==='MJ')h+=`<div class="plmj"><button type="button" class="qbtn" data-act="xpHelp" data-k="plmj" aria-expanded="${!!(S.xpHelp||{}).plmj}" aria-label="Aide : le rôle MJ">?</button>${(S.xpHelp||{}).plmj?`<span class="muted small">${lastMJ(p)?'Il y a toujours au moins un MJ : ce rôle ne se change pas ici. ':''}Le MJ a tous les droits, éléments masqués compris, et les droits de gestion d\'office.</span>`:'<span class="muted small">Rôle MJ</span>'}</div>`;
  return h+`</div></div>`;}
function pcSheet(g){const c=S.chars[g.id];if(!c)return null;const ed=canEditC(c),G=isGest(),img=portrait(c),own=!!(S.ptr&&S.ptr[c.id]),ow=owners(c);
  const opt=(lab,body)=>`<div class="optrow2"><span>${lab}</span>${body}</div>`,ro=v=>`<div class="ro2">${v}</div>`;
  const sub=c.type+(c.race?' · '+esc(raceLabel(c)):'')+(c.type==='PJ'?(ow.length?' · joué par '+ow.map(p=>esc(p.nom)).join(', '):' · sans joueur'):(c.pj&&S.chars[c.pj]?' · rattaché à '+esc(S.chars[c.pj].court):''));
  let h=`<div class="sheet-bg" data-act="closeSheet"></div><div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(c.court)}"><div class="in"><div class="shd">${img?`<button type="button" class="av2 big avz" data-act="fiImg" data-cid="${esc(c.id)}" aria-label="Agrandir le portrait de ${esc(c.court)}"><img src="${img}" alt=""></button>`:`<span class="av2 big">${esc((c.court||'?').slice(0,1))}</span>`}<div style="flex:1;min-width:0"><h2>${esc(c.court)}</h2><div class="muted small">${sub}</div></div><button class="x" data-act="closeSheet" aria-label="Fermer">✕</button></div>
    <div class="frow"><div class="field"><label for="cc-${c.id}">Nom court</label>${ed?`<input id="cc-${c.id}" type="text" data-cf="court" data-id="${c.id}" value="${esc(c.court)}">`:ro(esc(c.court))}</div><div class="field"><label for="cn-${c.id}">Nom complet</label>${ed?`<input id="cn-${c.id}" type="text" data-cf="nom" data-id="${c.id}" value="${esc(c.nom)}">`:ro(esc(c.nom||'—'))}</div>
    <div class="field"><label for="csu-${c.id}">Surnom</label>${ed?`<input id="csu-${c.id}" type="text" data-cf="surnom" data-id="${c.id}" value="${esc(c.surnom||'')}" placeholder="La rose de velours" autocomplete="off">`:ro(esc(c.surnom||'—'))}</div>
    ${c.type==='PNJ'?`<div class="field" style="grid-column:1/-1"><label for="cak-${c.id}">Aussi connu sous</label>${ed?`<input id="cak-${c.id}" type="text" data-cf="aka" data-id="${c.id}" value="${esc(c.aka||'')}" autocomplete="off"><div class="muted small">Noms sans fiche, séparés par des virgules. Pour relier un autre PNJ : « + Alias » sur la fiche.</div>`:ro(esc(c.aka||'—'))}</div>`:''}
    ${(c.type==='PJ'&&!isHum(c))||(c.type==='PNJ'&&pnHasFm(c))?`<div class="field"><label for="cim-${c.id}">Identité masquée</label>${ed?`<input id="cim-${c.id}" type="text" data-cf="idm" data-id="${c.id}" value="${esc(c.idm||'')}" placeholder="Nom parmi les humains" autocomplete="off">`:ro(esc(c.idm||'—'))}</div>`:''}
    <div class="field"><label for="cs-${c.id}">Statut</label>${ed?`<select id="cs-${c.id}" data-cf="statut" data-id="${c.id}">${Object.entries(STATUTS).map(([k,v])=>`<option value="${k}"${(c.statut||'actif')===k?' selected':''}>${v}</option>`).join('')}</select>`:ro(STATUTS[c.statut||'actif'])}</div>
    <div class="field"><label for="cr-${c.id}">Race</label>${ed&&(c.type==='PNJ'||!c.race)?`<select id="cr-${c.id}" data-cf="race" data-id="${c.id}"><option value="">— à préciser —</option>${(c.type==='PNJ'?(L=>c.race&&!L.includes(c.race)?[c.race].concat(L):L)(pnRaces()):Object.keys(RACES).filter(raceNmSee).sort((a,b)=>a.localeCompare(b,'fr'))).map(r=>`<option${r===c.race?' selected':''}>${esc(r)}</option>`).join('')}</select>`:ro(esc(c.race?raceLabel(c):'—'))}</div>
    ${c.type==='PNJ'&&gaFee(c)?`<div class="field" style="grid-column:1/-1"><span class="flab">Nature</span>${ed?`<div class="seg ux2seg" role="group" aria-label="Nature">${Object.entries(GA_NAT).map(([k,l])=>`<button type="button" data-act="gaFs" data-id="${c.id}" data-v="${esc(k)}" aria-pressed="${gaNat(c)===k}">${esc(l)}</button>`).join('')}</div><div class="muted small">Seules les natures à masque (Faux-Semblant…) ont une forme masquée.</div>`:ro(esc(GA_NAT[gaNat(c)]||''))}</div>`:''}
    <div class="field"><label for="cgn-${c.id}">Genre</label>${ed?`<select id="cgn-${c.id}" data-cf="genre" data-id="${c.id}">${[['','— à préciser —'],['m','Masculin'],['f','Féminin']].map(([v,l])=>`<option value="${v}"${(c.genre||'')===v?' selected':''}>${l}</option>`).join('')}</select>`:ro(c.genre==='f'?'Féminin':c.genre==='m'?'Masculin':'—')}</div>
    ${c.type==='PNJ'?`<div class="field"><label for="crg-${c.id}">Rang</label>${ed?`<select id="crg-${c.id}" data-cf="rang" data-id="${c.id}">${[...new Set([...pnjRangs(),rangOf(c)])].map(r=>`<option${rangOf(c)===r?' selected':''}>${esc(r)}</option>`).join('')}</select>`:ro(esc(rangOf(c)))}</div>`:`<div class="field"><label>Rang</label>${ro(esc(rangOf(c)))}</div>`}
    ${c.type==='PNJ'&&c.race===HUMAIN&&!isFeal(c)?`<div class="field" style="grid-column:1/-1"><label class="chk"><input type="checkbox" data-cfeal="${c.id}"${c.feal?' checked':''}${ed?'':' disabled'}> Féal <span class="muted small">(humain au courant de l'existence des fées et qui leur est favorable)</span></label></div>`:''}
    ${c.type==='PJ'?`<div class="field" style="grid-column:1/-1"><label for="co-${c.id}">Joué par</label>${ed?`<select id="co-${c.id}" data-owner="${c.id}"><option value="">— personne —</option>${playersSorted().filter(p=>!p.parti||ow.some(o=>o.id===p.id)).map(p=>`<option value="${p.id}"${ow[0]&&ow[0].id===p.id?' selected':''}>${esc(p.nom)}</option>`).join('')}</select>`:ro(ow.map(p=>esc(p.nom)).join(', ')||'—')}</div>`:`<div class="field" style="grid-column:1/-1"><label for="cp-${c.id}">Rattaché au PJ</label>${ed?`<select id="cp-${c.id}" data-cf="pj" data-id="${c.id}"><option value="">— aucun —</option>${Object.values(S.chars).filter(x=>x.type==='PJ').sort((a,b)=>(a.court||'').localeCompare(b.court||'')).map(x=>`<option value="${x.id}"${c.pj===x.id?' selected':''}>${esc(x.court)}</option>`).join('')}</select>`:ro(c.pj&&S.chars[c.pj]?esc(S.chars[c.pj].court):'—')}</div>`}</div>`;
  if(g.own!==undefined){const np=S.players[g.own];h+=`<div class="confirm2"><div><b>Confier ${esc(c.court)} à ${np?esc(np.nom):'personne'} ?</b></div><div class="muted small">${ow.length?esc(ow.map(p=>p.nom).join(', '))+' ne le verra plus dans ses personnages.':''}${np?' '+esc(np.nom)+' pourra le modifier.':' Le personnage n\'aura plus de joueur.'}</div><div class="actions"><button class="btn ghost" data-act="ownNo">Annuler</button><button class="btn pri" data-act="ownOk">Confirmer</button></div></div>`;}
  let o='';
  if(ed&&c.type==='PJ')o+=opt('Masquer aux autres',`<button class="tgb" data-act="cHide" data-id="${c.id}" role="switch" aria-checked="${!!c.cache}" aria-label="Masquer aux autres"><span class="tg${c.cache?' on':''}"></span></button>`);
  if(ed&&c.type==='PJ')o+=opt('Exclure de la moyenne d\'XP',`<button class="tgb" data-act="cMoy" data-id="${c.id}" role="switch" aria-checked="${!!c.horsMoyenne}" aria-label="Exclure de la moyenne d'XP"><span class="tg${c.horsMoyenne?' on':''}"></span></button>`);
  if(canPortrait(c))o+=opt('Portrait',`<span style="display:flex;gap:6px"><label class="btn ghost" style="cursor:pointer">Changer<input type="file" accept="image/*" data-ptrfile="${c.id}" hidden></label>${own?`<button class="btn ghost" data-act="ptrDel" data-id="${c.id}">Retirer</button>`:''}</span>`);
  if(o)h+=`<div class="grp2">Options</div>${o}`;
  if(!g.sh)h+=`<div class="actions" style="margin-top:12px"><button class="btn pri" data-act="pcSheetGo" data-id="${c.id}">Ouvrir la fiche ›</button></div>`;
  /* Passe UX (Z1-2) : suppression par la corbeille de l'en-tête seulement */
  return h+`</div></div>`;}
function newPSheet(){return `<div class="sheet-bg" data-act="closeSheet"></div><div class="sheet" role="dialog" aria-modal="true" aria-label="Nouveau joueur"><div class="in"><div class="shd"><h2>Nouveau joueur</h2><button class="x" data-act="closeSheet" aria-label="Fermer">✕</button></div><div class="frow"><div class="field"><label for="np-n">Nom</label><input id="np-n" type="text" data-np="nom" value="${esc(S.newP.nom)}"></div><div class="field"><label for="np-r">Rôle</label><select id="np-r" data-np="role">${['Joueur','MJ'].map(r=>`<option${S.newP.role===r?' selected':''}>${r}</option>`).join('')}</select></div></div><div class="actions"><button class="btn ghost" data-act="closeSheet">Annuler</button><button class="btn pri" data-act="addP">Ajouter</button></div></div></div>`;}
/* UX3 (28/11/2026) : Règles en une page, 6 sections repliables, formules en clair ; fonctionnement de l'appli retiré */
/* 19/12/2026 : bk = bloc de la ligne ; bouton « Page(s) du livre » quand des images y sont reliées */
const rgLine=(lab,txt,x,bk)=>`<div class="rgr"><b>${esc(lab)}</b><span>${esc(txt)}${x&&x.pp?` <button type="button" class="lnk" data-act="rgPP" data-p="${esc(x.pp)}">Tableau de PP · ${x.n} élément${x.n>1?'s':''} ›</button>`:''}${bk&&typeof rgLineBtn==='function'?rgLineBtn(bk,'l:'+nrm(lab)):''}</span></div>`;
/* 19/12/2026 : blocs dans l'ordre choisi ; Points de personnage fusionné dans Barèmes de progression ; plus de bloc « Pages du livre » (chaque page a son bloc) */
const RG_SEC=[['rg-m','Manœuvres de combat',''],['rg-cs','Compétences, spécialités et Fortune',''],['rg-pf','Profils et points de personnage','profils'],['rg-f','Gestion de fief','fief'],['rg-b','Barèmes de progression','couts'],['rg-c','Création','creation'],['rg-r','Récompenses','couts']];
/* Blocs affichés : fixes, puis blocs ajoutés (meta/regles.blocs), puis « Pages à ranger » s'il en reste */
function rgSecs(){const L=RG_SEC.slice();for(const b of (S.rgCfg&&S.rgCfg.blocs)||[])if(b&&b.k&&b.t)L.push([b.k,b.t,'',1]);
  if(typeof rgNotes==='function'&&rgNotes().some(f=>rgBk(f)==='rg-l'))L.push(['rg-l','Pages à ranger','']);return L;}
const xpv=n=>n+' XP × niveau visé';
/* Contenu des sections en lignes [libellé, texte] (aussi utilisé par la recherche globale) */
function rgData(){const R=RULES,P=STAGES,v=PRM;
  const b=[['Féerie',xpv(R.feerie)+'. Exemple : Féerie 3 → 4 : '+R.feerie*4+' XP.'],['Masque',xpv(R.masque)+'. +1 de résistance physique et psychique par niveau de Masque au-delà de 5.'],['Tricherie','Moyenne de Féerie et de Masque, arrondie à l\'inférieur.'],
    ['Caractéristique',xpv(R.carac)+' ; de 1 à 2 : '+R.carac12+' XP.'],['Compétence',xpv(R.comp)+'.'],['Compétence futile',xpv(R.fut)+'.'],
    ['Fortune',xpv(R.fortune)+'. Le détail donne la situation, l\'argent de poche, l\'argent disponible par mois et le modificateur de Classe et Entregent. Dépenser plus du double du mois en moins de deux mois fait perdre un rang.'],
    ['Atout féerique',R.atout+' XP. Chaque race propose 4 atouts, plus « Spécialités typiques » (les 2 spécialités typiques de la race, ou 2 au choix). Pas d\'atout pour les humains.'],
    ['Spécialité',R.spec+' XP ; Mauvaise main '+R.mauvaiseMain+' XP ; sur une compétence futile '+R.specFut+' XP. Elle se rattache à une compétence (à un profil pour un PNJ) et donne +1 ; * = obligatoire pour agir dans ce domaine.'],
    ['Palier Profond',`Féerie ${P[0].feerie}, une caractéristique à ${P[0].carac}, une compétence à ${P[0].comp}, ${P[0].atout} atouts féeriques.`],['Palier Légendaire',`Après Profond : Féerie ${P[1].feerie}, une caractéristique à ${P[1].carac}, une compétence à ${P[1].comp}, ${P[1].atout} atouts féeriques.`],
    ['Compétences comptées pour les paliers',`Seules les compétences dont le niveau maximum est d'au moins ${PALIER_MAX}.`],
    ['Caractéristique accrue','Une seule par personnage : +1 au score, au-delà du maximum (Esprit 6/9 devient 7/10). Coûts et paliers se calculent sans ce bonus.'],
    ['Arts obscurs',`Débloqués par le MJ quand les prérequis sont atteints. Rang : au prix d'une compétence, jusqu'à la fin de la dernière tranche de niveaux (${v.aoMax} pour les arts aux 4 niveaux d'origine). Sort : ${v.aoSort} XP. Nouvelle tranche de compétence : ${v.aoReq} sorts du niveau précédent. Niveaux « attribués » : donnés par le MJ.`],
    ['Enseignement','Avec un enseignant : −1 ou −2 XP (0 au minimum) sur un niveau de compétence utile ou futile, une spécialité ou un sort.'], /* passe UX (Z6-3) */
    ['Fortune réduite','Avec la spécialité Argent (Classe) ou Finance (Sciences) : un rang de Fortune coûte niveau visé × '+R.fortune+' − niveau de la compétence en XP (0 au minimum ; non cumulables : la compétence la plus haute compte). Achats en XP seulement, pas à la création.'], /* 10/12 */
    ['Autres dépenses','Fief, Triche, PNJ : montant libre.']];
  const pp=[['PP gagnés',`Atteindre le rang N d'un profil donne N PP sur ce profil.`],['Rang de profil (PJ)','Moyenne des quatre compétences du profil, arrondie à l\'inférieur.'],
    ['Titre de profil',`${PPT_COST} PP du profil, et ${PPT_PTS} points de compétences dans ce profil.`],['Profil d\'un PNJ',xpv(R.prof)+', soit quatre compétences à la fois.']];
  const pf=(typeof PROFILS!=='undefined'?PROFILS:[]).map(p=>{const x=prOf(p),E=ppEls();const n=Object.values(E).filter(e=>e.prof===p).length;return [x.m+(x.f&&x.f!==x.m?' / '+x.f:''),PROFCOMPS[p].join(', ')+'.',{pp:p,n}];}); /* passe UX (Z6-2) : lien vers le tableau de PP, en lecture seule */
  const r=[['Secrets de l\'univers',`Titre +${v.secTitre}, indice +${v.secH}, vérité mineure +${v.secVmin}, vérité majeure +${v.secVM} ; +${v.secBonus} quand toutes les vérités majeures d'un secret sont découvertes. XP de groupe pour tous les PJ actifs.`],
    ['Races de l\'univers',`+${v.creXP} quand toutes nos connaissances sur une race sont réunies. XP de groupe pour tous les PJ actifs.`],
    ['Rang d\'héritage',`Une étoile par scénario joué. Départ ${PRM.herBase} ; +1 par étoile de 1 à 5, puis une étoile sur 2 de 6 à 15, puis une sur 3 ; rang ${PRM.herMax} au plus (un +1 au maximum est perdu). Les points se dépensent pour tricher, par tous les joueurs.`],
    ['Part des PNJ','Féal : 50 % des gains de son PJ dans la session s\'il a participé activement, 25 % sinon, arrondi à l\'inférieur.']];
  /* passe UX (Z6-3) : règle normale du livre, tirée de Paramètres › Création (pas les usages de la table) */
  const c=[['Caractéristiques',`Minima de la race + ${v.carLib} points, plafond ${v.carMax} à la création.`],
    ['Féerie, Masque, atouts',`Féerie ${v.feStart}, Masque ${v.maStart}, ${v.atStart} atouts féeriques choisis dans la liste de la race.`],
    ['Profils',`Profil majeur : +${v.profMaj} à chacune de ses compétences ; mineur : +${v.profMin} ; compétences de prédilection de la race : +${v.predBonus}.`],
    ['Compétences',`${v.ptsUtil} points utiles et ${v.ptsFut} points futiles ; plafond ${v.compMaxN} (${v.compMaxP} en prédilection). Spécialité : ${v.ptsSpec} point ; Mauvaise main : ${v.ptsMM} points.`],
    ['Bonus d\'Esprit',`1 point gratuit en Érudit ou Savant par rang d'Esprit au-dessus de ${v.espSeuil} (compétences seulement).`],
    ['Points de Contact',`1 point par rang au-dessus de ${v.ctcSeuil} en Prestance et en Entregent ; rien en dessous. Uniquement pour acheter un contact.`],
    ['Langues',`Français offert ; ${v.langCult} langue offerte par rang de Culture.`],
    ['Points de personnage',`PP = rang de chaque profil, + ${v.ppMaj} pour le majeur, + ${v.ppMin} pour le mineur ; non dépensés à la création : perdus.`],
    ['Spécialité offerte','L\'activité principale achetée à la création offre une spécialité, choisie à la création (proposée par le tableau de PP).'],
    ['Fin de création',`${v.trPJ} traits de caractère · ${v.xpStart} XP de départ · validation par le MJ.`]];
  return {'rg-c':c,'rg-b':b.concat(pp),'rg-pf':pf,'rg-r':r};}
function viewRules(){const f=S.rgNote&&S.fiches&&S.fiches[S.rgNote];
  if(f&&f.genre==='regle'){const bk=rgBk(f),sc=rgSecs().find(x=>x[0]===bk);return `${crumb(['Règles','data-act="rgBack"'],[sc?sc[1]:'Règles',`data-act="rgBack" data-k="${esc(bk)}"`],[''])}`+rgNoteView(f);}
  const D=rgData(),E=canEdit(),d=pVerDate(),SC=rgSecs();
  const pen=(tab,t)=>E&&tab?`<div class="rgpen"><button type="button" class="ibtn" data-act="rgParam" data-v="${tab}" aria-label="Modifier ${esc(t)} dans Paramètres" title="Modifier dans Paramètres">${ICON.crayon}</button><span class="muted small">Modifier dans Paramètres</span></div>`:'';
  const rgkOf=k=>typeof rgkManBlk!=='function'?'':k==='rg-m'?rgkManBlk():k==='rg-cs'?rgkCompBlk()+rgkFortBlk():''; /* 21/12 : règles en tableaux */
  const body=k=>rgkOf(k)+(k==='rg-f'?(typeof fgRules==='function'?fgRules():''):D[k]?`<div class="rgl">${D[k].map(r=>rgLine(r[0],r[1],r[2],k)).join('')}</div>`:'')+(k==='rg-l'?'':rgTxtBlk(k))+rgPagesBlk(k);
  const sum0={'rg-m':(typeof rgkMan==='function'?rgkMan().length+' manœuvres · ':'')+'mêlée et distance, par effet','rg-cs':'24 compétences utiles et leurs spécialités, compétences futiles, rangs de Fortune','rg-c':'Caractéristiques, compétences, Contact, langues, PP','rg-b':'Féerie, Masque, caractéristiques, compétences, paliers, arts obscurs, PP gagnés, titre de profil','rg-pf':'6 profils · compétences, titres, tableaux de PP','rg-r':'Secrets, races, Rang d\'héritage, part des PNJ','rg-f':'Caractéristiques, ressources, population, difficultés','rg-l':'Pages sans bloc : choisis leur bloc avec le crayon'};
  const sum=k=>{const st=rgSubs(rgTxt(k)),n=rgNotesOf(k).length,a=sum0[k]||st.join(', ');return esc(a)+(n?`<span class="rgnb">${ICON.livre}${n} page${n>1?'s':''} du livre</span>`:'');};
  const toc=`<nav class="rgtoc only-pc" aria-label="Sommaire des règles">${SC.map(([k,t])=>`<button type="button" class="chip" data-act="rgGo" data-k="${k}">${esc(t)}</button>`).join('')}</nav>`;
  const secs=SC.map(([k,t,tab])=>`<div id="sec-${k}">${cBlk(k,esc(t),sum(k),pen(tab,t)+body(k))}</div>`).join('');
  return `<div class="rgwrap"><div class="rgside"><h2 style="margin-top:4px">Règles</h2>${toc}</div><div class="rgmain">${secs}<div class="muted small" style="margin-top:10px">${d?'Règles en vigueur depuis le '+fmtDate(d):''}${d&&isTech()?' · ':''}${isTech()?'<button type="button" class="lnk" data-act="rgParam" data-v="couts">Versions</button>':''}</div></div></div>`;
}
const SHFOLD_RG=['rg-m','rg-cs','rg-pf','rg-f','rg-b','rg-c','rg-r','rg-l']; /* sections repliées par défaut */
function rgPageAct(a,d){
  if(a==='rgGo'){S.shFold={...(S.shFold||{}),[d.k]:false};S.rgNote=null;render();requestAnimationFrame(()=>{const el=document.getElementById('sec-'+d.k);if(el)el.scrollIntoView({block:'start'});});return true;}
  if(a==='rgPP'){if(typeof pfDraft!=='function'||!PROFILS.includes(d.p))return true;S.dlg={...pfDraft(d.p),tab:'tab',ro:true};render();return true;} /* passe UX (Z6-2) */
  if(a==='rgParam'){if(!isTech())return true;if(!S.edit){S.edit=true;}S.view='params';S.ptab=d.v||'';S.pd=null;S.pDirty=false;window.scrollTo(0,0);render();return true;}
  return false;}

/* Fiche : effets de race et d'atouts (moteur de bonus) */
function fxCard(c,L,fm){if(!L.length)return '';
  const note=c.fx?`Acquis d'office avec la race ${esc(c.race)}${L.some(e=>e.kind==='at')?' et les atouts pris':''}.${L.some(e=>fxQ(e.quand)==='d')?' Les effets qui ne s\'appliquent pas à la forme choisie sont grisés.':''}`:`À titre d'information : ce personnage a été créé avant le moteur de bonus. La gestion peut l'y faire entrer depuis Paramètres › Bonus.`;
  return `<h2>Effets de race et d'atouts</h2><div class="card">${c.fx?'':`<div class="muted small" style="margin-bottom:4px">${note}</div>`}${L.map(e=>`<div class="fxe${fxOn(e,fm)?'':' off'}">${fxChip(e)} <b>${esc(e.src)}</b><div class="s">${FX_KIND[e.kind]} · ${FX_Q[fxQ(e.quand)]}${e.t!=='rap'&&e.txt?' · '+esc(e.txt):''}${e.t==='jet'?' · non ajouté aux rangs':e.t==='perm'&&c.fx?(fxInteg(e)?' · compris dans la valeur enregistrée':' · ajouté à la valeur affichée'):''}</div></div>`).join('')}</div>`;}

/* Lot 4 : traits, titre du profil, Contacts et points de personnage */
function traitsCard(c){const T=traitsOf(c),ed=canEditC(c);if(!T.length&&!ed)return '';
  return `<h2>Traits de caractère</h2><div class="card"><div class="prof-head" style="margin:0">${T.length?`<div class="fxl" style="margin:0">${T.map(([n,s])=>`<span class="rchip">${esc(n)} <small class="muted">· ${esc(s)}</small></span>`).join('')}</div>`:'<span class="muted small">Aucun trait renseigné.</span>'}${ed?`<button class="btn ghost" data-act="trOpen" data-id="${esc(c.id)}">Modifier</button>`:''}</div></div>`;}
function titreLine(c,pr){const P=prOf(pr.nom),got=ppBought(c).some(a=>a.ppel.id==='titre:'+pr.nom),sum=ppSum(c,pr);
  return `<div class="ptl">${ICON.medaille||''}<span>${esc(P.titre.nom)}</span>${got?'<span class="pill acc">acquis</span>':`<span class="num muted">${sum} / ${PPT_PTS}</span>`}</div>`;}
function ppFullBlock(c){const B=ppBought(c),free=(c.achats||[]).filter(a=>(a.key||'').startsWith('pp:')&&!a.ppel);
  let h=`<h2>Contacts et points de personnage</h2><div class="card"><div class="fgrid">${(c.profils||[]).map(pr=>`<div class="fr"><span>PP ${esc(profLab(pr.nom,c))}</span><b class="num">${esc(ppFmt(ppHave(pr)))}</b></div>`).join('')}</div>`;
  const G=[['A','Activités'],['E','Possessions'],['L','Langues'],['C','Contacts'],['T','Famille, titres et statuts']];
  for(const [r,l] of G){const L=B.filter(a=>a.ppel.rub===r);if(!L.length)continue;
    h+=`<div class="fsub">${l}</div>`+L.map(a=>{const x=a.ppel,bits=[x.fin?(ppGd(x.fin)?"jusqu'au "+ppGd(x.fin):'terminé'):'',ppBits(x)].filter(Boolean);
      const fx=fxOf(c).filter(e=>e.kind==='pp'&&e.src===x.nom);return `<div class="fi"><b>${esc(x.nom)}</b>${bits.length?` <span class="muted small">· ${bits.map(esc).join(' · ')}</span>`:''}${fx.map(e=>`<div class="fxs">Effet : ${esc(fxLabel(e))}${e.t!=='rap'&&e.txt?' · '+esc(e.txt):''}</div>`).join('')}</div>`;}).join('');}
  if(free.length)h+=`<div class="fsub">Autres dépenses de PP</div>`+free.map(a=>`<div class="fi"><span class="small">${esc(a.label)}</span></div>`).join('');
  if(!B.length&&!free.length)h+='<div class="muted small" style="margin-top:6px">Aucune acquisition en points de personnage.</div>';
  const fo=ppFortSrc(c);
  if(fo.length)h+=`<div class="muted small" style="margin-top:8px">Fortune ${lv(c,'fortune')} · dont ${fo.map(esc).join(', ')}.</div>`;
  return h+'</div>';}

const ppFortSrc=c=>c.type==='PJ'?ppBought(c).filter(a=>!a.ppel.fin&&ppElFort(a.ppel)).map(a=>{const x=a.ppel,v=ppElFort(x);return x.nom+' '+(x.rub==='A'&&x.opt==='p'?v+' (principale)':'+'+v+(x.rub==='A'?' (secondaire)':''));}):[];

/* ---------- Lot 4 bis : liens de la fiche de personnage ---------- */
/* Race du personnage : lien vers sa fiche ; pour la gestion, picto si la race d'un PJ visible a encore des blocs fermés */
function raceLk(c){const cr=crBySing(c.race),lab=raceLabel(c);if(!cr)return esc(lab);return lk({t:'race',id:cr.id},lab)+(c.type==='PJ'&&raceIncoh(c)&&canEdit()?'<span class="sigx" title="PJ visible de tous, mais sa race a encore des éléments fermés (voir Paramètres › Données)" aria-label="Incohérence de visibilité">!</span>':'');}
/* Joué par (joueurs en lien) ; féal : PJ de rattachement en lien */
function whoLineL(c){if(c.type==='PNJ'){const pj=c.pj&&S.chars[c.pj];return pj?'Féal de '+lk({t:'perso',id:pj.id},pj.court):'PNJ';}
  const o=owners(c);return o.length?'joué par '+o.map(p=>lk({t:'joueur',id:p.id},p.nom)).join(', '):'Personnage joueur';}
/* Féaux d'un PJ (retour du lien « Féal de … ») : seulement ceux que la personne voit */
function fealLine(c){if(c.type!=='PJ')return '';const L=pnjOf(c).filter(vis);return L.length?`<div class="muted small">${L.length>1?'Féaux':'Féal'} de ${esc(c.court)} : ${L.map(y=>lk({t:'perso',id:y.id},y.court)).join(', ')}</div>`:'';}
/* Nom d'un pouvoir (lien) suivi de son sous-type en texte */
function pwLk(x,i,id){id=id||pwSlots(x)[i];if(!id||id==='?')return esc(pwFull(x,i));const nm=pwName(id),full=pwFull(x,i);return lk({t:'pw',id},nm)+esc(full.slice(nm.length));}
/* Capacité naturelle [nom, desc, sous-type] : nom en lien, sous-type en texte */
const capLk=e=>lkCap(e[0])+(e[2]?' ('+esc(e[2])+')':'');
/* ---------- Lot 4 bis : journal d'XP ---------- */
/* Ligne de secret ou de race complétée : intitulé en lien (identifiant déjà sur la ligne) ; lignes reprises du tableur en texte */
function jTitle(e){if(e.secret&&e.secret.n!=null)return lk({t:'secret',n:e.secret.n,k:e.secret.k,i:e.secret.i||0},e.titre||'');
  if(e.creature&&e.creature.id)return lk({t:'race',id:e.creature.id},e.titre||'');return esc(e.titre||'');}
/* Libellé du type : « Créature de l'univers » s'affiche « Race de l'univers » (donnée enregistrée inchangée) */
const evTypeL=e=>{const t=evType(e);return t===CRE_TYPE?"Race de l'univers":t;};
/* ==========================================================================
   Fiche de personnage en onglets (23/11/2026) : Progrès · Fiche · Féerie · Relations · Situation · Journaux
   Progrès = l'ancien onglet Progression, inchangé. Les ajouts en jeu (Relations, Situation, Journaux)
   sont des actions de jeu : joueur du personnage et gestion (canEditC), hors mode édition.
   ========================================================================== */
const SH_ICO={por:'<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c1-4 3.8-6 7-6s6 2 7 6"/>',prog:'<path d="M4 18l5-5 4 3 7-8"/><path d="M15 8h5v5"/>',fiche:'<rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M8.5 8h7M8.5 12h7M8.5 16h4"/>',feer:'<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',rel:'<circle cx="8.5" cy="9" r="3"/><circle cx="16" cy="10" r="2.5"/><path d="M3.5 19c.8-3 3-4.5 5-4.5s4.2 1.5 5 4.5M14 15.2c2.6-.4 4.6.9 5.5 3.8"/>',situ:'<path d="M4 20V10l8-5 8 5v10"/><path d="M9.5 20v-5h5v5"/>',jour:'<path d="M6 3.5h10a2 2 0 0 1 2 2v15H8a2 2 0 0 1-2-2z"/><path d="M6 17.5a2 2 0 0 1 2-2h10"/>',gal:'<rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M20.5 16l-5-5-8 8"/>'};
const SH_TABS=[['prog','Progrès'],['fiche','Fiche'],['feer','Féerie'],['situ','Situation'],['rel','Relations'],['jour','Carnets'],['gal','Galerie']]; /* passe UX (Z2-0) : Situation avant Relations */ /* lot 6 : galerie */ /* UX1 : « Chronique » devient « Carnets » ; lot 2 : l'onglet Journaux devient « Chronique » (Quêtes / Journaux ; Feuilleton au lot 3) */
const shHasFee=c=>c.type==='PJ'&&!isHum(c);
const PN_TABS=[['por','Portrait'],['situ','Situation'],['rel','Relations']]; /* lot 4 : fiche PNJ ; féal : + Progression */
const shTabsOf=c=>c.type==='PNJ'?(isFeal(c)?[['prog','Progrès'],['por','Portrait'],['rel','Relations']]:PN_TABS) /* passe UX (Z2-13) : féal sans onglet Situation */:SH_TABS.filter(([k])=>k!=='feer'||shHasFee(c));
function shTabOf(c){const L=shTabsOf(c);let t=S.shTab||L[0][0];if(t==='full')t='fiche';return L.some(x=>x[0]===t)?t:L[0][0];}
const shTabsBar0=(c,tab)=>`<div class="tabs6" role="group" aria-label="Parties de la fiche" style="grid-template-columns:repeat(${shTabsOf(c).length},minmax(0,1fr))">${shTabsOf(c).map(([k,l])=>`<button type="button" data-act="shTab" data-v="${k}" aria-pressed="${tab===k}"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SH_ICO[k]}</svg>${l}</button>`).join('')}</div>`;
/* 01/12 : barre compacte collée sous l'en-tête quand on fait défiler la fiche (PJ, féal) : portrait ▾ (changer de personnage), onglets en icônes (avec leur nom sur ordinateur) */
function shTabsBar(c,tab){const im=portrait(c),inner=im?`<img src="${im}" alt="">`:`<span class="ini">${esc((c.court||'?').slice(0,1))}</span>`;
  const st=`<div class="shstk" aria-hidden="${!document.body.classList.contains('shstuck')}"><span class="shstpw"><button type="button" class="shpkb" data-act="shPick" aria-expanded="${!!S.shPick}" aria-label="Changer de personnage (${esc(c.court||c.nom)})"><span class="tph sm">${inner}</span>▾</button><span class="shstxp" title="XP disponibles"><b class="num">${summary(c,S.events).dispo}</b> XP</span></span><div class="shstkt" role="group" aria-label="Parties de la fiche">${shTabsOf(c).map(([k,l])=>`<button type="button" data-act="shTab" data-v="${k}" aria-pressed="${tab===k}" aria-label="${esc(l)}" title="${esc(l)}"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SH_ICO[k]}</svg><span class="shstl">${l}</span></button>`).join('')}</div>${S.shPick&&document.body.classList.contains('shstuck')?`<div class="shstkp">${shPickList(c.id)}</div>`:''}</div>`;
  return shTabsBar0(c,tab)+st;}
function shStuck(){const t=document.querySelector('#app .tabs6'),hd=document.querySelector('header'),hb=hd?hd.getBoundingClientRect().bottom:56;
  const on=!!t&&t.getBoundingClientRect().bottom<hb+2;document.body.style.setProperty('--hdb',Math.max(0,Math.round(hb))+'px');{const ap=document.getElementById('app');if(ap){const r=ap.getBoundingClientRect();document.body.style.setProperty('--stkl',Math.round(r.left)+'px');document.body.style.setProperty('--stkw',Math.round(r.width)+'px');}}
  if(document.body.classList.contains('shstuck')!==on){document.body.classList.toggle('shstuck',on);const x=document.querySelector('#app .shstk');if(x)x.setAttribute('aria-hidden',String(!on));if(S.shPick){S._force=true;render();}}}
if(typeof window.addEventListener==='function'){window.addEventListener('scroll',shStuck,{passive:true});window.addEventListener('resize',shStuck);} /* tests Node : pas de window réel */
const SHFOLD0={fut:true,'pg-fut':true,lang:true,notab:true,'rg-m':true,'rg-cs':true,'rg-b':true,'rg-pf':true,'rg-r':true,'rg-f':true,'rg-l':true,'pu-c':true,'pu-p':true,'pu-t':true,'pu-a':true,'pu-f':true,'pu-fr':true,'pu-ft':true,'pu-fe':true,'pu-fp':true};
const shFolded=(k,empty)=>{const f=(S.shFold||{})[k];return f==null?(!!SHFOLD0[k]||!!empty):f;};
/* lot 4 : empty = encart vide, replié par défaut (Relations, Situation) */
function cBlk(k,title,sum,body,add,empty){const fold=shFolded(k,empty),id='cb-'+k;
  return `<section class="rblk"><div class="rbh"><button type="button" class="rbt" data-act="shFold" data-k="${k}"${empty?' data-e="1"':''} aria-expanded="${!fold}" aria-controls="${id}"><span class="tt"><span class="t">${title}</span>${sum!==''&&sum!=null?`<span class="n">${sum}</span>`:''}</span></button><button type="button" class="rbchev" data-act="shFold" data-k="${k}"${empty?' data-e="1"':''} tabindex="-1" aria-hidden="true">${fold?'⌄':'⌃'}</button></div>${fold?'':`<div class="rbb" id="${id}">${body}${add||''}</div>`}</section>`;}
const shNone='<div class="muted small">—</div>';
/* lot 4 : encarts remplis d'abord, vides ensuite (ordre habituel conservé dans chaque groupe) */
const shOrder=L=>L.filter(x=>!x.e).concat(L.filter(x=>x.e)).map(x=>x.h).join('');
const srcChip=s=>s==='pp'?'<span class="srcb">PP</span>':s==='session'?'<span class="srcb j">session</span>':s==='feal'?'<span class="srcb">féal</span>':'<span class="srcb j">en jeu</span>';
const ppBits=x=>[PPOPT[x.opt]||'',x.fort!=null?'Fortune '+x.fort:'',x.fortS!=null?'Fortune +'+x.fortS:'',ppFxFort(x)?'Fortune +'+ppFxFort(x):'',x.spec?'spécialité '+x.spec:'',x.prec||''].filter(Boolean).join(' · ');
/* Recette lot C : élément en cours « depuis le … » ; terminé (activité remplacée, titre abandonné) grisé « jusqu'au … » ; abandon d'un titre ou d'un élément « Fortune +x » */
const ppGd=d=>d&&typeof chOk==='function'&&chOk(d)?chDateTxt(d):'';
const ppCanAb=(a,r)=>!a.ppel.fin&&!a.ppel.titre&&(r==='T'||(r!=='A'&&ppElFort(a.ppel)>0));
/* 30/11 : possession de PP notable = reliée à un objet Remarquable, ou effet au catalogue, ou « unique » dans le nom */
function ppNotable(c,a){const x=a.ppel,fk=(c.ppLk||{})[a.id],o=fk&&S.fiches[fk];if(o&&o.genre==='objet')return objCatRem(o.cat);
  const e=(ppEls()||{})[x.id];return !!(e&&(e.fx||[]).length)||/unique/i.test(x.nom||'');}
/* 30/11 : achat de PP relié à une fiche lieu = ligne de « Résidence et lieux », pas de possession */
const ppLieu=(c,a)=>{const fk=(c.ppLk||{})[a.id],f=fk&&S.fiches[fk];return f&&f.genre==='lieu'?f:null;};
/* 02/12 : bonus d'un élément de PP, format court (« Fortune +1 », « Classe +1 ») */
const ppBonusL=x=>[x.fort!=null?'Fortune '+x.fort:'',x.fortS!=null?'Fortune +'+x.fortS:'',ppFxFort(x)?'Fortune +'+ppFxFort(x):''].concat(ppElFx(x).filter(f=>f.t!=='rap'&&!(f.t==='perm'&&f.cible==='fortune')).map(fxLabel)).filter(Boolean);
function ppLieuRows(c){return ppSitLines(c,'lieux');} /* 04/12 : par la catégorie d'affichage */
/* Lot 7 (30/11) : langues du personnage = français + spécialités de langue (Culture) + achats PP de la rubrique Langues ; doublons fusionnés (le nom le plus long gardé) */
function langsOf(c){const out=[];const add=n=>{n=String(n||'').trim();if(!n)return;const k=nrmS(n);const i=out.findIndex(o=>{const m=nrmS(o);return m===k||m.includes(k)||k.includes(m);});if(i<0)out.push(n);else if(n.length>out[i].length)out[i]=n;};
  add('Français');for(const y of specsOf(c))if((y.cible==='comp:Culture'||!y.cible)&&isLangOf(c,y.nom))add(langName(y.nom));
  for(const a of ppBought(c))if(a.ppel.rub==='L'&&!a.ppel.fin){const x=a.ppel,p=(x.prec||'').trim();add(/^\d+\s+langue/i.test(x.nom)?p||x.nom:p?x.nom+' ('+p+')':x.nom);}
  return out;}
/* 04/12 : catégorie d'affichage d'un achat de PP dans la Situation (choisie au crayon, `ppel.sit`) ; par défaut : règles d'avant
   (Activités ← A ; Titres ← T ; Équipement : lieu relié → Résidence et lieux, sinon Possessions notables / courantes). Contacts et langues : aucune. */
const PP_SIT=[['act','Activités'],['titres','Titres'],['familles','Familles'],['orgs','Organisations'],['lieux','Résidence et lieux'],['possN','Possessions notables'],['poss','Possessions courantes']];
const PP_SIT_G={familles:'famille',orgs:'org',lieux:'lieu',possN:'objet',poss:'objet'};
function ppSitDef(c,a){const r=a.ppel.rub;if(r==='A')return 'act';if(r==='T')return 'titres';if(r!=='E')return null;if(!a.ppel.fin&&ppLieu(c,a))return 'lieux';return ppNotable(c,a)?'possN':'poss';}
const ppSit=(c,a)=>{const v=a.ppel.sit;return v&&PP_SIT.some(z=>z[0]===v)?v:ppSitDef(c,a);};
/* achats en cours rangés dans la catégorie k et reliés à la fiche fid (membres des familles et organisations) */
const ppSitLinks=(c,k,fid)=>ppBought(c).filter(a=>!a.ppel.fin&&(c.ppLk||{})[a.id]===fid&&ppSit(c,a)===k);
function ppSitLines(c,k){const E=canEditC(c),TL=new Set(((c.situ||{}).titres||[]).map(e=>e.ppa).filter(Boolean)),
    L=ppBought(c).filter(a=>!TL.has(a.id)&&(a.ppel.sit||!(typeof fmIsAch==='function'&&fmIsAch(a)))&&ppSit(c,a)===k);
  /* 02/12 : nom = fiche liée, sinon précision (renommable au crayon), sinon catalogue ; « · principale / secondaire » ; en gris : bonus (Fortune, Classe…), « jusqu'au … » d'une ligne terminée, note ; jamais de date d'achat, de pastille PP ni de nom du catalogue en gris */
  return L.filter(a=>!a.ppel.fin).concat(L.filter(a=>a.ppel.fin)).map(a=>{const x=a.ppel,end=!!x.fin,dt=end?(ppGd(x.fin)?"jusqu'au "+ppGd(x.fin):x.finT==='ab'?'abandonné':'terminé'):'',
    pr=(x.prec||'').trim(),suf=x.rub==='A'&&PPOPT[x.opt]?' · '+PPOPT[x.opt]:'',fk=(c.ppLk||{})[a.id],fx=fk&&S.fiches[fk],
    bits=ppBonusL(x).concat([dt,(x.note||'').trim()]).filter(Boolean).join(' · ');
    const lg=k==='lieux'&&fx&&fx.genre==='lieu',nm=fx?(lg?lieuPathH(fx.id)+fi6Ref(fk)+' <span class="muted">· propriétaire</span>':`<b>${fi6Ref(fk)}</b>`+esc(suf)):`<b>${esc((pr||x.nom)+suf)}</b>`;
    return `<div class="srow${end?' end':''}"><span>${nm}${bits?`<span class="d">${esc(bits)}</span>`:''}</span>${E&&!x.titre?`<button type="button" class="ibtn sm" data-act="ppAb" data-id="${esc(c.id)}" data-a="${esc(a.id)}" aria-label="Modifier ${esc(lg?fx.nom:pr||x.nom)}">${ICON.crayon}</button>`:''}</div>`;});}
/* compatibilité : ancienne lecture par rubrique */
function ppLinesOf(c,r,nb){if(r==='A')return ppSitLines(c,'act');if(r==='T')return ppSitLines(c,'titres');if(r==='E')return nb==null?ppSitLines(c,'possN').concat(ppSitLines(c,'poss')):ppSitLines(c,nb?'possN':'poss');return [];}
/* ---------- Lot 2 bis (24/11/2026) : illustration de l'onglet Fiche ----------
   PJ fée : une illustration par forme, selon le sélecteur, distinctes du portrait (cartes, médaillons) ; autres personnages : le portrait seul.
   Illustration manquante : cadre vide (avec « Ajouter » pour le joueur du personnage et la gestion). */
const illMasqId=c=>'ill-masque-'+c.id,illDemId=c=>'ill-demasque-'+c.id;
function shIllu(c,fm){const two=c.type==='PJ'&&!isHum(c),mq=two&&fm!=='d';
  if(!two){const src=portrait(c);return src?`<div class="fibigw shill">${bigImg(c.id,src,c.court)}</div>`:'';}
  /* lot 6 : image du rôle Forme masquée / démasquée de la galerie ; vide → choisir dans la galerie */
  const role=mq?'fm':'fd',id=gaRole(c,role),src=gaSrc(id),full=c.court+' · '+(mq?'forme masquée':'forme démasquée');
  if(src)return `<div class="fibigw shill">${bigImg(id,src,full)}</div>`;
  return `<div class="fibigw shill">${gaEmpty(c,role)}</div>`;}
/* ---------- onglets Fiche et Féerie : reprise de l'ancienne « Fiche complète », en blocs ---------- */
function viewSheetTab(c,tab){
  if(tab==='rel')return viewRelations(c);
  if(tab==='situ')return viewSituation(c);
  if(tab==='jour')return jrView(c); /* lot 2 (fiches.js) */
  if(tab==='gal')return gaView(c); /* lot 6 */
  const fm=S.forme||'d',fxl=fxOf(c),x=raceRecOf(c),fee=shHasFee(c);let h='';
  const val=n=>`<b class="num">${n}</b>`,row=(a,b)=>`<div class="fr"><span>${a}</span>${val(b)}</div>`;
  const fxLines=(k,nom)=>fxl.filter(e=>e.kind===k&&nrmA(e.src)===nrmA(nom)).map(e=>`<div class="fxs${fxOn(e,fm)?'':' off'}">Effet : ${esc(fxLabel(e))}${fxQ(e.quand)==='d'?' · démasqué seulement':''}${e.t!=='rap'&&e.txt?' · '+esc(e.txt):''}</div>`).join('');
  const item=(nom,desc,fx)=>`<div class="fi"><b>${esc(nom)}</b>${desc?`<div class="s">${esc(desc)}</div>`:''}${fx||''}</div>`;
  const spl=key=>{const L=specsOf(c).filter(y=>y.cible===key&&!(key==='comp:Culture'&&isLangOf(c,y.nom)));return L.length?`<div class="fsp">${L.map(y=>{const i=specInfo(y.nom);return esc(y.nom)+(i&&i[2]?'*':'');}).join(', ')}</div>`:'';};
  if(!isHum(c))h+=`<div class="formesw"><span>Forme ${fm==='d'?'démasquée':'masquée'}</span><button class="tgb" data-act="forme" data-v="${fm==='d'?'m':'d'}" role="switch" aria-checked="${fm==='d'}" aria-label="Forme démasquée"><span class="tg${fm==='d'?' on':''}"></span></button></div>`; /* UX1 : interrupteur */
  if(tab==='fiche')h+=shIllu(c,fm); /* UX1 : âge dans le bloc « Âge et traits » */
  if(tab==='fiche'){
    const T=traitsOf(c);
    h+=cBlk('trt','Âge et traits',T.length?String(T.length):'',chAgeBlk(c)+(T.length?`<div class="fxl">${T.map(([n,s])=>`<span class="rchip">${esc(n)} <small class="muted">· ${esc(s)}</small></span>`).join('')}</div>`:'')||shNone,canEditC(c)?`<div class="relbtns" style="justify-content:flex-end"><button type="button" class="ibtn sm" data-act="trOpen" data-id="${esc(c.id)}" aria-label="Modifier les traits">${ICON.crayon}</button></div>`:''); /* UX1 ; lot 4 : modifiables ici seulement */
    h+=cBlk('der','Caractéristiques dérivées','',`<div class="dg">`+derived(c,fm).map(([n,v,b,src])=>{const tip=derFormula(c,fm,n);
      const ab=(src||[]).map(y=>{const m=y.match(/^([+−-]?\d+)\s+(.*)$/);return m?m[1]+' '+m[2].slice(0,4)+'.':y;}).join(' ');
      return `<button class="dt" data-act="derTip" data-n="${esc(n)}" title="${esc(tip)}" aria-label="${esc(tip)} : ${v}">${derIco(n)}<b class="num">${v}</b>${ab?`<small>${esc(ab)}</small>`:''}${S.derTip===n?`<span class="dtip" role="tooltip">${esc(tip)}</span>`:''}</button>`;}).join('')+`</div>`);
    h+=cBlk('car','Caractéristiques',fm==='d'?'forme démasquée':'forme masquée',`<div class="fgrid">${CARACS.map(n=>row(esc(n),lv(c,'carac:'+n)+(c.accru===n&&fm==='d'?1:0))).join('')}</div>`);
    h+=cBlk('prof',c.type==='PJ'?'Profils et compétences':'Profils',String((c.profils||[]).length),(c.profils||[]).map(pr=>{let b=`<div class="fr"><b>${esc(profLab(pr.nom,c))}${profMMh(c,pr.nom)}</b><span class="muted">rang ${rankOf(c,pr)}</span></div>`;
      if(c.type==='PJ')b+=(pr.comps||[]).map(y=>row(esc(y.nom),lv(c,'comp:'+y.nom))+spl('comp:'+y.nom)).join('');
      else{b+=spl('prof:'+pr.nom);if(pr.subs&&pr.subs.length)b+=`<div class="fsp">${pr.subs.map(esc).join(', ')}</div>`;}
      return `<div class="pblk">${b}</div>`;}).join('')||shNone);
    if(c.type==='PJ'&&(c.futiles||[]).length)h+=cBlk('fut','Compétences futiles',String(c.futiles.length),c.futiles.map(f=>row(esc(f.nom),lv(c,'fut:'+f.nom))+spl('fut:'+f.nom)).join(''));
    if(c.type==='PJ'){const L=langsOf(c);h+=cBlk('lang','Langues',String(L.length),`<p class="lg7">${L.map(esc).join(' · ')}</p><p class="muted small">Une langue = +1 sur un jet pertinent.</p>`);}
    return h;}
  /* Féerie */
  if(!fee)return h+shNone;
  const own=c.pw||[],pal=own.some(o=>o.i===7)?'Légendaire':own.some(o=>o.i===6)?'Profond':'';
  h+=cBlk('fm','Féerie et Masque',pal?'palier '+pal:'',row('Féerie',lv(c,'feerie'))+row('Masque',lv(c,'masque')));
  let pw='';if(x&&own.length)pw=[...own].sort((a,z)=>a.i-z.i).map(o=>{const p=pwCat(o.id),v=varOf(p,o.v||raceVarAt(x,o.i)),meta=[PW_LAB[o.i]?PW_LAB[o.i].toLowerCase():'',p.type?TYPE_L[p.type]||p.type:''].filter(Boolean).join(' · ');
      const fl=(L,t)=>(L||[]).map(e=>`<div class="fxs${fxOn(e,fm)?'':' off'}">Effet : ${esc(fxLabel(e))}${fxQ(e.quand)==='d'?' · démasqué seulement':''}${v?` <span class="muted">· ${t}</span>`:''}</div>`).join('');
      return `<div class="fi fil">${illThumb('pw',o.id,48)}<div><b>${pwLk(x,o.i,o.id)}</b>${meta?` <span class="muted small">${esc(meta)}</span>`:''}${p.desc?`<div class="s">${esc(p.desc)}</div>`:''}${fl(p.fx,'commun')}${v?fl(v.fx,'sous-type'):''}</div></div>`;}).join('');
  h+=cBlk('pw','Pouvoirs',`${own.length} pouvoir${own.length>1?'s':''} sur 8 possibles`,pw||'<div class="muted small">Aucun pouvoir choisi.</div>');
  if(x){const av=(x.av||[]).filter(e=>e&&e[0]),dv=(x.dv||[]).filter(e=>e&&e[0]);
    h+=cBlk('avdv','Avantages et désavantages',`${av.length} + ${dv.length}`,(av.length?`<div class="fsub">Avantages</div>`+av.map(e=>item(e[0],e[1],fxLines('av',e[0]))).join(''):'')+(dv.length?`<div class="fsub">Désavantages</div>`+dv.map(e=>item(e[0],e[1],fxLines('dv',e[0]))).join(''):'')||shNone);
    const capL=(x.cap||[]).filter(e=>e&&e[0]);
    const cap=capL.map(e=>{const cid=capIdByName(S.capacites||{},e[0]),th=cid?illThumb('cap',cid,48):'',nm=capLk(e);return th?`<div class="fi fil">${th}<div><b>${nm}</b>${e[1]?`<div class="s">${esc(e[1])}</div>`:''}${fxLines('cap',e[0])}</div></div>`:`<div class="fi"><b>${nm}</b>${e[1]?`<div class="s">${esc(e[1])}</div>`:''}${fxLines('cap',e[0])}</div>`;}).join('')+(c.accru?`<div class="fi"><b>${accLk(c.accru)}</b><div class="fxs${fm==='d'?'':' off'}">Effet : ${esc(c.accru)} +1 · démasqué seulement</div></div>`:'')
      +(c.capx&&c.capx.nom?(()=>{const cid=capIdByName(S.capacites||{},c.capx.nom),th=cid?illThumb('cap',cid,48):'',b=`<b>${capLk([c.capx.nom,'',c.capx.v])}</b><div class="s">Choix définitif de la création</div>${fxLines('cap',c.capx.nom)}`;return th?`<div class="fi fil">${th}<div>${b}</div></div>`:`<div class="fi">${b}</div>`;})():''); /* lot C ; 20/12 : vignette comme les capacités de la race */
    h+=cBlk('cap','Capacités naturelles',String(capL.length+(c.accru?1:0)+(c.capx&&c.capx.nom?1:0)),cap||shNone);
    const at=atoutsOf(c).filter(a=>a&&a.nom);
    h+=cBlk('at','Atouts féeriques',String(at.length),at.map(a=>{const d=(x.at||[]).find(e=>e&&nrmA(e[0])===nrmA(a.nom));
      /* lot 4 : sous l'atout « Spécialités typiques », les 2 spécialités de la race (fiche de race, onglet Création) */
      const ty=isTyp(a.nom)?((RACES[c.race]||{}).t||[]).filter(e=>e&&e[0]):null;
      const tyH=ty?`<div class="fsp">${ty.length?ty.map(([sp,cp])=>esc(sp)+(cp?` <span class="muted">(${esc(cp)})</span>`:'')).join(', '):'<span class="muted">2 spécialités à rattacher</span>'}</div>`:'';
      return item(a.nom,d&&d[1],fxLines('at',a.nom)+tyH);}).join('')||shNone);}
  return h;}
/* ---------- Situation ---------- */
const SITU=[['titres','Titres','Titre obtenu en jeu'],['fiefs','Fiefs','Fief'],['familles','Familles','Famille'],['orgs','Organisations','Organisation'],['lieux','Résidence et lieux','Lieu'],['possN','Possessions notables','Possession notable'],['poss','Possessions courantes','Possession']]; /* passe UX (Z2-8) : Activités · Titres et fiefs · Familles · Organisations · Résidence et lieux · Possessions notables · Possessions courantes · Familiers */ /* lot 4 : « lieux » pour les PNJ ; lot 6 : aussi pour les PJ (nature résidence / propriétaire / autre) */
const situOf=c=>c.situ||{};
/* 01/12 : ligne terminée (organisation quittée, possession perdue…) : grisée, « jusqu'au [date du jeu] » */
const situEndCls=e=>e&&e.fin?' end':'';
const situEndH=e=>e&&e.fin?`<span class="d">${esc(ppGd(e.fin)?"jusqu'au "+ppGd(e.fin):'terminé')}</span>`:'';
function situRows(c,k){const E=canEditC(c);return (situOf(c)[k]||[]).map(e=>`<div class="srow${situEndCls(e)}"><span>${k==='lieux'?situLieuH(e):situNm(e)}${k==='orgs'&&e.role?` <span class="muted">· ${esc(e.role)}</span>`:''}${e.note?`<span class="d">${esc(e.note)}</span>`:''}${situEndH(e)}</span>${E?`<button type="button" class="ibtn sm" data-act="situEd" data-k="${k}" data-i="${esc(e.id)}" aria-label="Modifier ${esc(e.nom)}">${ICON.crayon}</button>`:''}</div>`);}
/* 04/12 : activité libre (sans PP), bonus de Fortune compté — situ.acts = [{id, nom, opt:'p'|'s'|'', fort, fd, note, fin}] */
const SITU_ACT=['acts','Activités','Activité'];
function situActRows(c){const E=canEditC(c);return (situOf(c).acts||[]).map(e=>`<div class="srow${situEndCls(e)}"><span><b>${esc(e.nom)}</b>${e.opt?` <span class="muted">· ${PPOPT[e.opt]}</span>`:''}${+e.fort?`<span class="d">Fortune +${esc(String(e.fort))}</span>`:''}${e.note?`<span class="d">${esc(e.note)}</span>`:''}${situEndH(e)}</span>${E?`<button type="button" class="ibtn sm" data-act="situEd" data-k="acts" data-i="${esc(e.id)}" aria-label="Modifier ${esc(e.nom)}">${ICON.crayon}</button>`:''}</div>`);}
/* Fortune d'une activité libre : applique le bonus (borné), renvoie l'écart réellement appliqué */
function situActFort(n,v){n.fortune=n.fortune||{max:15,cur:0};const f=n.fortune.cur||0,x=Math.max(0,Math.min(n.fortune.max||15,f+v));n.fortune.cur=x;return x-f;}
function viewSituation(c){let h='';const E=canEditC(c),add=(k,l)=>E?`<button type="button" class="addl" data-act="situEd" data-k="${k}">+ ${l}</button>`:'';
  if(c.type==='PJ'){const f=lv(c,'fortune'),F=FORTUNE[f];h+=`<div class="fortl"><span>Fortune <b class="num">${f}</b>${F?` · <b>${esc(F[0])}</b>`:''}</span></div>`;} /* UX1 : une ligne */
  const B=[],A=ppSitLines(c,'act').concat(situActRows(c));B.push({e:!A.length,h:cBlk('act','Activités',String(A.length),A.join('')||shNone,add('acts','Activité'),!A.length),l:'Activités',act:E?'data-act="situEd" data-k="acts"':''});
  for(const [k,l,al] of SITU){if(k==='fiefs'&&c.type==='PJ')continue;
    if(k==='titres'&&c.type==='PJ'){const ti=situTitIds(c),TR=ogSitRows(c,'titres'),FL=situOf(c).fiefs||[],FR=situRows(c,'fiefs'),used=new Set();let rows=ppSitLines(c,'titres');
      /* Lot 4 : titre relié à un fief = lien vers la fiche du fief, « Fief : … » dessous (une ligne) */
      TR.forEach((r,i)=>{const J=FL.map((f,j)=>j).filter(j=>FL[j].titre&&FL[j].titre===ti[i]);J.forEach(j=>used.add(j));
        const F0=J.map(j=>FL[j]).find(f=>f.f&&S.fiches[f.f]&&lnkOk({t:'fiche',id:f.f}));
        if(!J.length){rows.push(r);return;}
        let x=F0?r.replace(/<b>([\s\S]*?)<\/b>/,(m,t)=>`<b>${lk({t:'fiche',id:F0.f},unesc(t.replace(/<[^>]*>/g,'')))}</b>`):r;
        const sub=J.map(j=>`<span class="d sfd">Fief : ${FL[j].f&&S.fiches[FL[j].f]?esc(S.fiches[FL[j].f].nom):esc(FL[j].nom)}${E?` <button type="button" class="ibtn sm" data-act="situEd" data-k="fiefs" data-i="${esc(FL[j].id)}" aria-label="Modifier le fief ${esc(FL[j].nom)}">✎</button>`:''}</span>`).join('');
        x=x.replace(/<\/span>(<button[^>]*data-k="titres"[\s\S]*?<\/button>)?<\/div>$/,(m,b)=>sub+'</span>'+(b||'')+'</div>');rows.push(x);});
      const nT=rows.length,FF=[];FL.forEach((f,j)=>{if(!used.has(j))FF.push(FR[j]);}); /* 01/12 : sous-titres « Titres » et « Fiefs » */
      if(FF.length)rows=(nT?[`<div class="fimg">Titres</div>`].concat(rows):[]).concat([`<div class="fimg">Fiefs</div>`],FF);
      const n=nT+FF.length;B.push({e:!n,h:cBlk('titres','Titres et fiefs',n?String(n):'',rows.join('')||shNone,E?`<div class="relbtns">${add('titres','Titre')}${add('fiefs','Fief')}</div>`:'',!n),l:'Titres',act:E?'data-act="situEd" data-k="titres"':''});continue;}
    if(k==='familles'){const R=faSitRows(c).concat(ppSitLines(c,'familles')),PR=prtRows(c),n=R.length+PR.length,body=R.length&&PR.length?[`<div class="fimg">Familles</div>`].concat(R,[`<div class="fimg">Parenté</div>`],PR):R.concat(PR); /* lot Parenté : « Familles et parenté » */
      B.push({e:!n,h:cBlk(k,'Familles et parenté',n?String(n):'',body.join('')||shNone,E?`<div class="relbtns">${add(k,al)}${prtAdd(c)}</div>`:'',!n),k,l:'Familles',act:E?`data-act="situEd" data-k="${k}"`:''});
      if(!n&&E)B.push({e:true,h:'',l:'Parenté',act:`data-act="prtEd" data-c="${esc(c.id)}"`});continue;}
    let rows=k==='orgs'||k==='titres'?ogSitRows(c,k):k==='familles'?faSitRows(c):situRows(c,k); /* lot 5 a : organisations et titres reliés */
    if(k==='titres')rows=ppSitLines(c,'titres').concat(rows);
    if(k==='orgs')rows=rows.concat(ppSitLines(c,'orgs')); /* 04/12 : achats de PP rangés en Organisations */
    if(k==='poss')rows=ppSitLines(c,'poss').concat(situObjRows(c,false),rows); /* lot 6 : objets dont il est détenteur ; 29/11 : Courants (ou sans catégorie) ici */
    if(k==='possN')rows=ppSitLines(c,'possN').concat(situObjRows(c,true),rows); /* 30/11 : possessions de PP notables */
    if(k==='lieux')rows=rows.concat(ppLieuRows(c)); /* 30/11 : achats de PP reliés à un lieu */ /* 29/11 : objets Remarquables en Possessions notables */
    B.push({e:!rows.length,h:cBlk(k,l,String(rows.length),rows.join('')||shNone,add(k,al),!rows.length),k,l:l,act:E?`data-act="situEd" data-k="${k}"`:''});
    if(k==='poss'&&typeof fmRows==='function'){const R=fmRows('c',c);B.push({e:!R.length,h:cBlk('fam','Familiers',String(R.length),R.join('')||shNone,fmAdd('c',c),!R.length),l:'Familiers',act:fmCan('c',c)?`data-act="fmEd" data-o="c" data-oid="${esc(c.id)}"`:''});}} /* lot 7 : familiers */
  return h+situFill(B);}
/* Passe UX (Z2-14) : blocs remplis seulement ; blocs vides regroupés en une ligne « Ajouter : … » en bas de l'onglet (chaque nom ouvre la saisie) */
function situFill(B){const F=B.filter(x=>!x.e).map(x=>x.h).join(''),V=B.filter(x=>x.e&&x.act);
  return F+(V.length?`<div class="addline"><span class="muted small">Ajouter :</span> ${V.map(x=>`<button type="button" class="lnk" ${x.act}>${esc(x.l==='Titres et fiefs'?'Titres':x.l)}</button>`).join('<span class="muted"> · </span>')}</div>`:'');}
/* UX1 : identifiants des titres, dans l'ordre d'ogSitRows(c,'titres') */
const unesc=t=>String(t).replace(/&#39;/g,"'").replace(/&quot;/g,'"').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
/* Lot 4 : libellé d'un titre (Situation › Titres et fiefs), pour la fiche du fief */
function situTitreLib(c,tid){const ti=situTitIds(c),i=ti.indexOf(tid);if(i<0)return '';const r=ogSitRows(c,'titres')[i]||'',m=/<b>([\s\S]*?)<\/b>([^<]*)/.exec(r);
  return m?unesc((m[1]+m[2]).replace(/<[^>]*>/g,'')).replace(/\s+/g,' ').trim():'';}
function situTitIds(c){const T=ogTitles(c).filter(x=>!x.t.pp),ids=new Set(T.map(x=>x.t.id));return T.map(x=>x.t.id).concat(((c.situ||{}).titres||[]).filter(e=>!ids.has(e.id)).map(e=>e.id));}
function situTitOpts(c){const T=ogTitles(c).filter(x=>!x.t.pp),ids=new Set(T.map(x=>x.t.id));return T.map(x=>[x.t.id,ogRL(x.r,c)]).concat(((c.situ||{}).titres||[]).filter(e=>!ids.has(e.id)).map(e=>[e.id,e.nom]));}
/* ---------- Relations v2 (23/11/2026) : Contacts · Alliés · Ennemis · Autres jauges ----------
   Contacts / Alliés / Ennemis = PNJ de la liste (rang repris de sa fiche) ; contacts achetés en PP et contacts de groupe en texte ;
   jauge en cours affichée dans la section visée ; jauge pleine → « Valider ». Aucun coût ni gain d'XP / PP. */
const REL_NIV={ennemi:'Ennemi',neutre:'Neutre',contact:'Contact',allie:'Allié'};
const REL_OBJ={contact:['neutre','contact','vers contact','Contact'],allie:['contact','allie','vers allié','Allié']};
const relP=()=>S.relp||{};
const relTaille=(rang,obj)=>{const v=((relP().taille||{})[rang]||{})[obj];return v>0?+v:null;};
const relDiff=(rang,obj)=>{const v=((relP().diff||{})[rang]||{})[obj];return v===''||v==null?null:+v;};
const relRang=r=>{const p=r.pnj&&S.chars[r.pnj];return p?rangOf(p):(r.rang||'');};
const relPnjs=c=>Object.values(S.chars).filter(p=>p.type==='PNJ'&&vis(p)&&p.id!==c.id).sort((a,z)=>(a.court||'').localeCompare(z.court||''));
/* Correctif 26/11/2026 : contacts reliés aux PNJ (rattachement par nom, création du PNJ à la volée) */
function ctcMatch(nom){const n=nrm(nom);if(!n)return [];return Object.values(S.chars).filter(p=>p.type==='PNJ'&&[p.nom,p.court,p.surnom].some(v=>v&&nrm(v)===n));}
function ctcPnjOf(x){if(x.pnj&&S.chars[x.pnj])return x.pnj;if(x.noPnj)return null;const m=ctcMatch(x.prec);return m.length===1?m[0].id:null;}
function ctcNewPnj(nom){const nc=pnMake({nom:nom.trim(),race:HUMAIN,rang:pnjRangs()[0]||'Larbin',vis:'rev'});saveChar(nc);return nc;}
/* élément de PP « contact » : relié au PNJ du même nom, sinon fiche créée (nom seul) */
function ctcLinkX(x){if(!x||x.rub!=='C'||!(x.prec||'').trim()||x.pnj)return;const m=ctcMatch(x.prec);if(m.length===1)x.pnj=m[0].id;else if(!m.length)x.pnj=ctcNewPnj(x.prec).id;}
const pnjPickF=(f,pn,lab)=>`<div class="field"><label for="dk-pnj">${lab||'PNJ (liste de l\'appli)'}</label><select id="dk-pnj" data-dk="pnj"><option value="">— choisir —</option>${pn.map(x=>`<option value="${esc(x.id)}"${f.pnj===x.id?' selected':''}>${esc(x.court||x.nom)}</option>`).join('')}<option value="__new"${f.pnj==='__new'?' selected':''}>+ Créer un nouveau PNJ</option></select></div>${f.pnj==='__new'?fld('nnom','Nom du nouveau PNJ',f.nnom)+'<div class="muted small">Fiche créée avec le nom seul (Humain, rang '+esc(pnjRangs()[0]||'Larbin')+', révélée), à compléter ensuite.</div>':''}`;
/* Correctif 30/11/2026 : un PNJ = un seul statut. Statut posé en jeu (c.rel : contact, allie, ennemi, aucun) > féal (allié) > contact acheté en PP.
   Une entrée « neutre » ne porte que des jauges et ne fixe pas le statut. Repères PP / Féal gardés sur la ligne affichée. */
const REL_SET=['contact','allie','ennemi','aucun'];
/* 30/11/2026 : mention majeur / mineur à côté du nom du profil (PJ, c.traits.maj.p / min.p) */
const profMM=(c,p)=>{const t=c&&c.type==='PJ'&&c.traits||{};return t.maj&&t.maj.p===p?'majeur':t.min&&t.min.p===p?'mineur':'';};
const profMMh=(c,p)=>{const m=profMM(c,p);return m?` <small class="pmm">${m}</small>`:'';};
function relsOf(c){const R=(c.rel||[]).filter(r=>r.pnj||r.grp||r.lib).map(r=>({...r})); /* 01/12 : lib = contact sans fiche PNJ */
  const ov=p=>R.find(r=>r.pnj===p&&REL_SET.includes(r.niv)),fe=Object.values(S.chars).filter(f=>f.pj===c.id&&vis(f)),line=p=>R.find(r=>r.pnj===p&&r.niv!=='neutre');
  for(const f of fe){const o=ov(f.id);if(o)o.fealA=true;else R.push({id:'feal:'+f.id,pnj:f.id,virt:true,niv:'allie',src:'feal'});}
  for(const a of ppBought(c).filter(a=>a.ppel.rub==='C')){const pid=ctcPnjOf(a.ppel),l=pid&&line(pid);
    if(l){l.ppA=true;if(!l.aid)l.aid=a.id;continue;}
    R.push({id:'pp:'+a.id,aid:a.id,virt:true,...(pid?{pnj:pid}:{}),nom:a.ppel.prec||a.ppel.nom,niv:'contact',src:'pp',note:pid?[a.ppel.nom,ppBits({...a.ppel,prec:''})].filter(Boolean).join(' · '):ppBits(a.ppel)});}
  return R;}
/* statut actuel d'un PNJ pour un PJ (aucun si non lié) */
const relStat=(c,pid)=>{const l=relsOf(c).find(r=>r.pnj===pid&&r.niv!=='neutre');return l?l.niv:'aucun';};
/* statut sans ce qui a été posé en jeu (féal, PP) */
const relBase=(c,pid)=>Object.values(S.chars).some(f=>f.pj===c.id&&f.id===pid)?'allie':ppBought(c).some(a=>a.ppel.rub==='C'&&ctcPnjOf(a.ppel)===pid)?'contact':'aucun';
const REL_RK={aucun:0,neutre:0,contact:1,allie:2,ennemi:-1};
const relNext=st=>st==='aucun'||st==='neutre'?'contact':st==='contact'?'allie':null;
/* jauges fermées par un changement de statut (avertissement) */
const relJLost=(c,pid,niv)=>(c.rel||[]).filter(r=>r.pnj===pid).flatMap(r=>(r.jauges||[]).filter(j=>!j.done&&REL_RK[j.obj]!==REL_RK[niv==='ennemi'?'_':niv]+1));
/* lignes « PJ liés » d'un PNJ : une par PJ */
function relPjLines(pid){return pjIds().map(i=>S.chars[i]).filter(Boolean).flatMap(pj=>relsOf(pj).filter(r=>r.pnj===pid&&r.niv!=='aucun'&&(r.niv!=='neutre'||(r.jauges||[]).length)).map(r=>({pj,r})));}
/* lot 5 a : organisation commune comparée par fiche (sinon par nom), titres compris */
const relOrgName=(c,r)=>{const p=r.pnj&&S.chars[r.pnj];return p?ogCommon(c,p):'';};
function relOrgBonus(c,r){return 0;} /* passe UX (Z2-6, 01/12/2026) : bonus « même organisation » supprimé */
const relName=r=>{const p=r.pnj&&S.chars[r.pnj];return p&&vis(p)?lk({t:'perso',id:p.id},p.court||p.nom):`<b>${esc(r.nom||(p&&(p.court||p.nom))||'?')}</b>`;};
const pbar=(f,n)=>`<span class="pbar" role="img" aria-label="${f} succès sur ${n}"><i style="width:${n?Math.min(100,Math.round(100*f/n)):0}%"></i></span>`;
/* Passe UX (D1, 01/12/2026) : fermer une jauge = confirmation en ligne (plus de confirm()) ; S.jgDel = id de la jauge à confirmer */
function jgDelBtn(act,id,jid,lab,cls,msg){if(S.jgDel===jid)return `<div class="delconf jgdc"><div>${msg}</div><div class="acts"><button type="button" class="btn sm" data-act="${act}" data-id="${esc(id||'')}" data-j="${esc(jid)}" data-no="1">Annuler</button><button type="button" class="btn danger sm" data-act="${act}" data-id="${esc(id||'')}" data-j="${esc(jid)}" data-ok="1">Confirmer</button></div></div>`;
  return `<button type="button" class="${cls}" data-act="${act}" data-id="${esc(id||'')}" data-j="${esc(jid)}">${lab}</button>`;}
/* Renvoie true si l'action doit s'arrêter (demande ou annulation) */
function jgDelGate(d){if(d.no){S.jgDel=null;render();return true;}if(!d.ok){S.jgDel=d.j;render();return true;}S.jgDel=null;return false;}
function jaugeBox(c,E,j,head,acts){const full=(j.cases||0)>=j.taille;
  return `<div class="pend${j.done?' done':''}">${head}<div class="pbw">${pbar(j.cases||0,j.taille)}<small>${j.cases||0} / ${j.taille}${j.diffShow!=null?` · difficulté ${j.diffShow}`:''}</small></div>${j.done?'<div class="muted small">Jauge terminée.</div>':''}
    ${E&&!j.done?(full?`<div class="relbtns"><button type="button" class="btn pri sm" data-act="${acts.val}" data-id="${esc(acts.id||'')}" data-j="${esc(j.id)}">Valider${acts.valLab?' : '+acts.valLab:''}</button></div>`
      :`<div class="relbtns sx"><label class="small" for="rs-${esc(j.id)}">Succès</label><input id="rs-${esc(j.id)}" class="sxi" type="number" min="0" inputmode="numeric" data-rs="${esc(j.id)}" placeholder="0"><button type="button" class="btn pri sm" data-act="${acts.add}" data-id="${esc(acts.id||'')}" data-j="${esc(j.id)}">Ajouter</button>${acts.del?jgDelBtn(acts.del,acts.id,j.id,'Fermer la jauge','btn ghost sm jclose','<b>Fermer cette jauge sans la valider ?</b>'):''}</div>`)
      :E&&j.done&&acts.del?`<div class="relbtns">${jgDelBtn(acts.del,acts.id,j.id,'Retirer','btn ghost sm','<b>Retirer cette jauge ?</b>')}</div>`:''}</div>`;}
/* ---------- Relations v3 (30/11/2026) : portraits, une ligne = un bouton, jauge sur la ligne du PNJ, filtres ----------
   Ligne : touchée → fenêtre « Relation avec un PNJ » (relMg) ; contact de groupe → relGrp ; contact PP non relié → relPP.
   Jauge : barre + « + » → fenêtre « Ajouter des succès » (relJ). Téléphone : une carte par section ; ≥ 900 px : tuiles,
   Contacts à gauche (2 colonnes), Alliés et Ennemis à droite. Filtre Tous / Intérêt / Contacts / Alliés / Ennemis (S.relF). */
/* 30/11/2026 : section « Personnes d'intérêt » (neutres avec jauge vers Contact) en tête ; filtre « Intérêt » */
const REL_SECS=[['neutre','Personnes d\'intérêt','Intérêt'],['contact','Contacts'],['allie','Alliés'],['ennemi','Ennemis']];
const relIni=n=>String(n||'?').split(/[\s'’-]+/).filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase();
function relAvatar(r){const p=r.pnj&&S.chars[r.pnj],u=p&&portrait(p);
  if(r.grp)return `<span class="rv3av grp" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="9" cy="8" r="3.2"/><circle cx="17" cy="9" r="2.6"/><path d="M3 19c.8-3.3 3.3-5 6-5s5.2 1.7 6 5M15 14.2c2.6-.3 4.8 1.2 5.6 4.3"/></svg></span>`;
  return u?`<img class="rv3av" src="${esc(u)}" alt="" loading="lazy">`:`<span class="rv3av ini" aria-hidden="true">${esc(relIni(r.nom||(p&&(p.court||p.nom))))}</span>`;}
/* jauges ouvertes d'un PNJ (toutes ses entrées) */
const relJOf=(c,pid)=>(c.rel||[]).filter(r=>r.pnj===pid).flatMap(r=>(r.jauges||[]).filter(j=>!j.done).map(j=>({...j,rid:r.id})));
/* 01/12 : fiche liée à un contact de groupe ou à un contact sans fiche PNJ (Bestiaire, organisation, famille, lieu) */
const REL_FG=['bete','org','famille','lieu'];
const relFiche=r=>{const f=r.fiche&&S.fiches&&S.fiches[r.fiche];return f&&fiSee(f)?f:null;};
function relRow(c,r,E){if(r.pnj&&!S.chars[r.pnj]&&r.src!=='pp'&&!r.grp)r={...r,lib:true}; /* 01/12 : PNJ relié supprimé → contact sans fiche */
  const p0=r.pnj&&S.chars[r.pnj],p=p0&&vis(p0)?p0:null,nom=r.grp||r.lib?(r.nom||'?'):p0?(p0.court||p0.nom):(r.nom||'?'),rk=r.grp||r.lib?'':relRang(r),fz=relFiche(r);
  const sub=r.grp||r.lib?[r.grp?'Contact de groupe':'',fz&&nrm(fz.nom)!==nrm(r.nom||'')?fz.nom:'',r.note].filter(Boolean).join(' · '):p?[p.race,(p.por&&p.por.occ)||relOrgName(c,r)].filter(Boolean).join(' · '):(r.note||'');
  const chips=[r.src==='pp'&&!p0? /* passe UX (Z2-5) : pastilles « PP » et « Féal » retirées */'<span class="rv3ch at">à rattacher</span>':'',''].join('');
  const act=r.grp||r.lib?`data-act="relGrp" data-id="${esc(r.id)}"`:p?`data-act="relMg" data-pnj="${esc(p.id)}"`:r.src==='pp'&&!p0?`data-act="relPP" data-id="${esc(r.aid)}"`:'';
  const J=p?relJOf(c,p.id):[],bo=p?relOrgBonus(c,r):0;
  const jh=J.map(j=>{const d=j.diff!=null&&j.diff!==''?+j.diff:relDiff(relRang(r),j.obj),ds=d!=null?d-bo:null,f=j.cases||0,full=f>=j.taille;
    return `<div class="rv3j"><div class="rv3jb"><div class="rv3jt"><span>→ ${esc(REL_OBJ[j.obj][3])}</span><span class="num">${f} / ${j.taille}${ds!=null?' · diff. '+ds:''}</span></div>${pbar(f,j.taille)}</div>${E?`<button type="button" class="rv3jp${full?' ok':''}" data-act="relJ" data-id="${esc(j.rid)}" data-j="${esc(j.id)}" aria-label="${full?'Valider la jauge de ':'Ajouter des succès à la jauge de '}${esc(nom)}">${full?'✓':'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>'}</button>`:''}</div>`;}).join('');
  const inner=`${relAvatar({...r,nom,pnj:p?p.id:null})}<span class="rv3tx"><span class="rv3n">${esc(nom)}</span>${sub?`<span class="rv3s">${esc(sub)}</span>`:''}</span><span class="rv3rt">${rk?`<span class="rv3rk">${esc(rk)}</span>`:''}${chips?`<span class="rv3chs">${chips}</span>`:''}</span>`;
  return `<div class="rv3row ${r.niv}">${E&&act?`<button type="button" class="rv3b" ${act} aria-label="Relation avec ${esc(nom)}">${inner}</button>`:p&&vis(p)?`<button type="button" class="rv3b" data-act="lnk" data-t="perso" data-id="${esc(p.id)}" aria-label="Fiche de ${esc(nom)}">${inner}</button>`:`<div class="rv3b">${inner}</div>`}${jh}</div>`;}
function viewRelations(c){const R=relsOf(c),E=canEditC(c);if(!S.relF){try{S.relF=localStorage.getItem('xp.relF')||'all';}catch(e){S.relF='all';}}const F=S.relF;let h='';
  /* lignes : statut effectif ; un PNJ avec seulement une jauge (neutre) va dans Contacts « en cours » */
  const seen=new Set(R.filter(r=>r.pnj&&r.niv!=='neutre').map(r=>r.pnj)),L={neutre:[],contact:[],allie:[],ennemi:[]};
  for(const r of R){if(r.niv==='neutre'){if(!r.pnj||seen.has(r.pnj)||!relJOf(c,r.pnj).length)continue;seen.add(r.pnj);L.neutre.push(r);continue;}if(L[r.niv])L[r.niv].push(r);}
  const nm=r=>{const p=r.pnj&&S.chars[r.pnj];return p?(p.court||p.nom):(r.nom||'');};
  const hasJ=r=>r.pnj&&relJOf(c,r.pnj).length?1:0;
  for(const k in L)L[k].sort((a,b)=>(a.grp?2:0)-(b.grp?2:0)||(k==='contact'?hasJ(a)-hasJ(b):0)||nm(a).localeCompare(nm(b),'fr')); /* contacts : jauge vers Allié en fin, contacts de groupe tout à la fin */
  const nJ=L.contact.concat(L.allie).filter(r=>r.pnj&&relJOf(c,r.pnj).length).length;
  h+=`<div class="rv3bar"><div class="rv3f" role="group" aria-label="Filtrer les relations">${[['all','Tous'],...REL_SECS].map(([k,t,f])=>`<button type="button" data-act="relF" data-k="${k}" aria-pressed="${F===k}">${f||t}<span class="rv3cnt"> ${k==='all'?L.neutre.length+L.contact.length+L.allie.length+L.ennemi.length:L[k].length}</span></button>`).join('')}</div>`
    +`<span class="rv3sp"></span>${E?`<button type="button" class="rv3add only-pc" data-act="relGrp">+ Contact de groupe</button><button type="button" class="rv3add pri" data-act="relMg" aria-label="Ajouter une relation"><span class="only-pc">+ Relation</span><svg class="only-ph" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>`:''}<button type="button" class="rv3q only-pc" data-act="xpHelp" data-k="rel" aria-label="Aide sur les jauges">?</button></div>`;
  if((S.xpHelp||{}).rel)h+=`<div class="qtip2">Toucher une relation ouvre sa fenêtre : statut, note, jauge. Jauge : après un jet fait à la table, « + » puis le nombre de succès ; pleine → « Valider ». Aucun coût en XP ni en PP.</div>`;
  const sec=k=>{const T=REL_SECS.find(x=>x[0]===k)[1],X=L[k];if(!X.length&&F!==k)return '';
    return `<section class="rv3sec"><div class="rv3hd"><h2>${T}</h2><span class="muted small">${X.length}${k==='contact'&&nJ?' · '+nJ+' jauge'+(nJ>1?'s':'')+' en cours':''}</span><span class="rv3ln"></span></div>${X.length?`<div class="rv3list ${k}">${X.map(r=>relRow(c,r,E)).join('')}</div>`:'<div class="muted small">Aucun.</div>'}</section>`;};
  const left=(F==='all'||F==='neutre'?sec('neutre'):'')+(F==='all'||F==='contact'?sec('contact'):''),right=(F==='all'||F==='allie'?sec('allie'):'')+(F==='all'||F==='ennemi'?sec('ennemi'):'');
  h+=`<div class="rv3cols${left&&right?' two':''}">${left?`<div class="rv3l">${left}</div>`:''}${right?`<div class="rv3r">${right}</div>`:''}</div>`;
  if(!R.length&&E)h+='<div class="muted small" style="margin:8px 2px">Aucune relation : « + » pour en ajouter une.</div>';
  const O=c.jauges||[],QJ=jrRelJauges(c),nO=O.length+QJ.length; /* lot 2 : jauges de recherche des quêtes ; bloc masqué s'il est vide */
  if(nO)h+=cBlk('rel-autres','Autres jauges',String(nO),QJ.join('')+O.map(j=>jaugeBox(c,E,{...j,diffShow:j.diff!==''&&j.diff!=null?+j.diff:null},`<div class="relh"><span><b>${esc(j.nom)}</b></span></div>`,{add:'relOAdd',del:'relODel',val:'relOVal'})).join(''),E?`<div class="relbtns"><button type="button" class="addl" data-act="relOJ">+ Autre jauge</button></div>`:'',false);
  return h;}
/* ---------- Journaux : remplacés au lot 2 par l'onglet Chronique (fiches.js, jrView) ---------- */
/* ---------- Fenêtres et actions des onglets Relations et Situation ---------- */
const SH_DLG=new Set(['situEd','relEd','relNew','relGrp','relOJ','relPP','relMg','relJ']);
const dlgHead=(t,sub)=>`<div class="sheet-bg" data-act="closeSheet"></div><div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(t)}"><div class="in"><div class="shd"><h2 style="margin:0">${esc(t)}</h2><button class="x" data-act="closeSheet" aria-label="Fermer">✕</button></div>${sub?`<div class="muted small" style="margin-bottom:8px">${sub}</div>`:''}`;
const fld=(k,l,v,ta)=>`<div class="field"><label for="dk-${k}">${l}</label>${ta?`<textarea id="dk-${k}" rows="${ta}" data-dk="${k}">${esc(v||'')}</textarea>`:`<input id="dk-${k}" type="${['taille','n','diff','fort'].includes(k)?'number':'text'}"${['taille','n','diff','fort'].includes(k)?' min="0" inputmode="numeric"':''} data-dk="${k}" value="${esc(v==null?'':v)}">`}</div>`;
const segF=(k,v,opts,l)=>`<div class="field"><label>${l}</label><div class="seg" role="group" aria-label="${esc(l)}">${opts.map(([o,t])=>`<button type="button" data-act="dlgSet" data-k="${k}" data-v="${o}" aria-pressed="${v===o}">${t}</button>`).join('')}</div></div>`;
const dlgFoot=(del,ok)=>`${S.dlg&&S.dlg.err?`<div class="bad small" role="alert">${esc(S.dlg.err)}</div>`:''}<div class="actions" style="margin-top:12px">${del?`<button class="btn ghost" data-act="${del}" style="margin-right:auto">${S.dlg&&S.dlg.conf?'Confirmer le retrait':'Retirer'}</button>`:''}<button class="btn ghost" data-act="closeSheet">Annuler</button><button class="btn pri" data-act="${ok}">Enregistrer</button></div></div></div>`;
function shDlgSheet(g){const c=S.chars[g.cid];if(!c)return null;const f=g.f;
  if(g.kind==='situEd'){const L=SITU.find(s=>s[0]===g.k)||SITU_ACT;return dlgHead((g.i?'Modifier : ':'Ajouter : ')+L[2].toLowerCase(),esc(c.court))+(situFk[g.k]?sfField(g):fld('nom','Nom',f.nom))+(g.k==='acts'?segF('opt',f.opt||'',[['p','Principale'],['s','Secondaire'],['','Sans précision']],'Activité')+fld('fort','Bonus de Fortune <span class="muted small">(facultatif, ajouté à la Fortune)</span>',f.fort):'')+(g.k==='orgs'?fld('role','Rôle dans l\'organisation',f.role):'')+(g.k==='fiefs'?`<div class="field"><label for="dk-titre">Titre</label><select id="dk-titre" data-dk="titre"><option value="">— sans titre —</option>${situTitOpts(c).map(([id,n])=>`<option value="${esc(id)}"${f.titre===id?' selected':''}>${esc(n)}</option>`).join('')}</select><div class="muted small" style="margin-top:4px">Titre absent de la liste : ajoute-le d'abord (« + Titre »).</div></div>`:'')+(g.k==='lieux'?situNatField(f.nats||[],f.natx||'','situNatT','data-dk="natx"'):'')+fld('note','Note',f.note,2)+(g.i?`<div class="relbtns">${f.fin?`<button type="button" class="btn ghost" data-act="situUnend">Reprendre (annuler la fin)</button>`:`<button type="button" class="btn ghost" data-act="situEnd">Terminer / retirer (quitté, perdu…)</button>`}</div><div class="muted small">Terminer garde la ligne, grisée, « jusqu'au [date du jeu] » ; « Retirer » efface une erreur de saisie.</div>`:'')+dlgFoot(g.i?'situDel':'','situSave');}
  if(g.kind==='relPP'){const a=(c.achats||[]).find(x=>x.id===g.aid);if(!a||!a.ppel)return null;const cur=ctcPnjOf(a.ppel);
    return dlgHead('Contact acheté en PP',esc(c.court)+' · '+esc(a.ppel.nom)+(a.ppel.prec?' : '+esc(a.ppel.prec):''))+pnjPickF(f,relPnjs(c),'PNJ relié')
      +`${g.err?`<div class="bad small" role="alert">${esc(g.err)}</div>`:''}${cur||f.pnj==='__new'?'':`<div class="relbtns"><button type="button" class="btn" data-act="relPPNew">+ Créer la fiche PNJ${a.ppel.prec?' « '+esc(a.ppel.prec)+' »':''}</button></div>`}<div class="actions" style="margin-top:12px">${cur?'<button class="btn ghost" data-act="relPPDet" style="margin-right:auto">Détacher</button>':''}<button class="btn ghost" data-act="closeSheet">Annuler</button><button class="btn pri" data-act="relPPSave">Enregistrer</button></div></div></div>`;}
  if(g.kind==='relNew'){const pn=relPnjs(c).filter(p=>!(c.rel||[]).some(r=>r.pnj===p.id&&r.niv===g.niv)),nw=f.pnj==='__new',p=!nw&&f.pnj&&S.chars[f.pnj],rk=p?rangOf(p):nw?(pnjRangs()[0]||'Larbin'):'',obj=REL_OBJ[g.niv]?g.niv:null;
    const miss=obj&&(p||nw)&&(relTaille(rk,obj)==null||relDiff(rk,obj)==null);
    return dlgHead('Ajouter : '+REL_NIV[g.niv].toLowerCase(),esc(c.court))+``+pnjPickF(f,pn)
      +(p?`<div class="field"><label>Rang (repris de sa fiche)</label><div class="inp ro">${esc(rk||'—')}</div></div>`:'')+fld('note','Note',f.note,2)
      +(obj&&(p||nw)?(miss?`<div class="muted small">Jauge ${REL_OBJ[obj][3].toLowerCase()} pour le rang ${esc(rk)} pas encore réglée dans les Paramètres : saisis-la pour ouvrir une jauge.</div><div style="display:flex;gap:8px"><div style="flex:1">${fld('taille','Jauge (cases)',f.taille)}</div><div style="flex:1">${fld('diff','Difficulté',f.diff)}</div></div>`:`<div class="muted small">Ouvrir une jauge : ${relTaille(rk,obj)} cases, difficulté ${relDiff(rk,obj)} (Paramètres, ${esc(rk)} · ${REL_OBJ[obj][3]}).</div>`):'')
      +`${g.err?`<div class="bad small" role="alert">${esc(g.err)}</div>`:''}<div class="actions" style="margin-top:12px"><button class="btn ghost" data-act="closeSheet">Annuler</button>${obj?`<button class="btn" data-act="relNewJ">Ouvrir une jauge</button>`:''}<button class="btn pri" data-act="relNewSave">Enregistrer</button></div></div></div>`;}
  if(g.kind==='relJ'){const r=(c.rel||[]).find(x=>x.id===g.rid),j=r&&(r.jauges||[]).find(x=>x.id===g.jid);if(!j)return null;const p=S.chars[r.pnj],nom=p?(p.court||p.nom):(r.nom||'?');
    const f=j.cases||0,n=Math.max(0,parseInt(g.f.n,10)||0),after=Math.min(j.taille,f+n),full=f>=j.taille,cur=relStat(c,r.pnj),d=j.diff!=null&&j.diff!==''?+j.diff:relDiff(relRang(r),j.obj),bo=relOrgBonus(c,r),ds=d!=null?d-bo:null;
    const pc=x=>Math.round(1000*x/j.taille)/10;
    return `<div class="sheet-bg" data-act="closeSheet"></div><div class="sheet" role="dialog" aria-modal="true" aria-label="Jauge de ${esc(nom)}"><div class="in rv3js">`
      +`<div class="rv3jh">${relAvatar({...r,nom})}<div style="flex:1;min-width:0"><div class="rv3n">${esc(nom)}</div><div class="muted small">${cur==='aucun'?'Aucun lien':esc(REL_NIV[cur]||'')} · jauge vers ${esc(REL_OBJ[j.obj][3])}</div></div><button class="x" data-act="closeSheet" aria-label="Fermer">✕</button></div>`
      +`<div><div class="rv3jbig"><span class="num"><b>${full?f:after}</b> / ${j.taille}</span>${ds!=null?`<span class="muted small">difficulté ${ds}${bo?' (dont même organisation −'+bo+')':''}</span>`:''}</div>`
      +`<div class="rv3jbar" role="img" aria-label="${f} succès sur ${j.taille}${n&&!full?', '+n+' à ajouter':''}"><i style="width:${pc(f)}%"></i>${n&&!full?`<i class="add" style="width:${pc(after-f)}%"></i>`:''}</div>`
      +`<div class="muted small" style="margin-top:6px">${full?'Jauge pleine.':after>=j.taille?'Avec '+n+' succès : jauge pleine, '+esc(nom)+' pourra devenir '+esc(REL_OBJ[j.obj][3].toLowerCase())+'.':n?'Avec '+n+' succès : '+after+' / '+j.taille+' — encore '+(j.taille-after)+'.':'Encore '+(j.taille-f)+' succès.'}</div></div>`
      +(full?`<button type="button" class="btn pri rv3big" data-act="relVal" data-id="${esc(r.id)}" data-j="${esc(j.id)}">Valider : devient ${esc(REL_OBJ[j.obj][3].toLowerCase())}</button>`
        :`<div class="field" style="margin:0"><label for="rv3n">Succès obtenus au jet</label><div class="rv3st"><button type="button" data-act="relJN" data-v="-1" aria-label="Un succès de moins">−</button><input id="rv3n" type="number" min="0" inputmode="numeric" data-dk="n" value="${n||''}" placeholder="0"><button type="button" data-act="relJN" data-v="1" aria-label="Un succès de plus">+</button></div></div>`
        +`<button type="button" class="btn pri rv3big" data-act="relJAdd">${n?'Ajouter '+n+' succès':'Ajouter les succès'}</button>`)
      +`<div class="rv3jl">${p?`<button type="button" class="addl" data-act="relMg" data-pnj="${esc(p.id)}">Relation et note</button>`:'<span></span>'}${jgDelBtn('relJDel',r.id,j.id,'Fermer la jauge','addl','<b>Fermer cette jauge sans changer la relation ?</b>')}</div></div></div>`;}
  if(g.kind==='relMg'){const nw=f.pnj==='__new',p=!nw&&f.pnj&&S.chars[f.pnj],cur=p?relStat(c,p.id):'aucun',rk=p?rangOf(p):nw?(pnjRangs()[0]||'Larbin'):'',nx=relNext(cur),base=p?relBase(c,p.id):'aucun';
    const ppL=p&&relsOf(c).find(r=>r.pnj===p.id&&r.aid),ppAid=ppL?ppL.aid:'',lost=p?relJLost(c,p.id,f.niv):[],missT=nx&&(p||nw)&&(relTaille(rk,nx)==null||relDiff(rk,nx)==null),openJ=p&&(c.rel||[]).some(r=>r.pnj===p.id&&(r.jauges||[]).some(j=>j.obj===nx));
    return dlgHead('Relation avec un PNJ',esc(c.court))+pnjPickF(f,relPnjs(c))
      +(p?`<div class="field"><label>Rang (repris de sa fiche) · statut actuel</label><div class="inp ro">${esc(rk||'—')} · ${cur==='aucun'?'aucun lien':esc(REL_NIV[cur])}${base!=='aucun'?' ('+(base==='allie'?'féal':'acheté en PP')+')':''}</div></div>`:'')
      +segF('niv',f.niv,[['contact','Contact'],['allie','Allié'],['ennemi','Ennemi'],['aucun','Aucun']],'Statut')
      +(f.niv==='aucun'&&base!=='aucun'?`<div class="muted small">Retiré de l'onglet, sans annuler ${base==='allie'?'le féal':'l\'achat en PP'}.</div>`:'')
      +(lost.length?`<div class="bad small" role="alert">⚠ ${lost.map(j=>'La jauge '+REL_OBJ[j.obj][2]+' ('+(j.cases||0)+' / '+j.taille+')').join(', ')} sera fermée.</div>`:'')
      +fld('note','Note',f.note,2)
      +(nx&&(p||nw)&&!openJ?(missT?`<div class="muted small">Jauge ${REL_OBJ[nx][3].toLowerCase()} pour le rang ${esc(rk)} pas encore réglée dans les Paramètres : saisis-la pour ouvrir une jauge.</div><div style="display:flex;gap:8px"><div style="flex:1">${fld('taille','Jauge (cases)',f.taille)}</div><div style="flex:1">${fld('diff','Difficulté',f.diff)}</div></div>`:`<div class="muted small">Ouvrir une jauge ${REL_OBJ[nx][2]} : ${relTaille(rk,nx)} cases, difficulté ${relDiff(rk,nx)} (Paramètres, ${esc(rk)} · ${REL_OBJ[nx][3]}).</div>`):'')
      +(openJ?`<div class="muted small">Jauge ${REL_OBJ[nx][2]} déjà ouverte.</div>`:'')
      +`${g.err?`<div class="bad small" role="alert">${esc(g.err)}</div>`:''}<div class="relbtns" style="margin-top:6px">${p&&vis(p)?`<button type="button" class="addl" data-act="lnk" data-t="perso" data-id="${esc(p.id)}">Fiche de ${esc(p.court||p.nom)}</button>`:''}${!p&&!nw?'<button type="button" class="addl" data-act="relGrp">+ Contact de groupe</button><button type="button" class="addl" data-act="relOJ">+ Autre jauge</button>':''}</div><div class="actions" style="margin-top:12px">${ppAid?`<button class="btn ghost" data-act="relPP" data-id="${esc(ppAid)}" style="margin-right:auto">Achat PP : PNJ relié</button>`:''}<button class="btn ghost" data-act="closeSheet">Annuler</button>${nx&&(p||nw)&&!openJ?`<button class="btn" data-act="relMgJ">Ouvrir une jauge ${REL_OBJ[nx][2]}</button>`:''}<button class="btn pri" data-act="relMgSave">${lost.length?'Enregistrer et fermer la jauge':'Enregistrer'}</button></div></div></div>`;}
  if(g.kind==='relEd'){const r=(c.rel||[]).find(x=>x.id===g.id);if(!r)return null;return dlgHead(REL_NIV[r.niv]||'Relation',esc(r.pnj&&S.chars[r.pnj]?S.chars[r.pnj].court:r.nom||''))+fld('note','Note',f.note,2)+dlgFoot('relDel','relEdSave');}
  if(g.kind==='relGrp'){const fL=f.lib===true||f.lib==='1',FL=fiSort(fiAll().filter(x=>REL_FG.includes(x.genre)&&fiSee(x))),GL={bete:'Bestiaire',org:'Organisation',famille:'Famille',lieu:'Lieu'};
    return dlgHead(fL?(g.id?'Contact sans fiche PNJ':'Nouveau contact'):(g.id?'Contact de groupe':'Nouveau contact de groupe'),esc(c.court))
      +`<div class="field"><span class="flab">Sorte</span><div class="seg" role="group" aria-label="Sorte">${[['0','Contact de groupe'],['1','Contact (une personne)']].map(([v,l])=>`<button type="button" data-act="dlgSet" data-k="lib" data-v="${v}" aria-pressed="${(fL?'1':'0')===v}">${l}</button>`).join('')}</div></div>`
      +fld('nom',fL?'Nom (ex. Sylinth)':'Intitulé (ex. Les druides)',f.nom)
      +`<div class="field"><label for="dk-fiche">Fiche liée <span class="muted">— facultatif (Bestiaire, organisation…)</span></label><select id="dk-fiche" data-dk="fiche"><option value="">— aucune —</option>${FL.map(x=>`<option value="${esc(x.id)}"${f.fiche===x.id?' selected':''}>${esc(x.nom)} · ${GL[x.genre]}</option>`).join('')}</select></div>`
      +fld('orig','Origine (ex. atout Ami des druides)',f.orig)+fld('note','Note',f.note,2)
      +(()=>{const fz=f.fiche&&S.fiches&&S.fiches[f.fiche];/* 01/12 : fiche liée → lien vers sa fiche (comme « Fiche de … » d'un PNJ) ; sinon, contact sans fiche → créer la fiche PNJ */
        return fz&&fiSee(fz)?`<div class="relbtns"><button type="button" class="addl" data-act="lnk" data-t="fiche" data-id="${esc(fz.id)}">Fiche : ${esc(fz.nom)}</button></div>`:fL&&g.id&&!f.fiche?`<div class="relbtns"><button type="button" class="btn" data-act="relLibPnj">+ Créer la fiche PNJ « ${esc(f.nom||'')} »</button></div>`:'';})()
      +dlgFoot(g.id?'relDel':'','relGrpSave');}
  if(g.kind==='relOJ')return dlgHead('Autre jauge',esc(c.court))+fld('nom','Intitulé',f.nom)+`<div style="display:flex;gap:8px"><div style="flex:1">${fld('taille','Jauge (cases)',f.taille)}</div><div style="flex:1">${fld('diff','Difficulté',f.diff)}</div></div>`+dlgFoot('','relOSave');
  return null;}
function shCharAct(a,d){if(relpAct(a))return true;const c=S.chars[S.sel];
  if(rgPageAct(a,d))return true; /* UX3 : Règles */
  if(typeof homeAct==='function'&&homeAct(a,d))return true; /* UX3 : accueil, À traiter */
  if(a==='shFold'){S.shFold={...(S.shFold||{}),[d.k]:!shFolded(d.k,d.e==='1')};render();return true;}
  if(/^sf/.test(a)&&typeof sfAct==='function'&&sfAct(a,d))return true; /* 18/12 : recherche de fiche (Situation) */
  if(a==='situNatT'&&S.dlg&&S.dlg.f){const L=S.dlg.f.nats||[];S.dlg.f.nats=L.includes(d.v)?L.filter(x=>x!==d.v):L.concat([d.v]);render();return true;}
  if(a==='dlgSet'&&S.dlg&&S.dlg.f){S.dlg.f[d.k]=d.k==='pub'||d.k==='res'?d.v==='1':d.v;render();return true;}
  if(a==='relF'){S.relF=d.k;try{localStorage.setItem('xp.relF',d.k);}catch(e){}render();return true;}
  if(a==='relJN'&&S.dlg&&S.dlg.kind==='relJ'){S.dlg.f.n=String(Math.max(0,(parseInt(S.dlg.f.n,10)||0)+(+d.v)));render();return true;}
  const OPEN=['situEd','relMg','relJ','relNew','relEd','relGrp','relOJ','relPP','relAddS','relOAdd','relVal','relJDel','relOVal','relODel'],SAVE=['relLibPnj','situEnd','situUnend','situSave','situDel','relMgSave','relMgJ','relJAdd','relNewSave','relNewJ','relPPSave','relPPDet','relPPNew','relEdSave','relDel','relGrpSave','relOSave'];
  if(!OPEN.includes(a)&&!SAVE.includes(a))return false;
  const cc=OPEN.includes(a)?c:S.chars[S.dlg&&S.dlg.cid];if(!cc||!canEditC(cc))return true;
  const now=today(),g=S.dlg;
  const setC=fn=>{const n=clone(cc);fn(n);saveChar(n);};
  if(a==='situEd'){const e=d.i&&(situOf(cc)[d.k]||[]).find(x=>x.id===d.i);S.dlg={kind:'situEd',cid:cc.id,k:d.k,i:d.i||null,f:e?{fin:e.fin||null,nom:e.nom,role:e.role||'',note:e.note||'',res:!!e.res,nat:situNat(e),nats:situNats(e),natx:situNatX(e),f:e.f||'',libre:!e.f&&!!(e.nom||'').trim(),titre:e.titre||'',opt:e.opt||'',fort:e.fort!=null?String(e.fort):''}:{nom:'',role:'',note:'',res:false,nat:'res',nats:['res'],natx:'',f:'',titre:'',opt:'',fort:''}};}
  else if(a==='situSave'){if(typeof sfMake==='function')sfMake(g); /* 18/12 : « + Créer la fiche » */
    if(situSaveF(cc,g)){S.dlg=null;toast('Enregistré');render();return true;} /* lot 6 : objet ou lieu choisi dans Possessions */
    const fx=g.f.f&&S.fiches[g.f.f]&&situFk[g.k]?S.fiches[g.f.f]:null,nom=(g.f.nom||'').trim()||(fx?fx.nom:'');if(!nom){g.err='Le nom est obligatoire.';render();return true;}
    if(g.k==='lieux'){const nv=situNatV(g.f.nats,g.f.natx);if(!nv.nats.length&&!nv.natx){g.err='Coche au moins une nature ou précise le lien.';render();return true;}}
    if(g.k==='acts'){const fv=String(g.f.fort==null?'':g.f.fort).trim(),fo=fv===''?0:Math.round(+fv);if(isNaN(fo)||fo<0){g.err='Bonus de Fortune : un nombre entier positif.';render();return true;}
      setC(n=>{const s=n.situ={...(n.situ||{})},L=(s.acts||[]).slice(),i=L.findIndex(x=>x.id===g.i),o=i>=0?L[i]:null,v={nom,opt:g.f.opt||'',...(fo?{fort:fo}:{}),...((g.f.note||'').trim()?{note:g.f.note.trim()}:{})};
        if(o&&!o.fin&&o.fd)situActFort(n,-o.fd);const fd=o&&o.fin?(o.fd||0):situActFort(n,fo);const y={...(o||{id:uid('s'),date:now}),...v,fd};if(!fo)delete y.fort;if(!v.note)delete y.note;if(!y.fd)delete y.fd;
        if(i>=0)L[i]=y;else L.push(y);s.acts=L;});S.dlg=null;toast('Enregistré');render();return true;}
    setC(n=>{const s=n.situ={...(n.situ||{})},L=(s[g.k]||[]).slice(),v={nom,...((g.f.role||'').trim()&&g.k==='orgs'?{role:g.f.role.trim()}:{}),...((g.f.note||'').trim()?{note:g.f.note.trim()}:{}),...(g.k==='lieux'?situNatV(g.f.nats,g.f.natx):{}),...(g.k==='fiefs'?{titre:g.f.titre||''}:{}),f:fx?fx.id:undefined};
      const i=L.findIndex(x=>x.id===g.i);if(i>=0){L[i]={...L[i],...v,role:v.role,note:v.note,res:v.res,nat:v.nat,f:v.f};if(g.k==='lieux'){L[i].nats=v.nats;L[i].natx=v.natx;}if(g.k==='fiefs'&&!v.titre)delete L[i].titre;if(!v.f)delete L[i].f;}else{const nv={id:uid('s'),date:now,...v};if(!nv.f)delete nv.f;L.push(nv);}s[g.k]=L;}); /* lot 5 a : ajout sans fiche corrigé */S.dlg=null;toast('Enregistré');}
  else if(a==='situEnd'||a==='situUnend'){setC(n=>{const s=n.situ={...(n.situ||{})},fin=(typeof chNow==='function'&&chNow())||{};let pa=null;s[g.k]=(s[g.k]||[]).map(x=>{if(x.id!==g.i)return x;const y={...x};pa=x.ppa||null;if(a==='situEnd'){if(g.k==='acts'&&!x.fin&&x.fd)situActFort(n,-x.fd);y.fin=fin;}else{if(g.k==='acts'&&x.fin){const d=situActFort(n,+x.fort||0);if(d)y.fd=d;else delete y.fd;}delete y.fin;}return y;}); /* 04/12 : activité libre : le bonus de Fortune suit */
      const A=pa&&(n.achats||[]).find(x=>x.id===pa);if(A&&A.ppel){if(a==='situEnd'){if(!A.ppel.fin){A.ppel.fin=fin;A.ppel.finT='ab';}}else{delete A.ppel.fin;delete A.ppel.finT;}}}); /* 01/12 : titre relié à un achat de PP (ppa) : l'achat suit */S.dlg=null;toast(a==='situEnd'?'Terminé':'Repris');} /* 01/12 */
  else if(a==='situDel'){if(!g.conf){g.conf=true;render();return true;}setC(n=>{const s=n.situ={...(n.situ||{})};if(g.k==='acts'){const o=(s.acts||[]).find(x=>x.id===g.i);if(o&&!o.fin&&o.fd)situActFort(n,-o.fd);}s[g.k]=(s[g.k]||[]).filter(x=>x.id!==g.i);});S.dlg=null;}
  else if(a==='relJ'){S.dlg={kind:'relJ',cid:cc.id,rid:d.id,jid:d.j,f:{n:''}};}
  else if(a==='relJAdd'){const k=parseInt(g.f.n,10);if(!(k>0)){render();return true;}
    setC(n=>{n.rel=(n.rel||[]).map(r=>r.id!==g.rid?r:{...r,jauges:(r.jauges||[]).map(j=>j.id!==g.jid?j:{...j,cases:Math.min(j.taille,(j.cases||0)+k),hist:[...(j.hist||[]),{d:now,n:k}]})});});
    g.f.n='';toast('+'+k+' succès');}
  else if(a==='relMg'){const p=d.pnj&&S.chars[d.pnj];S.dlg={kind:'relMg',cid:cc.id,nivFix:!!d.niv,f:{pnj:p?p.id:'',nnom:'',niv:d.niv||(p?relStat(cc,p.id):'contact'),note:p?((cc.rel||[]).find(r=>r.pnj===p.id&&r.note)||{}).note||'':'',taille:'',diff:''}};}
  else if(a==='relMgSave'||a==='relMgJ'){const f=g.f;
    if(f.pnj==='__new'){const nm=(f.nnom||'').trim();if(!nm){g.err='Le nom du nouveau PNJ est obligatoire.';render();return true;}
      if(a==='relMgJ'&&!(relTaille(pnjRangs()[0]||'Larbin','contact')||parseInt(f.taille,10)>0)){g.err='Indique la taille de la jauge (nombre de cases).';render();return true;}
      f.pnj=ctcNewPnj(nm).id;}
    const p=f.pnj&&S.chars[f.pnj];if(!p){g.err='Choisis un PNJ dans la liste.';render();return true;}
    const note=(f.note||'').trim(),cur=relStat(cc,p.id);
    if(a==='relMgSave'){const niv=f.niv,base=relBase(cc,p.id);
      setC(n=>{const L=(n.rel||[]).slice();let k=L.findIndex(r=>r.pnj===p.id);
        const keep=j=>REL_RK[j.obj]===REL_RK[niv==='ennemi'?'_':niv]+1;
        const e=k>=0?{...L[k]}:{id:uid('r'),pnj:p.id,date:now};e.jauges=(e.jauges||[]).filter(j=>j.done||keep(j));if(!e.jauges.length)delete e.jauges;
        if(note)e.note=note;else delete e.note;
        e.niv=niv===base?(niv==='aucun'||(e.jauges||[]).length||e.note?(niv==='aucun'?'neutre':niv):null):niv;
        if(!e.niv||(e.niv==='neutre'&&!(e.jauges||[]).length&&!e.note)){if(k>=0)L.splice(k,1);}else if(k>=0)L[k]=e;else L.push(e);
        /* une seule entrée par PNJ */
        n.rel=L.filter((r,i)=>r.pnj!==p.id||L.findIndex(x=>x.pnj===p.id)===i);});
      S.dlg=null;toast(niv===cur?'Enregistré':(p.court||p.nom)+' : '+(niv==='aucun'?'plus de lien':REL_NIV[niv].toLowerCase()));}
    else{const obj=relNext(cur),rk=rangOf(p);if(!obj){g.err='Aucune jauge possible depuis ce statut.';render();return true;}
      if((cc.rel||[]).some(r=>r.pnj===p.id&&(r.jauges||[]).some(j=>j.obj===obj&&!j.done))){g.err='Une jauge '+REL_OBJ[obj][2]+' est déjà ouverte.';render();return true;}
      const t=relTaille(rk,obj)||parseInt(f.taille,10),df=relDiff(rk,obj)!=null?relDiff(rk,obj):(f.diff===''?null:+f.diff);
      if(!(t>0)){g.err='Indique la taille de la jauge (nombre de cases).';render();return true;}
      setC(n=>{const L=(n.rel||[]).slice();let k=L.findIndex(r=>r.pnj===p.id);if(k<0){L.push({id:uid('r'),pnj:p.id,niv:'neutre',date:now,jauges:[]});k=L.length-1;}
        const J={id:uid('j'),obj,taille:t,ouv:now,cases:0,hist:[]};if(df!=null&&!isNaN(df))J.diff=df;L[k]={...L[k],...(note?{note}:{}),jauges:[...(L[k].jauges||[]),J]};n.rel=L;});S.dlg=null;toast('Jauge ouverte');}}
  else if(a==='relNew'){S.dlg={kind:'relNew',cid:cc.id,niv:d.niv,f:{pnj:d.pnj&&S.chars[d.pnj]?d.pnj:'',nnom:'',note:'',taille:'',diff:''}};}
  else if(a==='relPP'){const x=(cc.achats||[]).find(y=>y.id===d.id);if(!x||!x.ppel)return true;const cur=ctcPnjOf(x.ppel);S.dlg={kind:'relPP',cid:cc.id,aid:x.id,f:{pnj:cur||(ctcMatch(x.ppel.prec).length?'':(x.ppel.prec?'__new':'')),nnom:x.ppel.prec||''}};}
  else if(a==='relPPSave'||a==='relPPDet'||a==='relPPNew'){const f=g.f;let pid=null;
    if(a==='relPPNew'){const x0=(cc.achats||[]).find(y=>y.id===g.aid),pr=x0&&x0.ppel?(x0.ppel.prec||'').trim():'';f.pnj='__new';f.nnom=(f.nnom||'').trim()||pr;if(!f.nnom){g.err='';render();return true;}} /* sans précision : champ « Nom » à remplir puis Enregistrer */ /* 01/12 : créer la fiche PNJ d'un contact acheté en PP, d'un bouton */
    if(a==='relPPSave'||a==='relPPNew'){if(f.pnj==='__new'){const nm=(f.nnom||'').trim();if(!nm){g.err='Le nom du nouveau PNJ est obligatoire.';render();return true;}pid=ctcNewPnj(nm).id;}
      else{if(!f.pnj||!S.chars[f.pnj]){g.err='Choisis un PNJ dans la liste.';render();return true;}pid=f.pnj;}}
    setC(n=>{const x=(n.achats||[]).find(y=>y.id===g.aid);if(!x||!x.ppel)return;if(pid){x.ppel.pnj=pid;delete x.ppel.noPnj;}else{delete x.ppel.pnj;x.ppel.noPnj=true;}});S.dlg=null;toast(pid?'Contact relié':'Contact détaché');}
  else if(a==='relNewSave'||a==='relNewJ'){const f=g.f;
    if(f.pnj==='__new'){const nm=(f.nnom||'').trim();if(!nm){g.err='Le nom du nouveau PNJ est obligatoire.';render();return true;}
      if(a==='relNewJ'&&g.niv==='allie'){g.err='Un nouveau PNJ n\'est pas encore un contact : enregistre-le directement comme allié, ou ouvre d\'abord une jauge vers contact.';render();return true;}
      if(a==='relNewJ'){const rk0=pnjRangs()[0]||'Larbin';if(!(relTaille(rk0,g.niv)||parseInt(f.taille,10)>0)){g.err='Indique la taille de la jauge (nombre de cases).';render();return true;}}
      f.pnj=ctcNewPnj(nm).id;}
    const p=f.pnj&&S.chars[f.pnj];if(!p){g.err='Choisis un PNJ dans la liste.';render();return true;}
    const R=(cc.rel||[]).slice(),i=R.findIndex(r=>r.pnj===p.id&&r.niv!=='ennemi'||r.pnj===p.id&&g.niv==='ennemi');const note=(f.note||'').trim();
    if(a==='relNewSave'){setC(n=>{const L=(n.rel||[]).slice(),k=L.findIndex(r=>r.pnj===p.id);if(k>=0)L[k]={...L[k],niv:g.niv,...(note?{note}:{})};else L.push({id:uid('r'),pnj:p.id,niv:g.niv,date:now,...(note?{note}:{})});n.rel=L;});S.dlg=null;toast('Enregistré');}
    else{const obj=g.niv,rk=rangOf(p),cur=R.find(r=>r.pnj===p.id);
      if(obj==='allie'&&!(cur&&cur.niv==='contact')&&!relsOf(cc).some(r=>r.pnj===p.id&&r.niv==='contact')){g.err=(p.court||p.nom)+' n\'est pas encore un contact : ouvre d\'abord une jauge vers contact, ou enregistre-le directement comme allié.';render();return true;}
      const t=relTaille(rk,obj)||parseInt(f.taille,10),df=relDiff(rk,obj)!=null?relDiff(rk,obj):(f.diff===''?null:+f.diff);
      if(!(t>0)){g.err='Indique la taille de la jauge (nombre de cases).';render();return true;}
      setC(n=>{const L=(n.rel||[]).slice();let k=L.findIndex(r=>r.pnj===p.id);if(k<0){L.push({id:uid('r'),pnj:p.id,niv:'neutre',date:now,jauges:[]});k=L.length-1;}
        const J={id:uid('j'),obj,taille:t,ouv:now,cases:0,hist:[]};if(df!=null&&!isNaN(df))J.diff=df;L[k]={...L[k],...(note?{note}:{}),jauges:[...(L[k].jauges||[]),J]};n.rel=L;});S.dlg=null;toast('Jauge ouverte');}}
  else if(a==='relEd'){const r=(cc.rel||[]).find(x=>x.id===d.id);if(!r)return true;S.dlg={kind:'relEd',cid:cc.id,id:r.id,f:{note:r.note||''}};}
  else if(a==='relEdSave'){setC(n=>{n.rel=(n.rel||[]).map(r=>r.id!==g.id?r:{...r,note:(g.f.note||'').trim()});});S.dlg=null;toast('Enregistré');}
  else if(a==='relDel'){if(!g.conf){g.conf=true;render();return true;}setC(n=>{n.rel=(n.rel||[]).filter(x=>x.id!==g.id);});S.dlg=null;}
  else if(a==='relGrp'){const r=d.id&&(cc.rel||[]).find(x=>x.id===d.id);S.dlg={kind:'relGrp',cid:cc.id,id:r?r.id:null,f:r?{nom:r.nom||'',orig:r.orig||'',note:r.note||'',fiche:r.fiche||'',lib:!!r.lib||!!(r.pnj&&!S.chars[r.pnj])}:{nom:'',orig:'',note:'',fiche:'',lib:d.lib==='1'}};}
  else if(a==='relGrpSave'){const nom=(g.f.nom||'').trim();if(!nom){g.err='L\'intitulé est obligatoire.';render();return true;}
    const lib=g.f.lib===true||g.f.lib==='1',v={nom,orig:(g.f.orig||'').trim(),note:(g.f.note||'').trim()};if(g.f.fiche)v.fiche=g.f.fiche;
    setC(n=>{const L=(n.rel||[]).slice(),k=L.findIndex(r=>r.id===g.id);const sorte=x=>{const y={...x,...v};if(!g.f.fiche)delete y.fiche;if(lib){y.lib=true;delete y.grp;}else{y.grp=true;delete y.lib;}if(y.pnj&&!S.chars[y.pnj])delete y.pnj;return y;};
      if(k>=0)L[k]=sorte(L[k]);else L.push(sorte({id:uid('r'),niv:'contact',date:now}));n.rel=L;});S.dlg=null;toast('Enregistré');}
  else if(a==='relLibPnj'){const r=g&&(cc.rel||[]).find(x=>x.id===g.id);const nm=((g.f&&g.f.nom)||(r&&r.nom)||'').trim();if(!r||!nm)return true; /* 01/12 : contact sans fiche → fiche PNJ créée et reliée */
    const pn=ctcNewPnj(nm);setC(n=>{n.rel=(n.rel||[]).map(x=>{if(x.id!==r.id)return x;const y={...x,pnj:pn.id};delete y.lib;delete y.grp;return y;/* 01/12 : nom gardé (repli si la fiche PNJ est supprimée) */});});S.dlg=null;if(typeof prtRattOpen==='function')prtRattOpen(S.chars[pn.id]); /* 13/12 */toast('Fiche PNJ créée et reliée');}
  else if(a==='relAddS'||a==='relOAdd'){const inp=document.querySelector(`[data-rs="${CSS.escape(d.j)}"]`),k=parseInt(inp&&inp.value,10);if(!(k>0)){if(inp)inp.focus();return true;}
    const up=j=>j.id!==d.j?j:{...j,cases:Math.min(j.taille,(j.cases||0)+k),hist:[...(j.hist||[]),{d:now,n:k}]};
    setC(n=>{if(a==='relOAdd')n.jauges=(n.jauges||[]).map(up);else n.rel=(n.rel||[]).map(r=>r.id!==d.id?r:{...r,jauges:(r.jauges||[]).map(up)});});toast('+'+k+' succès');}
  else if(a==='relVal'){let msg='';setC(n=>{n.rel=(n.rel||[]).map(r=>{if(r.id!==d.id)return r;const j=(r.jauges||[]).find(x=>x.id===d.j);if(!j||(j.cases||0)<j.taille)return r;const p=r.pnj&&S.chars[r.pnj];msg=((p&&p.court)||r.nom||'Le PNJ')+' devient '+REL_NIV[REL_OBJ[j.obj][1]].toLowerCase();return {...r,niv:REL_OBJ[j.obj][1],jauges:(r.jauges||[]).filter(x=>x.id!==d.j)};});});if(msg)toast(msg);if(S.dlg&&S.dlg.kind==='relJ')S.dlg=null;}
  else if(a==='relJDel'){if(jgDelGate(d))return true;if(S.dlg&&S.dlg.kind==='relJ')S.dlg=null;setC(n=>{n.rel=(n.rel||[]).map(r=>r.id!==d.id?r:{...r,jauges:(r.jauges||[]).filter(j=>j.id!==d.j)}).filter(r=>!(r.niv==='neutre'&&!(r.jauges||[]).length));});}
  else if(a==='relOJ'){S.dlg={kind:'relOJ',cid:cc.id,f:{nom:'',taille:'',diff:''}};}
  else if(a==='relOSave'){const nom=(g.f.nom||'').trim(),t=parseInt(g.f.taille,10);if(!nom||!(t>0)){g.err='Intitulé et taille de la jauge obligatoires.';render();return true;}
    setC(n=>{const J={id:uid('j'),nom,taille:t,ouv:now,cases:0,hist:[]};if(g.f.diff!=='')J.diff=+g.f.diff;n.jauges=[...(n.jauges||[]),J];});S.dlg=null;toast('Jauge ouverte');}
  else if(a==='relOVal'){setC(n=>{n.jauges=(n.jauges||[]).map(j=>j.id===d.j&&(j.cases||0)>=j.taille?{...j,done:true,fin:now}:j);});toast('Jauge validée');}
  else if(a==='relODel'){if(jgDelGate(d))return true;setC(n=>{n.jauges=(n.jauges||[]).filter(j=>j.id!==d.j);});}
  render();return true;}
function shInput(t){if(relpInput(t))return true;if(t.dataset.dk!==undefined&&S.dlg&&S.dlg.f&&SH_DLG.has(S.dlg.kind)){S.dlg.f[t.dataset.dk]=t.value;if(t.tagName==='SELECT'&&t.dataset.dk==='pnj'){S.dlg.err='';const g=S.dlg,c=S.chars[g.cid];if(g.kind==='relMg'&&c&&S.chars[t.value]){if(!g.nivFix)g.f.niv=relStat(c,t.value);g.f.note=((c.rel||[]).find(r=>r.pnj===t.value&&r.note)||{}).note||'';}render();}else if(t.tagName==='SELECT'&&t.dataset.dk==='fiche'&&S.dlg.kind==='relGrp')render(); /* 01/12 : lien vers la fiche liée à jour */
  return true;}return false;}

/* ---------- Lot C (25/11/2026) : assistant de création de personnage (préfixe cw) ----------
   Écran plein écran S.view='crea' (S.cwId, S.cwStep) ; brouillons dans S.brouillons (collection brouillons) ; règles dans engine.js (cr*). */
const cwB=()=>S.brouillons&&S.brouillons[S.cwId];
const cwSee=b=>!!b&&!S.visit&&!!ME&&(isGest()||b.par===ME);
const cwCanEd=b=>cwSee(b)&&(isGest()||b.statut!=='attente');
const cwList=()=>Object.values(S.brouillons||{}).filter(cwSee).sort((a,b)=>(a.cree||'').localeCompare(b.cree||''));
function cwSave(b){b.maj=new Date().toISOString();S.brouillons={...(S.brouillons||{}),[b.id]:b};S.cwSaved=true;persist('brouillons/'+b.id,b);}
function cwUpd(fn){const b0=cwB();if(!cwCanEd(b0))return false;const b=clone(b0);b.d=b.d||{};const r=fn(b.d,b);if(r===false)return false;cwSave(b);return true;}
function cwNew(kind){if(!ME||S.visit||!S.players[ME])return;const id='br-'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),now=new Date().toISOString();
  const b={id,kind:kind==='feal'?'feal':'pj',par:ME,cree:now,maj:now,etape:0,statut:'brouillon',d:{ident:{owner:isGest()?'':ME}}};cwSave(b);cwGoTo(id,0);}
function cwGoTo(id,step){navClear();S.view='crea';S.cwId=id;S.cwStep=step||0;S.dlg=null;S.sheet=null;S.cwSaved=false;window.scrollTo(0,0);}
const cwMeta=(b,X)=>{const I=(b.d||{}).ident||{};return (b.kind==='feal'?'Nouveau féal':'Nouveau PJ')+((I.court||'').trim()?' · '+I.court.trim():'');};
/* ---------- Écran de l'assistant ---------- */
const cwChip=(act,attrs,on,lab,dis)=>`<button type="button" class="chip" data-act="${act}" ${attrs} aria-pressed="${!!on}"${dis?' disabled':''}>${lab}</button>`;
const cwSec=(t,body,sub)=>`<section class="card cwsec"><h3>${t}</h3>${sub?`<p class="muted small">${sub}</p>`:''}${body}</section>`;
const cwInfo=t=>`<p class="cwinfo">${t}</p>`;
const cwStepper=(f,k,v,mn,mx,lab)=>`<span class="cwstp"><button type="button" data-act="cwInc" data-f="${f}" data-k="${esc(k)}" data-dv="-1" aria-label="Moins : ${esc(lab)}"${v<=mn?' disabled':''}>−</button><b class="num">${v}</b><button type="button" data-act="cwInc" data-f="${f}" data-k="${esc(k)}" data-dv="1" aria-label="Plus : ${esc(lab)}"${v>=mx?' disabled':''}>+</button></span>`;
const cwTxt=(path,v,lab,ph,ta)=>`<div class="field"><label for="cw-${esc(path)}">${lab}</label>${ta?`<textarea id="cw-${esc(path)}" rows="${ta}" data-cwf="${esc(path)}" placeholder="${esc(ph||'')}">${esc(v||'')}</textarea>`:`<input id="cw-${esc(path)}" type="text" data-cwf="${esc(path)}" value="${esc(v||'')}" placeholder="${esc(ph||'')}" autocomplete="off">`}</div>`;
const cwCnt=(lab,v,mx)=>`<div class="cwcnt${v===mx?' ok':v>mx?' bad':''}"><span>${lab}</span><b class="num">${typeof v==='number'?ppFmt(v):v} / ${ppFmt(mx)}</b></div>`;
function viewCrea(){const b=cwB();
  if(!b||!cwSee(b)){S.view='team';return `<div class="card empty">Ce brouillon n'existe plus ou n'est pas visible.</div>`;}
  const st=crSteps(b),i=Math.max(0,Math.min(S.cwStep||0,st.length-1)),k=st[i][0],ck=crCheck(b),cur=ck[k]||{ok:true,manque:[],avert:[]},E=cwCanEd(b);
  let h=`<div class="cwhead"><div class="cwtop"><span class="small">${S.cwSaved?'Brouillon enregistré':b.statut==='attente'?'Envoyé au MJ':'Brouillon'}</span><button type="button" class="cwx" data-act="cwQuit" aria-label="Quitter l'assistant (le brouillon est gardé)">✕</button></div>
    <h1>${esc(cwMeta(b))}</h1><span class="small">Étape ${i+1} / ${st.length} · ${esc(st[i][1])}</span><div class="cwbar"><i style="width:${Math.round(100*(i+1)/st.length)}%"></i></div>
    <div class="cwdots" role="list">${st.map((s,j)=>{const rch=j<=Math.max(b.etape||0,i),ok=(ck[s[0]]||{}).ok&&j!==i&&rch;return `<button type="button" role="listitem" data-act="cwGo" data-i="${j}" class="${j===i?'on':''}${ok?' ok':''}${rch?'':' off'}" aria-label="Étape ${j+1} : ${esc(s[1])}${ok?' (complète)':''}" title="${esc(s[1])}"${rch?'':' disabled'}>${ok?'✓':j+1}</button>`;}).join('')}</div></div>`; /* UX1 : étapes non atteintes inactives */
  h+=cwFxBox(b);
  if(b.com&&b.statut==='brouillon')h+=`<div class="cwcom"><b>Message du MJ</b><div>${esc(b.com)}</div></div>`;
  if(b.statut==='attente')h+=`<div class="cwcom att"><b>En attente de validation par le MJ.</b>${isGest()?`<div class="actions"><button class="btn pri" data-act="cwValOpen">Valider ou renvoyer</button></div>`:'<div class="small">La fiche ne peut plus être modifiée ; le MJ peut la renvoyer en brouillon.</div>'}</div>`;
  if(S.cwMsg)h+=`<div class="cwcom" role="status">${esc(S.cwMsg)}</div>`;
  h+=k==='recap'?'':cur.ok?`<p class="cwst ok">✓ Étape complète</p>`:`<p class="cwst todo" role="status">À compléter : ${esc(cur.manque.join(' ; '))}</p>`;
  for(const a of cur.avert||[])h+=`<p class="cwst warn">⚠ ${esc(a)}</p>`;
  h+=`<fieldset class="cwbody"${E?'':' disabled'}>`+cwStep(b,k,ck)+`</fieldset>`;
  h+=`<div class="cwfoot">${i>0?`<button class="btn" data-act="cwGo" data-i="${i-1}">‹ Précédente</button>`:''}${i<st.length-1?`<button class="btn pri" data-act="cwGo" data-i="${i+1}">Suivante ›</button>`:''}</div>`;
  return `<div class="cwiz">${h}</div>`;}
function cwStep(b,k,ck){const d=b.d||{},X=crX(d),R=crRules(),fe=b.kind==='feal';
  if(k==='race'){let h=''; /* UX1 : PJ ou féal se choisit au « + » de la liste */
    if(fe){const L=pjIds().map(id=>S.chars[id]).filter(c=>actif(c)&&(isGest()||owners(c).some(p=>p.id===ME)));
      h+=cwSec('Rattachement',L.length?`<div class="chips cwchips">${L.map(c=>cwChip('cwSet',`data-p="pj" data-v="${esc(c.id)}"`,d.pj===c.id,esc(c.court))).join('')}</div>`:'<p class="muted small">Aucun PJ actif à rattacher.</p>','Le féal est un humain, au rang Larbin, toujours visible de toute la table.');
      return h+cwInfo(`Féal : ${R.fealC3} caractéristiques à 3 et ${R.fealC2} à 2 ; ${R.fealProf} points de profils (${R.fealProfMax} au plus par profil) ; ${R.trFeal} traits. Pas de compétences, d'atouts, de capacités ni de pouvoirs.`);}
    /* UX1 : 3 listes déroulantes, une seule race en tout ; exotiques proposées */
    const RL=crRaceList();let rh='';
    for(const [f,l] of [['trad','Fée traditionnelle'],['mod','Fée moderne'],['exo','Fée exotique']]){const L=RL.filter(o=>f==='exo'?o.cr.fam!=='trad'&&o.cr.fam!=='mod':o.cr.fam===f);if(!L.length)continue;const on=L.some(o=>o.x.sing===d.race);
      rh+=`<div class="field cwrsel${on?' on':''}"><label for="cwr-${f}">${l} · ${L.length}</label><select id="cwr-${f}" data-cwrace="1"><option value="">—</option>${L.map(o=>`<option value="${esc(o.x.sing)}"${d.race===o.x.sing?' selected':''}>${esc(raceNm(o.x))}</option>`).join('')}</select></div>`;}
    if(X)rh+=`<p class="small">Race choisie : <b>${esc(raceNm(X.x))}</b> · ${lk({t:'race',id:X.cr.id},'Aperçu')}</p>`;
    h=cwSec('Race',rh||'<p class="muted small">Aucune race disponible (caractéristiques à renseigner dans Univers › Races).</p>','Races visibles dont les caractéristiques sont renseignées.');
    if(X){const x=X.x,mins=CARACS.reduce((t,c)=>t+crCarLim({},X,c).min,0),pred=crPredList(d,X).map(p=>p.alt?p.alt.join(' ou '):p.nom),av=(x.av||[]).filter(e=>e&&e[0]).map(e=>e[0]),dv=(x.dv||[]).filter(e=>e&&e[0]).map(e=>e[0]);
      h+=cwSec(esc(raceNm(x))+' — aperçu',`<p class="small">${esc(NATF[X.cr.fam]||'')}${x.taille?' · taille : '+esc(x.taille):''} · minima ${mins} · prédilection : ${esc(pred.join(', ')||'—')}</p>${av.length?`<p class="small"><b>Avantages :</b> ${esc(av.join(', '))}</p>`:''}${dv.length?`<p class="small"><b>Désavantages :</b> ${esc(dv.join(', '))}</p>`:''}<p class="small">Avantages et désavantages acquis d'office. ${lk({t:'race',id:X.cr.id},'Ouvrir la fiche de race')}</p>`);
      const T=crRaceTraits(X);h+=cwSec('Trait de caractère de la race',T.length?`<div class="chips cwchips">${T.map(t=>cwChip('cwSet',`data-p="traitRace" data-v="${esc(t)}"`,d.traitRace===t,esc(t))).join('')}</div>`:cwTxt('traitRace',d.traitRace,'Trait','Aucun trait saisi pour cette race : saisie libre'));}
    return h+cwInfo(`Féerie ${R.feStart}, Masque ${R.maStart} et Tricherie ${Math.floor((R.feStart+R.maStart)/2)} sont fixés d'office pour un PJ.`);}
  if(k==='cap'){if(!X)return cwInfo('Choisis d\'abord une race (étape 1).');const x=X.x,L=x.choix||[],ch=crChoix(d,X);
    let h=cwSec('Capacités acquises',(x.cap||[]).filter(e=>e&&e[0]).map(e=>`<div class="cwrow"><span>${capLk(e)}${e[1]?`<span class="muted small" style="display:block">${esc(e[1])}</span>`:''}</span><span class="pill good">acquise</span></div>`).join('')||'<p class="muted small">Aucune capacité saisie pour cette race.</p>');
    h+=cwSec('Choix définitif',L.length?`<div class="chips cwchips">${L.map((o,j)=>cwChip('cwSet',`data-p="capx" data-v="${j}" data-n="1"`,ch&&ch.i===j,esc(o[0]==='acc'?o[1]+' '+accW(o[1]):choixFull(o)),L.length===1)).join('')}</div>${L.length===1?'<p class="muted small">Une seule option : attribuée d\'office.</p>':''}`:'<p class="muted small">Aucun choix pour cette race.</p>','Définitif : ne pourra plus être changé après validation. Une caractéristique accrue gagne +1 au-delà du maximum.');
    return h;}
  if(k==='pw'){if(!X)return cwInfo('Choisis d\'abord une race (étape 1).');const x=X.x,sl=pwSlots(x),P=d.pw||[],full=P.length>=R.feStart;
    const row=j=>{const id=sl[j];if(!id)return `<div class="cwrow off"><span class="muted">${PW_LAB[j]} · emplacement vide</span></div>`;if(id==='?')return `<div class="cwrow off"><span class="muted">${PW_LAB[j]} · pouvoir inconnu (le MJ le dévoilera)</span></div>`;
      const on=P.some(o=>o.i===j),see=isGest()||pwVisible(X.cr,x,j),nm=see?pwFull(x,j):'Pouvoir scellé',p=pwCat(id);
      return `<div class="cwrow"><span><b>${esc(nm)}</b> <span class="muted small">· ${PW_LAB[j].toLowerCase()}</span>${see&&p.desc?`<span class="muted small" style="display:block">${esc(p.desc)}</span>`:''}</span>${cwChip('cwPw',`data-i="${j}" data-id="${esc(id)}"`,on,on?'✓ choisi':'Choisir',!on&&full)}</div>`;};
    return cwSec(`Pouvoirs · ${P.length} / ${R.feStart}`,[0,1,2,3,4,5].map(row).join(''),`Autant de pouvoirs que le rang de Féerie (${R.feStart}), parmi les emplacements masqués et démasqués de la race.`)+cwInfo(`Féerie ${R.feStart} · Masque ${R.maStart} · Tricherie ${Math.floor((R.feStart+R.maStart)/2)} (fixés).`);}
  if(k==='at'){const A=d.atouts||[],full=A.length>=R.atStart,x=X&&X.x,r=X&&RACES[X.x.sing];
    const lst=(x?(x.at||[]).filter(e=>e&&e[0]):[]).concat([[TYP,r&&r.t&&r.t.length?'offre '+r.t.map(t=>t[0]+' ('+t[1]+')').join(', '):'offre 2 spécialités typiques']]);
    let h=cwSec(`Atouts de la race · ${A.length} / ${R.atStart}`,lst.map(([n,ds])=>{const on=A.some(a=>a.nom===n);return `<div class="cwrow"><span><b>${esc(n)}</b>${ds?`<span class="muted small" style="display:block">${esc(ds)}</span>`:''}</span>${cwChip('cwAt',`data-nom="${esc(n)}"`,on,on?'✓ choisi':'Choisir',!on&&full)}</div>`;}).join(''),x?'':'Choisis d\'abord une race pour voir ses atouts.');
    const lib=A.filter(a=>a.src==='libre');
    h+=cwSec('Autre atout',lib.map(a=>`<div class="cwrow"><span>${esc(a.nom)}</span><button type="button" class="chip" data-act="cwAtDel" data-nom="${esc(a.nom)}" aria-label="Retirer ${esc(a.nom)}">✕</button></div>`).join('')+(full?'':`<div class="cwadd"><input type="text" data-cwt="at" value="${esc((S.cwTmp||{}).at||'')}" placeholder="Nom de l'atout" aria-label="Autre atout" autocomplete="off"><button type="button" class="btn" data-act="cwAtAdd">Ajouter</button></div>`),'Saisie libre, hors liste de la race.');
    return h;}
  if(k==='car'){if(fe){const V=d.fealCar||{},n3=Object.values(V).filter(v=>+v===3).length,n2=Object.values(V).filter(v=>+v===2).length;
      return `<div class="cwcnts">${cwCnt('À 3',n3,R.fealC3)}${cwCnt('À 2',n2,R.fealC2)}</div>`+cwSec('Caractéristiques',CARACS.map(c=>{const v=+V[c]||0;return `<div class="cwrow"><span>${esc(c)}</span><span class="seg sm cwseg">${[['3','3'],['2','2']].map(([o,l])=>`<button type="button" data-act="cwFeCar" data-k="${esc(c)}" data-v="${o}" aria-pressed="${String(v)===o}"${String(v)!==o&&(o==='3'?n3>=R.fealC3:n2>=R.fealC2)?' disabled':''}>${l}</button>`).join('')}</span></div>`;}).join(''),'Répartition fixe : le joueur choisit lesquelles.');}
    if(!X)return cwInfo('Choisis d\'abord une race (étape 1).');const u=crCarUsed(d,X),ch=crChoix(d,X);
    let h=`<div class="cwcnts">${cwCnt('Points répartis',u,R.carLib)}</div>`+cwInfo(`Minima de la race + ${R.carLib} points ; plafond ${R.carMax} (ou maximum de la race s'il est plus bas).`);
    h+=cwSec('Caractéristiques',CARACS.map(c=>{const l=crCarLim(d,X,c),v=crCarVal(d,X,c),acc=ch&&ch.t==='acc'&&ch.nom===c;return `<div class="cwrow"><span>${esc(c)}<span class="muted small" style="display:block">min ${l.min} · max ${l.max}${acc?' · accrue +1 (démasqué)':''}</span></span>${cwStepper('car',c,v,l.min,l.max,c)}</div>`;}).join(''));
    if(crTroll(X))h+=cwSec('Ajustement du troll',`<label class="cwck"><input type="checkbox" data-cwck="troll"${d.troll?' checked':''}> Constitution max −1, Esprit max +1</label>`,'Facultatif.');
    const con=crCarVal(d,X,'Constitution'),es=Math.max(0,crCarVal(d,X,'Esprit')-R.espSeuil),ct=Math.max(0,crCarVal(d,X,'Prestance')-R.ctcSeuil);
    return h+cwInfo(`PdV ${9+3*con+(ch&&ch.t==='acc'&&ch.nom==='Constitution'?3:0)} · bonus d'Esprit : ${es} point${es>1?'s':''} (Érudit ou Savant) · Prestance : ${ct} point${ct>1?'s':''} de Contact.`);}
  if(k==='prof'){if(fe){const P=d.fealProf||{},tot=PROFILS.reduce((t,p)=>t+(+P[p]||0),0),T=d.traits||{},hi=Math.max(0,...PROFILS.map(p=>+P[p]||0)),top=PROFILS.filter(p=>hi>0&&(+P[p]||0)===hi);
      let h=`<div class="cwcnts">${cwCnt('Points de profils',tot,R.fealProf)}</div>`+cwSec('Profils',PROFILS.map(p=>`<div class="cwrow"><span>${esc(profLab(p))}</span>${cwStepper('fealProf',p,+P[p]||0,0,Math.min(R.fealProfMax,(+P[p]||0)+R.fealProf-tot),profLab(p))}</div>`).join(''),`${R.fealProf} points, ${R.fealProfMax} au plus par profil.`);
      const tp=T.maj&&top.includes(T.maj.p)?T.maj.p:top[0];
      h+=cwSec('Trait du profil le plus haut',top.length?(top.length>1?`<div class="chips cwchips">${top.map(p=>cwChip('cwFeTrP',`data-v="${p}"`,tp===p,esc(profLab(p)))).join('')}</div>`:'')+`<div class="chips cwchips">${prOf(tp).traits.map(t=>cwChip('cwFeTr',`data-p="${tp}" data-v="${esc(t)}"`,T.maj&&T.maj.p===tp&&T.maj.n===t,esc(t))).join('')}</div>`:'<p class="muted small">Répartis d\'abord les points.</p>');
      return h+cwSec('Trait libre',cwTxt('traits.libre',T.libre,'Trait libre'));}
    const T=d.traits||{},tr=(p,f)=>{const L=prOf(p).traits||[];return L.length?`<div class="chips cwchips">${L.map(t=>cwChip('cwSet',`data-p="traits.${f}" data-v="${esc(t)}"`,T[f]===t,esc(t))).join('')}</div>`:cwTxt('traits.'+f,T[f],'Trait');};
    let h=cwSec(`Profil majeur (+${R.profMaj})`,`<div class="chips cwchips">${PROFILS.map(p=>cwChip('cwSet',`data-p="maj" data-v="${p}"`,d.maj===p,esc(profLab(p)),d.min===p)).join('')}</div>${d.maj?'<p class="cwgl">Trait du profil majeur</p>'+tr(d.maj,'maj'):''}`,`+${R.profMaj} à toutes ses compétences ; +${R.ppMaj} PP.`);
    h+=cwSec(`Profil mineur (+${R.profMin})`,`<div class="chips cwchips">${PROFILS.map(p=>cwChip('cwSet',`data-p="min" data-v="${p}"`,d.min===p,esc(profLab(p)),d.maj===p)).join('')}</div>${d.min?'<p class="cwgl">Trait du profil mineur</p>'+tr(d.min,'min'):''}`,`+${R.profMin} à toutes ses compétences ; +${R.ppMin} PP.`);
    return h+cwSec('Trait libre',cwTxt('traits.libre',T.libre,'Trait libre'),`${R.trPJ} traits en tout : race, profil majeur, profil mineur, libre.`);}
  if(k==='comp'){if(!d.maj||!d.min)return cwInfo('Choisis d\'abord les profils majeur et mineur (étape 6).');return cwComp(b,d,X,R);}
  if(k==='pp'){if(!d.maj||!d.min)return cwInfo('Choisis d\'abord les profils majeur et mineur (étape 6).');return cwPPStep(b,d,X,R);}
  if(k==='id'){const I=d.ident||{},G=isGest(),pl=playersSorted().filter(p=>!p.parti),n=I.naiss||{},S0=d.situ||{};
    let h=cwSec('Identité',cwTxt('ident.court',I.court,'Nom court (obligatoire)','ex. Aël')+cwTxt('ident.nom',I.nom,'Nom complet (facultatif)')+
      `<div class="field"><label>Genre (facultatif)</label><div class="seg cwseg">${[['','—'],['m','Masculin'],['f','Féminin']].map(([v,l])=>`<button type="button" data-act="cwSet" data-p="ident.genre" data-v="${v}" aria-pressed="${(I.genre||'')===v}">${l}</button>`).join('')}</div></div>`+
      `<div class="field"><label for="cw-own">Joueur (obligatoire)</label>${G?`<select id="cw-own" data-cwf="ident.owner"><option value="">— choisir —</option>${pl.map(p=>`<option value="${esc(p.id)}"${I.owner===p.id?' selected':''}>${esc(p.nom)}</option>`).join('')}</select>`:`<div class="inp ro">${esc((S.players[I.owner]||{}).nom||'')}</div>`}</div>`+
      `<div class="field"><label>Date de naissance dans le jeu (facultatif)</label><div class="frow cwnaiss">${[['j','Jour',2],['m','Mois',2],['a','Année',4]].map(([f,l,w])=>`<input type="number" inputmode="numeric" data-cwf="ident.naiss.${f}" data-num="1" value="${esc(n[f]||'')}" placeholder="${l}" aria-label="${l}" style="max-width:${w*22+30}px">`).join('')}</div></div>`+
      `<div class="field"><label>Portrait (facultatif)</label>${(S.ptr||{})[b.id]?`<span class="tph" style="width:56px;height:56px;border-radius:50%;overflow:hidden;display:inline-block;vertical-align:middle;margin-right:8px"><img src="${S.ptr[b.id]}" alt="" style="width:100%;height:100%;object-fit:cover"></span>`:''}<label class="addimg">${(S.ptr||{})[b.id]?'Changer':'+ Image'}<input type="file" accept="image/*" data-ptrfile="${esc(b.id)}" hidden></label></div>`);
    const F=d.situF||{},pick=(k,l,flt)=>{const L=fiSort(fiAll().filter(x=>flt(x)&&fiSee(x)));if(!L.length)return '';const sel=(F[k]||[]).filter(id=>S.fiches[id]);return `<div class="field"><label for="cws-${k}">${l}</label>${sel.length?`<div class="chips cwchips">${sel.map(id=>cwChip('cwSitF',`data-k="${k}" data-v="${esc(id)}"`,true,esc(S.fiches[id].nom)+' ✕')).join('')}</div>`:''}<select id="cws-${k}" data-cwsitf="${k}"><option value="">Ajouter…</option>${L.filter(x=>!sel.includes(x.id)).map(x=>`<option value="${esc(x.id)}">${esc(x.nom)}</option>`).join('')}</select></div>`;}; /* UX1 : liste déroulante */
    return h+cwSec('Situation (facultatif)',pick('fiefs','Fiefs',x=>fiIsFief(x))+pick('familles','Familles',x=>x.genre==='famille')+pick('orgs','Organisations',x=>x.genre==='org')+pick('lieux','Lieux',x=>x.genre==='lieu'&&!fiIsFief(x))+cwTxt('situ.titres',S0.titres,'Titres','Une entrée par ligne',2)+cwTxt('situ.poss',S0.poss,'Possessions courantes','Une entrée par ligne',2)+cwTxt('situ.possN',S0.possN,'Possessions notables','Une entrée par ligne',2),'Choix parmi les fiches de l\'univers ; titres et possessions en texte.');}
  if(k==='recap')return cwRecap(b,ck);
  return '';}
/* Étape Compétences : groupées par profil (majeur, mineur, autres repliés), spécialités dépliables, futiles à part */
function cwComp(b,d,X,R){const P=crPts(d,X),F=S.cwFold||{},cP=(d.pp||[]).length?cwPreview(b):null,jt=n=>cP?ppJetChips(cP,n):'';let h=`<div class="cwcnts">${cwCnt('Utiles',P.util,P.utilMax)}${cwCnt('Futiles',P.fut,P.futMax)}${P.espMax?cwCnt('Esprit',P.esp,P.espMax):''}</div>`;
  h+=cwInfo(`Plafond à la création : ${R.compMaxN}, ou ${R.compMaxP} en prédilection. Touche une compétence pour ses spécialités (${R.ptsSpec} pt, Mauvaise main ${R.ptsMM}).${P.espMax?` Bonus d'Esprit : ${P.espMax} point${P.espMax>1?'s':''} gratuits en Érudit ou Savant.`:''}`);
  const typ=(d.atouts||[]).some(a=>a.nom===TYP),r=X&&RACES[X.x.sing],off=k=>[...((r&&r.sp)||[]).filter(e=>'comp:'+e[1]===k).map(e=>[e[0],'Offerte · race']),...(typ?((r&&r.t)||[]).filter(e=>'comp:'+e[1]===k).map(e=>[e[0],'Offerte · atout']):[])];
  const spx=(key,cat)=>{if(!(S.cwSp||{})[key])return '';const mine=(d.specs||[]).map((s,i)=>[s,i]).filter(([s])=>s.key===key),O=off(key);
    let x=O.map(([n,l])=>`<div class="cwsp"><span>${esc(n)}</span><span class="muted small">${l}</span></div>`).join('')+mine.map(([s,i])=>`<div class="cwsp"><span>${esc(s.nom)}${s.mm?' <small class="muted">(Mauvaise main)</small>':''}</span><button type="button" class="chip" data-act="cwSpDel" data-i="${i}" aria-label="Retirer ${esc(s.nom)}">✕ ${crSpecCost(s)} pt</button></div>`).join('');
    const C=(cat||[]).filter(e=>e[0]!=='Langue : '&&!mine.some(([s])=>nrmS(s.nom)===nrmS(e[0]))&&!O.some(o=>nrmS(o[0])===nrmS(e[0])));
    x+=`<div class="cwadd">${C.length?`<select data-cwt="spsel:${esc(key)}" aria-label="Spécialité du livre"><option value="">— spécialité du livre —</option>${C.map(e=>`<option${((S.cwTmp||{})['spsel:'+key])===e[0]?' selected':''}>${esc(e[0])}</option>`).join('')}</select>`:''}<input type="text" data-cwt="sp:${esc(key)}" value="${esc((S.cwTmp||{})['sp:'+key]||'')}" placeholder="ou autre spécialité" aria-label="Autre spécialité" autocomplete="off"><button type="button" class="btn" data-act="cwSpAdd" data-k="${esc(key)}">+ Ajouter</button></div>`;
    return `<div class="cwspx">${x}</div>`;};
  const row=c=>{const key='comp:'+c.nom,o=!!(S.cwSp||{})[key],n=(d.specs||[]).filter(s=>s.key===key).length+off(key).length;
    return `<div class="cwcomp"><div class="cwrow"><button type="button" class="cwdep" data-act="cwSpOpen" data-k="${esc(key)}" aria-expanded="${o}" aria-label="Spécialités de ${esc(c.nom)}">${o?'▴':'▾'}</button><span class="cwcn">${esc(c.nom)}${n?` <small class="pill">${n} spé.</small>`:''}<span class="muted small" style="display:block">départ ${c.start}${c.pred?' · préd.':''} · max ${c.cap}</span></span>${cwStepper('comps',c.nom,c.cur,c.start,c.cap,c.nom)}</div>${jt(c.nom)?`<div class="ppjets">${jt(c.nom)}</div>`:''}${spx(key,CATSPEC[c.nom])}</div>`;};
  const blk=(p,lab)=>cwSec(`${esc(profLab(p))} · ${lab} <small class="muted">rang ${crRank(P.C,p)}</small>`,P.C.filter(c=>c.prof===p).map(row).join(''));
  h+=blk(d.maj,'majeur')+blk(d.min,'mineur');
  const oth=PROFILS.filter(p=>p!==d.maj&&p!==d.min);
  h+=`<section class="card cwsec"><h3>Autres profils</h3>${oth.map(p=>{const o=!!F[p],pred=P.C.filter(c=>c.prof===p&&c.pred).map(c=>c.nom);return `<div class="cwrow"><span>${esc(profLab(p))} <small class="muted">rang ${crRank(P.C,p)}</small>${pred.length?`<span class="muted small" style="display:block">prédilection : ${esc(pred.join(', '))}</span>`:''}</span><button type="button" class="chip" data-act="cwFold" data-k="${p}" aria-expanded="${o}">${o?'Replier':'Déplier'}</button></div>${o?P.C.filter(c=>c.prof===p).map(row).join(''):''}`;}).join('')}</section>`;
  const xy=crPredList(d,X).filter(e=>e.alt);
  if(xy.length)h+=cwSec('Choix « X ou Y » de la race',xy.map(e=>`<div class="chips cwchips">${e.alt.map(n=>cwChip('cwXY',`data-k="${esc(e.key)}" data-v="${esc(n)}"`,e.nom===n,esc(n))).join('')}</div>`).join(''),'Définitif à la validation.');
  let fh='';for(const f of P.F){const key='fut:'+f.k;
    const head=f.alt?`<div class="chips cwchips">${f.alt.map(n=>cwChip('cwXY',`data-k="${esc(f.key)}" data-v="${esc(n)}"`,f.nom===n,esc(n))).join('')}</div>`:f.libre?`<input type="text" data-cwf="futN.${f.j}" value="${esc(f.nom)}" placeholder="${esc(f.lab)}" aria-label="${esc(f.lab)}" autocomplete="off">`:f.own?`<input type="text" data-cwf="futL.${f.k.slice(1)}.nom" value="${esc(f.nom)}" placeholder="Nom de la futile" aria-label="Nom de la futile" autocomplete="off">`:'';
    const o=!!(S.cwSp||{})[key];
    fh+=`<div class="cwcomp"><div class="cwrow"><button type="button" class="cwdep" data-act="cwSpOpen" data-k="${esc(key)}" aria-expanded="${o}" aria-label="Spécialités">${o?'▴':'▾'}</button><span class="cwcn">${esc(f.nom||'(à nommer)')}<span class="muted small" style="display:block">départ ${f.start}${f.pred?' · préd.':''} · max ${f.cap}</span>${head}</span>${cwStepper(f.own?'futL':'futV',f.k,f.cur,f.start,f.cap,f.nom||'futile')}${f.own?`<button type="button" class="chip" data-act="cwFutDel" data-i="${f.k.slice(1)}" aria-label="Retirer">✕</button>`:''}</div>${f.nom&&jt(f.nom)?`<div class="ppjets">${jt(f.nom)}</div>`:''}${spx(key,[])}</div>`;}
  fh+=`<div class="cwadd"><button type="button" class="btn" data-act="cwFutAdd">+ Ajouter une futile</button></div>`;
  h+=cwSec(`Compétences futiles · ${R.ptsFut} points`,fh,((X&&X.x.spf)||[]).length?'Spécialités futiles offertes par la race : '+esc(X.x.spf.map(e=>e[0]).join(', '))+'.':'');
  return h+cwSec('Fixées d\'office',`<div class="cwrow"><span>Féerie</span><b>${R.feStart}</b></div><div class="cwrow"><span>Masque</span><b>${R.maStart}</b></div>`);}
/* Étape PP et Fortune : un bloc par profil doté de PP, achats dans le tableau du profil (fenêtre cwPP) */
function cwPPStep(b,d,X,R){const Q=crPP(d,X);
  let h=`<div class="cwcnts">${Q.ctcMax?cwCnt('Contact',Q.ctc,Q.ctcMax):''}${Q.langMax?cwCnt('Langues',Q.lang,Q.langMax):''}<div class="cwcnt"><span>Fortune</span><b class="num">${Q.fort}${FORTUNE[Q.fort]?' · '+esc(FORTUNE[Q.fort][0]):''}</b></div></div>`;
  {const src=Q.fortRaceSrc.concat(Q.items.filter(it=>it.e.rub==='A'&&(it.e.opt==='p'&&it.e.fort!=null||it.e.opt==='s'&&it.e.fortS!=null)).map(it=>it.e.nom+' '+(it.e.opt==='p'?it.e.fort+' (principale)':'+'+it.e.fortS+' (secondaire)')));
    if(src.length)h+=`<p class="muted small cwfxs">Fortune : dont ${esc(src.join(', '))}</p>`;}
  h+=cwInfo(`PP d'un profil = son rang (+${R.ppMaj} majeur, +${R.ppMin} mineur), à dépenser dans son tableau. Points de Contact : contacts seulement ; points de langue : langues seulement (${R.langCult} par rang de Culture). Activité principale : Fortune et spécialité offerte (à choisir).`);
  for(const p of PROFILS){const L=Q.items.map((it,i)=>[it,i]).filter(([it])=>it.e.prof===p);if(!Q.av[p]&&!L.length)continue;const rest=Q.av[p]-Q.sp[p];
    h+=cwSec(`${esc(profLab(p))} <small class="muted">${p===d.maj?'majeur · ':p===d.min?'mineur · ':''}rang ${Q.rk[p]}</small>`,`<div class="cwrow"><span>PP</span><b class="num${rest<0?' bad':''}">${ppFmt(Q.sp[p])} / ${ppFmt(Q.av[p])}</b></div>`+
      L.map(([it,i])=>{const e=it.e,src=[it.ctc?ppFmt(it.ctc)+' Contact':'',it.lang?ppFmt(it.lang)+' langue':''].filter(Boolean).join(' + ');return `<div class="cwrow"><span><b>${esc(e.nom)}</b>${e.opt?` <small class="muted">(${esc(PPOPT[e.opt]||'')})</small>`:''}<span class="muted small" style="display:block">${ppFmt(e.cost)} PP${src?' dont '+src:''}${e.rub==='A'&&e.opt==='p'&&e.fort!=null?' · Fortune '+e.fort:''}${e.rub==='A'&&e.opt==='s'&&e.fortS!=null?' · Fortune +'+e.fortS:''}${e.prec?' · '+esc(e.prec):''}</span></span><button type="button" class="chip" data-act="cwPPDel" data-i="${i}" aria-label="Retirer ${esc(e.nom)}">✕</button></div>${e.rub==='A'&&e.opt==='p'?cwSpecOff(e,i):''}`;}).join('')+
      `<div class="cwadd"><button type="button" class="btn" data-act="cwPPOpen" data-v="${p}">Acheter dans le tableau</button></div>`);}
  return h;}
/* Lot 7 (30/11) : spécialité offerte par l'activité principale, choisie à la création (compétence + nom libre, pré-remplis par le catalogue) */
function cwSpecOff(e,i){const nm=e.spec!=null?e.spec:'',ck=e.specK||(nm&&specComp(nm)?'comp:'+specComp(nm):''),cp=ck.replace(/^comp:/,'');
  const L=(CATSPEC[cp]||[]).filter(x=>x[0]!=='Langue : ').map(x=>`<option value="${esc(x[0])}"></option>`).join('');
  return `<div class="cwsoff"><label class="cwsofl" for="cwso-${i}">Spécialité offerte</label><div class="cwsofr"><select data-cwf="pp.${i}.specK" aria-label="Compétence de la spécialité offerte"><option value="">Compétence…</option>${COMPS_ALL.map(k=>`<option value="comp:${esc(k)}"${'comp:'+k===ck?' selected':''}>${esc(k)}</option>`).join('')}</select><input id="cwso-${i}" type="text" data-cwf="pp.${i}.spec" value="${esc(nm)}" list="cwsol-${i}" placeholder="Nom de la spécialité" autocomplete="off"><datalist id="cwsol-${i}">${L}</datalist></div><div class="muted small">Proposée par le catalogue · modifiable</div></div>`;}
/* Fenêtre d'achat (tableau du profil), sur l'aperçu de la fiche : prérequis, coûts selon la nature de la race */
function cwPPSheet(g){const b=S.brouillons&&S.brouillons[g.bid];if(!b||!cwCanEd(b))return '';const d=b.d||{},X=crX(d),Q=crPP(d,X),c=cwPreview(b),p=g.prof,rest=Q.av[p]-Q.sp[p],q=nrm(g.q||'');
  const hasPrin=(d.pp||[]).some(e=>e.rub==='A'&&e.opt==='p');
  if(g.sel){const e=ppEls()[g.sel];if(!e){g.sel=null;return cwPPSheet(g);}const k=e.cost||{},cost=ppCost(e,g.opt,c),miss=ppPreMiss(e,c),pool=e.rub==='C'?Q.ctcMax-Q.ctc:e.rub==='L'?Q.langMax-Q.lang:0;
    let opt='';if(e.rub==='A')opt=`<div class="field"><label>Activité</label>${pfSeg('cwPPOpt',g.opt,[['p','Principale'],['s','Secondaire']])}${hasPrin&&g.opt==='p'?'<div class="bad small">Une activité principale est déjà choisie : elle sera remplacée.</div>':''}</div>`;
    else if(k.k==='hf'&&k.a!=null&&k.b!=null)opt=`<div class="field"><label>Le contact est</label>${pfSeg('cwPPOpt',g.opt,[['h','Humain'],['f','Fée']])}</div>`;
    else if(k.k==='tm'&&isExoF(c))opt=`<div class="field"><label>Coût appliqué</label>${pfSeg('cwPPOpt',g.opt==='t'?'t':'m',[['m','Fée moderne'],['t','Fée traditionnelle']])}</div>`;
    const ok=!miss.length&&cost<=rest+pool;
    return sheetW('Confirmer un achat',`<div class="shd"><h2>${esc(e.nom)}</h2></div><div class="muted small">${esc(profLab(p))} · ${esc((PP_RUB.find(r=>r[0]===e.rub)||[])[1]||'')}</div>${opt}
      <div class="calc"><span>Coût</span><b>${esc(ppFmt(cost))} PP</b>${pool>0?`<span>${e.rub==='C'?'Points de Contact':'Points de langue'} disponibles</span><b>${esc(ppFmt(pool))}</b>`:''}<span>PP ${esc(profLab(p))} restants</span><b>${esc(ppFmt(rest))}</b></div>
      ${e.prec?`<div class="muted small">${esc(e.prec)}</div>`:''}${miss.length?`<div class="bad small">Prérequis manquant : ${miss.map(ppPreTxt).map(esc).join(', ')}.</div>`:''}${cost>rest+pool?'<div class="bad small">PP insuffisants.</div>':''}
      <div class="field"><label for="cwppp">Précision <span class="muted small">(facultatif)</span></label><input id="cwppp" type="text" data-cwt="ppPrec" value="${esc(g.prec||'')}" autocomplete="off"></div>
      <div class="actions"><button class="btn" data-act="cwPPBack">Retour</button><button class="btn pri" data-act="cwPPOk"${ok?'':' disabled'}>Ajouter</button></div>`);}
  /* Recette lot C : panier commun avec l'achat en jeu */
  const ctx=cwPPCtx(b,g);if(g.step==='cart')return ppCartSheet(g,ctx,'Points de personnage');
  const rows=ppRows(c,p).filter(([,e])=>!e.nocrea&&!e.titre);
  let h=`<div class="shd" style="display:flex;justify-content:space-between;align-items:center;gap:8px"><h2>${esc(profLab(p))}</h2><span class="ppf"><small>PP</small>${esc(ppFmt(rest))}</span></div>
    <div class="field"><input type="search" data-cwt="ppq" value="${esc(g.q||'')}" placeholder="Rechercher dans le tableau…" aria-label="Rechercher dans le tableau"></div>${pfSeg('cwPPRub',g.rub,[['all','Tout'],...PP_RUB.map(r=>[r[0],r[2]])])}`;
  h+=ppCartList(g,ctx,rows);
  return sheetW('Points de personnage',h+`<div class="muted small" style="margin-top:6px">Coche les éléments puis « Valider ». Les éléments marqués « pas à la création » ne sont pas proposés.</div><div class="actions"><button class="btn" data-act="closeSheet">Fermer</button></div>`+(g._bar||''));}
/* Contexte du panier dans l'assistant : PP restants du profil, points de Contact et de langue, activités déjà choisies (remplacées) */
function cwPPCtx(b,g){const d=b.d||{},X=crX(d),Q=crPP(d,X),c=cwPreview(b),p=g.prof,owned={};for(const e of d.pp||[])owned[e.el]=(owned[e.el]||[]).concat(e);
  const act=o=>{const j=Q.items.find(it=>it.e.rub==='A'&&it.e.opt===o);return j?{nom:j.e.nom,x:{id:j.e.el,prof:j.e.prof,rub:'A',opt:o,fort:j.e.fort,fortS:j.e.fortS},refund:j.e.prof===p?j.prof:0}:null;};
  return {c,prof:p,have:Q.av[p]-Q.sp[p],pool:{C:Q.ctcMax-Q.ctc,L:Q.langMax-Q.lang},owned,actP:act('p'),actS:act('s'),crea:true,pfx:'cwPP',ov:false,fort0:Q.fort,
    fortAfter:cart=>{const D=cwCartApply(clone(d),cart,c,p);return crPP(D,X).fort;}};}
/* Ajout du panier au brouillon : une activité principale (ou secondaire) remplace la précédente */
function cwCartApply(D,cart,c,prof){let L=(D.pp||[]).slice();
  for(const k of cart){const e=ppEls()[k.id];if(!e)continue;const opt=e.rub==='A'||(e.cost&&e.cost.k==='hf')?k.opt:(e.cost&&e.cost.k==='tm'&&isExoF(c)?(k.opt==='t'?'t':'m'):''),it={el:k.id,prof,rub:e.rub,nom:e.nom,opt,cost:ppCost(e,opt,c)};
    if((k.prec||'').trim())it.prec=k.prec.trim();if(e.rub==='A'){if(e.fortP!=null)it.fort=e.fortP;if(e.fortS!=null)it.fortS=e.fortS;if(e.spec&&opt==='p'){it.spec=e.spec;const cp=specComp(e.spec);if(cp)it.specK='comp:'+cp;}L=L.filter(x=>!(x.rub==='A'&&x.opt===opt));}
    L.push(it);}
  D.pp=L;return D;}
/* Encart « Le personnage à ce stade » (25/11/2026) : sous l'en-tête, recalculé à chaque choix sur l'aperçu de la fiche (même calcul que le récapitulatif et la fiche validée) */
const CW_DER=['Esquive','Parade','Résistance physique','Résistance psychique','Base mêlée','Base tir'];
function cwVals(b){const c=cwPreview(b),v={};for(const k of CARACS)v[k]=lv(c,'carac:'+k);
  if(b.kind==='feal'){for(const p of PROFILS)v['prof:'+p]=lv(c,'prof:'+p);return {c,v,fs:[]};}
  for(const [n,x] of derived(c,'m'))v[n]=x;v.Fortune=lv(c,'fortune');
  return {c,v,fs:fxIntSrc(c,'fortune').concat(ppFortSrc(c))};}
/* Dernier changement : comparaison avec les valeurs du précédent affichage du même brouillon */
function cwDiff(b,o){const s=S.cwSnap;
  if(!s||s.id!==b.id){S.cwSnap={id:b.id,v:o.v,fs:o.fs};S.cwLast=null;return null;}
  const ch=Object.keys(o.v).filter(k=>o.v[k]!==s.v[k]);
  if(ch.length){const nw=o.fs.filter(x=>!s.fs.includes(x)).map(x=>x.replace(/^[+−-]?\d+\s+/,'').replace(/\s+[+−-]?\d+(\s*\(.*\))?$/,''));
    const t=ch.slice(0,3).map(k=>(k.startsWith('prof:')?profLab(k.slice(5)):k)+' '+sgn(o.v[k]-s.v[k])).join(', ')+(ch.length>3?'…':'')+(nw.length?' · '+nw.join(', '):'');
    S.cwLast={id:b.id,t,keys:ch};S.cwSnap={id:b.id,v:o.v,fs:o.fs};}
  return S.cwLast&&S.cwLast.id===b.id?S.cwLast:null;}
function cwFxBox(b){let o;try{o=cwVals(b);}catch(e){console.error(e);return '';}
  const fe=b.kind==='feal',L=cwDiff(b,o),hi=k=>L&&L.keys.includes(k)?' hi':'',c=o.c,op=!!S.cwOpen;
  const tile=(n,lab,v)=>`<div class="cwfxt${hi(n)}"><span>${esc(lab)}</span><b class="num">${v}</b></div>`;
  let h=`<section class="cwfx2" aria-label="Le personnage à ce stade"><div class="cwfxh2"><span class="muted small">À ce stade${fe?'':` : PdV <b class="num${hi('PdV')}">${o.v.PdV}</b> · Initiative <b class="num${hi('Initiative')}">${o.v.Initiative}</b> · Fortune <b class="num${hi('Fortune')}">${o.v.Fortune}</b>`}</span><button type="button" class="lnk" data-act="cwFx" aria-expanded="${op}">${op?'Replier ▴':'Détail ▾'}</button></div>`; /* UX1 : une ligne */
  if(L&&L.t)h+=`<p class="cwfxl" role="status">Dernier changement : ${esc(L.t)}</p>`;
  if(op){const grid=(t,sub,ks,lab)=>`<div class="cwfxb"><div class="cwgl">${t}${sub?` <small>· ${sub}</small>`:''}</div><div class="cwfxg">${ks.map(k=>tile(k,lab?lab(k):k,o.v[k])).join('')}</div></div>`;
    if(fe)h+=grid('Caractéristiques','',CARACS)+grid('Profils','',PROFILS.map(p=>'prof:'+p),k=>profLab(k.slice(5)));
    else{const d=b.d||{},X=crX(d),R=crRules(),esp=X?Math.max(0,crCarVal(d,X,'Esprit')-R.espSeuil):0,J=fxOf(c).filter(e=>e.t==='jet'),fs=o.fs;
      const row=(n,v,f)=>`<div class="cwrow"><span>${esc(n)}<span class="muted small" style="display:block">${esc(f)}</span></span><b class="num">${v}</b></div>`;
      h+=grid('Autres valeurs dérivées','forme masquée',CW_DER)+grid('Caractéristiques','',CARACS);
      h+=`<div class="cwfxb"><div class="cwgl">Valeurs calculées</div>${row('Points de vie',o.v.PdV,derFormula(c,'m','PdV').replace(/^PdV : /,''))}${row('Initiative',o.v.Initiative,derFormula(c,'m','Initiative').replace(/^Initiative : /,''))}${row('Fortune',o.v.Fortune,fs.length?'dont '+fs.join(', '):'aucune source pour l\'instant (pas de rang de départ)')}${row('Bonus d\'Esprit',esp+' point'+(esp>1?'s':''),'compétences d\'Érudit ou de Savant')}</div>`;
      h+=`<div class="cwfxb"><div class="cwgl">Bonus de circonstance <small>· affichés, jamais ajoutés</small></div>${J.length?J.map(e=>`<div class="cwfxj">${fxChip(e)} ${e.txt?esc(e.txt)+' ':''}<span class="muted small">· ${esc(e.src)}</span></div>`).join(''):'<p class="muted small cwfxs">Aucun pour l\'instant.</p>'}</div>`;}}
  return h+'</section>';}
/* Aperçu de la fiche (récapitulatif, prérequis) */
function cwPreview(b){try{return fxSync(crBuild(b,{id:'apercu-'+b.id}).c);}catch(e){console.error(e);return newChar('apercu','Aperçu','Aperçu','PJ');}}
function cwRecap(b,ck){const st=crSteps(b),todo=st.filter(s=>s[0]!=='recap'&&!(ck[s[0]]||{}).ok),av=st.flatMap(s=>((ck[s[0]]||{}).avert||[]));
  let h=todo.length?cwSec('À compléter',todo.map(s=>`<div class="cwrow"><span><b>${esc(s[1])}</b><span class="muted small" style="display:block">${esc(ck[s[0]].manque.join(' ; '))}</span></span><button type="button" class="chip" data-act="cwGo" data-i="${st.indexOf(s)}">Ouvrir</button></div>`).join('')):`<p class="cwst ok">✓ Toutes les étapes sont complètes</p>`;
  for(const a of av)h+=`<p class="cwst warn">⚠ ${esc(a)}</p>`;
  h+=cwSec('Résumé',crSummary(b).map(([t,v,k])=>{const j=st.findIndex(s=>s[0]===k);return `<div class="cwrow"><span><b>${esc(t)}</b><span class="small" style="display:block">${esc(v||'—')}</span></span>${j>=0?`<button type="button" class="chip" data-act="cwGo" data-i="${j}">Modifier</button>`:''}</div>`;}).join(''));
  if(b.kind!=='feal'){const c=cwPreview(b),D=derived(c,'m');
    h+=cwSec('Valeurs calculées',`<div class="fgrid">${D.filter(([n])=>['PdV','Esquive','Parade','Résistance physique','Résistance psychique'].includes(n)).map(([n,v])=>`<div class="fr"><span>${esc(n)}</span><b class="num">${v}</b></div>`).join('')}<div class="fr"><span>Tricherie</span><b class="num">${tricherie(c)}</b></div><div class="fr"><span>Fortune</span><b class="num">${lv(c,'fortune')}${FORTUNE[lv(c,'fortune')]?' · '+esc(FORTUNE[lv(c,'fortune')][0]):''}</b></div></div>`,'Forme masquée.');
    const J=COMPS_ALL.concat((c.futiles||[]).map(f=>f.nom).filter(Boolean)).map(n=>[n,ppJetChips(c,n)]).filter(x=>x[1]);if(J.length)h+=cwSec('Bonus de circonstance',J.map(([n,x])=>`<div class="cwrow"><span>${esc(n)}</span><span class="ppjets">${x}</span></div>`).join(''),'Achats en PP : affichés, jamais ajoutés au score.');}
  const ok=!todo.length;
  if(b.statut!=='attente')h+=`<div class="cwsend"><button class="btn pri cta" data-act="cwSend"${ok?'':' disabled'}>Envoyer au MJ</button>${ok?'':'<p class="muted small">Disponible quand toutes les étapes sont complètes.</p>'}</div>`;
  if(cwSee(b))h+=`<div class="cwsend">${S.cwDelAsk?`<p class="small">Supprimer ce brouillon ? Rien n'est gardé.</p><div class="actions"><button class="btn" data-act="cwDelNo">Garder</button><button class="btn" style="color:var(--bad)" data-act="cwDelOk">Supprimer le brouillon</button></div>`:`<button class="btn ghost" data-act="cwDel">Supprimer le brouillon</button>`}</div>`;
  return h;}
/* Suppression d'un brouillon : la personne qui crée et la gestion, quel que soit le statut (le signalement « Fiche à valider » disparaît avec lui) */
function cwDelete(b){const B={...S.brouillons};delete B[b.id];S.brouillons=B;persistDel('brouillons/'+b.id);}
function cwDlgSheet(g){const b=S.brouillons&&S.brouillons[g.bid];if(!b||!cwSee(b))return '';const nm=((b.d||{}).ident||{}).court||'';
  if(g.kind==='cwQuit')return sheetW("Quitter l'assistant",`<div class="shd"><h2>Quitter l'assistant</h2></div>
    <button type="button" class="cwopt" data-act="cwQuitKeep"><b>Garder le brouillon</b><span class="muted small">Reprendre plus tard depuis sa tuile</span></button>
    <button type="button" class="cwopt bad" data-act="cwAbandon"><b>Abandonner la création</b><span class="small">Le brouillon est supprimé définitivement</span></button>
    <div class="actions"><button class="btn" data-act="closeSheet">Continuer la création</button></div>`);
  return sheetW('Supprimer le brouillon',`<div class="shd"><h2>Supprimer le brouillon ?</h2></div><p class="small">Le brouillon ${nm.trim()?'de <b>'+esc(nm.trim())+'</b> ':''}sera supprimé définitivement.${b.statut==='attente'?' Il était en attente de validation : le signalement « Fiche à valider » disparaît aussi.':''}</p>
    <div class="actions"><button class="btn" data-act="closeSheet">Annuler</button><button class="btn" style="color:var(--bad);border-color:var(--bad)" data-act="cwDelGo">Confirmer</button></div>`);}
/* Validation par le MJ */
function cwValSheet(g){const b=S.brouillons&&S.brouillons[g.bid];if(!b||!isGest())return '';
  return sheetW('Validation',`<div class="shd"><h2>${esc(cwMeta(b))}</h2></div><div class="muted small">Par ${esc((S.players[b.par]||{}).nom||'?')} · envoyé le ${fmtDate((b.envoye||'').slice(0,10))}</div>
    ${crSummary(b).map(([t,v])=>`<div class="small" style="margin:4px 0"><b>${esc(t)}</b> : ${esc(v||'—')}</div>`).join('')}
    ${b.kind==='feal'?'':`<div class="field"><label for="cwxp">XP de départ</label><input id="cwxp" type="number" min="0" inputmode="numeric" data-cwt="valxp" value="${esc(g.xp)}" style="max-width:120px"></div>`}
    <div class="field"><label for="cwcom">Commentaire <span class="muted small">(affiché en tête de l'assistant en cas de renvoi)</span></label><textarea id="cwcom" rows="3" data-cwt="valcom">${esc(g.com||'')}</textarea></div>
    ${crSendable(b)?'':'<div class="bad small">Des étapes ne sont plus complètes : renvoyer en brouillon.</div>'}
    <div class="actions"><button class="btn" data-act="closeSheet">Fermer</button><button class="btn" data-act="cwBackDraft">Renvoyer en brouillon</button><button class="btn pri" data-act="cwValOk"${crSendable(b)?'':' disabled'}>Valider la fiche</button></div>`);}
function cwValidate(g){const b=S.brouillons&&S.brouillons[g.bid];if(!b||!isGest()||!crSendable(b))return;const court=((b.d.ident||{}).court||'').trim();
  let id=slug(court);while(S.chars[id])id=slug(court);
  const {c,ev}=crBuild(b,{id,xp:b.kind==='feal'?0:g.xp});c.par=b.par||'';for(const x of (c.achats||[]))if(x.ppel)ctcLinkX(x.ppel); /* correctif 26/11 : contacts reliés aux PNJ */c.cree=c.cree||new Date().toISOString();
  saveChar(c);
  if(S.ptr&&S.ptr[b.id]){const im=S.ptr[b.id];S.ptr={...S.ptr,[id]:im};persist('portraits/'+id,{img:im,t:Date.now()});persistDel('portraits/'+b.id);S.ptrV=Date.now();persist('meta/portraits',{v:S.ptrV});} /* UX1 : portrait choisi à l'étape 9 */
  const ow=b.kind==='feal'?'':(b.d.ident||{}).owner;if(ow&&S.players[ow]){const p=clone(S.players[ow]);if(!(p.persos||[]).includes(id)){p.persos=[...(p.persos||[]),id];savePlayer(p);}}
  if(ev)saveEvents([...S.events,ev]);
  const B={...S.brouillons};delete B[b.id];S.brouillons=B;persistDel('brouillons/'+b.id);
  S.dlg=null;navClear();S.view='sheet';S.sel=id;S.shTab=b.kind==='feal'?'por':'prog';window.scrollTo(0,0);render();setTimeout(()=>toast('Fiche validée'),0);}
/* Actions ; renvoie true si traitée */
function cwAct(a,d){if(!/^cw/.test(a))return false;const g=S.dlg;
  const redraw=()=>{S._force=true;render();return true;};
  if(a==='cwNew'){cwNew(d.v);return redraw();}
  if(a==='cwFx'){S.cwOpen=!S.cwOpen;return redraw();}
  if(a==='cwOpen'){const b=S.brouillons&&S.brouillons[d.id];if(!cwSee(b))return true;cwGoTo(b.id,Math.min(b.etape||0,crSteps(b).length-1));S.cwMsg='';return redraw();}
  /* Recette lot C : ✕ Quitter propose de garder le brouillon ou d'abandonner la création (suppression, avec confirmation) */
  if(a==='cwQuit'){const b=cwB();if(b&&cwSee(b)){S.dlg={kind:'cwQuit',bid:b.id};return redraw();}a='cwQuitKeep';}
  if(a==='cwQuitKeep'){S.dlg=null;S.view='team';S.teamSel='pj';S.cwMsg='';S.cwDelAsk=false;window.scrollTo(0,0);return redraw();}
  if(a==='cwAbandon'){const b=g&&g.kind==='cwQuit'&&S.brouillons[g.bid];if(!b)return true;S.dlg={kind:'cwDel',bid:b.id,quit:true};return redraw();}
  if(a==='cwDelAsk'){const b=S.brouillons&&S.brouillons[d.id];if(!cwSee(b))return true;S.dlg={kind:'cwDel',bid:b.id};return redraw();}
  if(a==='cwDelGo'){const b=g&&g.kind==='cwDel'&&S.brouillons[g.bid];if(!b||!cwSee(b))return true;cwDelete(b);S.dlg=null;if(S.view==='crea'&&S.cwId===b.id){S.view='team';S.teamSel='pj';window.scrollTo(0,0);}setTimeout(()=>toast('Brouillon supprimé'),0);return redraw();}
  if(a==='cwGo'){const b=cwB();if(!b)return true;S.cwStep=Math.max(0,Math.min(+d.i,crSteps(b).length-1));S.cwMsg='';S.cwDelAsk=false;
    if(cwCanEd(b)&&S.cwStep>(b.etape||0)){const n=clone(b);n.etape=S.cwStep;cwSave(n);} /* UX1 : étape la plus avancée atteinte */window.scrollTo(0,0);return redraw();}
  if(a==='cwValOpen'){if(!isGest())return true;S.dlg={kind:'cwVal',bid:S.cwId,xp:String(crRules().xpStart),com:''};return redraw();}
  if(a==='cwValOk'){if(g&&g.kind==='cwVal')cwValidate(g);return true;}
  if(a==='cwBackDraft'){if(!g||g.kind!=='cwVal'||!isGest())return true;const b0=S.brouillons[g.bid];if(!b0)return true;const b=clone(b0);b.statut='brouillon';b.com=(g.com||'').trim();cwSave(b);S.dlg=null;setTimeout(()=>toast('Renvoyé en brouillon'),0);return redraw();}
  if(a==='cwPPRub'&&g&&g.kind==='cwPP'){g.rub=d.v;return redraw();}
  if(/^cwPP(Tg|CGo|CBack|COpt|CDel|CBuy)$/.test(a)&&g&&g.kind==='cwPP'){const b=cwB();if(!b||!cwCanEd(b))return true;const ctx=cwPPCtx(b,g);
    if(a==='cwPPCBuy'){const K=ppCartCalc(ctx,g.cart||[]);if(!K.items.length||ppCartErr(ctx,K).length)return true;const c=ctx.c;cwUpd(D=>{cwCartApply(D,g.cart,c,g.prof);});
      const n=K.items.length;S.dlg=null;setTimeout(()=>toast(n>1?n+' éléments ajoutés':'Ajouté'),0);return redraw();}
    ppCartAct(a,d,g,ctx);return redraw();}
  if(a==='cwPPPick'&&g&&g.kind==='cwPP'){const e=ppEls()[d.id];if(!e)return true;g.sel=d.id;g.prec='';const b=cwB(),hp=((b&&b.d.pp)||[]).some(x=>x.rub==='A'&&x.opt==='p');g.opt=e.rub==='A'?(hp?'s':'p'):(e.cost&&e.cost.k==='hf'?(e.cost.a==null?'f':'h'):(e.cost&&e.cost.k==='tm'?'m':''));return redraw();}
  if(a==='cwPPBack'&&g&&g.kind==='cwPP'){g.sel=null;return redraw();}
  if(a==='cwPPOpt'&&g&&g.kind==='cwPP'){g.opt=d.v;return redraw();}
  if(a==='cwPPOk'&&g&&g.kind==='cwPP'){const e=ppEls()[g.sel],b=cwB();if(!e||!b)return true;const c=cwPreview(b),cost=ppCost(e,g.opt,c);if(ppPreMiss(e,c).length)return true;
    const opt=e.rub==='A'||(e.cost&&e.cost.k==='hf')?g.opt:(e.cost&&e.cost.k==='tm'&&isExoF(c)?(g.opt==='t'?'t':'m'):''),it={el:g.sel,prof:g.prof,rub:e.rub,nom:e.nom,opt,cost};
    if((g.prec||'').trim())it.prec=g.prec.trim();if(e.rub==='A'){if(e.fortP!=null)it.fort=e.fortP;if(e.fortS!=null)it.fortS=e.fortS;if(e.spec&&opt==='p'){it.spec=e.spec;const cp=specComp(e.spec);if(cp)it.specK='comp:'+cp;}}
    cwUpd(D=>{let L=(D.pp||[]).slice();if(opt==='p'&&e.rub==='A')L=L.map(x=>x.rub==='A'&&x.opt==='p'?{...x,opt:'s'}:x);L.push(it);D.pp=L;});S.dlg=null;setTimeout(()=>toast('Ajouté'),0);return redraw();}
  if(S.visit)return true;const b=cwB();if(!b)return true;
  if(a==='cwDel'){S.cwDelAsk=true;return redraw();}if(a==='cwDelNo'){S.cwDelAsk=false;return redraw();}
  if(a==='cwDelOk'){if(!cwSee(b))return true;cwDelete(b);S.cwDelAsk=false;S.view='team';S.teamSel='pj';setTimeout(()=>toast('Brouillon supprimé'),0);return redraw();}
  if(a==='cwSend'){if(!cwCanEd(b)||!crSendable(b))return true;const n=clone(b);n.statut='attente';n.envoye=new Date().toISOString();cwSave(n);S.view='team';S.teamSel='pj';window.scrollTo(0,0);setTimeout(()=>toast('Envoyé au MJ'),0);return redraw();}
  if(a==='cwSpOpen'){S.cwSp={...(S.cwSp||{}),[d.k]:!(S.cwSp||{})[d.k]};return redraw();}
  if(a==='cwFold'){S.cwFold={...(S.cwFold||{}),[d.k]:!(S.cwFold||{})[d.k]};return redraw();}
  if(a==='cwPPOpen'){if(!cwCanEd(b))return true;S.dlg={kind:'cwPP',bid:b.id,prof:d.v,rub:'all',q:'',sel:null};return redraw();}
  if(!cwCanEd(b))return true;S.cwMsg='';
  if(a==='cwSitF'){if(!cwUpd(b=>{const F=b.d.situF=b.d.situF||{},L=F[d.k]||[];F[d.k]=L.includes(d.v)?L.filter(x=>x!==d.v):[...L,d.v];}))return true;return redraw();}
  if(a==='cwKind'){const k=d.v==='feal'?'feal':'pj';if(b.kind!==k){const n=clone(b);n.kind=k;cwSave(n);}return redraw();}
  if(a==='cwRace'){cwUpd(D=>{const r=crRaceSet(D,d.v);Object.keys(D).forEach(x=>delete D[x]);Object.assign(D,r.d);if(r.lost.length)S.cwMsg='Race changée : '+r.lost.join(', ')+' retirés (choix de l\'ancienne race).';});return redraw();}
  if(a==='cwSet'){cwUpd(D=>{cwPath(D,d.p,d.n?+d.v:d.v);if(d.p==='maj'||d.p==='min'){const t={...(D.traits||{})};t[d.p]='';D.traits=t;}});return redraw();}
  if(a==='cwPw'){cwUpd(D=>{const L=(D.pw||[]).slice(),i=+d.i,j=L.findIndex(o=>o.i===i);if(j>=0)L.splice(j,1);else if(L.length<crRules().feStart)L.push({i,id:d.id});else return false;D.pw=L;});return redraw();}
  if(a==='cwAt'){cwUpd(D=>{const L=(D.atouts||[]).slice(),j=L.findIndex(x=>x.nom===d.nom);if(j>=0)L.splice(j,1);else if(L.length<crRules().atStart)L.push({nom:d.nom,src:'race'});else return false;D.atouts=L;});return redraw();}
  if(a==='cwAtAdd'){const v=((S.cwTmp||{}).at||'').trim();if(!v)return true;cwUpd(D=>{const L=(D.atouts||[]).slice();if(L.length>=crRules().atStart||L.some(x=>nrmA(x.nom)===nrmA(v)))return false;L.push({nom:v,src:'libre'});D.atouts=L;});S.cwTmp={...(S.cwTmp||{}),at:''};return redraw();}
  if(a==='cwAtDel'){cwUpd(D=>{D.atouts=(D.atouts||[]).filter(x=>x.nom!==d.nom);});return redraw();}
  if(a==='cwInc'){const dv=+d.dv,f=d.f,k=d.k;cwUpd(D=>{const X=crX(D);
      if(f==='car'){const l=crCarLim(D,X,k),v=crCarVal(D,X,k)+dv;if(v<l.min||v>l.max)return false;D.car={...(D.car||{}),[k]:v};}
      else if(f==='comps'){const c=crComps(D,X).find(x=>x.nom===k);if(!c)return false;const v=c.cur+dv;if(v<c.start||v>c.cap)return false;D.comps={...(D.comps||{}),[k]:v};}
      else if(f==='futV'){const x=crFutAll(D,X).find(y=>y.k===k);if(!x)return false;const v=x.cur+dv;if(v<x.start||v>x.cap)return false;D.futV={...(D.futV||{}),[k]:v};}
      else if(f==='futL'){const i=+k.slice(1),L=(D.futL||[]).slice(),x=L[i];if(!x)return false;const v=(+x.cur||0)+dv;if(v<0||v>crRules().compMaxN)return false;L[i]={...x,cur:v};D.futL=L;}
      else if(f==='fealProf'){const R=crRules(),P={...(D.fealProf||{})},v=(+P[k]||0)+dv,tot=PROFILS.reduce((t,p)=>t+(+P[p]||0),0)+dv;if(v<0||v>R.fealProfMax||tot>R.fealProf)return false;P[k]=v;D.fealProf=P;}
      else return false;});return redraw();}
  if(a==='cwFeCar'){cwUpd(D=>{const V={...(D.fealCar||{})};if(String(V[d.k])===d.v)delete V[d.k];else V[d.k]=+d.v;D.fealCar=V;});return redraw();}
  if(a==='cwFeTrP'){cwUpd(D=>{D.traits={...(D.traits||{}),maj:{p:d.v,n:''}};});return redraw();}
  if(a==='cwFeTr'){cwUpd(D=>{D.traits={...(D.traits||{}),maj:{p:d.p,n:d.v}};});return redraw();}
  if(a==='cwXY'){cwUpd(D=>{D.xy={...(D.xy||{}),[d.k]:d.v};});return redraw();}
  if(a==='cwFutAdd'){cwUpd(D=>{D.futL=[...(D.futL||[]),{nom:'',cur:0}];});return redraw();}
  if(a==='cwFutDel'){cwUpd(D=>{const i=+d.i;D.futL=(D.futL||[]).filter((x,j)=>j!==i);D.specs=(D.specs||[]).filter(s=>(s.key||'')!=='fut:l'+i).map(s=>{const m=(s.key||'').match(/^fut:l(\d+)$/);return m&&+m[1]>i?{...s,key:'fut:l'+(+m[1]-1)}:s;});});return redraw();}
  if(a==='cwSpAdd'){const T=S.cwTmp||{},nom=((T['sp:'+d.k]||'').trim()||(T['spsel:'+d.k]||'').trim());if(!nom)return true;
    cwUpd(D=>{const L=(D.specs||[]).slice();if(L.some(s=>s.key===d.k&&nrmS(s.nom)===nrmS(nom)))return false;L.push({key:d.k,nom,mm:nrm(nom)==='mauvaise main'});D.specs=L;});S.cwTmp={...T,['sp:'+d.k]:'',['spsel:'+d.k]:''};return redraw();}
  if(a==='cwSpDel'){cwUpd(D=>{D.specs=(D.specs||[]).filter((s,i)=>i!==+d.i);});return redraw();}
  if(a==='cwPPDel'){cwUpd(D=>{D.pp=(D.pp||[]).filter((x,i)=>i!==+d.i);});return redraw();}
  return true;}
function cwPath(o,path,v){const ks=path.split('.');for(let i=0;i<ks.length-1;i++){const k=ks[i],nx=ks[i+1],arr=/^\d+$/.test(nx);o[k]=o[k]&&typeof o[k]==='object'?(Array.isArray(o[k])?o[k].slice():{...o[k]}):(arr?[]:{});o=o[k];}o[ks[ks.length-1]]=v;}
/* Saisies : texte enregistré à la sortie du champ ; listes déroulantes et cases tout de suite */
function cwInput(t,ev){const ds=t.dataset;
  if(ds.cwt!==undefined){S.cwTmp={...(S.cwTmp||{}),[ds.cwt]:t.value};const g=S.dlg;
    if(g&&g.kind==='cwPP'){if(ds.cwt==='ppq'){g.q=t.value;if(ev==='input'){S._force=true;renderSheet();const i=document.querySelector('#sheetRoot [data-cwt="ppq"]');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length);}}}if(ds.cwt==='ppPrec')g.prec=t.value;}
    if(g&&g.kind==='cwVal'){if(ds.cwt==='valxp')g.xp=t.value;if(ds.cwt==='valcom')g.com=t.value;}
    return true;}
  if(ds.cwck!==undefined){if(ev!=='change')return true;cwUpd(D=>{D[ds.cwck]=!!t.checked;});S._force=true;render();return true;}
  if(ds.cwf===undefined)return false;const b0=cwB();if(!cwCanEd(b0))return true;
  const v=ds.num?(t.value===''?'':+t.value):t.value;
  if(ev==='input'&&t.tagName!=='SELECT'){const b=clone(b0);b.d=b.d||{};cwPath(b.d,ds.cwf,v);S.brouillons={...S.brouillons,[b.id]:b};S.cwPend=b;return true;}
  const b=clone(b0);b.d=b.d||{};cwPath(b.d,ds.cwf,v);S.cwPend=null;cwSave(b);S._force=true;render();return true;}

/* 20/12 : appui sur une notification « Évolution » → fiche du PJ, onglet Progrès, historique des achats */
function evoHashGo(){const id=window.__openEvo;if(!id||!S.ready||!S.playersReady||!S.id||S.id.state!=='ok')return;window.__openEvo=null;
  if(!S.chars[id])return;S.view='sheet';S.sel=id;S.shTab='prog';S._force=true;setTimeout(()=>{render();setTimeout(()=>{const e=document.getElementById('cb-pg-hist');if(e&&e.scrollIntoView)e.scrollIntoView({block:'start'});},60);},0);}
