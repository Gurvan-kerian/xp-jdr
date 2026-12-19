/* Chronique : événement joué en plusieurs périodes (16/12/2026). Usage : node tests/periodes.test.js — données inventées. SHOTS=dossier pour des captures. */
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
const PER=[{id:'p1',debut:{a:1900,m:4,j:12},duree:3,desc:'Arrivée au lieu @[fiche:f-lieu|Vieux phare].'},{id:'p2',debut:{a:1900,m:4,j:27},duree:2,desc:''},{id:'p3',debut:{a:1900,m:5,j:8},duree:1,desc:'Le dénouement zinzolin.'}];
const DOCS={'meta/schema':{v:2},'players/lorenzo':{id:'lorenzo',nom:'Lorenzo',role:'MJ',persos:[]},'players/gaston':{id:'gaston',nom:'Gaston',role:'Joueur',gestion:true,persos:[]},'players/anne':{id:'anne',nom:'Anne',role:'Joueur',persos:[]},
  'meta/calendrier':{date:{a:1900,m:5,j:10}},
  'fiches/f-ev1':fi('f-ev1','Le manoir',{per:PER,desc:'Résumé général.'}),'fiches/f-ev2':fi('f-ev2','Une visite',{type:'Interscénario',debut:{a:1900,m:4,j:20},duree:1,desc:'Ancien texte.'}),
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
  const shot=async(p,n)=>{if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,n+'.png')});};
  const go=(p,js)=>p.evaluate(js=>{(0,eval)(js);S._force=true;render();return document.getElementById('app').innerText;},js);
  const LIST="S.view='univers';S.uni='chron';S.fi=null;S.chPage=null;S.chV='liste';",EV=id=>`S.view='univers';S.uni='evenement';S.fi='${id}';`;
  try{
    for(const [me,vp,lab] of [['lorenzo',{width:390,height:844},'MJ téléphone'],['gaston',{width:1280,height:900},'gestion ordinateur'],['anne',{width:390,height:844},'joueur téléphone'],['visit',{width:1280,height:900},'Visiteur ordinateur']]){
      console.log(lab);const V=me==='visit',db=fakeDb(JSON.parse(JSON.stringify(DOCS)));const {page,errs,ctx}=await open(browser,base,db,V?'anne':me,vp);
      if(V)await page.evaluate(()=>{S.visit=true;});
      await go(page,LIST);
      const rows=await page.evaluate(()=>[...document.querySelectorAll('.chrow.ux2ch')].map(r=>({t:r.innerText.replace(/\s+/g,' '),p:(r.querySelector('.chper')||{}).textContent||''})));
      ok(rows.map(r=>r.p).join('|')==='3/3|2/3||1/3','liste : une ligne par période, à sa date ('+rows.map(r=>r.p||'-').join(' ')+')');
      ok(/12 – 14 avril/.test(rows[3].t)&&/27 – 28 avril/.test(rows[1].t),'liste : dates de la période');
      ok(await page.evaluate(()=>/Voir 2 éléments/.test(document.querySelector('.chflt').textContent)),'filtres : événement compté une fois');
      await shot(page,me+'-liste');
      await go(page,"S.chV='mois';S.chM={a:1900,m:4};");
      const bars=await page.evaluate(()=>[...document.querySelectorAll('.chb.sc')].map(b=>b.textContent.trim()).filter(Boolean));
      ok(bars.join('|')==='01 · 1/3|01 · 2/3','mois : une barre par période ('+bars.join('|')+')');
      ok(await page.evaluate(()=>document.querySelectorAll('.chb.sc').length)===5,'mois : rien entre les périodes');
      await shot(page,me+'-mois');
      const T=await go(page,EV('f-ev1'));
      ok(/12 avril – 8 mai 1900 · 3 périodes/.test(T),'page : étendue');ok(/Résumé général/.test(T)&&/dénouement/.test(T),'page : résumé général et résumés des périodes');
      ok(await page.evaluate(()=>document.querySelectorAll('.chpe').length===3&&!!document.querySelector('.chpe .lk, .chpe a, .chpe [data-act="lnk"]')),'page : trois périodes, lien « @ » actif');
      ok(/12 – 14 avril 1900/.test(T)&&/27 – 28 avril 1900/.test(T),'page : dates courtes');
      await go(page,LIST);await page.click('.chrow.ux2ch:has-text("2/3")');await wait(page,400);ok(await page.evaluate(()=>{const r=document.getElementById('chpe-p2');return S.fi==='f-ev1'&&!!r&&r.getBoundingClientRect().top<innerHeight;}),'ligne « 2/3 » : ouvre sur la période');
      ok(await page.evaluate(()=>document.querySelectorAll('.chpe [data-act="chTxt"]').length)===(V?0:3),V?'Visiteur : aucun bouton':'page : crayon ou « + Résumé » par période');
      ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'page : pas de débordement');
      await shot(page,me+'-page');
      const X=await page.evaluate(()=>({m:fiMentions('fiche','f-lieu').map(x=>x.prec).join(),e:(chLastEnd()||{}).d,n:xpNextN('Scénario'),ml:chPerMore(S.fiches['f-ev1'])}));
      ok(X.m==='Résumé','mentions : lien d\'un résumé de période');ok(X.e.m===5&&X.e.j===8,'fin du dernier événement : dernière période');ok(X.n===2,'un seul numéro de scénario');ok(X.ml===' + 2 périodes','libellé « + 2 périodes »');
      ok(await page.evaluate(()=>srRun('zinzolin').T.some(x=>x.where==='Résumé de la période 3')),'recherche globale : résumé d\'une période');
      if(V){ok(!errs.length,'aucune erreur '+errs.join(' | '));await ctx.close();continue;}
      /* résumé d'une période */
      await page.click('.chpe:nth-child(2) [data-act="chTxt"]');await wait(page);ok(/Résumé de la période 2/.test(await sheet(page)),'fenêtre du résumé de la période 2');
      await page.click('#fiEd');await page.keyboard.type('Retour de nuit.');await page.click('[data-act="chTxtSave"]');await wait(page);
      let f=db.get('fiches/f-ev1');ok(f.per[1].desc==='Retour de nuit.'&&f.per[0].desc===PER[0].desc&&f.desc==='Résumé général.','résumé enregistré sur la bonne période');
      /* ajout sur un événement simple, période antérieure */
      await go(page,EV('f-ev2'));await page.click('[data-act="chEvEd"]');await wait(page);ok(!/Période 1/.test(await sheet(page)),'un seul bloc de date au départ');
      await page.click('[data-act="chPerAdd"]');await wait(page);await page.fill('[data-fin="q2_j"]','31');await page.click('[data-act="chEvSave"]');await wait(page);
      ok(/Période 2 : ce jour/.test(await sheet(page)),'date impossible refusée');
      await page.fill('[data-fin="q2_j"]','2');await page.fill('[data-fin="q2_duree"]','2');ok(/jusqu'au/.test(await page.textContent('[data-chprev="q2_fin"]')),'aperçu de la fin');
      await shot(page,me+'-fenetre');
      await page.click('[data-act="chEvSave"]');await wait(page);f=db.get('fiches/f-ev2');
      ok(f.per.length===2&&f.debut.j===2&&f.duree===2&&f.per[1].debut.j===20&&f.n===1&&f.desc==='Ancien texte.','périodes rangées par date, début = la plus ancienne, reste intact');
      /* résumés saisis dans la fenêtre : plusieurs éditeurs */
      await page.click('[data-act="chEvEd"]');await wait(page);
      await page.click('.fied[data-ek="d"]');await page.keyboard.type('Veille.');await page.click('.fied[data-ek="q1_"]');await page.keyboard.type('Le jour dit.');
      ok(await page.evaluate(()=>document.querySelectorAll('#fiEd').length===1&&document.querySelectorAll('#fiSug').length===1&&document.getElementById('fiEd').dataset.ek==='q1_'),'un seul éditeur actif');
      await page.keyboard.type(' @Vieux');await wait(page);ok(await page.evaluate(()=>!document.getElementById('fiSug').hidden),'« @ » dans le résumé d\'une période');await page.keyboard.press('Enter');
      await page.click('[data-act="chPerAdd"]');await wait(page);ok(/Veille\./.test(await sheet(page))&&/Le jour dit\./.test(await sheet(page)),'ajout d\'une période : textes gardés');
      await page.click('[data-act="chPerDel"]:last-of-type >> nth=-1');await wait(page);await page.click('[data-act="chPerDelOk"]');await wait(page);
      await page.click('[data-act="chEvSave"]');await wait(page);f=db.get('fiches/f-ev2');
      ok(f.per.length===2&&f.per[0].desc==='Veille.'&&/^Le jour dit\. @\[fiche:f-lieu\|Vieux phare\]/.test(f.per[1].desc)&&!f.lieux,'résumés enregistrés, lieux intacts '+JSON.stringify(f.per.map(p=>p.desc)));
      /* réouverture sans changement : résumés gardés */
      await go(page,EV('f-ev1'));await page.click('[data-act="chEvEd"]');await wait(page);await page.click('[data-act="chEvSave"]');await wait(page);f=db.get('fiches/f-ev1');
      ok(f.per.map(p=>p.id+p.desc.length).join()===`p1${PER[0].desc.length},p2${'Retour de nuit.'.length},p3${PER[2].desc.length}`,'réenregistrement : résumés gardés');
      /* retraits jusqu'à une période */
      await page.click('[data-act="chEvEd"]');await wait(page);await page.click('[data-act="chPerDel"][data-v="d"]');await wait(page);ok(/Son résumé sera supprimé/.test(await sheet(page)),'avertissement avant retrait');
      await page.click('[data-act="chPerDelOk"]');await wait(page);await page.click('[data-act="chPerDel"][data-v="d"]');await wait(page);await page.click('[data-act="chPerDelOk"]');await wait(page);
      await page.click('[data-act="chEvSave"]');await wait(page);f=db.get('fiches/f-ev1');
      ok(!f.per&&f.debut.m===5&&f.debut.j===8&&f.duree===1&&f.desc==='Résumé général.\n\nLe dénouement zinzolin.','une seule période : son résumé rejoint le résumé général');
      /* création en deux périodes */
      await go(page,LIST);await page.click('[data-act="chEvNew"]');await wait(page);await page.fill('#jrNm','Nouveau');await page.click('[data-act="chPerAdd"]');await wait(page);await page.fill('[data-fin="q1_j"]','25');await page.click('[data-act="chEvSave"]');await wait(page);
      const N=db.rows.map(r=>r.data).find(x=>x&&x.nom==='Nouveau');ok(N&&N.per&&N.per.length===2,'création avec deux périodes');
      ok(!errs.length,'aucune erreur '+errs.join(' | '));await ctx.close();}
  }finally{await browser.close();srv.close();}
  console.log(fails?fails+' échec(s)':'Tout est conforme');process.exit(fails?1:0);
})();
