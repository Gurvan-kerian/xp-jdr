/* Crayon des éléments préparés d'un secret (13/12/2026). Usage : node tests/secret-prepare.test.js — données inventées.
   MJ : modifier le texte ou le titre préparé, retirer un élément préparé, sans révélation, XP ni lot ; joueur et « Voir comme un joueur » : rien de préparé. */
function demoDocs(){const ch=(id,court,o)=>({...GEN.run(`newChar(${JSON.stringify(id)},${JSON.stringify(court)},${JSON.stringify(court)},"PJ")`),...o});
  const sl=(txt,o)=>({txt,pts:3,...o});
  return {'meta/schema':{v:2},
    'players/lorenzo':{id:'lorenzo',nom:'Lorenzo',role:'MJ',persos:['kerian']},
    'players/anne':{id:'anne',nom:'Anne',role:'Joueur',persos:['sloan']},
    'chars/kerian':ch('kerian','Kerian',{race:'Elfe'}),'chars/sloan':ch('sloan','Sloan',{race:'Elfe'}),
    'gains/all':{events:[]},'meta/pouvoirs':{byId:{}},
    'meta/secrets':{props:[],lot:[],list:[
      {n:4,titre:'Le Sceau gris',titreHid:true,slots:{vm:[sl('Vérité visible',{date:'2026-11-03'}),sl('Vérité cachée zorglub',{hid:true})],vmin:[],h:[sl('Indice caché',{pts:1,hid:true})]}},
      {n:1,titre:'La Lanterne',slots:{vm:[sl('Une flamme bleue veille sous la ville',{date:'2026-11-01'})],vmin:[sl('Le gardien zorglub prépare',{hid:true})],h:[null]}},
      {n:2,titre:'Le Puits muet',titreHid:true,slots:{vm:[null],vmin:[],h:[sl('Un écho sans source',{pts:1,date:'2026-11-02'})]}},
      {n:3,slots:{vm:[null],vmin:[null],h:[]}}]},
    'meta/creatures':{list:[{id:'elfes',nom:'Elfes',fam:'trad'}]},'meta/races':{byId:{elfes:{sing:'Elfe',plur:'Elfes',car:{},cap:[]}}},
    'trame/pos-1':{x:100,y:100,par:'anne',cree:'2026-12-01T10:00:00.000Z',modif:'2026-12-01T10:00:00.000Z',mpar:'anne'},
    'trame/pos-2':{x:600,y:120,par:'anne',cree:'2026-12-01T10:00:00.000Z',modif:'2026-12-01T10:00:00.000Z',mpar:'anne'},
    'trame/app-aa':{n:2,x:600,y:520,par:'anne',cree:'2026-12-01T10:00:00.000Z',modif:'2026-12-01T10:00:00.000Z',mpar:'anne'},
    'trame/hyp-h1':{txt:'Les puits communiquent ?',x:320,y:420,par:'anne',cree:'2026-12-01T10:00:00.000Z',modif:'2026-12-01T10:00:00.000Z',mpar:'anne'},
    'trame/lien-l1':{a:'s1',b:'hyp-h1',pts:[],lab:'souterrains',par:'anne',cree:'2026-12-01T10:00:00.000Z',modif:'2026-12-01T10:00:00.000Z',mpar:'anne'},
    'trame/ep-e1':{name:'Moyen Âge',x:60,par:'anne',cree:'2026-12-01T10:00:00.000Z',modif:'2026-12-01T10:00:00.000Z',mpar:'anne'},
    'trame/zone-z1':{name:'Les profondeurs',x:40,y:360,w:600,h:400,c:'#4a72a8',par:'anne',cree:'2026-12-01T10:00:00.000Z',modif:'2026-12-01T10:00:00.000Z',mpar:'anne'}};}
const fs=require('fs'),path=require('path'),http=require('http');
const {loadApp}=require('./harness.js');
let chromium;try{({chromium}=require('playwright'));}catch(e){({chromium}=require('/opt/npm-tools/node_modules/playwright'));}
const ROOT=path.join(__dirname,'..');
let fails=0;const ok=(c,m)=>{if(c)console.log('  ✓ '+m);else{fails++;console.log('  ✗ '+m);}};
const GEN=loadApp(ROOT,['config','engine','modele']);
const DOCS=demoDocs();
const TYPES={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.json':'application/json','.jpg':'image/jpeg'};
function serve(){return new Promise(res=>{const s=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);const f=path.join(ROOT,u==='/'?'index.html':u);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
  s.listen(0,()=>res(s));});}
function fakeDb(docs){const rows=Object.entries(docs).map(([k,data])=>{const i=k.indexOf('/');return {coll:k.slice(0,i),id:k.slice(i+1),data};});
  const J=(route,b)=>route.fulfill({status:200,contentType:'application/json',body:b===undefined?'':JSON.stringify(b)});
  return {rows,writes:[],get:k=>{const i=k.indexOf('/');const x=rows.find(r=>r.coll===k.slice(0,i)&&r.id===k.slice(i+1));return x&&x.data;},
    list:c=>rows.filter(r=>r.coll===c),async handle(route){const fn=route.request().url().split('/rpc/')[1];const a=JSON.parse(route.request().postData()||'{}');
    if(fn==='xp_list')return J(route,rows);
    if(fn==='xp_since')return J(route,{rows:[],del:[],now:new Date().toISOString()});
    if(fn==='xp_set'){this.writes.push(a.p_coll+'/'+a.p_id);const i=rows.findIndex(x=>x.coll===a.p_coll&&x.id===a.p_id);const r={coll:a.p_coll,id:a.p_id,data:a.p_data};if(i>=0)rows[i]=r;else rows.push(r);return J(route);}
    if(fn==='xp_delete'){this.writes.push('-'+a.p_coll+'/'+a.p_id);const i=rows.findIndex(x=>x.coll===a.p_coll&&x.id===a.p_id);if(i>=0)rows.splice(i,1);return J(route);}
    if(fn==='xp_portraits')return J(route,rows.filter(r=>r.coll==='portraits'));
    if(/^xp_img/.test(fn))return J(route,null);
    return route.fulfill({status:404,body:'absent'});}};}
async function open(browser,base,db,me,vp,init){const ctx=await browser.newContext({viewport:vp||{width:1280,height:900}});const page=await ctx.newPage();const errs=[];
  page.on('pageerror',e=>errs.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|service ?worker/i.test(m.text()))errs.push(m.text());});
  await page.route('**/rest/v1/rpc/**',r=>db.handle(r));await page.route('**/functions/v1/notify',r=>r.fulfill({status:200,contentType:'application/json',body:'{"sent":0}'}));await page.route(/fonts\.(googleapis|gstatic)/,r=>r.fulfill({status:200,contentType:'text/css',body:''}));
  await page.addInitScript(([me,init])=>{localStorage.setItem('xp.code','test');if(me)localStorage.setItem('xp.me',me);if(init)for(const k in init)localStorage.setItem(k,init[k]);},[me,init||null]);
  await page.goto(base+'/index.html');await page.waitForFunction(()=>typeof S!=='undefined'&&S.schemaReady&&S.playersReady&&S.racesReady&&S.secretsReady&&S.trameReady,null,{timeout:60000});await page.waitForTimeout(500);
  await page.evaluate(()=>{S.fichesReady=true;S.id&&(S.id.state='ok');S.view='home';render();});
  return {page,errs,ctx};}
const E=(page,js,arg)=>page.evaluate(js,arg);
const go=(page,js)=>page.evaluate(js=>{eval(js);S._force=true;render();return document.getElementById('app').innerText;},js);
const enter=async page=>{await go(page,"S.view='univers';S.uni='home'");await page.click('[data-act=uni][data-v=trame]');await page.waitForTimeout(400);};
const ctr=async(page,id)=>E(page,id=>{const c=document.querySelector(`#trRoot [data-id="${id}"] .trcore`)||document.querySelector(`#trRoot [data-id="${id}"]`);const r=c.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};},id);
const drag=async(page,a,b,steps)=>{await page.mouse.move(a.x,a.y);await page.mouse.down();await page.mouse.move(a.x+(b.x-a.x)/3,a.y+(b.y-a.y)/3,{steps:3});await page.mouse.move(b.x,b.y,{steps:steps||6});await page.mouse.up();await page.waitForTimeout(250);};
const trDoc=(db,id)=>db.get('trame/'+id);


const sec4=db=>db.get('meta/secrets').list.find(x=>x.n===4);
const sheetAct=async(page,act)=>{await E(page,a=>document.querySelector(`#sheetRoot [data-act="${a}"]`).click(),act);await page.waitForTimeout(250);};
const setTxt=async(page,v)=>{await E(page,v=>{const t=document.getElementById('sxt');t.value=v;t.dispatchEvent(new Event('input',{bubbles:true}));},v);};
(async()=>{
  const srv=await serve(),base='http://127.0.0.1:'+srv.address().port;
  let browser;try{browser=await chromium.launch();}catch(e){browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});}
  try{
    const db=fakeDb(JSON.parse(JSON.stringify(DOCS)));
    console.log('MJ (Lorenzo)');
    {const {page,errs,ctx}=await open(browser,base,db,'lorenzo');
      await go(page,"S.view='univers';S.uni='secrets';S.sec=4");
      ok(await E(page,()=>document.querySelectorAll('.secarev [data-act=secEntry]').length===3),'crayon sur le titre et les deux éléments préparés');
      const n0=(db.get('gains/all').events||[]).length;
      await E(page,()=>document.querySelector('#secel-vm-1 [data-act=secEntry]').click());await page.waitForTimeout(250);
      ok(await E(page,()=>/Élément préparé/.test(document.getElementById('sheetRoot').textContent)&&!document.getElementById('sxs')),'fenêtre : mention « Élément préparé », pas de session');
      await setTxt(page,'Vérité cachée corrigée');await sheetAct(page,'seSave');
      let x=sec4(db).slots.vm[1];ok(x.txt==='Vérité cachée corrigée'&&x.hid===true&&!x.date,'texte modifié, toujours préparé');
      await E(page,()=>document.querySelector('[data-act=secEntry][data-k=titre]').click());await page.waitForTimeout(250);
      await setTxt(page,'Le Sceau d\'argent');await sheetAct(page,'seSave');
      ok(sec4(db).titre==='Le Sceau d\'argent'&&sec4(db).titreHid===true,'titre préparé modifié, toujours caché');
      await E(page,()=>document.querySelector('#secel-h-0 [data-act=secEntry]').click());await page.waitForTimeout(250);
      await sheetAct(page,'seDel');ok(await E(page,()=>/ne change pas l'XP/.test(document.getElementById('sheetRoot').textContent)),'retrait : « ne change pas l\'XP »');
      await sheetAct(page,'seDelOk');
      ok(sec4(db).slots.h[0]===null&&sec4(db).slots.vm[0].txt==='Vérité visible','élément préparé retiré, emplacement libre');
      ok((db.get('gains/all').events||[]).length===n0&&!db.writes.some(w=>/^lot|meta\/secrets.*lot/.test(w))&&(db.get('meta/secrets').lot||[]).length===0,'aucune XP, rien dans le lot de révélation');
      await go(page,"S.asView='joueur'");
      ok(await E(page,()=>!document.querySelector('.secarev')&&!/zorglub|corrigée|argent/.test(document.getElementById('app').innerHTML)),'« Voir comme un joueur » : ni préparé ni crayon');
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs.join(' | '):''));await ctx.close();}
    console.log('Joueur (Anne)');
    {const {page,errs,ctx}=await open(browser,base,db,'anne');
      await go(page,"S.view='univers';S.uni='secrets';S.sec=4");
      ok(await E(page,()=>!document.querySelector('.secarev')&&!/corrigée|Sceau d.argent/.test(document.getElementById('app').innerHTML)&&!document.querySelector('[data-act=secEntry]')),'joueur : préparé invisible, aucun crayon (inchangé)');
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs.join(' | '):''));await ctx.close();}
  }catch(e){fails++;console.log('ERREUR',e);}
  await browser.close();srv.close();console.log(fails?`${fails} échec(s)`:'Tout est vert');process.exit(fails?1:0);
})();
