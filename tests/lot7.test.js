/* Lot 7 (30/11/2026) : spécialité offerte (création seulement), langues, familiers. Usage : node tests/lot7.test.js — données inventées. */
const fs=require('fs'),path=require('path'),http=require('http');
const {loadApp}=require('./harness.js');
let chromium;try{({chromium}=require('playwright'));}catch(e){({chromium}=require('/opt/npm-tools/node_modules/playwright'));}
const ROOT=path.join(__dirname,'..');
let fails=0;const ok=(c,m)=>{if(c)console.log('  ✓ '+m);else{fails++;console.log('  ✗ '+m);}};
const GEN=loadApp(ROOT,['config','engine','modele']);
const now='2026-11-30T09:00:00.000Z';
function demoDocs(){const ch=(id,court,o)=>({...GEN.run(`newChar(${JSON.stringify(id)},${JSON.stringify(court)},${JSON.stringify(court)},"PJ")`),...o});
  const fi=(id,genre,nom,o)=>({id,genre,nom,type:'',parent:'',vis:'rev',eye:{desc:true,sait:true,pers:true},desc:'',sait:[],notes:'',par:'lorenzo',cree:now,modif:now,...o});
  const k=ch('kerian','Kerian',{});k.specs=[{nom:'Archéologie',cible:'comp:Culture'},{nom:'Langue : Celte',cible:'comp:Culture'},{nom:'Hieroglyphe',cible:'comp:Culture'}];k.spec={cur:4};
  k.achats=[{id:'a-pl',date:'2026-11-29',label:'PP Erudit - 1 - 1 langue ancienne au choix : Hiéroglyphes (égyptien ancien) · création',cout:0,key:'pp:Erudit',pp:1,crea:true,ppel:{id:'pp-48',prof:'Erudit',rub:'L',nom:'1 langue ancienne au choix',opt:'',prec:'Hiéroglyphes (égyptien ancien)'}},
    {id:'a-fam',date:'2026-11-29',label:'PP Aventurier - 1 - animal dressé (familier) : Griffe-éclair (faucon) · création',cout:0,key:'pp:Aventurier',pp:1,crea:true,ppel:{id:'pp-41',prof:'Aventurier',rub:'E',nom:'animal dressé (familier)',opt:'',prec:'Griffe-éclair (faucon)'}},
    {id:'a-att',date:'2026-11-29',label:'PP Aventurier - 1 - attelage · création',cout:0,key:'pp:Aventurier',pp:1,crea:true,ppel:{id:'pp-40',prof:'Aventurier',rub:'E',nom:'attelage',opt:''}}];
  return {'meta/schema':{v:2},
    'players/lorenzo':{id:'lorenzo',nom:'Lorenzo',role:'MJ',persos:['kerian']},
    'players/anne':{id:'anne',nom:'Anne',role:'Joueur',persos:[]},
    'chars/kerian':k,'meta/creatures':{list:[]},'meta/races':{byId:{}},
    'fiches/f-manoir':fi('f-manoir','lieu','Manoir de la Ronce',{type:'Bâtiment'}),
    'fiches/f-chien':fi('f-chien','bete','Chien',{}),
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
  try{
    console.log('1. Spécialité offerte : création seulement');
    {const {page,errs,ctx}=await open(browser,base,db,'lorenzo');
      const r=await page.evaluate(()=>{const e=ppEls()['pp-13'];const mk=(spec,specK)=>({id:'br-t',kind:'pj',par:'lorenzo',d:{ident:{court:'Essai'},maj:'Aventurier',min:'Erudit',pp:[{el:'pp-13',prof:'Aventurier',rub:'A',nom:e.nom,opt:'p',cost:2,fort:3,spec,specK}]}});
        const s1=specsOf(crBuild(mk('Pistage','comp:Survie'),{id:'t1'}).c).find(x=>x.offert),s2=specsOf(crBuild(mk('',''),{id:'t2'}).c).find(x=>x.offert),s3=specsOf(crBuild(mk('Chasse',undefined),{id:'t3'}).c).find(x=>x.offert);
        const D={pp:[]};cwCartApply(D,[{id:'pp-13',opt:'p'}],S.chars.kerian,'Aventurier');
        return {s1,s2:s2||null,s3,cart:D.pp[0],x:ppCartX('pp-13',e,'p','Aventurier')};});
      ok(r.s1&&r.s1.nom==='Pistage'&&r.s1.cible==='comp:Survie','spécialité modifiée créée sous la compétence choisie');
      ok(!r.s2,'spécialité vide : rien de créé');ok(r.s3&&r.s3.cible==='comp:Survie','compétence déduite du nom si absente');
      ok(r.cart.spec==='Chasse'&&r.cart.specK==='comp:Survie','panier de l\'assistant : pré-rempli par le catalogue');
      ok(r.x.spec===undefined,'en jeu : pas de spécialité offerte sur l\'achat');
      const h=await page.evaluate(()=>{const b={id:'br-t',kind:'pj',par:'lorenzo',etape:7,d:{ident:{court:'Essai'},maj:'Aventurier',min:'Erudit',pp:[{el:'pp-13',prof:'Aventurier',rub:'A',nom:'chasseur (profession)',opt:'p',cost:2,fort:3,spec:'Chasse',specK:'comp:Survie'}]}};S.brouillons={'br-t':b};cwGoTo('br-t',7);S._force=true;render();return document.getElementById('app').innerHTML;});
      ok(/Spécialité offerte/.test(h)&&/data-cwf="pp\.0\.specK"/.test(h)&&/value="Chasse"/.test(h),'assistant : champ compétence + nom');
      ok(!/spécialité Chasse offerte/.test(h),'assistant : mention retirée de la ligne');
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs[0]:''));await ctx.close();}
    console.log('2. Langues');
    {const {page,errs,ctx}=await open(browser,base,db,'lorenzo');
      let t=await page.evaluate(()=>{navGo({t:'perso',id:'kerian'});S.shTab='prog';S.specOpen={'kerian|comp:Culture':true};S.shFold={'pr-Erudit':false};S._force=true;render();return document.querySelector('[data-key="comp:Culture"]').closest('.rbb, .pblk, section').innerText;});
      ok(/Nouvelle langue/.test(t)&&!/Langue : Celte/.test(t)&&!/Hieroglyphe/.test(t)&&/Archéologie/.test(t),'Progrès : une ligne « Nouvelle langue », langues masquées');
      await page.click('[data-act="spLangOpen"]');await wait(page);await fill(page,'input[data-spo="comp:Culture#L"]','Russe');await page.click('[data-act="spBuyL"]');await wait(page,400);
      ok(db.get('chars/kerian').specs.some(x=>x.nom==='Langue : Russe'&&x.cible==='comp:Culture'),'achat : « Langue : Russe »');
      t=await page.evaluate(()=>{S.shTab='fiche';S._force=true;render();return document.getElementById('app').innerText;});
      const L=await page.evaluate(()=>langsOf(S.chars.kerian));
      ok(L.join('|')==='Français|Celte|Hiéroglyphes (égyptien ancien)|Russe','bloc Langues : '+L.join(', '));
      ok(/Culture\s*3?\s*\n?\s*Archéologie/.test(t)||/Archéologie/.test(t),'Fiche : Culture garde ses spécialités');
      ok(!/Archéologie, Langue/.test(t),'Fiche : Culture sans les langues');
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs[0]:''));await ctx.close();}
    console.log('3. Familiers');
    {const {page,errs,ctx}=await open(browser,base,db,'anne');
      let t=await page.evaluate(()=>{navGo({t:'perso',id:'kerian'});S.shTab='situ';S._force=true;render();return document.getElementById('app').innerText;});
      ok(/FAMILIERS|Familiers/.test(t)&&/Griffe-éclair \(faucon\)/.test(t)&&/à compléter/.test(t),'achat non relié : ligne provisoire');
      ok(!/animal dressé/.test(t)&&/attelage/.test(t),'achat « animal dressé » hors possessions');
      await page.click('[data-act="fmEd"][data-a="a-fam"]');await wait(page);
      await fill(page,'#fmNm','Griffe-éclair');await fill(page,'#sheetRoot [data-fm="esp"]','faucon');await page.click('#sheetRoot [data-act="fmOk"]');await wait(page,400);
      let f=db.get('chars/kerian').fam;ok(f&&f.length===1&&f[0].nom==='Griffe-éclair'&&f[0].esp==='faucon'&&f[0].ach==='a-fam','familier relié à l\'achat');
      t=await page.evaluate(()=>document.getElementById('app').innerText);ok(/Griffe-éclair\s*\n?\s*faucon/.test(t)&&!/à compléter/.test(t),'ligne : nom et espèce');
      await page.evaluate(()=>{navGo({t:'fiche',id:'f-manoir'});S._force=true;render();});await wait(page);
      await page.evaluate(()=>fmAct('fmEd',{o:'f',oid:'f-manoir'}));await wait(page);
      await fill(page,'#fmNm','Norok, Grim et Volk');await page.selectOption('#fmBe','f-chien');await page.dispatchEvent('#fmBe','change');await wait(page,200);await fill(page,'#fmN','3');await page.click('#sheetRoot [data-act="fmOk"]');await wait(page,400);
      f=db.get('fiches/f-manoir').fam;ok(f&&f[0].nom==='Norok, Grim et Volk'&&f[0].bete==='f-chien'&&f[0].n===3,'familier rattaché au lieu (Bestiaire, 3)');
      t=await page.evaluate(()=>{S._force=true;render();return document.getElementById('app').innerText;});ok(/Norok, Grim et Volk/.test(t)&&/3 Chiens|3 chiens/i.test(t),'fiche de lieu : bloc Familiers');
      const sr=await page.evaluate(()=>srRun('Norok').T.length+srRun('Griffe').T.length);ok(sr>=2,'recherche globale : noms des familiers');
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs[0]:''));await ctx.close();}
  }catch(e){fails++;console.log('  ✗ exception : '+e.message);}
  finally{await browser.close();srv.close();}
  console.log(fails?`\n${fails} échec(s)`:'\nTout est vert.');process.exit(fails?1:0);})();
