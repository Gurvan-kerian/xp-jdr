/* Paramètres › Notifications (20/12/2026).
   Usage : node tests/notifs-params.test.js — sans navigateur pour la fonction (esbuild via npx), avec navigateur pour la page.
   1. NT_DEF identique dans js/notifs.js et notify-index.ts.
   2. Fonction notify exécutée en entier (web-push et base simulés) : textes d'origine inchangés pour chaque type, texte modifié
      avec ses champs, type coupé = rien d'envoyé, texte d'annulation de l'évolution.
   3. Page (navigateur) : 14 types groupés, interrupteur, édition, champ inséré, aperçu, enregistrement de l'écart seul, rétablir,
      lecture seule pour un joueur. */
const fs=require('fs'),path=require('path'),http=require('http'),{execSync}=require('child_process');
const ROOT=path.join(__dirname,'..');
let fails=0;const ok=(c,m)=>{if(c)console.log('  ✓ '+m);else{fails++;console.log('  ✗ '+m);}};
const TS=fs.readFileSync(path.join(ROOT,'notify-index.ts'),'utf8'),JS=fs.readFileSync(path.join(ROOT,'js','notifs.js'),'utf8');
const TYPES={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.json':'application/json','.jpg':'image/jpeg'};
function serve(){return new Promise(res=>{const s=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);const f=path.join(ROOT,u==='/'?'index.html':u);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
  s.listen(0,()=>res(s));});}
function fakeDb(docs){const rows=Object.entries(docs).map(([k,data])=>{const [coll,id]=k.split('/');return {coll,id,data};}),imgs={};
  const J=(route,b)=>route.fulfill({status:200,contentType:'application/json',body:b===undefined?'':JSON.stringify(b)});
  return {rows,imgs,get:k=>{const [c,i]=k.split('/');const x=rows.find(r=>r.coll===c&&r.id===i);return x&&x.data;},async handle(route){const fn=route.request().url().split('/rpc/')[1];const a=JSON.parse(route.request().postData()||'{}');
    if(fn==='xp_list')return J(route,rows);
    if(fn==='xp_since')return J(route,{rows:[],del:[],now:new Date().toISOString()});
    if(fn==='xp_set'){const i=rows.findIndex(x=>x.coll===a.p_coll&&x.id===a.p_id);const r={coll:a.p_coll,id:a.p_id,data:a.p_data};if(i>=0)rows[i]=r;else rows.push(r);return J(route);}
    if(fn==='xp_delete'){const i=rows.findIndex(x=>x.coll===a.p_coll&&x.id===a.p_id);if(i>=0)rows.splice(i,1);return J(route);}
    if(fn==='xp_portraits')return J(route,rows.filter(r=>r.coll==='portraits'));
    if(fn==='xp_img_set'){imgs[a.p_id]=a.p_data;return J(route);}
    if(fn==='xp_img_get')return J(route,imgs[a.p_id]||null);
    if(/^xp_img/.test(fn))return J(route,null);
    return route.fulfill({status:404,body:'absent'});}};}
async function open(browser,base,db,me,vp){const ctx=await browser.newContext({viewport:vp||{width:420,height:900},hasTouch:true});const page=await ctx.newPage();const errs=[];
  page.on('pageerror',e=>errs.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|service ?worker/i.test(m.text()))errs.push(m.text());});
  await page.route('**/rest/v1/rpc/**',r=>db.handle(r));await page.route('**/functions/v1/notify',r=>r.fulfill({status:200,contentType:'application/json',body:'{"sent":0}'}));await page.route(/fonts\.(googleapis|gstatic)/,r=>r.fulfill({status:200,body:''}));
  await page.addInitScript(([me])=>{localStorage.setItem('xp.code','test');localStorage.setItem('xp.me',me);},[me]);
  await page.goto(base+'/index.html');await page.waitForFunction(()=>typeof S!=='undefined'&&S.schemaReady&&S.playersReady&&S.racesReady&&S.fichesReady!==undefined);await page.waitForTimeout(300);
  await page.evaluate(()=>{S.fichesReady=true;S.id&&(S.id.state='ok');S.view='team';render();});
  return {page,errs,ctx};}
const blk=s=>s.slice(s.indexOf('// [NT_DEF:début]'),s.indexOf('// [NT_DEF:fin]'));
console.log('1. Définitions');
ok(blk(TS)===blk(JS)&&blk(JS).length>500,'NT_DEF identique dans l\'appli et dans notify');
const NT=new Function(blk(JS)+';return NT_DEF;')();ok(NT.length===14,'14 types');

/* 2. Fonction notify complète */
const src=TS.replace(/^import webpush from .*$/m,'const webpush={setVapidDetails(){},async sendNotification(s,m){globalThis.__sent.push({to:s.endpoint,...JSON.parse(m)});}};');
const out=execSync('npx -y esbuild --loader=ts --format=cjs',{input:src,cwd:ROOT,stdio:['pipe','pipe','ignore']}).toString();
let ROWS=[];
globalThis.Deno={serve:h=>{globalThis.__h=h;},env:{get:()=>'k'}};
globalThis.fetch=async(url,o)=>{const fn=String(url).split('/rpc/')[1];return {ok:true,text:async()=>fn==='xp_list'?JSON.stringify(ROWS):'null'};};
new Function(out)();
const call=async p=>{globalThis.__sent=[];const r=await __h(new Request('http://x/',{method:'POST',body:JSON.stringify({code:'c',...p})}));return {r:await r.json(),sent:globalThis.__sent};};
const pl=(id,role,persos,o)=>({coll:'players',id,data:{id,nom:id[0].toUpperCase()+id.slice(1),role,persos:persos||[],push:[{endpoint:'ep-'+id}],...o}});
const base=()=>[pl('lorenzo','MJ'),pl('joe','Joueur',['kerian']),pl('anne','Joueur',['sloan']),
  {coll:'meta',id:'planning',data:{dates:[{id:'d1',date:'2027-01-09',sl:'S',by:'joe',type:'scénario',status:'valid'}]}},
  {coll:'meta',id:'secrets',data:{props:[{id:'p1',n:3,k:'indice',by:'anne'}]}},
  {coll:'journaux',id:'j1',data:{genre:'quete',type:'groupe',nom:'La clé',perso:'kerian',parts:['kerian','sloan'],ent:[{id:'e1',by:'joe'}]}},
  {coll:'fiches',id:'ev',data:{genre:'evenement',nom:'Poudre aux yeux'}},{coll:'fiches',id:'s1',data:{genre:'scene',ev:'ev',nom:'Le bal',pj:['kerian']}},
  {coll:'chars',id:'kerian',data:{id:'kerian',type:'PJ',court:'Kerian',achats:[{id:'a1',date:'2026-12-20',label:'Druidisme 3',key:'art:dru',from:2,to:3,cout:9}]}},
  {coll:'chars',id:'vide',data:{id:'vide',type:'PJ',court:'Vide',achats:[]}}];
(async()=>{
  console.log('2. Fonction notify');
  ROWS=base();
  const B=async p=>{const x=await call(p);const m=x.sent[0]||{};return {n:x.sent.length,t:m.title,b:m.body,m,r:x.r,to:x.sent.map(s=>s.to).sort().join()};};
  let x=await B({kind:'prop',dateId:'d1',from:'joe'});ok(x.t==='Nouvelle date proposée'&&x.b==='Joe propose samedi 9 janvier, soirée (scénario). Tu viens ?','prop : texte d\'origine — '+x.b);
  x=await B({kind:'valid',dateId:'d1',from:'joe'});ok(x.t==='Date validée'&&x.b==='Partie le samedi 9 janvier, soirée (scénario).','valid');
  x=await B({kind:'refus',dateId:'d1',from:'lorenzo'});ok(x.b==="Le Docte n'est pas disponible le samedi 9 janvier, soirée : la date proposée est écartée.",'refus');
  x=await B({kind:'secRev',lot:[{n:2},{n:5},{n:5}],xp:6,from:'lorenzo'});ok(x.t==='Révélations sur les secrets'&&x.b==='3 découvertes révélées : Secret II, Secret V. La table gagne 6 XP de groupe.','lot — '+x.b);
  x=await B({kind:'secRev',lot:[{n:1}],from:'lorenzo'});ok(x.t==='Découverte révélée'&&x.b==='Une découverte révélée : Secret I.','lot d\'une découverte, sans XP');
  x=await B({kind:'secProp',propId:'p1',from:'anne'});ok(x.b==='Anne propose un indice pour le Secret III'&&x.to==='ep-lorenzo','proposition');
  x=await B({kind:'secRej',propId:'p1',from:'lorenzo'});ok(x.b==="Le MJ a rejeté ta proposition d'indice pour le Secret III"&&x.to==='ep-anne','rejet');
  x=await B({kind:'secRev',propId:'p1',xp:2,from:'lorenzo'});ok(x.b==='Un indice du Secret III a été révélé grâce à une proposition de Anne. La table gagne 2 XP de groupe.','acceptée');
  x=await B({kind:'jrEnt',jId:'j1',eId:'e1',from:'joe'});ok(x.t==='Nouvelle entrée'&&x.b==='Joe a ajouté une entrée à la quête La clé','carnet');
  x=await B({kind:'scene',sId:'s1',from:'lorenzo'});ok(x.b==='Le Docte a ajouté « Le bal » à Poudre aux yeux'&&x.to==='ep-joe','scène');
  x=await B({kind:'evo',cId:'kerian',day:'2026-12-20',from:'joe'});ok(x.t==='Évolution de Kerian'&&x.b==='Joe a fait évoluer Kerian : Druidisme 2 → 3'&&x.m.renotify===true,'évolution');
  x=await B({kind:'evo',cId:'vide',day:'2026-12-20',from:'joe',silent:true});ok(x.b==='Vide : évolution annulée'&&x.m.silent===true,'évolution annulée');
  ROWS=base().concat([{coll:'meta',id:'notifs',data:{t:{evo:{title:'[PJ] progresse',body:'[Auteur] → [PJ] : [Évolutions] [Inconnu]',body2:'Rien pour [PJ]'},valid:{off:true}}}}]);
  x=await B({kind:'evo',cId:'kerian',day:'2026-12-20',from:'joe'});ok(x.t==='Kerian progresse'&&x.b==='Joe → Kerian : Druidisme 2 → 3 [Inconnu]','texte modifié : champs remplis, champ inconnu laissé tel quel');
  x=await B({kind:'evo',cId:'vide',day:'2026-12-20',from:'joe',silent:true});ok(x.b==='Rien pour Vide','texte d\'annulation modifié');
  x=await B({kind:'valid',dateId:'d1',from:'joe'});ok(x.n===0&&/coupé/.test(x.r.info||''),'type coupé : rien d\'envoyé');
  x=await B({kind:'prop',dateId:'d1',from:'joe'});ok(x.n===2,'les autres types continuent');

  console.log('3. Page');
  const {loadApp}=require('./harness.js');let chromium;try{({chromium}=require('playwright'));}catch(e){({chromium}=require('/opt/npm-tools/node_modules/playwright'));}
  const GEN=loadApp(ROOT,['config','engine','modele','migrations']);
  const DOCS={'meta/schema':{v:GEN.run('SCHEMA_V')},'players/lorenzo':{id:'lorenzo',nom:'Lorenzo',role:'MJ',persos:[]},'players/anne':{id:'anne',nom:'Anne',role:'Joueur',persos:[]}};
  const srv=await serve(),base2='http://127.0.0.1:'+srv.address().port;
  let browser;try{browser=await chromium.launch();}catch(e){browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});}
  const db=fakeDb(JSON.parse(JSON.stringify(DOCS)));
  const W=()=>db.get('meta/notifs')||{t:{}};const wt=ms=>new Promise(r=>setTimeout(r,ms||400));
  try{
    let {page,errs,ctx}=await open(browser,base2,db,'lorenzo');
    const go=async()=>{await page.evaluate(()=>{S.view='params';S.ptab='notifs';S._force=true;render();});await page.waitForTimeout(150);return page.evaluate(()=>document.querySelector('#app').innerText);};
    const ck=async sel=>{await page.evaluate(s=>{const b=document.querySelector(s);if(!b)throw new Error('absent : '+s);b.click();},sel);await wt();};
    let t=await go();
    ok(/Planning/i.test(t)&&/Secrets/i.test(t)&&/Carnets et Chronique/i.test(t)&&/Personnages/i.test(t)&&/Évolution d'un PJ/.test(t)&&/Propositions de découverte/.test(t),'groupes et types');
    ok(await page.evaluate(()=>document.querySelectorAll('[data-act=ntTog]').length===8&&document.querySelectorAll('[data-act=ntTogG]').length===2),'8 lignes + 2 groupes de 3 (propositions, scènes à embranchements)');
    await ck('[data-act=ntTog][data-k=valid]');ok(W().t.valid&&W().t.valid.off===true,'interrupteur : type coupé et enregistré (meta/notifs)');
    await ck('[data-act=ntTog][data-k=valid]');ok(!W().t.valid,'remis : plus d\'écart gardé');
    await ck('[data-act=ntTogG]');ok(['secProp','secRej','secAcc'].every(k=>W().t[k]&&W().t[k].off),'groupe : les 3 coupés d\'un geste');
    await ck('[data-act=ntTogG]');
    await ck('[data-act=ntEd][data-k=evo]');
    ok(await page.evaluate(()=>!!document.getElementById('nt-body2')&&/Joe a fait évoluer Kerian : Druidisme 2 → 3/.test(document.getElementById('ntPv').innerText)),'éditeur : 3 textes, aperçu avec exemples');
    await page.fill('#nt-body','');await page.type('#nt-body','Progrès de ');await ck('[data-act=ntIns][data-f="PJ"]');
    ok(await page.evaluate(()=>document.getElementById('nt-body').value==='Progrès de [PJ]'&&/Progrès de Kerian/.test(document.getElementById('ntPv').innerText)),'champ inséré au curseur, aperçu à jour');
    if(process.env.SHOTS)await page.screenshot({path:path.join(process.env.SHOTS,'notifs.png'),fullPage:true});
    await ck('[data-act=ntSave]');
    ok((()=>{const o=W().t.evo||{};return o.body==='Progrès de [PJ]'&&o.title===undefined&&o.body2===undefined;})(),'enregistré : seul l\'écart est gardé');
    t=await go();ok(/modifié/.test(t),'repère « modifié »');
    await ck('[data-act=ntEd][data-k=evo]');await ck('[data-act=ntReset]');await ck('[data-act=ntSave]');
    ok(!W().t.evo,'rétablir le texte d\'origine');
    await page.evaluate(()=>{S.ptab='';S._force=true;render();});ok(/Notifications/.test(await page.evaluate(()=>document.querySelector('#app').innerText)),'entrée dans l\'accueil des Paramètres');
    ok(errs.length===0,'aucune erreur'+(errs.length?' : '+errs.join(' | '):''));await ctx.close();
    ({page,errs,ctx}=await open(browser,base2,db,'anne'));
    await page.evaluate(()=>{S.view='params';S.ptab='notifs';S._force=true;render();});await page.waitForTimeout(150);
    ok(await page.evaluate(()=>{const B=[...document.querySelectorAll('[data-act=ntTog]')];return B.every(b=>b.disabled);}),'joueur : aucune action possible (Paramètres réservés au MJ et à la gestion)');
    await ctx.close();
  }catch(e){fails++;console.log('  ✗ '+e.message);}
  await browser.close();srv.close();
  console.log(fails?`\n${fails} échec(s)`:'\nTout est vert');process.exit(fails?1:0);})();
