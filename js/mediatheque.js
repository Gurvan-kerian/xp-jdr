/* La belle appli — Médiathèque (lot du 20/12/2026)
   Une image = une entrée media/<im-id> : grande image unique dans la table images (id im-…), nom, catégories ajoutées, mots-clés, « Sur l'image ».
   Les clés d'emplacement existantes (ill-<t>-<id>, gal-<id>-<aléa>, gal-ronce-…, br-<id>, ill-acc-qui, ill-txt-…, id d'un personnage) sont gardées :
   chaque emplacement garde sa vignette cadrée (portraits/<clé>) et pointe vers l'image par media.use[<clé>].
   DB.img est enveloppé (mdWrap) : get(clé) lit la grande image de l'image résolue, set(clé, …) crée une image, del(clé) retire l'emplacement sans supprimer l'image. */
const MD_CATS=[['per','Personnages'],['lieu','Lieux'],['carte','Cartes'],['obj','Objets'],['sc','Scènes'],['pw','Pouvoirs et capacités'],['ev','Événements'],['org','Organisations et familles'],['aut','Autre']];
const MD_CL=Object.fromEntries(MD_CATS);
const MD_GEN={lieu:'lieu',carte:'carte',objet:'obj',evenement:'ev',campagne:'ev',scene:'sc',chrono:'ev',org:'org',famille:'org',art:'pw',bete:'per',regle:'aut'};
const MD_ROLES={por:'Portrait',fm:'Forme masquée',fd:'Forme démasquée',pri:'Image principale'};
let MEDIA_OF={},MD_RAW=null,MD_TXT=null,MD_TXT_T=0;
const mdNewId=()=>'im-'+Date.now().toString(36)+Math.floor(Math.random()*1e6).toString(36);
const mdAll=()=>S.media||{};
function mdIndex(){const M={};for(const [id,m] of Object.entries(mdAll()))for(const k of Object.keys((m&&m.use)||{}))M[k]=id;MEDIA_OF=M;MD_TXT=null;
  /* 20/12 : une grande image demandée avant l'arrivée de la médiathèque (FI_ASK, une seule demande) est redemandée sous son image */
  if(typeof FI_ASK!=='undefined'&&typeof FI_BIG!=='undefined')for(const k of [...FI_ASK])if(M[k]&&!FI_BIG[k])FI_ASK.delete(k);}
/* ---------- enveloppe de DB.img ---------- */
function mdWrap(db){if(!db||!db.img||db.img.md)return;const raw=db.img;MD_RAW=raw;
  db.img={md:true,raw,get:k=>raw.get(MEDIA_OF[k]||k),set:(k,data,w,h)=>mdNew(k,data,w,h),del:k=>{mdUnuse(k);return Promise.resolve();}};}
/* ---------- emplacements : propriétaire, catégorie, visibilité ---------- */
function mdTxtOwners(){if(MD_TXT&&Date.now()-MD_TXT_T<3000)return MD_TXT;const out={},re=/@\[img:(ill-txt-[^|\]]+)/g;
  const scan=(o,w)=>{let s;try{s=JSON.stringify(o);}catch(e){return;}if(!s||s.indexOf('@[img:ill-txt-')<0)return;let m;re.lastIndex=0;while((m=re.exec(s)))if(!out[m[1]])out[m[1]]=w;};
  for(const f of Object.values(S.fiches||{}))scan(f,{o:{t:'fiche',id:f.id}});
  for(const c of Object.values(S.chars||{}))scan(c,{o:{t:'perso',id:c.id}});
  for(const j of Object.values(S.jour||{}))scan(j,{o:{t:'jour',id:j.id}});
  (S.secrets||[]).forEach((x,i)=>scan(x,{o:{t:'secret',n:i},lab:'Secret'}));
  scan(S.rgCfg,{o:{t:'regles',k:''},lab:'Règles'});scan(S.races,{o:null,lab:'Races'});scan(S.pouvoirs,{o:null,lab:'Pouvoirs'});scan(S.capacites,{o:null,lab:'Capacités'});
  for(const t of Object.values(S.trame||{}))scan(t,{o:{t:'trame',id:t.id},lab:'La Trame'});
  MD_TXT=out;MD_TXT_T=Date.now();return out;}
const mdOwnId=(k,pre,M)=>{let best='';for(const id of Object.keys(M||{}))if(k.startsWith(pre+id+'-')&&id.length>best.length)best=id;return best;};
function mdSlot(k){const F=S.fiches||{},C=S.chars||{},G=isGest();
  const fi=(id,role,cat)=>{const f=F[id];if(!f)return {cat:cat||'aut',lab:'Fiche supprimée',role,o:null,see:G,hid:true};return {cat:cat||MD_GEN[f.genre]||'aut',lab:f.nom||'?',role,o:{t:'fiche',id},see:fiSee(f),hid:f.vis!=='rev'};};
  const ch=(id,role)=>{const c=C[id];if(!c)return {cat:'per',lab:'Personnage supprimé',role,o:null,see:G,hid:true};return {cat:'per',lab:pnName(c),role,o:{t:'perso',id},see:vis(c),hid:c.type==='PNJ'&&typeof pnRev==='function'&&!pnRev(c)};};
  const roleOf=(c,k)=>{if(!c)return 'Galerie';const R=Object.keys(MD_ROLES).filter(r=>gaRole(c,r)===k);return R.length?R.map(r=>MD_ROLES[r]).join(', '):'Galerie';};
  let m;
  if(typeof ACC_IMG!=='undefined'&&k===ACC_IMG)return {cat:'sc',lab:'Accueil',role:'Bandeau',o:null,see:true,hid:false};
  if(/^gal-ronce-/.test(k))return {cat:'sc',lab:typeof RON_T!=='undefined'?RON_T:'Galerie de la table',role:'Galerie de la table',o:{t:'ronce'},see:true,hid:false};
  if(/^ill-txt-/.test(k)){const w=mdTxtOwners()[k];if(!w)return {cat:'aut',lab:'Texte',role:'Image dans un texte',o:null,see:true,hid:false};
    if(w.o&&w.o.t==='fiche')return fi(w.o.id,'Image dans le texte');if(w.o&&w.o.t==='perso')return ch(w.o.id,'Image dans le texte');
    if(w.o&&w.o.t==='jour'){const j=(S.jour||{})[w.o.id];return {cat:'ev',lab:j?j.nom:'Carnet',role:'Image dans le texte',o:j?w.o:null,see:!!j&&jrCanRead(j),hid:false};}
    return {cat:'aut',lab:w.lab||'Texte',role:'Image dans le texte',o:w.o,see:true,hid:false};}
  if((m=/^ill-rg-/.exec(k))){const id=mdOwnId(k,'ill-rg-',F);return id?{...fi(id,'Page du livre','aut'),o:{t:'fiche',id}}:{cat:'aut',lab:'Règles',role:'Page du livre',o:null,see:true,hid:false};}
  if((m=/^ill-(masque|demasque)-(.+)$/.exec(k)))return ch(m[2],m[1]==='masque'?'Forme masquée':'Forme démasquée');
  if((m=/^ill-([a-z]+)-(.+)$/.exec(k))){const t=m[1],id=m[2];
    if(t==='fiche'){const f=F[id];return fi(id,f&&f.genre==='carte'?'Carte':'En-tête');}
    if(t==='carte')return fi(id,'Carte','carte');
    if(t==='spec'){const f=Object.values(F).find(x=>(x.spec||[]).some(s=>s.id===id));return f?fi(f.id,'Spécimen','per'):{cat:'per',lab:'Spécimen',role:'Spécimen',o:null,see:G,hid:true};}
    if(t==='sort'){const f=Object.values(F).find(x=>(x.sorts||[]).some(s=>s.id===id));return f?fi(f.id,'Sort','pw'):{cat:'pw',lab:'Sort',role:'Sort',o:null,see:G,hid:true};}
    if(t==='pw'||t==='cap'){const M=t==='pw'?S.pouvoirs:S.capacites,e=M&&M[id];return {cat:'pw',lab:e?e.nom||id:(t==='pw'?'Pouvoir':'Capacité')+' supprimé'+(t==='pw'?'':'e'),role:'Illustration',o:e?{t,id}:null,see:!!e&&elSeen(t,id),hid:false};}
    if(t==='jr'){const j=(S.jour||{})[id];return {cat:'ev',lab:j?j.nom:'Carnet supprimé',role:'Image',o:j?{t:'jour',id}:null,see:!!j&&jrCanRead(j),hid:false};}
    if(t==='race'){const cr=crById(id),x=cr&&raceRec(cr);return {cat:'per',lab:x?(x.sing||cr.nom):'Race supprimée',role:'Illustration',o:cr?{t:'race',id}:null,see:!!cr&&raceVisible(cr,x),hid:!!cr&&!(x.eye||{}).fiche};}
    return {cat:'aut',lab:k,role:'Illustration',o:null,see:true,hid:false};}
  if(/^gal-/.test(k)){const cid=mdOwnId(k,'gal-',C);if(cid){const r=ch(cid,roleOf(C[cid],k));return r;}const fid=mdOwnId(k,'gal-',F);if(fid)return fi(fid,'Galerie');return {cat:'aut',lab:'Galerie',role:'Galerie',o:null,see:true,hid:false};}
  if(/^br-/.test(k)){const b=(S.brouillons||{})[k.slice(3)];return {cat:'per',lab:b?((b.court||b.nom||'Brouillon')+' (brouillon)'):'Brouillon',role:'Portrait',o:null,see:G||!!b,hid:false};}
  if(C[k]){const c=C[k];return ch(k,(c.galR&&'por' in c.galR&&c.galR.por!==k)?'Galerie':'Portrait');}
  return {cat:'aut',lab:k,role:'Image',o:null,see:true,hid:false};}
function mdUses(id){const m=mdAll()[id];return Object.keys((m&&m.use)||{}).map(k=>({k,...mdSlot(k)}));}
const mdUsesSeen=id=>mdUses(id).filter(u=>isGest()||u.see);
function mdSee(id){if(isGest())return true;const U=mdUses(id);return !U.length||U.some(u=>u.see);}
const mdMjOnly=id=>mdUses(id).some(u=>u.hid);
function mdCats(id){const m=mdAll()[id]||{},s=new Set(),off=new Set(m.catsOff||[]);mdUsesSeen(id).forEach(u=>{if(!off.has(u.cat))s.add(u.cat);});(m.cats||[]).forEach(c=>MD_CL[c]&&s.add(c));if(!s.size&&m.cat0&&MD_CL[m.cat0])s.add(m.cat0);return s;}
const mdAuto=id=>{const off=new Set(((mdAll()[id]||{}).catsOff)||[]);return new Set(mdUsesSeen(id).map(u=>u.cat).filter(c=>!off.has(c)));};
function mdDefName(k){const s=mdSlot(k);if(!s||s.lab===k)return '';if(s.role==='Portrait')return 'Portrait de '+s.lab;if(s.role==='En-tête'||s.role==='Illustration'||s.role==='Image'||s.role==='Galerie'||s.role==='Galerie de la table'||s.role==='Bandeau')return s.lab;return s.lab+' — '+s.role.toLowerCase();}
function mdName(id){const m=mdAll()[id]||{};if(m.nom)return m.nom;const U=mdUsesSeen(id);return U.length?mdDefName(U[0].k)||'Image':'Image';}
function mdThumb(id){const P=S.ptr||{};if(P[id])return P[id];for(const k of Object.keys(((mdAll()[id]||{}).use)||{}))if(P[k])return P[k];return null;}
/* Image sans vignette (image d'un texte) : grande image en attendant, vignette créée une fois (mdThumbFix) */
const mdThSrc=id=>mdThumb(id)||(typeof bigSrc==='function'?bigSrc(id,FI_PIX):FI_PIX);
const mdThBig=id=>mdThumb(id)?'':` data-big="${esc(id)}"`;
const MD_TH_ASK=new Set();let MD_TH_RUN=false;
async function mdThumbFix(){if(MD_TH_RUN||!isUser()||S.visit||!MD_RAW||(typeof writesLocked==='function'&&writesLocked()))return;MD_TH_RUN=true;
  try{for(const id of Object.keys(mdAll())){if(mdThumb(id)||MD_TH_ASK.has(id)||!mdSee(id))continue;MD_TH_ASK.add(id);
    try{const d=(typeof FI_BIG!=='undefined'&&FI_BIG[id])||await MD_RAW.get(id);if(!d||typeof d!=='string')continue;if(typeof FI_BIG!=='undefined')FI_BIG[id]=d;
      const im=await new Promise((ok,ko)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=ko;i.src=d;});mdPtrSet(id,mdSquare(im));
      const g=document.getElementById('mdGrid');if(g&&S.uni==='images')g.innerHTML=mdGridHtml();}catch(e){}}}
  finally{MD_TH_RUN=false;}}
const mdCan=()=>isUser()&&!S.visit;
const mdCanDel=id=>mdCan()&&(isGest()||!mdMjOnly(id));
const mdList=()=>Object.keys(mdAll()).filter(id=>mdSee(id)).sort((a,b)=>String((mdAll()[b]||{}).cree||'').localeCompare(String((mdAll()[a]||{}).cree||'')));
/* ---------- écritures ---------- */
function mdPut(id,fn){const m0=mdAll()[id]||{};const n=fn(clone(m0));S.media={...mdAll(),[id]:n};mdIndex();persist('media/'+id,n);return n;}
function mdPtrSet(k,v){const m={...(S.ptr||{})};if(v)m[k]=v;else delete m[k];S.ptr=m;if(v)persist('portraits/'+k,{img:v,t:Date.now()});else persistDel('portraits/'+k);S.ptrV=Date.now();persist('meta/portraits',{v:S.ptrV});}
const mdKo=d=>Math.round(String(d||'').length*3/4/1024);
const mdFmt=d=>((/^data:image\/(\w+)/.exec(String(d||''))||[])[1]||'');
/* Nouvelle grande image pour l'emplacement k (ou image libre si k = im-…) */
function mdNew(k,data,w,h){if(!MD_RAW)return Promise.reject(new Error('img'));const lib=/^im-/.test(k),id=lib?k:mdNewId();
  if(!lib&&MEDIA_OF[k]&&MEDIA_OF[k]!==id)mdUnuse(k,true);
  const p=MD_RAW.set(id,data);const s=lib?null:mdSlot(k);
  mdPut(id,m=>({...m,use:lib?{...(m.use||{})}:{...(m.use||{}),[k]:1},nom:m.nom||(lib?'':mdDefName(k)),cat0:m.cat0||(s?s.cat:(S.mdNewCat||'')),cree:m.cree||new Date().toISOString(),par:m.par||ME||'',w:w||m.w||0,h:h||m.h||0,ko:mdKo(data),fmt:mdFmt(data)}));
  return p;}
/* L'emplacement k montre désormais l'image id (choisie dans la médiathèque) */
function mdUse(k,id){if(!mdAll()[id])return;const old=MEDIA_OF[k];if(old===id)return;if(old)mdUnuse(k,true);mdPut(id,m=>{m.use={...(m.use||{}),[k]:1};return m;});}
/* Retirer l'emplacement k : l'image reste dans la médiathèque (sa vignette est gardée si c'était son dernier emplacement) */
function mdUnuse(k,keep){const id=MEDIA_OF[k];if(!id){if(MD_RAW&&!keep)MD_RAW.del(k).catch(()=>{});return;}
  const n=mdPut(id,m=>{const u={...(m.use||{})};delete u[k];m.use=u;return m;});
  if(!Object.keys(n.use||{}).length&&!(S.ptr||{})[id]&&(S.ptr||{})[k])mdPtrSet(id,S.ptr[k]);}
/* Vider un emplacement (suppression de l'image partout) */
function mdClear(k){
  if(/^gal-ronce-/.test(k)&&typeof ronPut==='function')ronPut(G=>G.filter(e=>e&&e.k!==k));
  else if(/^gal-/.test(k)){const cid=mdOwnId(k,'gal-',S.chars);if(cid){const c0=S.chars[cid];let c=clone(c0);if(c.galR){c.galR={...c.galR};for(const r in c.galR)if(c.galR[r]===k)c.galR[r]='';}c.gal=(c.gal||[]).filter(x=>x!==k);saveChar(c);}
    else{const fid=mdOwnId(k,'gal-',S.fiches);if(fid){const f=clone(S.fiches[fid]);f.gal=(f.gal||[]).filter(x=>x!==k);fiSave(f,true);}}}
  if(typeof FI_BIG!=='undefined')delete FI_BIG[k];if((S.ptr||{})[k])mdPtrSet(k,null);}
function mdDel(id){if(!mdCanDel(id))return;const U=Object.keys(((mdAll()[id]||{}).use)||{});U.forEach(mdClear);
  const M={...mdAll()};delete M[id];S.media=M;mdIndex();persistDel('media/'+id);if((S.ptr||{})[id])mdPtrSet(id,null);
  if(typeof FI_BIG!=='undefined')delete FI_BIG[id];if(MD_RAW&&!S.visit&&!writesLocked())MD_RAW.del(id).catch(()=>{});}
/* Remplacer l'image partout : même entrée, nouvelle grande image, vignettes des emplacements recadrées au centre */
function mdReplace(id,im){if(!mdCanDel(id)||!MD_RAW||S.visit||writesLocked())return;const U=Object.keys(((mdAll()[id]||{}).use)||{});
  const so=U.some(k=>/^ill-fiche-/.test(k)&&(S.fiches[k.slice(10)]||{}).genre==='carte')?'carte':U.some(k=>/^ill-rg-/.test(k))?'rg':'big';
  const e=mdEncode(im,so);MD_RAW.set(id,e.data).catch(err=>{console.error(err);toast('Image non enregistrée');});
  if(typeof FI_BIG!=='undefined'){FI_BIG[id]=e.data;U.forEach(k=>{FI_BIG[k]=e.data;});}
  const th=mdSquare(im);const P={...(S.ptr||{})};for(const k of U.concat([id]))if(P[k]){P[k]=th;persist('portraits/'+k,{img:th,t:Date.now()});}
  S.ptr=P;S.ptrV=Date.now();persist('meta/portraits',{v:S.ptrV});
  for(const k of U){const f=/^ill-fiche-/.test(k)&&S.fiches[k.slice(10)];if(f&&f.cad){const n=clone(f);delete n.cad;fiSave(n,true);}}
  mdPut(id,m=>({...m,w:e.w,h:e.h,ko:mdKo(e.data),fmt:mdFmt(e.data),rep:new Date().toISOString()}));}
function mdSquare(im){const cv=document.createElement('canvas');cv.width=cv.height=256;const cx=cv.getContext('2d'),w=im.naturalWidth,h=im.naturalHeight,s=Math.min(w,h);
  cx.fillStyle='#fff';cx.fillRect(0,0,256,256);cx.drawImage(im,(w-s)/2,(h-s)/2,s,s,0,0,256,256);const MT=mdMime();let q=.75,d=cv.toDataURL(MT,q);while(d.length>40000&&q>.4){q-=.1;d=cv.toDataURL(MT,q);}return d;}
/* ---------- vue : page Images (Univers › Récit) ---------- */
function mdSum(){const L=mdList(),n=L.length,k=L.filter(id=>!mdUsesSeen(id).length).length;return n?n+' image'+(n>1?'s':'')+(k?' · '+k+' non utilisée'+(k>1?'s':''):''):'aucune image';}
function mdFilterL(){let L=mdList();const f=S.mdF||'all',q=nrm(S.mdQ||''),sur=S.mdSur;
  if(sur)L=L.filter(id=>((mdAll()[id]||{}).sur||[]).some(x=>x.t===sur.t&&x.id===sur.id));
  if(f==='non')L=L.filter(id=>!mdUsesSeen(id).length);else if(f!=='all')L=L.filter(id=>mdCats(id).has(f));
  if(q)L=L.filter(id=>{const m=mdAll()[id]||{};const T=[mdName(id),...(m.mots||[]),...(m.sur||[]).map(mdSurLab),...mdUsesSeen(id).map(u=>u.lab)];return T.some(t=>nrm(t).includes(q));});
  return L;}
function mdTile(id,sel){const n=mdUsesSeen(id).length,th=mdThumb(id);
  return `<button type="button" class="mdt${sel?' on':''}" data-act="${sel===undefined?'mdOpen':'mdPickSel'}" data-id="${esc(id)}" aria-label="${esc(mdName(id))}"${sel!==undefined?` aria-pressed="${!!sel}"`:''}><img src="${th||mdThSrc(id)}"${mdThBig(id)} alt=""><span class="mdnm">${esc(mdName(id))}</span>${sel===undefined?`<span class="mdbd${n?'':' non'}">${n?'×'+n:'Non utilisée'}</span>`:sel?'<span class="mdck" aria-hidden="true">✓</span>':''}</button>`;}
function mdChips(cur,act){const C=[['all','Toutes'],['non','Non utilisées'],...MD_CATS];return `<div class="chips mdchips">${C.map(([k,l])=>`<button type="button" class="chip" data-act="${act}" data-v="${k}" aria-pressed="${cur===k}">${esc(l)}</button>`).join('')}</div>`;}
/* 20/12 : tri par nom ; vue « Toutes » groupée par catégorie (une image figure dans chacune de ses catégories) */
const mdByName=L=>L.slice().sort((x,y)=>mdName(x).localeCompare(mdName(y),'fr',{sensitivity:'base',numeric:true}));
function mdGridHtml(){const L=mdFilterL();if(!L.length)return `<div class="card empty">${mdList().length?'Aucune image ne correspond.':'Pas encore d\'image.'}</div>`;
  if((S.mdF||'all')!=='all')return `<div class="mdgrid">${mdByName(L).map(id=>mdTile(id)).join('')}</div>`;
  const C={};L.forEach(id=>{const cs=mdCats(id);if(!cs.size)(C._=C._||[]).push(id);else cs.forEach(c=>(C[c]=C[c]||[]).push(id));});
  return MD_CATS.concat([['_','Sans catégorie']]).filter(([k])=>C[k]&&C[k].length).map(([k,l])=>`<section class="mdgrp"><h3 class="rs mdgh">${esc(l)} <span class="muted small">${C[k].length}</span></h3><div class="mdgrid">${mdByName(C[k]).map(id=>mdTile(id)).join('')}</div></section>`).join('');}
function mdView(){const E=mdCan();if(S.mdF===undefined){try{S.mdF=localStorage.getItem('xp.mdF')||'all';}catch(e){S.mdF='all';}}
  const sur=S.mdSur?mdSurLab(S.mdSur):'';
  let h=fiUniBack()+`<div class="pghead"><h2>Images</h2>${typeof fiQ==='function'?fiQ('md',"Chaque image n'est enregistrée qu'une fois : les fiches, galeries, textes et l'accueil la montrent sans la copier. Pour la réutiliser, choisis « Médiathèque » au moment d'ajouter une image."):''}${E?`<label class="pbtn big" style="cursor:pointer" aria-label="Envoyer une image">+<input type="file" accept="image/*" data-ptrfile="${mdNewId()}" data-plab="Médiathèque" data-ptrthen="mdlib" data-mdnew="1" hidden></label>`:''}</div>`;
  h+=`<div class="muted small mdcnt">${esc(mdSum())}</div>`;
  if(sur)h+=`<div class="mdsur">Sur l'image : <b>${esc(sur)}</b> <button type="button" class="lk" data-act="mdSurOff">Retirer le filtre</button></div>`;
  h+=`<label class="mdsrch"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input type="search" id="mdQ" data-mdq="page" value="${esc(S.mdQ||'')}" placeholder="Nom, mot-clé, fiche, personnage…" aria-label="Chercher une image" autocomplete="off"></label>`;
  setTimeout(mdThumbFix,300);
  return h+mdChips(S.mdF,'mdF')+`<div id="mdGrid">${mdGridHtml()}</div>`;}
/* ---------- fenêtre d'une image ---------- */
['mdImg','mdPick'].forEach(k=>FI_DLG.add(k));
function mdSurLab(x){if(!x)return '';if(x.t==='perso'){const c=S.chars[x.id];return c?pnName(c):'?';}if(x.t==='race'){const cr=crById(x.id);return cr?(raceRec(cr).sing||cr.nom):'?';}const f=S.fiches[x.id];return f?f.nom:'?';}
function mdSurSee(x){if(x.t==='perso'){const c=S.chars[x.id];return !!c&&vis(c);}if(x.t==='race'){const cr=crById(x.id);return !!cr&&raceVisible(cr,raceRec(cr));}return fiSee(S.fiches[x.id]);}
function mdSurCands(q){q=nrm(q);if(!q)return [];const out=[];
  for(const c of Object.values(S.chars||{}))if(vis(c)&&nrm(pnName(c)+' '+(c.nom||'')).includes(q))out.push({t:'perso',id:c.id,lab:pnName(c),sub:c.type==='PJ'?'PJ':'PNJ'});
  for(const f of fiAll())if(fiSee(f)&&['lieu','objet','org','famille','bete','carte'].includes(f.genre)&&nrm(f.nom).includes(q))out.push({t:'fiche',id:f.id,lab:f.nom,sub:({lieu:'Lieu',objet:'Objet',org:'Organisation',famille:'Famille',bete:'Bestiaire',carte:'Carte'})[f.genre]});
  for(const cr of raceCres()){const x=raceRec(cr);if(raceVisible(cr,x)&&nrm(x.sing||cr.nom).includes(q))out.push({t:'race',id:cr.id,lab:x.sing||cr.nom,sub:'Race'});}
  return out.slice(0,8);}
const mdChip=(lab,x,cls)=>`<span class="mdchip${cls?' '+cls:''}">${lab}${x||''}</span>`;
const mdX=(act,v,lab)=>`<button type="button" class="mdcx" data-act="${act}" data-v="${esc(v)}" aria-label="Retirer ${esc(lab)}">✕</button>`;
function mdSheet(g){if(g.kind==='mdPick')return mdPickSheet(g);const id=g.id,m=mdAll()[id];if(!m||!mdSee(id))return null;const E=mdCan(),D=mdCanDel(id),U=mdUsesSeen(id),auto=mdAuto(id),man=(m.cats||[]).filter(c=>MD_CL[c]&&!auto.has(c));
  const th=mdThumb(id),dt=m.cree?String(m.cree).slice(0,10).split('-').reverse().join('/'):'',who=m.par&&S.players[m.par]?S.players[m.par].nom:'';
  let h=`<div class="blkhd mdhd">${g.edNom?`<input id="mdNom" type="text" value="${esc(m.nom||mdName(id))}" aria-label="Nom de l'image" autocomplete="off"><button type="button" class="btn" data-act="mdNomNo">Annuler</button><button type="button" class="btn pri" data-act="mdNomOk">Enregistrer</button>`:`<h2>${esc(mdName(id))}</h2>${E?`<button type="button" class="ibtn sm" data-act="mdNomEd" aria-label="Renommer l'image">${ICON.crayon}</button>`:''}`}<button type="button" class="ibtn sm" data-act="closeSheet" aria-label="Fermer">✕</button></div>`;
  h+=`<div class="mdprev"><button type="button" class="mdbig" data-act="mdZoom" data-id="${esc(id)}" aria-label="Agrandir"><img src="${th||mdThSrc(id)}"${mdThBig(id)} alt=""></button><div class="muted small">${dt?`Envoyée le ${dt}${who?' par '+esc(who):''}<br>`:''}${m.w?`${m.w} × ${m.h} px · `:''}${m.ko?m.ko+' Ko':''}${m.fmt?' · '+esc(m.fmt.toUpperCase()):''}<div class="mdbtns"><button type="button" class="btn ghost sm" data-act="mdZoom" data-id="${esc(id)}">Agrandir</button>${D?`<label class="btn ghost sm" style="cursor:pointer">Remplacer<input type="file" accept="image/*" data-mdrep="${esc(id)}" hidden></label>`:''}</div></div></div>`;
  h+=`<div class="mdsec"><h3 class="rs">Catégories</h3><div class="mdchs">${[...auto].map(c=>mdChip(esc(MD_CL[c]),E?mdX('mdCatOff',c,MD_CL[c]):'','auto')).join('')}${man.map(c=>mdChip(esc(MD_CL[c]),E?mdX('mdCatDel',c,MD_CL[c]):'')).join('')}${E&&!g.addCat?`<button type="button" class="mdadd" data-act="mdCatAdd">+ Catégorie</button>`:''}</div>
    ${g.addCat?`<div class="mdline"><select id="mdCatSel" aria-label="Catégorie à ajouter">${MD_CATS.filter(([k])=>!auto.has(k)&&!man.includes(k)).map(([k,l])=>`<option value="${k}">${esc(l)}</option>`).join('')}</select><button type="button" class="btn" data-act="mdCatNo">Annuler</button><button type="button" class="btn pri" data-act="mdCatOk">Ajouter</button></div>`:''}${auto.size?'<div class="muted small">En bleu : d\'après les endroits où l\'image est utilisée.</div>':''}</div>`;
  const SUR=(m.sur||[]).filter(mdSurSee);
  h+=`<div class="mdsec"><h3 class="rs">Sur l'image</h3><div class="mdchs">${SUR.map(x=>mdChip(`<button type="button" class="lk" data-act="mdSurGo" data-t="${esc(x.t)}" data-id="${esc(x.id)}">${esc(mdSurLab(x))}</button>`,E?mdX('mdSurDel',x.t+'|'+x.id,mdSurLab(x)):'','sur')).join('')}${E&&!g.addSur?`<button type="button" class="mdadd" data-act="mdSurAdd">+ Fiche</button>`:''}${!SUR.length&&!E?'<span class="muted small">—</span>':''}</div>
    ${g.addSur?`<div class="mdline"><input id="mdSurQ" type="search" data-mdq="sur" value="${esc(g.surQ||'')}" placeholder="PJ, PNJ, lieu, objet…" aria-label="Chercher une fiche" autocomplete="off"><button type="button" class="btn" data-act="mdSurNo">Fermer</button></div><div id="mdSurL" class="mdsurl">${mdSurLHtml(g)}</div>`:''}</div>`;
  const allMots=[...new Set(Object.values(mdAll()).flatMap(x=>x.mots||[]))].sort((a,b)=>a.localeCompare(b,'fr'));
  h+=`<div class="mdsec"><h3 class="rs">Mots-clés</h3><div class="mdchs">${(m.mots||[]).map(w=>mdChip(esc(w),E?mdX('mdMotDel',w,w):'','mot')).join('')}${E&&!g.addMot?`<button type="button" class="mdadd" data-act="mdMotAdd">+ Mot-clé</button>`:''}${!(m.mots||[]).length&&!E?'<span class="muted small">—</span>':''}</div>
    ${g.addMot?`<div class="mdline"><input id="mdMot" type="text" list="mdMotL" placeholder="ex. bal, nuit, Exposition" aria-label="Mot-clé" autocomplete="off"><datalist id="mdMotL">${allMots.map(w=>`<option value="${esc(w)}">`).join('')}</datalist><button type="button" class="btn" data-act="mdMotNo">Annuler</button><button type="button" class="btn pri" data-act="mdMotOk">Ajouter</button></div>`:''}</div>`;
  h+=`<div class="mdsec"><h3 class="rs">Utilisée sur · ${U.length}</h3>${U.length?`<div class="mduses">${U.map(u=>`<${u.o?`button type="button" data-act="mdUseGo" data-k="${esc(u.k)}"`:'div'} class="mduse"><span class="mducat">${esc(MD_CL[u.cat]||'Autre')}</span><span class="mdutx"><b>${esc(u.lab)}</b><small>${esc(u.role)}</small></span></${u.o?'button':'div'}>`).join('')}</div>`:'<div class="muted small">Non utilisée : choisis-la depuis une fiche (« Médiathèque » au moment d\'ajouter une image).</div>'}</div>`;
  if(D)h+=g.del?`<div class="xpbox mddel"><b>Supprimer cette image partout ?</b> ${U.length?`Elle est utilisée à ${U.length} endroit${U.length>1?'s':''} et disparaîtra de chacun.`:'Elle n\'est utilisée nulle part.'}</div><div class="actions"><button class="btn" data-act="mdDelNo">Annuler</button><button class="btn danger" data-act="mdDelOk">Confirmer</button></div>`
    :`<div class="actions"><button class="btn ghost" style="margin-right:auto;color:var(--bad)" data-act="mdDelAsk">Supprimer</button><button class="btn pri" data-act="closeSheet">Fermer</button></div>`;
  else h+=`<div class="actions"><button class="btn pri" data-act="closeSheet">Fermer</button></div>`;
  return fiShell(g,'Image',h);}
function mdSurLHtml(g){const m=mdAll()[g.id]||{},have=new Set((m.sur||[]).map(x=>x.t+'|'+x.id)),L=mdSurCands(g.surQ||'').filter(x=>!have.has(x.t+'|'+x.id));
  return L.map(x=>`<button type="button" class="mdsuri" data-act="mdSurOk" data-t="${x.t}" data-id="${esc(x.id)}"><b>${esc(x.lab)}</b><small>${esc(x.sub)}</small></button>`).join('')||(g.surQ?'<div class="muted small">Aucune fiche trouvée.</div>':'');}
/* ---------- choix d'une image (partout où l'on ajoute une image) ---------- */
function mdPickOk(){return mdCan()&&mdList().length>0;}
function mdPickSheet(g){const cat=g.f||'all';let L=mdList();if(cat==='non')L=L.filter(id=>!mdUsesSeen(id).length);else if(cat!=='all')L=L.filter(id=>mdCats(id).has(cat));
  const q=nrm(g.q||'');if(q)L=L.filter(id=>{const m=mdAll()[id]||{};return [mdName(id),...(m.mots||[]),...(m.sur||[]).map(mdSurLab),...mdUsesSeen(id).map(u=>u.lab)].some(t=>nrm(t).includes(q));});
  let h=`<div class="blkhd mdhd"><div style="flex:1;min-width:0"><h2>${esc(g.lab||'Image')}</h2><div class="muted small">Ajouter une image</div></div><button type="button" class="ibtn sm" data-act="closeSheet" aria-label="Fermer">✕</button></div>
    <div class="subtabs"><button type="button" data-act="mdPickTab" data-v="md" aria-pressed="${g.tab!=='new'}">Médiathèque</button><button type="button" data-act="mdPickTab" data-v="new" aria-pressed="${g.tab==='new'}">Nouvelle image</button></div>`;
  if(g.tab==='new')return fiShell(g,'Ajouter une image',h+`<div class="mdnew"><label class="btn pri" style="cursor:pointer">Choisir un fichier<input type="file" accept="image/*" data-ptrfile="${esc(g.cid)}" data-plab="${esc(g.lab||'')}" data-ptrthen="${esc(g.then||'')}" data-mdnew="1" hidden></label><div class="muted small">L'image entrera dans la médiathèque.</div></div>`);
  h+=`<label class="mdsrch"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input type="search" id="mdPickQ" data-mdq="pick" value="${esc(g.q||'')}" placeholder="Nom, mot-clé, fiche…" aria-label="Chercher une image" autocomplete="off"></label>`+mdChips(cat,'mdPickF');
  h+=`<div id="mdPickG">${L.length?`<div class="mdgrid pick">${L.map(id=>mdTile(id,g.sel===id)).join('')}</div>`:'<div class="muted small">Aucune image ne correspond.</div>'}</div>`;
  h+=`<div class="muted small">L'image n'est pas copiée : cet endroit garde seulement son cadrage.</div><div class="actions"><button class="btn" data-act="closeSheet">Annuler</button><button class="btn pri" data-act="mdPickGo"${g.sel?'':' disabled'}>Utiliser et cadrer</button></div>`;
  return fiShell(g,'Ajouter une image',h);}
/* Ouvre le cadrage (fenêtre ptr) sur une image donnée — même chemin qu'un fichier envoyé */
function ptrOpenSrc(cid,lab,back,then,src,md){const im=new Image();im.onload=()=>{window._ptrImg=im;const w=im.naturalWidth,h=im.naturalHeight,base=Math.max(220/w,220/h);
    S.dlg={kind:'ptr',cid,lab,back,then,src,w,h,base,z:1,x:130-w*base/2,y:130-h*base/2,md:md||''};S._force=true;render();
    if(typeof ACC_IMG!=='undefined'&&cid===ACC_IMG){const clk=(at)=>{const b=document.createElement('button');b.hidden=true;for(const [k,v] of Object.entries(at))b.dataset[k]=v;document.body.appendChild(b);b.click();b.remove();}; /* image d'accueil : pas de vignette carrée à cadrer */
      clk({act:'ptrSave'});if(S.accueil&&S.accueil.cad){S.accueil={...S.accueil};delete S.accueil.cad;persist('meta/accueil',S.accueil);}clk({act:'gaCad',k:'acc',id:'qui'});}};
  im.onerror=()=>toast("Image illisible");im.src=src;}
async function mdBigOf(id){if(typeof FI_BIG!=='undefined'&&FI_BIG[id])return FI_BIG[id];if(MD_RAW){try{const d=await MD_RAW.get(id);if(d&&typeof d==='string'){FI_BIG[id]=d;return d;}}catch(e){}}return mdThumb(id);}
/* Ajout d'une image : la médiathèque s'ouvre d'abord (si elle a des images), « Nouvelle image » reprend l'envoi habituel */
document.addEventListener('click',ev=>{const t=ev.target;if(!t||t.tagName!=='INPUT'||!t.dataset||!t.dataset.ptrfile||t.dataset.mdnew)return;if(!mdPickOk())return;
  ev.preventDefault();const back=S.dlg&&S.dlg.kind!=='ptr'&&S.dlg.kind!=='mdPick'&&!/^ga[A-Z]/.test(S.dlg.kind)?S.dlg:null;const cid=t.dataset.ptrfile,s=mdSlot(cid);
  fiOpenDlg({kind:'mdPick',cid,lab:t.dataset.plab||'',then:t.dataset.ptrthen||'',back,f:s&&s.cat&&s.cat!=='aut'?s.cat:'all',tab:'md',sel:'',q:''});render();},true);
document.addEventListener('input',ev=>{const t=ev.target;if(!t||!t.dataset||!t.dataset.mdq)return;
  if(t.dataset.mdq==='page'){S.mdQ=t.value;const g=document.getElementById('mdGrid');if(g)g.innerHTML=mdGridHtml();}
  else if(t.dataset.mdq==='pick'&&S.dlg&&S.dlg.kind==='mdPick'){S.dlg.q=t.value;S._fiRedraw=true;render();const i=document.getElementById('mdPickQ');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length);}}
  else if(t.dataset.mdq==='sur'&&S.dlg&&S.dlg.kind==='mdImg'){S.dlg.surQ=t.value;const l=document.getElementById('mdSurL');if(l)l.innerHTML=mdSurLHtml(S.dlg);}});
document.addEventListener('change',ev=>{const t=ev.target;if(!t||!t.dataset||!t.dataset.mdrep)return;const id=t.dataset.mdrep,f=t.files&&t.files[0];t.value='';if(!f)return;
  const rd=new FileReader();rd.onload=()=>{const im=new Image();im.onload=()=>{mdReplace(id,im);render();toast('Image remplacée partout');};im.src=rd.result;};rd.readAsDataURL(f);});
document.addEventListener('keydown',ev=>{if(ev.key!=='Enter'||!S.dlg||S.dlg.kind!=='mdImg')return;const t=ev.target;if(!t)return;
  const m={mdNom:'mdNomOk',mdMot:'mdMotOk'}[t.id];if(!m)return;ev.preventDefault();mdAct(m,{});});
/* ---------- image dans un texte : choisir dans la médiathèque ---------- */
function mdTxtPanel(){const tool=document.querySelector('.gatool');if(!tool)return;const old=document.querySelector('.gains');if(old)old.remove();
  const p=document.createElement('div');p.className='gains mdtxt';const paint=q=>{const L=mdList().filter(id=>!q||[mdName(id),...((mdAll()[id]||{}).mots||[])].some(t=>nrm(t).includes(nrm(q)))).slice(0,30);
    return L.map(id=>`<button type="button" class="mdt sm" data-mdtxt="${esc(id)}" aria-label="${esc(mdName(id))}"><img src="${mdThSrc(id)}"${mdThBig(id)} alt=""><span class="mdnm">${esc(mdName(id))}</span></button>`).join('')||'<div class="muted small">Aucune image.</div>';};
  p.innerHTML=`<div class="field"><label for="mdTxtQ">Chercher dans la médiathèque</label><input id="mdTxtQ" type="search" autocomplete="off"></div><div class="mdgrid pick" id="mdTxtG">${paint('')}</div><div class="actions"><button type="button" class="btn" data-gains="no">Annuler</button></div>`;
  tool.after(p);p.querySelector('#mdTxtQ').addEventListener('input',e=>{p.querySelector('#mdTxtG').innerHTML=paint(e.target.value);});
  p.addEventListener('click',ev=>{const b=ev.target.closest('[data-mdtxt],[data-gains]');if(!b)return;ev.preventDefault();ev.stopPropagation();
    if(b.dataset.mdtxt){const id=b.dataset.mdtxt,k='ill-txt-'+Date.now().toString(36)+Math.floor(Math.random()*1e4).toString(36);
      p.innerHTML=`<img src="${mdThSrc(id)}" alt=""><div class="field"><label for="gaLeg">Légende — facultative</label><input id="gaLeg" type="text" autocomplete="off"></div><div class="actions"><button type="button" class="btn" data-gains="no">Annuler</button><button type="button" class="btn pri" data-mdok="1">Insérer</button></div>`;
      p.querySelector('[data-mdok]').addEventListener('click',e2=>{e2.preventDefault();e2.stopPropagation();const lab=(p.querySelector('#gaLeg').value||'').trim().replace(/[|\]]/g,' ');mdUse(k,id);
        if(typeof FI_BIG!=='undefined'&&FI_BIG[id])FI_BIG[k]=FI_BIG[id];gaInsTok(k,lab);p.remove();});const i=p.querySelector('#gaLeg');if(i)i.focus();return;}
    p.remove();});}
document.addEventListener('mousedown',ev=>{if(ev.target.closest&&ev.target.closest('[data-mdtxtopen]'))ev.preventDefault();});
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-mdtxtopen]');if(!b)return;ev.preventDefault();mdTxtPanel();});
/* ---------- bloc « Apparaît sur n images » d'une fiche ---------- */
function mdAppBlk(t,id){const L=mdList().filter(i=>((mdAll()[i]||{}).sur||[]).some(x=>x.t===t&&x.id===id));if(!L.length)return '';
  return fiBlk('mdapp','Apparaît sur',String(L.length)+' image'+(L.length>1?'s':''),`<div class="mdgrid app">${L.slice(0,6).map(i=>mdTile(i)).join('')}</div>${L.length>6?`<button type="button" class="lk" data-act="mdSurAll" data-t="${esc(t)}" data-id="${esc(id)}">Tout voir (${L.length})</button>`:''}`);}
/* ---------- actions ---------- */
function mdAct(a,d){const g=S.dlg;const G=g&&g.kind==='mdImg'?g:null;const m=G&&mdAll()[G.id];
  const put=fn=>{if(!m||!mdCan())return;mdPut(G.id,fn);S._fiRedraw=true;render();};
  if(a==='mdF'){S.mdF=d.v;try{localStorage.setItem('xp.mdF',d.v);}catch(e){}render();return true;}
  if(a==='mdOpen'){if(!mdSee(d.id))return true;fiOpenDlg({kind:'mdImg',id:d.id});render();return true;}
  if(a==='mdSurOff'){S.mdSur=null;render();return true;}
  if(a==='mdSurAll'){S.mdSur={t:d.t,id:d.id};S.mdF='all';S.mdQ='';S.view='univers';S.uni='images';S.fi=null;S.sec=null;S.rf=null;S.chPage=null;S.dlg=null;window.scrollTo(0,0);render();return true;}
  if(a==='mdZoom'){const id=d.id;fiViewer(mdThSrc(id),id,mdName(id));return true;}
  if(a==='mdNomEd'){if(!G)return true;G.edNom=true;S._fiRedraw=true;render();const i=document.getElementById('mdNom');if(i){i.focus();i.select();}return true;}
  if(a==='mdNomNo'){if(G){G.edNom=false;S._fiRedraw=true;render();}return true;}
  if(a==='mdNomOk'){const i=document.getElementById('mdNom'),v=i?i.value.trim():'';if(!G)return true;G.edNom=false;put(x=>{if(v)x.nom=v;else delete x.nom;return x;});return true;}
  if(a==='mdCatAdd'){if(G){G.addCat=true;S._fiRedraw=true;render();}return true;}
  if(a==='mdCatNo'){if(G){G.addCat=false;S._fiRedraw=true;render();}return true;}
  if(a==='mdCatOk'){const s=document.getElementById('mdCatSel');if(!G||!s||!s.value)return true;G.addCat=false;const v=s.value,au=new Set(mdUsesSeen(G.id).map(u=>u.cat));put(x=>{x.catsOff=(x.catsOff||[]).filter(c=>c!==v);if(!au.has(v))x.cats=[...new Set([...(x.cats||[]),v])];if(!x.catsOff.length)delete x.catsOff;return x;});return true;}
  if(a==='mdCatOff'){put(x=>{x.catsOff=[...new Set([...(x.catsOff||[]),d.v])];return x;});return true;}
  if(a==='mdCatDel'){put(x=>{x.cats=(x.cats||[]).filter(c=>c!==d.v);return x;});return true;}
  if(a==='mdSurAdd'){if(G){G.addSur=true;G.surQ='';S._fiRedraw=true;render();const i=document.getElementById('mdSurQ');if(i)i.focus();}return true;}
  if(a==='mdSurNo'){if(G){G.addSur=false;S._fiRedraw=true;render();}return true;}
  if(a==='mdSurOk'){if(!G)return true;G.surQ='';put(x=>{const L=(x.sur||[]).filter(y=>!(y.t===d.t&&y.id===d.id));x.sur=[...L,{t:d.t,id:d.id}];return x;});const i=document.getElementById('mdSurQ');if(i)i.focus();return true;}
  if(a==='mdSurDel'){const [t,id]=String(d.v).split('|');put(x=>{x.sur=(x.sur||[]).filter(y=>!(y.t===t&&y.id===id));return x;});return true;}
  if(a==='mdSurGo'){S.dlg=null;if(d.t==='race')navGo({t:'race',id:d.id});else navGo({t:d.t==='perso'?'perso':'fiche',id:d.id});render();return true;}
  if(a==='mdMotAdd'){if(G){G.addMot=true;S._fiRedraw=true;render();const i=document.getElementById('mdMot');if(i)i.focus();}return true;}
  if(a==='mdMotNo'){if(G){G.addMot=false;S._fiRedraw=true;render();}return true;}
  if(a==='mdMotOk'){const i=document.getElementById('mdMot'),v=i?i.value.trim():'';if(!G)return true;if(!v){G.addMot=false;S._fiRedraw=true;render();return true;}
    put(x=>{const L=(x.mots||[]).filter(w=>nrm(w)!==nrm(v));x.mots=[...L,v];return x;});const j=document.getElementById('mdMot');if(j)j.focus();return true;}
  if(a==='mdMotDel'){put(x=>{x.mots=(x.mots||[]).filter(w=>w!==d.v);return x;});return true;}
  if(a==='mdUseGo'){if(!G)return true;const u=mdUses(G.id).find(x=>x.k===d.k);if(!u||!u.o)return true;S.dlg=null;
    if(u.o.t==='ronce'){S.view='univers';S.uni='ronce';S.fi=null;S.sec=null;S.rf=null;S.chPage=null;window.scrollTo(0,0);}else navGo(u.o);render();return true;}
  if(a==='mdDelAsk'){if(G){G.del=true;S._fiRedraw=true;render();}return true;}
  if(a==='mdDelNo'){if(G){G.del=false;S._fiRedraw=true;render();}return true;}
  if(a==='mdDelOk'){if(!G)return true;mdDel(G.id);S.dlg=null;render();setTimeout(()=>toast('Image supprimée'),0);return true;}
  if(a==='mdPickTab'){if(g&&g.kind==='mdPick'){g.tab=d.v;S._fiRedraw=true;render();}return true;}
  if(a==='mdPickF'){if(g&&g.kind==='mdPick'){g.f=d.v;S._fiRedraw=true;render();}return true;}
  if(a==='mdPickSel'){if(g&&g.kind==='mdPick'){g.sel=g.sel===d.id?'':d.id;S._fiRedraw=true;render();}return true;}
  if(a==='mdPickGo'){if(!g||g.kind!=='mdPick'||!g.sel)return true;const p=g;mdBigOf(p.sel).then(src=>{if(!src){toast('Image introuvable');return;}ptrOpenSrc(p.cid,p.lab,p.back,p.then,src,p.sel);});return true;}
  return false;}
/* Après l'envoi d'une image libre (« + » de la page Images) : sa fenêtre s'ouvre pour lui donner un nom */
function mdAfterLib(g){if(!g||g.then!=='mdlib')return;const id=g.cid;setTimeout(()=>{if(mdAll()[id]){fiOpenDlg({kind:'mdImg',id,edNom:true});render();const i=document.getElementById('mdNom');if(i){i.focus();i.select();}}},50);}
