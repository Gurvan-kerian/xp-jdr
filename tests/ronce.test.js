/* La galerie d'Albert Villefort (05/12/2026). Usage : node tests/ronce.test.js — données inventées.
   Galerie commune (meta/ronce) : Univers › Récit, ajout (joueur, gestion, MJ), plus récentes en tête, agrandir avec navigation,
   suppression avec confirmation, bloc sous les PJ (4 dernières + « Tout voir »), absent si vide, Visiteur en lecture ; « La cour de la Ronce ». */
function demoDocs(){const ch=(id,court,o)=>({...GEN.run(`newChar(${JSON.stringify(id)},${JSON.stringify(court)},${JSON.stringify(court)},"PJ")`),...o});
  return {'meta/schema':{v:2},
    'players/lorenzo':{id:'lorenzo',nom:'Lorenzo',role:'MJ',persos:['kerian']},
    'players/anne':{id:'anne',nom:'Anne',role:'Joueur',persos:['sloan']},
    'players/gerard':{id:'gerard',nom:'Gérard',role:'Joueur',gestion:true,persos:[]},
    'chars/kerian':ch('kerian','Kerian',{race:'Elfe'}),'chars/sloan':ch('sloan','Sloan',{race:'Elfe'}),
    'gains/all':{events:[]},'meta/secrets':{list:[],props:[],lot:[]},'meta/pouvoirs':{byId:{}},
    'meta/creatures':{list:[{id:'elfes',nom:'Elfes',fam:'trad'}]},'meta/races':{byId:{elfes:{sing:'Elfe',plur:'Elfes',car:{},cap:[]}}}};}
const fs=require('fs'),path=require('path'),http=require('http');
const {loadApp}=require('./harness.js');
let chromium;try{({chromium}=require('playwright'));}catch(e){({chromium}=require('/opt/npm-tools/node_modules/playwright'));}
const ROOT=path.join(__dirname,'..');
let fails=0;const ok=(c,m)=>{if(c)console.log('  ✓ '+m);else{fails++;console.log('  ✗ '+m);}};
const GEN=loadApp(ROOT,['config','engine','modele']);
const now='2026-11-27T09:00:00.000Z';
const PIX='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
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
async function open(browser,base,db,me,vp){const ctx=await browser.newContext({viewport:vp||{width:420,height:900}});const page=await ctx.newPage();const errs=[];
  page.on('pageerror',e=>errs.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|service ?worker/i.test(m.text()))errs.push(m.text());});
  await page.route('**/rest/v1/rpc/**',r=>db.handle(r));await page.route('**/functions/v1/notify',r=>r.fulfill({status:200,contentType:'application/json',body:'{"sent":0}'}));await page.route(/fonts\.(googleapis|gstatic)/,r=>r.fulfill({status:200,body:''}));
  await page.addInitScript(([me])=>{localStorage.setItem('xp.code','test');localStorage.setItem('xp.me',me);},[me]);
  await page.goto(base+'/index.html');await page.waitForFunction(()=>typeof S!=='undefined'&&S.schemaReady&&S.playersReady&&S.racesReady,null,{timeout:60000});await page.waitForTimeout(600);
  await page.evaluate(()=>{S.fichesReady=true;S.id&&(S.id.state='ok');S.view='home';render();});
  return {page,errs,ctx};}
const E=(page,js,arg)=>page.evaluate(js,arg);
const go=(page,js)=>page.evaluate(js=>{eval(js);S._force=true;render();return document.getElementById('app').innerText;},js);


const PNG=Buffer.from(PIX.split(',')[1],'base64');
async function addImg(page){await page.setInputFiles('.pghead input[data-ptrthen="ronce"]',{name:'groupe.png',mimeType:'image/png',buffer:PNG});
  await page.waitForFunction(()=>S.dlg&&S.dlg.kind==='ptr',null,{timeout:5000});await page.evaluate(()=>document.querySelector('[data-act=ptrSave]').click());await page.waitForTimeout(300);}
(async()=>{
  const srv=await serve(),base='http://127.0.0.1:'+srv.address().port;
  let browser;try{browser=await chromium.launch();}catch(e){browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});}
  try{
    const db=fakeDb(JSON.parse(JSON.stringify(DOCS)));
    console.log('Joueur (Anne)');
    {const {page,errs,ctx}=await open(browser,base,db,'anne');
      let t=await go(page,"S.view='team'");
      ok(/La cour de la Ronce/i.test(t)&&!/troupe/i.test(t),'Personnages : « La cour de la Ronce », plus de « troupe »');
      ok(!/galerie d'Albert Villefort/i.test(t),'galerie vide : pas de bloc sous les PJ');
      t=await go(page,"S.view='univers';S.uni='home'");
      ok(await E(page,()=>{const g=[...document.querySelectorAll('.ux2grp')].find(x=>/Récit/.test(x.querySelector('.pgrp').textContent));return !!g&&/La galerie d'Albert Villefort/.test(g.textContent)&&/aucune image/.test(g.textContent);}),'Univers › Récit : entrée « La galerie d\'Albert Villefort » (aucune image)');
      await page.evaluate(()=>document.querySelector('[data-act=uni][data-v=ronce]').click());await page.waitForTimeout(200);
      t=await E(page,()=>document.getElementById('app').innerText);
      ok(/La galerie d'Albert Villefort/.test(t)&&/Pas encore d'image/.test(t)&&await E(page,()=>!!document.querySelector('.pghead label.pbtn input[data-ptrthen=ronce]')),'page : vide, « + » d\'en-tête');
      await addImg(page);
      ok(await E(page,()=>S.ronce&&S.ronce.gal.length===1&&S.ronce.gal[0].par==='anne'&&!!S.ptr[S.ronce.gal[0].k]),'ajout : meta/ronce + vignette');
      ok(!!db.get('meta/ronce')&&db.get('meta/ronce').gal.length===1,'enregistré en base');
      ok(await E(page,()=>document.querySelectorAll('.gat.ron').length===1&&!!document.querySelector('.gat.ron .gadots')),'grille : 1 image, menu ⋮');
      ok(errs.length===0,'aucune erreur'+(errs.length?' : '+errs.slice(0,3).join(' | '):''));await ctx.close();}
    console.log('Gestion (Gérard)');
    {const {page,errs,ctx}=await open(browser,base,db,'gerard');
      await go(page,"S.view='univers';S.uni='ronce'");
      for(let i=0;i<4;i++){await addImg(page);await page.waitForTimeout(30);}
      ok(await E(page,()=>S.ronce.gal.length===5),'5 images');
      ok(await E(page,()=>{const L=ronL();return L.length===5&&L[0].par==='gerard'&&L[4].par==='anne'&&document.querySelector('.gat.ron [data-k]').dataset.k===L[0].k;}),'plus récentes en tête');
      ok(errs.length===0,'aucune erreur'+(errs.length?' : '+errs.slice(0,3).join(' | '):''));await ctx.close();}
    console.log('MJ (Lorenzo)');
    {const {page,errs,ctx}=await open(browser,base,db,'lorenzo');
      let t=await go(page,"S.view='univers';S.uni='home'");ok(/5 images/.test(t),'résumé : 5 images');
      await go(page,"S.view='univers';S.uni='ronce'");
      const k1=await E(page,()=>ronL()[1].k);
      await page.evaluate(k=>document.querySelector(`.gat.ron [data-act=gaRView][data-k="${k}"]`).click(),k1);await page.waitForTimeout(200);
      ok(await E(page,()=>!!document.getElementById('fiVw')&&/galerie d'Albert Villefort/.test(document.querySelector('.fivwt').textContent)&&!!document.querySelector('#fiVw [data-vw=prev]')&&!!document.querySelector('#fiVw [data-vw=next]')),'agrandir : visionneuse avec précédente / suivante');
      await E(page,()=>fiViewerClose());
      await page.evaluate(k=>document.querySelector(`.gat.ron [data-act=gaRImg][data-k="${k}"]`).click(),k1);await page.waitForTimeout(200);
      ok(await E(page,()=>S.dlg&&S.dlg.kind==='gaRImg'&&/Supprimer/.test(document.querySelector('.sheet').textContent)),'fenêtre Image : Supprimer');
      await page.evaluate(()=>document.querySelector('[data-act=gaDelAsk]').click());await page.waitForTimeout(150);
      ok(await E(page,()=>/Supprimer cette image/.test(document.querySelector('.sheet').textContent)),'confirmation en ligne');
      await page.evaluate(()=>document.querySelector('[data-act=gaDelNo]').click());await page.waitForTimeout(150);
      ok(await E(page,()=>S.ronce.gal.length===5&&S.dlg&&!S.dlg.del),'Annuler : rien de supprimé');
      await page.evaluate(()=>document.querySelector('[data-act=gaDelAsk]').click());await page.waitForTimeout(150);
      await page.evaluate(()=>document.querySelector('[data-act=gaRDelOk]').click());await page.waitForTimeout(300);
      ok(await E(page,k=>S.ronce.gal.length===4&&!S.ronce.gal.some(e=>e.k===k)&&!S.ptr[k]&&!S.dlg,k1),'Confirmer : image retirée, vignette supprimée');
      ok(!db.rows.some(r=>r.coll==='portraits'&&r.id===k1),'vignette retirée de la base');
      await addImg(page);
      t=await go(page,"S.view='team'");
      ok(await E(page,()=>{const b=document.querySelector('.ronhd');return !!b&&/La galerie d'Albert Villefort/i.test(b.textContent)&&/Tout voir \(5\)/.test(b.textContent)&&document.querySelectorAll('.ronb .gat.ron').length===4&&!document.querySelector('.ronb .gadots');}),'bloc sous les PJ : 4 dernières, « Tout voir (5) », sans menu ⋮');
      await page.evaluate(()=>document.querySelector('[data-act=gaRGo]').click());await page.waitForTimeout(200);
      ok(await E(page,()=>S.view==='univers'&&S.uni==='ronce'&&document.querySelectorAll('.gat.ron').length===5),'« Tout voir » : page de la galerie');
      ok(errs.length===0,'aucune erreur'+(errs.length?' : '+errs.slice(0,3).join(' | '):''));await ctx.close();}
    console.log('Visiteur');
    {const {page,errs,ctx}=await open(browser,base,db,'anne');
      await E(page,()=>{S.visit=true;});
      let t=await go(page,"S.view='univers';S.uni='ronce'");
      ok(await E(page,()=>document.querySelectorAll('.gat.ron').length===5&&!document.querySelector('.gadots')&&!document.querySelector('input[data-ptrthen=ronce]')),'lecture : 5 images, ni « + » ni ⋮');
      await page.evaluate(()=>document.querySelector('.gat.ron [data-act=gaRView]').click());await page.waitForTimeout(200);
      ok(await E(page,()=>!!document.getElementById('fiVw')),'Visiteur : agrandir');
      await E(page,()=>fiViewerClose());
      ok(await E(page,()=>{const k=ronL()[0].k;ronAct('gaRImg',{k});ronDel(k);return S.ronce.gal.length===5&&!S.dlg;}),'Visiteur : suppression refusée');
      await go(page,"S.view='team'");
      await page.evaluate(()=>document.querySelector('[data-act=gaRGo]').click());await page.waitForTimeout(200);
      ok(await E(page,()=>S.view==='univers'&&S.uni==='ronce'),'Visiteur : « Tout voir »');
      ok(errs.length===0,'aucune erreur'+(errs.length?' : '+errs.slice(0,3).join(' | '):''));await ctx.close();}
  }catch(e){fails++;console.error(e);}
  await browser.close();srv.close();
  console.log(fails?`\n${fails} échec(s)`:'\nTout est vert');process.exit(fails?1:0);})();
