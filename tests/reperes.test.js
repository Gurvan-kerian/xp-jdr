/* Lot 5 — Cartes : repères (29/11/2026). Données inventées.
   1. Calculs : types de départ, type d'un repère (par défaut : fiche rattachée ; typ), famille comme cible.
   2. Navigateur : fenêtre Repère (type, nouveau type, bibliothèque), pastille et bulle, fiche de famille « Sur la carte »,
      Paramètres › Cartes (types : renommer, picto, fusion), infobulle des dérivées en thème sombre ; aucune erreur. */
const fs=require('fs'),path=require('path'),http=require('http');
const {loadApp,setDocs}=require('./harness.js');
let chromium;try{({chromium}=require('playwright'));}catch(e){({chromium}=require('/opt/npm-tools/node_modules/playwright'));}
const ROOT=path.join(__dirname,'..');
let fails=0;const ok=(c,m)=>{if(c)console.log('  ✓ '+m);else{fails++;console.log('  ✗ '+m);}};
const GEN=loadApp(ROOT,['config','engine','modele']);
const now='2026-11-26T20:00:00.000Z';
const fi=(id,genre,nom,o)=>({id,genre,nom,type:'',parent:'',kanka:'',vis:'rev',eye:{desc:true,sait:true,pers:true,orgs:true,obj:true,carte:true},desc:'',sait:[],notes:'',par:'lorenzo',cree:now,modif:now,...o});
function demoDocs(){const ch=(id,court,type,o)=>({...GEN.run(`newChar(${JSON.stringify(id)},${JSON.stringify(court)},${JSON.stringify(court)},${JSON.stringify(type)})`),...o});
  return {'meta/schema':{v:2},
    'players/lorenzo':{id:'lorenzo',nom:'Lorenzo',role:'MJ',persos:[]},
    'players/anne':{id:'anne',nom:'Anne',role:'Joueur',persos:['sloan']},
    'chars/sloan':ch('sloan','Sloan','PJ',{race:'Elfe',traits:[]}),
    'chars/ismael':ch('ismael','Ismael','PNJ',{race:'Elfe',rang:'Cador'}),
    'chars/cache':ch('cache','Inconnu','PNJ',{race:'Elfe',rang:'Cador',vis:'prep'}),
    'fiches/paris':fi('paris','lieu','Paris',{type:'Ville'}),
    'fiches/cercle':fi('cercle','lieu','Cercle de jeu',{parent:'paris'}),
    'fiches/secret':fi('secret','lieu','Repaire secret',{vis:'prep',eye:{}}),
    'fiches/cp':fi('cp','carte','Paris',{type:'Ville',lieu:'paris',iw:2000,ih:1000,ech:{ax:0,ay:0.5,bx:0.5,by:0.5,l:5,u:'km'}}),
    'fiches/fam':fi('fam','famille','Aldébard',{}),
    'fiches/cq':fi('cq','carte','Montmartre',{parent:'cp',iw:1000,ih:1000}),
    'fiches/cz':fi('cz','carte','Carte préparée',{vis:'prep',eye:{}}),
    'fiches/r1':{id:'r1',genre:'rep',carte:'cp',x:.5,y:.5,nom:'Cercle',cat:'pub',cib:{s:'fiche',id:'cercle'},note:'Tenu par @[perso:ismael|Ismael]',vis:'rev',par:'lorenzo'},
    'fiches/r2':{id:'r2',genre:'rep',carte:'cp',x:.2,y:.2,nom:'Repaire',cat:'dan',cib:{s:'fiche',id:'secret'},vis:'rev',par:'lorenzo'},
    'fiches/r3':{id:'r3',genre:'rep',carte:'cp',x:.3,y:.3,nom:'Préparé',cat:'fee',vis:'prep',par:'lorenzo'},
    'fiches/r4':{id:'r4',genre:'rep',carte:'cp',x:.6,y:.1,nom:'Ismael',cat:'pub',cib:{s:'perso',id:'ismael'},vis:'rev',par:'lorenzo'},
    'fiches/r5':{id:'r5',genre:'rep',carte:'cp',x:.7,y:.2,nom:'Montmartre',cat:'pub',cib:{s:'carte',id:'cq'},vis:'rev',par:'lorenzo'},
    'fiches/r6':{id:'r6',genre:'rep',carte:'cz',x:.5,y:.5,nom:'Sur carte préparée',cat:'pub',vis:'rev',par:'lorenzo'},
    'fiches/t1':{id:'t1',genre:'traj',carte:'cp',pts:[[0,0],[0.25,0]],nom:'Ligne droite',coul:'#1d6b66',vis:'rev',par:'anne'},
    'gains/all':{events:[]}};}
const DOCS=demoDocs();
console.log('1. Calculs');
{const app=loadApp(ROOT,['config','engine','modele','migrations','core','vues','univers','fiches','chronique','planning','parametres','donnees']),r=c=>app.run(c);
  setDocs(app,DOCS);
  r(`toast=function(){};persistDel=function(){};S.fiches={};for(const k in __docs)if(k.startsWith('fiches/'))S.fiches[k.slice(7)]=JSON.parse(JSON.stringify(__docs[k]));S.fichesReady=true;S.ptr={};S.caCfg=null;`);
  ok(r(`caTypes().length`)===8&&r(`caTypes().map(t=>t.id).join()`)==='lieu,pnj,org,evenement,objet,carte,famille,libre','8 types de départ');
  ok(r(`caRepTyp(S.fiches.r1).id`)==='lieu'&&r(`caRepTyp(S.fiches.r4).id`)==='pnj'&&r(`caRepTyp(S.fiches.r3).id`)==='libre','type par défaut = fiche rattachée');
  ok(r(`Object.keys(CA_PICS).length`)===55&&r(`CA_PIC_TH.length`)===7,'bibliothèque : 55 pictos, 7 thèmes');
  ok(r(`CA_PIC_TH[1][1].includes('bibliotheque')&&CA_PIC_TH[1][1].includes('cite')&&CA_PICS.cite[0]==='Cité'`),'lot 5 bis : Bibliothèque et Cité dans Bâtiments');
  ok(r(`CA_TY.some(x=>x[0]==='famille')`)&&/Aldébard/.test(r(`caCibOpts('famille','','cp')`)),'famille comme cible');
  r(`S.caCfg={types:caTypes().concat([{id:'cab',nom:'Cabaret',pic:'taverne'}])};S.fiches.r1.typ='cab';`);
  ok(r(`caRepTyp(S.fiches.r1).nom`)==='Cabaret'&&r(`caPinSvg(caRepTyp(S.fiches.r1).pic)`).includes(r(`CA_PICS.taverne[1]`).slice(0,30)),'typ : nom et picto du type');
}
const TYPES={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.json':'application/json','.jpg':'image/jpeg'};
function serve(){return new Promise(res=>{const s=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);const f=path.join(ROOT,u==='/'?'index.html':u);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
  s.listen(0,()=>res(s));});}
function fakeDb(docs){const rows=Object.entries(docs).map(([k,data])=>{const [coll,id]=k.split('/');return {coll,id,data};}),imgs={};
  const J=(route,b)=>route.fulfill({status:200,contentType:'application/json',body:b===undefined?'':JSON.stringify(b)});
  return {rows,imgs,get:k=>{const [c,i]=k.split('/');const x=rows.find(r=>r.coll===c&&r.id===i);return x&&x.data;},async handle(route){const fn=route.request().url().split('/rpc/')[1];const a=JSON.parse(route.request().postData()||'{}');
    if(fn==='xp_list')return J(route,rows);
    if(fn==='xp_since')return J(route,{rows:[],del:[],now:new Date().toISOString()});
    if(fn==='xp_set'){const i=rows.findIndex(x=>x.coll===a.p_coll&&x.id===a.p_id);const r={coll:a.p_coll,id:a.p_id,data:a.p_data};if(i>=0)rows[i]=r;else rows.push(r);return J(route);}
    if(fn==='xp_delete'){const i=rows.findIndex(x=>x.coll===a.p_coll&&x.id===a.p_id);if(i>=0)rows.splice(i,1);return J(route);}
    if(fn==='xp_portraits')return J(route,rows.filter(r=>r.coll==='portraits'));
    if(fn==='xp_img_set'){imgs[a.p_id]=a.p_data;return J(route);}
    if(fn==='xp_img_get')return J(route,imgs[a.p_id]||null);
    if(/^xp_img/.test(fn))return J(route,null);
    return route.fulfill({status:404,body:'absent'});}};}
async function open(browser,base,db,me,vp){const ctx=await browser.newContext({viewport:vp||{width:420,height:900},hasTouch:true});const page=await ctx.newPage();const errs=[];
  page.on('pageerror',e=>errs.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|service ?worker/i.test(m.text()))errs.push(m.text());});
  await page.route('**/rest/v1/rpc/**',r=>db.handle(r));await page.route('**/functions/v1/notify',r=>r.fulfill({status:200,contentType:'application/json',body:'{"sent":0}'}));await page.route(/fonts\.(googleapis|gstatic)/,r=>r.fulfill({status:200,body:''}));
  await page.addInitScript(([me])=>{localStorage.setItem('xp.code','test');localStorage.setItem('xp.me',me);},[me]);
  await page.goto(base+'/index.html');await page.waitForFunction(()=>typeof S!=='undefined'&&S.schemaReady&&S.playersReady&&S.racesReady&&S.fichesReady!==undefined);await page.waitForTimeout(300);
  await page.evaluate(()=>{S.fichesReady=true;S.id&&(S.id.state='ok');S.view='team';render();});
  return {page,errs,ctx};}
const click=(page,sel)=>page.evaluate(s=>{const b=document.querySelector(s);if(!b)throw new Error('absent : '+s);b.click();},sel);
const fill=(page,fin,v)=>page.evaluate(([k,v])=>{const el=document.querySelector(`#sheetRoot [data-fin="${k}"]`);if(!el)throw new Error('champ absent : '+k);el.value=v;el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}));},[fin,v]);
const txt=page=>page.evaluate(()=>document.getElementById('app').innerText);
const sheet=page=>page.evaluate(()=>(document.getElementById('sheetRoot')||{}).innerText||'');
const wait=(page,n)=>page.waitForTimeout(n||200);
(async()=>{
  const srv=await serve(),base='http://127.0.0.1:'+srv.address().port;
  let browser;try{browser=await chromium.launch();}catch(e){browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});}
  const db=fakeDb(JSON.parse(JSON.stringify(DOCS)));
  try{
    console.log('2. Navigateur');
    {const {page,errs,ctx}=await open(browser,base,db,'anne');
      await page.evaluate(()=>{S.view='univers';S.uni='carte';S.fi='cp';render();});await wait(page,300);
      await page.evaluate(()=>{caRepOpen(S.fiches.cp,null,.4,.6);});await wait(page);
      let sh=await sheet(page);ok(/Famille/.test(sh)&&/Type de repère/i.test(sh)&&/Par défaut/.test(sh),'fenêtre Repère : Famille et Type de repère');
      await click(page,'[data-act="caTy"][data-v="famille"]');await wait(page);await fill(page,'cid2','fam');
      await click(page,'[data-act="caTypOpen"]');await wait(page);sh=await sheet(page);ok(/Types de départ/i.test(sh)&&/Nouveau type/i.test(sh),'choix du type');
      await click(page,'[data-act="caTypNew"]');await wait(page);sh=await sheet(page);ok(/Bâtiments/i.test(sh)&&/Administration/i.test(sh)&&/Féerie/i.test(sh),'nouveau type : bibliothèque par thème');
      await page.evaluate(()=>{const i=document.querySelector('#sheetRoot [data-capq]');i.value='tribu';i.dispatchEvent(new Event('input',{bubbles:true}));});
      ok(await page.evaluate(()=>[...document.querySelectorAll('#sheetRoot .capk2')].filter(b=>!b.hidden).map(b=>b.dataset.k).join())==='tribunal','recherche de picto');
      await click(page,'[data-act="caTypMake"]');await wait(page);ok(/Donne un nom/.test(await sheet(page)),'nom du type obligatoire');
      await fill(page,'tnom','Hôtel particulier');await click(page,'[data-act="caTypPic"][data-k="manoir"]');await wait(page);await click(page,'[data-act="caTypMake"]');await wait(page,300);
      const C=db.get('meta/cartes')||{};const nt=(C.types||[]).find(t=>t.nom==='Hôtel particulier');ok(nt&&nt.pic==='manoir'&&C.types.length===9,'type créé dans meta/cartes');
      sh=await sheet(page);ok(/Hôtel particulier/.test(sh)&&/Le type donne le picto/.test(sh),'type choisi dans la fenêtre du repère');
      await fill(page,'nom','Hôtel Aldébard');await click(page,'[data-act="caRepSave"]');await wait(page,400);
      const rr=db.rows.find(x=>x.coll==='fiches'&&x.data.nom==='Hôtel Aldébard');ok(rr&&rr.data.typ===nt.id&&rr.data.cib&&rr.data.cib.id==='fam','repère : famille et typ enregistrés');
      ok(await page.evaluate(id=>{const b=document.querySelector(`[data-capin="${id}"]`);return !!b&&b.innerHTML.includes(CA_PICS.manoir[1].slice(0,20));},rr.data.id),'pastille : picto du type');
      ok(/Hôtel particulier ·/.test(await page.evaluate(()=>(document.querySelector('.cabub')||{}).innerText||'')),'bulle : nom du type');
      /* type par défaut : choisir le type de la fiche rattachée n'enregistre rien */
      await page.evaluate(id=>caRepOpen(S.fiches.cp,S.fiches[id]),rr.data.id);await wait(page);await click(page,'[data-act="caTypOpen"]');await wait(page);await click(page,'[data-act="caTypSet"][data-id="famille"]');await wait(page);await click(page,'[data-act="caRepSave"]');await wait(page,300);
      ok(!db.get('fiches/'+rr.data.id).typ,'type de la fiche rattachée : typ retiré');
      await page.evaluate(()=>{S.dlg=null;S.view='univers';S.uni='famille';S.fi='fam';render();});await wait(page);ok(/Sur la carte/i.test(await txt(page)),'fiche de famille : Sur la carte');
      /* infobulle des dérivées : lisible en thème sombre */
      const col=await page.evaluate(()=>{document.documentElement.setAttribute('data-theme','dark');const s=document.createElement('span');s.className='dtip';document.body.appendChild(s);const c=getComputedStyle(s);const r=[c.color,c.backgroundColor];s.remove();document.documentElement.removeAttribute('data-theme');return r;});
      const lum=x=>{const m=x.match(/\d+/g).map(Number);return (m[0]*299+m[1]*587+m[2]*114)/1000;};ok(Math.abs(lum(col[0])-lum(col[1]))>100,'thème sombre : infobulle des dérivées contrastée ('+col.join(' / ')+')');
      ok(errs.length===0,'joueur : aucune erreur'+(errs.length?' : '+errs.join(' | '):''));await ctx.close();}
    {const {page,errs,ctx}=await open(browser,base,db,'lorenzo');
      await page.evaluate(()=>{S.edit=true;S.view='params';S.ptab='cartes';render();});let t=await txt(page);
      ok(/Types de repère/i.test(t)&&/Hôtel particulier/.test(t)&&!/Pictogrammes/i.test(t),'Paramètres › Cartes : Types de repère');
      const i=await page.evaluate(()=>S.caPd.types.findIndex(x=>x.nom==='Hôtel particulier'));
      await click(page,`[data-act="caPdTyp"][data-i="${i}"]`);await wait(page);ok(/Fusionner dans/i.test(await page.evaluate(()=>document.getElementById('sheetRoot').innerText)),'fenêtre du type');
      await page.evaluate(()=>{const x=document.querySelector('[data-cap="tnom"]');x.value='Hôtel';x.dispatchEvent(new Event('input',{bubbles:true}));});
      await click(page,'[data-act="caPdPicGo"]');await wait(page);await click(page,'[data-act="caPdPic"][data-k="chateau"]');await wait(page);
      await page.evaluate(()=>{S.dlg=null;render();});await click(page,'[data-act="caPdSave"]');await wait(page,300);
      let C=db.get('meta/cartes');const h=C.types.find(x=>x.nom==='Hôtel');ok(h&&h.pic==='chateau','type renommé, picto changé');
      /* un repère de ce type, puis fusion dans « Lieu » */
      const rid=db.rows.find(x=>x.coll==='fiches'&&x.data.nom==='Cercle').data.id;await page.evaluate(([rid,tid])=>{const n=clone(S.fiches[rid]);n.typ=tid;fiSave(n,true);},[rid,h.id]);
      await page.evaluate(()=>{S.caPd=null;render();});const j=await page.evaluate(id=>S.caPd.types.findIndex(x=>x.id===id),h.id);
      await click(page,`[data-act="caPdTyp"][data-i="${j}"]`);await wait(page);ok(!(await page.evaluate(()=>!!document.querySelector('[data-act="caPdTypDel"]'))),'corbeille absente : type utilisé');
      await page.evaluate(()=>{const s=document.querySelector('[data-cap="tinto"]');s.value='lieu';s.dispatchEvent(new Event('change',{bubbles:true}));});await wait(page);
      await click(page,'[data-act="caPdSave"]');await wait(page,300);C=db.get('meta/cartes');
      ok(!C.types.some(x=>x.id===h.id)&&!db.get('fiches/'+rid).typ,'fusion dans un type de départ : repère sans typ (fiche rattachée = lieu)');
      ok(errs.length===0,'gestion : aucune erreur'+(errs.length?' : '+errs.join(' | '):''));await ctx.close();}
    console.log('Lot 5 bis : grand écran (1 600 px)');
    {const {page,errs,ctx}=await open(browser,base,db,'lorenzo',{width:1600,height:900});
      const cid=db.rows.find(x=>x.coll==='fiches'&&x.data.genre==='carte').data.id;
      await page.evaluate(id=>{navGo({t:'fiche',id});S._force=true;render();},cid);await wait(page,400);
      const m=await page.evaluate(()=>{const w=document.querySelector('.wrap').getBoundingClientRect().width,c=document.getElementById('caMap').getBoundingClientRect();return {w,cw:c.width,ch:c.height};});
      ok(m.w>1300&&m.cw>900&&m.ch>=420,'appli élargie et carte large ('+Math.round(m.w)+' / '+Math.round(m.cw)+' × '+Math.round(m.ch)+')');
      ok(await page.evaluate(()=>{const b=document.getElementById('edBtn');return !!b&&b.dataset.ic==='cle'&&/gestion/.test(b.title);}),'mode édition : clé à molette');
      console.log('Lot 5 ter : outils de la carte et volet');
      ok(await page.evaluate(()=>!S.edit&&!!document.querySelector('.catl [data-act=caAdd]')),'MJ hors mode édition : « + Repère » visible');
      await page.click('.catl [data-act=caRegle]');await wait(page,300);ok(await page.evaluate(()=>S.caMode==='regle'),'vrai clic sur « Règle » : mode règle');
      await page.click('.caban [data-act=caCancel]');await wait(page,300);
      const cats=await page.evaluate(()=>[...document.querySelectorAll('[data-act=caCatOnly]')].map(b=>b.dataset.id));ok(cats.length>=1,'liste groupée par catégorie ('+cats.length+')');
      const k=cats[0];await page.click(`[data-act=caCatOnly][data-id="${k}"]`,{force:true});await wait(page,300);
      const st=await page.evaluate(k=>{const n=document.querySelectorAll('#caMap [data-capin]').length,m=document.querySelectorAll('.ca5r').length,exp=caReps(S.fi).filter(r=>caRepCat(r)===k).length;return {n,m,exp,mem:!!(JSON.parse(localStorage.getItem('xp.caHid')||'{}')[S.fi])};},k);
      ok(st.n===st.exp&&st.m===st.exp&&st.mem,'« Seulement » : carte et liste filtrées ensemble, mémorisé ('+st.n+'/'+st.m+'/'+st.exp+')');
      await page.click('[data-act=caCatAll][data-v="0"]');await wait(page,300);ok(await page.evaluate(()=>document.querySelectorAll('#caMap [data-capin]').length===0),'« Aucun » : carte vide');
      await page.click('[data-act=caCatAll][data-v="1"]');await wait(page,300);
      const nm=await page.evaluate(()=>caReps(S.fi)[0].nom);await page.fill('[data-caq]',nm.slice(0,5));await wait(page,300);
      ok(await page.evaluate(q=>{const v=[...document.querySelectorAll('#caMap [data-capin]')].filter(p=>p.style.display!=='none').length,exp=caReps(S.fi).filter(caQOk).length;return v===exp&&document.querySelectorAll('.ca5r').length===exp;},nm),'recherche : carte et liste');
      await page.fill('[data-caq]','');await wait(page,200);
      ok(await page.evaluate(()=>{const f=S.fiches[S.fi],k=caCfg().cats[0],R=caReps(f.id).filter(r=>caRepCat(r)===k.id),nt=new Set(R.map(r=>caRepTyp(r).id)).size,h=caGrpTyp(R,k,r=>'<i></i>'),n=(h.match(/ca5t/g)||[]).length;return R.length>=6&&nt>=2?n===nt:n===0;}),'sous-titres de type : seulement à partir de 6 repères et 2 types');
      ok(await page.evaluate(()=>{const k={id:'x',coul:'#000'},R=caReps(S.fi).slice(0,3);return !/ca5t/.test(caGrpTyp(R,k,r=>''));}),'petite catégorie : pas de sous-titre');
      ok(await page.evaluate(()=>!!document.querySelector('[data-act=caInfo]')&&!!document.getElementById('caInfo')&&!document.querySelector('[data-act=caPt][data-v=fiche]')),'« Description » dans l’en-tête, onglet Fiche retiré');
      await click(page,'[data-act="caFull"]');await wait(page,300);ok(await page.evaluate(()=>S.caFull&&document.body.classList.contains('cafull')),'plein écran toujours disponible');
      ok(errs.length===0,'grand écran : aucune erreur'+(errs.length?' : '+errs.join(' | '):''));await ctx.close();}
  }catch(e){fails++;console.log('  ✗ '+e.message);}
  await browser.close();srv.close();
  console.log(fails?`\n${fails} échec(s)`:'\nTout est vert');process.exit(fails?1:0);})();
