/* La Trame (12/12/2026). Usage : node tests/trame.test.js — données inventées.
   Toile commune des secrets (collection « trame ») : tuile Univers › Récit, contenu des secrets lu en direct (préparé seulement chez le MJ en action),
   placement des nouveaux secrets, déplacer / relier / texte et style d'un lien / hypothèse / suppression avec ses liens / annuler,
   pas de redessin pendant un geste, changement venu d'ailleurs, Visiteur en lecture, « Voir sur la Trame », recherche générale, mobile, « nouveau », reprise de l'artefact. */
function demoDocs(){const ch=(id,court,o)=>({...GEN.run(`newChar(${JSON.stringify(id)},${JSON.stringify(court)},${JSON.stringify(court)},"PJ")`),...o});
  const sl=(txt,o)=>({txt,pts:3,...o});
  return {'meta/schema':{v:2},
    'players/lorenzo':{id:'lorenzo',nom:'Lorenzo',role:'MJ',persos:['kerian']},
    'players/anne':{id:'anne',nom:'Anne',role:'Joueur',persos:['sloan']},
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

(async()=>{
  const srv=await serve(),base='http://127.0.0.1:'+srv.address().port;
  let browser;try{browser=await chromium.launch();}catch(e){browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});}
  try{
    const db=fakeDb(JSON.parse(JSON.stringify(DOCS)));
    console.log('Joueur (Anne)');
    {const {page,errs,ctx}=await open(browser,base,db,'anne');
      await go(page,"S.view='univers';S.uni='home'");
      ok(await E(page,()=>{const g=[...document.querySelectorAll('.ux2grp')].find(x=>/Récit/.test(x.querySelector('.pgrp').textContent));const L=[...g.querySelectorAll('[data-act=uni]')].map(b=>b.dataset.v);return L.indexOf('trame')===L.indexOf('secrets')+1&&/1 fil · 1 hypothèse/.test(g.textContent);}),'Univers › Récit : « La Trame » après Secrets, « 1 fil · 1 hypothèse »');
      await enter(page);
      ok(await E(page,()=>{const r=document.getElementById('trRoot');return !!r&&r.closest('#trHost')&&document.body.classList.contains('trfull')&&/Univers/.test(document.querySelector('.crumb').textContent);}),'page plein écran sous l\'en-tête, fil d\'Ariane « Univers »');
      ok(await E(page,()=>document.querySelectorAll('#trRoot .trcard').length===4&&document.querySelectorAll('#trRoot .trcard.is-echo').length===1&&document.querySelectorAll('#trRoot .trnote').length===1&&document.querySelectorAll('#trRoot .trzone').length===1&&document.querySelectorAll('#trRoot .trev').length===1),'3 secrets + 1 apparition, 1 hypothèse, 1 zone, 1 époque');
      ok(await E(page,()=>{const h=document.getElementById('trRoot').innerHTML;return !/zorglub/.test(h)&&!/Puits muet/.test(h)&&/La Lanterne/.test(h)&&!/url\(#trH/.test(document.getElementById('trCards').innerHTML);}),'joueur : ni texte ni titre préparé, aucun segment hachuré');
      ok(await E(page,()=>/souterrains/.test(document.getElementById('trLinks').innerHTML)),'lien et son texte affichés');
      ok(!!trDoc(db,'pos-3')&&trDoc(db,'pos-3').par==='anne','nouveau secret placé et enregistré (pos-3)');
      /* déplacer un médaillon */
      let a=await ctr(page,'s1');await drag(page,a,{x:a.x+90,y:a.y+40});
      let p=trDoc(db,'pos-1');ok(p&&Math.abs(p.x-100-90/await E(page,()=>TR.view.k))<3&&p.mpar==='anne'&&p.par==='anne'&&p.modif>'2026-12-02','déplacer : pos-1 enregistré (mpar, modif)');
      /* pas de redessin pendant un geste */
      a=await ctr(page,'s2');await page.mouse.move(a.x,a.y);await page.mouse.down();await page.mouse.move(a.x+30,a.y+10,{steps:3});
      const same=await E(page,()=>{const r=document.getElementById('trRoot'),el=r.querySelector('[data-id="s2"]');S._force=true;render();return r.isConnected&&el.isConnected&&TR_PEND===true;});
      await page.mouse.move(a.x+60,a.y+20,{steps:3});await page.mouse.up();await page.waitForTimeout(300);
      ok(same&&await E(page,()=>TR_PEND===false&&!!document.querySelector('#trRoot [data-id="s2"]')),'render() pendant un geste : rien n\'est détruit, redessin repris à la fin');
      /* relier deux secrets avec l'outil Lien, texte, style */
      await page.keyboard.press('l');a=await ctr(page,'s1');let b=await ctr(page,'s3');await drag(page,a,b,10);
      ok(await E(page,()=>document.getElementById('trLed').style.display==='block'),'lien créé : saisie du texte ouverte');
      await page.keyboard.type('fratrie');await page.keyboard.press('Enter');await page.waitForTimeout(300);
      let L=db.list('trame').filter(r=>/^lien-/.test(r.id)&&r.data.b==='s3');ok(L.length===1&&L[0].data.a==='s1'&&L[0].data.lab==='fratrie','lien s1 → s3 enregistré avec son texte');
      ok(await E(page,()=>TR.tool==='link'),'l\'outil Lien reste actif');
      await page.keyboard.press('v');
      ok(await E(page,()=>document.getElementById('trLtb').classList.contains('is-on')),'barre du lien affichée');
      await page.click('#trLtb [data-lt=color][data-v="#b5452f"]');await page.click('#trLtb [data-lt=arrow][data-v=end]');await page.waitForTimeout(250);
      L=db.list('trame').filter(r=>r.id===L[0].id);ok(L[0].data.color==='#b5452f'&&L[0].data.arrow==='end','couleur et flèche enregistrées');
      /* hypothèse par double-clic dans le vide */
      const vp=await E(page,()=>{const r=document.getElementById('trVp').getBoundingClientRect();return {x:r.left+r.width-260,y:r.top+180};});
      await page.mouse.dblclick(vp.x,vp.y);await page.waitForTimeout(200);await page.keyboard.type('Une piste');await E(page,()=>document.activeElement.blur());await page.waitForTimeout(300);
      const H=db.list('trame').filter(r=>/^hyp-/.test(r.id)&&r.data.txt==='Une piste');ok(H.length===1,'double-clic dans le vide : hypothèse créée et enregistrée');
      /* supprimer une hypothèse emporte ses liens */
      a=await ctr(page,'hyp-h1');await page.mouse.click(a.x,a.y);await page.keyboard.press('Delete');await page.waitForTimeout(300);
      ok(!trDoc(db,'hyp-h1')&&!trDoc(db,'lien-l1')&&db.writes.includes('-trame/hyp-h1')&&db.writes.includes('-trame/lien-l1'),'Suppr : hypothèse et son lien supprimés');
      await page.keyboard.press('Control+z');await page.waitForTimeout(300);
      ok(!!trDoc(db,'hyp-h1')&&!!trDoc(db,'lien-l1')&&trDoc(db,'lien-l1').lab==='souterrains','Ctrl+Z : hypothèse et lien rétablis');
      /* un secret ne se retire pas */
      a=await ctr(page,'s3');await page.mouse.click(a.x,a.y);await page.keyboard.press('Delete');await page.waitForTimeout(250);
      ok(!!trDoc(db,'pos-3')&&await E(page,()=>/ne se retire pas/.test(document.getElementById('trMsg').textContent)),'Suppr sur un secret : refusé');
      /* changement venu d'ailleurs */
      await E(page,()=>{S.trame={...S.trame,'hyp-x9':{txt:'Venue d\'ailleurs',x:900,y:700,par:'lorenzo',mpar:'lorenzo',cree:'2026-12-12T08:00:00.000Z',modif:'2026-12-12T08:00:00.000Z'}};render();});
      ok(await E(page,()=>/Venue d'ailleurs/.test(document.getElementById('trCards').textContent)),'modification d\'un autre joueur affichée');
      /* double-clic sur un secret : fiche de lecture + Ouvrir dans Secrets */
      a=await ctr(page,'s1');await page.mouse.dblclick(a.x,a.y);await page.waitForTimeout(200);
      ok(await E(page,()=>{const p=document.getElementById('trPan');return p.classList.contains('is-on')&&/flamme bleue/.test(p.textContent)&&!/zorglub/.test(p.textContent)&&!!p.querySelector('[data-act=lnk][data-t=secret][data-n="1"]');}),'double-clic : fiche de lecture (révélé seulement) et « Ouvrir dans Secrets »');
      await page.click('#trPan [data-act=lnk]');await page.waitForTimeout(300);
      ok(await E(page,()=>S.uni==='secrets'&&S.sec===1&&!document.getElementById('trRoot')&&!document.body.classList.contains('trfull')),'« Ouvrir dans Secrets » : page du secret, Trame quittée');
      /* « Voir sur la Trame » depuis un secret */
      await go(page,"S.sec=2");await page.click('[data-act=tmGo][data-n="2"]');await page.waitForTimeout(500);
      ok(await E(page,()=>S.uni==='trame'&&TR.hlF&&TR.hlF.includes('s2')&&TR.hlF.length===2),'« Voir sur la Trame » : la Trame centrée sur le secret et ses apparitions');
      /* recherche générale */
      await E(page,()=>{srOpen();const i=document.getElementById('srchQ');i.value='communiquent';i.dispatchEvent(new Event('input',{bubbles:true}));});await page.waitForTimeout(200);
      ok(await E(page,()=>{const r=document.querySelector('#srchRes [data-t=trame][data-id="hyp-h1"]');return !!r&&/La Trame/.test(document.getElementById('srchRes').textContent);}),'recherche générale : l\'hypothèse est trouvée');
      await page.click('#srchRes [data-t=trame][data-id="hyp-h1"]');await page.waitForTimeout(500);
      ok(await E(page,()=>S.uni==='trame'&&TR.sel==='hyp-h1'),'résultat de recherche : ouvre la Trame sur l\'hypothèse');
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs.join(' | '):''));await ctx.close();}
    console.log('MJ (Lorenzo)');
    {const {page,errs,ctx}=await open(browser,base,db,'lorenzo');await enter(page);
      ok(await E(page,()=>{const h=document.getElementById('trRoot').innerHTML;return /Puits muet/.test(h)&&/url\(#trHvmin\)/.test(document.getElementById('trCards').innerHTML);}),'MJ en action : titre préparé et segment préparé hachuré');
      const a=await ctr(page,'s1');await page.mouse.dblclick(a.x,a.y);await page.waitForTimeout(200);
      ok(await E(page,()=>/zorglub/.test(document.getElementById('trPan').textContent)&&/préparé/.test(document.getElementById('trPan').textContent)),'MJ : texte préparé dans la fiche, marqué « préparé »');
      await go(page,"S.asView='joueur'");await page.waitForTimeout(200);
      ok(await E(page,()=>!/zorglub|Puits muet/.test(document.getElementById('trRoot').innerHTML)),'« Voir comme un joueur » : le préparé disparaît');
      ok(!Object.keys(db.get('meta/secrets')).includes('trame')&&!db.list('trame').some(r=>/zorglub|Puits muet/.test(JSON.stringify(r.data))),'aucun contenu de secret recopié dans « trame »');
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs.join(' | '):''));await ctx.close();}
    console.log('Visiteur');
    {const {page,errs,ctx}=await open(browser,base,db,null,null,{'xp.visit':'1'});await enter(page);const n0=db.writes.length;
      ok(await E(page,()=>document.getElementById('trRoot').classList.contains('is-ro')&&/Lecture seule/.test(document.getElementById('trSt').textContent)&&getComputedStyle(document.querySelector('#trTools .trtl-link')).display==='none'),'lecture seule : outils de création masqués');
      const a=await ctr(page,'s1');await drag(page,a,{x:a.x+120,y:a.y+60});await page.keyboard.press('Delete');
      const b=await E(page,()=>{const r=document.getElementById('trVp').getBoundingClientRect();return {x:r.left+r.width-200,y:r.top+200};});await page.mouse.dblclick(b.x,b.y);await page.waitForTimeout(300);
      ok(db.writes.length===n0&&!db.list('trame').some(r=>/^hyp-/.test(r.id)&&!r.data.txt),'Visiteur : glisser, Suppr et double-clic n\'écrivent rien');
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs.join(' | '):''));await ctx.close();}
    console.log('Nouveautés et mobile');
    {const {page,errs,ctx}=await open(browser,base,db,'anne',{width:390,height:820},{'xp.trSeen':JSON.stringify(['1:titre','1:vm:0'])});
      await go(page,"S.view='univers';S.uni='home'");
      ok(await E(page,()=>/1 nouveau/.test(document.querySelector('[data-act=uni][data-v=trame]').textContent)),'tuile : « 1 nouveau » (indice révélé depuis la dernière visite)');
      await enter(page);
      ok(await E(page,()=>!!document.querySelector('#trRoot [data-id="s2"] .trnew')&&!document.querySelector('#trRoot [data-id="s1"] .trnew')),'pastille « nouveau » sur le secret concerné');
      ok(await E(page,()=>{const t=document.getElementById('trTools').getBoundingClientRect(),r=document.getElementById('trRoot').getBoundingClientRect();return t.bottom>r.bottom-120&&getComputedStyle(document.querySelector('#trTools .trtl-zone')).display==='none'&&getComputedStyle(document.querySelector('#trTools .trmore')).display!=='none';}),'mobile : palette en bas, Zone et Main sous « ⋯ »');
      await page.click('#trTools .trmore');ok(await E(page,()=>getComputedStyle(document.querySelector('#trTools .trtl-zone')).display!=='none'),'« ⋯ » montre Zone et Main');
      await go(page,"S.uni='home'");await go(page,"S.uni='trame'");
      ok(await E(page,()=>!document.querySelector('#trRoot .trnew')),'nouvelle visite : plus de pastille');
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs.join(' | '):''));await ctx.close();}
    console.log('Reprise de l\'artefact');
    {const {page,errs,ctx}=await open(browser,base,fakeDb(JSON.parse(JSON.stringify(DOCS))),'anne');
      const R=await E(page,()=>trFromCarte({v:4,eras:[{id:'e1',name:'Antiquité',x:40}],secrets:[{id:'sAb',n:4,x:10.4,y:20,els:[{txt:'ne doit pas passer'}],echo:[{id:'aXy1',x:300,y:20}]}],
        notes:[{id:'n1',x:5,y:6,txt:'idée'}],links:[{id:'l1',a:'sAb',b:'n1',pts:[[1,2]],color:'#23395b',dash:'dash',arrow:'both',lab:'?',lt:.3,aa:1.2},{id:'l2',a:'sAb',b:'zz'}],zones:[{id:'z1',name:'Nord',x:0,y:0,w:300,h:200,c:'#4f8f6a'}]}));
      const K=Object.keys(R);
      ok(R['pos-4'].x===10&&K.some(k=>/^app-/.test(k)&&R[k].n===4)&&K.some(k=>/^hyp-/.test(k))&&K.some(k=>/^ep-/.test(k))&&K.some(k=>/^zone-/.test(k)),'conversion : positions, apparitions, hypothèses, époques, zones');
      const l=K.filter(k=>/^lien-/.test(k));ok(l.length===1&&R[l[0]].a==='s4'&&/^hyp-/.test(R[l[0]].b)&&R[l[0]].arrow==='both'&&R[l[0]].lt===.3,'conversion : liens recâblés, lien orphelin écarté');
      ok(!JSON.stringify(R).includes('ne doit pas passer'),'conversion : aucun texte de secret recopié');
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs.join(' | '):''));await ctx.close();}
  }catch(e){fails++;console.log('  ✗ exception : '+(e&&e.stack||e));}
  finally{await browser.close();srv.close();console.log(fails?`\n${fails} échec(s)`:'\nTout est bon.');process.exit(fails?1:0);}
})();
