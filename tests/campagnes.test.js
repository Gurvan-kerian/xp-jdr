/* Chronique : campagnes, actes, suites de périodes consécutives, titres de période, scènes sur plusieurs jours (19/12/2026).
   Usage : node tests/campagnes.test.js — données inventées. SHOTS=dossier pour des captures. */
const fs=require('fs'),path=require('path'),http=require('http');
const {loadApp}=require('./harness.js');
let chromium;try{({chromium}=require('playwright'));}catch(e){({chromium}=require('/opt/npm-tools/node_modules/playwright'));}
const ROOT=path.join(__dirname,'..');
let fails=0;const ok=(c,m)=>{if(c)console.log('  ✓ '+m);else{fails++;console.log('  ✗ '+m);}};
const now='2026-11-27T09:00:00.000Z';
const GEN=loadApp(ROOT,['config','engine','modele']);
const ch=(id,court)=>({...GEN.run(`newChar(${JSON.stringify(id)},${JSON.stringify(court)},${JSON.stringify(court)},"PJ")`),race:'Elfe'});
const PIX='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const BIGPIX=PIX;const BIG={n:0};
const ev=(id,nom,n,o)=>({id,genre:'evenement',nom,type:'Scénario',n,debut:{a:1900,m:3,j:12},duree:1,vis:'rev',par:'lorenzo',cree:now,modif:now,desc:'',pj:['c-pj1'],...o});
const D=(m,j)=>j?{a:1900,m,j}:{a:1900,m};
const DOCS={'meta/schema':{v:2},'players/lorenzo':{id:'lorenzo',nom:'Lorenzo',role:'MJ',persos:[]},'players/gaston':{id:'gaston',nom:'Gaston',role:'Joueur',gestion:true,persos:[]},'players/anne':{id:'anne',nom:'Anne',role:'Joueur',persos:[]},
  'meta/calendrier':{date:{a:1900,m:5,j:10}},
  'chars/c-pj1':ch('c-pj1','Rowena'),
  'fiches/f-c1':{id:'f-c1',genre:'campagne',nom:"L'Exposition",desc:'Axe majeur de la campagne vermillon.',actes:[{id:'a1',nom:'Les invitations',desc:'',vis:'rev'},{id:'a2',nom:'Le pavillon',desc:'Acte du pavillon.',vis:'rev'},{id:'a3',nom:'Acte escarboucle',desc:'Préparé.',vis:'prep'}],vis:'rev',eye:{desc:true,sait:true},par:'lorenzo',cree:now,modif:now},
  'fiches/f-c2':{id:'f-c2',genre:'campagne',nom:'Le complot',desc:'',actes:[],vis:'prep',eye:{desc:true,sait:true},par:'lorenzo',cree:now,modif:now},
  'fiches/f-s8':ev('f-s8','Les cartons',8,{debut:D(3,12),duree:4,camp:'f-c1',acte:'a1'}),
  'fiches/f-s9':ev('f-s9','Le Palais',9,{camp:'f-c1',acte:'a1',debut:D(4,2),duree:3,per:[{id:'q1',debut:D(4,2),duree:3,desc:''},{id:'q2',debut:D(4,20),duree:3,desc:''},{id:'q3',debut:D(4,23),duree:3,desc:''}]}),
  'fiches/f-s10':ev('f-s10','Le pavillon des fées',10,{camp:'f-c1',acte:'a2',debut:D(5,1),duree:4,per:[{id:'r1',nom:"L'arrivée",debut:D(5,1),duree:4,desc:'Arrivée.'},{id:'r2',nom:'Les nuits',debut:D(5,5),duree:5,desc:''},{id:'r3',debut:D(5,10),duree:3,desc:''}]}),
  'fiches/f-s11':ev('f-s11','Sans date',11,{camp:'f-c1',acte:'a2',debut:undefined}),
  'fiches/f-s12':ev('f-s12','Complot caché',12,{camp:'f-c2',debut:D(3,20)}),
  'fiches/f-s14':ev('f-s14','Juin caché',14,{camp:'f-c1',acte:'a3',debut:D(6,1)}),
  'fiches/f-i7':ev('f-i7','Le bal',7,{type:'Interscénario',debut:D(4,14)}),
  'fiches/f-i8':ev('f-i8','Le lendemain',8,{type:'Interscénario',debut:D(3,16)}),
  'fiches/f-i9':ev('f-i9','Flou',9,{type:'Interscénario',debut:D(2),per:[{id:'u1',debut:D(2),duree:1,desc:''},{id:'u2',debut:D(3,1),duree:1,desc:''}]}),
  'fiches/f-sc1':{id:'f-sc1',genre:'scene',ev:'f-s10',per:'r1',nom:'Deux jours au Champ-de-Mars',debut:D(5,2),duree:2,pj:['c-pj1'],desc:'Texte.',vis:'rev',par:'anne',cree:now,modif:now}};
delete DOCS['fiches/f-s11'].debut;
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
  const shot=async(p,n)=>{if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,n+'.png'),fullPage:true});};
  const go=(p,js)=>p.evaluate(js=>{(0,eval)(js);S._force=true;render();return document.getElementById('app').innerText;},js);
  const act=(p,a,d)=>p.evaluate(([a,d])=>{chAct(a,d||{});S._force=true;render();return document.getElementById('app').innerText;},[a,d]);
  const LIST="S.view='univers';S.uni='chron';S.fi=null;S.chPage=null;S.chV='liste';S.chCp='';S.chTs=[];S.chPj=[];";
  const rowsOf=p=>p.evaluate(()=>[...document.querySelectorAll('.chrow.ux2ch')].map(r=>({id:r.dataset.id,p:r.dataset.p||'',t:r.innerText.replace(/\s+/g,' '),tag:(r.querySelector('.chper')||{}).textContent||''})));
  try{
    for(const [me,vp,lab] of [['lorenzo',{width:390,height:844},'MJ téléphone'],['anne',{width:390,height:844},'joueur téléphone'],['gaston',{width:1280,height:900},'gestion ordinateur'],['visit',{width:1280,height:900},'Visiteur ordinateur']]){
      console.log(lab);const V=me==='visit',MJ=me==='lorenzo',db=fakeDb(JSON.parse(JSON.stringify(DOCS)));const {page,errs,ctx}=await open(browser,base,db,V?'anne':me,vp);
      if(V)await page.evaluate(()=>{S.visit=true;});
      /* Frise : Liste */
      await go(page,LIST);let R=await rowsOf(page);
      const of=id=>R.filter(r=>r.id===id);
      ok(of('f-s10').length===1&&!of('f-s10')[0].tag&&!of('f-s10')[0].p,'liste : 3 périodes consécutives = une ligne, sans repère');
      ok(/1er – 12 mai/.test(of('f-s10')[0].t),'liste : étendue de la suite');
      ok(of('f-s9').map(r=>r.tag).sort().join('|')==='1/3|2-3/3','liste : périodes 1 | 2-3 → « 1/3 » et « 2-3/3 » ('+of('f-s9').map(r=>r.tag).join(' ')+')');
      ok(of('f-s9').find(r=>r.tag==='1/3').p==='q1'&&!of('f-s9').find(r=>r.tag==='2-3/3').p,'liste : ouverture sur la période seulement si la ligne en couvre une');
      ok(of('f-i9').length===2,'liste : période sans jour jamais fusionnée');
      ok(of('f-s8').length===1&&of('f-i8').length===1,'liste : deux événements collés restent séparés');
      ok(/L'Exposition · Acte II/.test(of('f-s10')[0].t)&&/L'Exposition · Acte I\b/.test(of('f-s8')[0].t),'liste : mention « Campagne · Acte »');
      ok(MJ===/Le complot/.test(of('f-s12')[0].t)||(!MJ&&me==='gaston'&&!/Le complot/.test(of('f-s12')[0].t)),MJ?'liste : MJ voit la campagne préparée':'liste : campagne préparée absente');
      ok(MJ?/Acte III/.test(of('f-s14')[0].t):(/L'Exposition/.test(of('f-s14')[0].t)&&!/Acte/.test(of('f-s14')[0].t)),MJ?'liste : MJ voit l\'acte préparé':'liste : acte préparé absent (campagne seule)');
      await shot(page,me+'-liste');
      /* titre de période sur une ligne d'une seule période */
      const T2=await page.evaluate(()=>{const f=clone(S.fiches['f-s9']);f.per[0].nom='Premier soir';S.fiches={...S.fiches,[f.id]:f};S._force=true;render();return [...document.querySelectorAll('.chrow.ux2ch[data-id="f-s9"]')].map(r=>r.innerText).join('|');});
      ok(/Premier soir/.test(T2),'liste : titre de la période sous le nom (ligne d\'une période)');
      /* Mois */
      await go(page,"S.chV='mois';S.chM={a:1900,m:5};");
      const bars=await page.evaluate(()=>[...document.querySelectorAll('.chb.sc')].map(b=>b.textContent.trim()).filter(x=>x&&x!=='\u00a0'));
      ok(bars.filter(b=>/^10/.test(b)).length>=1&&bars.filter(b=>/^10/.test(b)).every(b=>b==='10'),'mois : une barre continue, sans repère ('+bars.join('|')+')');
      await go(page,"S.chM={a:1900,m:4};");
      const b4=await page.evaluate(()=>[...document.querySelectorAll('.chb.sc')].map(b=>b.textContent.trim()).filter(x=>x&&x!=='\u00a0'));
      ok(b4.includes('09 · 1/3')&&b4.includes('09 · 2-3/3'),'mois : deux barres pour 1 | 2-3 ('+b4.join('|')+')');
      /* Filtres */
      await go(page,LIST+"S.chCp='c:f-c1';");R=await rowsOf(page);
      ok(R.length&&R.every(r=>['f-s8','f-s9','f-s10','f-s11','f-s14'].includes(r.id)),'filtre campagne : ses événements seulement');
      ok(!(await page.evaluate(()=>document.querySelectorAll('.chrow.fe,.chrow.an,.chrow.ag').length)),'filtre campagne : ni fêtes ni rendez-vous');
      await go(page,LIST+"S.chCp='a:f-c1:a2';");R=await rowsOf(page);ok(R.map(r=>r.id).sort().join()==='f-s10,f-s11','filtre acte');
      await go(page,LIST+"S.chCp='hors';");R=await rowsOf(page);const H=[...new Set(R.map(r=>r.id))].sort().join();
      ok(H===(MJ?'f-i7,f-i8,f-i9':'f-i7,f-i8,f-i9,f-s12'),'filtre « Hors campagne » ('+H+')');
      ok(await page.evaluate(()=>/Filtres · 1/.test(document.querySelector('.chflt summary').textContent)),'filtre compté');
      const opts=await page.evaluate(()=>{S.chFo=true;S._force=true;render();const s=document.getElementById('chCpF');return s?[...s.options].map(o=>o.textContent):[];});
      ok(opts.includes("L'Exposition")&&opts.some(o=>/Acte II · Le pavillon/.test(o))&&(MJ===opts.includes('Le complot')),'filtre : liste des campagnes et actes selon le profil');
      await act(page,'chFltOff');ok(await page.evaluate(()=>S.chCp===''),'« Tout effacer » vide le filtre Campagne');
      /* Récit */
      let T=await go(page,LIST+"S.chV='recit';");
      ok(/Récit/.test(T)&&await page.evaluate(()=>document.querySelectorAll('.chcpc').length)===(MJ?3:2),'récit : cartes des campagnes visibles + Hors campagne');
      ok(/ACTE I · LES INVITATIONS/i.test(T)&&/ACTE II · LE PAVILLON/i.test(T),'récit : actes dans leur ordre');
      ok(MJ===/escarboucle/i.test(T),MJ?'récit : acte préparé visible du MJ':'récit : acte préparé absent');
      ok(MJ?/Caché/.test(T):true,'récit : acte préparé marqué « Caché »');
      const st=await page.evaluate(()=>Object.fromEntries([...document.querySelectorAll('.chrc')].map(r=>[r.dataset.id,r.querySelector('.chst').textContent])));
      ok(st['f-s10']==='Joué'&&st['f-s11']==='À venir'&&(!st['f-s14']||st['f-s14']==='À venir'),'récit : état Joué / À venir selon la date du jeu');
      ok(MJ?true:(await page.evaluate(()=>[...document.querySelectorAll('.chcpc')].some(c=>/Hors campagne/.test(c.innerText)&&/Complot caché/.test(c.innerText)))),'récit : événement d\'une campagne préparée rangé hors campagne');
      ok(MJ?true:/Sans acte/i.test(T),'récit : événement d\'un acte préparé rangé « Sans acte »');
      const ord=await page.evaluate(()=>[...document.querySelectorAll('.chcpc')][0].innerText);ok(/Exposition/.test(ord),'récit : campagne la plus récente en tête');
      ok(V===!(await page.evaluate(()=>!!document.querySelector('[data-act="chCpNew"]'))),V?'Visiteur : pas de « + Campagne »':'récit : « + Campagne »');
      await page.evaluate(()=>{S.fiFold={...S.fiFold,'cpa-a1':true};S._force=true;render();});ok(!(await page.evaluate(()=>!!document.querySelector('.chrc[data-id="f-s8"]'))),'récit : acte repliable');
      await page.evaluate(()=>{S.fiFold={...S.fiFold,'cpa-a1':false};});
      await go(page,"S.chTs=['in'];");ok(await page.evaluate(()=>document.querySelectorAll('.chcpc').length)===1,'récit : filtre Types appliqué (campagnes sans résultat masquées)');
      await go(page,"S.chTs=[];");
      await shot(page,me+'-recit');
      /* Page de campagne */
      T=await page.evaluate(()=>{navGo({t:'fiche',id:'f-c1'});S._force=true;render();return document.getElementById('app').innerText;});
      ok(await page.evaluate(()=>S.uni==='campagne'&&S.fi==='f-c1'),'page de campagne ouverte par un lien');
      ok(/Campagne/.test(T)&&/L'Exposition/.test(T)&&/vermillon/.test(T),'page : en-tête et résumé');
      ok(/12 mars – 12 mai 1900|12 mars – 1er juin 1900/.test(T),'page : étendue calculée');
      ok(/2 \/ 2 joués/.test(T),'page : « n / m joués » par acte');
      ok(await page.evaluate(()=>document.querySelectorAll('.chstp').length)===(MJ?5:5),'page : étapes des événements');
      ok(await page.evaluate(()=>!!document.querySelector('.chdot.on')&&!!document.querySelector('.chdot:not(.on)')),'page : point plein (joué) et vide (à venir)');
      ok(V===!(await page.evaluate(()=>!!document.querySelector('[data-act="chCpAt"]'))),V?'Visiteur : lecture seule':'page : « + Rattacher un événement »');
      ok(MJ===(await page.evaluate(()=>!!document.querySelector('[data-act="chCpEye"]'))),MJ?'page : œil du MJ':'page : pas d\'œil');
      ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'page : pas de débordement');
      await shot(page,me+'-campagne');
      /* Page d'événement */
      T=await go(page,"S.view='univers';S.uni='evenement';S.fi='f-s10';");
      ok(/L'Exposition/.test(T)&&/Acte II · Le pavillon/.test(T),'événement : fil d\'Ariane « Campagne › Acte »');
      ok(/1er mai – 12 mai 1900 · 3 périodes/.test(T),'événement : en-tête « étendue · n périodes »');
      ok(/L'arrivée/.test(T)&&/Les nuits/.test(T),'événement : titres des périodes');
      ok(await page.evaluate(()=>{const b=document.querySelector('.chsc[data-id="f-sc1"] .chdd');return !!b&&/2–3/.test(b.textContent);}),'scène sur 2 jours : « 2–3 »');
      T=await go(page,"S.uni='scene';S.fi='f-sc1';");ok(/du mercredi 2 mai au jeudi 3 mai 1900/.test(T),'page de scène : plage de dates');
      const X=await page.evaluate(()=>({a:chEvShort(S.fiches['f-s10']),b:chEvShort(S.fiches['f-s9']),c:chEvShort(S.fiches['f-s10'],true),m:chPerMore(S.fiches['f-s10'])}));
      ok(X.a==='1er – 12 mai'&&X.c==='1er – 12 mai 1900'&&X.m==='','listes (Feuilleton, Histoire, Secrets) : étendue si d\'un seul tenant');
      ok(X.b==='2 – 4 avril + 2 périodes','listes : début « + n périodes » s\'il y a des trous');
      /* Recherche, mentions, « @ » */
      const SR=await page.evaluate(()=>({a:srRun('pavillon').N.some(x=>x.sub==='Acte · L\'Exposition'),e:srRun('escarboucle').N.length,c:srRun('complot').N.some(x=>x.o.id==='f-c2'),v:srRun('vermillon').T.some(x=>x.o.id==='f-c1'),s:fiSugList('Expo').some(x=>x.kind==='Campagne')}));
      ok(SR.a,'recherche : acte trouvé, mène à la campagne');ok(MJ?SR.e>0:SR.e===0,MJ?'recherche : acte préparé (MJ)':'recherche : acte préparé introuvable');
      ok(MJ===SR.c,MJ?'recherche : campagne préparée (MJ)':'recherche : campagne préparée introuvable');ok(SR.v,'recherche : résumé de campagne');ok(SR.s,'« @ » : campagne proposée');
      if(V){ok(!(await act(page,'chCpNew')).includes('Nouvelle campagne')&&!(await page.evaluate(()=>S.dlg)),'Visiteur : aucune création');ok(!errs.length,'aucune erreur '+errs.join(' | '));await ctx.close();continue;}
      /* Fenêtre de l'événement : campagne et acte */
      await go(page,"S.view='univers';S.uni='evenement';S.fi='f-i7';");await act(page,'chEvEd');
      ok(await page.evaluate(()=>!!document.getElementById('chCpS')&&!document.getElementById('chAcS')),'fenêtre : champ Campagne, pas d\'Acte sans campagne');
      await page.selectOption('#chCpS','f-c1');await page.waitForTimeout(200);
      ok(await page.evaluate(()=>!!document.getElementById('chAcS')&&[...document.getElementById('chAcS').options].length===(S.fiches['f-c1'].actes.filter(a=>isGest()||a.vis==='rev').length+1)),'fenêtre : actes visibles de la campagne choisie');
      await page.selectOption('#chAcS','a2');await act(page,'chEvSave');
      ok(await page.evaluate(()=>S.fiches['f-i7'].camp==='f-c1'&&S.fiches['f-i7'].acte==='a2'),'enregistrement : campagne et acte');
      await act(page,'chEvEd');await page.selectOption('#chCpS','');await page.waitForTimeout(150);ok(await page.evaluate(()=>S.dlg.acte===''),'changer de campagne vide l\'acte');
      await act(page,'chEvSave');ok(await page.evaluate(()=>!S.fiches['f-i7'].camp&&!S.fiches['f-i7'].acte),'« Aucune » : rattachement retiré');
      if(!MJ){await go(page,"S.view='univers';S.uni='evenement';S.fi='f-s14';");await act(page,'chEvEd');await act(page,'chEvSave');
        ok(await page.evaluate(()=>S.fiches['f-s14'].acte==='a3'&&S.fiches['f-s14'].camp==='f-c1'),'acte préparé gardé quand un joueur enregistre');
        await go(page,"S.view='univers';S.uni='evenement';S.fi='f-s12';");await act(page,'chEvEd');ok(await page.evaluate(()=>!document.getElementById('chCpS')),'campagne préparée : champ masqué');await act(page,'chEvSave');
        ok(await page.evaluate(()=>S.fiches['f-s12'].camp==='f-c2'),'campagne préparée gardée');}
      /* Titres de période et chevauchement */
      await go(page,"S.view='univers';S.uni='evenement';S.fi='f-s9';");await act(page,'chEvEd');
      await page.fill('#chPnd','Ouverture');await page.dispatchEvent('#chPnd','input');
      await page.evaluate(()=>{const g=S.dlg,k=g.pers[0].k;g[k+'j']='3';});await act(page,'chEvSave',{});
      ok(await page.evaluate(()=>S.dlg&&S.dlg.ovAsk===true&&/se chevauchent/.test(document.getElementById('sheetRoot').innerText)),'chevauchement : avertissement');
      await act(page,'chEvSave',{ov:'1'});
      ok(await page.evaluate(()=>!S.dlg&&S.fiches['f-s9'].per.some(p=>p.nom==='Ouverture')&&S.fiches['f-s9'].per.some(p=>p.debut.j===3)),'« Enregistrer quand même » ; titre de période enregistré');
      /* Scène sur plusieurs jours */
      await go(page,"S.view='univers';S.uni='evenement';S.fi='f-s10';");await act(page,'chScNew',{ev:'f-s10',p:'r2'});
      ok(await page.evaluate(()=>!document.getElementById('chScDuW').hidden),'scène : durée affichée avec un jour');
      await page.fill('[data-fin="dj"]','');await page.dispatchEvent('[data-fin="dj"]','input');ok(await page.evaluate(()=>document.getElementById('chScDuW').hidden),'scène : durée masquée sans jour');
      await page.evaluate(()=>{const g=S.dlg;g.nom='Trois nuits';g.dj='5';g.duree='3';g.pj=['c-pj1'];g.notif=false;});await act(page,'chScSave');
      ok(await page.evaluate(()=>{const s=Object.values(S.fiches).find(x=>x.nom==='Trois nuits');return !!s&&s.duree===3&&s.per==='r2';}),'scène : durée enregistrée');
      ok(await page.evaluate(()=>{const s=Object.values(S.fiches).find(x=>x.nom==='Trois nuits');S.fi=s.id;chAct('chScEd',{});const r=S.dlg.duree==='3';S.dlg=null;return r;}),'scène : durée reprise à la modification');
      /* Campagne : création, actes, rattachement, suppression */
      await go(page,LIST+"S.chV='recit';");await act(page,'chCpNew');
      ok(MJ===(await page.evaluate(()=>/Préparée \(MJ seul\)/.test(document.getElementById('sheetRoot').innerText))),MJ?'création : choix « Préparée » (MJ)':'création : pas de choix de visibilité');
      await page.evaluate(()=>{S.dlg.nom='Nouvelle saga';});await act(page,'chCpSave');
      const nc=await page.evaluate(()=>{const c=Object.values(S.fiches).find(x=>x.nom==='Nouvelle saga');return c&&{id:c.id,vis:c.vis,open:S.fi===c.id&&S.uni==='campagne'};});
      ok(nc&&nc.vis==='rev'&&nc.open,'création : campagne révélée, page ouverte');
      await page.evaluate(()=>{for(const n of ['Un','Deux','Trois']){chAct('chAcEd',{i:''});S.dlg.nom=n;chAct('chAcSave',{});}S._force=true;render();}); /* sans aller-retour : l'historique du navigateur peut refermer une fenêtre entre deux appels */
      {const L=await page.evaluate(id=>S.fiches[id].actes.map(a=>a.nom).join(),nc.id);ok(L==='Un,Deux,Trois','actes ajoutés dans l\'ordre ('+L+')');}
      await wait(page,600);const a3id=await page.evaluate(id=>(S.fiches[id].actes[2]||{}).id,nc.id);
      await act(page,'chAcEd',{i:a3id});await page.evaluate(()=>{S.dlg.pos='0';});await act(page,'chAcSave');
      ok(await page.evaluate(id=>S.fiches[id].actes.map(a=>a.nom).join()==='Trois,Un,Deux',nc.id),'acte déplacé (position)');
      await act(page,'chCpAt');await page.evaluate(id=>{S.dlg.evt='f-i8';S.dlg.acte=S.fiches[id].actes[0].id;},nc.id);await act(page,'chCpAtSave');
      ok(await page.evaluate(id=>S.fiches['f-i8'].camp===id&&S.fiches['f-i8'].acte===S.fiches[id].actes[0].id,nc.id),'rattachement depuis la page de campagne');
      await act(page,'chAcEd',{i:a3id});await act(page,'chSet',{k:'confirm',v:'1'});ok(await page.evaluate(()=>/1 événement reste/.test(document.getElementById('sheetRoot').innerText)),'suppression d\'acte : avertissement');
      await act(page,'chAcDel');ok(await page.evaluate(id=>S.fiches['f-i8'].camp===id&&!S.fiches['f-i8'].acte&&S.fiches[id].actes.length===2,nc.id),'acte supprimé : événement gardé dans la campagne, sans acte');
      T=await act(page,'chCpDel',{v:'ask'});ok(/ne sont pas supprimé|n'est pas supprimé|ne sont pas supprimés/.test(T)||/perd seulement/.test(T),'suppression de campagne : confirmation');
      await act(page,'chCpDel',{v:'ok'});ok(await page.evaluate(id=>!S.fiches[id]&&!!S.fiches['f-i8']&&!S.fiches['f-i8'].camp,nc.id),'campagne supprimée : événements gardés, sans campagne');
      if(MJ){await page.evaluate(()=>{navGo({t:'fiche',id:'f-c1'});});await act(page,'chAcEye',{i:'a3'});ok(await page.evaluate(()=>S.fiches['f-c1'].actes[2].vis==='rev'),'œil d\'acte : révélé');
        await act(page,'chCpEye');ok(await page.evaluate(()=>S.fiches['f-c1'].vis==='prep'),'œil de campagne : préparée');await act(page,'chCpEye');ok(await page.evaluate(()=>S.chCpRev==='f-c1'),'révéler : confirmation');await act(page,'chCpEye',{v:'ok'});ok(await page.evaluate(()=>S.fiches['f-c1'].vis==='rev'),'campagne révélée');}
      else{ok(await page.evaluate(()=>{S.fi='f-c1';S.uni='campagne';return !chCpCanDel(S.fiches['f-c1']);}),'joueur : pas de suppression d\'une campagne qui a un acte préparé');}
      ok(!errs.length,'aucune erreur '+errs.join(' | '));await ctx.close();}
  }catch(e){fails++;console.log('  ✗ exception '+e.stack);}
  await browser.close();srv.close();console.log(fails?fails+' échec(s)':'Tout est conforme');process.exit(fails?1:0);})();
