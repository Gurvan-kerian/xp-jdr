/* Tableur du référentiel — accès de la gestion et genre Secrets (12/12/2026).
   Usage : node tests/tableur-gestion.test.js — données inventées.
   Gestion hors MJ : carte, export sans le préparé (fiches, PNJ, races, blocs, pouvoirs, entrées, liens, Notes MJ, colonnes Révélé), aller-retour,
   import (parties cachées ignorées et gardées, créations révélées, ID préparé refusé), enregistrement ; secrets : export (MJ / gestion), correction,
   emplacement scellé (MJ : préparé ; gestion : refusé), pas d'effacement ni de création, aucune XP ; joueur, Visiteur, « Voir comme un joueur » : pas d'accès. */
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

const cells=B=>Object.values(B).flatMap(rows=>(rows||[]).flatMap(r=>(r||[]).map(v=>String(v??''))));
const row=(B,sh,id)=>{const H=B[sh][0];const R=B[sh].find((r,i)=>i&&r&&r[0]===id);return R?Object.fromEntries(H.map((h,i)=>[h,R[i]??''])):null;};
(async()=>{
  const srv=await serve(),base='http://127.0.0.1:'+srv.address().port;
  let browser;try{browser=await chromium.launch();}catch(e){browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});}
  const db=fakeDb(JSON.parse(JSON.stringify(DOCS)));
  try{
    console.log('1. Accès : joueur, Visiteur, « Voir comme un joueur »');
    {const {page,errs,ctx}=await open(browser,base,db,'anne');let t=await donnees(page);ok(!/Tableur du référentiel/.test(t),'joueur : pas de Tableur');await ctx.close();}
    {const {page,errs,ctx}=await open(browser,base,db,'lorenzo');await page.evaluate(()=>{S.asPlayer=true;});let t=await donnees(page);ok(!/Tableur du référentiel/.test(t),'MJ en « Voir comme un joueur » : pas de Tableur');await ctx.close();}
    {const {page,errs,ctx}=await open(browser,base,db,'gerard');await page.evaluate(()=>{S.visit=true;});let t=await donnees(page);ok(!(await page.$('[data-act="txExp"]')),'Visiteur : pas d\'export');await ctx.close();}

    console.log('2. Gestion : carte et export');
    const {page,errs,ctx}=await open(browser,base,db,'gerard');await page.addScriptTag({content:HELP});
    let t=await donnees(page);ok(/Tableur du référentiel/.test(t)&&/Accès gestion : sans les éléments préparés/.test(t),'carte visible avec la mention de l\'accès gestion');
    const cnt=await page.evaluate(()=>Object.fromEntries([...document.querySelectorAll('.txcard label.chk')].map(l=>[l.textContent.trim().replace(/\s+\d+$/,''),+l.querySelector('span').textContent])));
    ok(Object.keys(cnt).length===10&&cnt['Secrets']===7,'10 genres, Secrets : 7 emplacements');
    ok(cnt['Organisations']===1&&cnt['Lieux']===2&&cnt['PNJ']===2&&cnt['Races']===1&&cnt['Pouvoirs']===1,'comptes sans le préparé : '+JSON.stringify(cnt));
    const ALL10=['race','pw','cap','pp','pnj','lieu','objet','famille','org','sec'];
    let B=await page.evaluate(async s=>__T.read(__T.bytes(s)),ALL10);
    const C=cells(B);const leak=SECRETS.filter(w=>C.some(v=>v.includes(w)));ok(!leak.length,'aucun élément préparé dans le fichier'+(leak.length?' : '+leak.join(', '):''));
    const heads=Object.values(B).flatMap(r=>r[0]||[]);ok(!heads.some(h=>/^Révélée?$|^Notes MJ$/.test(h)),'pas de colonnes Révélé / Révélée / Notes MJ');
    ok(row(B,'Lieux','par')['Organisations liées']===''&&row(B,'Objets','obj')['Détenteurs']==='','liste de liens avec un élément préparé : vide');
    ok(row(B,'PNJ','ond')['Race']===''&&row(B,'Races','elfes')['Pouvoir masqué 2']===''&&row(B,'Races','elfes')['Pouvoir masqué 1']==='Charme','race préparée et emplacement de pouvoir fermé : vides');
    ok(row(B,'Races','elfes')['Accroche']==='Les Elfes sont gracieux.'&&row(B,'Races','elfes')['Force max']==='5','parties visibles exportées');
    ok(B['Races – détail'].some(r=>r&&r.includes('Fierté'))&&!B['Races – détail'].some(r=>r&&r.includes('Avantage')),'détail : bloc fermé absent, bloc ouvert présent');
    ok(B['Ce que l\'on sait'].filter((r,i)=>i&&r&&r.length).length===1&&!(B['Ce que l\'on sait'][0]||[]).includes('Révélé'),'« Ce que l\'on sait » : entrée cachée absente, sans colonne Révélé');
    ok(!B['PNJ – Situation'].some(r=>r&&r.includes('s3'))&&!B['Org. – relations'].some(r=>r&&r.includes('rl1')),'Situation et relations vers un élément préparé : absentes');
    const s1=row(B,'Secrets','1:vm:1'),s2=row(B,'Secrets','2:titre'),s0=row(B,'Secrets','1:vm:0');
    ok(s1&&s1['État']==='Scellé'&&s1['Texte']===''&&s2['État']==='Scellé'&&s2['Secret']==='Secret II','secret préparé : « Scellé », sans texte ni titre');
    ok(s0['État']==='Révélé'&&s0['Texte']==='Vérité connue'&&s0['XP']==='3'&&row(B,'Secrets','1:titre')['Secret']==='Secret I - Le pacte','secret révélé exporté');
    const lis=(B['Lisez-moi']||[]).map(r=>(r||[])[0]).join('\n');ok(/Export de la gestion/.test(lis)&&/Ce que tu crées est révélé/.test(lis),'Lisez-moi : règles de la gestion');

    console.log('3. Gestion : aller-retour sans modification');
    let P=await page.evaluate(B=>__T.plan(B),B);ok(P.list.length===0&&P.warn.length===0,'aucun changement'+(P.list.length?' : '+JSON.stringify(P.list.slice(0,3)):'')+(P.warn.length?' | '+P.warn.slice(0,3).join(' | '):''));

    console.log('4. Gestion : modifications');
    B=await page.evaluate(B=>{const T=__T;
      T.set(B,'Secrets','1:vm:0','Texte','Vérité connue, corrigée');T.set(B,'Secrets','1:vm:1','Texte','tentative');T.set(B,'Secrets','1:vmin:0','Texte','révélation sauvage');T.set(B,'Secrets','1:h:0','Texte','-');
      T.add(B,'Secrets',{'Texte':'nouvel emplacement'});
      T.set(B,'Lieux','par','Organisations liées','Monarchie');T.set(B,'Lieux','par','Description','Ville Lumière');
      T.add(B,'Lieux',{'ID':'grt','Nom':'Grotte'});T.add(B,'Lieux',{'Nom':'Montmartre','Lieu parent':'Paris'});
      T.add(B,'Ce que l\'on sait',{'Genre':'Lieu','ID fiche':'tou','Fiche':'Tour Fréhel','Texte':'On y entend des cloches.'});
      T.set(B,'Races','elfes','Accroche','Les Elfes sont fiers.');T.set(B,'Races','elfes','Pouvoir masqué 2','Charme');T.set(B,'Races','elfes','Pouvoir masqué 3','Charme [inconnu]');
      T.add(B,'Races – détail',{'ID race':'elfes','Race':'Elfe','Sorte':'Avantage','Nom':'Vue perçante'});
      T.add(B,'Effets',{'Genre':'Race','ID élément':'elfes','Élément':'Elfe','Rattachement':'Avantage : Belle mine','Sorte':'Rappel','Condition ou texte':'x'});
      T.add(B,'PNJ',{'Nom':'Gavroche','Race':'Ondin'});
      T.add(B,'Organisations',{'Nom':'Les Utopiens'});
      return B;},B);
    P=await page.evaluate(B=>__T.plan(B),B);const W=P.warn.join('\n'),g=(gg,nom)=>P.list.find(x=>x.g===gg&&x.nom===nom)||{ch:[]};
    ok(g('sec','Secret I · Vérité majeure 1').ch.length===1,'secret révélé : texte corrigé');
    ok(/Vérité majeure 2 : Texte : seuls les éléments révélés/.test(W)&&/Vérité mineure 1 : Texte : seuls/.test(W),'secret préparé ou scellé : refusé et signalé');
    ok(/Indice 1 : un élément de secret ne s'efface pas/.test(W)&&/emplacements des secrets se règlent dans l'appli/.test(W),'pas d\'effacement ni de création de secret');
    ok(/Paris : Organisations liées : partie non visible/.test(W)&&has0(g('lieu','Paris'),'Description'),'lien caché : cellule ignorée ; autre champ modifié');
    function has0(x,c){return x.ch.some(y=>y[0]===c);}
    ok(/ID « grt » inconnu/.test(W),'ID d\'un élément préparé : ligne refusée comme inconnue');
    ok(/Pouvoir masqué 2 : partie non visible/.test(W)&&/\[inconnu\] » : MJ seulement/.test(W),'emplacement fermé ignoré ; « [inconnu] » refusé');
    ok(P.warn.filter(w=>/partie non visible, ligne ignorée/.test(w)).length===2,'détail et effet dans un bloc fermé : lignes ignorées');
    ok(g('lieu','Tour Fréhel').ch.some(y=>y[0]==='Ce que l\'on sait'&&y[3]==='add')&&!g('lieu','Tour Fréhel').ch.some(y=>y[3]==='del'),'entrée ajoutée, entrée cachée non retirée');
    ok(g('lieu','Montmartre').act==='new'&&g('pnj','Gavroche').act==='new'&&g('org','Les Utopiens').act==='new','créations');
    ok(P.warn.some(w=>/race « Ondin » introuvable/.test(w)),'race préparée introuvable par son nom');

    console.log('5. Gestion : enregistrement');
    await page.evaluate(B=>{S.tx={step:'apercu',B,nomF:'gestion.xlsx',P:txPlan(B)};},B);t=await donnees(page);ok(/Aperçu de l'import/.test(t),'aperçu');
    await page.click('[data-act="txGo"]');await wait(page,1200);t=await page.evaluate(()=>document.getElementById('app').innerText);ok(/Import terminé/.test(t),'import terminé');
    const sec=db.get('meta/secrets').list;ok(sec[0].slots.vm[0].txt==='Vérité connue, corrigée'&&sec[0].slots.vm[1].txt==='Vérité préparée cachée'&&sec[0].slots.vm[1].hid&&sec[0].slots.vmin[0]===null&&sec[0].slots.h[0].txt==='Indice trouvé','secrets enregistrés : seule la correction');
    ok(sec[1].titre==='Titre préparé caché'&&(db.get('gains/all').events||[]).length===0,'titre préparé gardé, aucune XP');
    const par=db.get('fiches/par');ok(par.orgs.length===2&&par.orgs[1].f==='uto'&&par.desc==='Ville Lumière'&&par.notes==='Note MJ cachée','Paris : lien caché et Notes MJ gardés');
    const tou=db.get('fiches/tou');ok(tou.sait.length===3&&tou.sait[1].id==='i2'&&!tou.sait[1].rev&&tou.sait[2].rev===true,'entrée cachée gardée à sa place, entrée ajoutée révélée');
    const mm=db.rows.find(r=>r.coll==='fiches'&&r.data.nom==='Montmartre');ok(mm&&mm.data.vis==='rev'&&mm.data.eye.desc===true&&mm.data.parent==='par','lieu créé révélé');
    const gv=db.rows.find(r=>r.coll==='chars'&&r.data.nom==='Gavroche');ok(gv&&gv.data.vis==='rev','PNJ créé révélé');
    const ut=db.rows.find(r=>r.coll==='fiches'&&r.data.nom==='Les Utopiens');ok(ut&&ut.data.vis==='rev','organisation créée révélée');
    const el=db.get('meta/races').byId.elfes;ok(el.por.acc==='Les Elfes sont fiers.'&&el.pw.m[1]==='pw-sec'&&el.pw.m[2]===''&&el.av.length===1&&el.av[0].fx.length===1&&el.av[0].fx[0].id==='fx-a1','race : partie visible modifiée, parties cachées intactes');
    ok(db.get('fiches/grt').nom==='Grotte oubliée'&&db.get('fiches/uto').vis==='prep','éléments préparés intacts');
    ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs.slice(0,3).join(' | '):''));await ctx.close();

    console.log('6. MJ : secrets');
    {const {page,errs,ctx}=await open(browser,base,db,'lorenzo');await page.addScriptTag({content:HELP});
      let B=await page.evaluate(async()=>__T.read(__T.bytes(['sec'])));const p1=row(B,'Secrets','1:vm:1'),p2=row(B,'Secrets','2:titre');
      ok(p1['État']==='Préparé'&&p1['Texte']==='Vérité préparée cachée'&&p2['Secret']==='Secret II - Titre préparé caché','MJ : préparé exporté avec son texte');
      ok((B['Secrets'][0]||[]).join('|')==='ID|Secret|Élément|N°|État|XP|Texte','colonnes des secrets');
      let P=await page.evaluate(B=>__T.plan(B),B);ok(P.list.length===0&&P.warn.length===0,'MJ : aller-retour sans changement');
      B=await page.evaluate(B=>{__T.set(B,'Secrets','1:vmin:0','Texte','Vérité mineure préparée');__T.set(B,'Secrets','1:vm:1','Texte','Vérité préparée, reformulée');__T.set(B,'Secrets','1:h:0','Texte','-');return B;},B);
      P=await page.evaluate(B=>__T.plan(B),B);ok(P.list.length===2&&P.warn.some(w=>/emplacement scellé : élément préparé/.test(w))&&P.warn.some(w=>/ne s'efface pas/.test(w)),'MJ : scellé → préparé, préparé corrigé, effacement refusé');
      await page.evaluate(B=>{S.tx={step:'apercu',B,nomF:'mj.xlsx',P:txPlan(B)};},B);await donnees(page);await page.click('[data-act="txGo"]');await wait(page,1200);
      const sec=db.get('meta/secrets').list;ok(sec[0].slots.vmin[0]&&sec[0].slots.vmin[0].hid===true&&sec[0].slots.vmin[0].pts===2&&sec[0].slots.vm[1].txt==='Vérité préparée, reformulée'&&sec[0].slots.vm[1].hid,'MJ : enregistré, éléments toujours préparés');
      ok((db.get('gains/all').events||[]).length===0,'MJ : aucune XP');
      const all=await page.evaluate(async()=>{const B=await __T.read(__T.bytes(['race','pw','cap','pp','pnj','lieu','objet','famille','org','sec']));const P=txPlan(B);return [P.list.length,P.warn.length,(B['Lieux'][0]||[]).includes('Notes MJ'),(B['Lieux'][0]||[]).includes('Révélé')];});
      ok(all[0]===0&&all[1]===0&&all[2]&&all[3],'MJ : tout exporté (Notes MJ, Révélé), aller-retour sans changement');
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs.slice(0,3).join(' | '):''));await ctx.close();}
  }catch(e){fails++;console.log('  ✗ '+e.stack);}
  await browser.close();srv.close();
  console.log(fails?`\n${fails} échec(s)`:'\nTout est bon');process.exit(fails?1:0);})();
