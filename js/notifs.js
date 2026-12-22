/* La belle appli — Paramètres › Notifications (20/12/2026)
   Réglages de toute la table (MJ et gestion : canEdit) : interrupteur par type, titre et texte modifiables avec des champs [Nom].
   Document meta/notifs { t: { <type>: { off?, title?, body?, body2? } }, at } : seuls les écarts au texte d'origine sont gardés.
   La fonction notify (v18) lit le même document ; NT_DEF est recopié à l'identique dans notify-index.ts (test notifs-params). */
// [NT_DEF:début]
const NT_DEF=[
  {k:'prop',g:'Planning',nom:'Date proposée',dest:"Toute la table, sauf l'auteur",title:'Nouvelle date proposée',body:'[Auteur] propose [Jour][Type]. Tu viens ?',
    f:[['Auteur','nom de qui propose','Joe'],['Jour','jour et créneau','samedi 9 janvier, soirée'],['Type','type de partie entre parenthèses (vide sinon)',' (scénario)']]},
  {k:'valid',g:'Planning',nom:'Date validée',dest:"Toute la table, sauf l'auteur",title:'Date validée',body:'Partie le [Jour][Type].',
    f:[['Jour','jour et créneau','samedi 9 janvier, soirée'],['Type','type de partie entre parenthèses (vide sinon)',' (scénario)']]},
  {k:'refus',g:'Planning',nom:'Date écartée',dest:'Toute la table, sauf le MJ',title:'Date écartée',body:"[Auteur] n'est pas disponible le [Jour] : la date proposée est écartée.",
    f:[['Auteur','« Le Docte » pour un compte MJ','Le Docte'],['Jour','jour et créneau','samedi 9 janvier, soirée']]},
  {k:'reminder',g:'Planning',nom:'Rappel la veille',dest:'Toute la table · envoi programmé',title:'Partie demain !',body:'Rappel : [Jour][Type].',
    f:[['Jour','jour et créneau','samedi 9 janvier, soirée'],['Type','type de partie entre parenthèses (vide sinon)',' (scénario)']]},
  {k:'secLot',g:'Secrets',nom:'Lot de secrets révélé',dest:'Toute la table, sauf le MJ',title:'[Révélations]',body:'[Découvertes] : [Secrets].[XP]',
    f:[['Révélations','« Révélations sur les secrets » ou « Découverte révélée »','Révélations sur les secrets'],['Découvertes','« 3 découvertes révélées » ou « Une découverte révélée »','3 découvertes révélées'],['Secrets','secrets concernés','Secret II, Secret V'],['XP',"« La table gagne n XP de groupe. » (vide sans XP)",' La table gagne 6 XP de groupe.']]},
  {k:'secProp',g:'Secrets',sg:'Propositions de découverte',nom:'Proposition de découverte',dest:'Comptes MJ',title:'Proposition de découverte',body:'[Auteur] propose un [Élément] pour le Secret [Secret]',
    f:[['Auteur','nom de qui propose','Emilie'],['Élément','« titre » ou « indice »','indice'],['Secret','numéro du secret','III']]},
  {k:'secRej',g:'Secrets',sg:'Propositions de découverte',nom:'Proposition rejetée',dest:'Son auteur',title:'Proposition rejetée',body:"Le MJ a rejeté ta proposition [d'élément] pour le Secret [Secret]",
    f:[["d'élément","« de titre » ou « d'indice »","d'indice"],['Secret','numéro du secret','III']]},
  {k:'secAcc',g:'Secrets',sg:'Propositions de découverte',nom:'Proposition acceptée',dest:'Toute la table, sauf le MJ',title:'Découverte révélée',body:"[L'élément] du Secret [Secret] a été révélé grâce à une proposition de [Auteur].[XP]",
    f:[["L'élément","« Le titre » ou « Un indice »",'Un indice'],['Secret','numéro du secret','III'],['Auteur','nom de qui a proposé','Emilie'],['XP',"« La table gagne n XP de groupe. » (vide sans XP)",' La table gagne 2 XP de groupe.']]},
  {k:'jrEnt',g:'Carnets et Chronique',nom:'Nouvelle entrée de carnet',dest:'Joueur du PJ ou participants + MJ',title:'Nouvelle entrée',body:'[Auteur] a ajouté une entrée [Carnet]',
    f:[['Auteur','« Le Docte » pour un compte MJ','Alice'],['Carnet','« au journal … » ou « à la quête … »','à la quête La clé d\'émeraude']]},
  {k:'scene',g:'Carnets et Chronique',nom:'Nouvelle scène',dest:"Joueurs de tous les PJ, sauf l'auteur",title:'Nouvelle scène',body:'[Auteur] a ajouté « [Scène] »[Événement]',
    f:[['Auteur','« Le Docte » pour un compte MJ','Le Docte'],['Scène','titre de la scène','Le bal masqué'],['Événement','« à <événement> » (vide sinon)',' à Poudre aux yeux']]},
  {k:'embEnv',g:'Carnets et Chronique',sg:'Scènes à embranchements',nom:'Scène à jouer',dest:'Joueur du PJ',title:'[Scène] à jouer',body:'[PJ] a une scène en distanciel disponible : [Scène]',
    f:[['PJ','nom court du PJ','Kerian'],['Scène','titre de la scène',"Une lueur à l'étage"]]},
  {k:'embFin',g:'Carnets et Chronique',sg:'Scènes à embranchements',nom:'Scène terminée',dest:'MJ auteur de la scène',title:'Scène terminée',body:'[PJ] a terminé « [Scène] ».',
    f:[['PJ','nom court du PJ','Kerian'],['Scène','titre de la scène',"Une lueur à l'étage"]]},
  {k:'embAnn',g:'Carnets et Chronique',sg:'Scènes à embranchements',nom:'Choix à refaire',dest:'Joueur du PJ',title:'Choix à refaire',body:'Un choix de « [Scène] » est à refaire.',
    f:[['PJ','nom court du PJ','Kerian'],['Scène','titre de la scène',"Une lueur à l'étage"]]},
  {k:'evo',g:'Personnages',nom:"Évolution d'un PJ",dest:"Comptes MJ, sauf l'auteur",title:'Évolution de [PJ]',body:'[Auteur] a fait évoluer [PJ] : [Évolutions]',body2:'[PJ] : évolution annulée',l2:"Texte à l'annulation (mise à jour silencieuse)",
    f:[['Auteur','« Le Docte » pour un compte MJ','Joe'],['PJ','nom court du PJ','Kerian'],['Évolutions','ce qui a évolué dans la journée','Druidisme 2 → 3 · Spécialité (Botanique)']]},
];
// [NT_DEF:fin]
const ntCfg=()=>(S.ntCfg&&S.ntCfg.t)||{};
const ntDef=k=>NT_DEF.find(x=>x.k===k);
const ntOn=k=>!(ntCfg()[k]||{}).off;
const ntTxt=(k,w)=>{const o=ntCfg()[k]||{},d=ntDef(k);return (o[w]!=null&&String(o[w]).trim())?o[w]:d[w];};
const ntMod=k=>{const o=ntCfg()[k]||{};return ['title','body','body2'].some(w=>o[w]!=null&&String(o[w]).trim());};
const ntFill=(s,d)=>String(s||'').replace(/\[([^\]]+)\]/g,(m,n)=>{const f=d.f.find(x=>x[0]===n);return f?f[2]:m;});
function ntPut(fn){if(!canEdit())return;const n=clone(S.ntCfg||{t:{}});n.t=n.t||{};fn(n.t);for(const k of Object.keys(n.t))if(!Object.keys(n.t[k]).length)delete n.t[k];n.at=Date.now();S.ntCfg=n;persist('meta/notifs',n);render();}
const NT_SW=(on,act,attrs,lab,dis)=>`<button type="button" class="tgb" data-act="${act}" ${attrs} role="switch" aria-checked="${on}"${dis?' disabled':''} aria-label="${esc(lab)}"><span class="tg${on?' on':''}"></span></button>`;
function ntRow(d,E){const open=S.ntEd===d.k;
  return `<div class="ntl${open?' open':''}"><span class="ntn"><b>${esc(d.nom)}${ntMod(d.k)?'<span class="ntmod">modifié</span>':''}</b><small>${esc(d.dest)}</small></span>
    <button type="button" class="ntpen" data-act="ntEd" data-k="${d.k}" aria-expanded="${open}" aria-label="${open?'Fermer':'Modifier'} le texte : ${esc(d.nom)}">${open?'⌃':'✎'}</button>${NT_SW(ntOn(d.k),'ntTog',`data-k="${d.k}"`,d.nom,!E)}</div>${open?ntEditor(d,E):''}`;}
function ntEditor(d,E){const g=S.ntDr&&S.ntDr.k===d.k?S.ntDr:(S.ntDr={k:d.k,title:ntTxt(d.k,'title'),body:ntTxt(d.k,'body'),body2:d.body2?ntTxt(d.k,'body2'):''});const dis=E?'':' disabled';
  const fld=(w,lab)=>`<label class="ntlb" for="nt-${w}">${esc(lab)}</label><input id="nt-${w}" type="text" data-ntf="${w}" value="${esc(g[w])}"${dis} autocomplete="off">`;
  return `<div class="nted">${fld('title','Titre')}${fld('body','Texte')}${d.body2?fld('body2',d.l2):''}
    ${E?`<div class="ntlb">Insérer un champ</div><div class="ntchips">${d.f.map(f=>`<button type="button" data-act="ntIns" data-f="${esc(f[0])}" title="${esc(f[1])}">[${esc(f[0])}]</button>`).join('')}</div>`:''}
    <div class="ntlb">Champs</div><div class="ntfh small muted">${d.f.map(f=>`<span class="nttk">[${esc(f[0])}]</span> ${esc(f[1])}`).join(' · ')}</div>
    <div class="ntlb">Aperçu sur le téléphone</div><div class="ntpv" id="ntPv">${ntPv(d,g)}</div>
    ${E?`<div class="ntacts"><button type="button" class="ntreset" data-act="ntReset">Rétablir le texte d'origine</button><span class="ntbtns"><button type="button" class="btn ghost" data-act="ntEd" data-k="${d.k}">Annuler</button><button type="button" class="btn pri" data-act="ntSave">Enregistrer</button></span></div>`:''}</div>`;}
function ntPv(d,g){return `<img src="icon-192.png" alt="" width="28" height="28"><span><b>${esc(ntFill(g.title||d.title,d))}</b>${esc(ntFill(g.body||d.body,d))}${d.body2?`<em>${esc(ntFill(g.body2||d.body2,d))}</em>`:''}</span>`;}
function ntParams(){const E=canEdit(),G=[...new Set(NT_DEF.map(d=>d.g))];
  let h=`<div class="muted small" style="margin:2px 0 10px">Réglages de toute la table${E?'':' (lecture seule : réservé au MJ et à la gestion)'}. Les destinataires sont fixés par l'appli ; un type coupé n'envoie plus rien.</div>`;
  for(const g of G){h+=`<div class="pgrp">${esc(g)}</div><div class="ntgrp">`;const L=NT_DEF.filter(d=>d.g===g),done=new Set();
    for(const d of L){if(done.has(d.k))continue;
      if(d.sg){const SG=L.filter(x=>x.sg===d.sg);SG.forEach(x=>done.add(x.k));const op=!!(S.ntSg||{})[d.sg],on=SG.some(x=>ntOn(x.k));
        h+=`<div class="ntl ntsg"><span class="ntn"><b>${esc(d.sg)}${SG.some(x=>ntMod(x.k))?'<span class="ntmod">modifié</span>':''}</b><small>${SG.length} types : ${SG.map(x=>esc(({secProp:'proposée',secRej:'rejetée',secAcc:'acceptée',embEnv:'à jouer',embFin:'terminée',embAnn:'choix à refaire'})[x.k]||x.nom)).join(' · ')}</small></span>
          <button type="button" class="ntpen" data-act="ntSg" data-g="${esc(d.sg)}" aria-expanded="${op}" aria-label="${op?'Replier':'Déplier'} : ${esc(d.sg)}">${op?'⌃':'⌄'}</button>${NT_SW(on,'ntTogG',`data-g="${esc(d.sg)}"`,d.sg,!E)}</div>`;
        if(op)h+=`<div class="ntsub">${SG.map(x=>ntRow(x,E)).join('')}</div>`;}
      else{done.add(d.k);h+=ntRow(d,E);}}
    h+='</div>';}
  return h;}
const ntSum=()=>{const n=NT_DEF.filter(d=>ntOn(d.k)).length;return `${n} / ${NT_DEF.length} actives${NT_DEF.some(d=>ntMod(d.k))?' · textes modifiés':''}`;};
function ntAct(a,d){
  if(a==='ntEd'){S.ntEd=S.ntEd===d.k?null:d.k;S.ntDr=null;render();return true;}
  if(a==='ntSg'){S.ntSg={...(S.ntSg||{}),[d.g]:!(S.ntSg||{})[d.g]};render();return true;}
  if(a==='ntTog'){if(!canEdit())return true;const on=ntOn(d.k);ntPut(t=>{const o=t[d.k]={...(t[d.k]||{})};if(on)o.off=true;else delete o.off;});toast(on?'Notification coupée':'Notification activée');return true;}
  if(a==='ntTogG'){if(!canEdit())return true;const K=NT_DEF.filter(x=>x.sg===d.g).map(x=>x.k),on=K.some(ntOn);ntPut(t=>{for(const k of K){const o=t[k]={...(t[k]||{})};if(on)o.off=true;else delete o.off;}});toast(on?'Notifications coupées':'Notifications activées');return true;}
  if(a==='ntIns'){const w=S.ntFoc||'body',el=document.getElementById('nt-'+w);if(!el||!S.ntDr)return true;const tk='['+d.f+']',s=el.selectionStart??el.value.length,e=el.selectionEnd??s;
    el.value=el.value.slice(0,s)+tk+el.value.slice(e);S.ntDr[w]=el.value;el.focus();try{el.setSelectionRange(s+tk.length,s+tk.length);}catch(x){}ntPvUp();return true;}
  if(a==='ntReset'){const g=S.ntDr,df=g&&ntDef(g.k);if(!df)return true;g.title=df.title;g.body=df.body;g.body2=df.body2||'';for(const w of ['title','body','body2']){const el=document.getElementById('nt-'+w);if(el)el.value=g[w];}ntPvUp();return true;}
  if(a==='ntSave'){const g=S.ntDr,df=g&&ntDef(g.k);if(!df||!canEdit())return true;
    ntPut(t=>{const o=t[g.k]={...(t[g.k]||{})};for(const w of ['title','body','body2']){if(w==='body2'&&!df.body2)continue;const v=String(g[w]||'').trim();if(!v||v===df[w])delete o[w];else o[w]=v;}});
    S.ntEd=null;S.ntDr=null;render();toast('Enregistré');return true;}
  return false;}
function ntPvUp(){const g=S.ntDr,df=g&&ntDef(g.k),el=document.getElementById('ntPv');if(df&&el)el.innerHTML=ntPv(df,g);}
if(typeof document!=='undefined'&&document.addEventListener){
  document.addEventListener('input',ev=>{const t=ev.target;if(!t||!t.dataset||!t.dataset.ntf||!S.ntDr)return;S.ntDr[t.dataset.ntf]=t.value;ntPvUp();});
  document.addEventListener('focusin',ev=>{const t=ev.target;if(t&&t.dataset&&t.dataset.ntf)S.ntFoc=t.dataset.ntf;});}
