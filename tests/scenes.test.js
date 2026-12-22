/* Chronique : scènes d'un événement (17/12/2026). Usage : node tests/scenes.test.js — données inventées. SHOTS=dossier pour des captures. */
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



const TS=fs.readFileSync(path.join(ROOT,'notify-index.ts'),'utf8');
const scNotifTo=new Function(TS.slice(TS.indexOf('// [scNotifTo:début]'),TS.indexOf('// [scNotifTo:fin]')).replace('(rows: any[], sId: string, from: any): any','(rows, sId, from)')+';return scNotifTo;')();
(async()=>{
  console.log('Destinataires');
  {const rows=Object.entries(DOCS).map(([k,data])=>{const i=k.indexOf('/');return {coll:k.slice(0,i),id:k.slice(i+1),data};});let R=scNotifTo(rows,'s1','lorenzo');
    ok(R.to.sort().join()==='anne,paul'&&R.body==='Le Docte a ajouté « Le bal » à Le manoir'&&R.hash==='#sc-s1','scène du MJ → joueurs de tous les PJ (22/12)');
    ok(scNotifTo(rows,'s1','anne').to.join()==='paul','jamais l\'auteur');ok(!scNotifTo(rows,'s3','lorenzo').to.includes('marc'),'joueur parti exclu');ok(scNotifTo(rows,'f-ev1','x')===null&&scNotifTo(rows,'zz','x')===null,'autre fiche ou inconnue → rien');}
  const srv=await serve(),base='http://127.0.0.1:'+srv.address().port;
  let browser;try{browser=await chromium.launch();}catch(e){browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});}
  const shot=async(p,n,full)=>{if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,n+'.png'),fullPage:!!full});};
  const go=(p,js)=>p.evaluate(js=>{(0,eval)(js);S._force=true;render();return document.getElementById('app').innerText;},js);
  const EV=id=>`S.view='univers';S.uni=S.fiches['${id}'].genre;S.fi='${id}';S.nav=[];`;
  const names=p=>p.evaluate(()=>[...document.querySelectorAll('.chsc .chtx b')].map(b=>b.textContent).join('|'));
  const clk=(p,sel)=>p.evaluate(sel=>{const b=document.querySelector(sel);if(!b)throw new Error('absent : '+sel);b.click();},sel);
  try{
    for(const [me,vp,lab] of [['lorenzo',{width:390,height:844},'MJ téléphone'],['gaston',{width:1280,height:900},'gestion ordinateur'],['anne',{width:390,height:844},'joueur téléphone'],['visit',{width:1280,height:900},'Visiteur ordinateur']]){
      console.log(lab);NOTIF.length=0;const V=me==='visit',db=fakeDb(JSON.parse(JSON.stringify(DOCS)));const {page,errs,ctx}=await open(browser,base,db,V?'anne':me,vp);if(V)await page.evaluate(()=>{S.visit=true;});
      let T=await go(page,EV('f-ev1'));
      ok(await names(page)==='Arrivée|Le bal|Les cartes|La course','scènes par période puis par date (période disparue ou absente : selon la date)');
      ok(await page.evaluate(()=>document.querySelectorAll('#chpe-p1 .chsc').length===1&&document.querySelectorAll('#chpe-p2 .chsc').length===3),'chaque scène sous sa période');
      ok(/Tous les PJ/.test(T)&&/Kerian, Sloan/.test(T)&&/4 scènes/.test(T),'PJ présents, « Tous les PJ », nombre');
      ok(await page.evaluate(()=>!!document.querySelector('.fisep')),'résumé : séparateur');
      ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'pas de débordement');await shot(page,me+'-sc-ev',true);
      await clk(page,'#chpe-p2 .chpeb');await wait(page);
      ok(await page.evaluate(()=>{const e=document.getElementById('chpe-p2');return /3 scènes/.test(e.innerText)&&!e.querySelector('.chsc,.firich,[data-act="chScNew"],[data-act="chTxt"]')&&e.querySelector('.chpeb').getAttribute('aria-expanded')==='false'&&document.querySelectorAll('#chpe-p1 .chsc').length===1;}),'période repliée : en-tête et nombre de scènes, l\'autre inchangée');await shot(page,me+'-sc-repli',true);
      await clk(page,'.chscf [data-v="rowen"]');await wait(page);ok(await page.evaluate(()=>/1 scène(?!s)/.test(document.getElementById('chpe-p2').innerText)&&!document.querySelector('#chpe-p2 .chsc')),'repliée : reste repliée, nombre selon le filtre');await clk(page,'.chscf [data-v=""]');await wait(page);
      await go(page,"S.uni='chron';S.fi=null;S.chPage=null;S.chV='liste';");await clk(page,'.chrow.ux2ch[data-p="p2"]');await wait(page,200);ok(await names(page)==='Arrivée|Le bal|Les cartes|La course','depuis la Liste : période dépliée');
      await clk(page,'#chpe-p1 .rbchev');await wait(page);await clk(page,'#chpe-p1 .chpeb');await wait(page);ok(await page.evaluate(()=>document.querySelectorAll('#chpe-p1 .chsc').length===1),'flèche et en-tête : replier puis déplier');
      await clk(page,'.chscf [data-v="rowen"]');await wait(page);ok(await names(page)==='Arrivée|Les cartes','filtre par PJ');
      await clk(page,'.chscf [data-v="kerian"]');await wait(page);await clk(page,'.chsc[data-id="s1"]');await wait(page);
      T=await page.evaluate(()=>document.getElementById('app').innerText);
      ok(/Scène 2 sur 3 avec Kerian/.test(T)&&await page.evaluate(()=>document.querySelector('.chscnav .chnx').dataset.id==='s4'),'lecture : suivante dans le fil du PJ');
      ok(await page.evaluate(()=>document.querySelector('.chread .fih').textContent==='Kerian'&&document.querySelectorAll('.chread .fisep').length===1&&!!document.querySelector('.chread .lk')),'lecture : sous-titre, séparateur, lien');
      ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'lecture : pas de débordement');await shot(page,me+'-sc-page',true);
      await clk(page,'.chscpos [data-act="chScF"]');await wait(page);ok(/Scène 2 sur 4/.test(await txt(page)),'suivre toutes les scènes');
      await clk(page,'.chscnav .chnx');await wait(page);ok(await page.evaluate(()=>S.fi==='s2'),'scène suivante');
      await clk(page,'[data-act="chScUp"]');await wait(page);ok(await page.evaluate(()=>S.fi==='f-ev1'),'retour à l\'événement');
      const X=await page.evaluate(()=>({r:srRun('zinzolin').T.map(x=>x.g+x.sub+x.where),n:srRun('le bal').N.map(x=>x.sub),m:fiMentions('fiche','f-lieu').map(x=>x.nom),s:fiSugList('bal').map(x=>x.kind),h:hmNews().L.length,ev:chEvs().length,n1:xpNextN('Scénario')}));
      ok(X.r.join()==='evenementScène · Le manoirTexte'&&X.n.includes('Scène · Le manoir'),'recherche : titre et texte ('+X.r+')');ok(X.m.includes('Le manoir › Le bal'),'mentions');ok(X.s.join()==='Scène','lien « @ » vers une scène');ok(X.ev===2&&X.n1===2,'ni événement ni numéro en plus');
      T=await go(page,"S.view='sheet';S.sel='kerian';S.shTab='jour';S.jrSel='f';").catch(()=>'' );
      const F=await page.evaluate(()=>{const d=document.createElement('div');d.innerHTML=chFeuil(S.chars.rowen);return {a:[...d.querySelectorAll('.chfsc button')].map(b=>b.dataset.id+b.dataset.pj).join(),n:d.querySelectorAll('.chfu').length};});
      ok(F.a==='s3rowen,s2rowen'&&F.n===1,'Feuilleton : scènes du PJ');
      if(V){await go(page,EV('f-ev1'));ok(await page.evaluate(()=>!document.querySelector('[data-act="chScNew"],[data-act="chTxt"]')),'Visiteur : lecture seule');await go(page,EV('s1'));ok(await page.evaluate(()=>!document.querySelector('[data-act="chScEd"],[data-act="chScDel"]')),'Visiteur : ni crayon ni corbeille');ok(!errs.length,'aucune erreur '+errs.join(' | '));await ctx.close();continue;}
      /* ajout */
      await go(page,"S.chScF=null;"+EV('f-ev1'));await clk(page,'#chpe-p2 [data-act="chScNew"]');await wait(page);
      ok(await page.evaluate(()=>S.dlg.per==='p2'&&S.dlg.dj==='30'&&S.dlg.dm==='4'),'nouvelle scène : période et date proposées');
      await clk(page,'[data-act="chScSave"]');await wait(page);ok(/titre est obligatoire/.test(await sheet(page)),'titre obligatoire');
      await page.fill('#jrNm','La cave');await clk(page,'[data-act="chScSave"]');await wait(page);ok(/au moins un PJ/.test(await sheet(page)),'PJ obligatoire');
      await page.click('#fiEd');await page.keyboard.type('Premier pas');await page.click('[data-edins="h"]');
      ok(await page.evaluate(()=>S.dlg.txt)==='## Premier pas','bouton Sous-titre : début de la ligne');await page.keyboard.type('.');await page.keyboard.press('Enter');await page.keyboard.type('Suite.');await page.click('[data-edins="s"]');await page.keyboard.type('Fin.');
      ok(await page.evaluate(()=>S.dlg.txt)==='## Premier pas.\nSuite.\n***\nFin.','bouton Séparateur '+JSON.stringify(await page.evaluate(()=>S.dlg.txt)));
      await clk(page,'.jrparts [data-v="*"]');await wait(page);ok(await page.evaluate(()=>S.dlg.pj.length===3&&/Suite/.test(document.getElementById('fiEd').innerText)),'« Tous » : PJ de l\'événement, texte gardé');
      await shot(page,me+'-sc-form');await clk(page,'[data-act="chScSave"]');await wait(page,3000);
      const N=db.rows.map(r=>r.data).find(x=>x&&x.nom==='La cave');ok(N&&N.genre==='scene'&&N.ev==='f-ev1'&&N.per==='p2'&&N.pj.length===3&&N.par===me,'scène enregistrée à part');
      ok(NOTIF.length===1&&NOTIF[0].kind==='scene'&&NOTIF[0].sId===N.id&&NOTIF[0].from===me,'une notification');ok(await page.evaluate(id=>S.fi===id,N.id),'ouverte après l\'ajout');
      /* modification : pas de notification, période changée */
      await clk(page,'[data-act="chScEd"]');await wait(page);await page.selectOption('#chScP','p1');await clk(page,'[data-act="chScSave"]');await wait(page,2800);ok(db.get('fiches/'+N.id).per==='p1'&&db.get('fiches/'+N.id).desc===N.desc&&NOTIF.length===1,'modification sans notification, texte intact');
      await clk(page,'[data-act="chScDel"][data-v="ask"]');await wait(page);await clk(page,'[data-act="chScDel"][data-v="ok"]');await wait(page);ok(!db.get('fiches/'+N.id)&&await page.evaluate(()=>S.fi==='f-ev1'),'suppression d\'une scène');
      /* événement sans période, notification décochée */
      await go(page,EV('f-ev2'));ok(/Compléter/.test(await txt(page))&&!/Scènes/.test(await txt(page)),'événement simple : seulement « + Scène »');await clk(page,'[data-act="chScNew"]');await wait(page);ok(await page.evaluate(()=>!document.getElementById('chScP')),'pas de choix de période');
      await page.fill('#jrNm','Seule');await clk(page,'.jrparts [data-v="sloan"]');await wait(page);await page.uncheck('[data-fin="notif"]');await clk(page,'[data-act="chScSave"]');await wait(page,2800);ok(NOTIF.length===1,'« Notifier » décoché : rien');
      T=await go(page,EV('f-ev2'));ok(/Seule/.test(T)&&/Ancien texte/.test(T)&&await names(page)==='Seule','bloc Scènes, résumé intact');
      ok(await page.evaluate(()=>{S.view='gains';S._force=true;const b=document.createElement('button');b.dataset.act='xpDelAsk';b.dataset.id='se1';document.body.append(b);b.click();b.remove();return S.xpDelEv===false;}),'session supprimée : événement avec scènes gardé par défaut');await page.evaluate(()=>{S.xpDel=null;});
      /* suppression de l'événement */
      await go(page,EV('f-ev1'));await clk(page,'[data-act="chDelAsk"]');await wait(page);ok(/Ses 4 scènes seront supprimées/.test(await txt(page)),'suppression annoncée des scènes');await clk(page,'[data-act="chDelOk"]');await wait(page);
      ok(!['f-ev1','s1','s2','s3','s4'].some(i=>db.get('fiches/'+i)),'événement et scènes supprimés');
      ok(!errs.length,'aucune erreur '+errs.join(' | '));await ctx.close();}
    console.log('Notification');{const db=fakeDb(JSON.parse(JSON.stringify(DOCS)));const {page,errs,ctx}=await open(browser,base,db,'anne',null,'#sc-s1');await page.evaluate(()=>{window.__openSc='s1';S._force=true;render();});await wait(page);ok(await page.evaluate(()=>S.fi==='s1'&&S.uni==='scene'),'adresse #sc-… : ouvre la scène');ok(!errs.length,'aucune erreur '+errs.join(' | '));await ctx.close();}
  }finally{await browser.close();srv.close();}
  console.log(fails?fails+' échec(s)':'Tout est conforme');process.exit(fails?1:0);
})();
