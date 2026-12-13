/* Hypothèses par joueur dans la Trame (13/12/2026). Usage : node tests/trame-billets.test.js — données inventées.
   Billet selon le nom du joueur auteur (accents, casse, espaces), post-it pour les autres comptes, nouvelle hypothèse, modification par un autre, déplacement, recherche, images et polices, Visiteur. */
function demoDocs(){const ch=(id,court,o)=>({...GEN.run(`newChar(${JSON.stringify(id)},${JSON.stringify(court)},${JSON.stringify(court)},"PJ")`),...o});
  const sl=(txt,o)=>({txt,pts:3,...o});
  return {'meta/schema':{v:2},
    'players/lorenzo':{id:'lorenzo',nom:'Lorenzo',role:'MJ',persos:['kerian']},
    'players/anne':{id:'anne',nom:'Anne',role:'Joueur',persos:['sloan']},
    'players/gurvan':{id:'gurvan',nom:'Gurvan',role:'Joueur',persos:[]},'players/joe':{id:'joe',nom:'Joe',role:'Joueur',persos:[]},
    'players/emilie':{id:'emilie',nom:' Émilie ',role:'Joueur',persos:[]},'players/alice':{id:'alice',nom:'Alice',role:'Joueur',persos:[]},
    'players/florent':{id:'florent',nom:'florent',role:'Joueur',persos:[]},
    'chars/kerian':ch('kerian','Kerian',{race:'Elfe'}),'chars/sloan':ch('sloan','Sloan',{race:'Elfe'}),
    'gains/all':{events:[]},'meta/pouvoirs':{byId:{}},
    'meta/secrets':{props:[],lot:[],list:[
      {n:1,titre:'La Lanterne',slots:{vm:[sl('Une flamme bleue veille sous la ville',{date:'2026-11-01'})],vmin:[sl('Le gardien zorglub prépare',{hid:true})],h:[null]}},
      {n:2,titre:'Le Puits muet',titreHid:true,slots:{vm:[null],vmin:[],h:[sl('Un écho sans source',{pts:1,date:'2026-11-02'})]}},
      {n:3,slots:{vm:[null],vmin:[null],h:[]}}]},
    'meta/creatures':{list:[{id:'elfes',nom:'Elfes',fam:'trad'}]},'meta/races':{byId:{elfes:{sing:'Elfe',plur:'Elfes',car:{},cap:[]}}},
    'trame/pos-1':{x:100,y:100,par:'anne',cree:'2026-12-01T10:00:00.000Z',modif:'2026-12-01T10:00:00.000Z',mpar:'anne'},
    'trame/pos-2':{x:600,y:120,par:'anne',cree:'2026-12-01T10:00:00.000Z',modif:'2026-12-01T10:00:00.000Z',mpar:'anne'},
    'trame/app-aa':{n:2,x:600,y:520,par:'anne',cree:'2026-12-01T10:00:00.000Z',modif:'2026-12-01T10:00:00.000Z',mpar:'anne'},
    'trame/hyp-gu':{txt:'Carnet',x:100,y:700,par:'gurvan',mpar:'gurvan',cree:'2026-12-01T10:00:00.000Z',modif:'2026-12-01T10:00:00.000Z'},
    'trame/hyp-jo':{txt:'Bout de papier',x:450,y:700,par:'joe',mpar:'joe',cree:'2026-12-01T10:00:00.000Z',modif:'2026-12-01T10:00:00.000Z'},
    'trame/hyp-em':{txt:'Lettre',x:800,y:700,par:'emilie',mpar:'joe',cree:'2026-12-01T10:00:00.000Z',modif:'2026-12-01T10:00:00.000Z'},
    'trame/hyp-al':{txt:'Billet',x:100,y:1000,par:'alice',mpar:'alice',cree:'2026-12-01T10:00:00.000Z',modif:'2026-12-01T10:00:00.000Z'},
    'trame/hyp-fl':{txt:'Plan',x:450,y:1000,par:'florent',mpar:'florent',cree:'2026-12-01T10:00:00.000Z',modif:'2026-12-01T10:00:00.000Z'},
    'trame/hyp-mj':{txt:'Du MJ',x:800,y:1000,par:'lorenzo',mpar:'lorenzo',cree:'2026-12-01T10:00:00.000Z',modif:'2026-12-01T10:00:00.000Z'},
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


const cls=(page,id)=>E(page,id=>{const e=document.querySelector(`#trRoot .trnote[data-id="${id}"]`);return e?e.className:null;},id);
(async()=>{
  const srv=await serve(),base='http://127.0.0.1:'+srv.address().port;
  let browser;try{browser=await chromium.launch();}catch(e){browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});}
  try{
    const db=fakeDb(JSON.parse(JSON.stringify(DOCS)));
    console.log('Joueuse (Alice)');
    {const {page,errs,ctx}=await open(browser,base,db,'alice');await enter(page);
      const C={};for(const k of ['gu','jo','em','al','fl','mj','h1'])C[k]=await cls(page,'hyp-'+k);
      ok(/st-gu/.test(C.gu)&&/st-jo/.test(C.jo)&&/st-al/.test(C.al),'Gurvan, Joe, Alice : leur billet');
      ok(/st-em/.test(C.em),'Émilie (accent, espaces) : billet d\'Emilie, même modifié par Joe');
      ok(/st-fl/.test(C.fl),'florent (minuscule) : billet de Florent');
      ok(!/st-/.test(C.mj)&&!/st-/.test(C.h1),'MJ et autre joueur : post-it actuel');
      ok(await E(page,()=>{const e=document.querySelector('.trnote[data-id="hyp-gu"]');return !!e.querySelector('.trnb .trnt')&&!e.querySelector('.trnb b')&&e.querySelector('.trnb').getAttribute('aria-label')==='Hypothèse'&&/gu\.webp/.test(getComputedStyle(e).borderImageSource)&&Math.round(e.getBoundingClientRect().width/TR.view.k)<=200;}),'billet compact : 190 px, sans titre, image de bord');
      /* texte long : replié (fin estompée), déplié par la sélection et par « Tout déplier » */
      await E(page,()=>{S.trame={...S.trame,'hyp-long':{txt:'Une très longue hypothèse '.repeat(12),x:1200,y:700,par:'gurvan',mpar:'gurvan',cree:'2026-12-01T10:00:00.000Z',modif:'2026-12-01T10:00:00.000Z'}};S._force=true;render();});await page.waitForTimeout(300);
      const hgt=()=>E(page,()=>document.querySelector('.trnote[data-id="hyp-long"]').getBoundingClientRect().height);
      const h0=await hgt(),hs=await E(page,()=>document.querySelector('.trnote[data-id="hyp-gu"]').getBoundingClientRect().height);
      ok(await E(page,()=>document.querySelector('.trnote[data-id="hyp-long"] .trnb').classList.contains('is-cut')&&!document.querySelector('.trnote[data-id="hyp-gu"] .trnb').classList.contains('is-cut'))&&Math.abs(h0-hs)<2,'texte long replié : même taille qu\'un billet court, fin estompée');
      await page.click('#trBar [data-a=open]');await page.waitForTimeout(250);
      const h1=await hgt();ok(h1>h0+20&&await E(page,()=>document.querySelector('.trnote[data-id="hyp-long"]').classList.contains('is-open')&&TR.secrets.every(s=>s.open)&&document.querySelector('#trBar [data-a=open]').textContent==='Tout replier'),'« Tout déplier » : hypothèses et secrets dépliés, bouton « Tout replier »');
      await page.click('#trBar [data-a=open]');await page.waitForTimeout(250);
      ok(Math.abs(await hgt()-h0)<2&&await E(page,()=>document.querySelector('#trBar [data-a=open]').textContent==='Tout déplier'),'« Tout replier » : billet replié, bouton « Tout déplier »');
      await E(page,()=>{trSelect('hyp-long');});await page.waitForTimeout(200);
      ok(await hgt()>h0+20,'billet sélectionné : déplié');
      await E(page,()=>{trSelect(null);delete S.trame['hyp-long'];S._force=true;render();});await page.waitForTimeout(250);
      ok(await E(page,()=>/fl_aile\.webp/.test(getComputedStyle(document.querySelector('.trnote[data-id="hyp-fl"]'),'::after').backgroundImage)),'Florent : aile posée à part');
      const imgs=await E(page,async()=>{const r=[];for(const k of ['gu','jo','em','al','fl_base','fl_aile']){const x=await fetch('img/trame/'+k+'.webp');r.push(x.status);}return r;});
      ok(imgs.every(s=>s===200),'six images servies');
      ok(await E(page,()=>/Petit\+Formal\+Script.*Permanent\+Marker.*Pinyon\+Script.*Kalam/.test(document.getElementById('trFonts').href)),'polices des billets chargées avec la Trame');
      /* nouvelle hypothèse d'Alice : billet émeraude dès la création */
      const vp=await E(page,()=>{const r=document.getElementById('trVp').getBoundingClientRect();return {x:r.left+r.width-300,y:r.top+160};});
      await page.mouse.dblclick(vp.x,vp.y);await page.waitForTimeout(200);
      ok(await E(page,()=>{const e=document.activeElement;return !!e&&e.classList.contains('trnt')&&e.closest('.trnote').classList.contains('st-al');}),'nouvelle hypothèse : billet d\'Alice, saisie ouverte');
      await page.keyboard.type('Une piste verte');await E(page,()=>document.activeElement.blur());await page.waitForTimeout(300);
      const H=db.list('trame').find(r=>/^hyp-/.test(r.id)&&r.data.txt==='Une piste verte');ok(!!H&&H.data.par==='alice'&&/st-al/.test(await cls(page,H.id)),'enregistrée (par alice), billet gardé');
      /* modifier l'hypothèse de Gurvan : texte changé, billet de Gurvan gardé */
      let a=await ctr(page,'hyp-gu');await page.mouse.dblclick(a.x,a.y);await page.waitForTimeout(200);
      await page.keyboard.press('End');await page.keyboard.type(' !');await E(page,()=>document.activeElement.blur());await page.waitForTimeout(300);
      const G=trDoc(db,'hyp-gu');ok(G.txt==='Carnet !'&&G.par==='gurvan'&&G.mpar==='alice'&&/st-gu/.test(await cls(page,'hyp-gu')),'modifiée par Alice : texte enregistré, billet de Gurvan gardé');
      /* déplacer un billet */
      a=await ctr(page,'hyp-jo');await drag(page,a,{x:a.x+60,y:a.y+30});
      ok(trDoc(db,'hyp-jo').x!==450,'billet déplaçable');
      /* recherche : grisé */
      await E(page,()=>{const q=document.getElementById('trQ');q.value='plan';q.dispatchEvent(new Event('input',{bubbles:true}));});await page.waitForTimeout(250);
      ok(/is-dim/.test(await cls(page,'hyp-gu'))&&!/is-dim/.test(await cls(page,'hyp-fl')),'recherche dans la Trame : billets grisés ou non');
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs.join(' | '):''));await ctx.close();}
    console.log('MJ');
    {const {page,errs,ctx}=await open(browser,base,db,'lorenzo');await enter(page);
      const vp=await E(page,()=>{const r=document.getElementById('trVp').getBoundingClientRect();return {x:r.left+r.width-300,y:r.top+160};});
      await page.mouse.dblclick(vp.x,vp.y);await page.waitForTimeout(200);
      ok(await E(page,()=>{const n=document.activeElement.closest('.trnote');return !!n&&!/st-/.test(n.className);}),'nouvelle hypothèse du MJ : post-it');
      await page.keyboard.press('Escape');
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs.join(' | '):''));await ctx.close();}
    console.log('Visiteur');
    {const {page,errs,ctx}=await open(browser,base,db,null,null,{'xp.visit':'1'});await enter(page);
      ok(/st-em/.test(await cls(page,'hyp-em')),'Visiteur : billets visibles');
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs.join(' | '):''));await ctx.close();}
  }catch(e){fails++;console.log('ERREUR',e);}
  await browser.close();srv.close();console.log(fails?`${fails} échec(s)`:'Tout est vert');process.exit(fails?1:0);
})();
