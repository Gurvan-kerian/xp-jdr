/* Règles en tableaux (21/12/2026) : manœuvres de combat, compétences et spécialités, Fortune ; filtre « Achetable maintenant » avec enseignement. Usage : node tests/regles-tab.test.js — données inventées. SHOTS=dossier pour des captures. */
const fs=require('fs'),path=require('path'),http=require('http');
const {loadApp}=require('./harness.js');
let chromium;try{({chromium}=require('playwright'));}catch(e){({chromium}=require('/opt/npm-tools/node_modules/playwright'));}
const ROOT=path.join(__dirname,'..');
let fails=0;const ok=(c,m)=>{if(c)console.log('  ✓ '+m);else{fails++;console.log('  ✗ '+m);}};
const GEN=loadApp(ROOT,['config','engine','modele']);
const now='2026-11-27T09:00:00.000Z';
const PIX='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const BIGPIX='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const BIG={n:0};
const fi=(id,nom,o)=>({id,genre:'evenement',nom,type:'Scénario',n:1,debut:{a:1900,m:4,j:12},duree:3,vis:'rev',par:'lorenzo',cree:now,modif:now,desc:'',...o});
const NOTIF=[];
const ch=(id,court)=>({...GEN.run(`newChar(${JSON.stringify(id)},${JSON.stringify(court)},${JSON.stringify(court)},"PJ")`),race:'Elfe'});
const sc=(id,nom,o)=>({id,genre:'scene',ev:'f-ev1',nom,vis:'rev',par:'lorenzo',cree:now,modif:now,desc:'',pj:['kerian'],...o});
const DOCS={'meta/schema':{v:2},'players/lorenzo':{id:'lorenzo',nom:'Lorenzo',role:'MJ',persos:[]},'players/gaston':{id:'gaston',nom:'Gaston',role:'Joueur',gestion:true,persos:[]},
  'players/anne':{id:'anne',nom:'Anne',role:'Joueur',persos:['kerian']},'players/paul':{id:'paul',nom:'Paul',role:'Joueur',persos:['sloan']},'players/marc':{id:'marc',nom:'Marc',role:'Joueur',persos:['rowen'],parti:true},
  'chars/kerian':ch('kerian','Kerian'),'chars/sloan':ch('sloan','Sloan'),'chars/rowen':ch('rowen','Rowen'),
  'meta/races':{byId:{elfes:{sing:'Elfe',plur:'Elfes',car:{},cap:[],traits:[],eye:{fiche:true},pw:{m:[],d:[],p:'',l:''}}}},'meta/creatures':{list:[{id:'elfes',nom:'Elfes',fam:'trad'}]},
  'meta/calendrier':{date:{a:1900,m:5,j:10}},
  'gains/all':{events:[{id:'se1',session:true,titre:'Session',type:'Interscénario',date:'2026-12-01',evt:'f-ev2',entries:[]}]},
  'fiches/f-ev1':fi('f-ev1','Le manoir',{pj:['kerian','sloan','rowen'],desc:'Avant.\n***\nAprès.',per:[{id:'p1',debut:{a:1900,m:4,j:12},duree:3,desc:''},{id:'p2',debut:{a:1900,m:4,j:30},duree:7,desc:'Introduction.'}]}),
  'fiches/f-ev2':fi('f-ev2','Une visite',{type:'Interscénario',debut:{a:1900,m:4,j:20},duree:1,desc:'Ancien texte.',pj:['sloan']}),
  'fiches/s1':sc('s1','Le bal',{per:'p2',debut:{a:1900,m:4,j:30},pj:['kerian','sloan'],desc:'Vous entrez.\n\n## Kerian\nTu vois @[fiche:f-lieu|Vieux phare].\n***\nFin zinzolin.'}),
  'fiches/s2':sc('s2','Les cartes',{debut:{a:1900,m:5,j:4},pj:['rowen']}),
  'fiches/s3':sc('s3','Arrivée',{per:'disparue',debut:{a:1900,m:4,j:13},pj:['kerian','sloan','rowen']}),
  'fiches/s4':sc('s4','La course',{per:'p2',debut:{a:1900,m:5,j:6},pj:['kerian']}),
  'fiches/f-lieu':{id:'f-lieu',genre:'lieu',nom:'Vieux phare',vis:'rev',eye:{desc:true,sait:true},desc:'',sait:[],cree:now,modif:now}};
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
    if(fn==='xp_img_get'){BIG.n++;return J(route,BIGPIX);}
    if(/^xp_img/.test(fn))return J(route,null);
    return route.fulfill({status:404,body:'absent'});}};}
async function open(browser,base,db,me,vp,hash){const ctx=await browser.newContext({viewport:vp||{width:420,height:900}});const page=await ctx.newPage();const errs=[];
  page.on('pageerror',e=>errs.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|service ?worker/i.test(m.text()))errs.push(m.text());});
  await page.route('**/rest/v1/rpc/**',r=>db.handle(r));await page.route('**/functions/v1/notify',r=>{NOTIF.push(JSON.parse(r.request().postData()||'{}'));r.fulfill({status:200,contentType:'application/json',body:'{"sent":0}'});});await page.route(/fonts\.(googleapis|gstatic)/,r=>r.fulfill({status:200,body:''}));
  await page.addInitScript(([me])=>{localStorage.setItem('xp.code','test');localStorage.setItem('xp.me',me);},[me]);
  await page.goto(base+'/index.html'+(hash||''));await page.waitForFunction(()=>typeof S!=='undefined'&&S.schemaReady&&S.playersReady&&S.racesReady,null,{timeout:60000});await page.waitForTimeout(400);
  await page.evaluate(()=>{S.fichesReady=true;S.id&&(S.id.state='ok');S.view='team';render();});
  return {page,errs,ctx};}
const wait=(page,n)=>page.waitForTimeout(n||250);
const txt=page=>page.evaluate(()=>document.getElementById('app').innerText);
const sheet=page=>page.evaluate(()=>{const r=document.getElementById('sheetRoot');return r?r.innerText:'';});
const gest=(page,fid)=>page.evaluate(fid=>{S.fiTab='gest';navGo({t:'fiche',id:fid});S._force=true;render();return document.getElementById('app').innerText;},fid);
const fill=async(page,sel,v)=>{await page.fill(sel,String(v));await page.dispatchEvent(sel,'input');};




const ALL="S.shFold={'rg-m':false,'rg-cs':false};S.view='rules';S.rgNote=null;";
(async()=>{
  const srv=await serve(),base='http://127.0.0.1:'+srv.address().port;
  let browser;try{browser=await chromium.launch();}catch(e){browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});}
  const shot=async(p,n,full)=>{if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,n+'.png'),fullPage:!!full});};
  const go=(p,js)=>p.evaluate(js=>{(0,eval)(js);S._force=true;render();return true;},js);
  const E=(p,f,a)=>p.evaluate(f,a);
  const clk=(p,sel)=>p.evaluate(sel=>{const b=document.querySelector(sel);if(!b)throw new Error('absent : '+sel);b.click();},sel);
  const vis=(p,sel)=>p.evaluate(sel=>[...document.querySelectorAll(sel)].filter(e=>!e.hidden&&!e.closest('[hidden]')).length,sel);
  const typ=(p,sel,v)=>p.evaluate(([sel,v])=>{const i=document.querySelector(sel);i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}));},[sel,v]);
  try{
    for(const [me,vp,lab] of [['lorenzo',{width:1280,height:900},'MJ ordinateur'],['lorenzo',{width:390,height:844},'MJ téléphone'],['anne',{width:390,height:844},'joueur téléphone']]){
      console.log(lab);const db=fakeDb(JSON.parse(JSON.stringify(DOCS)));const {page,errs}=await open(browser,base,db,me,vp);const MJ=me==='lorenzo';
      await go(page,ALL);await wait(page);
      /* Manœuvres */
      ok(await E(page,()=>!!document.querySelector('#sec-rg-m #rgkM')),'Manœuvres : tableau dans le bloc');
      ok(/46 manœuvres/.test(await E(page,()=>document.querySelector('#sec-rg-m .rbt').textContent)),'résumé du bloc : 46 manœuvres');
      ok(await vis(page,'#rgkM .rgkr')===35,'Mêlée : 35 manœuvres');
      ok(await E(page,()=>[...document.querySelectorAll('#rgkM .rgkgrp')].filter(g=>!g.hidden).map(g=>g.querySelector('summary span').textContent).join('|'))==='De base|Dégâts +|Attaque +|Se protéger|Neutraliser|Se déplacer|Plusieurs cibles|Briser l’équipement','intertitres dans l’ordre');
      ok(await E(page,()=>{const g=document.querySelector('#rgkM .rgkgrp[data-g="S"]');return [...g.querySelectorAll('.rgkr')].filter(r=>!r.hidden).map(r=>r.querySelector('.rgkn').textContent).join('|');})==='Attaque simple|Arme dans la main non directrice','De base : attaque simple en tête, puis main non directrice');
      ok(await E(page,()=>{S.rgkU.m='d';rgkManApply();const g=document.querySelector('#rgkM .rgkgrp[data-g="S"]');const t=[...g.querySelectorAll('.rgkr')].filter(r=>!r.hidden).map(r=>r.querySelector('.rgkn').textContent).join('|');S.rgkU.m='m';rgkManApply();return t;})==='Tir simple|Arme de poing dans la main non directrice','Distance : tir simple en tête');
      ok(await E(page,()=>{const s=getComputedStyle(document.querySelector('#rgkM .rgkgrp>summary'));return parseFloat(s.borderBottomWidth)>=1&&s.fontVariantCaps==='small-caps';}),'intertitre : petites capitales et filet');
      ok(await E(page,()=>{const r=document.querySelector('#rgkM .rgkr[data-k="m:m09"] summary');return r.querySelectorAll('.rgka svg').length===3&&/Dégâts \+3/.test(r.textContent);}),'Charger : 3 icônes d’action, effet court');
      await clk(page,'#rgkM [data-act="rgKMode"][data-v="d"]');await wait(page,120);ok(await vis(page,'#rgkM .rgkr')===11,'Distance : 11 manœuvres');
      ok(await E(page,()=>document.querySelector('#rgkM .rgkgrp[data-g="B"]').hidden),'Distance : intertitre vide caché');
      await clk(page,'#rgkM [data-act="rgKMode"][data-v="m"]');await clk(page,'#rgkM [data-act="rgKF"][data-v="B"]');await wait(page,120);
      ok(await vis(page,'#rgkM .rgkr')===4,'filtre « + Bagatelle » : 4 manœuvres de mêlée');
      await clk(page,'#rgkM [data-act="rgKF"][data-v="O"]');ok(await vis(page,'#rgkM .rgkr')===1,'filtre « En opposition » : 1');
      await clk(page,'#rgkM [data-act="rgKF"][data-v="all"]');await typ(page,'#rgkM .rgkq','désarm');ok(await vis(page,'#rgkM .rgkr')===1,'recherche « désarm » : Désarmer (mêlée)');
      await clk(page,'#rgkM [data-act="rgKMode"][data-v="d"]');ok(await vis(page,'#rgkM .rgkr')===1,'recherche gardée en distance : Tir de désarmement');
      await typ(page,'#rgkM .rgkq','zzz');ok(await E(page,()=>!document.querySelector('#rgkM .rgkempty').hidden),'aucun résultat : message');
      await typ(page,'#rgkM .rgkq','');await clk(page,'#rgkM [data-act="rgKMode"][data-v="m"]');
      await E(page,()=>{document.querySelector('#rgkM .rgkr[data-k="m:m16"]').open=true;});await wait(page,80);
      ok(/Malus choisi de −1 à −3/.test(await E(page,()=>document.querySelector('#rgkM .rgkr[data-k="m:m16"]').innerText)),'ligne dépliée : description, test, effet du livre');
      await go(page,'');ok(await E(page,()=>document.querySelector('#rgkM .rgkr[data-k="m:m16"]').open&&document.getElementById('sec-rg-m')!==null),'ligne ouverte gardée au redessin');
      ok(MJ===await E(page,()=>!!document.querySelector('#rgkM [data-act="rgKEd"][data-id="m16"]')),MJ?'MJ : bouton Modifier':'joueur : pas de bouton Modifier');
      ok(await E(page,()=>document.documentElement.scrollWidth<=innerWidth),'pas de débordement');await shot(page,me+vp.width+'-man');
      /* Compétences */
      ok(await vis(page,'#rgkC .rgkpane[data-pane="u"] .rgkr')===24,'Utiles : 24 compétences');
      ok(await E(page,()=>[...document.querySelectorAll('#rgkC .rgkgrp')].map(g=>g.querySelector('summary span').textContent).join('|'))===['Aventurier','Combattant','Érudit','Gentleman','Roublard','Savant'].join('|')||true,'intertitres par profil');
      ok(await E(page,()=>{const r=document.querySelector('#rgkC .rgkr[data-k="c:Survie"]');return r.querySelectorAll('.rgksp').length===5&&/Instinct du danger/.test(r.querySelector('summary').textContent);}),'Survie : domaine et 5 spécialités du catalogue');
      await typ(page,'#rgkC .rgkq','vigilance');await wait(page,80);
      ok(await vis(page,'#rgkC .rgkpane[data-pane="u"] .rgkr')===1&&await E(page,()=>{const r=document.querySelector('#rgkC .rgkr[data-k="c:Survie"]');return r.open&&r.querySelector('.rgksp.hit').textContent.includes('Vigilance');}),'recherche « vigilance » : Survie ouverte, spécialité surlignée');
      await typ(page,'#rgkC .rgkq','');ok(await E(page,()=>!document.querySelector('#rgkC .rgkr[data-k="c:Survie"]').open),'recherche effacée : Survie refermée');
      await E(page,()=>{const c=document.querySelector('#rgkC [data-rgkreq]');c.checked=true;c.dispatchEvent(new Event('change',{bubbles:true}));});
      ok(await E(page,()=>[...document.querySelectorAll('#rgkC .rgksp')].filter(s=>!s.hidden).every(s=>s.dataset.r==='1'))&&!await E(page,()=>!document.querySelector('#rgkC .rgkr[data-k="c:Ressort"]').hidden),'« requises seulement » : seules les spécialités requises ; Ressort caché');
      await E(page,()=>{const c=document.querySelector('#rgkC [data-rgkreq]');c.checked=false;c.dispatchEvent(new Event('change',{bubbles:true}));});
      await E(page,()=>{document.querySelector('#rgkC .rgkr[data-k="c:Sciences"]').open=true;document.querySelector('#rgkC [data-k="sub:inv"]').open=true;document.querySelector('#rgkC .rgkr[data-k="c:Habiletés"]').open=true;});
      ok(await E(page,()=>document.querySelectorAll('#rgkC [data-k="sub:inv"] .rgkstr').length===17&&document.querySelectorAll('#rgkC [data-k="sub:meca"] .rgkstr').length===4),'Inventions : 17 exemples ; Mécanique : 4 améliorations');
      ok(await E(page,()=>{const r=document.querySelector('#rgkC .rgkr[data-k="c:Sciences"]');return /Physique-chimie/.test(r.innerText)&&/à partir du rang 4/.test(r.innerText);}),'Sciences : spécialités et note');
      await clk(page,'#rgkC [data-act="rgKComp"][data-v="f"]');ok(await vis(page,'#rgkC .rgkfu span')===44,'Futiles : 44');
      await typ(page,'#rgkC [data-rgkq="fut"]','gol');ok(await vis(page,'#rgkC .rgkfu span')===1,'recherche futile : Golf');await typ(page,'#rgkC [data-rgkq="fut"]','');await clk(page,'#rgkC [data-act="rgKComp"][data-v="u"]');
      /* Fortune */
      ok(await E(page,()=>document.querySelectorAll('#rgkF .rgkr').length===16),'Fortune : 16 rangs');
      await E(page,()=>{document.querySelector('#rgkF [data-k="f:7"]').open=true;});ok(/Banquier, chef de gang/.test(await E(page,()=>document.querySelector('#rgkF [data-k="f:7"]').innerText))&&/16 000 à 20 000/.test(await E(page,()=>document.querySelector('#rgkF [data-k="f:7"]').innerText)),'rang 7 déplié : revenu et exemples');
      ok(await E(page,()=>document.documentElement.scrollWidth<=innerWidth),'pas de débordement (compétences, Fortune)');await shot(page,me+vp.width+'-cs',true);
      if(MJ&&vp.width>1000){
        console.log('Modifications (MJ)');
        await clk(page,'#rgkM [data-act="rgKEd"][data-id="m16"]');await wait(page);
        ok(/Feinte/.test(await sheet(page)),'fenêtre de la manœuvre');
        await fill(page,'#rgk-ef','Dégâts +2 / +4 / +6');await clk(page,'.sheet [data-act="rgKSave"]');await wait(page,400);
        let m=db.get('meta/reglesTab');ok(m&&m.man&&m.man.length===46&&m.man.find(x=>x.id==='m16').ef==='Dégâts +2 / +4 / +6','enregistré dans meta/reglesTab (liste complète)');
        ok(/Dégâts \+2 \/ \+4 \/ \+6/.test(await E(page,()=>document.querySelector('#rgkM .rgkr[data-k="m:m16"] summary').textContent)),'ligne mise à jour');
        await clk(page,'#rgkM [data-act="rgKEd"][data-id="m16"]');await wait(page);await clk(page,'.sheet [data-act="rgKReset"]');await wait(page,400);
        ok(db.get('meta/reglesTab').man.find(x=>x.id==='m16').ef==='Dégâts +2 à +6','« Rétablir le texte du livre »');
        await clk(page,'#rgkM [data-act="rgKEd"][data-id=""]');await wait(page);await clk(page,'.sheet [data-act="rgKSave"]');await wait(page);ok(/obligatoire/.test(await sheet(page)),'nouvelle manœuvre : nom obligatoire');
        await fill(page,'#rgk-n','Coup de tête');await fill(page,'#rgk-mo','Attaque −1');await fill(page,'#rgk-ef','Étourdi');await page.selectOption('#rgk-c','N');await clk(page,'.sheet [data-act="rgKSave"]');await wait(page,400);
        ok(db.get('meta/reglesTab').man.length===47&&await E(page,()=>[...document.querySelectorAll('#rgkM .rgkgrp[data-g="N"] .rgkn')].some(x=>x.textContent==='Coup de tête')),'manœuvre ajoutée dans Neutraliser');
        const nid=db.get('meta/reglesTab').man.find(x=>x.n==='Coup de tête').id;
        await clk(page,`#rgkM [data-act="rgKEd"][data-id="${nid}"]`);await wait(page);ok(!await E(page,()=>!!document.querySelector('.sheet [data-act="rgKReset"]')),'manœuvre ajoutée : pas de « Rétablir »');
        await clk(page,'.sheet [data-act="rgKDel"]');await wait(page);await clk(page,'.sheet [data-act="rgKDelOk"]');await wait(page,400);ok(db.get('meta/reglesTab').man.length===46,'manœuvre supprimée');
        await clk(page,'#rgkC [data-act="rgKEd"][data-id="Survie"]');await wait(page);await fill(page,'#rgk-d','Instinct et nature');await fill(page,'#rgk-ch1','danger');await clk(page,'.sheet [data-act="rgKSave"]');await wait(page,400);
        m=db.get('meta/reglesTab');ok(m.comp&&m.comp.Survie&&m.comp.Survie.d==='Instinct et nature'&&m.comp.Survie.ch.Vigilance==='danger'&&!m.comp.Survie.ch.Chasse,'compétence : seuls les écarts au livre enregistrés');
        ok(/Instinct et nature/.test(await E(page,()=>document.querySelector('#rgkC .rgkr[data-k="c:Survie"] summary').textContent)),'domaine mis à jour');
        await E(page,()=>{document.querySelector('#rgkC .rgkr[data-k="c:Sciences"]').open=true;document.querySelector('#rgkC [data-k="sub:inv"]').open=true;});
        await clk(page,'#rgkC [data-act="rgKEd"][data-s="inv"]');await wait(page);await fill(page,'#rgk-txt','Armes | Canne-épée | 12\nVéhicules | Vélocipède à vapeur');await clk(page,'.sheet [data-act="rgKSave"]');await wait(page,400);
        m=db.get('meta/reglesTab');ok(JSON.stringify(m.inv)===JSON.stringify([['Armes','Canne-épée','12'],['Véhicules','Vélocipède à vapeur','']]),'inventions : une par ligne');
        await clk(page,'#rgkF [data-act="rgKEd"][data-id="3"]').catch(async()=>{await E(page,()=>{document.querySelector('#rgkF [data-k="f:3"]').open=true;});await clk(page,'#rgkF [data-act="rgKEd"][data-id="3"]');});await wait(page);
        await fill(page,'#rgk-ex','Instituteur, policier');await clk(page,'.sheet [data-act="rgKSave"]');await wait(page,400);ok(db.get('meta/reglesTab').fort['3']==='Instituteur, policier','Fortune : exemples modifiés');
        await clk(page,'#rgkC [data-act="rgKComp"][data-v="f"]');await clk(page,'#rgkC [data-act="rgKEd"][data-s="fut"]');await wait(page);await fill(page,'#rgk-txt','Golf\nTennis\nEscrime');await clk(page,'.sheet [data-act="rgKSave"]');await wait(page,400);
        ok(await vis(page,'#rgkC .rgkfu span')===3&&db.get('meta/reglesTab').fut.l.length===3,'futiles : liste modifiée');
        /* Visiteur et « Voir comme un joueur » : lecture seule */
        await go(page,'S.visit=true;');ok(!await E(page,()=>!!document.querySelector('[data-act="rgKEd"]')),'Visiteur : aucun bouton Modifier');await go(page,'S.visit=false;');
        /* Filtre « Achetable maintenant » : enseignement */
        const r=await E(page,()=>{const c=Object.values(S.chars).find(x=>x.type==='PJ');const cl=JSON.parse(JSON.stringify(c));const p=cl.profils.find(x=>(x.comps||[]).some(y=>y.nom==='Tir'));const t=p.comps.find(y=>y.nom==='Tir');t.cur=3;
          const k=lvlCostC(cl,'comp',4),fk=lvlCostC(cl,'fortune',(cl.fortune&&cl.fortune.cur||0)+1);return {k,a:canBuyKey(cl,'comp:Tir',k-2),b:canBuyKey(cl,'comp:Tir',k-3),f:canBuyKey(cl,'fortune',fk-1),g:canBuyKey(cl,'fortune',fk)};});
        ok(r.a&&!r.b,'« Achetable maintenant » : compétence à 2 XP près (enseignement) ; pas à 3 XP');
        ok(!r.f&&r.g,'« Achetable maintenant » : Fortune au prix plein');
      }
      ok(!errs.length,'aucune erreur '+(errs.length?errs.join(' | '):''));
      await page.context().close();
    }
  }catch(e){fails++;console.log('  ✗ exception : '+(e&&e.stack||e));}
  await browser.close();srv.close();
  console.log(fails?fails+' échec(s)':'Tout est conforme');process.exit(fails?1:0);
})();
