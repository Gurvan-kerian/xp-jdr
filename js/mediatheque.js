/* La belle appli — Médiathèque (lot du 20/12/2026)
   Une image = une entrée media/<im-id> : grande image unique dans la table images (id im-…), nom, catégories ajoutées, mots-clés, « Sur l'image ».
   Les clés d'emplacement existantes (ill-<t>-<id>, gal-<id>-<aléa>, gal-ronce-…, br-<id>, ill-acc-qui, ill-txt-…, id d'un personnage) sont gardées :
   chaque emplacement garde sa vignette cadrée (portraits/<clé>) et pointe vers l'image par media.use[<clé>].
   DB.img est enveloppé (mdWrap) : get(clé) lit la grande image de l'image résolue, set(clé, …) crée une image, del(clé) retire l'emplacement sans supprimer l'image. */
const MD_CATS=[['per','Personnages'],['lieu','Lieux'],['carte','Cartes'],['obj','Objets'],['sc','Scènes'],['pw','Pouvoirs et capacités'],['ev','Événements'],['org','Organisations et familles'],['aut','Autre']];
/* 20/12 : catégories et sous-catégories réglables par toute la table (meta/mdcats {cats:[{k,l,subs:[{k,l}]}]}, ordre libre) ;
   sans document : les 9 catégories de départ et les sous-catégories automatiques. Une clé supprimée est ignorée sur les images. */
const MD_SUB0={per:[['per.pj','PJ'],['per.pnj','PNJ'],['per.cre','Créatures'],['per.race','Races']],ev:[['ev.sce','Scénarios'],['ev.int','Interscénarios'],['ev.vdf','Vie du fief'],['ev.aut','Autres événements'],['ev.cmp','Campagnes'],['ev.jr','Journaux et quêtes']]};
const MD_AUTO=new Set([...MD_CATS.map(c=>c[0]),...Object.values(MD_SUB0).flat().map(s=>s[0])]);
const MD_EVT={'Scénario':'ev.sce','Interscénario':'ev.int','Vie du fief':'ev.vdf'};
const mdTax0=()=>MD_CATS.map(([k,l])=>({k,l,subs:(MD_SUB0[k]||[]).map(([k2,l2])=>({k:k2,l:l2}))}));
let MD_TX=null;
function mdTx(){const src=S.mdTax;if(MD_TX&&MD_TX.src===src)return MD_TX;const cats=(src&&Array.isArray(src.cats))?src.cats:mdTax0(),L={},P={},C=[];
  cats.forEach(c=>{if(!c||!c.k)return;C.push(c);L[c.k]=c.l||'?';(c.subs||[]).forEach(x=>{if(x&&x.k){L[x.k]=x.l||'?';P[x.k]=c.k;}});});
  MD_TX={src,cats:C,L,P};return MD_TX;}
const mdL=k=>mdTx().L[k];
const mdFull=k=>{const T=mdTx();return T.P[k]?T.L[T.P[k]]+' › '+T.L[k]:(T.L[k]||'');};
const mdSubsOf=c=>((mdTx().cats.find(x=>x.k===c)||{}).subs||[]);
function mdTaxPut(fn){if(!mdCan())return;const n=fn(clone(mdTx().cats));S.mdTax={cats:n,t:Date.now()};persist('meta/mdcats',S.mdTax);S._fiRedraw=true;render();}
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
/* 22/12 : images d'une scène à embranchements en cours. Clé ill-txt-emb-<scène>-u… (envoyée depuis la scène) ou -m… (choisie dans la médiathèque) ;
   use[clé]='e' tant que la scène n'est pas validée : emplacement vu du MJ auteur seul, image envoyée cachée à tous les autres. À la fin (mdEmbEnd) : clés du récit gardé → 1, autres retirées, image envoyée sans autre emplacement supprimée. */
const mdUseV=k=>/^ill-txt-emb-/.test(k)?'e':1;
const mdEmbP=k=>/^ill-txt-emb-/.test(k)&&(!MEDIA_OF[k]||(((mdAll()[MEDIA_OF[k]]||{}).use)||{})[k]==='e');
const mdEmbMine=k=>!S.visit&&!S.asView&&!!ME&&((typeof emList==='function'&&emList().some(x=>x.mj===ME&&k.startsWith('ill-txt-emb-'+x.id+'-')))||(/-u[^-]*$/.test(k)&&(mdAll()[MEDIA_OF[k]]||{}).par===ME));
function mdEmbEnd(sid,txt){const pre='ill-txt-emb-'+sid+'-',T=String(txt||'');MD_TXT=null;
  for(const id of Object.keys(mdAll())){const K=Object.keys(((mdAll()[id]||{}).use)||{}).filter(k=>k.startsWith(pre));if(!K.length)continue;
    const keep=K.filter(k=>T.includes('@[img:'+k+'|')),out=K.filter(k=>!keep.includes(k)),n=mdPut(id,m=>{const u={...m.use};keep.forEach(k=>{u[k]=1;});out.forEach(k=>{delete u[k];});m.use=u;return m;});
    if(typeof FI_BIG!=='undefined')out.forEach(k=>{delete FI_BIG[k];});
    if(!Object.keys(n.use).length&&out.some(k=>k.startsWith(pre+'u')))mdDel(id,true);}}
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
  const fi=(id,role,cat)=>{const f=F[id];if(!f)return {cat:cat||'aut',lab:'Fiche supprimée',role,o:null,see:G,hid:true};return {cat:cat||MD_GEN[f.genre]||'aut',sub:f.genre==='bete'?'per.cre':f.genre==='evenement'?(MD_EVT[f.type]||'ev.aut'):f.genre==='campagne'?'ev.cmp':'',lab:f.nom||'?',role,o:{t:'fiche',id},see:fiSee(f),hid:f.vis!=='rev'};};
  const ch=(id,role)=>{const c=C[id];if(!c)return {cat:'per',lab:'Personnage supprimé',role,o:null,see:G,hid:true};return {cat:'per',sub:c.type==='PJ'?'per.pj':'per.pnj',lab:pnName(c),role,o:{t:'perso',id},see:vis(c),hid:c.type==='PNJ'&&typeof pnRev==='function'&&!pnRev(c)};};
  const roleOf=(c,k)=>{if(!c)return 'Galerie';const R=Object.keys(MD_ROLES).filter(r=>gaRole(c,r)===k);return R.length?R.map(r=>MD_ROLES[r]).join(', '):'Galerie';};
  let m;
  if(typeof ACC_IMG!=='undefined'&&k===ACC_IMG)return {cat:'sc',lab:'Accueil',role:'Bandeau',o:null,see:true,hid:false};
  if(/^gal-ronce-/.test(k))return {cat:'sc',lab:typeof RON_T!=='undefined'?RON_T:'Galerie de la table',role:'Galerie de la table',o:{t:'ronce'},see:true,hid:false};
  if(mdEmbP(k))return {cat:'sc',lab:'Scène en cours',role:'Image dans le texte',o:null,see:mdEmbMine(k),hid:true,emb:true,lib:!/-u[^-]*$/.test(k)};
  if(/^ill-txt-/.test(k)){const w=mdTxtOwners()[k];if(!w)return {cat:'aut',lab:'Texte',role:'Image dans un texte',o:null,see:true,hid:false};
    if(w.o&&w.o.t==='fiche')return fi(w.o.id,'Image dans le texte');if(w.o&&w.o.t==='perso')return ch(w.o.id,'Image dans le texte');
    if(w.o&&w.o.t==='jour'){const j=(S.jour||{})[w.o.id];return {cat:'ev',sub:'ev.jr',lab:j?j.nom:'Carnet',role:'Image dans le texte',o:j?w.o:null,see:!!j&&jrCanRead(j),hid:false};}
    return {cat:'aut',lab:w.lab||'Texte',role:'Image dans le texte',o:w.o,see:true,hid:false};}
  if((m=/^ill-rg-/.exec(k))){const id=mdOwnId(k,'ill-rg-',F);return id?{...fi(id,'Page du livre','aut'),o:{t:'fiche',id}}:{cat:'aut',lab:'Règles',role:'Page du livre',o:null,see:true,hid:false};}
  if((m=/^ill-(masque|demasque)-(.+)$/.exec(k)))return ch(m[2],m[1]==='masque'?'Forme masquée':'Forme démasquée');
  if((m=/^ill-([a-z]+)-(.+)$/.exec(k))){const t=m[1],id=m[2];
    if(t==='fiche'){const f=F[id];return fi(id,f&&f.genre==='carte'?'Carte':'En-tête');}
    if(t==='carte')return fi(id,'Carte','carte');
    if(t==='spec'){const f=Object.values(F).find(x=>(x.spec||[]).some(s=>s.id===id));return f?fi(f.id,'Spécimen','per'):{cat:'per',lab:'Spécimen',role:'Spécimen',o:null,see:G,hid:true};}
    if(t==='sort'){const own=x=>(x.sorts||[]).concat(x.rit||[]).find(s=>s.id===id),f=Object.values(F).find(own);if(f){const x=own(f),R=fi(f.id,(x&&(f.rit||[]).includes(x))?'Rituel':'Sort','pw');return {...R,see:R.see&&aoItSee(f,x)&&fiBlkSee(f,(f.rit||[]).includes(x)?'rit':'sorts'),hid:R.hid||aoItPrep(f,x)};}return {cat:'pw',lab:'Sort',role:'Sort',o:null,see:G,hid:true};}
    if(t==='pw'||t==='cap'){const M=t==='pw'?S.pouvoirs:S.capacites,e=M&&M[id];return {cat:'pw',lab:e?e.nom||id:(t==='pw'?'Pouvoir':'Capacité')+' supprimé'+(t==='pw'?'':'e'),role:'Illustration',o:e?{t,id}:null,see:!!e&&elSeen(t,id),hid:false};}
    if(t==='jr'){const j=(S.jour||{})[id];return {cat:'ev',sub:'ev.jr',lab:j?j.nom:'Carnet supprimé',role:'Image',o:j?{t:'jour',id}:null,see:!!j&&jrCanRead(j),hid:false};}
    if(t==='race'){const cr=crById(id),x=cr&&raceRec(cr);return {cat:'per',sub:'per.race',lab:x?(x.sing||cr.nom):'Race supprimée',role:'Illustration',o:cr?{t:'race',id}:null,see:!!cr&&raceVisible(cr,x),hid:!!cr&&!(x.eye||{}).fiche};}
    return {cat:'aut',lab:k,role:'Illustration',o:null,see:true,hid:false};}
  if(/^gal-/.test(k)){const cid=mdOwnId(k,'gal-',C);if(cid){const r=ch(cid,roleOf(C[cid],k));return r;}const fid=mdOwnId(k,'gal-',F);if(fid)return fi(fid,'Galerie');return {cat:'aut',lab:'Galerie',role:'Galerie',o:null,see:true,hid:false};}
  if(/^br-/.test(k)){const b=(S.brouillons||{})[k.slice(3)];return {cat:'per',sub:'per.pj',lab:b?((b.court||b.nom||'Brouillon')+' (brouillon)'):'Brouillon',role:'Portrait',o:null,see:G||!!b,hid:false};}
  if(C[k]){const c=C[k];return ch(k,(c.galR&&'por' in c.galR&&c.galR.por!==k)?'Galerie':'Portrait');}
  return {cat:'aut',lab:k,role:'Image',o:null,see:true,hid:false};}
function mdUses(id){const m=mdAll()[id];return Object.keys((m&&m.use)||{}).map(k=>({k,...mdSlot(k)}));}
const mdUsesSeen=id=>mdUses(id).filter(u=>u.see||(isGest()&&!u.emb));
function mdSee(id){const U=mdUses(id).filter(u=>!(u.emb&&u.lib&&!u.see));return !U.length||U.some(u=>u.see||(isGest()&&!u.emb));}
const mdMjOnly=id=>mdUses(id).some(u=>u.hid);
/* Catégories (c) et sous-catégories (s) d'une image : automatiques (emplacements, sauf catsOff) + ajoutées (cats : catégories ou sous-catégories ; une sous-catégorie ajoutée amène sa catégorie) */
function mdAutoCS(id,raw){const T=mdTx(),off=raw?new Set():new Set(((mdAll()[id]||{}).catsOff)||[]),c=new Set(),s=new Set();
  mdUsesSeen(id).forEach(u=>{if(!T.L[u.cat]||T.P[u.cat]||off.has(u.cat))return;c.add(u.cat);if(u.sub&&T.P[u.sub]===u.cat&&!off.has(u.sub))s.add(u.sub);});return {c,s};}
function mdCS(id){const T=mdTx(),m=mdAll()[id]||{},A=mdAutoCS(id),c=new Set(A.c),s=new Set(A.s);
  (m.cats||[]).forEach(k=>{if(T.P[k]){s.add(k);c.add(T.P[k]);}else if(T.L[k])c.add(k);});
  if(!c.size&&m.cat0&&T.L[m.cat0]&&!T.P[m.cat0])c.add(m.cat0);return {c,s};}
const mdCats=id=>mdCS(id).c;
/* Filtre : toutes, non utilisées, une catégorie ou une sous-catégorie (clé disparue = toutes) */
const mdFOk=f=>f==='all'||f==='non'||!!mdL(f);
function mdMatch(id,f){if(!mdFOk(f)||f==='all')return true;if(f==='non')return !mdUsesSeen(id).length;const C=mdCS(id);return mdTx().P[f]?C.s.has(f):C.c.has(f);}
function mdDefName(k){const s=mdSlot(k);if(!s||s.lab===k||s.emb)return '';if(s.role==='Portrait')return 'Portrait de '+s.lab;if(s.role==='En-tête'||s.role==='Illustration'||s.role==='Image'||s.role==='Galerie'||s.role==='Galerie de la table'||s.role==='Bandeau')return s.lab;return s.lab+' — '+s.role.toLowerCase();}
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
  mdPut(id,m=>({...m,use:lib?{...(m.use||{})}:{...(m.use||{}),[k]:mdUseV(k)},nom:m.nom||(lib?'':mdDefName(k)),cat0:m.cat0||(s?s.cat:(S.mdNewCat||'')),cree:m.cree||new Date().toISOString(),par:m.par||ME||'',w:w||m.w||0,h:h||m.h||0,ko:mdKo(data),fmt:mdFmt(data)}));
  return p;}
/* L'emplacement k montre désormais l'image id (choisie dans la médiathèque) */
function mdUse(k,id){if(!mdAll()[id])return;const old=MEDIA_OF[k];if(old===id)return;if(old)mdUnuse(k,true);mdPut(id,m=>{m.use={...(m.use||{}),[k]:mdUseV(k)};return m;});}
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
function mdDel(id,force){if(!force&&!mdCanDel(id))return;const U=Object.keys(((mdAll()[id]||{}).use)||{});U.forEach(mdClear);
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
/* ---------- vue : page Médiathèque (lien en bas de l'accueil Univers depuis le 21/12 ; ex « Images », Univers › Récit) ---------- */
function mdSum(){const L=mdList(),n=L.length,k=L.filter(id=>!mdUsesSeen(id).length).length;return n?n+' image'+(n>1?'s':'')+(k?' · '+k+' non utilisée'+(k>1?'s':''):''):'aucune image';}
function mdFilterL(){let L=mdList();const f=S.mdF||'all',q=nrm(S.mdQ||''),sur=S.mdSur;
  if(sur)L=L.filter(id=>((mdAll()[id]||{}).sur||[]).some(x=>x.t===sur.t&&x.id===sur.id));
  if(f!=='all')L=L.filter(id=>mdMatch(id,f));
  if(q)L=L.filter(id=>{const m=mdAll()[id]||{};const T=[mdName(id),...(m.mots||[]),...(m.sur||[]).map(mdSurLab),...mdUsesSeen(id).map(u=>u.lab)];return T.some(t=>nrm(t).includes(q));});
  return L;}
function mdTile(id,sel){const n=mdUsesSeen(id).length,th=mdThumb(id);
  return `<button type="button" class="mdt${sel?' on':''}" data-act="${sel===undefined?'mdOpen':'mdPickSel'}" data-id="${esc(id)}" aria-label="${esc(mdName(id))}"${sel!==undefined?` aria-pressed="${!!sel}"`:''}><img src="${th||mdThSrc(id)}"${mdThBig(id)} alt=""><span class="mdnm">${esc(mdName(id))}</span>${sel===undefined?`<span class="mdbd${n?'':' non'}">${n?'×'+n:'Non utilisée'}</span>`:sel?'<span class="mdck" aria-hidden="true">✓</span>':''}</button>`;}
/* Puces : catégories ; seconde rangée pour les sous-catégories de la catégorie choisie */
function mdChips(cur,act,ed){const T=mdTx();if(!mdFOk(cur))cur='all';const top=T.P[cur]||cur,C=[['all','Toutes'],['non','Non utilisées'],...T.cats.map(c=>[c.k,c.l])];
  const b=(k,l,on)=>`<button type="button" class="chip" data-act="${act}" data-v="${esc(k)}" aria-pressed="${on}">${esc(l)}</button>`;
  let h=`<div class="chips mdchips">${C.map(([k,l])=>b(k,l,top===k)).join('')}${ed?`<button type="button" class="chip mdced" data-act="mdTaxOpen" aria-label="Gérer les catégories">${ICON.crayon} Catégories</button>`:''}</div>`;
  const subs=T.L[top]&&!T.P[top]?mdSubsOf(top):[];
  if(subs.length)h+=`<div class="chips mdchips mdsubs">${b(top,'Tout',cur===top)}${subs.map(x=>b(x.k,x.l,cur===x.k)).join('')}</div>`;
  return h;}
/* 20/12 : tri par nom ; vue « Toutes » groupée par catégorie (une image figure dans chacune de ses catégories) */
const mdByName=L=>L.slice().sort((x,y)=>mdName(x).localeCompare(mdName(y),'fr',{sensitivity:'base',numeric:true}));
const mdGrid=L=>`<div class="mdgrid">${mdByName(L).map(id=>mdTile(id)).join('')}</div>`;
/* Images d'une catégorie rangées par sous-catégorie (une image dans chacune des siennes), les autres en dernier */
function mdSubGroups(L,cat){const subs=mdSubsOf(cat);if(!subs.length)return mdGrid(L);const G={},rest=[];
  L.forEach(id=>{const S2=[...mdCS(id).s].filter(k=>mdTx().P[k]===cat);if(!S2.length)rest.push(id);else S2.forEach(k=>(G[k]=G[k]||[]).push(id));});
  const parts=subs.filter(x=>G[x.k]).map(x=>`<h4 class="mdsh">${esc(x.l)} <span class="muted small">${G[x.k].length}</span></h4>`+mdGrid(G[x.k]));
  if(rest.length)parts.push((parts.length?`<h4 class="mdsh">Autres <span class="muted small">${rest.length}</span></h4>`:'')+mdGrid(rest));
  return parts.join('');}
function mdGridHtml(){const L=mdFilterL();if(!L.length)return `<div class="card empty">${mdList().length?'Aucune image ne correspond.':'Pas encore d\'image.'}</div>`;
  const f=mdFOk(S.mdF||'all')?(S.mdF||'all'):'all',T=mdTx();
  if(f==='non'||T.P[f])return mdGrid(L);
  if(f!=='all')return mdSubGroups(L,f);
  const C={};L.forEach(id=>{const cs=mdCats(id);if(!cs.size)(C._=C._||[]).push(id);else cs.forEach(c=>(C[c]=C[c]||[]).push(id));});
  return T.cats.map(c=>[c.k,c.l]).concat([['_','Sans catégorie']]).filter(([k])=>C[k]&&C[k].length).map(([k,l])=>`<section class="mdgrp"><h3 class="rs mdgh">${esc(l)} <span class="muted small">${C[k].length}</span></h3>${k==='_'?mdGrid(C[k]):mdSubGroups(C[k],k)}</section>`).join('');}
function mdView(){const E=mdCan();if(S.mdF===undefined){try{S.mdF=localStorage.getItem('xp.mdF')||'all';}catch(e){S.mdF='all';}}
  const sur=S.mdSur?mdSurLab(S.mdSur):'';
  let h=fiUniBack()+`<div class="pghead"><h2>Médiathèque</h2>${typeof fiQ==='function'?fiQ('md',"Chaque image n'est enregistrée qu'une fois : les fiches, galeries, textes et l'accueil la montrent sans la copier. Pour la réutiliser, choisis « Médiathèque » au moment d'ajouter une image."):''}${E?`<label class="pbtn big" style="cursor:pointer" aria-label="Envoyer une image">+<input type="file" accept="image/*" data-ptrfile="${mdNewId()}" data-plab="Médiathèque" data-ptrthen="mdlib" data-mdnew="1" hidden></label>`:''}</div>`;
  h+=`<div class="muted small mdcnt">${esc(mdSum())}${E?` · <button type="button" class="lk" data-act="mdTaxOpen">Gérer les catégories</button>`:''}</div>`;
  if(sur)h+=`<div class="mdsur">Sur l'image : <b>${esc(sur)}</b> <button type="button" class="lk" data-act="mdSurOff">Retirer le filtre</button></div>`;
  h+=`<label class="mdsrch"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input type="search" id="mdQ" data-mdq="page" value="${esc(S.mdQ||'')}" placeholder="Nom, mot-clé, fiche, personnage…" aria-label="Chercher une image" autocomplete="off"></label>`;
  setTimeout(mdThumbFix,300);
  return h+mdChips(S.mdF,'mdF')+`<div id="mdGrid">${mdGridHtml()}</div>`;}
/* ---------- fenêtre d'une image ---------- */
['mdImg','mdPick','mdTax'].forEach(k=>FI_DLG.add(k));
function mdSurLab(x){if(!x)return '';if(x.t==='perso'){const c=S.chars[x.id];return c?pnName(c):'?';}if(x.t==='race'){const cr=crById(x.id);return cr?(raceRec(cr).sing||cr.nom):'?';}const f=S.fiches[x.id];return f?f.nom:'?';}
function mdSurSee(x){if(x.t==='perso'){const c=S.chars[x.id];return !!c&&vis(c);}if(x.t==='race'){const cr=crById(x.id);return !!cr&&raceVisible(cr,raceRec(cr));}return fiSee(S.fiches[x.id]);}
function mdSurCands(q){q=nrm(q);if(!q)return [];const out=[];
  for(const c of Object.values(S.chars||{}))if(vis(c)&&nrm(pnName(c)+' '+(c.nom||'')).includes(q))out.push({t:'perso',id:c.id,lab:pnName(c),sub:c.type==='PJ'?'PJ':'PNJ'});
  for(const f of fiAll())if(fiSee(f)&&['lieu','objet','org','famille','bete','carte'].includes(f.genre)&&nrm(f.nom).includes(q))out.push({t:'fiche',id:f.id,lab:f.nom,sub:({lieu:'Lieu',objet:'Objet',org:'Organisation',famille:'Famille',bete:'Bestiaire',carte:'Carte'})[f.genre]});
  for(const cr of raceCres()){const x=raceRec(cr);if(raceVisible(cr,x)&&nrm(x.sing||cr.nom).includes(q))out.push({t:'race',id:cr.id,lab:x.sing||cr.nom,sub:'Race'});}
  return out.slice(0,8);}
const mdChip=(lab,x,cls)=>`<span class="mdchip${cls?' '+cls:''}">${lab}${x||''}</span>`;
const mdX=(act,v,lab)=>`<button type="button" class="mdcx" data-act="${act}" data-v="${esc(v)}" aria-label="Retirer ${esc(lab)}">✕</button>`;
function mdSheet(g){if(g.kind==='mdPick')return mdPickSheet(g);if(g.kind==='mdTax')return mdTaxSheet(g);const id=g.id,m=mdAll()[id];if(!m||!mdSee(id))return null;const E=mdCan(),D=mdCanDel(id),U=mdUsesSeen(id);
  const th=mdThumb(id),dt=m.cree?String(m.cree).slice(0,10).split('-').reverse().join('/'):'',who=m.par&&S.players[m.par]?S.players[m.par].nom:'';
  let h=`<div class="blkhd mdhd">${g.edNom?`<input id="mdNom" type="text" value="${esc(m.nom||mdName(id))}" aria-label="Nom de l'image" autocomplete="off"><button type="button" class="btn" data-act="mdNomNo">Annuler</button><button type="button" class="btn pri" data-act="mdNomOk">Enregistrer</button>`:`<h2>${esc(mdName(id))}</h2>${E?`<button type="button" class="ibtn sm" data-act="mdNomEd" aria-label="Renommer l'image">${ICON.crayon}</button>`:''}`}<button type="button" class="ibtn sm" data-act="closeSheet" aria-label="Fermer">✕</button></div>`;
  h+=`<div class="mdprev"><button type="button" class="mdbig" data-act="mdZoom" data-id="${esc(id)}" aria-label="Agrandir"><img src="${th||mdThSrc(id)}"${mdThBig(id)} alt=""></button><div class="muted small">${dt?`Envoyée le ${dt}${who?' par '+esc(who):''}<br>`:''}${m.w?`${m.w} × ${m.h} px · `:''}${m.ko?m.ko+' Ko':''}${m.fmt?' · '+esc(m.fmt.toUpperCase()):''}<div class="mdbtns"><button type="button" class="btn ghost sm" data-act="mdZoom" data-id="${esc(id)}">Agrandir</button>${D?`<label class="btn ghost sm" style="cursor:pointer">Remplacer<input type="file" accept="image/*" data-mdrep="${esc(id)}" hidden></label>`:''}</div></div></div>`;
  h+=mdCatSec(g,id,m,E);
  const SUR=(m.sur||[]).filter(mdSurSee);
  h+=`<div class="mdsec"><h3 class="rs">Sur l'image</h3><div class="mdchs">${SUR.map(x=>mdChip(`<button type="button" class="lk" data-act="mdSurGo" data-t="${esc(x.t)}" data-id="${esc(x.id)}">${esc(mdSurLab(x))}</button>`,E?mdX('mdSurDel',x.t+'|'+x.id,mdSurLab(x)):'','sur')).join('')}${E&&!g.addSur?`<button type="button" class="mdadd" data-act="mdSurAdd">+ Fiche</button>`:''}${!SUR.length&&!E?'<span class="muted small">—</span>':''}</div>
    ${g.addSur?`<div class="mdline"><input id="mdSurQ" type="search" data-mdq="sur" value="${esc(g.surQ||'')}" placeholder="PJ, PNJ, lieu, objet…" aria-label="Chercher une fiche" autocomplete="off"><button type="button" class="btn" data-act="mdSurNo">Fermer</button></div><div id="mdSurL" class="mdsurl">${mdSurLHtml(g)}</div>`:''}</div>`;
  const allMots=[...new Set(Object.values(mdAll()).flatMap(x=>x.mots||[]))].sort((a,b)=>a.localeCompare(b,'fr'));
  h+=`<div class="mdsec"><h3 class="rs">Mots-clés</h3><div class="mdchs">${(m.mots||[]).map(w=>mdChip(esc(w),E?mdX('mdMotDel',w,w):'','mot')).join('')}${E&&!g.addMot?`<button type="button" class="mdadd" data-act="mdMotAdd">+ Mot-clé</button>`:''}${!(m.mots||[]).length&&!E?'<span class="muted small">—</span>':''}</div>
    ${g.addMot?`<div class="mdline"><input id="mdMot" type="text" list="mdMotL" placeholder="ex. bal, nuit, Exposition" aria-label="Mot-clé" autocomplete="off"><datalist id="mdMotL">${allMots.map(w=>`<option value="${esc(w)}">`).join('')}</datalist><button type="button" class="btn" data-act="mdMotNo">Annuler</button><button type="button" class="btn pri" data-act="mdMotOk">Ajouter</button></div>`:''}</div>`;
  h+=`<div class="mdsec"><h3 class="rs">Utilisée sur · ${U.length}</h3>${U.length?`<div class="mduses">${U.map(u=>`<${u.o?`button type="button" data-act="mdUseGo" data-k="${esc(u.k)}"`:'div'} class="mduse"><span class="mducat">${esc(u.sub&&mdTx().P[u.sub]===u.cat?mdFull(u.sub):(mdL(u.cat)||'Autre'))}</span><span class="mdutx"><b>${esc(u.lab)}</b><small>${esc(u.role)}</small></span></${u.o?'button':'div'}>`).join('')}</div>`:'<div class="muted small">Non utilisée : choisis-la depuis une fiche (« Médiathèque » au moment d\'ajouter une image).</div>'}</div>`;
  if(D)h+=g.del?`<div class="xpbox mddel"><b>Supprimer cette image partout ?</b> ${U.length?`Elle est utilisée à ${U.length} endroit${U.length>1?'s':''} et disparaîtra de chacun.`:'Elle n\'est utilisée nulle part.'}</div><div class="actions"><button class="btn" data-act="mdDelNo">Annuler</button><button class="btn danger" data-act="mdDelOk">Confirmer</button></div>`
    :`<div class="actions"><button class="btn ghost" style="margin-right:auto;color:var(--bad)" data-act="mdDelAsk">Supprimer</button><button class="btn pri" data-act="closeSheet">Fermer</button></div>`;
  else h+=`<div class="actions"><button class="btn pri" data-act="closeSheet">Fermer</button></div>`;
  return fiShell(g,'Image',h);}
/* Section « Catégories » de la fenêtre d'une image : une puce par sous-catégorie (« Catégorie › Sous-catégorie »), sinon par catégorie ; bleu = automatique */
function mdCatSec(g,id,m,E){const T=mdTx(),C=mdCS(id),A=mdAutoCS(id),man=new Set(m.cats||[]),P=[];
  T.cats.forEach(c=>{if(!C.c.has(c.k))return;const sub=(c.subs||[]).filter(x=>C.s.has(x.k));
    if(sub.length)sub.forEach(x=>{const au=A.s.has(x.k)&&!man.has(x.k);P.push(mdChip(esc(c.l+' › '+x.l),E?mdX(au?'mdCatOff':'mdCatDel',x.k,c.l+' › '+x.l):'',au?'auto':''));});
    else{const au=A.c.has(c.k);P.push(mdChip(esc(c.l),E&&(au||man.has(c.k)||m.cat0===c.k)?mdX(au?'mdCatOff':'mdCatDel',c.k,c.l):'',au?'auto':''));}});
  const opts=T.cats.map(c=>`<option value="${esc(c.k)}">${esc(c.l)}</option>${(c.subs||[]).map(x=>`<option value="${esc(x.k)}">${esc(c.l+' › '+x.l)}</option>`).join('')}`).join('');
  let h=`<div class="mdsec"><h3 class="rs">Catégories</h3><div class="mdchs">${P.join('')}${E&&!g.addCat&&!g.newCat?`<button type="button" class="mdadd" data-act="mdCatAdd">+ Catégorie</button>`:''}${!P.length&&!E?'<span class="muted small">—</span>':''}</div>`;
  if(g.addCat)h+=`<div class="mdline"><select id="mdCatSel" aria-label="Catégorie à ajouter">${opts}</select><button type="button" class="btn" data-act="mdCatNo">Annuler</button><button type="button" class="btn pri" data-act="mdCatOk">Ajouter</button></div><button type="button" class="lk" data-act="mdCatNew">Nouvelle catégorie…</button>`;
  if(g.newCat)h+=`<div class="mdline"><input id="mdCatNom" type="text" placeholder="Nom" aria-label="Nom de la nouvelle catégorie" autocomplete="off"><select id="mdCatPar" aria-label="Rangée dans"><option value="">Catégorie principale</option>${T.cats.map(c=>`<option value="${esc(c.k)}">Sous-catégorie de ${esc(c.l)}</option>`).join('')}</select><button type="button" class="btn" data-act="mdCatNo">Annuler</button><button type="button" class="btn pri" data-act="mdCatCree">Créer</button></div>`;
  if(A.c.size||A.s.size)h+='<div class="muted small">En bleu : d\'après les endroits où l\'image est utilisée.</div>';
  return h+'</div>';}
/* Fenêtre « Catégories » : créer, renommer, ordonner, supprimer (catégories et sous-catégories, toute la table) */
function mdTaxSheet(g){const T=mdTx(),E=mdCan();
  const row=(k,l,i,n,sub)=>{const nm=g.ed===k?`<input id="mdTaxNom" type="text" value="${esc(l)}" aria-label="Nouveau nom" autocomplete="off"><button type="button" class="btn sm" data-act="mdTaxNo">Annuler</button><button type="button" class="btn pri sm" data-act="mdTaxRen" data-v="${esc(k)}">OK</button>`
      :`<span class="mdtxn">${esc(l)}${MD_AUTO.has(k)?' <span class="muted small">auto</span>':''}</span>${E?`<button type="button" class="ibtn sm" data-act="mdTaxEd" data-v="${esc(k)}" aria-label="Renommer ${esc(l)}">${ICON.crayon}</button><button type="button" class="ibtn sm" data-act="mdTaxMv" data-v="${esc(k)}" data-d="-1" aria-label="Monter ${esc(l)}"${i?'':' disabled'}>↑</button><button type="button" class="ibtn sm" data-act="mdTaxMv" data-v="${esc(k)}" data-d="1" aria-label="Descendre ${esc(l)}"${i<n-1?'':' disabled'}>↓</button><button type="button" class="ibtn sm" data-act="mdTaxDelAsk" data-v="${esc(k)}" aria-label="Supprimer ${esc(l)}">✕</button>`:''}`;
    let h=`<div class="mdtxr${sub?' sub':''}">${nm}</div>`;
    if(g.del===k)h+=`<div class="xpbox mddel"><b>Supprimer « ${esc(sub?mdFull(k):l)} » ?</b> Les images restent ; elles perdent seulement ${sub?'cette sous-catégorie':'cette catégorie et ses sous-catégories'}.</div><div class="actions"><button class="btn" data-act="mdTaxDelNo">Annuler</button><button class="btn danger" data-act="mdTaxDelOk" data-v="${esc(k)}">Supprimer</button></div>`;
    return h;};
  const add=par=>g.add===par?`<div class="mdline${par?' sub':''}"><input id="mdTaxNew" type="text" placeholder="${par?'Nouvelle sous-catégorie':'Nouvelle catégorie'}" aria-label="Nom" autocomplete="off"><button type="button" class="btn" data-act="mdTaxNo">Annuler</button><button type="button" class="btn pri" data-act="mdTaxAdd" data-v="${esc(par)}">Créer</button></div>`
    :E?`<button type="button" class="mdadd${par?' sub':''}" data-act="mdTaxAddAsk" data-v="${esc(par)}">${par?'+ Sous-catégorie':'+ Catégorie'}</button>`:'';
  let h=`<div class="blkhd mdhd"><h2>Catégories</h2><button type="button" class="ibtn sm" data-act="closeSheet" aria-label="Fermer">✕</button></div><div class="muted small">Communes à toute la table. « auto » : remplie d'après les endroits où l'image est utilisée.</div><div class="mdtax">`;
  T.cats.forEach((c,i)=>{h+=`<div class="mdtxc">${row(c.k,c.l,i,T.cats.length,false)}${(c.subs||[]).map((x,j)=>row(x.k,x.l,j,c.subs.length,true)).join('')}${add(c.k)}</div>`;});
  h+=add('')+`</div><div class="actions"><button class="btn pri" data-act="closeSheet">Fermer</button></div>`;
  return fiShell(g,'Catégories',h);}
function mdSurLHtml(g){const m=mdAll()[g.id]||{},have=new Set((m.sur||[]).map(x=>x.t+'|'+x.id)),L=mdSurCands(g.surQ||'').filter(x=>!have.has(x.t+'|'+x.id));
  return L.map(x=>`<button type="button" class="mdsuri" data-act="mdSurOk" data-t="${x.t}" data-id="${esc(x.id)}"><b>${esc(x.lab)}</b><small>${esc(x.sub)}</small></button>`).join('')||(g.surQ?'<div class="muted small">Aucune fiche trouvée.</div>':'');}
/* ---------- choix d'une image (partout où l'on ajoute une image) ---------- */
function mdPickOk(){return mdCan()&&mdList().length>0;}
function mdPickSheet(g){const cat=mdFOk(g.f||'all')?(g.f||'all'):'all';let L=mdList();if(cat!=='all')L=L.filter(id=>mdMatch(id,cat));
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
document.addEventListener('keydown',ev=>{if(ev.key!=='Enter'||!S.dlg||(S.dlg.kind!=='mdImg'&&S.dlg.kind!=='mdTax'))return;const t=ev.target;if(!t)return;
  const m={mdNom:'mdNomOk',mdMot:'mdMotOk',mdCatNom:'mdCatCree',mdTaxNom:'mdTaxRen',mdTaxNew:'mdTaxAdd'}[t.id];if(!m)return;ev.preventDefault();
  const b=t.closest('.mdline,.mdtxr');const o=b&&b.querySelector('[data-act="'+m+'"]');mdAct(m,o?{...o.dataset}:{});});
/* ---------- image dans un texte : choisir dans la médiathèque ---------- */
function mdTxtPanel(tool){tool=tool||document.querySelector('.gatool');if(!tool)return;const ek=gaBarKey(tool);const old=document.querySelector('.gains');if(old)old.remove();
  const p=document.createElement('div');p.className='gains mdtxt';const paint=q=>{const L=mdList().filter(id=>!q||[mdName(id),...((mdAll()[id]||{}).mots||[])].some(t=>nrm(t).includes(nrm(q)))).slice(0,30);
    return L.map(id=>`<button type="button" class="mdt sm" data-mdtxt="${esc(id)}" aria-label="${esc(mdName(id))}"><img src="${mdThSrc(id)}"${mdThBig(id)} alt=""><span class="mdnm">${esc(mdName(id))}</span></button>`).join('')||'<div class="muted small">Aucune image.</div>';};
  p.innerHTML=`<div class="field"><label for="mdTxtQ">Chercher dans la médiathèque</label><input id="mdTxtQ" type="search" autocomplete="off"></div><div class="mdgrid pick" id="mdTxtG">${paint('')}</div><div class="actions"><button type="button" class="btn" data-gains="no">Annuler</button></div>`;
  if(ek)S._force=false;tool.after(p);p.querySelector('#mdTxtQ').addEventListener('input',e=>{p.querySelector('#mdTxtG').innerHTML=paint(e.target.value);});
  p.addEventListener('click',ev=>{const b=ev.target.closest('[data-mdtxt],[data-gains]');if(!b)return;ev.preventDefault();ev.stopPropagation();
    if(b.dataset.mdtxt){const id=b.dataset.mdtxt,k=gaTxtKey(ek,'m');
      p.innerHTML=`<img src="${mdThSrc(id)}" alt=""><div class="field"><label for="gaLeg">Légende — facultative</label><input id="gaLeg" type="text" autocomplete="off"></div><div class="actions"><button type="button" class="btn" data-gains="no">Annuler</button><button type="button" class="btn pri" data-mdok="1">Insérer</button></div>`;
      p.querySelector('[data-mdok]').addEventListener('click',e2=>{e2.preventDefault();e2.stopPropagation();const lab=(p.querySelector('#gaLeg').value||'').trim().replace(/[|\]]/g,' ');mdUse(k,id);
        if(typeof FI_BIG!=='undefined'&&FI_BIG[id])FI_BIG[k]=FI_BIG[id];p.remove();gaInsTok(k,lab,ek);});const i=p.querySelector('#gaLeg');if(i)i.focus();return;}
    p.remove();gaPanEnd();});}
document.addEventListener('mousedown',ev=>{if(ev.target.closest&&ev.target.closest('[data-mdtxtopen]'))ev.preventDefault();});
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-mdtxtopen]');if(!b)return;ev.preventDefault();mdTxtPanel(b.closest('.gatool,.edbar'));});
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
  if(a==='mdCatNo'){if(G){G.addCat=false;G.newCat=false;S._fiRedraw=true;render();}return true;}
  if(a==='mdCatOk'){const s=document.getElementById('mdCatSel');if(!G||!s||!s.value)return true;G.addCat=false;mdCatSet(G.id,s.value,put);return true;}
  if(a==='mdCatNew'){if(G){G.addCat=false;G.newCat=true;S._fiRedraw=true;render();const i=document.getElementById('mdCatNom');if(i)i.focus();}return true;}
  if(a==='mdCatCree'){if(!G)return true;const i=document.getElementById('mdCatNom'),p=document.getElementById('mdCatPar'),v=i?i.value.trim():'',par=p?p.value:'';if(!v){if(i)i.focus();return true;}
    G.newCat=false;const k=mdTaxNew(v,par);if(k)mdCatSet(G.id,k,put);return true;}
  if(a==='mdCatOff'){put(x=>{x.catsOff=[...new Set([...(x.catsOff||[]),d.v])];return x;});return true;}
  if(a==='mdCatDel'){put(x=>{x.cats=(x.cats||[]).filter(c=>c!==d.v);if(x.cat0===d.v)delete x.cat0;return x;});return true;}
  const X=g&&g.kind==='mdTax'?g:null,redo=()=>{S._fiRedraw=true;render();};
  if(a==='mdTaxOpen'){if(mdCan()){fiOpenDlg({kind:'mdTax'});render();}return true;}
  if(a==='mdTaxEd'){if(X){X.ed=d.v;X.add=null;X.del=null;redo();const i=document.getElementById('mdTaxNom');if(i){i.focus();i.select();}}return true;}
  if(a==='mdTaxNo'){if(X){X.ed=null;X.add=null;redo();}return true;}
  if(a==='mdTaxRen'){const i=document.getElementById('mdTaxNom'),v=i?i.value.trim():'';if(!X)return true;X.ed=null;if(!v){redo();return true;}
    mdTaxPut(C=>C.map(c=>c.k===d.v?{...c,l:v}:{...c,subs:(c.subs||[]).map(x=>x.k===d.v?{...x,l:v}:x)}));return true;}
  if(a==='mdTaxMv'){const dir=+d.d;mdTaxPut(C=>{const mv=L=>{const i=L.findIndex(x=>x.k===d.v),j=i+dir;if(i<0||j<0||j>=L.length)return L;const n=L.slice();[n[i],n[j]]=[n[j],n[i]];return n;};
      return C.some(c=>c.k===d.v)?mv(C):C.map(c=>({...c,subs:mv(c.subs||[])}));});return true;}
  if(a==='mdTaxDelAsk'){if(X){X.del=d.v;X.ed=null;X.add=null;redo();}return true;}
  if(a==='mdTaxDelNo'){if(X){X.del=null;redo();}return true;}
  if(a==='mdTaxDelOk'){if(X)X.del=null;mdTaxPut(C=>C.filter(c=>c.k!==d.v).map(c=>({...c,subs:(c.subs||[]).filter(x=>x.k!==d.v)})));if(S.mdF&&!mdFOk(S.mdF))S.mdF='all';return true;}
  if(a==='mdTaxAddAsk'){if(X){X.add=d.v||'';X.ed=null;X.del=null;redo();const i=document.getElementById('mdTaxNew');if(i)i.focus();}return true;}
  if(a==='mdTaxAdd'){const i=document.getElementById('mdTaxNew'),v=i?i.value.trim():'';if(!X)return true;if(!v){if(i)i.focus();return true;}X.add=null;mdTaxNew(v,d.v||'');return true;}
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
/* Ajoute une catégorie (par = '') ou une sous-catégorie de par ; renvoie sa clé (celle d'un nom déjà pris dans le même niveau) */
function mdTaxNew(l,par){if(!mdCan())return '';const T=mdTx(),same=(par?mdSubsOf(par):T.cats).find(x=>nrm(x.l)===nrm(l));if(same)return same.k;
  const k=(par?'s-':'c-')+Date.now().toString(36)+Math.floor(Math.random()*1e4).toString(36);
  mdTaxPut(C=>par?C.map(c=>c.k===par?{...c,subs:[...(c.subs||[]),{k,l}]}:c):[...C,{k,l,subs:[]}]);return k;}
/* Met la catégorie ou sous-catégorie v sur l'image : automatique retirée → simplement remise, sinon ajoutée */
function mdCatSet(id,v,put){const R=mdAutoCS(id,true),au=R.c.has(v)||R.s.has(v);
  put(x=>{const p=mdTx().P[v];x.catsOff=(x.catsOff||[]).filter(c=>c!==v&&c!==p);if(!au)x.cats=[...new Set([...(x.cats||[]),v])];if(!x.catsOff.length)delete x.catsOff;return x;});}
/* Après l'envoi d'une image libre (« + » de la page Images) : sa fenêtre s'ouvre pour lui donner un nom */
function mdAfterLib(g){if(!g||g.then!=='mdlib')return;const id=g.cid;setTimeout(()=>{if(mdAll()[id]){fiOpenDlg({kind:'mdImg',id,edNom:true});render();const i=document.getElementById('mdNom');if(i){i.focus();i.select();}}},50);}
