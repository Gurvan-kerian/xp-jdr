/* Téléphone (19/12/2026) : liste « @ » dans la zone visible (clavier ouvert), bas de l'accueil au-dessus de la barre. Usage : node tests/mobile-bas.test.js — données inventées. SHOTS=dossier pour des captures. */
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




(async()=>{
  const srv=await serve(),base='http://127.0.0.1:'+srv.address().port;
  let browser;try{browser=await chromium.launch();}catch(e){browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});}
  const shot=async(p,n,full)=>{if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,n+'.png'),fullPage:!!full});};
  const go=(p,js)=>p.evaluate(js=>{(0,eval)(js);S._force=true;render();return document.getElementById('app').innerText;},js);
  const clk=(p,sel)=>p.evaluate(sel=>{const b=document.querySelector(sel);if(!b)throw new Error('absent : '+sel);b.click();},sel);
  const vis=p=>p.evaluate(()=>{const b=document.getElementById('fiSug');if(!b||b.hidden)return null;const r=b.getBoundingClientRect(),vv=visualViewport,s=getSelection().getRangeAt(0).getClientRects(),c=s[s.length-1];
    return {ok:r.top>=vv.offsetTop-1&&r.bottom<=vv.offsetTop+vv.height+1&&r.height>=60,pos:b.dataset.pos,clear:c?(r.bottom<=c.top+1||r.top>=c.bottom-1):true,items:b.querySelectorAll('.fisugi').length};});
  try{
    for(const [me,vp,lab] of [['lorenzo',{width:390,height:844},'MJ téléphone'],['anne',{width:390,height:844},'joueur téléphone']]){
      console.log(lab);const db=fakeDb(JSON.parse(JSON.stringify(DOCS)));const {page,errs,ctx}=await open(browser,base,db,me,vp);
      /* accueil */
      await go(page,"S.view='home';");await wait(page,300);
      const H=await page.evaluate(()=>{window.scrollTo(0,document.documentElement.scrollHeight);const n=document.querySelector('.bnav'),L=[...document.querySelectorAll('.home-in>*')].pop();if(!n||!L)return null;
        return {nav:getComputedStyle(n).display!=='none',gap:n.getBoundingClientRect().top-L.getBoundingClientRect().bottom};});
      ok(H&&H.nav&&H.gap>=8,'accueil : dernier bloc au-dessus de la barre ('+(H&&Math.round(H.gap))+' px)');await shot(page,me+'-accueil-bas');
      /* « @ » dans un long texte, clavier fermé puis ouvert */
      await go(page,"S.view='univers';S.uni='evenement';S.fi='f-ev2';S.nav=[];");await clk(page,'[data-act="chScNew"]');await wait(page);
      await page.click('#fiEd');for(let i=0;i<14;i++)await page.keyboard.type('Une ligne de texte assez longue pour remplir. '+i+'\n');
      await page.keyboard.type(' @Vie');await wait(page,200);let V=await vis(page);
      ok(V&&V.ok&&V.clear&&V.items>=1,'clavier fermé : liste visible, sans cacher la ligne ('+(V&&V.pos)+')');await shot(page,me+'-at-1');
      await page.keyboard.press('Escape');
      await page.setViewportSize({width:390,height:420});await wait(page,200);await page.keyboard.type('u');await wait(page,200);V=await vis(page);
      ok(V&&V.ok&&V.clear&&V.items>=1,'clavier ouvert (420 px) : liste visible ('+(V&&V.pos)+')');await shot(page,me+'-at-2');
      await page.keyboard.press('Home');await page.keyboard.press('Control+Home');await page.keyboard.type('@Vie');await wait(page,200);V=await vis(page);
      ok(V&&V.ok&&V.clear,'en haut du texte : liste visible ('+(V&&V.pos)+')');
      await page.keyboard.press('Enter');await wait(page);ok(await page.evaluate(()=>!!document.querySelector('#fiEd [data-tok]')&&document.getElementById('fiSug').hidden),'choix d\'une fiche : lien inséré, liste fermée');
      await page.setViewportSize({width:1280,height:900});await page.keyboard.type(' @Vie');await wait(page,200);V=await vis(page);ok(V&&V.ok&&V.clear,'ordinateur : liste visible ('+(V&&V.pos)+')');
      ok(!errs.length,'aucune erreur '+errs.join(' | '));await ctx.close();}
  }finally{await browser.close();srv.close();}
  console.log(fails?fails+' échec(s)':'Tout est conforme');process.exit(fails?1:0);
})();
