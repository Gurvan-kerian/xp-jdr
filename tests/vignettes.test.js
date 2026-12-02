/* Lot « egress » (02/12/2026) : vignettes gardées en IndexedDB, appel différentiel xp_portraits_since, repli, rechargement complet horaire. Usage : node tests/vignettes.test.js — données inventées. */
const fs=require('fs'),path=require('path'),http=require('http');
const {loadApp}=require('./harness.js');
let chromium;try{({chromium}=require('playwright'));}catch(e){({chromium}=require('/opt/npm-tools/node_modules/playwright'));}
const ROOT=path.join(__dirname,'..');
let fails=0;const ok=(c,m)=>{if(c)console.log('  ✓ '+m);else{fails++;console.log('  ✗ '+m);}};
const GEN=loadApp(ROOT,['config','engine','modele']);
const now='2026-12-01T09:00:00.000Z';
const cnt={full:0,since:0},flags={no404:true};
function demoDocs(){const ch=(id,court,o)=>({...GEN.run(`newChar(${JSON.stringify(id)},${JSON.stringify(court)},${JSON.stringify(court)},"PJ")`),...o});
  const pnj=(id,nom,o)=>({...GEN.run(`newChar(${JSON.stringify(id)},${JSON.stringify(nom)},${JSON.stringify(nom)},"PNJ")`),vis:'rev',...o});
  const fi=(id,genre,nom,o)=>({id,genre,nom,type:'',parent:'',vis:'rev',eye:{desc:true,sait:true},desc:'',sait:[],notes:'',par:'lorenzo',cree:now,modif:now,...o});
  const EYE={fiche:true,por:true,car:true,cap:true,av:true,dv:true,pred:true,fut:true,sp:true,at:true,typ:true,pw:[true,true,true,true,true,true,true,true]};
  return {'meta/schema':{v:2},
    'players/lorenzo':{id:'lorenzo',nom:'Lorenzo',role:'MJ',persos:['kerian']},
    'players/gerard':{id:'gerard',nom:'Gérard',role:'Joueur',gestion:true,persos:[]},
    'players/anne':{id:'anne',nom:'Anne',role:'Joueur',persos:['sloan']},
    'chars/kerian':ch('kerian','Kerian',{race:'Elfe'}),
    'chars/sloan':ch('sloan','Sloan',{race:'Elfe'}),
    'chars/wag':pnj('wag','Henriette Loubet',{race:'Humain',rang:'Pointure'}),
    'chars/bob':pnj('bob','Bob Terminus',{race:'Elfe',rang:'Larbin'}),
    'chars/ism':pnj('ism','Ismaël',{race:'Humain',pj:'kerian'}),
    'fiches/paris':fi('paris','lieu','Paris',{type:'Ville'}),
    'fiches/cave':fi('cave','lieu','Cave secrète',{vis:'prep'}),
    'fiches/bague':fi('bague','objet','Bague des Communards',{type:'Signe de reconnaissance'}),
    'fiches/druid':fi('druid','art','Druidisme',{comp:true,niv:[{id:'n1',nom:'Eubage',mode:'comp',de:1,a:2}],sorts:[]}),
    'fiches/ev1':fi('ev1','evenement','Le bal',{type:'Scénario',n:1,debut:{a:1900,m:3,j:2}}),
    'journaux/q1':{id:'q1',genre:'quete',type:'perso',perso:'sloan',parts:['sloan'],nom:"La Cité d'Ys",pub:true,statut:'cours',cree:now,ent:[],jauge:{id:'jg1',nom:'Indices',taille:4,cases:1,ouv:'2026-11-20',hist:[]}},
    'gains/all':{events:[]},'meta/secrets':{list:[],props:[],lot:[]},
    'meta/pouvoirs':{byId:{'pw-a':{nom:'Cri déstabilisant',cat:'ordinaire',type:'actif'}}},
    'meta/capacites':{byId:{}},
    'meta/creatures':{list:[{id:'elfes',nom:'Elfes',fam:'trad',done:true}]},
    'meta/races':{byId:{elfes:{sing:'Elfe',plur:'Elfes',car:{},cap:[],traits:[],eye:EYE,pw:{m:['pw-a'],d:[],p:'',l:''}}}}};}
const DOCS=demoDocs();
const T0='2026-11-30T10:00:00.000Z';
for(const k of ['p1','p2','p3'])DOCS['portraits/'+k]={img:'data:image/png;base64,'+k};
const TYPES={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.json':'application/json','.jpg':'image/jpeg'};
function serve(){return new Promise(res=>{const s=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);const f=path.join(ROOT,u==='/'?'index.html':u);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
  s.listen(0,()=>res(s));});}
function fakeDb(docs){const rows=Object.entries(docs).map(([k,data])=>{const i=k.indexOf('/');return {coll:k.slice(0,i),id:k.slice(i+1),data,updated_at:T0};});
  const J=(route,b)=>route.fulfill({status:200,contentType:'application/json',body:b===undefined?'':JSON.stringify(b)});
  return {rows,get:k=>{const i=k.indexOf('/');const x=rows.find(r=>r.coll===k.slice(0,i)&&r.id===k.slice(i+1));return x&&x.data;},async handle(route){const fn=route.request().url().split('/rpc/')[1];const a=JSON.parse(route.request().postData()||'{}');
    if(fn==='xp_list')return J(route,rows);
    if(fn==='xp_since')return J(route,{rows:[],del:[],now:new Date().toISOString()});
    if(fn==='xp_set'){const i=rows.findIndex(x=>x.coll===a.p_coll&&x.id===a.p_id);const r={coll:a.p_coll,id:a.p_id,data:a.p_data};if(i>=0)rows[i]=r;else rows.push(r);return J(route);}
    if(fn==='xp_delete'){const i=rows.findIndex(x=>x.coll===a.p_coll&&x.id===a.p_id);if(i>=0)rows.splice(i,1);return J(route);}
    if(fn==='xp_portraits'){cnt.full++;return J(route,rows.filter(r=>r.coll==='portraits'));}
    if(fn==='xp_portraits_since'){if(!flags.no404)return route.fulfill({status:404,body:'absent'});cnt.since++;const b=new Date(new Date(a.p_depuis).getTime()-15000).toISOString();const P=rows.filter(r=>r.coll==='portraits');
      return J(route,{now:new Date().toISOString(),rows:P.filter(r=>(r.updated_at||'')>b).map(r=>({id:r.id,data:r.data,updated_at:r.updated_at})),ids:P.map(r=>r.id)});}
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
const ptrKeys=page=>E(page,()=>S.ptr?Object.keys(S.ptr).sort().join(','):'');
const waitPtr=async(page,v)=>{for(let i=0;i<40;i++){if(await ptrKeys(page)===v)return true;await page.waitForTimeout(150);}return false;};
(async()=>{
  const srv=await serve(),base='http://127.0.0.1:'+srv.address().port;
  let browser;try{browser=await chromium.launch();}catch(e){browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});}
  const db=fakeDb(JSON.parse(JSON.stringify(DOCS)));
  try{
    console.log('1. Premier passage : chargement complet, puis cache');
    const {page,errs,ctx}=await open(browser,base,db,'lorenzo');
    ok(await waitPtr(page,'p1,p2,p3'),'vignettes chargées (3)');
    ok(cnt.full===1&&cnt.since===0,'premier passage = xp_portraits complet une fois (full '+cnt.full+', since '+cnt.since+')');
    await page.waitForTimeout(300);
    console.log('2. Rechargement de la page : appel différentiel seulement');
    await page.reload();await page.waitForFunction(()=>typeof S!=='undefined'&&S.schemaReady,null,{timeout:60000});
    ok(await waitPtr(page,'p1,p2,p3'),'vignettes présentes après rechargement');
    await page.waitForTimeout(400);
    ok(cnt.full===1&&cnt.since>=1,'rechargement = xp_portraits_since, pas de chargement complet (full '+cnt.full+', since '+cnt.since+')');
    console.log('3. Ajout, modification, suppression');
    const t=new Date().toISOString();
    const P=db.rows.filter(r=>r.coll==='portraits');P.find(r=>r.id==='p1').data={img:'data:image/png;base64,p1bis'};P.find(r=>r.id==='p1').updated_at=t;
    db.rows.splice(db.rows.findIndex(r=>r.coll==='portraits'&&r.id==='p2'),1);db.rows.push({coll:'portraits',id:'p4',data:{img:'data:image/png;base64,p4'},updated_at:t});
    await E(page,()=>ptrLoad(DB));
    ok(await waitPtr(page,'p1,p3,p4'),'p4 ajoutée, p2 retirée');
    ok(await E(page,()=>S.ptr.p1==='data:image/png;base64,p1bis'),'p1 modifiée');
    ok(cnt.full===1,'toujours un seul chargement complet');
    await page.reload();await page.waitForFunction(()=>typeof S!=='undefined'&&S.schemaReady,null,{timeout:60000});
    ok(await waitPtr(page,'p1,p3,p4')&&await E(page,()=>S.ptr.p1==='data:image/png;base64,p1bis'),'cache à jour après rechargement');
    ok(errs.length===0,'aucune erreur'+(errs.length?' : '+errs.join(' | '):''));await ctx.close();
    console.log('4. Repli sans la fonction SQL');
    flags.no404=false;const f0=cnt.full;
    const o2=await open(browser,base,db,'anne');ok(await waitPtr(o2.page,'p1,p3,p4'),'nouvel appareil : vignettes chargées');
    await o2.page.reload();await o2.page.waitForFunction(()=>typeof S!=='undefined'&&S.schemaReady,null,{timeout:60000});
    ok(await waitPtr(o2.page,'p1,p3,p4'),'sans xp_portraits_since : vignettes toujours affichées');
    await o2.page.waitForTimeout(800);ok(cnt.full>=f0+2,'repli = chargement complet comme avant ('+(cnt.full-f0)+')');
    ok(o2.errs.length===0,'aucune erreur'+(o2.errs.length?' : '+o2.errs.join(' | '):''));await o2.ctx.close();
    console.log('5. Rechargement complet horaire');
    ok(/nPoll%720!==0/.test(fs.readFileSync(path.join(ROOT,'js/db.js'),'utf8')),'xp_list complet toutes les 720 vérifications (≈ 1 h)');
  }catch(e){fails++;console.log('  ✗ '+e.stack);}
  await browser.close();srv.close();
  console.log(fails?`\n${fails} échec(s)`:'\nTout est vert.');process.exit(fails?1:0);
})();
