/* 18/12/2026 : Situation — choix de la fiche par recherche (catégorie du bloc, Tout, texte libre, création). Usage : node tests/situ-recherche.test.js — données inventées. */
const fs=require('fs'),path=require('path'),http=require('http');
const {loadApp}=require('./harness.js');
let chromium;try{({chromium}=require('playwright'));}catch(e){({chromium}=require('/opt/npm-tools/node_modules/playwright'));}
const ROOT=path.join(__dirname,'..');
let fails=0;const ok=(c,m)=>{if(c)console.log('  ✓ '+m);else{fails++;console.log('  ✗ '+m);}};
const GEN=loadApp(ROOT,['config','engine','modele']);
const now='2026-11-27T09:00:00.000Z';
function demoDocs(){const ch=(id,court,o)=>({...GEN.run(`newChar(${JSON.stringify(id)},${JSON.stringify(court)},${JSON.stringify(court)},"PJ")`),...o});
  const fi=(id,genre,nom,o)=>({id,genre,nom,type:'',parent:'',vis:'rev',eye:{desc:true,sait:true},desc:'',sait:[],notes:'',par:'lorenzo',cree:now,modif:now,...o});
  return {'meta/schema':{v:2},
    'players/lorenzo':{id:'lorenzo',nom:'Lorenzo',role:'MJ',persos:['kerian']},
    'players/anne':{id:'anne',nom:'Anne',role:'Joueur',persos:['sloan']},
    'chars/kerian':ch('kerian','Kerian',{}),'chars/sloan':ch('sloan','Sloan',{situ:{poss:[{id:'sp1',nom:'Lavallière'}]}}),
    'meta/creatures':{list:[]},'meta/races':{byId:{}},
    'fiches/o1':fi('o1','objet','Aimant à esprits'),'fiches/o2':fi('o2','objet','Autopropulseur dorsal Vartsen Mk.3'),'fiches/o3':fi('o3','objet','Bague des Communards'),
    'fiches/o4':fi('o4','objet','Sceptre caché',{vis:'prep'}),
    'fiches/l1':fi('l1','lieu','Paris'),'fiches/l2':fi('l2','lieu',"Atelier d'Ewynn Vauthier",{parent:'l1'}),'fiches/l3':fi('l3','lieu','Avalon'),
    'fiches/g1':fi('g1','org','Les Communards'),
    'gains/all':{events:[]}};}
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
  await page.goto(base+'/index.html');await page.waitForFunction(()=>typeof S!=='undefined'&&S.schemaReady&&S.playersReady&&S.racesReady,null,{timeout:60000});await page.waitForTimeout(400);
  await page.evaluate(()=>{S.fichesReady=true;S.id&&(S.id.state='ok');S.view='team';render();});
  return {page,errs,ctx};}
const wait=(page,n)=>page.waitForTimeout(n||250);
const txt=page=>page.evaluate(()=>document.getElementById('app').innerText);
const sheet=page=>page.evaluate(()=>{const r=document.getElementById('sheetRoot');return r?r.innerText:'';});
const gest=(page,fid)=>page.evaluate(fid=>{S.fiTab='gest';navGo({t:'fiche',id:fid});S._force=true;render();return document.getElementById('app').innerText;},fid);
const fill=async(page,sel,v)=>{await page.fill(sel,String(v));await page.dispatchEvent(sel,'input');};

(async()=>{
  const srv=await serve(),base='http://127.0.0.1:'+srv.address().port;
  let browser;try{browser=await chromium.launch();}catch(e){browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});}
  const db=fakeDb(JSON.parse(JSON.stringify(DOCS)));
  const go=async(page,k,i)=>{await page.evaluate(([k,i])=>{navGo({t:'perso',id:'sloan'});S._force=true;render();},[k,i]);await wait(page);
    const sel=`[data-act="situEd"][data-k="${k}"]`+(i?`[data-i="${i}"]`:':not([data-i])');
    if(await page.$(sel))await page.click(sel);else await page.evaluate(([k,i])=>{const b=document.createElement('button');b.dataset.act='situEd';b.dataset.k=k;if(i)b.dataset.i=i;document.getElementById('app').appendChild(b);b.click();},[k,i]);await wait(page);};
  const res=page=>page.$$eval('#sfRes [data-act="sfPick"]',L=>L.map(b=>b.innerText.replace(/\s+/g,' ').trim()));
  const type=async(page,v)=>{await page.fill('#sfQ',v);await page.dispatchEvent('#sfQ','input');await wait(page,120);};
  try{
    console.log('1. Joueur : Possessions, catégorie Objets par défaut');
    {const {page,errs,ctx}=await open(browser,base,db,'anne');
      await go(page,'poss');
      ok(await page.$('#sheetRoot #sfQ')!==null&&await page.$('#sheetRoot #dk-f')===null&&await page.$('#sheetRoot #dk-nom')===null,'champ de recherche à la place du nom et de la liste');
      ok(await page.$eval('[data-act="sfSc"][data-v="objet"]',b=>b.getAttribute('aria-pressed'))==='true'&&await page.$('[data-act="sfSc"][data-v="lieu"]')!==null&&await page.$('[data-act="sfSc"][data-v="tout"]')!==null,'puces Objets (active), Lieux, Tout');
      let L=await res(page);ok(L.length===3&&L.every(x=>!/^Objet/.test(x))&&!L.some(x=>/Sceptre/.test(x)),'3 objets, sans étiquette, préparé absent');
      await type(page,'AUTOP');L=await res(page);ok(L.length===1&&/Autopropulseur/.test(L[0]),'« AUTOP » : majuscules ignorées');
      ok(/Pas dans la liste/i.test(await sheet(page)),'dernier recours affiché dès la saisie');
      await type(page,'ewynn');ok((await res(page)).length===0&&/Aucun objet ne correspond/.test(await sheet(page))&&await page.$('#sfRes [data-act="sfSc"][data-v="tout"]')!==null,'rien dans les objets : « Chercher dans Tout »');
      await page.click('#sfRes [data-act="sfSc"][data-v="tout"]');await wait(page);L=await res(page);ok(L.length===1&&/^Lieu Paris › Atelier d'Ewynn Vauthier$/.test(L[0])&&await page.$eval('#sfQ',i=>i.value)==='ewynn','Tout : lieu trouvé avec son étiquette, saisie gardée');
      await page.click('[data-act="sfSc"][data-v="lieu"]');await wait(page);await type(page,'');L=await res(page);ok(L.length===3&&L.includes('Avalon'),'puce Lieux : les 3 lieux');
      await page.click('[data-act="sfSc"][data-v="objet"]');await wait(page);await type(page,'aimant a');
      await page.click('#sfRes [data-act="sfPick"]');await wait(page);let s=await sheet(page);ok(/Aimant à esprits/.test(s)&&/Changer/.test(s)&&await page.$('#sfQ')===null,'fiche choisie : carte et « Changer »');
      await page.click('#sheetRoot [data-act="situSave"]');await wait(page,400);ok((db.get('fiches/o1').det||[]).some(x=>x.id==='sloan'),'enregistré : Sloan détenteur de l\'objet');
      await go(page,'poss');await type(page,'Canne-épée');await page.click('[data-act="sfMk"][data-g="objet"]');await wait(page);
      ok(/nouvelle fiche objet/.test(await sheet(page)),'création annoncée');await page.click('#sheetRoot [data-act="situSave"]');await wait(page,400);
      const nf=db.rows.filter(r=>r.coll==='fiches'&&r.data.nom==='Canne-épée').map(r=>r.data);ok(nf.length===1&&nf[0].genre==='objet'&&nf[0].vis==='rev'&&(nf[0].det||[]).some(x=>x.id==='sloan'),'fiche objet créée, révélée, Sloan détenteur');
      await go(page,'poss');await type(page,'Monocle');await page.click('[data-act="sfLibre"]');await wait(page);ok(/Monocle/.test(await sheet(page))&&/texte libre/.test(await sheet(page)),'texte libre choisi');
      await page.click('#sheetRoot [data-act="situSave"]');await wait(page,400);let P=db.get('chars/sloan').situ.poss;ok(P.some(e=>e.nom==='Monocle'&&!e.f),'ligne en texte enregistrée');
      ok(!db.rows.some(r=>r.coll==='fiches'&&r.data.nom==='Monocle'),'aucune fiche créée pour le texte libre');
      await go(page,'poss');await type(page,'Gibus');await page.click('#sheetRoot [data-act="situSave"]');await wait(page,400);P=db.get('chars/sloan').situ.poss;ok(P.some(e=>e.nom==='Gibus'&&!e.f),'saisie sans choix : texte, comme avant');
      await go(page,'poss','sp1');let t=await sheet(page);ok(/Lavallière/.test(t)&&/texte libre/.test(t),'ligne en texte existante : carte « texte libre »');
      await page.click('[data-act="sfClr"]');await wait(page);ok(await page.$eval('#sfQ',i=>i.value)==='Lavallière','« Changer » : recherche pré-remplie');
      await page.evaluate(()=>{S.dlg=null;render();});
      await go(page,'lieux');ok(await page.$('[data-act="sfSc"]')===null,'Résidence et lieux : pas de puces');L=await res(page);ok(L.length===3&&L.includes("Paris › Atelier d'Ewynn Vauthier")&&!L.some(x=>/Aimant/.test(x)),'seuls les lieux, avec leur chemin');
      await type(page,'Opéra');await page.click('[data-act="sfMk"][data-g="lieu"]');await wait(page);await page.click('#sheetRoot [data-act="situSave"]');await wait(page,400);
      const op=db.rows.find(r=>r.coll==='fiches'&&r.data.nom==='Opéra');ok(op&&op.data.genre==='lieu'&&db.get('chars/sloan').situ.lieux.some(e=>e.f===op.data.id&&e.nom==='Opéra'),'lieu créé et relié');
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs[0]:''));await ctx.close();}
    console.log('2. MJ');
    {const {page,errs,ctx}=await open(browser,base,db,'lorenzo');
      await go(page,'poss');ok((await res(page)).some(x=>/Sceptre caché/.test(x)),'MJ : objet préparé proposé (comme la liste précédente)');
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs[0]:''));await ctx.close();}
  }catch(e){fails++;console.log('  ✗ exception : '+(e&&e.stack||e));}
  await browser.close();srv.close();
  console.log(fails?`\n${fails} échec(s)`:'\nTout est vert');process.exit(fails?1:0);
})();
