/* Passe UX — lot C « XP, Planning, Accueil, Règles, Paramètres » (01/12/2026). Usage : node tests/uxp-c.test.js — données inventées.
   XP (session en A1, total, années, « + Autre nature »), Planning (jours passés, grille mensuelle sur ordinateur, dates proposées, page d'une date),
   onglets secondaires, Accueil (Dernières mises à jour, féal, texte sans crayon, détail « À traiter »), Paramètres › Accueil et image de « Qui es-tu ? »,
   page « À traiter » (A1, « + », signalements groupés, capacités sans Type), Règles (sommaire, Création, Enseignement, tableau de PP en lecture),
   Paramètres (rangs de PNJ, féal dans Création, textes, largeur, types de repère par usage), tour des écrans (MJ, gestion, joueur, Visiteur). */
const fs=require('fs'),path=require('path'),http=require('http');
const {loadApp}=require('./harness.js');
let chromium;try{({chromium}=require('playwright'));}catch(e){({chromium}=require('/opt/npm-tools/node_modules/playwright'));}
const ROOT=path.join(__dirname,'..');
let fails=0;const ok=(c,m)=>{if(c)console.log('  ✓ '+m);else{fails++;console.log('  ✗ '+m);}};
const GEN=loadApp(ROOT,['config','engine','modele']);
const now=new Date().toISOString(),old='2026-09-01T10:00:00.000Z';
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const T0=new Date(),inDays=n=>iso(new Date(T0.getFullYear(),T0.getMonth(),T0.getDate()+n));
const PIX='data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==';
function demoDocs(){const ch=(id,court,o)=>({...GEN.run(`newChar(${JSON.stringify(id)},${JSON.stringify(court)},${JSON.stringify(court)},"PJ")`),...o});
  const pnj=(id,nom,o)=>({...GEN.run(`newChar(${JSON.stringify(id)},${JSON.stringify(nom)},${JSON.stringify(nom)},"PNJ")`),vis:'rev',...o});
  const fi=(id,genre,nom,o)=>({id,genre,nom,type:'',parent:'',vis:'rev',eye:{desc:true,sait:true},desc:'',sait:[],notes:'',par:'lorenzo',cree:old,modif:old,...o});
  const se=(id,date,evt,titre,type,m)=>({id,session:true,date,titre,type,evt,pj:['kerian','sloan'],entries:['kerian','sloan'].map(p=>({perso:p,nature:'Scénario',montant:m||10}))});
  const EYE={fiche:true,por:true,car:true,cap:true,av:true,dv:true,pred:true,fut:true,sp:true,at:true,typ:true,pw:[true,true,true,true,true,true,true,true]};
  const tk=iso(T0).replace(/-/g,''),dispo={};for(const p of ['J','S']){dispo[tk+p]=true;}
  const d3=inDays(3).replace(/-/g,'');
  return {'meta/schema':{v:2},
    'players/lorenzo':{id:'lorenzo',nom:'Lorenzo',role:'MJ',persos:['kerian'],dispo:{...dispo,[d3+'S']:true}},
    'players/gerard':{id:'gerard',nom:'Gérard',role:'Joueur',gestion:true,persos:[],dispo:{[d3+'S']:true}},
    'players/anne':{id:'anne',nom:'Anne',role:'Joueur',persos:['sloan'],dispo:{[d3+'S']:true}},
    'chars/kerian':ch('kerian','Kerian',{race:'Elfe'}),
    'chars/sloan':ch('sloan','Sloan',{race:'Elfe'}),
    'chars/ism':pnj('ism','Ismaël',{race:'Humain',pj:'kerian',traits:{maj:{p:'Erudit',n:'Loyal'}}}),
    'fiches/ev1':fi('ev1','evenement','Le bal',{type:'Scénario',n:1}),
    'fiches/ev2':fi('ev2','evenement','La fuite',{type:'Scénario',n:2}),
    'fiches/paris':fi('paris','lieu','Paris',{type:'Ville'}),
    'fiches/nouv':fi('nouv','lieu','Manoir neuf',{type:'Manoir',cree:now,modif:now}),
    'fiches/c1':fi('c1','carte','Carte de Paris',{iw:1000,ih:800}),
    'fiches/r1':fi('r1','rep','Tour A',{carte:'c1',x:10,y:10,typ:'typTour'}),
    'fiches/r2':fi('r2','rep','Tour B',{carte:'c1',x:20,y:20,typ:'typTour'}),
    'meta/cartes':{types:[{id:'typTour',nom:'Tour de guet',pic:'maison'}]},
    'journaux/q1':{id:'q1',genre:'quete',type:'perso',perso:'sloan',parts:['sloan'],nom:"La Cité d'Ys",pub:true,statut:'cours',cree:old,ent:[]},
    'gains/all':{events:[se('s1','2025-12-20','ev1','','Scénario',10),se('s2','2026-11-14','ev2','','Scénario',12)]},
    'meta/planning':{dates:[{id:'dv',date:inDays(3),sl:'S',type:'Scénario',status:'valid',by:'lorenzo'},{id:'dp',date:inDays(10),sl:'J',type:'Interscénario',status:'prop',by:'anne'}],ecartes:[]},
    'meta/secrets':{list:[],props:[],lot:[]},
    'meta/pouvoirs':{byId:{'pw-a':{nom:'Cri déstabilisant',cat:'ordinaire'}}},
    'meta/capacites':{byId:{'cap-x':{nom:'Vol plané',desc:'Plane sur de courtes distances.'}}},
    'meta/accueil':{txt:'Bienvenue aux Héritiers.'},
    'meta/creatures':{list:[{id:'elfes',nom:'Elfes',fam:'trad',done:true}]},
    'meta/races':{byId:{elfes:{sing:'Elfe',plur:'Elfes',car:{},cap:[],traits:[],eye:EYE,pw:{m:['pw-a'],d:[],p:'',l:''}}}}};}
const DOCS=demoDocs();
const TYPES={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.json':'application/json','.jpg':'image/jpeg'};
function serve(){return new Promise(res=>{const s=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);const f=path.join(ROOT,u==='/'?'index.html':u);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
  s.listen(0,()=>res(s));});}
function fakeDb(docs){const rows=Object.entries(docs).map(([k,data])=>{const i=k.indexOf('/');return {coll:k.slice(0,i),id:k.slice(i+1),data};});
  const J=(route,b)=>route.fulfill({status:200,contentType:'application/json',body:b===undefined?'':JSON.stringify(b)});
  return {rows,get:k=>{const i=k.indexOf('/');const x=rows.find(r=>r.coll===k.slice(0,i)&&r.id===k.slice(i+1));return x&&x.data;},async handle(route){const fn=route.request().url().split('/rpc/')[1];const a=JSON.parse(route.request().postData()||'{}');
    if(fn==='xp_list')return J(route,rows);
    if(fn==='xp_since')return J(route,{rows:[],del:[],now:new Date().toISOString()});
    if(fn==='xp_set'){const i=rows.findIndex(x=>x.coll===a.p_coll&&x.id===a.p_id);const r={coll:a.p_coll,id:a.p_id,data:a.p_data};if(i>=0)rows[i]=r;else rows.push(r);return J(route);}
    if(fn==='xp_delete'){const i=rows.findIndex(x=>x.coll===a.p_coll&&x.id===a.p_id);if(i>=0)rows.splice(i,1);return J(route);}
    if(fn==='xp_portraits')return J(route,rows.filter(r=>r.coll==='portraits'));
    if(/^xp_img/.test(fn))return J(route,null);
    return route.fulfill({status:404,body:'absent'});}};}
async function open(browser,base,db,me,vp){const ctx=await browser.newContext({viewport:vp||{width:390,height:844}});const page=await ctx.newPage();const errs=[];
  page.on('pageerror',e=>errs.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|service ?worker/i.test(m.text()))errs.push(m.text());});
  page.on('dialog',d=>{errs.push('dialogue : '+d.message());d.dismiss().catch(()=>{});});
  await page.route('**/rest/v1/rpc/**',r=>db.handle(r));await page.route('**/functions/v1/notify',r=>r.fulfill({status:200,contentType:'application/json',body:'{"sent":0}'}));await page.route(/fonts\.(googleapis|gstatic)/,r=>r.fulfill({status:200,body:''}));
  await page.addInitScript(([me])=>{localStorage.setItem('xp.code','test');if(me)localStorage.setItem('xp.me',me);else localStorage.setItem('xp.visit','1');},[me]);
  await page.goto(base+'/index.html');await page.waitForFunction(()=>typeof S!=='undefined'&&S.schemaReady&&S.playersReady&&S.racesReady,null,{timeout:60000});await page.waitForTimeout(600);
  await page.evaluate(()=>{S.fichesReady=true;S.id&&(S.id.state='ok');S.view='home';render();});
  return {page,errs,ctx};}
const E=(page,js,arg)=>page.evaluate(js,arg);
const go=(page,js)=>page.evaluate(js=>{S.dlg=null;eval(js);S._force=true;render();return document.getElementById('app').innerText;},js);
const clk=(page,sel)=>page.evaluate(s=>{const e=document.querySelector(s);if(!e)throw new Error('absent : '+s);e.click();},sel);
const sheet=page=>page.evaluate(()=>document.getElementById('sheetRoot').innerText);

(async()=>{
  const srv=await serve(),base='http://127.0.0.1:'+srv.address().port;
  let browser;try{browser=await chromium.launch();}catch(e){browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});}
  const db=fakeDb(JSON.parse(JSON.stringify(DOCS)));
  try{
    console.log('1. XP');
    {const {page,errs,ctx}=await open(browser,base,db,'lorenzo');
      let t=await go(page,"S.view='gains';S.xpSess=null");
      const yrs=await E(page,()=>[...document.querySelectorAll('#app .xpyr')].map(x=>x.textContent));
      ok(yrs.includes('2026')&&yrs.includes('2025'),'Z3-4 : intertitres par année ('+yrs.join(', ')+')');
      ok(await E(page,()=>![...document.querySelectorAll('#app .chsn')].some(x=>x.textContent.trim()==='·')),'Z3-4 : plus de « · » isolé');
      t=await go(page,"S.view='gains';S.xpSess='s2'");
      const crumbT=await E(page,()=>{const c=document.querySelector('#app .ux2top .crumb');return c?c.innerText:'';});
      ok(/^XP$/.test(crumbT.trim()),'Z3-2 : fil d\'Ariane « XP » ('+crumbT.trim()+')');
      ok(await E(page,()=>!!document.querySelector('#app .ux2top [data-act=sessEditId]')&&!!document.querySelector('#app .ux2top [data-act=xpDelAsk]')),'Z3-2 : crayon et corbeille sur la ligne du fil d\'Ariane');
      ok(await E(page,()=>document.querySelectorAll('#app .chsn').length===1),'Z3-2 : numéro affiché une seule fois');
      ok(/La fuite/.test(await E(page,()=>document.querySelector('#app h2.xph').innerText)),'Z3-2 : titre de la session');
      ok(/Total : Kerian 12 · Sloan 12/.test(t),'Z3-3 : ligne « Total : Kerian 12 · Sloan 12 »');
      await clk(page,'#app [data-act=xpAddOpen]');await page.waitForTimeout(200);
      ok(await E(page,()=>{const l=document.querySelector('#sheetRoot .lnk[data-act=lineAdd]'),a=document.querySelector('#sheetRoot .actions');return !!l&&!!a&&!a.querySelector('[data-act=lineAdd]')&&(l.compareDocumentPosition(a)&Node.DOCUMENT_POSITION_FOLLOWING);}),'Z3-5 : « + Autre nature » en lien sous les champs, puis Annuler · Ajouter');
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs[0]:''));await ctx.close();}

    console.log('2. Planning (téléphone)');
    {const {page,errs,ctx}=await open(browser,base,db,'anne');
      let t=await go(page,"S.view='planning';S.plan.view='dispo';S.plDate=null;const n=new Date();S.plan.y=n.getFullYear();S.plan.m=n.getMonth()");
      const first=await E(page,()=>{const b=document.querySelector('#app .pdays2 .pday2 .pdl b');return b?+b.textContent:0;});
      ok(first===T0.getDate(),'Z3-6 : ouverture sur aujourd\'hui ('+first+')');
      if(T0.getDate()>1){ok(await E(page,()=>!!document.querySelector('#app .pdays2 [data-act=plPast]')),'Z3-6 : « Jours passés » pour revenir');
        await clk(page,'#app .pdays2 [data-act=plPast]');await page.waitForTimeout(100);
        ok(await E(page,()=>+document.querySelector('#app .pdays2 .pday2 .pdl b').textContent===1),'Z3-6 : jours passés affichés à la demande');}
      t=await go(page,"S.plan.view='com'");
      ok(await E(page,()=>[...document.querySelectorAll('#app section.card.xpsec h3')].map(h=>h.textContent).includes('Dates proposées')),'Z3-8 : « Dates proposées » dans le même cadre que « Dates validées »');
      await clk(page,'#app [data-act=plDateOpen][data-id=dv]');await page.waitForTimeout(150);
      ok(await E(page,()=>{const c=document.querySelector('#app .ux2top .crumb');return !!c&&c.innerText.trim()==='Planning';}),'Z3-9 : en-tête A1, titre non répété dans le fil d\'Ariane');
      t=await go(page,"S.plDate=null;S.view='planning';S.plan.view='com'");
      ok(await E(page,()=>!!document.querySelector('#app .subtabs[role=group]')),'Z3-7 : onglets secondaires du Planning (.subtabs)');
      t=await go(page,"navGo({t:'perso',id:'sloan'});S.shTab='jour'");
      ok(await E(page,()=>!!document.querySelector('#app .subtabs.jrsel')),'Z3-7 : Carnets en .subtabs');
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs[0]:''));await ctx.close();}

    console.log('3. Planning (ordinateur, grille mensuelle)');
    {const {page,errs,ctx}=await open(browser,base,db,'anne',{width:1280,height:900});
      await go(page,"S.view='planning';S.plan.view='dispo';S.plDate=null;S.plDay=null;const n=new Date();S.plan.y=n.getFullYear();S.plan.m=n.getMonth()");
      const nd=new Date(T0.getFullYear(),T0.getMonth()+1,0).getDate();
      ok(await E(page,()=>getComputedStyle(document.querySelector('#app .pcal')).display==='flex'&&getComputedStyle(document.querySelector('#app .pdays2')).display==='none'),'Z3-10 : grille sur ordinateur, liste masquée');
      ok(await E(page,n=>document.querySelectorAll('#app .pcalg .pcc:not(.vide)').length===n,nd),'Z3-10 : une case par jour ('+nd+')');
      ok(await E(page,()=>document.querySelectorAll('#app .pcalg .pch').length===7&&/lun/.test(document.querySelector('#app .pcalg .pch').textContent)),'Z3-10 : 7 colonnes, lundi en tête');
      ok(await E(page,()=>!!document.querySelector('#app .pcc.tod.sel')),'Z3-10 : aujourd\'hui sélectionné');
      const tk=iso(T0).replace(/-/g,'');
      await clk(page,`#app .pcsl[data-k="${tk}J"]`);await page.waitForTimeout(200);
      ok((db.get('players/anne').dispo||{})[tk+'J']===true,'Z3-10 : ☀ journée → libre (enregistré)');
      ok(await E(page,k=>document.querySelector(`#app .pcsl[data-k="${k}J"]`).classList.contains('on'),tk),'Z3-10 : case « je suis libre » marquée');
      const d3=inDays(3);
      if(d3.slice(0,7)===iso(T0).slice(0,7)){const k3=d3.replace(/-/g,'');
        ok(await E(page,k=>document.querySelector(`#app .pcsl[data-k="${k}S"]`).classList.contains('full'),k3),'Z3-10 : toute la table libre = bordure dorée');
        ok(await E(page,k=>{const c=document.querySelector(`#app .pcd[data-k="${k}"]`).closest('.pcc');return /Scénario/.test(c.querySelector('.pcv').textContent);},k3),'Z3-10 : bandeau de la date validée');
        await clk(page,`#app .pcd[data-k="${k3}"]`);await page.waitForTimeout(150);
        const side=await E(page,()=>document.querySelector('#app .pcside').innerText);
        ok(/Libres/.test(side)&&/Pas libres/.test(side)&&/Proposer cette date/.test(side)&&/Date validée/.test(side),'Z3-10 : volet de droite (libres, pas libres, proposer)');}
      if(T0.getDate()>1)ok(await E(page,()=>{const p=document.querySelector('#app .pcc.past .pcsl');return !!p&&p.disabled;}),'Z3-10 : jours passés grisés');
      await clk(page,'#app [data-act=planHelp]');await page.waitForTimeout(100);
      ok(await E(page,()=>{const q=[...document.querySelectorAll('#app .qtip2')].find(x=>x.offsetParent);return !!q&&/numéro du jour/.test(q.textContent);}),'Z3-10 : aide derrière « ? »');
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs[0]:''));await ctx.close();}

    console.log('4. Accueil');
    {const {page,errs,ctx}=await open(browser,base,db,'lorenzo');
      let t=await go(page,"S.view='home';S.homeOpen=null");
      await page.evaluate(()=>{document.querySelectorAll('#app details.hmblk').forEach(d=>d.open=true);});
      t=await E(page,()=>document.getElementById('app').innerText);
      ok(/Dernières mises à jour/i.test(t)&&!/Nouveautés/i.test(t),'Z5-1 : « Dernières mises à jour »');
      const tags=await E(page,()=>[...document.querySelectorAll('#app .hmnew')].map(b=>b.innerText.replace(/\s+/g,' ')));
      ok(tags.some(x=>/Manoir neuf/.test(x)&&/Nouveau/.test(x))&&tags.some(x=>/Paris/.test(x)&&/Modifié/.test(x)),'Z5-1 : repères « Nouveau » / « Modifié » ('+tags.join(' | ')+')');
      ok(await E(page,()=>{const r=document.querySelector('#app .hmrow.sub');return !!r&&!!r.querySelector('.hmav.sm')&&/Ismaël/.test(r.innerText)&&/Féal/.test(r.innerText)&&!/Féal ·/.test(r.innerText);}),'Z5-2 : féal avec petit portrait, nom + « Féal »');
      ok(/Bienvenue aux Héritiers/.test(t)&&await E(page,()=>!document.querySelector('#app [data-act=hmTxt]')),'Z5-3 : texte d\'accueil affiché, sans crayon');
      ok(await E(page,()=>{const b=document.querySelector('#app .home-in>.hmban:first-child');return !!b&&/Bienvenue aux Héritiers/.test(b.innerText)&&!document.querySelector('#app .home-in>.hmtxt');}),'bandeau : en tête, grand à la première ouverture du jour, titre + texte (plus de texte en bas)');
      await clk(page,'#app .hmban [data-act=hmBan]');await page.waitForTimeout(150);
      ok(await E(page,()=>!!document.querySelector('#app .hmstrip')&&!document.querySelector('#app .hmban')),'bandeau : « Réduire » → fine bande');
      await E(page,()=>{S.hmBanBig=null;S._force=true;render();});
      ok(await E(page,()=>!!document.querySelector('#app .hmstrip')),'bandeau : réduit le reste de la journée');
      await clk(page,'#app .hmstrip');await page.waitForTimeout(150);
      ok(await E(page,()=>!!document.querySelector('#app .hmban')),'bandeau : « ⌄ » le rouvre');
      const sum=await E(page,()=>{const s=document.querySelector('#app details.hmat .hmsum');return s?s.textContent:'';});
      ok(/signalement/.test(sum),'Z5-4 : détail par sorte ('+sum+')');
      console.log('   Paramètres › Accueil');
      t=await go(page,"S.view='params';S.ptab='';S.pd=null");
      ok(/Accueil/.test(t)&&/bandeau d'accueil/.test(t),'Paramètres : entrée « Accueil »');
      t=await go(page,"S.ptab='accueil';S.shFold={'ac-t':false,'ac-i':false}");
      ok(/Image d'accueil/.test(t),'Paramètres › Accueil : « Image d\'accueil »');
      ok(/Bienvenue aux Héritiers/.test(t)&&await E(page,()=>!!document.querySelector('#app [data-act=hmTxt]')&&!!document.querySelector('#app input[data-ptrfile="ill-acc-qui"]')),'Z5-3 : texte modifiable et image à choisir');
      await clk(page,'#app [data-act=hmTxt]');await page.waitForTimeout(150);
      await page.fill('#hmtx','Texte modifié');await page.fill('#hmtit','Salut la table');await clk(page,'#sheetRoot [data-act=hmTxtSave]');await page.waitForTimeout(200);
      ok((db.get('meta/accueil')||{}).txt==='Texte modifié'&&(db.get('meta/accueil')||{}).tit==='Salut la table','titre et texte enregistrés');
      await page.evaluate(p=>{S.ptr={...(S.ptr||{}),'ill-acc-qui':p};S.accueil={...S.accueil,cad:{x:40,y:30,z:1.2}};persist('meta/accueil',S.accueil);S._force=true;render();},PIX);await page.waitForTimeout(200);
      ok(await E(page,()=>{const b=document.querySelector('#app #cb-ac-i .actions [data-act=gaCad][data-k=acc]');const r=b&&b.getBoundingClientRect(),blk=document.getElementById('cb-ac-i').getBoundingClientRect();return !!document.querySelector('#app .acprev .hmbimg img')&&!!b&&r.width>0&&r.top>=blk.top&&r.bottom<=blk.bottom+1;}),'Z5-3 : aperçu au format du bandeau et bouton « Recadrer » visible dans le bloc');
      ok((db.get('meta/accueil')||{}).txt==='Texte modifié','cadrage enregistré sans perdre le texte');
      {const fp=require('path').join(require('os').tmpdir(),'acc-test.jpg');fs.writeFileSync(fp,Buffer.from(PIX.split(',')[1],'base64'));
        await page.setInputFiles('#app input[data-ptrfile="ill-acc-qui"]',fp);await page.waitForTimeout(600);
        ok(await E(page,()=>S.dlg&&S.dlg.kind==='gaCadEd'&&S.dlg.k==='acc'&&!!(S.ptr||{})['ill-acc-qui']),'nouvelle image d\'accueil : pas de vignette carrée, recadrage au format du bandeau ouvert directement');
        await E(page,()=>{S.dlg=null;S._force=true;render();});
        await page.evaluate(p=>{S.ptr={...(S.ptr||{}),'ill-acc-qui':p};S.accueil={...S.accueil,cad:{x:40,y:30,z:1.2}};persist('meta/accueil',S.accueil);S._force=true;render();},PIX);await page.waitForTimeout(200);}
      await clk(page,'#app [data-act=gaCad][data-k=acc]');await page.waitForTimeout(200);
      ok(await E(page,()=>S.dlg&&S.dlg.kind==='gaCadEd'&&!!document.getElementById('cadFr')),'Z5-3 : fenêtre de recadrage');
      ok(await E(page,()=>{const f=document.getElementById('cadFr');return f.classList.contains('accph')&&Math.abs(f.offsetWidth/f.offsetHeight-1.5)<0.05;}),'recadrage : cadre au format du bandeau (téléphone 3:2)');
      await clk(page,'#sheetRoot [data-act=gaCadFmt][data-v=pc]');await page.waitForTimeout(150);
      ok(await E(page,()=>{const f=document.getElementById('cadFr');return f.classList.contains('accpc')&&Math.abs(f.offsetWidth/f.offsetHeight-7/3)<0.08;}),'recadrage : « Ordinateur » → format 7:3');
      await clk(page,'#sheetRoot [data-act=gaCadOk]');await page.waitForTimeout(150);
      await page.evaluate(()=>{S.id.off=false;S.id.state='need';S.pinF=null;S._force=true;render();});
      ok(await E(page,()=>{const w=document.querySelector('.who .whoimg img');return !!w&&w.compareDocumentPosition(document.querySelector('.who h2'))&Node.DOCUMENT_POSITION_FOLLOWING;}),'Z5-3 : image en tête de « Qui es-tu ? »');
      await page.evaluate(()=>{S.id.off=true;S.id.state='ok';S.hmBanBig=true;S.view='home';S._force=true;render();});
      ok(await E(page,()=>{const b=document.querySelector('#app .hmban.img');return !!b&&/Salut la table/.test(b.innerText)&&!!b.querySelector('.hmbimg img');}),'bandeau : image d\'accueil et titre modifié');
      await clk(page,'#app .hmbimg');await page.waitForTimeout(200);
      ok(await E(page,()=>typeof FI_VW!=='undefined'&&!!FI_VW),'bandeau : l\'image s\'ouvre en entier');
      ok(await E(page,()=>{const i=document.querySelector('#app .hmbimg img');return !!i&&Math.abs(i.offsetWidth/i.offsetHeight-1.5)<0.05;}),'bandeau : image au format 3:2 (téléphone)');
      await E(page,()=>{fiViewerClose();S.hmBanBig=false;S._force=true;render();});
      ok(await E(page,()=>{const s=document.querySelector('#app .hmstrip.img');return !!s&&/url\(/.test(s.getAttribute('style')||'');}),'bande réduite avec l\'image en fond');
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs[0]:''));await ctx.close();}

    console.log('5. Page « À traiter »');
    {const {page,errs,ctx}=await open(browser,base,db,'lorenzo');
      let t=await go(page,"S.view='todo';S.atF=''");
      ok(await E(page,()=>!!document.querySelector('#app .ux2top [data-act=xpHelp][data-k=todo]')&&!!document.querySelector('#app .ux2top [data-act=sigNew]')),'Z5-5 : « ? » et « + » dans l\'en-tête A1');
      ok(await E(page,()=>![...document.querySelectorAll('#app button')].some(b=>b.textContent.trim()==='+ Signalement')),'Z5-5 : « + Signalement » retiré du bas de page');
      const rows=await E(page,()=>[...document.querySelectorAll('#app .atsig .atrow')].map(r=>r.innerText.replace(/\s+/g,' ')));
      ok(rows.filter(r=>/Cri déstabilisant/.test(r)).length===1&&rows.some(r=>/Cri déstabilisant · Pouvoir/.test(r)&&/à compléter : Type, Description/.test(r)),'Z5-7 : signalements regroupés par élément ('+rows.join(' | ')+')');
      ok(!rows.some(r=>/Vol plané/.test(r)),'Z5-8 : plus de signalement sur le Type d\'une capacité');
      ok(!/impossible à déduire/.test(t),'Z5-7 : explication longue derrière « ? »');
      await clk(page,'#app .ux2top [data-act=sigNew]');await page.waitForTimeout(150);
      ok(await E(page,()=>!!document.querySelector('#app [data-sig="t"]')),'« + » ouvre le formulaire de signalement');
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs[0]:''));await ctx.close();}
    {const {page,errs,ctx}=await open(browser,base,db,'anne');
      await go(page,"S.view='todo'");
      ok(await E(page,()=>!document.querySelector('#app [data-act=sigNew]')),'joueur : pas de « + »');
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs[0]:''));await ctx.close();}

    console.log('6. Règles');
    {const {page,errs,ctx}=await open(browser,base,db,'lorenzo');
      let t=await go(page,"S.view='rules';S.rgNote=null;S.shFold={'rg-c':false,'rg-b':false,'rg-pf':false}");
      ok(await E(page,()=>getComputedStyle(document.querySelector('#app .rgtoc')).display==='none'),'Z6-1 : sommaire masqué au téléphone');
      ok(await E(page,()=>{const h=[...document.querySelectorAll('#app .rgmain > div[id^=sec-]')].map(d=>d.id);return h.slice(0,7).join()==='sec-rg-m,sec-rg-cs,sec-rg-pf,sec-rg-f,sec-rg-b,sec-rg-c,sec-rg-r';}),'19/12 : blocs dans l\'ordre choisi');
      ok(/Masque 4/.test(t)&&/Points de Contact/.test(t)&&/Prestance et en Entregent/.test(t)&&/Spécialité offerte/.test(t),'Z6-3 : règle du livre (Masque 4, Contact, spécialité offerte)');
      ok(/Enseignement/.test(t)&&/−1 ou −2 XP/.test(t),'Z6-3 : ligne Enseignement');
      ok(!/Titre : /.test(t)&&/Tableau de PP · /.test(t),'Z6-2 : « Titre » retiré ; lien vers le tableau de PP');
      await clk(page,'#app [data-act=rgPP][data-p=Aventurier]');await page.waitForTimeout(200);
      ok(await E(page,()=>S.dlg&&S.dlg.kind==='pfEd'&&S.dlg.ro&&S.dlg.tab==='tab'&&!document.querySelector('#sheetRoot [data-act=ppElNew]')),'Z6-2 : tableau de PP en lecture seule (MJ compris)');
      await page.setViewportSize({width:1280,height:900});await page.evaluate(()=>{S.dlg=null;S._force=true;render();});
      ok(await E(page,()=>getComputedStyle(document.querySelector('#app .rgtoc')).display!=='none'),'Z6-1 : sommaire gardé sur ordinateur');
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs[0]:''));await ctx.close();}
    {const {page,errs,ctx}=await open(browser,base,db,'anne');
      await go(page,"S.view='rules';S.shFold={'rg-pf':false}");
      await clk(page,'#app [data-act=rgPP][data-p=Aventurier]');await page.waitForTimeout(200);
      ok(await E(page,()=>S.dlg&&S.dlg.kind==='pfEd'&&/Tableau de PP/.test(document.getElementById('sheetRoot').innerText)),'joueur : tableau de PP depuis les Règles');
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs[0]:''));await ctx.close();}

    console.log('7. Paramètres');
    {const {page,errs,ctx}=await open(browser,base,db,'gerard',{width:1280,height:900});
      let t=await go(page,"S.view='params';S.ptab='pnj';S.pd=null;S.shFold={'pn-r':false}");
      ok(await E(page,()=>document.querySelectorAll('#app [data-pk=nom]').length>0&&!document.querySelector('#app [data-pk=car],#app [data-pk=prof]')),'Z6-4 : rangs de PNJ = liste de noms');
      ok(!/Féal \(PNJ rattaché/.test(t)&&/Jauges de relation/.test(t),'Z6-4 : féal sorti de « PNJ et relations », jauges gardées');
      t=await go(page,"S.ptab='creation';S.shFold={'pc-f':false}");
      ok(/Féal \(PNJ rattaché à un PJ\)/.test(t)&&await E(page,()=>!!document.querySelector('#app [data-pv=fealC3]')),'Z6-4 : points du féal dans Création');
      t=await go(page,"S.ptab='donnees';S.xpHelp={}");
      ok(!/Journal de gestion/.test(t)&&!/Données v2/.test(t),'Z6-5 : version et journal derrière « ? »');
      await clk(page,'#app [data-act=xpHelp][data-k=dn]');await page.waitForTimeout(100);
      t=await E(page,()=>document.getElementById('app').innerText);
      ok(/Données v2/.test(t)&&/Journal de gestion/.test(t),'Z6-5 : « ? » les montre');
      t=await go(page,"S.ptab=''");
      ok(!/import Kanka/.test(t),'Z6-5 : « import Kanka » retiré du résumé');
      t=await go(page,"S.ptab='listes'");
      ok(!/est réservé : il servira/.test(t),'Z6-5 : texte « Fief est réservé » retiré');
      ok(await E(page,()=>{const w=document.querySelector('#app .pwrap');return !!w&&w.getBoundingClientRect().width<=761;}),'Z6-6 : pages limitées à 760 px');
      await go(page,"S.ptab='cartes';S.caPd=null;S.shFold={'ca-typ':false}");
      const first=await E(page,()=>{const r=document.querySelector('#app .capr2[data-k=types] b');return r?r.textContent:'';});
      ok(first==='Tour de guet','Z6-7 : types de repère, les plus utilisés en tête ('+first+')');
      ok(await E(page,()=>caTypSort(caTypes())[0].id==='typTour'),'Z6-7 : même ordre au choix du type');
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs[0]:''));await ctx.close();}

    console.log('8. Tour des écrans');
    const VIEWS=["S.view='home'","S.view='gains';S.xpSess=null","S.view='gains';S.xpSess='s1'","S.view='planning';S.plan.view='com';S.plDate=null","S.view='planning';S.plan.view='dispo'","S.view='planning';S.plDate='dv'","S.plDate=null;S.view='todo'","S.view='rules'","S.view='params';S.ptab=''","S.view='params';S.ptab='accueil'","S.view='params';S.ptab='creation'","S.view='params';S.ptab='pnj'","S.view='params';S.ptab='donnees'","S.view='params';S.ptab='cartes'","S.view='params';S.ptab='listes'"];
    for(const [who,vp] of [['lorenzo',null],['lorenzo',{width:1280,height:900}],['gerard',null],['anne',{width:1280,height:900}],[null,null]]){const {page,errs,ctx}=await open(browser,base,db,who,vp);let bad=0;
      for(const v of VIEWS){try{await go(page,v);}catch(e){bad++;errs.push(v+' : '+e.message);}}
      ok(!errs.length&&!bad,`${who||'Visiteur'} ${vp?'1280':'390'} : ${VIEWS.length} écrans sans erreur`+(errs.length?' : '+errs[0]:''));await ctx.close();}
  }catch(e){fails++;console.log('  ✗ exception : '+e.stack);}
  await browser.close();srv.close();
  console.log(fails?`\n${fails} échec(s)`:'\nTout est vert.');process.exit(fails?1:0);})();
