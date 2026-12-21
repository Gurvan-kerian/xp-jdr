/* La belle appli — démarrage et écoute des données partagées
   Aucune donnée de jeu n'est créée ici : le code lit ce qui est dans Supabase.
   La version des données (meta/schema) est contrôlée une fois tout chargé (schemaCheck). */
function afterLoad(){schemaCheck();if(modelV1()&&!writesLocked())fxSyncAll();rebuildRaces();render();}
function start(){
  render();
  const timer=setTimeout(()=>{if(!S.ready&&!S.gate){setSync('err','Données injoignables pour l\'instant');}},10000);
  getDb().then(db=>{
    if(!db){setSync('local');S.ready=true;render();return;}
    DB=db;if(typeof mdWrap==='function')mdWrap(db); /* 20/12 : médiathèque — DB.img résout l'emplacement vers son image */
    const on=(path,f)=>db.doc(path).onSnapshot(snap=>{if(snap.metadata.hasPendingWrites)return;f(snap.data());afterLoad();},()=>{});
    db.collection('media').onSnapshot(snap=>{if(snap.metadata.hasPendingWrites)return;const m={};snap.docs.forEach(d=>{const x=d.data();if(x)m[d.id]=x;});S.media=m;if(typeof mdIndex==='function')mdIndex();render();},()=>{}); /* 20/12 : médiathèque */
    db.collection('chars').onSnapshot(snap=>{
      if(snap.metadata.hasPendingWrites)return;
      const m={};snap.docs.forEach(d=>{const x=d.data();if(x)m[d.id]=normNoms(x);});
      S.chars=m;S.ready=true;clearTimeout(timer);if(!snap.metadata.fromCache)setSync('ok');afterLoad();
    },e=>{setSync('err','Lecture impossible');});
    db.collection('players').onSnapshot(snap=>{
      if(snap.metadata.hasPendingWrites)return;
      const m={};snap.docs.forEach(d=>{const x=d.data();if(x)m[d.id]=x;});
      S.players=m;S.playersReady=true;afterLoad();idInit();
    },()=>{});
    on('meta/schema',x=>{S.schema=x||null;S.schemaReady=true;});
    on('meta/heritage',x=>{S.heritage={...(x||{}),deps:Array.isArray(x&&x.deps)?x.deps:[]};});
    on('meta/secrets',x=>{S.secretsDoc=x||null;S.secrets=(x&&Array.isArray(x.list))?x.list:[];S.secretProps=(x&&x.props)||[];S.secretsReady=true;});
    on('meta/planning',x=>{S.dates=(x&&Array.isArray(x.dates))?x.dates:[];S.dEcart=(x&&Array.isArray(x.ecartes))?x.ecartes:[];S.datesReady=true;});
    on('meta/params',x=>{S.params=x&&x.versions?x:{versions:[]};S.paramsReady=true;applyParams();});
    on('meta/pouvoirs',x=>{S.pouvoirs=(x&&x.byId)||{};S.pouvoirsReady=true;});
    on('meta/capacites',x=>{S.capacites=(x&&x.byId)||{};S.capReady=true;});
    on('meta/signalements',x=>{S.signalDoc=x||null;});
    on('meta/imports',x=>{S.kkImp=x||null;});
    on('meta/cartes',x=>{S.caCfg=x||null;});
    on('meta/fiefs',x=>{S.fgCfg=x||null;if(S.paramsReady)applyParams();});
    on('meta/listes',x=>{if(typeof listesApply==='function')listesApply(x);}); /* lot 6 ter : listes de l'appli */
    on('meta/notifs',x=>{S.ntCfg=x||null;}); /* 20/12 : réglages des notifications */
    on('meta/mdcats',x=>{S.mdTax=x||null;}); /* 20/12 : catégories de la médiathèque */
    on('meta/ronce',x=>{S.ronce=x||null;}); /* 05/12 : galerie commune (La galerie d'Albert Villefort depuis le 12/12) */
    on('meta/regles',x=>{S.rgCfg=x||null;}); /* 19/12 : texte des blocs des Règles, blocs ajoutés */
    on('meta/reglesTab',x=>{S.rgK=x||null;}); /* 21/12 : corrections des règles en tableaux (manœuvres, compétences, Fortune) */
    on('meta/accueil',x=>{S.accueil=x||null;}); /* UX3 : texte d'accueil */ /* lot 7 : réglages des fiefs */ /* lot Cartes : catégories et moyens de déplacement */ /* lot 8 : comptes rendus d'import Kanka */
    on('meta/creatures',x=>{S.creatures=(x&&Array.isArray(x.list))?x.list:[];S.creaturesReady=true;});
    on('meta/profils',x=>{S.profils=x&&x.byId?x:null;S.profilsReady=true;applyProfils();});
    on('meta/races',x=>{S.races=(x&&x.byId)||{};S.racesReady=true;});
    db.doc('meta/portraits').onSnapshot(snap=>{
      if(snap.metadata.hasPendingWrites)return;
      const x=snap.data(),v=x&&x.v||0;if(S.ptrV===v&&S.ptr)return;S.ptrV=v;
      ptrLoad(db); /* lot egress (02/12) : vignettes en mémoire du navigateur, seules les vignettes changées sont téléchargées */
    },()=>{});
    db.collection('journaux').onSnapshot(snap=>{if(snap.metadata.hasPendingWrites)return;const m={};snap.docs.forEach(d=>{const x=d.data();if(x)m[d.id]=x;});S.jour=m;S.jourReady=true;afterLoad();},()=>{}); /* lot 2 : une ligne par journal ou quête */
    on('meta/relations',x=>{S.relp=x||{};});
    on('meta/calendrier',x=>{S.cal=x||null;S.calReady=true;}); /* lot 3 : date du jeu et fêtes */
    db.collection('trame').onSnapshot(snap=>{if(snap.metadata.hasPendingWrites)return;const m={};snap.docs.forEach(d=>{const x=d.data();if(x)m[d.id]=x;});S.trame=m;S.trameReady=true;render();},()=>{S.trameReady=true;}); /* La Trame (12/12) */
    db.collection('fiches').onSnapshot(snap=>{if(snap.metadata.hasPendingWrites)return;const m={};snap.docs.forEach(d=>{const x=d.data();if(x)m[d.id]=x;});S.fiches=m;S.fichesReady=true;render();},()=>{}); /* lot 1 */
    db.collection('brouillons').onSnapshot(snap=>{if(snap.metadata.hasPendingWrites)return;const m={};snap.docs.forEach(d=>{const x=d.data();if(x)m[d.id]=x;});S.brouillons=m;S.brouillonsReady=true;afterLoad();},()=>{S.brouillonsReady=true;afterLoad();}); /* lot C : brouillons de création */
    on('gains/all',x=>{S.events=(x&&x.events)||[];S.eventsReady=true;});
  }).catch(()=>{setSync('local');S.ready=true;render();});
}
rebuildRaces();
start();

/* ---------- Lot « egress » (02/12/2026) : vignettes (collection portraits) gardées dans IndexedDB ----------
   Premier passage : xp_portraits complet, rangé en cache. Ensuite : xp_portraits_since(since) = vignettes changées + liste des ids.
   Replis : fonction SQL absente → xp_portraits complet ; IndexedDB indisponible → vignettes en mémoire seulement. */
const PTR_DB='xpjdr-ptr';
function ptrIdb(){return new Promise((ok,ko)=>{try{if(!window.indexedDB)return ko(new Error('idb'));const q=indexedDB.open(PTR_DB,1);
  q.onupgradeneeded=()=>{const d=q.result;if(!d.objectStoreNames.contains('p'))d.createObjectStore('p');if(!d.objectStoreNames.contains('m'))d.createObjectStore('m');};
  q.onsuccess=()=>ok(q.result);q.onerror=()=>ko(q.error);}catch(e){ko(e);}});}
function ptrIdbAll(d){return new Promise((ok,ko)=>{const t=d.transaction(['p','m'],'readonly'),m={};let since=null;
  const c=t.objectStore('p').openCursor();c.onsuccess=()=>{const k=c.result;if(k){m[k.key]=k.value;k.continue();}};
  const g=t.objectStore('m').get('since');g.onsuccess=()=>{since=g.result||null;};
  t.oncomplete=()=>ok({m,since});t.onerror=()=>ko(t.error);});}
function ptrIdbPut(d,put,del,since,clear){return new Promise((ok,ko)=>{const t=d.transaction(['p','m'],'readwrite'),P=t.objectStore('p');
  if(clear)P.clear();for(const [k,v] of Object.entries(put||{}))P.put(v,k);for(const k of del||[])P.delete(k);
  if(since)t.objectStore('m').put(since,'since');t.oncomplete=()=>ok();t.onerror=()=>ko(t.error);});}
const ptrMaxAt=rows=>(rows||[]).reduce((m,r)=>r&&r.updated_at&&r.updated_at>m?r.updated_at:m,'')||null;
let ptrBusy=null;
function ptrLoad(db){if(ptrBusy){ptrBusy.again=true;return ptrBusy.p;}const st={again:false};st.p=(async()=>{
  try{await ptrLoad0(db);}catch(e){}finally{const a=st.again;ptrBusy=null;if(a)ptrLoad(db);}})();ptrBusy=st;return st.p;}
async function ptrLoad0(db){
  let d=null,c=null;try{d=await ptrIdb();c=await ptrIdbAll(d);}catch(e){d=null;c=null;}
  if(c&&c.since&&Object.keys(c.m).length){
    if(!S.ptr){S.ptr={...c.m};render();} /* affichage immédiat depuis le cache */
    let r=null;try{r=await db.portraitsSince(c.since);}catch(e){if(!(e&&(e.status===404||e.status===400)))return; /* panne réseau : on garde le cache */ r=null;}
    if(r&&Array.isArray(r.ids)){const put={},keep=new Set(r.ids);
      for(const x of r.rows||[])if(x&&x.data&&x.data.img)put[x.id]=x.data.img;
      const m={...c.m,...put},del=Object.keys(m).filter(k=>!keep.has(k));for(const k of del)delete m[k];
      S.ptr=m;render();try{await ptrIdbPut(d,put,del,r.now||c.since);}catch(e){}return;}
  }
  const rows=await db.portraits();const m={};for(const r of rows||[])if(r&&r.data&&r.data.img)m[r.id]=r.data.img;
  S.ptr=m;render();
  if(d){try{await ptrIdbPut(d,m,[],ptrMaxAt(rows)||new Date().toISOString(),true);}catch(e){}}
}
