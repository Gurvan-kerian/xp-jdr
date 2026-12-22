/* Mise en page des textes à éditeur « @ » (22/12/2026) : boutons Sous-titre et Séparateur, affichage. Usage : node tests/mise-en-page.test.js — données inventées. SHOTS=dossier pour des captures. */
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



const MEP='Avant.\n## Le grenier\nAprès.\n***\nFin.';
Object.assign(DOCS,{
  'fiches/f-lieu':{id:'f-lieu',genre:'lieu',nom:'Vieux phare',vis:'rev',eye:{desc:true,sait:true},desc:MEP,sait:[{id:'i1',txt:MEP,rev:true,par:'anne',cree:now}],cree:now,modif:now},
  'fiches/f-cp':{id:'f-cp',genre:'campagne',nom:'Exposition',desc:MEP,actes:[{id:'a1',nom:'Un',desc:MEP,vis:'rev'}],vis:'rev',eye:{desc:true,sait:true},par:'lorenzo',cree:now,modif:now},
  'chars/pn1':{...GEN.run('newChar("pn1","Basile","Basile","PNJ")'),vis:'rev',por:{desc:MEP}},
  'journaux/j1':{id:'j1',genre:'journal',type:'Notes',perso:'kerian',parts:['kerian'],nom:'Carnet',pub:true,desc:MEP,cree:now,ent:[{id:'e1',nom:'Un',txt:MEP,pc:'kerian',cree:now}]}});
(async()=>{
  const srv=await serve(),base='http://127.0.0.1:'+srv.address().port;
  let browser;try{browser=await chromium.launch();}catch(e){browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});}
  const shot=async(p,n)=>{if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,n+'.png')});};
  const go=(p,js)=>p.evaluate(js=>{(0,eval)(js);S._force=true;render();return document.getElementById('app').innerHTML;},js);
  const vu=h=>/<h4 class="fih">Le grenier<\/h4>/.test(h)&&/class="fisep"/.test(h)&&!/## |\*\*\*/.test(h);
  try{for(const [me,vp] of [['lorenzo',{width:1280,height:900}],['anne',{width:390,height:844}]]){
    console.log(me);const db=fakeDb(JSON.parse(JSON.stringify(DOCS))),{page,errs,ctx}=await open(browser,base,db,me,vp);
    const FI=(g,id)=>`S.dlg=null;S.view='univers';S.uni='${g}';S.fi='${id}';S.nav=[];`;
    ok(await page.evaluate(m=>{const h=fiRich(m);return /fih/.test(h)&&/fisep/.test(h);},MEP),'fiRich : codes toujours lus');
    ok(await page.evaluate(m=>srPlain(m).replace(/\s+/g,' ')==='Avant. Le grenier Après. Fin.',MEP),'extrait de recherche sans les codes');
    ok(vu(await go(page,FI('lieu','f-lieu'))),'fiche de lieu : description et « Ce que l\'on sait »');await shot(page,me+'-lieu');
    ok(vu(await go(page,FI('campagne','f-cp'))),'campagne et acte');
    ok(vu(await go(page,"navGo({t:'perso',id:'pn1'});")),'PNJ : description');
    ok(vu(await go(page,"S.view='sheet';S.sel='kerian';S.shTab='jour';S.jrSel='j';S.jrOpen='j1';")),'journal');await shot(page,me+'-journal');
    /* fenêtres : boutons présents et opérants */
    const K={fiTxt:"{fid:'f-lieu',b:'desc'}",fiSpec:"{fid:'f-lieu',iid:'',sid:'s9',nom:''}",pnTxt:"{cid:'pn1',b:'desc'}",jrHead:"{cid:'kerian',id:'',genre:'journal',nom:'',type:'',qt:'perso',parts:['kerian'],pub:false,jg:false}",
      chCp:"{id:'',nom:'',vis:'rev'}",chAc:"{cid:'f-cp',aid:'',nom:'',vis:'rev'}",chAg:"{id:'',nom:'',plus:false}",chSc:"{ev:'f-ev1',id:'',nom:'',per:'p1',pj:[]}",chTxt:"{fid:'f-ev1',b:'desc'}"};
    if(me==='lorenzo')Object.assign(K,{chFe:"{id:'',nom:'',mode:'fixe',a:1900,j:'',m:'',nbj:'1'}"});
    for(const k in K){await go(page,FI('lieu','f-lieu')+`fiOpenDlg({kind:'${k}',txt:'',...${K[k]}});`);await wait(page);
      if(!await page.evaluate(()=>!!document.querySelector('#sheetRoot #fiEd'))){ok(false,k+' : fenêtre non ouverte');continue;}
      await page.click('#fiEd');await page.keyboard.type('Titre');await page.click('.gatool [data-edins="h"]');await page.keyboard.press('Enter');await page.keyboard.type('Suite');await page.click('.gatool [data-edins="s"]');await page.keyboard.type('Fin');
      const t=await page.evaluate(()=>S.dlg.txt);ok(t==='## Titre\nSuite\n***\nFin',k+(t==='## Titre\nSuite\n***\nFin'?'':' '+JSON.stringify(t)));if(k==='fiTxt')await shot(page,me+'-fen');}
    /* enregistrement d'une fiche */
    await go(page,FI('lieu','f-lieu')+"fiAct('fiEd',{b:'desc'},S.fiches['f-lieu']);");await wait(page);
    if(await page.evaluate(()=>!!document.getElementById('fiEd')))ok(await page.evaluate(()=>fiSer(document.getElementById('fiEd')))===MEP,'réouverture : texte inchangé');
    /* événement : « Lieux » sans boutons, résumé de période avec */
    await go(page,"S.dlg=null;S.view='univers';S.uni='evenement';S.fi='f-ev1';");await page.evaluate(()=>document.querySelector('[data-act="chEvEd"]').click());await wait(page);
    const L=await page.evaluate(()=>{const q=document.querySelector('#sheetRoot .fied[data-ek="lieux"]');q.focus();return document.querySelector('.gaeds').hidden;});ok(L,'champ Lieux : pas de mise en page');
    await page.click('#sheetRoot .fied[data-ek]:not([data-ek="lieux"])');ok(await page.isVisible('.gatool [data-edins="h"]'),'résumé de période : boutons');await page.click('.gatool [data-edins="s"]');ok(await page.evaluate(()=>/\*\*\*/.test(document.getElementById('fiEd').innerText)),'résumé de période : séparateur');
    /* scène à embranchements : une barre par texte, sans clic préalable dans le champ */
    await go(page,"S.dlg=null;");await page.evaluate(()=>{const d=document.createElement('div');d.id='emx';d.innerHTML=emEd('dep','','Départ')+emEd('tr','Un','Tronc');document.body.prepend(d);window.EMI=[];d.addEventListener('input',e=>EMI.push(e.target.dataset.emk));});
    await page.evaluate(()=>{const b=[...document.querySelectorAll('#emx [data-edins="s"]')][1];b.click();});
    const X=await page.evaluate(()=>[...document.querySelectorAll('#emx .fied')].map(fiSer).concat([EMI.join()]));ok(X[0]===''&&X[1].trim()==='Un\n***'&&/tr/.test(X[2])&&!/dep/.test(X[2]),'embranchements : bon champ, saisie signalée '+JSON.stringify(X));
    ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'pas de débordement');
    ok(!errs.length,'aucune erreur '+errs.join(' | '));await ctx.close();}
  }catch(e){fails++;console.log(e);}
  await browser.close();srv.close();console.log(fails?fails+' échec(s)':'Tout est vert');process.exit(fails?1:0);})();
