/* Droits par profil : tout élément préparé n'est créable, modifiable, visible et révélable que par un MJ (17/12/2026).
   Usage : node tests/droits-profils.test.js — données inventées (chaque élément réservé au MJ porte un marqueur « ZZ »).
   1. Parcours automatique de l'appli (écrans, fenêtres, menus, suggestions, recherche, « @ », export) en gestion, Joueur, Visiteur et dans chaque vue « Voir comme » : aucun marqueur ; MJ : marqueurs présents.
   2. Actions : création révélée d'office hors MJ, catalogue, race, PNJ, suppression réservée, types, secrets, Profils.
   3. Race jouée connue de toute la table ; quêtes publiques par défaut ; « Voir comme » par rang ; changement d'identité toujours avec PIN. */
const fs=require('fs'),path=require('path'),http=require('http'),os=require('os');
let chromium;try{({chromium}=require('playwright'));}catch(e){({chromium}=require('/opt/npm-tools/node_modules/playwright'));}
const {loadApp}=require('./harness.js');
const ROOT=path.join(__dirname,'..');
let fails=0;const ok=(c,m)=>{if(c)console.log('  ✓ '+m);else{fails++;console.log('  ✗ '+m);}};
const GEN=loadApp(ROOT,['config','engine','modele']);
const now='2026-12-12T09:00:00.000Z';
const fi=(id,genre,nom,o)=>({id,genre,nom,type:'',parent:'',kanka:'',vis:'rev',eye:{desc:true,sait:true},desc:'',sait:[],notes:'',par:'lorenzo',cree:now,modif:now,...o});
function demoDocs(){const ch=(id,court,type,o)=>({...GEN.run(`newChar(${JSON.stringify(id)},${JSON.stringify(court)},${JSON.stringify(court)},${JSON.stringify(type)})`),...o});
  const F8=Array(8).fill(false),E8=Array(8).fill('');
  const eyeEl={fiche:true,por:true,car:true,cap:true,av:false,dv:true,pred:true,fut:true,at:true,typ:true,sp:true,pw:[true,false,true,true,true,true,true,true]};
  return {'meta/schema':{v:2},
    'players/lorenzo':{id:'lorenzo',nom:'Lorenzo',role:'MJ',persos:[]},
    'players/gerard':{id:'gerard',nom:'Gérard',role:'Joueur',gestion:true,persos:[]},
    'players/anne':{id:'anne',nom:'Anne',role:'Joueur',persos:['sloan']},
    'chars/sloan':ch('sloan','Sloan','PJ',{race:'Humain'}),
    'chars/fab':ch('fab','Fabrice','PNJ',{nom:'Fabrice Cauteleux',vis:'rev',eye:{role:true},race:'Elfe',genre:'m',statut:'actif',por:{role:'Membre des Utopiens.'},
      situ:{orgs:[{id:'s1',nom:'Monarchie',f:'mon',role:'Prévôt'},{id:'s3',nom:'Cercle Obscur',f:'uto',role:'Agent double'}]}}),
    'chars/mys':ch('mys','Mystère','PNJ',{nom:'Homme Mystère',vis:'prep',race:'Ondin',statut:'actif',por:{role:'Inconnu de tous.'}}),
    'chars/ond':ch('ond','Ondoyant','PNJ',{nom:'Ondoyant Visible',vis:'rev',race:'Ondin',statut:'actif'}),
    'meta/creatures':{list:[{id:'elfes',fam:'trad',nom:'Elfes',done:false},{id:'ondines',fam:'trad',nom:'Ondines',done:false}]},
    'meta/races':{byId:{elfes:{sing:'Elfe',car:{Force:[1,5],Esprit:[2,6],'Agilité':[3,7],Prestance:[3,7],Perception:[2,6],'Précision':[2,6],'Sang Froid':[1,5],Constitution:[1,5]},
        acc:[],pred:['Culture'],fut:[],at:[],
        av:[{id:'av-belle',nom:'Belle mine',desc:'+2 en séduction',fx:[{t:'jet',id:'fx-a1',txt:'aux tentatives de séduction',val:2,cible:'Séduction',quand:'m'}]}],dv:[{id:'dv-fier',nom:'Fierté',desc:'orgueil',fx:[]}],
        typ:[],sp:[],spf:[],cap:[],choix:[],pw:{m:['pw-cha','pw-sec','',''],d:['',''],p:'',l:''},pwi:F8,pwv:E8,eye:eyeEl,kanka:'',por:{acc:'Les Elfes sont gracieux.'}},
      ondines:{sing:'Ondin',fem:'Ondine',car:null,acc:[],pred:[],fut:[],at:[],av:[],dv:[],typ:[],sp:[],spf:[],cap:[],choix:[],pw:{m:['','','',''],d:['',''],p:'',l:''},pwi:F8,pwv:E8,eye:{fiche:false},kanka:'',por:{acc:'Peuple des eaux profondes.'}}}},
    'meta/pouvoirs':{byId:{'pw-cha':{nom:'Charme',desc:'La cible tombe amoureuse.',cat:'ordinaire',nat:'m',type:'actif',prec:false,fx:[],var:[]},
      'pw-sec':{nom:'Brume secrète',desc:'Pouvoir non découvert.',cat:'ordinaire',nat:'m',type:'actif',prec:false,fx:[],var:[]}}},
    'meta/capacites':{byId:{}},
    'fiches/par':fi('par','lieu','Paris',{type:'Ville',notes:'Note MJ cachée',orgs:[{id:'lo1',f:'mon',nom:'Monarchie'},{id:'lo2',f:'uto',nom:'Cercle Obscur'}]}),
    'fiches/tou':fi('tou','lieu','Tour Fréhel',{sait:[{id:'i1',txt:'Une tour engloutie.',rev:true},{id:'i2',txt:'Entrée cachée sous la mer.',rev:false}]}),
    'fiches/grt':fi('grt','lieu','Grotte oubliée',{vis:'prep',desc:'Lieu préparé.'}),
    'fiches/obj':fi('obj','objet','Tube acoustique',{uniq:false,det:[{id:'fab'},{id:'mys'}],carac:{taille:'20 cm'}}),
    'fiches/mon':fi('mon','org','Monarchie',{type:'Gouvernement',rel:[{id:'rl1',f:'uto',nom:'Cercle Obscur',lab:'ennemis'}]}),
    'fiches/uto':fi('uto','org','Cercle Obscur',{type:'Activiste',vis:'prep'}),
    'meta/secrets':{list:[
      {n:1,titre:'Le pacte',titrePts:1,slots:{vm:[{txt:'Vérité connue',pts:3,date:'2026-11-01'},{txt:'Vérité préparée cachée',pts:3,hid:true}],vmin:[null],h:[{txt:'Indice trouvé',pts:1,date:'2026-11-02'}]}},
      {n:2,titre:'Titre préparé caché',titrePts:1,titreHid:true,slots:{vm:[null],vmin:[],h:[]}}],props:[]},
    'gains/all':{events:[]}};}
const DOCS=demoDocs();
const SECRETS=['Vérité préparée cachée','Titre préparé caché','Cercle Obscur','Ondin','Belle mine','séduction','Note MJ cachée','Mystère','Grotte oubliée','Brume secrète','Entrée cachée'];
const TYPES={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.json':'application/json','.jpg':'image/jpeg'};
function serve(){return new Promise(res=>{const s=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);const f=path.join(ROOT,u==='/'?'index.html':u);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
  s.listen(0,()=>res(s));});}
function fakeDb(docs){const rows=Object.entries(docs).map(([k,data])=>{const [coll,id]=k.split('/');return {coll,id,data};});
  const J=(route,b)=>route.fulfill({status:200,contentType:'application/json',body:b===undefined?'':JSON.stringify(b)});
  return {rows,get:k=>{const [c,i]=k.split('/');const x=rows.find(r=>r.coll===c&&r.id===i);return x&&x.data;},async handle(route){const fn=route.request().url().split('/rpc/')[1];const a=JSON.parse(route.request().postData()||'{}');
    if(fn==='xp_list')return J(route,rows);
    if(fn==='xp_since')return J(route,{rows:[],del:[],now:new Date().toISOString()});
    if(fn==='xp_set'){const i=rows.findIndex(x=>x.coll===a.p_coll&&x.id===a.p_id);const r={coll:a.p_coll,id:a.p_id,data:a.p_data};if(i>=0)rows[i]=r;else rows.push(r);return J(route);}
    if(fn==='xp_delete'){const i=rows.findIndex(x=>x.coll===a.p_coll&&x.id===a.p_id);if(i>=0)rows.splice(i,1);return J(route);}
    if(fn==='xp_portraits')return J(route,rows.filter(r=>r.coll==='portraits'));
    if(/^xp_img/.test(fn))return J(route,null);
    return route.fulfill({status:404,body:'absent'});}};}
async function open(browser,base,db,me,vp){const ctx=await browser.newContext({viewport:vp||{width:1280,height:900},acceptDownloads:true});const page=await ctx.newPage();const errs=[];
  page.on('pageerror',e=>errs.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|service ?worker/i.test(m.text()))errs.push(m.text());});
  await page.route('**/rest/v1/rpc/**',r=>db.handle(r));await page.route('**/functions/v1/notify',r=>r.fulfill({status:200,contentType:'application/json',body:'{"sent":0}'}));await page.route(/fonts\.(googleapis|gstatic)/,r=>r.fulfill({status:200,body:''}));
  await page.addInitScript(([me])=>{localStorage.setItem('xp.code','test');localStorage.setItem('xp.me',me);},[me]);
  await page.goto(base+'/index.html');await page.waitForFunction(()=>typeof S!=='undefined'&&S.schemaReady&&S.playersReady&&S.racesReady&&S.fichesReady!==undefined);await page.waitForTimeout(300);
  await page.evaluate(()=>{S.fichesReady=true;S.id&&(S.id.state='ok');S.view='team';render();});
  return {page,errs,ctx};}
const wait=(page,n)=>page.waitForTimeout(n||200);
const donnees=page=>page.evaluate(()=>{S.view='params';S.ptab='donnees';S.dlg=null;S._force=true;render();return document.getElementById('app').textContent;});
const ALL=['race','pw','cap','pp','pnj','lieu','objet','famille','org'];
/* Fonctions de la page : export → octets, relecture, modification des lignes */
const HELP=`window.__T={
  bytes:sel=>Array.from(txBook(txSheets(sel))),
  read:async a=>txReadBook(new Uint8Array(a).buffer),
  plan:B=>{const P=txPlan(B);return {list:P.list.map(x=>({g:x.g,id:x.id,nom:x.nom,act:x.act,ch:x.ch.map(c=>[c.c,c.av,c.ap,c.del?'del':c.add?'add':''])})),warn:P.warn.map(w=>w.sh+' '+w.r+' '+w.m),info:P.info};},
  ix:(B,sh,h)=>B[sh][0].indexOf(h),
  set:(B,sh,id,h,v)=>{const R=B[sh].find((r,i)=>i&&r&&r[0]===id)||B[sh].find((r,i)=>i&&r&&r.includes(id));R[__T.ix(B,sh,h)]=v;},
  add:(B,sh,o)=>{const R=[];for(const k in o)R[__T.ix(B,sh,k)]=o[k];B[sh].push(R);},
  del:(B,sh,f)=>{B[sh]=B[sh].filter((r,i)=>!i||!r||!f(r));}};`;

const D=DOCS;
D['players/paul']={id:'paul',nom:'Paul',role:'Joueur',persos:[]};
for(const g of ['lieu','org','famille','objet','bete','carte','art','chrono'])D['fiches/zz'+g]=fi('zz'+g,g,'ZZ-'+g,{vis:'prep',type:'ZZtype-'+g,desc:'ZZdesc-'+g,notes:'ZZnotes-'+g});
Object.assign(D['fiches/par'],{notes:'ZZnoteMJ',sait:[{id:'i9',txt:'ZZareveler',rev:false}]});
D['fiches/vart']=fi('vart','art','Art visible',{});
D['chars/zzp']={...JSON.parse(JSON.stringify(D['chars/mys'])),id:'zzp',court:'ZZpnj',nom:'ZZ-pnj',titre:'ZZtitre'};
D['chars/fab'].pnpw={pw:['pw-zzb'],cap:[]};D['chars/fab'].eye={...D['chars/fab'].eye,pw:false};
D['meta/creatures'].list.push({id:'zzr',fam:'trad',nom:'ZZ-race',done:false});
const R=D['meta/races'].byId;R.zzr={...JSON.parse(JSON.stringify(R.ondines)),sing:'ZZ-race',fem:'ZZ-racef',por:{acc:'ZZaccroche'}};
R.elfes.av[0].nom='ZZavantage';R.elfes.pw.m[1]='pw-sec';R.elfes.eye.at=false;R.elfes.eye.cap=false;R.elfes.eye.sp=false;R.elfes.eye.por=false;R.elfes.at=['ZZatout'];R.elfes.cap=['cap-zz'];R.elfes.sp=[{c:'Culture',s:'ZZspec'}];R.elfes.por.acc='ZZportrait';R.elfes.infos=[{id:'in1',txt:'ZZinfo',cache:true},{id:'in2',txt:'Info vue'}];
D['meta/pouvoirs'].byId['pw-sec'].nom='ZZ-pouvoir';D['meta/pouvoirs'].byId['pw-sec'].desc='ZZpwdesc';D['meta/pouvoirs'].byId['pw-zzb']={nom:'ZZ-pouvoirPNJ',desc:'',cat:'ordinaire',nat:'m',type:'actif',prec:false,fx:[],var:[]};D['meta/pouvoirs'].byId['pw-orph']={nom:'ZZ-orphelin',desc:'',cat:'profond',nat:'d',type:'',prec:false,fx:[],var:[]};
D['meta/capacites'].byId['cap-zz']={nom:'ZZ-capacite',desc:'ZZcapdesc',type:'actif',fx:[],var:[]};
D['meta/secrets'].list[0].slots.vm[1].txt='ZZverite';D['meta/secrets'].list[1].titre='ZZtitresecret';
D['meta/signalements']={list:[{id:'sg1',obj:{t:'pouvoir',id:'pw-sec'},champ:'ZZsignal',statut:'verifier',note:'ZZsignote',ok:false}]};
D['fiches/vc']=fi('vc','carte','Carte visible',{iw:100,ih:100});D['fiches/rep1']=fi('rep1','rep','ZZ-repere',{vis:'prep',carte:'vc',x:10,y:10,cid:'vc'});

const CRAWL=async()=>{
  const F=new Map();const KS=Object.keys(S);let snap=null;
  const take=()=>{const o={};for(const k of Object.keys(S)){if(k==='id')continue;try{o[k]=structuredClone(S[k]);}catch(e){}}return o;};
  const base0=take();const ME0=ME;
  const put=o=>{ME=ME0;const c=structuredClone(o);for(const k of Object.keys(S))if(k!=='id'&&!(k in c))try{structuredClone(S[k]);delete S[k];}catch(e){}Object.assign(S,c);};
  const ctxs={};const scan=w=>{w+=(ME!==ME0?' [moi='+ME+']':'')+(isGest()?' [G]':'');const A=[document.getElementById('app'),document.getElementById('sheetRoot')];let t='';for(const a of A){if(!a)continue;t+=a.innerHTML+' ';for(const x of a.querySelectorAll('input,textarea'))t+=x.value+' ';}for(const m of t.match(/ZZ[\wéàè-]+/g)||[]){if(!F.has(m))F.set(m,new Set());F.get(m).add(w);if(!ctxs[m]){const i=t.indexOf(m);ctxs[m]=w+' :: '+t.slice(Math.max(0,i-160),i+50).replace(/\s+/g,' ');}}};
  const draw=()=>{S._force=true;S._fiRedraw=true;try{render();}catch(e){F.set('ERR '+e.message.slice(0,60),new Set(['draw']));}};
  const V=[];const add=(n,o)=>V.push([n,o]);
  for(const v of ['home','team','gains','planning','players','rules'])add(v,{view:v});
  for(const u of ['home','chron','chrono','secrets','pnj','famille','org','lieu','carte','objet','creatures','pouvoirs','art','bete','trame','ronce'])add('uni:'+u,{view:'univers',uni:u,fi:null,sec:null,rf:null});
  add('caps',{view:'univers',uni:'pouvoirs',fi:null,pcat:'cap'});
  for(const t of ['','creation','couts','fief','pnj','profils','cartes','listes','accueil','donnees'])add('param:'+t,{view:'params',ptab:t});
  for(const l of ['org','famille','objet','bete','carte','art','chrono','jour','app','lieu'])add('listes:'+l,{view:'params',ptab:'listes',fiLv:l});
  add('lieu Paris',{view:'univers',uni:'lieu',fi:'par'});add('objet',{view:'univers',uni:'objet',fi:'obj'});add('org',{view:'univers',uni:'org',fi:'mon'});add('pnj',{view:'sheet',sel:'fab'});add('pw',{view:'univers',uni:'pouvoirs',fi:'pw:pw-cha'});add('art',{view:'univers',uni:'art',fi:'vart'});add('carte',{view:'univers',uni:'carte',fi:'vc'});add('secret1',{view:'univers',uni:'secrets',sec:1});add('secret2',{view:'univers',uni:'secrets',sec:2});add('todo',{view:'todo'});
  for(const t of ['id','prog','hist','sit','rel','jour','pou','nat','comp'])add('pj:'+t,{view:'sheet',sel:'sloan',shTab:t});
  const real=Object.values(S.chars).length;
  const click=(sig,root)=>{};
  const sigs=()=>{const M=new Map();for(const e of document.querySelectorAll('#app [data-act],#sheetRoot [data-act]')){const d=e.dataset,s=JSON.stringify([d.act,d.k||'',d.g||'',d.v||'',d.t||'',d.b||'',d.act==='lnk'||/Open|Go|sel$/.test(d.act)?d.id||'':'' ]);if(!M.has(s))M.set(s,e);}return M;};
  const SKIP=/^(logout|asViewOff|idVisit|txGo|pushOn|pushOff|nothing)$/;
  let n=0;const t0=Date.now();const done=new Set();
  for(const [name,o] of V){done.clear();put(base0);S.dlg=null;S.sheet=null;Object.assign(S,structuredClone(o));draw();scan(name);const st=take();const L1=[...sigs().keys()];
   for(const s1 of L1){const a1=JSON.parse(s1)[0];if(SKIP.test(a1)||done.has(s1+(a1==='fiFold'?'':'')) )continue;done.add(s1);if(Date.now()-t0>60000)break;put(st);draw();const e=sigs().get(s1);if(!e)continue;try{e.click();}catch(x){}n++;draw();scan(name+' > '+a1+(JSON.parse(s1).slice(1).filter(Boolean).length?'('+JSON.parse(s1).slice(1).filter(Boolean).join(',')+')':''));
     if(S.dlg||S.sheet||S.rfEd||S.view==='crea'){const st2=take();const L2=[...sigs().keys()].filter(x=>!done.has(x)).slice(0,120);for(const s2 of L2){const a2=JSON.parse(s2)[0];if(SKIP.test(a2)||/^(closeSheet)$/.test(a2))continue;done.add(s2);put(st2);draw();const e2=sigs().get(s2);if(!e2)continue;try{e2.click();}catch(x){}n++;draw();scan(name+' > '+a1+' > '+a2);}}}}
  put(base0);const X={n,sec:Math.round((Date.now()-t0)/1000)};
  X.at=[...new Set(['zz','ZZ-'].flatMap(q=>fiSugList(q).map(x=>x.nom)))];const sr=srRun('zz');X.srch=[...sr.N,...sr.T].map(x=>x.nom+'/'+(x.where||''));
  try{X.sig=atItems().map(x=>x.txt+' '+x.sub).filter(x=>/ZZ/.test(x));}catch(e){X.sig='err '+e.message;}
  X.ctx=ctxs;return {n,X,F:[...F.keys()],ou:[...F].map(([k,v])=>k+' : '+[...v].slice(0,2).join(' ; '))};};
/* Outils de page */
const TOOLS=`window.A=(a,d)=>{const e=document.createElement('button');e.dataset.act=a;for(const k in d||{})e.dataset[k]=d[k];document.getElementById('app').appendChild(e);e.click();};
window.go=x=>{S.dlg=null;S.rf=null;S.fi=null;S.sec=null;S.rfEd=false;S.confirm=null;Object.assign(S,x);S._force=true;render();};
window.tout=()=>document.getElementById('app').innerHTML+(document.getElementById('sheetRoot')||{}).innerHTML;`;
(async()=>{const srv=await serve(),base='http://127.0.0.1:'+srv.address().port;const b=await chromium.launch().catch(()=>chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']}));
const start=async(me,o)=>{const db=fakeDb(JSON.parse(JSON.stringify({...D,...(o||{})})));const r=await open(b,base,db,me);await r.page.addScriptTag({content:HELP+TOOLS});await r.page.evaluate(()=>{window.alert=()=>{};window.confirm=()=>true;window.print=()=>{};window.open=()=>null;});return {...r,db};};
try{
  console.log('1. Parcours');
  for(const [lab,me,v] of [['MJ','lorenzo',''],['gestion','gerard',''],['Joueur','paul',''],['Visiteur','paul','V'],['MJ vue gestion','lorenzo','gest'],['MJ vue Joueur','lorenzo','joueur'],['MJ vue Visiteur','lorenzo','visit'],['gestion vue Joueur','gerard','joueur']]){
    const {page,errs,ctx}=await start(me);await page.evaluate(v=>{if(v==='V'){S.visit=true;ME=null;}else if(v)asSet(v);render();},v);
    const r=await page.evaluate(CRAWL);
    if(lab==='MJ')ok(r.F.length>35&&r.X.at.length>5&&r.X.srch.length>10,`MJ : voit le préparé (${r.F.length} marqueurs, ${r.n} gestes)`);
    else ok(r.n>200&&!r.F.length&&!r.X.at.length&&!r.X.srch.length,`${lab} : aucun élément préparé visible (${r.n} gestes)`+(r.F.length?' — '+r.ou.join(' | '):''));
    ok(!errs.length,lab+' : aucune erreur'+(errs.length?' — '+errs[0]:''));
    if(lab==='gestion'){const E=await page.evaluate(async s=>{S.dlg=null;const B=await __T.read(__T.bytes(s));return JSON.stringify(B).match(/ZZ[\wéàè-]+/g)||[];},['race','pw','cap','pp','pnj','lieu','objet','famille','org','sec']);ok(!E.length,'gestion : export du Tableur sans élément préparé'+(E.length?' — '+E.join(', '):''));}
    await ctx.close();}
  console.log('2. Actions');
  for(const me of ['gerard','paul']){const g=me==='gerard',L=g?'gestion':'Joueur';const {page,errs,ctx}=await start(me);
    const r=await page.evaluate(()=>{const o={};
      o.fi=[];for(const g of ['lieu','objet','org','famille','bete','chrono','carte','art']){go({view:'univers',uni:g});A('fiNew',{g});if(!S.dlg)continue;const ch=!!document.querySelector('#sheetRoot [data-act="fiVis"]');S.dlg.nom='Neuf '+g;const n0=new Set(Object.keys(S.fiches));S.dlg.vis='prep';A('fiCreate');const n=Object.keys(S.fiches).find(x=>!n0.has(x));o.fi.push(!ch&&!!n&&fiSee(S.fiches[n])&&S.fi===n);}
      go({view:'univers',uni:'pnj'});A('pnNew');S.dlg.nom='PNJ neuf';S.dlg.vis='prep';{const n0=new Set(Object.keys(S.chars));A('pnCreate');const n=Object.keys(S.chars).find(x=>!n0.has(x));o.pnj=!!n&&S.chars[n].vis!=='prep'&&vis(S.chars[n]);}
      go({view:'univers',uni:'creatures'});A('rfNew');S.rf.sing='Neuve';A('rfSave');{const c=S.creatures[S.creatures.length-1];o.race=c.nom==='Neuve'&&S.races[c.id].eye.fiche===true&&raceVisible(c,raceRec(c))&&!!S.rf;}
      go({view:'univers',uni:'creatures'});A('rfNew');S.rf.sing='ZZ-race';A('rfSave');o.raceDouble=!!(S.rf&&S.rf.err);
      go({view:'univers',uni:'creatures'});A('rfNew');S.rf.sing='Autre';S.rf.pw[0]=['ZZ-pouvoir',false,''];A('rfSave');o.pwTape=/demande au MJ/.test((S.rf&&S.rf.err)||'')&&!S.creatures.some(c=>c.nom==='Autre');
      go({view:'univers',uni:'creatures'});A('rfNew');S.rf.sing='Autre2';S.rf.cap=[['ZZ-capacite','','']];A('rfSave');o.capTape=/demande au MJ/.test((S.rf&&S.rf.err)||'')&&!S.creatures.some(c=>c.nom==='Autre2');
      go({view:'univers',uni:'creatures'});A('rfOpen',{id:'elfes'});A('rfEdOn');o.rfFull=S.rfEd;A('rfDelOk');o.raceSup=!!S.races.elfes;
      go({view:'univers',uni:'creatures'});A('rfOpen',{id:'elfes'});A('rfEdBlk',{b:'avdv'});const av=S.rfEd;A('rfEdBlk',{b:'car'});o.rfBlk=[av,S.rfEd];S.rf.car.Force=[2,5];A('rfSave');o.garde=S.races.elfes.av[0].nom==='ZZavantage'&&S.races.elfes.pw.m[1]==='pw-sec'&&S.races.elfes.infos[0].txt==='ZZinfo'&&S.races.elfes.car.Force[0]==2;
      go({view:'univers',uni:'pouvoirs'});A('elEdit',{k:'pw',id:'pw-sec'});o.elEd=!S.dlg;go({view:'univers',uni:'pouvoirs',fi:'pw:pw-sec'});o.elPg=!/ZZ/.test(tout());
      S.chars.fab.eye={...S.chars.fab.eye,pw:true};S.chars.fab.pnpw={pw:[],cap:[]};go({view:'sheet',sel:'fab'});A('pnPw',{id:'fab'});o.pnPw=!!S.dlg&&!/ZZ/.test(tout());if(S.dlg){S.dlg.pw=['pw-orph'];A('pnPwSave');}o.pnPwRev=!elSeen('pw','pw-orph');
      go({view:'univers',uni:'lieu',fi:'par'});A('fiDelAsk');A('fiDelOk2');A('fiHead');A('fiDelOk');o.sup=!!S.fiches.par;S.dlg=null;A('fiEd',{b:'notes'});o.notes=!S.dlg;
      S.fiches.lib={...JSON.parse(JSON.stringify(S.fiches.obj)),id:'lib',nom:'Libre',notes:'',sait:[]};go({view:'univers',uni:'objet',fi:'lib'});A('fiDelAsk');A('fiDelOk2');o.supOk=!S.fiches.lib;
      go({view:'univers',uni:'secrets',sec:1});o.secBtn=document.querySelectorAll('[data-act="secEntry"]').length;A('secEntry',{k:'h',i:'0'});o.sec=!S.dlg;
      S.fiches.zzlieu.type='Ville';go({view:'params',ptab:'listes',fiLv:'lieu'});A('fiTyp',{g:'lieu',v:'Ville'});if(S.dlg&&S.dlg.kind==='fiTyp'){S.dlg.nom='Cité';A('fiTypSave');}o.typ=[S.fiches.par.type,S.fiches.zzlieu.type];
      go({view:'params',ptab:'profils'});A('pfOpen',{p:'Combattant'});o.pf=!!document.querySelector('#sheetRoot [data-act="pfSave"]');
      S.dlg=null;S.fiches.par.vis='rev';go({view:'univers',uni:'lieu',fi:'par'});A('fiEye',{k:'fiche'});A('eye',{id:'elfes',k:'av'});o.oeil=S.fiches.par.vis==='rev'&&!S.dlg;return o;});
    ok(r.fi.length>=7&&r.fi.every(Boolean)&&r.pnj,L+' : fiches et PNJ créés révélés, sans choix « Préparé »');
    ok(r.race&&r.raceDouble,L+' : race créée visible de la table ; nom d\'une race préparée refusé');
    ok(r.pwTape&&r.capTape,L+' : pouvoir ou capacité préparé tapé à la main refusé');
    ok(!r.rfFull&&!r.rfBlk[0]&&r.rfBlk[1]&&r.garde,L+' : race partielle, blocs visibles seulement ; parties cachées intactes');
    ok(r.raceSup&&r.sup&&r.supOk,L+' : suppression réservée au MJ si la fiche contient du caché, libre sinon');
    ok(r.elEd&&r.elPg&&r.pnPw&&r.pnPwRev,L+' : pouvoir préparé ni ouvert, ni modifié, ni proposé sur un PNJ, ni révélé');
    ok(r.notes&&r.sec&&!r.secBtn&&r.oeil,L+' : Notes MJ, secrets et yeux refusés');
    if(g){ok(r.typ[0]==='Cité'&&r.typ[1]==='Ville','gestion : type renommé sur les fiches révélées seulement');ok(r.pf,'gestion : Profils modifiables');}
    else ok(!r.pf,'Joueur : Profils en lecture');
    ok(!errs.length,L+' : aucune erreur'+(errs.length?' — '+errs[0]:''));await ctx.close();}
  {const {page,ctx}=await start('lorenzo');const r=await page.evaluate(()=>{const o={};go({view:'univers',uni:'lieu'});A('fiNew',{g:'lieu'});o.prep=S.dlg.vis;S.dlg.nom='P';A('fiCreate');o.cree=S.fiches[S.fi].vis;
      go({view:'univers',uni:'creatures'});A('rfNew');S.rf.sing='Cachee';A('rfSave');o.race=S.races[S.creatures[S.creatures.length-1].id].eye.fiche;go({view:'univers',uni:'secrets',sec:1});A('secEntry',{k:'vm',i:'1'});o.sec=S.dlg&&S.dlg.txt;
      go({view:'univers',uni:'lieu',fi:'par'});A('fiDelAsk');A('fiDelOk2');o.sup=!S.fiches.par;return o;});
    ok(r.prep==='prep'&&r.cree==='prep'&&r.race===false&&r.sec==='ZZverite'&&r.sup,'MJ : prépare, modifie un secret préparé, supprime une fiche à contenu caché');await ctx.close();}
  console.log('3. Race jouée, quêtes, « Voir comme », identité');
  {const pj={'chars/sloan':{...D['chars/sloan'],race:'Elfe'}};
    for(const me of ['paul','anne']){const {page,ctx}=await start(me,pj);const r=await page.evaluate(()=>{const c=crById('elfes'),x=raceRec(c);return [blockVisible(c,x,'av'),porVisible(c,x),pwVisible(c,x,1),pwVisible(c,x,0),raceVisible(crById('zzr'),raceRec(crById('zzr')))];});ok(r.join()==='true,true,false,true,false',(me==='paul'?'autre joueur':'joueur de la race')+' : blocs connus, pouvoir fermé et race préparée cachés');await ctx.close();}
    const {page,ctx}=await start('paul',{'chars/sloan':{...D['chars/sloan'],race:'Elfe',cache:true}});ok(await page.evaluate(()=>!blockVisible(crById('elfes'),raceRec(crById('elfes')),'av')),'PJ masqué : sa race ne dévoile rien');await ctx.close();}
  {const {page,ctx}=await start('anne');const r=await page.evaluate(()=>{const o=[];go({view:'sheet',sel:'sloan',shTab:'jour'});A('jrNew',{g:'quete'});o.push(S.dlg.pub);A('jrSet',{k:'qt',v:'groupe'});o.push(S.dlg.pub);A('jrSet',{k:'qt',v:'perso'});o.push(S.dlg.pub);A('jrSet',{k:'pub',v:'0'});A('jrSet',{k:'qt',v:'groupe'});o.push(S.dlg.pub);
      S.jour={...(S.jour||{}),x:{id:'x',genre:'quete',type:'perso',perso:'sloan',parts:['sloan'],nom:'Q',ent:[],pub:false}};S.dlg={kind:'jrHead',cid:'sloan',hold:'sloan',id:'x',genre:'quete',qt:'perso',parts:['sloan'],aides:[],pub:false};jrAct('jrAide',{v:'fab'});o.push(S.dlg.pub);return o;});
    ok(r.join()==='false,true,false,false,true','quête : privée seul, publique en groupe ou à la première aide, choix fait à la main gardé');await ctx.close();}
  for(const [me,att] of [['lorenzo','gest,joueur,visit'],['gerard','joueur,visit'],['paul','visit']]){const {page,ctx}=await start(me);
    const r=await page.evaluate(()=>{const o={can:asCan().join(),v:[]};const m0=ME;S.dlg={kind:'menu'};S._force=true;render();o.menu=[...document.querySelectorAll('#sheetRoot [data-act="asView"]')].map(e=>e.dataset.v).join();
      for(const v of asCan()){A('asView',{v});o.v.push([v,isGest(),isTech(),isUser(),S.visit,!!document.querySelector('.idban [data-act="asViewOff"]'),asCan().length].join('/'));document.querySelector('.idban [data-act="asViewOff"]').click();}
      o.fin=ME===m0&&!S.asView&&!S.visit&&localStorage.getItem('xp.me')===m0;asSet('gest');o.haut=S.asView||'';asOff();return o;});
    const V={gest:'gest/false/true/true/false/true',joueur:'joueur/false/false/true/false/true',visit:'visit/false/false/false/true/true'};
    ok(r.can===att&&r.menu===att&&r.v.every(x=>x.startsWith(V[x.split('/')[0]]))&&r.fin&&(me==='lorenzo'?r.haut==='gest':!r.haut),me+' : vues '+att+', droits du rang, retour à soi');await ctx.close();}
  {const {page,ctx}=await start('gerard');const r=await page.evaluate(()=>{S.id.off=false;S.id.pins=new Set(['lorenzo']);const o=[];idPick('lorenzo');o.push(ME,!!S.pinF,S.pinF&&S.pinF.mode);S.pinF=null;S.players.gerard.role='MJ';idPick('paul');o.push(ME,!!S.pinF);return o;});
    ok(r.join()==='gerard,true,enter,gerard,true','changer d\'identité : PIN demandé à la gestion et au MJ');await ctx.close();
    const c2=await b.newContext();const p2=await c2.newPage();const db=fakeDb(JSON.parse(JSON.stringify(D)));await p2.route('**/rest/v1/rpc/**',x=>db.handle(x));await p2.addInitScript(()=>{localStorage.setItem('xp.code','t');localStorage.setItem('xp.me','paul');localStorage.setItem('xp.by','gerard');});await p2.goto(base+'/index.html');await p2.waitForTimeout(400);
    ok((await p2.evaluate(()=>[ME,localStorage.getItem('xp.me'),localStorage.getItem('xp.by')].join()))==='gerard,gerard,','appareil resté « en tant que » un autre : retour à sa propre identité');await c2.close();}
}catch(e){fails++;console.log('  ✗ '+e.stack);}
await b.close();srv.close();console.log(fails?fails+' échec(s)':'Tout est bon');process.exit(fails?1:0);})();
