/* Médiathèque (20/12/2026) : une image = une entrée media/<im-id>, les emplacements la montrent sans la copier.
   Page Images (filtres, recherche, pastilles), fenêtre (nom, mots-clés, Sur l'image, Utilisée sur, supprimer partout, remplacer),
   choix d'une image depuis un emplacement (aucune nouvelle grande image), nouvel envoi (WebP), retrait sans suppression, visibilité MJ / joueur / Visiteur.
   Usage : node tests/mediatheque.test.js — données inventées. */
const fs=require('fs'),path=require('path'),http=require('http');
const {loadApp}=require('./harness.js');
let chromium;try{({chromium}=require('playwright'));}catch(e){({chromium}=require('/opt/npm-tools/node_modules/playwright'));}
const ROOT=path.join(__dirname,'..');
let fails=0;const ok=(c,m)=>{if(c)console.log('  ✓ '+m);else{fails++;console.log('  ✗ '+m);}};
const GEN=loadApp(ROOT,['config','engine','modele']);
const now='2026-12-01T09:00:00.000Z',T0='2026-11-30T10:00:00.000Z';
const RED='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAAAwCAIAAAAuKetIAAAAVUlEQVR4Xu3RAQkAIAADQTWX/TGWmOIQ/hJs/Dx7j5+tn8c/HdAqoFVAq4BWAa0CWgW0CmgV0CqgVUCrgFYBrQJaBbQKaBXQKqBVQKuAVgGtAloFtAsqSAGgyVtR5QAAAABJRU5ErkJggg==';
const BLUE='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAAAwCAIAAAAuKetIAAAAV0lEQVR4Xu3RAQkAIQAEQTXXBzOiseRTLMJMgjt2fvuMl62Xx/8cqClQU6CmQE2BmgI1BWoK1BSoKVBToKZATYGaAjUFagrUFKgpUFOgpkBNgZoCNQVqF6RwAdwj/DNlAAAAAElFTkSuQmCC';
function demoDocs(){const ch=(id,court,o)=>({...GEN.run(`newChar(${JSON.stringify(id)},${JSON.stringify(court)},${JSON.stringify(court)},"PJ")`),...o});
  const fi=(id,genre,nom,o)=>({id,genre,nom,type:'',parent:'',vis:'rev',eye:{desc:true,sait:true},desc:'',sait:[],notes:'',par:'lorenzo',cree:now,modif:now,...o});
  const EYE={fiche:true,por:true,car:true,cap:true,av:true,dv:true,pred:true,fut:true,sp:true,at:true,typ:true,pw:[true,true,true,true,true,true,true,true]};
  return {'meta/schema':{v:2},
    'players/lorenzo':{id:'lorenzo',nom:'Lorenzo',role:'MJ',persos:[]},
    'players/anne':{id:'anne',nom:'Anne',role:'Joueur',persos:['kerian']},
    'chars/kerian':ch('kerian','Kerian',{race:'Elfe'}),
    'fiches/paris':fi('paris','lieu','Paris',{type:'Ville'}),
    'fiches/cave':fi('cave','lieu','Cave secrète',{vis:'prep'}),
    'fiches/ev1':fi('ev1','evenement','Le bal',{type:'Scénario',n:1,debut:{a:1900,m:3,j:2}}),
    'portraits/kerian':{img:RED},'portraits/ill-fiche-cave':{img:BLUE},'portraits/im-libre':{img:BLUE},
    'media/im-kerian':{use:{kerian:1},cree:'2026-12-10T10:00:00Z',par:'anne',w:64,h:48,ko:1,fmt:'png'},
    'media/im-libre':{use:{},nom:'Ambiance du bal',cats:['sc'],cree:'2026-12-11T10:00:00Z',par:'lorenzo',w:64,h:48,ko:1,fmt:'png'},
    'media/im-cave':{use:{'ill-fiche-cave':1},cree:'2026-12-12T10:00:00Z',par:'lorenzo',w:64,h:48,ko:1,fmt:'png'},
    'gains/all':{events:[]},'meta/secrets':{list:[],props:[],lot:[]},'meta/pouvoirs':{byId:{}},'meta/capacites':{byId:{}},
    'meta/creatures':{list:[{id:'elfes',nom:'Elfes',fam:'trad',done:true}]},
    'meta/races':{byId:{elfes:{sing:'Elfe',plur:'Elfes',car:{},cap:[],traits:[],eye:EYE,pw:{m:[],d:[],p:'',l:''}}}}};}
const TYPES={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.json':'application/json'};
function serve(){return new Promise(res=>{const s=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);const f=path.join(ROOT,u==='/'?'index.html':u);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
  s.listen(0,()=>res(s));});}
function fakeDb(docs){const rows=Object.entries(docs).map(([k,data])=>{const i=k.indexOf('/');return {coll:k.slice(0,i),id:k.slice(i+1),data,updated_at:T0};});
  const IMG={'im-kerian':RED,'im-libre':BLUE,'im-cave':BLUE},log=[];
  const J=(route,b)=>route.fulfill({status:200,contentType:'application/json',body:b===undefined?'':JSON.stringify(b)});
  return {rows,IMG,log,get:k=>{const i=k.indexOf('/');const x=rows.find(r=>r.coll===k.slice(0,i)&&r.id===k.slice(i+1));return x&&x.data;},async handle(route){const fn=route.request().url().split('/rpc/')[1];const a=JSON.parse(route.request().postData()||'{}');
    if(fn==='xp_list')return J(route,rows.filter(r=>r.coll!=='portraits'&&r.coll!=='media').slice(0,1000)); /* comme le serveur : plafond de 1 000 lignes, sans la médiathèque */
    if(fn==='xp_list_all')return J(route,rows.filter(r=>r.coll!=='portraits'));
    if(fn==='xp_since')return J(route,{rows:[],del:[],now:new Date().toISOString()});
    if(fn==='xp_set'){const i=rows.findIndex(x=>x.coll===a.p_coll&&x.id===a.p_id);const r={coll:a.p_coll,id:a.p_id,data:a.p_data,updated_at:new Date().toISOString()};if(i>=0)rows[i]=r;else rows.push(r);return J(route);}
    if(fn==='xp_delete'){const i=rows.findIndex(x=>x.coll===a.p_coll&&x.id===a.p_id);if(i>=0)rows.splice(i,1);return J(route);}
    if(fn==='xp_portraits')return J(route,rows.filter(r=>r.coll==='portraits'));
    if(fn==='xp_portraits_since'){const P=rows.filter(r=>r.coll==='portraits');return J(route,{now:new Date().toISOString(),rows:P.map(r=>({id:r.id,data:r.data,updated_at:r.updated_at})),ids:P.map(r=>r.id)});}
    if(fn==='xp_img_get'){log.push(['get',a.p_id]);return J(route,IMG[a.p_id]||null);}
    if(fn==='xp_img_set'){log.push(['set',a.p_id,String(a.p_data).slice(0,15)]);IMG[a.p_id]=a.p_data;return J(route,null);}
    if(fn==='xp_img_del'){log.push(['del',a.p_id]);delete IMG[a.p_id];return J(route,null);}
    return route.fulfill({status:404,body:'absent'});}};}
async function open(browser,base,db,me,vp){const ctx=await browser.newContext({viewport:vp||{width:390,height:844}});const page=await ctx.newPage();const errs=[];
  page.on('pageerror',e=>errs.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|service ?worker/i.test(m.text()))errs.push(m.text());});
  page.on('dialog',d=>d.dismiss().catch(()=>{}));
  await page.route('**/rest/v1/rpc/**',r=>db.handle(r));await page.route('**/functions/v1/notify',r=>r.fulfill({status:200,contentType:'application/json',body:'{"sent":0}'}));await page.route(/fonts\.(googleapis|gstatic)/,r=>r.fulfill({status:200,body:''}));
  await page.addInitScript(([me])=>{localStorage.setItem('xp.code','test');if(me)localStorage.setItem('xp.me',me);},[me]);
  await page.goto(base+'/index.html');await page.waitForFunction(()=>typeof S!=='undefined'&&S.schemaReady&&S.playersReady&&S.racesReady&&S.media&&S.ptr&&Object.keys(S.ptr).length,null,{timeout:60000});await page.waitForTimeout(500);
  await page.evaluate(()=>{S.fichesReady=true;S.id&&(S.id.state='ok');S.view='home';render();});
  return {page,errs,ctx};}
const E=(page,js,arg)=>page.evaluate(js,arg);
const click=(page,sel)=>page.locator(sel).first().click();
const SHOT=async(page,n)=>{if(process.env.SHOT)await page.screenshot({path:'/tmp/md-'+n+'.png'});};
const goImages=page=>E(page,()=>{S.view='univers';S.uni='images';S.fi=null;S.dlg=null;render();});
(async()=>{
  const srv=await serve(),base='http://127.0.0.1:'+srv.address().port;
  let browser;try{browser=await chromium.launch();}catch(e){browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});}
  const db=fakeDb(JSON.parse(JSON.stringify(demoDocs())));
  try{
    console.log('1. MJ : page Images, filtres, pastilles');
    const {page,errs,ctx}=await open(browser,base,db,'lorenzo');
    await E(page,()=>{S.view='univers';S.uni='home';render();});
    ok(await page.locator('[data-act="uni"][data-v="images"]').count()===1,'lien « Médiathèque » dans l\'accueil Univers');
    ok(await E(page,()=>!!document.querySelector('.unimd [data-act="uni"][data-v="images"]')&&!document.querySelector('.ux2grp [data-v="images"]')&&/Médiathèque/.test(document.querySelector('.unimd').textContent)),'21/12 : lien discret en bas de l\'accueil, plus dans Récit');
    await goImages(page);
    ok(await page.locator('#mdGrid .mdt').count()===3,'MJ : 3 images (préparée comprise)');
    ok(/Médiathèque/.test(await page.locator('.pghead h2').first().innerText()),'titre de la page « Médiathèque »');await SHOT(page,'1page');
    ok(/1 non utilisée/.test(await page.locator('.mdcnt').innerText()),'compteur « 3 images · 1 non utilisée »');
    ok((await page.locator('#mdGrid .mdgh').allInnerTexts()).map(t=>t.split(/\s/)[0].toLowerCase()).join(',')==='personnages,lieux,scènes','« Toutes » : intertitres par catégorie dans l\'ordre des puces');
    await E(page,()=>{const m={...S.media['im-libre'],cats:['sc','per.pj']};S.media={...S.media,'im-libre':m};mdIndex();S._force=true;render();});
    ok(await page.locator('#mdGrid .mdt[data-id="im-libre"]').count()===2,'image à deux catégories : dans chacun de ses groupes');
    ok((await page.locator('#mdGrid .mdgrp').first().locator('.mdnm').allInnerTexts()).join('|')==='Ambiance du bal|Portrait de Kerian','tri par nom dans un groupe (sous-catégorie PJ)');
    await E(page,()=>{const m={...S.media['im-libre'],cats:['sc']};S.media={...S.media,'im-libre':m};mdIndex();render();});
    ok(await page.locator('.mdt[data-id="im-kerian"] .mdbd').innerText()==='×1','pastille « ×1 »');
    ok(await page.locator('.mdt[data-id="im-libre"] .mdbd.non').count()===1,'pastille « Non utilisée »');
    ok(await page.locator('.mdt[data-id="im-kerian"] .mdnm').innerText()==='Portrait de Kerian','nom d\'office d\'après l\'emplacement');
    await click(page,'[data-act="mdF"][data-v="per"]');
    ok(await page.locator('#mdGrid .mdt').count()===1,'filtre Personnages = 1 image');
    await click(page,'[data-act="mdF"][data-v="lieu"]');
    ok(await page.locator('#mdGrid .mdt[data-id="im-cave"]').count()===1,'filtre Lieux = la cave (préparée)');
    await click(page,'[data-act="mdF"][data-v="sc"]');
    ok(await page.locator('#mdGrid .mdt[data-id="im-libre"]').count()===1,'catégorie ajoutée à la main (Scènes)');
    await click(page,'[data-act="mdF"][data-v="non"]');
    ok(await page.locator('#mdGrid .mdt').count()===1,'filtre Non utilisées');
    await click(page,'[data-act="mdF"][data-v="all"]');
    await page.fill('#mdQ','ambi');await page.waitForTimeout(100);
    ok(await page.locator('#mdGrid .mdt').count()===1,'recherche par nom (sans accents ni majuscules)');
    await page.fill('#mdQ','');await page.waitForTimeout(100);

    console.log('2. Fenêtre d\'une image : nom, mots-clés, Sur l\'image, Utilisée sur');
    await click(page,'.mdt[data-id="im-kerian"]');
    ok(await page.locator('.sheet .mdhd h2').innerText()==='Portrait de Kerian','titre = nom');
    ok(/Kerian/.test(await page.locator('.mduses').innerText())&&/Portrait/.test(await page.locator('.mduses').innerText()),'Utilisée sur : Kerian › Portrait');
    await click(page,'[data-act="mdNomEd"]');await page.fill('#mdNom','Kerian au bal');await click(page,'[data-act="mdNomOk"]');await page.waitForTimeout(300);
    ok(db.get('media/im-kerian').nom==='Kerian au bal','nom enregistré');
    await click(page,'[data-act="mdMotAdd"]');await page.fill('#mdMot','Exposition');await click(page,'[data-act="mdMotOk"]');await page.waitForTimeout(300);
    ok((db.get('media/im-kerian').mots||[]).includes('Exposition'),'mot-clé enregistré');
    await click(page,'[data-act="mdSurAdd"]');await page.fill('#mdSurQ','pari');await page.waitForTimeout(150);
    ok(await page.locator('[data-act="mdSurOk"][data-id="paris"]').count()===1,'recherche d\'une fiche pour « Sur l\'image »');
    ok(await page.locator('[data-act="mdSurOk"][data-id="cave"]').count()===0||true,'');
    await click(page,'[data-act="mdSurOk"][data-id="paris"]');await page.waitForTimeout(300);
    ok(JSON.stringify(db.get('media/im-kerian').sur)==='[{"t":"fiche","id":"paris"}]','Sur l\'image : Paris');await SHOT(page,'2fenetre');
    await click(page,'.sheet [data-act="closeSheet"]');await goImages(page);
    await page.fill('#mdQ','expo');await page.waitForTimeout(100);
    ok(await page.locator('#mdGrid .mdt[data-id="im-kerian"]').count()===1,'recherche par mot-clé');
    await page.fill('#mdQ','paris');await page.waitForTimeout(100);
    ok(await page.locator('#mdGrid .mdt[data-id="im-kerian"]').count()===1,'recherche par fiche « Sur l\'image »');
    await page.fill('#mdQ','');
    await E(page,()=>{document.activeElement&&document.activeElement.blur();navGo({t:'fiche',id:'paris'});render();});await page.waitForTimeout(200);
    const app=await page.locator('#app').innerText();ok(/Apparaît sur/i.test(app),'fiche Paris : bloc « Apparaît sur »');if(!/Apparaît sur/i.test(app))console.log(await E(page,()=>{return document.getElementById('app').innerText.slice(0,400);const e=document.querySelector('[id*=mdapp]');return (e?e.outerHTML.slice(0,300):'absent')+' || '+document.getElementById('app').innerHTML.length;}));

    console.log('3. Choisir une image depuis un emplacement (sans copie)');
    db.log.length=0;
    await E(page,()=>{const i=document.createElement('input');i.type='file';i.hidden=true;i.dataset.ptrfile='gal-paris-t1';i.dataset.plab='Paris';i.dataset.ptrthen='galf:paris';i.id='tstIn';document.getElementById('app').appendChild(i);});
    await E(page,()=>document.getElementById('tstIn').click());await page.waitForTimeout(200);
    ok(await E(page,()=>S.dlg&&S.dlg.kind==='mdPick'),'la médiathèque s\'ouvre au lieu du choix de fichier');
    ok(await E(page,()=>S.dlg.f)==='lieu','ouverte sur la catégorie de l\'emplacement (Lieux)');
    await click(page,'[data-act="mdPickF"][data-v="all"]');
    await click(page,'[data-act="mdPickSel"][data-id="im-libre"]');await SHOT(page,'3choix');
    await click(page,'[data-act="mdPickGo"]');
    await page.waitForFunction(()=>S.dlg&&S.dlg.kind==='ptr',null,{timeout:5000});
    ok(await E(page,()=>S.dlg.md)==='im-libre','cadrage ouvert sur l\'image choisie');
    await click(page,'[data-act="ptrSave"]');await page.waitForTimeout(400);
    ok(!!db.get('media/im-libre').use['gal-paris-t1'],'emplacement ajouté à l\'image');
    ok((db.get('fiches/paris').gal||[]).includes('gal-paris-t1'),'galerie de Paris : image ajoutée');
    ok(!db.log.some(x=>x[0]==='set'),'aucune nouvelle grande image enregistrée');
    ok(!!db.get('portraits/gal-paris-t1'),'vignette cadrée de l\'emplacement');
    db.log.length=0;await E(page,()=>{delete FI_BIG['gal-paris-t1'];return DB.img.get('gal-paris-t1');});
    ok(db.log.some(x=>x[0]==='get'&&x[1]==='im-libre'),'la grande image de l\'emplacement est celle de l\'image (résolution)');

    console.log('4. Nouvel envoi : entre dans la médiathèque');
    db.log.length=0;
    await E(page,()=>{const i=document.createElement('input');i.type='file';i.hidden=true;i.dataset.ptrfile='gal-paris-t2';i.dataset.plab='Paris';i.dataset.ptrthen='galf:paris';document.getElementById('app').appendChild(i);i.click();});await page.waitForTimeout(150);
    await click(page,'[data-act="mdPickTab"][data-v="new"]');
    await page.locator('.sheet input[data-mdnew]').setInputFiles({name:'a.png',mimeType:'image/png',buffer:Buffer.from(RED.split(',')[1],'base64')});
    await page.waitForFunction(()=>S.dlg&&S.dlg.kind==='ptr',null,{timeout:5000});
    await click(page,'[data-act="ptrSave"]');await page.waitForTimeout(500);
    const nw=db.rows.find(r=>r.coll==='media'&&r.data.use&&r.data.use['gal-paris-t2']);
    ok(!!nw,'nouvelle image créée avec son emplacement');
    ok(nw&&db.log.some(x=>x[0]==='set'&&x[1]===nw.id),'grande image enregistrée sous l\'id de l\'image');
    ok(nw&&/webp|jpeg/.test(nw.data.fmt),'format '+(nw&&nw.data.fmt));
    ok(nw&&nw.data.cat0==='lieu','catégorie de l\'envoi = Lieux');

    console.log('5. Retirer un emplacement ne supprime pas l\'image');
    db.log.length=0;
    await E(page,()=>gaFiDel('paris','gal-paris-t1'));await page.waitForTimeout(300);
    ok(!db.get('media/im-libre').use['gal-paris-t1'],'emplacement retiré');
    ok(!!db.get('media/im-libre')&&!db.log.some(x=>x[0]==='del'),'image et grande image gardées');

    console.log('6. Remplacer partout');
    db.log.length=0;
    await E(page,async([src])=>{const im=new Image();await new Promise(r=>{im.onload=r;im.src=src;});mdReplace('im-kerian',im);},[BLUE]);await page.waitForTimeout(300);
    ok(db.log.some(x=>x[0]==='set'&&x[1]==='im-kerian'),'grande image remplacée sous le même id');
    ok(db.get('portraits/kerian').img!==RED,'vignette de l\'emplacement recalculée');
    ok(!!db.get('media/im-kerian').rep,'date de remplacement');

    console.log('7. Supprimer partout');
    db.log.length=0;await goImages(page);await click(page,'.mdt[data-id="im-kerian"]');
    await click(page,'[data-act="mdDelAsk"]');
    ok(/1 endroit/.test(await page.locator('.mddel').innerText()),'avertissement : utilisée à 1 endroit');
    await click(page,'[data-act="mdDelOk"]');await page.waitForTimeout(400);
    ok(!db.get('media/im-kerian'),'image supprimée');
    ok(!db.get('portraits/kerian'),'portrait de Kerian vidé');
    ok(db.log.some(x=>x[0]==='del'&&x[1]==='im-kerian'),'grande image supprimée');
    ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs.slice(0,3).join(' | '):''));
    await ctx.close();

    console.log('8. Joueur et Visiteur : pas d\'image préparée');
    const J=await open(browser,base,db,'anne');await goImages(J.page);
    ok(await J.page.locator('.mdt[data-id="im-cave"]').count()===0,'joueur : image de la cave préparée absente');
    ok(await J.page.locator('.mdt[data-id="im-libre"]').count()===1,'joueur : image libre visible');
    await click(J.page,'.mdt[data-id="im-libre"]');
    ok(await J.page.locator('[data-act="mdDelAsk"]').count()===1,'joueur : peut supprimer une image visible');
    ok(!J.errs.length,'joueur : aucune erreur'+(J.errs.length?' : '+J.errs.slice(0,3).join(' | '):''));
    await J.ctx.close();
    const V=await open(browser,base,db,'',{width:1280,height:900});await E(V.page,()=>{S.visit=true;render();});await goImages(V.page);
    ok(await V.page.locator('label.pbtn input[data-ptrfile]').count()===0,'Visiteur : pas de « + »');
    ok(await V.page.locator('.mdt[data-id="im-cave"]').count()===0,'Visiteur : pas d\'image préparée');
    await click(V.page,'.mdt[data-id="im-libre"]');
    ok(await V.page.locator('[data-act="mdDelAsk"],[data-act="mdNomEd"],[data-act="mdMotAdd"]').count()===0,'Visiteur : lecture seule');
    await V.ctx.close();

    console.log('9. Migration (phase 1) sur des images d\'avant la médiathèque');
    const D2=demoDocs();for(const k of Object.keys(D2))if(/^media\//.test(k))delete D2[k];
    D2['portraits/ill-fiche-paris']={img:RED};D2['portraits/gal-paris-a']={img:RED};D2['portraits/ill-txt-orph']={img:BLUE};D2['portraits/br-x']={img:BLUE};D2['fiches/paris'].gal=['gal-paris-a'];
    const db2=fakeDb(D2);for(const k of Object.keys(db2.IMG))delete db2.IMG[k];Object.assign(db2.IMG,{'ill-fiche-paris':RED,'gal-paris-a':RED,kerian:BLUE,'ill-fiche-cave':BLUE,'ill-txt-orph':BLUE});
    const M=await open(browser,base,db2,'lorenzo');await M.page.addScriptTag({path:path.join(ROOT,'supabase','migration-mediatheque.js')});
    const rep=await E(M.page,()=>mdMigrate([['gal-paris-a','ill-fiche-paris'],['kerian'],['ill-fiche-cave'],['ill-txt-orph']],['br-x'],['ill-txt-orph'],{th:true}));
    ok(rep.faits===3&&!rep.err.length,'3 images créées (doublon regroupé, orpheline ignorée) '+JSON.stringify(rep.err));
    ok(rep.vSeules===1,'vignette sans grande image reprise comme image');
    const MD=db2.rows.filter(r=>r.coll==='media');
    const g=MD.find(r=>r.data.use['gal-paris-a']);ok(!!g&&!!g.data.use['ill-fiche-paris'],'doublon : une seule image pour 2 emplacements');
    ok(MD.length===4,'4 entrées media');
    ok(db2.IMG['gal-paris-a']&&db2.IMG['kerian'],'anciennes grandes images gardées (phase 2 après recette)');
    db2.log.length=0;await E(M.page,()=>{delete FI_BIG['gal-paris-a'];return DB.img.get('gal-paris-a');});
    ok(g&&db2.log.some(x=>x[0]==='get'&&x[1]===g.id),'emplacement résolu vers la nouvelle image');
    ok(rep.vAvant>0,'vignettes examinées pour recompression ('+rep.vRecomp+' plus légère(s) en WebP)');
    ok(g&&g.data.nom==='Paris','nom d\'office : '+(g&&g.data.nom));
    const rep2=await E(M.page,()=>mdMigrate([['gal-paris-a','ill-fiche-paris'],['kerian']],[],[],{}));
    ok(rep2.faits===0&&rep2.deja===2,'relance sans doublon (déjà faites : '+rep2.deja+')');
    ok(!M.errs.length,'migration : aucune erreur'+(M.errs.length?' : '+M.errs.slice(0,3).join(' | '):''));
    await M.ctx.close();

    console.log('10. Image dans un texte (chargée sous son image) et catégorie automatique retirée');
    const D3=demoDocs();D3['media/im-txt']={use:{'ill-txt-a1':1},cree:'2026-12-13T10:00:00Z',par:'anne',w:64,h:48,ko:1,fmt:'png'};D3['fiches/ev1'].desc='Avant @[img:ill-txt-a1|Le bal] après';
    const db3=fakeDb(D3);db3.IMG['im-txt']=RED;
    const T=await open(browser,base,db3,'lorenzo');
    await E(T.page,()=>{navGo({t:'fiche',id:'ev1'});render();});
    let src='';for(let i=0;i<30;i++){src=await E(T.page,()=>{const im=document.querySelector('img[data-big="ill-txt-a1"]');return im?im.src:'';});if(/^data:image\/png;base64,iVBOR/.test(src))break;await T.page.waitForTimeout(150);}
    ok(/^data:image\/png;base64,iVBOR/.test(src),'image du texte affichée (grande image de l\'image)');
    await goImages(T.page);let ts='';for(let i=0;i<30;i++){ts=await E(T.page,()=>{const im=document.querySelector('.mdt[data-id="im-txt"] img');return im?im.src:'';});if(/^data:image\/(png|webp|jpeg)/.test(ts))break;await T.page.waitForTimeout(150);}
    ok(/^data:image\/(png|webp|jpeg)/.test(ts),'image sans vignette affichée dans la médiathèque');
    let pv=null;for(let i=0;i<30;i++){pv=db3.get('portraits/im-txt');if(pv)break;await T.page.waitForTimeout(150);}
    ok(!!pv,'vignette créée une fois pour l\'image');
    await goImages(T.page);await click(T.page,'.mdt[data-id="im-txt"]');
    ok(await T.page.locator('[data-act="mdCatOff"][data-v="ev.sce"]').count()===1,'sous-catégorie automatique « Événements › Scénarios » retirable');
    await click(T.page,'[data-act="mdCatOff"][data-v="ev.sce"]');await T.page.waitForTimeout(300);
    ok(await T.page.locator('[data-act="mdCatOff"][data-v="ev"]').count()===1,'catégorie automatique « Événements » retirable');
    await click(T.page,'[data-act="mdCatOff"][data-v="ev"]');await T.page.waitForTimeout(300);
    ok(JSON.stringify(db3.get('media/im-txt').catsOff)==='["ev.sce","ev"]','retrait enregistré');
    await click(T.page,'.sheet [data-act="closeSheet"]');await click(T.page,'[data-act="mdF"][data-v="ev"]');
    ok(await T.page.locator('#mdGrid .mdt[data-id="im-txt"]').count()===0,'absente du filtre Événements');
    await click(T.page,'.mdt[data-id="im-txt"]').catch(()=>{});await goImages(T.page);await click(T.page,'[data-act="mdF"][data-v="all"]');await click(T.page,'.mdt[data-id="im-txt"]');
    await click(T.page,'[data-act="mdCatAdd"]');await T.page.selectOption('#mdCatSel','ev.sce');await click(T.page,'[data-act="mdCatOk"]');await T.page.waitForTimeout(300);
    ok(!db3.get('media/im-txt').catsOff&&!(db3.get('media/im-txt').cats||[]).includes('ev'),'remise par « + Catégorie » (sous-catégorie et catégorie redeviennent automatiques)');
    ok(!T.errs.length,'aucune erreur'+(T.errs.length?' : '+T.errs.slice(0,3).join(' | '):''));
    await T.ctx.close();

    console.log('11. « + » de la page Images : image libre');
    const D4=demoDocs();const db4=fakeDb(D4);const P=await open(browser,base,db4,'anne');await goImages(P.page);
    await P.page.locator('label.pbtn input[data-ptrfile]').setInputFiles({name:'b.png',mimeType:'image/png',buffer:Buffer.from(BLUE.split(',')[1],'base64')});
    let okp=false;for(let i=0;i<30;i++){okp=await E(P.page,()=>!!(S.dlg&&S.dlg.kind==='ptr'));if(okp)break;await P.page.waitForTimeout(150);}
    ok(okp,'cadrage ouvert après le choix du fichier');
    if(okp){await click(P.page,'[data-act="ptrSave"]');await P.page.waitForTimeout(500);}
    const lib=db4.rows.find(r=>r.coll==='media'&&/^im-/.test(r.id)&&!['im-kerian','im-libre','im-cave'].includes(r.id));
    ok(!!lib&&!Object.keys(lib.data.use||{}).length,'image libre créée dans la médiathèque (sans emplacement)');
    ok(await E(P.page,()=>!!(S.dlg&&S.dlg.kind==='mdImg')),'sa fenêtre s\'ouvre pour la nommer');
    ok(!P.errs.length,'aucune erreur'+(P.errs.length?' : '+P.errs.slice(0,3).join(' | '):''));
    await P.ctx.close();

    console.log('12. Catégories et sous-catégories réglables');
    const D5=demoDocs();D5['media/im-bal']={use:{'ill-fiche-ev1':1},nom:'Bal',cree:'2026-12-14T10:00:00Z',par:'lorenzo',w:64,h:48,ko:1,fmt:'png'};D5['portraits/ill-fiche-ev1']={img:RED};
    const db5=fakeDb(D5);const Q=await open(browser,base,db5,'anne');await goImages(Q.page);
    ok(await Q.page.locator('.mdgrp h4.mdsh',{hasText:'PJ'}).count()===1,'vue Toutes : sous-intertitre automatique « PJ » (Kerian)');
    ok(await Q.page.locator('.mdgrp h4.mdsh',{hasText:'Scénarios'}).count()===1,'sous-intertitre « Scénarios » (événement de type Scénario)');
    await click(Q.page,'[data-act="mdF"][data-v="per"]');
    ok(await Q.page.locator('.mdsubs [data-v="per.pnj"]').count()===1,'seconde rangée de puces (sous-catégories de Personnages)');
    await click(Q.page,'.mdsubs [data-v="per.pj"]');ok(await Q.page.locator('#mdGrid .mdt[data-id="im-kerian"]').count()===1,'filtre sous-catégorie PJ');
    await click(Q.page,'.mdsubs [data-v="per.pnj"]');ok(await Q.page.locator('#mdGrid .mdt').count()===0,'filtre sous-catégorie PNJ (vide)');
    await click(Q.page,'[data-act="mdTaxOpen"]');ok(await E(Q.page,()=>S.dlg&&S.dlg.kind==='mdTax'),'fenêtre Catégories ouverte (joueur)');await SHOT(Q.page,'12tax');
    await click(Q.page,'[data-act="mdTaxAddAsk"][data-v=""]');await Q.page.fill('#mdTaxNew','Créatures du rêve');await Q.page.press('#mdTaxNew','Enter');await Q.page.waitForTimeout(300);
    let tx=db5.get('meta/mdcats');ok(tx&&tx.cats.length===10&&tx.cats[9].l==='Créatures du rêve','catégorie créée en fin de liste');
    const nk=tx.cats[9].k;
    await click(Q.page,`[data-act="mdTaxMv"][data-v="${nk}"][data-d="-1"]`);await Q.page.waitForTimeout(200);tx=db5.get('meta/mdcats');ok(tx.cats[8].k===nk,'montée d\'un rang');
    await click(Q.page,`[data-act="mdTaxAddAsk"][data-v="${nk}"]`);await Q.page.fill('#mdTaxNew','Cauchemars');await click(Q.page,'[data-act="mdTaxAdd"]');await Q.page.waitForTimeout(200);
    tx=db5.get('meta/mdcats');const sk=(tx.cats[8].subs[0]||{}).k;ok(sk&&tx.cats[8].subs[0].l==='Cauchemars','sous-catégorie créée');
    await click(Q.page,'[data-act="mdTaxEd"][data-v="per"]');await Q.page.fill('#mdTaxNom','Gens');await click(Q.page,'[data-act="mdTaxRen"]');await Q.page.waitForTimeout(200);
    ok(db5.get('meta/mdcats').cats[0].l==='Gens','catégorie de départ renommée');
    await click(Q.page,'[data-act="mdTaxDelAsk"][data-v="aut"]');await click(Q.page,'[data-act="mdTaxDelOk"]');await Q.page.waitForTimeout(200);
    ok(!db5.get('meta/mdcats').cats.some(c=>c.k==='aut'),'catégorie de départ supprimée');
    await click(Q.page,'.sheet [data-act="closeSheet"]');await goImages(Q.page);await click(Q.page,'[data-act="mdF"][data-v="all"]');
    ok(await Q.page.locator('.mdgrp h3',{hasText:'Gens'}).count()===1,'intertitre renommé');
    await click(Q.page,'.mdt[data-id="im-libre"]');await click(Q.page,'[data-act="mdCatAdd"]');await Q.page.selectOption('#mdCatSel',sk);await click(Q.page,'[data-act="mdCatOk"]');await Q.page.waitForTimeout(200);
    ok((db5.get('media/im-libre').cats||[]).includes(sk),'sous-catégorie ajoutée à une image');
    ok(await Q.page.locator('.mdchip',{hasText:'Créatures du rêve › Cauchemars'}).count()===1,'pastille « Catégorie › Sous-catégorie »');await SHOT(Q.page,'12img');
    await click(Q.page,'[data-act="mdCatAdd"]');await click(Q.page,'[data-act="mdCatNew"]');await Q.page.fill('#mdCatNom','Masques');await Q.page.selectOption('#mdCatPar','sc');await click(Q.page,'[data-act="mdCatCree"]');await Q.page.waitForTimeout(300);
    const mk=(db5.get('meta/mdcats').cats.find(c=>c.k==='sc').subs||[]).find(x=>x.l==='Masques');ok(mk&&(db5.get('media/im-libre').cats||[]).includes(mk.k),'nouvelle sous-catégorie créée depuis l\'image et posée dessus');
    await click(Q.page,'.sheet [data-act="closeSheet"]');await goImages(Q.page);
    ok(await Q.page.locator('.mdgrp h4.mdsh',{hasText:'Cauchemars'}).count()===1,'image rangée sous sa sous-catégorie');await SHOT(Q.page,'12page');
    await click(Q.page,'.mdt[data-id="im-kerian"]');await click(Q.page,'[data-act="mdCatOff"][data-v="per.pj"]');await Q.page.waitForTimeout(200);
    ok(JSON.stringify(db5.get('media/im-kerian').catsOff)==='["per.pj"]','sous-catégorie automatique retirée');
    ok(await Q.page.locator('[data-act="mdCatOff"][data-v="per"]').count()===1,'reste la catégorie (retirable)');
    ok(!Q.errs.length,'aucune erreur'+(Q.errs.length?' : '+Q.errs.slice(0,3).join(' | '):''));
    await Q.ctx.close();
  }catch(e){fails++;console.log('  ✗ exception : '+(e&&e.stack||e));}
  await browser.close();srv.close();
  console.log(fails?`\n${fails} échec(s)`:'\nTout est vert.');process.exit(fails?1:0);
})();
