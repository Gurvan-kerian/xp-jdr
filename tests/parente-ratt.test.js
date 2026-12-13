/* Parenté : liens en texte libre reliés à un PNJ (13/12/2026). Usage : node tests/parente-ratt.test.js — données inventées.
   Proposition à la création et au renommage d'un PNJ, « + Créer la fiche PNJ » dans la fenêtre du lien, « À traiter » (MJ), joueur, Visiteur. */
const fs=require('fs'),path=require('path'),http=require('http');
const {loadApp}=require('./harness.js');
let chromium;try{({chromium}=require('playwright'));}catch(e){({chromium}=require('/opt/npm-tools/node_modules/playwright'));}
const ROOT=path.join(__dirname,'..');
let fails=0;const ok=(c,m)=>{if(c)console.log('  ✓ '+m);else{fails++;console.log('  ✗ '+m);}};
const GEN=loadApp(ROOT,['config','engine','modele']);
const now='2026-12-01T09:00:00.000Z';
function demoDocs(){const ch=(id,court,o)=>({...GEN.run(`newChar(${JSON.stringify(id)},${JSON.stringify(court)},${JSON.stringify(court)},"PJ")`),...o});
  const pnj=(id,nom,o)=>({...GEN.run(`newChar(${JSON.stringify(id)},${JSON.stringify(nom)},${JSON.stringify(nom)},"PNJ")`),vis:'rev',...o});
  const EYE={fiche:true,por:true,car:true,cap:true,av:true,dv:true,pred:true,fut:true,sp:true,at:true,typ:true,pw:[true,true,true,true,true,true,true,true]};
  return {'meta/schema':{v:2},
    'players/lorenzo':{id:'lorenzo',nom:'Lorenzo',role:'MJ',persos:['kerian']},
    'players/anne':{id:'anne',nom:'Anne',role:'Joueur',persos:['sloan']},
    'chars/kerian':ch('kerian','Kerian',{race:'Elfe',genre:'m',parente:[{id:'pr-k1',l:'oncle',s:'b',nom:'Bran Fredon'}]}),
    'chars/sloan':ch('sloan','Sloan',{race:'Elfe',genre:'f',parente:[{id:'pr-s1',l:'parent',s:'b',nom:'Bran Frédon',note:'reconnue tard'},{id:'pr-s2',l:'oncle',s:'b',nom:'Mathilde'},{id:'pr-s3',l:'fratrie',s:'a',nom:'Ondine Mérel'},{id:'pr-s4',l:'parent',s:'b',nom:'Gaspard'}]}),
    'chars/vieux':pnj('vieux','Vieux Nom',{race:'Elfe',genre:'f'}),
    'chars/sec':pnj('sec','Comte Secret',{race:'Elfe',genre:'m',vis:'prep',parente:[{id:'pr-c1',l:'fratrie',s:'a',nom:'Bran Frédon'},{id:'pr-c2',l:'fratrie',s:'a',nom:'Gaspard'}]}),
    'gains/all':{events:[]},'meta/secrets':{list:[],props:[],lot:[]},
    'meta/pouvoirs':{byId:{}},'meta/capacites':{byId:{}},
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
async function open(browser,base,db,me,vp){const ctx=await browser.newContext({viewport:vp||{width:390,height:844}});const page=await ctx.newPage();const errs=[],dialogs=[];
  page.on('pageerror',e=>errs.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|service ?worker/i.test(m.text()))errs.push(m.text());});
  page.on('dialog',d=>{dialogs.push(d.message());d.dismiss().catch(()=>{});});
  await page.route('**/rest/v1/rpc/**',r=>db.handle(r));await page.route('**/functions/v1/notify',r=>r.fulfill({status:200,contentType:'application/json',body:'{"sent":0}'}));await page.route(/fonts\.(googleapis|gstatic)/,r=>r.fulfill({status:200,body:''}));
  await page.addInitScript(([me])=>{localStorage.setItem('xp.code','test');localStorage.setItem('xp.me',me);},[me]);
  await page.goto(base+'/index.html');await page.waitForFunction(()=>typeof S!=='undefined'&&S.schemaReady&&S.playersReady&&S.racesReady,null,{timeout:60000});await page.waitForTimeout(600);
  await page.evaluate(()=>{S.fichesReady=true;S.id&&(S.id.state='ok');S.view='home';render();});
  return {page,errs,ctx,dialogs};}
const E=(page,js,arg)=>page.evaluate(js,arg);
const go=(page,js)=>page.evaluate(js=>{S.dlg=null;eval(js);S._force=true;render();return document.getElementById('app').innerText;},js);
const plusTxt=page=>page.evaluate(()=>{S.dlg={kind:'menu'};render();const t=document.getElementById('sheetRoot').innerText;S.dlg=null;render();return t;});
const hasX=page=>page.evaluate(()=>{const sh=document.querySelector('#sheetRoot .sheet');return !!sh&&!!sh.querySelector('button.x,button.shx,[aria-label="Fermer"]');});



const txt=page=>E(page,()=>document.getElementById('app').innerText.replace(/\s+/g,' '));
const sheet=page=>E(page,()=>document.getElementById('sheetRoot').textContent.replace(/\s+/g,' '));
const clk=(page,sel)=>E(page,sel=>{const b=document.querySelector(sel);if(!b)return false;b.click();return true;},sel);
const setv=(page,k,v)=>E(page,([k,v])=>{const el=document.querySelector(`#sheetRoot [data-prt="${k}"]`);if(!el)return false;el.value=v;el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}));return true;},[k,v]);
const W=ms=>new Promise(r=>setTimeout(r,ms));
const prt=(id)=>db.get('chars/'+id).parente||[];
const pid=nom=>db.rows.find(r=>r.coll==='chars'&&r.data.nom===nom);
let db;
const newPnj=(page,nom)=>E(page,nom=>{S.dlg={kind:'pnNew',nom,race:'',rang:'Larbin',pj:'',vis:'rev',_k:'t'};const b=document.createElement('button');b.dataset.act='pnCreate';b.hidden=true;document.body.appendChild(b);b.click();b.remove();},nom);
(async()=>{
  const srv=await serve(),base='http://127.0.0.1:'+srv.address().port;
  let browser;try{browser=await chromium.launch();}catch(e){browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});}
  db=fakeDb(JSON.parse(JSON.stringify(DOCS)));
  try{
    console.log('1. MJ : création d\'un PNJ → proposition de relier les liens en texte');
    {const {page,errs,ctx}=await open(browser,base,db,'lorenzo');
      await newPnj(page,'Bran Frédon');await W(300);
      let sh=await sheet(page);
      ok(/Liens de parenté à relier/.test(sh)&&/Sloan — Fille de Bran Frédon/.test(sh),'fenêtre : Sloan — Fille de Bran Frédon');
      ok(/Kerian — Neveu de Bran Fredon/.test(sh),'nom sans accent reconnu (Kerian)');
      ok(/Comte Secret/.test(sh),'MJ : lien d\'un PNJ préparé proposé');
      const bran=pid('Bran Frédon');ok(!!bran,'PNJ créé');
      await E(page,()=>{const c=document.querySelector('#sheetRoot [data-prtr="pr-k1"]');c.checked=false;c.dispatchEvent(new Event('change',{bubbles:true}));});
      ok(await clk(page,'#sheetRoot [data-act=prtRattOk]'),'« Relier »');await W(300);
      const s1=prt('sloan').find(e=>e.id==='pr-s1');
      ok(s1&&s1.c===bran.id&&s1.note==='reconnue tard'&&prt('sloan').length===4,'Sloan : lien existant relié (note gardée, pas de doublon)');
      ok(!(prt('kerian')[0].c),'Kerian décoché : resté en texte');
      ok(!(db.get('chars/'+bran.id).parente||[]).length,'rien ajouté sur Bran');
      ok(await E(page,()=>!S.dlg),'fenêtre fermée');
      let t=await go(page,`navGo({t:'perso',id:'sloan'});S.shTab='situ'`);t=await txt(page);
      ok(await E(page,id=>[...document.querySelectorAll('#app .prtr')].some(r=>/Fille de Bran Frédon/.test(r.innerText)&&r.querySelector('[data-act=lnk],a,.lnk')),bran.id),'Sloan : « Fille de Bran Frédon » en lien');
      t=await go(page,`navGo({t:'perso',id:'${bran.id}'})`);t=await txt(page);ok(/Parent de Sloan/.test(t),'Bran (genre non renseigné) : « Parent de Sloan »');
      console.log('   « À traiter » (MJ)');
      const L=await E(page,()=>fi6RattCands().filter(r=>r.k==='prt').map(r=>r.key));
      ok(L.includes('kerian|prt|pr-k1'),'lien de Kerian proposé au rattachement par nom');
      t=await go(page,"S.view='todo';S.atF='sess'");t=await txt(page);
      ok(/Neveu de Bran Fredon → Bran Frédon \(PNJ\)/.test(t),'ligne « Kerian · Neveu de Bran Fredon → Bran Frédon (PNJ) »');
      ok(await clk(page,'#app [data-act=fi6RtOk][data-k="kerian|prt|pr-k1"]'),'« Rattacher »');await W(300);
      ok(prt('kerian')[0].c===bran.id,'Kerian relié');
      console.log('2. MJ : « + Créer la fiche PNJ » dans la fenêtre du lien');
      await go(page,"navGo({t:'perso',id:'kerian'});S.shTab='situ'");
      ok(await clk(page,'#app [data-act=prtEd][data-c=kerian]:not([data-i])'),'« + Lien de parenté »');await W(150);
      ok(await E(page,()=>{const b=document.querySelector('#sheetRoot [data-act=prtNew]');return b&&b.disabled;}),'bouton présent, désactivé sans lien ni nom');
      await setv(page,'v','fratrie|a');await setv(page,'nom','Ondine Mérel');await W(100);
      ok(await E(page,()=>!document.querySelector('#sheetRoot [data-act=prtNew]').disabled),'bouton actif');
      ok(await clk(page,'#sheetRoot [data-act=prtNew]'),'clic');await W(400);
      const on=pid('Ondine Mérel');ok(!!on&&on.data.type==='PNJ'&&on.data.vis==='rev','PNJ « Ondine Mérel » créé');
      ok(prt('kerian').some(e=>e.c===(on&&on.id)&&e.l==='fratrie'),'lien enregistré vers le PNJ');
      sh=await sheet(page);ok(/Sloan — .*Ondine Mérel/.test(sh)&&!/Kerian/.test(sh),'puis proposition pour le texte « Ondine Mérel » de Sloan');
      await clk(page,'#sheetRoot [data-act=prtRattOk]');await W(300);
      ok(prt('sloan').find(e=>e.id==='pr-s3').c===on.id,'Sloan reliée à Ondine');
      console.log('   crayon d\'un lien existant en texte');
      await E(page,()=>{const c=clone(S.chars.kerian);c.parente=[...(c.parente||[]),{id:'pr-k9',l:'parent',s:'b',nom:'Hugo Lame'}];saveChar(c);});await W(200);
      await go(page,"navGo({t:'perso',id:'kerian'});S.shTab='situ'");
      ok(await clk(page,'#app [data-act=prtEd][data-c=kerian][data-i="pr-k9"]'),'crayon');await W(150);
      ok(await E(page,()=>!document.querySelector('#sheetRoot [data-act=prtNew]').disabled),'bouton actif d\'emblée');
      await clk(page,'#sheetRoot [data-act=prtNew]');await W(400);
      const hu=pid('Hugo Lame');const k9=prt('kerian').filter(e=>e.nom==='Hugo Lame');
      ok(hu&&k9.length===1&&k9[0].id==='pr-k9'&&k9[0].c===hu.id,'même lien relié, pas de doublon');
      console.log('3. MJ : PNJ renommé');
      await go(page,"S.dlg={kind:'pc',id:'vieux'}");await W(150);
      await E(page,()=>{const i=document.querySelector('#sheetRoot [data-cf=court]');i.value='Mathilde';i.dispatchEvent(new Event('change',{bubbles:true}));});await W(300);
      sh=await sheet(page);ok(/Liens de parenté à relier/.test(sh)&&/Sloan — Nièce de Mathilde/.test(sh),'proposition : Sloan — Nièce de Mathilde');
      ok(await clk(page,'#sheetRoot [data-act=prtRattNo]'),'« Plus tard »');await W(200);
      ok(await E(page,()=>S.dlg&&S.dlg.kind==='pc'),'retour à la fenêtre d\'identité');
      ok(!prt('sloan').find(e=>e.id==='pr-s2').c,'rien relié');
      ok(await E(page,()=>fi6RattCands().some(r=>r.key==='sloan|prt|pr-s2')),'reste dans « À traiter »');
      await E(page,()=>{const i=document.querySelector('#sheetRoot [data-cf=surnom]');i.value='Mathilde';i.dispatchEvent(new Event('change',{bubbles:true}));});await W(300);
      ok(await E(page,()=>S.dlg&&S.dlg.kind==='pc'),'surnom modifié : pas de fenêtre (nom court et nom complet seulement)');
      ok(errs.length===0,'aucune erreur'+(errs.length?' : '+errs.join(' | '):''));await ctx.close();}
    console.log('4. Joueur : liens qu\'il voit et peut modifier');
    {const {page,errs,ctx}=await open(browser,base,db,'anne');
      await go(page,"navGo({t:'perso',id:'sloan'});S.shTab='situ'");
      await newPnj(page,'Gaspard');await W(300);
      const sh=await sheet(page);ok(/Sloan — Fille de Gaspard/.test(sh)&&!/Comte Secret/.test(sh),'PNJ préparé absent de la proposition');
      await clk(page,'#sheetRoot [data-act=prtRattOk]');await W(300);
      const g=pid('Gaspard');ok(prt('sloan').find(e=>e.id==='pr-s4').c===g.id,'Sloan reliée');
      ok(!db.get('chars/sec').parente.find(e=>e.id==='pr-c2').c,'lien du PNJ préparé intact');
      const L=await E(page,()=>typeof fi6RattView==='function'?fi6RattView():'');ok(L==='','« À traiter » : rattachement réservé au MJ');
      ok(errs.length===0,'aucune erreur'+(errs.length?' : '+errs.join(' | '):''));await ctx.close();}
    console.log('5. Visiteur');
    {const {page,errs,ctx}=await open(browser,base,db,'anne');
      await page.evaluate(()=>{S.visit=true;});await go(page,"navGo({t:'perso',id:'sloan'});S.shTab='situ'");
      ok(await E(page,()=>!document.querySelector('#app [data-act=prtEd]')),'ni crayon ni ajout');
      ok(await E(page,()=>prtRattOpen(S.chars.vieux)===false||!S.visit),'pas de proposition');
      ok(errs.length===0,'aucune erreur');await ctx.close();}
  }catch(e){fails++;console.log('ERREUR',e&&e.stack||e);}
  await browser.close();srv.close();
  console.log(fails?`\n${fails} échec(s)`:'\nTout est vert');process.exit(fails?1:0);})();
