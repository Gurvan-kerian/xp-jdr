/* Illustration des événements (02/12/2026). Usage : node tests/evimg.test.js — données inventées.
   Liste : vignette seulement si image ; détail : image pleine largeur en tête (grande image à la demande), Recadrer, agrandir ; sans image : rien. */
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
const fi=(id,nom,o)=>({id,genre:'evenement',nom,type:'Scénario',n:1,debut:{a:1900,m:5,j:3},duree:1,vis:'rev',par:'lorenzo',cree:now,modif:now,desc:'Texte.',...o});
const DOCS={'meta/schema':{v:2},'players/lorenzo':{id:'lorenzo',nom:'Lorenzo',role:'MJ',persos:[]},'players/anne':{id:'anne',nom:'Anne',role:'Joueur',persos:[]},
  'meta/calendrier':{now:{a:1900,m:5,j:10}},
  'fiches/f-ev1':fi('f-ev1','Bal masqué',{}),'fiches/f-ev2':fi('f-ev2','Duel au parc',{n:2,debut:{a:1900,m:5,j:5}}),
  'portraits/ill-fiche-f-ev1':{img:PIX}};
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
  try{
    for(const [me,vp,lab] of [['lorenzo',null,'MJ téléphone'],['anne',{width:1280,height:900},'joueur ordinateur']]){
      console.log(lab);const db=fakeDb(JSON.parse(JSON.stringify(DOCS)));const {page,errs,ctx}=await open(browser,base,db,me,vp);
      await page.waitForFunction(()=>S.ptr&&S.ptr['ill-fiche-f-ev1'],null,{timeout:20000});
      const L=await page.evaluate(()=>{S.view='univers';S.uni='chron';S.fi=null;S.chPage=null;S._force=true;render();const r=[...document.querySelectorAll('.chrow.ux2ch')];return r.map(x=>({t:x.innerText,th:!!x.querySelector('.chth img')}));});
      const r1=L.find(x=>/Bal masqué/.test(x.t)),r2=L.find(x=>/Duel/.test(x.t));
      ok(r1&&r1.th,'liste : vignette sur l\'événement illustré');ok(r2&&!r2.th,'liste : pas de vignette sans image');
      const n0=BIG.n;
      const D=await page.evaluate(()=>{S.uni='evenement';S.fi='f-ev1';S._force=true;render();const h=document.querySelector('.chhero');const im=h&&h.querySelector('img');const r=im&&im.getBoundingClientRect();const a=document.getElementById('app').getBoundingClientRect();
        return {hero:!!h,big:im&&im.dataset.big,w:r&&r.width,aw:a.width,thumb:!!document.querySelector('.chhead .fithumb'),cad:!!(h&&h.querySelector('.cadbtn')),first:h&&h.previousElementSibling&&h.previousElementSibling.className};});
      ok(D.hero&&D.big==='ill-fiche-f-ev1','détail : image en tête, grande image demandée');ok(!D.thumb,'détail : plus de petite vignette à droite');
      ok(D.w>Math.min(300,D.aw*0.8),'détail : image large ('+Math.round(D.w)+' px)');ok(D.cad,'détail : bouton Recadrer');
      await wait(page,600);ok(BIG.n>n0,'grande image chargée à l\'ouverture du détail');
      const n1=BIG.n;await page.evaluate(()=>{S.uni='chron';S.fi=null;S._force=true;render();S.uni='evenement';S.fi='f-ev1';S._force=true;render();});await wait(page,400);
      ok(BIG.n===n1,'réouverture dans la même session : pas de nouveau téléchargement');
      await page.click('.chhero .ux2heroimg');await wait(page,400);ok(await page.evaluate(()=>!!document.querySelector('#fiVw img')),'toucher l\'image l\'agrandit');
      await page.evaluate(()=>{fiViewerClose();S.fi='f-ev2';S._force=true;render();});
      ok(await page.evaluate(()=>!document.querySelector('.chhero')),'détail sans image : pas d\'en-tête image');
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs.join(' | '):''));
      if(me==='anne'){const v=await page.evaluate(()=>{S.visit=true;S.uni='evenement';S.fi='f-ev1';S._force=true;render();return {hero:!!document.querySelector('.chhero img'),cad:!!document.querySelector('.chhero .cadbtn')};});
        ok(v.hero&&!v.cad,'Visiteur : image visible, sans Recadrer');}
      await ctx.close();}
  }catch(e){fails++;console.log('ERREUR',e);}
  await browser.close();srv.close();console.log(fails?fails+' échec(s)':'Tout est vert');process.exit(fails?1:0);})();
