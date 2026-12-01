/* Passe UX — lot D « Univers » (01/12/2026). Usage : node tests/uxp-d.test.js — données inventées.
   PNJ (lettres uniques), organisations (titres réels « Nom › Titre », une seule forme, n membres, types multiples, Pratiques / Lieux vides → Compléter, aides « ? »),
   lieux (personnages liés par nature, décédés repliés, « + » sur le titre, « Paris · Ville » sans « › », galerie), objets (détenteur seul, Emplacement → Compléter,
   catégorie dans Filtres, galerie), Mentions (sans nom du champ, pastille d'événement, un seul groupe), familles (Description, « Branche de … », « + » des membres),
   Histoire (ouverte directement, page de l'élément), Bestiaire en groupes, Situation d'un PNJ (ordre, Compléter, crayon), arts obscurs, races (« ? »),
   sans « › » en bout de ligne, colonnes sur ordinateur, contrastes (deux thèmes), tour des écrans (MJ, gestion, joueur, Visiteur ; 390 et 1 280 px). */
const fs=require('fs'),path=require('path'),http=require('http');
const {loadApp}=require('./harness.js');
let chromium;try{({chromium}=require('playwright'));}catch(e){({chromium}=require('/opt/npm-tools/node_modules/playwright'));}
const ROOT=path.join(__dirname,'..');
let fails=0;const ok=(c,m)=>{if(c)console.log('  ✓ '+m);else{fails++;console.log('  ✗ '+m);}};
const GEN=loadApp(ROOT,['config','engine','modele']);
const now=new Date().toISOString(),old='2026-09-01T10:00:00.000Z';
const PIX='data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==';
function demoDocs(){const ch=(id,court,o)=>({...GEN.run(`newChar(${JSON.stringify(id)},${JSON.stringify(court)},${JSON.stringify(court)},"PJ")`),...o});
  const pnj=(id,nom,o)=>({...GEN.run(`newChar(${JSON.stringify(id)},${JSON.stringify(nom)},${JSON.stringify(nom)},"PNJ")`),vis:'rev',...o});
  const fi=(id,genre,nom,o)=>({id,genre,nom,type:'',parent:'',vis:'rev',eye:{desc:true,sait:true},desc:'',sait:[],notes:'',par:'lorenzo',cree:old,modif:old,...o});
  const EYE={fiche:true,por:true,car:true,cap:true,av:true,dv:true,pred:true,fut:true,sp:true,at:true,typ:true,pw:[true,true,true,true,true,true,true,true]};
  const lieu=(f,nats,natx)=>({id:'s-'+f+Math.random().toString(36).slice(2,6),nom:'Manoir des Brumes',f,date:'2026-10-01',nats,natx:natx||'',nat:nats[0]||'autre',res:nats.includes('res')});
  return {'meta/schema':{v:2},
    'players/lorenzo':{id:'lorenzo',nom:'Lorenzo',role:'MJ',persos:['kerian']},
    'players/gerard':{id:'gerard',nom:'Gérard',role:'Joueur',gestion:true,persos:[]},
    'players/anne':{id:'anne',nom:'Anne',role:'Joueur',persos:['sloan']},
    'chars/kerian':ch('kerian','Kerian',{race:'Elfe',situ:{lieux:[lieu('manoir',['prop','res'])]}}),
    'chars/sloan':ch('sloan','Sloan',{race:'Elfe',situ:{lieux:[lieu('manoir',['trav'])]}}),
    'chars/ism':pnj('ism','Ismaël',{race:'Humain',situ:{lieux:[lieu('manoir',[],'visiteur')],titres:[{id:'t1',f:'mon',nom:'',rang:'r1',dom:{nom:'Sèvres'}},{id:'t2',f:'mon',nom:'',rang:'r2'}],orgs:[{id:'o1',f:'dru',nom:'Druides',role:''}]}}),
    'chars/ade':pnj('ade','Adèle',{race:'Humain',genre:'f',situ:{titres:[{id:'t3',f:'mon',nom:'',rang:'r2'}]}}),
    'chars/vieux':pnj('vieux','Vieux Marcel',{race:'Humain',statut:'mort',situ:{lieux:[lieu('manoir',['res'])]}}),
    'chars/bob':pnj('bob','Bob',{race:'Humain'}),
    'chars/bas':pnj('bas','  Basile',{race:'Humain'}),
    'chars/eloi':pnj('eloi','Éloi',{race:'Humain'}),
    'chars/elo':pnj('elo','élodie',{race:'Humain'}),
    'fiches/paris':fi('paris','lieu','Paris',{type:'Ville',desc:'Capitale.'}),
    'fiches/manoir':fi('manoir','lieu','Manoir des Brumes',{type:'Manoir',parent:'paris',desc:'Une vieille bâtisse.'}),
    'fiches/mon':fi('mon','org','Monarchie',{type:'Gouvernement',titres:true,rangs:[{id:'r1',m:'Comte',f:'Comtesse'},{id:'r2',m:'Chevalier',f:'Dame'}]}),
    'fiches/dru':fi('dru','org','Druides',{type:'Clergé, Sorciers',types:['Clergé','Sorciers']}),
    'fiches/nec':fi('nec','org','Nécromanciens',{type:'Sorciers'}),
    'fiches/epee':fi('epee','objet','Épée runique',{type:'Arme',det:[{id:'kerian'}],gal:['gal-epee-1']}),
    'fiches/bague':fi('bague','objet','Bague de fer',{type:'Bijou',cat:'rem'}),
    'fiches/ev1':fi('ev1','evenement','Le bal',{type:'Scénario',n:1,desc:'Au @[fiche:paris|Paris].'}),
    'fiches/fre':fi('fre','famille','Frédon',{type:'Majeure',desc:'Grande famille.'}),
    'fiches/frb':fi('frb','famille','Frédon de Brest',{type:'Branche',parent:'fre',desc:'Branche bretonne.'}),
    'fiches/hist':fi('hist','chrono','Histoire du monde',{eres:[{id:'e1',nom:'Antiquité',deb:-500,fin:500,col:'vert'}],els:[{id:'x1',era:'e1',nom:'Fondation',date:'-300',an:-300,txt:'Une ville est fondée.',rev:true},{id:'x2',era:'e1',nom:'Secret',date:'-200',an:-200,txt:'Caché.',rev:false}]}),
    'fiches/grp':fi('grp','bete','Animaux mythiques',{type:'Groupe'}),
    'fiches/grif':fi('grif','bete','Griffon',{type:'Animal mythique',parent:'grp'}),
    'fiches/pix':fi('pix','bete','Pixies'),
    'fiches/art1':fi('art1','art','Druidisme',{comp:'Druidisme'}),
    'fiches/c1':fi('c1','carte','Carte de Paris',{iw:1000,ih:800}),
    'portraits/gal-epee-1':{img:PIX,t:1},
    'journaux/q1':{id:'q1',genre:'quete',type:'perso',perso:'sloan',parts:['sloan'],nom:"La Cité d'Ys",pub:true,statut:'cours',cree:old,ent:[{id:'en1',nom:'Arrivée',txt:'À @[fiche:paris|Paris].',cree:old}]},
    'gains/all':{events:[]},
    'meta/secrets':{list:[],props:[],lot:[]},
    'meta/creatures':{list:[{id:'elfes',nom:'Elfes',fam:'trad',done:true}]},
    'meta/races':{byId:{elfes:{sing:'Elfe',plur:'Elfes',car:{},cap:[],traits:[],eye:EYE,pw:{m:[],d:[],p:'',l:''}}}}};}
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


const app=page=>page.evaluate(()=>document.getElementById('app').innerText);
const contrast=page=>page.evaluate(()=>{const P=s=>{const m=s.match(/[\d.]+/g).map(Number);return {r:m[0],g:m[1],b:m[2],a:m.length>3?m[3]:1};};
  const L=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4);};return .2126*f(c.r)+.7152*f(c.g)+.0722*f(c.b);};
  const bg=e=>{for(let x=e;x;x=x.parentElement){const c=P(getComputedStyle(x).backgroundColor);if(c.a>.5)return c;}return {r:255,g:255,b:255};};
  const out=[];for(const sel of ['.qtip2','.ctd2','.ctgo','.ogrk','.fi6grp .fimg','.fimg .n','.fiml .chpil','.ux2cb']){for(const e of document.querySelectorAll('#app '+sel)){if(!e.offsetParent)continue;const a=L(P(getComputedStyle(e).color)),b=L(bg(e)),r=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);out.push([sel,+r.toFixed(2)]);break;}}return out;});
(async()=>{
  const srv=await serve(),base='http://127.0.0.1:'+srv.address().port;
  let browser;try{browser=await chromium.launch();}catch(e){browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});}
  const db=fakeDb(JSON.parse(JSON.stringify(DOCS)));
  try{
    console.log('1. PNJ, organisations, Mentions (MJ, téléphone)');
    {const {page,errs,ctx}=await open(browser,base,db,'lorenzo');
      await go(page,"S.view='univers';S.uni='pnj';S.fi=null");
      const L=await E(page,()=>[...document.querySelectorAll('#app .pgrp')].map(x=>x.textContent));
      ok(L.length===new Set(L).size&&L.join('')===[...L].sort().join(''),'Z4-1 : une seule fois chaque lettre, dans l\'ordre ('+L.join(',')+')');
      ok(L.filter(x=>x==='E').length===1&&L.filter(x=>x==='B').length===1,'Z4-1 : Éloi / élodie et Bob / Basile (espace en tête) dans un seul groupe');
      await go(page,"S.view='univers';S.uni='org';S.fi='mon';S.fiTab='mem'");
      const mrow=await E(page,()=>{const r=[...document.querySelectorAll('#app .ogm')].find(x=>/Ismaël/.test(x.textContent));if(!r)return '';const a=r.querySelector('.lk');return (a&&getComputedStyle(a,'::after').content!=='none'?r.innerText.replace('Ismaël','Ismaël ›'):r.innerText).replace(/\s+/g,' ');});
      ok(/Ismaël › Comte de Sèvres Chevalier/.test(mrow)&&!/aussi/.test(mrow),'Z4-3 : « Nom › Titre1 Titre2 » dans l\'ordre de préséance ('+mrow+')');
      const gh=await E(page,()=>[...document.querySelectorAll('#app .oggh')].map(x=>x.innerText.replace(/\s+/g,' ')));
      ok(gh.some(x=>/dame/i.test(x)&&!/chevalier/i.test(x))&&!gh.some(x=>/\//.test(x)),'Z4-16 : une seule forme du titre ('+gh.join(' | ')+')');
      ok(await E(page,()=>!!document.querySelector('#app [data-act=xpHelp][data-k=ogmem]')&&!/Repris de la Situation/.test(document.getElementById('app').innerText)),'Z4-6 : aide des membres derrière « ? »');
      await go(page,"S.fiTab='pres'");
      ok(await E(page,()=>[...document.querySelectorAll('#app .ux2comp .ux2cb')].some(b=>/Pratiques/.test(b.textContent))&&!document.querySelector('#app #fb-prat')),'Z4-5 : Pratiques vide dans « Compléter »');
      await go(page,"S.fiTab='ctx'");
      ok(await E(page,()=>{const t=[...document.querySelectorAll('#app .ux2comp .ux2cb')].map(b=>b.textContent).join('|');return /Lieu/.test(t)&&/Relation/.test(t)&&!document.querySelector('#app #fb-lieux');}),'Z4-5 : Contexte vide (Lieux, Relations) dans « Compléter »');
      await go(page,"S.fi=null;S.fiTab='';S.uni='org'");
      let t=await app(page);
      ok(/Druides\s*\n?.*Clergé, Sorciers · 1 membre/.test(t.replace(/\n/g,' ')),'Z4-11 / Z4-17 : liste des organisations « types · n membres »');
      await go(page,"S.fiTy='Sorciers'");t=await app(page);
      ok(/Druides/.test(t)&&/Nécromanciens/.test(t)&&!/Monarchie/.test(t),'Z4-17 : filtre par un des types');
      ok(await E(page,()=>{const o=[...document.querySelectorAll('#app [data-fity] option')].map(x=>x.value);return o.includes('Clergé')&&o.includes('Sorciers')&&!o.includes('Clergé, Sorciers');}),'Z4-17 : types séparés dans la liste de valeurs');
      await go(page,"S.fiTy='';S.fi='dru';S.fiTab=''");await clk(page,'#app .ux2top [data-act=fiHead]');await page.waitForTimeout(150);
      ok(await E(page,()=>/sépare-les par une virgule/.test(document.getElementById('sheetRoot').innerText)),'Z4-17 : fenêtre « Types » (plusieurs types)');
      await E(page,()=>{S.dlg.type='Clergé, Sorciers, Clergé';});await clk(page,'#sheetRoot [data-act=fiHeadSave]');await page.waitForTimeout(250);
      const dru=db.get('fiches/dru');ok(dru.type==='Clergé, Sorciers'&&JSON.stringify(dru.types)==='["Clergé","Sorciers"]','Z4-17 : enregistré en liste (doublon retiré)');
      await go(page,"S.uni='lieu';S.fi='paris'");
      const ment=await E(page,()=>{const b=document.getElementById('fb-ment');return b?b.innerHTML:'';});
      ok(/chpil/.test(ment)&&!/· Description|· Lieux|· description/.test(ment),'Z4-10 : Mentions sans nom du champ, pastille d\'événement');
      ok(/class="mgrp"/.test(ment),'Z4-10 : plusieurs groupes repliables (⌄ / ⌃)');
      ok(/Arrivée/.test(ment),'Z4-10 : entrée de journal nommée');
      ok(await E(page,()=>{const a=[...document.querySelectorAll('#app #fb-cont .lk')].find(x=>/Manoir/.test(x.textContent));return !!a&&a.classList.contains('nochev')&&getComputedStyle(a,'::after').content==='none';}),'Z4-4 : « Manoir · Manoir » sans « › » avant « · »');
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs[0]:''));await ctx.close();}

    console.log('2. Lieux et objets');
    {const {page,errs,ctx}=await open(browser,base,db,'lorenzo');
      await go(page,"S.view='univers';S.uni='lieu';S.fi='manoir'");
      const pb=await E(page,()=>{const b=document.getElementById('fb-pers');return b?b.innerText.replace(/\s+/g,' '):'';});
      ok(/Propriétaire 1/i.test(pb)&&/Kerian · aussi résidence/.test(pb),'Z4-9 : groupe Propriétaire, autres natures en gris ('+pb.slice(0,120)+')');
      ok(/Travail 1/i.test(pb)&&/Autre 1/i.test(pb)&&/Ismaël · visiteur/.test(pb),'Z4-9 : groupes Travail et Autre');
      ok(await E(page,()=>{const d=document.querySelector('#app .fi6dead');return !!d&&!d.open&&/Vieux Marcel/.test(d.textContent);}),'Z4-9 : décédés repliés en bas');
      ok(await E(page,()=>!document.querySelector('#app #fb-pers [data-act=fi6Unlk]')&&!document.querySelector('#app #fb-pers .ibtn:not([data-act=fi6Lk])')&&!!document.querySelector('#app .rblk .rbh [data-act=fi6Lk][data-m=pers]')),'Z4-9 : ni ✕ ni crayon ; « + » sur le titre du bloc');
      ok(await E(page,()=>[...document.querySelectorAll('#app .ux2comp .ux2cb')].some(b=>/Galerie/.test(b.textContent))),'Galerie d\'un lieu vide dans « Compléter »');
      ok(await E(page,()=>[...document.querySelectorAll('#app .ux2comp .ux2cb')].some(b=>/Sur la carte/.test(b.textContent))&&!document.querySelector('#app [data-act=caPlace].btn')),'Z4-5 : « Sur la carte » vide dans « Compléter »');
      await go(page,"S.uni='objet';S.fi='epee'");
      let t=await app(page);
      ok(await E(page,()=>{const b=document.getElementById('fb-det');return !!b&&!/PP|Non renseigné/.test(b.innerText);}),'Z4-3 / Z4-5 : détenteur seul, pas d\'emplacement vide');
      ok(await E(page,()=>[...document.querySelectorAll('#app .ux2comp .ux2cb')].some(b=>/Emplacement/.test(b.textContent))),'Z4-5 : « + Emplacement » dans « Compléter »');
      ok(await E(page,()=>document.querySelectorAll('#app #fb-gal .gat').length===1&&!!document.querySelector('#app #fb-gal .gaadd')),'Galerie d\'un objet (1 image, ajout)');
      await clk(page,'#app #fb-gal [data-act=gaFImg]');await page.waitForTimeout(150);
      ok(await E(page,()=>/Supprimer/.test(document.getElementById('sheetRoot').innerText)),'Galerie : fenêtre de l\'image');
      await clk(page,'#sheetRoot [data-act=gaDelAsk]');await page.waitForTimeout(100);await clk(page,'#sheetRoot [data-act=gaFDelOk]');await page.waitForTimeout(250);
      ok(!(db.get('fiches/epee').gal||[]).length,'Galerie : image retirée');
      await go(page,"S.fi=null;S.fiCat='rem'");t=await app(page);
      ok(/Bague de fer/.test(t)&&!/Épée runique/.test(t)&&/Filtres · 1/.test(t),'Z4-14 : catégorie dans « Filtres ▾ »');
      await go(page,"S.fiCat=''");
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs[0]:''));await ctx.close();}

    console.log('3. Familles, Histoire, Bestiaire, arts, races, Univers');
    {const {page,errs,ctx}=await open(browser,base,db,'lorenzo');
      await go(page,"S.view='univers';S.uni='famille';S.fi='frb'");let t=await app(page);
      ok(/Branche de Frédon/.test(t)&&!/Branche · branche/i.test(t),'Z4-11 : « Branche de Frédon »');
      ok(/DESCRIPTION|Description/.test(t)&&!/Présentation/i.test(t),'Z4-11 : « Description » sur une famille');
      await go(page,"S.uni='home';S.fi=null");
      ok(await E(page,()=>!document.querySelector('#app .pch')),'Z4-13 : plus de « › » en bout de ligne');
      await clk(page,'#app [data-act=uni][data-v=chrono]');await page.waitForTimeout(150);
      ok(await E(page,()=>S.fi==='hist'&&/Histoire du monde/.test(document.querySelector('#app h2.finm').textContent)),'Z4-11 : Histoire ouverte directement (une seule chronologie)');
      ok(await E(page,()=>!document.querySelector('#app .ctel .fiedi')&&!document.querySelector('#app .ctel [data-act=ctEye]')&&document.querySelectorAll('#app .ctgo').length===2),'Z4-12 : ligne sans œil ni crayon, avec « › »');
      ok(await E(page,()=>/-300 · Fondation/.test(document.querySelector('#app .ctel').innerText)),'Z4-12 : ligne « date · nom »');
      ok(await E(page,()=>!!document.querySelector('#app [data-act=ctAll][data-v="1"]')),'Z4-12 : « Tout déplier / Tout replier »');
      await clk(page,'#app .ctgo[data-i=x1]');await page.waitForTimeout(150);
      ok(await E(page,()=>/Fondation/.test(document.querySelector('#app h2.finm').textContent)&&!!document.querySelector('#app .ux2top [data-act=ctEye]')&&!!document.querySelector('#app .ux2top [data-act=ctEl]')&&/Histoire du monde/.test(document.querySelector('#app .crumb').innerText)),'Z4-12 : page de l\'élément (œil, crayon, fil d\'Ariane)');
      await clk(page,'#app .crumb [data-act=ctBack]');await page.waitForTimeout(100);
      ok(await E(page,()=>!S.ctEl&&document.querySelectorAll('#app .ctel').length===2),'Z4-12 : retour à la chronologie');
      await go(page,"S.uni='bete';S.fi=null;S.fiTree={}");t=await app(page);
      ok(await E(page,()=>!!document.querySelector('#app [data-act=fiTree][data-id=grp]'))&&!/Griffon/.test(t),'Z4-18 : groupe dépliable dans la liste');
      await clk(page,'#app [data-act=fiTree][data-id=grp]');await page.waitForTimeout(100);
      ok(/Griffon/.test(await app(page)),'Z4-18 : créature du groupe affichée au dépli');
      await go(page,"S.fi='grp'");
      ok(await E(page,()=>{const b=document.getElementById('fb-bgrp');return !!b&&/Griffon/.test(b.innerText);}),'Z4-18 : « Créatures du groupe » sur la fiche de groupe');
      await go(page,"S.uni='art';S.fi='art1'");
      ok(await E(page,()=>[...document.querySelectorAll('#app .ux2comp .ux2cb')].some(b=>/Sort/.test(b.textContent))&&!document.getElementById('fb-aosorts')&&!document.getElementById('fb-aoprat')),'Z4-5 : Sorts et Pratiquants vides hors de la page');
      ok(await E(page,()=>!!document.querySelector('#app [data-act=xpHelp][data-k=aopre]')&&!/Un PJ qui remplit les prérequis/.test(document.getElementById('app').innerText)),'Z4-6 : aide des arts obscurs derrière « ? »');
      await go(page,"S.uni='creatures';S.fi=null;S.rf=null");
      ok(await E(page,()=>!!document.querySelector('#app [data-act=xpHelp][data-k=races]')&&!/L'œil de la liste rend/.test(document.getElementById('app').innerText)),'Z4-6 : aide de la liste des races derrière « ? »');
      ok(await E(page,()=>!!document.querySelector('#app .pghead [data-act=rfNew]')&&!!document.querySelector('#app input[data-rfq]')),'Z4-13 : races : recherche et « + » d\'en-tête');
      await go(page,"S.uni='art';S.fi=null");
      ok(await E(page,()=>!!document.querySelector('#app .pghead [data-act=fiNew]')&&!!document.querySelector('#app input[data-fiq]')),'Z4-13 : arts obscurs : recherche et « + » d\'en-tête');
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs[0]:''));await ctx.close();}

    console.log('4. Situation d\'un PNJ, famille (MJ)');
    {const {page,errs,ctx}=await open(browser,base,db,'lorenzo');
      await go(page,"navGo({t:'perso',id:'ism'})");
      const s=await E(page,()=>{const b=document.getElementById('fb-pn-situ');return b?[...b.querySelectorAll('.fimg')].map(x=>x.textContent):[];});
      ok(s.indexOf('Titres')>=0&&s.indexOf('Titres')<s.indexOf('Organisations'),'Z4-7 : Titres avant Organisations ('+s.join(', ')+')');
      ok(await E(page,()=>{const t=[...document.querySelectorAll('#app .ux2comp .ux2cb')].map(b=>b.textContent).join('|');return /Organisation/.test(t)&&/Titre/.test(t)&&/Famille/.test(t)&&/Lieu/.test(t)&&!document.querySelector('#fb-pn-situ .ux2comp');}),'Z4-7 : « + Organisation · Titre · Famille · Lieu » dans « Compléter »');
      ok(await E(page,()=>!/✎/.test(document.getElementById('app').innerText)&&!!document.querySelector('#fb-pn-situ [data-act=situEd] svg')),'Z4-8 : une seule icône crayon');
      await go(page,"S.view='univers';S.uni='famille';S.fi='fre'");
      ok(await E(page,()=>!document.querySelector('#app .blkplus [data-act=faMem]')),'Z4-7 : plus de « + » en tête de la liste des membres');
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs[0]:''));await ctx.close();}

    console.log('5. Joueur, Visiteur, ordinateur');
    {const {page,errs,ctx}=await open(browser,base,db,'anne');
      await go(page,"S.view='univers';S.uni='lieu';S.fi='manoir'");
      ok(await E(page,()=>!!document.querySelector('#app .rbh [data-act=fi6Lk][data-m=pers]')),'joueur : « + » des personnages liés');
      await go(page,"S.uni='chrono';S.fi='hist'");
      ok(await E(page,()=>document.querySelectorAll('#app .ctel').length===1),'joueur : élément préparé invisible');
      await go(page,"S.ctEl='x2'");
      ok(await E(page,()=>!S.ctEl),'joueur : page d\'un élément préparé refusée');
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs[0]:''));await ctx.close();}
    {const {page,errs,ctx}=await open(browser,base,db,null);
      await go(page,"S.view='univers';S.uni='lieu';S.fi='manoir'");
      ok(await E(page,()=>!document.querySelector('#app [data-act=fi6Lk]')&&!document.querySelector('#app .ux2comp')),'Visiteur : ni « + » ni « Compléter »');
      await go(page,"S.uni='chrono';S.fi='hist';S.ctEl=null");await clk(page,'#app .ctgo');await page.waitForTimeout(100);
      ok(await E(page,()=>!!S.ctEl&&!document.querySelector('#app .ux2top [data-act=ctEl]')),'Visiteur : page d\'un élément en lecture');
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs[0]:''));await ctx.close();}
    {const {page,errs,ctx}=await open(browser,base,db,'lorenzo',{width:1280,height:900});
      await E(page,()=>{for(let i=0;i<10;i++){const id='lx'+i;S.fiches[id]={id,genre:'lieu',nom:'Rue '+i,type:'Rue',parent:'paris',vis:'rev',eye:{},sait:[]};}});
      await go(page,"S.view='univers';S.uni='lieu';S.fi='paris'");
      ok(await E(page,()=>{const g=document.querySelector('#app #fb-cont .lcols');return !!g&&getComputedStyle(g).gridTemplateColumns.split(' ').length>=2;}),'Z4-15 : longues listes en colonnes sur ordinateur');
      await go(page,"S.fi='manoir'");
      ok(await E(page,()=>{const g=document.querySelector('#app .fi6pin');return !!g&&getComputedStyle(g).display==='grid';}),'Z4-9 : personnages liés en colonnes sur ordinateur');
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs[0]:''));await ctx.close();}

    console.log('6. Contrastes (aides ouvertes, deux thèmes)');
    for(const th of ['light','dark']){const {page,errs,ctx}=await open(browser,base,db,'lorenzo',{width:1280,height:900});
      await E(page,t=>{document.documentElement.dataset.theme=t;},th);
      const R=[];for(const v of ["S.view='univers';S.uni='org';S.fi='mon';S.fiTab='mem';S.xpHelp={ogmem:true,rangs:true}","S.fiTab='pres'","S.uni='lieu';S.fi='paris'","S.fi='manoir'","S.uni='chrono';S.fi='hist';S.ctEl=null","S.uni='art';S.fi='art1';S.xpHelp={aopre:true}"]){await go(page,v);R.push(...await contrast(page));}
      const bad=R.filter(x=>x[1]<4.5);ok(R.length>=6&&!bad.length,`thème ${th} : contrastes ≥ 4,5:1 (${R.length} mesures${bad.length?' ; '+bad.map(x=>x.join(' ')).join(', '):''})`);
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs[0]:''));await ctx.close();}

    console.log('7. Tour des écrans');
    const VIEWS=["S.view='univers';S.uni='home';S.fi=null","S.uni='pnj'","S.uni='lieu';S.fi=null","S.fi='paris'","S.fi='manoir'","S.uni='objet';S.fi=null","S.fi='epee'","S.fi='bague'","S.uni='org';S.fi=null","S.fi='mon';S.fiTab='pres'","S.fiTab='mem'","S.fiTab='ctx'","S.fi='dru';S.fiTab=''","S.uni='famille';S.fi=null","S.fi='fre'","S.fi='frb'","S.uni='chrono';S.fi='hist';S.ctEl=null","S.ctEl='x1'","S.ctEl=null;S.uni='bete';S.fi=null","S.fi='grp'","S.fi='grif'","S.uni='art';S.fi=null","S.fi='art1'","S.uni='creatures';S.fi=null;S.rf=null","S.uni='carte';S.fi=null","S.uni='chron';S.fi=null","navGo({t:'perso',id:'ism'})","navGo({t:'perso',id:'vieux'})","navGo({t:'perso',id:'kerian'});S.shTab='situ'"];
    for(const [who,vp] of [['lorenzo',null],['lorenzo',{width:1280,height:900}],['gerard',null],['anne',{width:1280,height:900}],['anne',null],[null,null]]){const {page,errs,ctx}=await open(browser,base,db,who,vp);let bad=0;
      for(const v of VIEWS){try{await go(page,v);}catch(e){bad++;errs.push(v+' : '+e.message);}}
      ok(!errs.length&&!bad,`${who||'Visiteur'} ${vp?'1280':'390'} : ${VIEWS.length} écrans sans erreur`+(errs.length?' : '+errs[0]:''));await ctx.close();}
  }catch(e){fails++;console.log('  ✗ exception : '+e.stack);}
  await browser.close();srv.close();
  console.log(fails?`\n${fails} échec(s)`:'\nTout est vert.');process.exit(fails?1:0);})();
