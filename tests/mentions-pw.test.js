/* Liens « @ » vers un pouvoir, une capacité ou un atout de race (19/12/2026). Usage : node tests/mentions-pw.test.js — données inventées. */
const fs=require('fs'),path=require('path'),http=require('http');
const {loadApp}=require('./harness.js');
let chromium;try{({chromium}=require('playwright'));}catch(e){({chromium}=require('/opt/npm-tools/node_modules/playwright'));}
const ROOT=path.join(__dirname,'..');
let fails=0;const ok=(c,m)=>{if(c)console.log('  ✓ '+m);else{fails++;console.log('  ✗ '+m);}};
const GEN=loadApp(ROOT,['config','engine','modele']);
const now='2026-11-27T09:00:00.000Z';
const CAR={'Agilité':[2,6],'Esprit':[1,5]};
const T8=[true,true,true,true,true,true,true,true],F8=[false,false,false,false,false,false,false,false];
const EYE=(o)=>({fiche:true,por:true,car:true,cap:true,av:true,dv:true,pred:true,fut:true,at:true,typ:true,sp:true,pw:T8.slice(),...o});
const race=(sing,o)=>({sing,fem:'',car:CAR,cap:[{id:'cap-vision',v:''}],choix:[],av:[{id:'av-1',nom:'Grâce',desc:'',fx:[]}],dv:[{id:'dv-1',nom:'Fragile',desc:'',fx:[]}],
  at:[{id:'at-1',nom:'Pas léger',desc:'',fx:[]}],typ:[],sp:[],spf:[],pred:['Classe'],fut:['Danse'],por:{acc:'Une accroche.'},traits:[],
  pw:{m:['pw-a','pw-b','pw-c','pw-d'],d:['pw-e','pw-f'],p:'pw-g',l:'pw-h'},pwi:F8.slice(),pwv:[],kanka:'',eye:EYE({}),...o});
const P={};'abcdefgh'.split('').forEach((c,i)=>P['pw-'+c]={nom:'Pouvoir '+c.toUpperCase(),desc:'d',fx:[],var:[],type:'actif',nat:i<4?'m':i<6?'d':'m'});

const TXT='Voir @[pw:pw-a|Pouvoir A], @[cap:cap-vision|Vision nocturne], @[atout:elfes~Pas léger|Pas léger], @[atout:trolls~Pas léger|Pas léger troll], @[atout:ogres~Pas léger|Pas léger ogre], @[atout:elfes~Disparu|Disparu].';
const DOCS={'meta/schema':{v:2},'players/lorenzo':{id:'lorenzo',nom:'Lorenzo',role:'MJ',persos:[]},'players/bob':{id:'bob',nom:'Bob',role:'Joueur',persos:[]},
  'meta/creatures':{list:[{id:'elfes',nom:'Elfes',fam:'trad',done:false},{id:'trolls',nom:'Trolls',fam:'trad',done:false},{id:'ogres',nom:'Ogres',fam:'trad',done:false}]},
  'meta/races':{byId:{elfes:race('Elfe'),trolls:race('Troll',{eye:EYE({at:false,typ:false})}),ogres:race('Ogre',{eye:EYE({fiche:false})})}},
  'meta/pouvoirs':{byId:P},'meta/capacites':{byId:{'cap-vision':{nom:'Vision nocturne',desc:'d',fx:[]}}},
  'fiches/f-lieu':{id:'f-lieu',genre:'lieu',nom:'Le phare',vis:'rev',eye:{desc:true,sait:true},desc:TXT,sait:[],cree:now,modif:now}};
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
  await page.route('**/rest/v1/rpc/**',r=>db.handle(r));await page.route('**/functions/v1/notify',r=>r.fulfill({status:200,contentType:'application/json',body:'{"sent":0}'}));await page.route(/fonts\.(googleapis|gstatic)/,r=>r.fulfill({status:200,body:''}));
  await page.addInitScript(([me])=>{localStorage.setItem('xp.code','test');localStorage.setItem('xp.me',me);},[me]);
  await page.goto(base+'/index.html');await page.waitForFunction(()=>typeof S!=='undefined'&&S.schemaReady&&S.playersReady&&S.racesReady&&S.creaturesReady&&S.pouvoirsReady,null,{timeout:60000});await page.waitForTimeout(400);
  await page.evaluate(()=>{S.fichesReady=true;S.id&&(S.id.state='ok');S.view='team';render();});
  return {page,errs,ctx};}
const wait=(page,n)=>page.waitForTimeout(n||300);
const list=page=>page.evaluate(()=>{S.view='univers';S.uni='creatures';S.rf=null;S._force=true;render();
  return [...document.querySelectorAll('.rtile')].map(t=>{const m=[...t.querySelectorAll('.rmk')];const on=l=>l?l.querySelectorAll('.on').length:-1;
    return {id:t.querySelector('[data-act=rfOpen]').dataset.id,l1:on(m[0]),l2:on(m[1]),n1:m[0]&&m[0].children.length,n2:m[1]&&m[1].querySelectorAll('i').length,ok:!!t.querySelector('.rtok'),cache:!!t.querySelector('.rtcache'),eye:!!t.querySelector('.rteye .eye')};});});
const tile=(L,id)=>L.find(t=>t.id===id)||{};


(async()=>{
  const srv=await serve(),base='http://127.0.0.1:'+srv.address().port;
  let browser;try{browser=await chromium.launch();}catch(e){browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});}
  try{
    for(const [me,vp,lab] of [['lorenzo',{width:390,height:844},'MJ téléphone'],['bob',{width:1280,height:900},'joueur ordinateur'],['visit',{width:390,height:844},'Visiteur téléphone']]){
      console.log(lab);const V=me==='visit',MJ=me==='lorenzo',db=fakeDb(JSON.parse(JSON.stringify(DOCS)));const {page,errs,ctx}=await open(browser,base,db,V?'bob':me,vp);
      if(V)await page.evaluate(()=>{S.visit=true;});
      const SG=await page.evaluate(()=>({p:fiSugList('Pouvoir A').map(x=>x.t+'|'+x.kind),c:fiSugList('Vision').map(x=>x.t+'|'+x.kind),a:fiSugList('Pas leger').filter(x=>x.t==='atout').map(x=>x.kind).sort()}));
      ok(SG.p.includes('pw|Pouvoir'),'« @ » : pouvoir proposé');ok(SG.c.includes('cap|Capacité'),'« @ » : capacité proposée');
      ok(MJ?SG.a.length===3:SG.a.join()==='Atout · Elfe','« @ » : atouts des races visibles au bloc révélé ('+SG.a.join(' ; ')+')');
      await page.evaluate(()=>{S.view='univers';S.uni='lieu';S.fi='f-lieu';S._force=true;render();});await page.waitForTimeout(200);
      const L=await page.evaluate(()=>({lk:[...document.querySelectorAll('#app .lk[data-t]')].map(b=>b.dataset.t+':'+b.textContent.trim()),no:[...document.querySelectorAll('#app .nolk')].map(b=>b.textContent.trim())}));
      ok(L.lk.includes('pw:Pouvoir A')&&L.lk.includes('cap:Vision nocturne')&&L.lk.includes('atout:Pas léger'),'texte : liens pouvoir, capacité, atout ('+L.lk.join(' | ')+')');
      ok(MJ?L.lk.filter(x=>/^atout:/.test(x)).length===3:(L.no.includes('Pas léger troll')&&L.no.includes('Pas léger ogre')),MJ?'MJ : atouts des races cachées en lien':'joueur : atout d\'un bloc fermé ou d\'une race cachée en texte simple');
      ok(L.no.includes('Disparu'),'atout retiré ou renommé : texte simple');
      await page.click('#app .lk[data-t="atout"][data-id="elfes~Pas léger"]');await page.waitForTimeout(400);
      const A=await page.evaluate(()=>{const e=document.querySelector('.rit.athl');return {uni:S.uni,tab:S.rfTab,race:S.rf&&S.rf.id,hl:!!e,txt:e?e.textContent:'',vis:e?e.getBoundingClientRect().top<innerHeight&&e.getBoundingClientRect().bottom>0:false};});
      ok(A.uni==='creatures'&&A.race==='elfes'&&A.tab==='nat','atout : fiche de la race, onglet Nature');ok(A.hl&&/Pas léger/.test(A.txt)&&A.vis,'atout : bloc déplié, atout surligné et visible');
      await page.waitForTimeout(2800);ok(!(await page.evaluate(()=>!!document.querySelector('.rit.athl'))),'surlignage temporaire');
      await page.evaluate(()=>{S.view='univers';S.uni='lieu';S.fi='f-lieu';S.rf=null;S._force=true;render();});await page.waitForTimeout(200);
      await page.click('#app .lk[data-t="pw"]');await page.waitForTimeout(300);ok(await page.evaluate(()=>S.uni==='pouvoirs'&&S.fi==='pw:pw-a'),'pouvoir : sa page');
      await page.evaluate(()=>{S.view='univers';S.uni='lieu';S.fi='f-lieu';S._force=true;render();});await page.waitForTimeout(200);
      await page.click('#app .lk[data-t="cap"]');await page.waitForTimeout(300);ok(await page.evaluate(()=>S.uni==='pouvoirs'&&S.fi==='cap:cap-vision'),'capacité : sa page');
      const RT=await page.evaluate(t=>{const d=document.createElement('div');d.innerHTML=fiEdHtml(t);return fiSer(d);},'Un @[pw:pw-a|Pouvoir A] et @[atout:elfes~Pas léger|Pas léger].');
      ok(RT==='Un @[pw:pw-a|Pouvoir A] et @[atout:elfes~Pas léger|Pas léger].','éditeur : jetons gardés à l\'enregistrement');
      ok(await page.evaluate(()=>!/Mentions/.test(document.getElementById('app').innerText)),'page du pouvoir : pas de bloc Mentions');
      ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'pas de débordement');
      ok(!errs.length,'aucune erreur '+errs.join(' | '));await ctx.close();}
  }catch(e){fails++;console.log('  ✗ exception '+e.stack);}
  await browser.close();srv.close();console.log(fails?fails+' échec(s)':'Tout est conforme');process.exit(fails?1:0);})();
