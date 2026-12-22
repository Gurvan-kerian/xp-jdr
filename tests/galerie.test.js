/* Lot 6 « Galerie, Faux-Semblants, images et compléments » (29/11/2026). Usage : node tests/galerie.test.js — données inventées.
   Galerie (rôles, suppression sans reprise), Faux-Semblants, image des journaux, bouton Image de l'éditeur, taille des races (Esquive),
   arts ↔ organisations (≙, prérequis), étiquette Progrès, rituels, catégorie d'objet, enseignement, tête de mort. */
const fs=require('fs'),path=require('path'),http=require('http');
const {loadApp}=require('./harness.js');
let chromium;try{({chromium}=require('playwright'));}catch(e){({chromium}=require('/opt/npm-tools/node_modules/playwright'));}
const ROOT=path.join(__dirname,'..');
let fails=0;const ok=(c,m)=>{if(c)console.log('  ✓ '+m);else{fails++;console.log('  ✗ '+m);}};
const GEN=loadApp(ROOT,['config','engine','modele']);
const now='2026-11-27T09:00:00.000Z';
const PIX='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
function demoDocs(){const ch=(id,court,o)=>({...GEN.run(`newChar(${JSON.stringify(id)},${JSON.stringify(court)},${JSON.stringify(court)},"PJ")`),...o});
  const pnj=(id,nom,o)=>({...GEN.run(`newChar(${JSON.stringify(id)},${JSON.stringify(nom)},${JSON.stringify(nom)},"PNJ")`),vis:'rev',...o});
  const fi=(id,genre,nom,o)=>({id,genre,nom,type:'',parent:'',vis:'rev',eye:{desc:true,sait:true},desc:'',sait:[],notes:'',par:'lorenzo',cree:now,modif:now,...o});
  const EYE={fiche:true,por:true,car:true,cap:true,av:true,dv:true,pred:true,fut:true,sp:true,at:true,typ:true,pw:[true,true,true,true,true,true,true,true]};
  const kerian=ch('kerian','Kerian',{race:'Elfe'});kerian.futiles=[{nom:'Musique',cur:0}];
  return {'meta/schema':{v:2},
    'players/lorenzo':{id:'lorenzo',nom:'Lorenzo',role:'MJ',persos:['kerian']},
    'players/anne':{id:'anne',nom:'Anne',role:'Joueur',persos:['sloan']},
    'chars/kerian':kerian,
    'chars/sloan':ch('sloan','Sloan',{race:'Elfe',arts:{'f-dru':{cur:3,d:'2026-11-29',sorts:[]}},situ:{orgs:[{id:'o1',f:'f-drs',nom:'Druides',rang:'r9'}]}}),
    'chars/caleis':pnj('caleis','Caléïs',{race:'Elfe',por:{fm:'@[img:ill-txt-cal-1|Image]\nUn vieil homme.'},situ:{titres:[{id:'t1',f:'f-mon',nom:'Duc de France',rang:'mr1'}],lieux:[{id:'l1',f:'f-par',nom:'Paris',res:true}]}}),
    'fiches/f-mon':fi('f-mon','org','Monarchie',{titres:true,rangs:[{id:'mr0',m:'Roi'},{id:'mr1',m:'Duc'}]}),
    'fiches/f-fr':fi('f-fr','lieu','France'),'fiches/f-par':fi('f-par','lieu','Paris',{parent:'f-fr'}),
    'fiches/f-nca':fi('f-nca','art','Nécromancie',{comp:true,org:'f-nec',niv:['Discipulus','Adeptus','Dominus','Magister'],max:7,cSort:5,nReq:2,sorts:[]}),
    'fiches/f-nec':fi('f-nec','org','Nécromanciens',{rangs:[{id:'mx',m:'Magister Maximus',pre:7}]}),
    'chars/elb':pnj('elb','Elbertus',{race:'Elfe',fs:false}),
    'chars/mort':pnj('mort','Isabeau',{race:'Humain',statut:'mort'}),
    'portraits/kerian':{img:PIX},'portraits/ill-masque-kerian':{img:PIX},'portraits/ill-demasque-kerian':{img:PIX},'portraits/caleis':{img:PIX},
    'fiches/f-dru':fi('f-dru','art','Druidisme',{comp:true,rito:true,org:'f-drs',niv:['Eubage','Saronide','Ovate','Archidruide'],max:7,cSort:5,nReq:2,sorts:[{id:'s1',nom:'Philtre',niv:1}],rit:[{id:'r1',nom:'Rituel du gui',niv:1},{id:'r2',nom:'Rituel de Beltane',niv:2},{id:'r3',nom:'Rituel ovate',niv:3}]}),
    'fiches/f-drs':fi('f-drs','org','Druides',{rangs:[{id:'r9',m:'Archidruide',pre:7},{id:'r2',m:'Ovate'},{id:'r3',m:'Saronide'},{id:'r4',m:'Eubage'}]}),
    'fiches/f-obj':fi('f-obj','objet','Tube',{cat:'rem'}),
    'journaux/j1':{id:'j1',genre:'journal',type:'Notes',perso:'kerian',parts:['kerian'],nom:'Carnet',pub:true,cree:now,ent:[{id:'e1',nom:'Un',txt:'Texte',pc:'kerian',cree:now}]},
    'portraits/ill-jr-j1':{img:PIX},
    'gains/all':{events:[]},'meta/secrets':{list:[],props:[],lot:[]},'meta/pouvoirs':{byId:{}},
    'meta/creatures':{list:[{id:'elfes',nom:'Elfes',fam:'trad',done:true},{id:'fouinards',nom:'Fouinards',fam:'mod',done:true}]},
    'meta/races':{byId:{elfes:{sing:'Elfe',plur:'Elfes',car:{},cap:[],traits:['Esthète','Fier'],eye:EYE,por:{tai:'Petite',car:'Raffiné.'}},fouinards:{sing:'Fouinard',plur:'Fouinards',car:{},cap:[],traits:[],eye:EYE}}}};}
const DOCS=demoDocs();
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
    if(/^xp_img/.test(fn))return J(route,null);
    return route.fulfill({status:404,body:'absent'});}};}
async function open(browser,base,db,me,vp){const ctx=await browser.newContext({viewport:vp||{width:420,height:900}});const page=await ctx.newPage();const errs=[];
  page.on('pageerror',e=>errs.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|service ?worker/i.test(m.text()))errs.push(m.text());});
  await page.route('**/rest/v1/rpc/**',r=>db.handle(r));await page.route('**/functions/v1/notify',r=>r.fulfill({status:200,contentType:'application/json',body:'{"sent":0}'}));await page.route(/fonts\.(googleapis|gstatic)/,r=>r.fulfill({status:200,body:''}));
  await page.addInitScript(([me])=>{localStorage.setItem('xp.code','test');localStorage.setItem('xp.me',me);},[me]);
  await page.goto(base+'/index.html');await page.waitForFunction(()=>typeof S!=='undefined'&&S.schemaReady&&S.playersReady&&S.racesReady,null,{timeout:60000});await page.waitForTimeout(600);
  await page.evaluate(()=>{S.fichesReady=true;S.id&&(S.id.state='ok');S.view='home';render();});
  return {page,errs,ctx};}
const E=(page,js,arg)=>page.evaluate(js,arg);
const go=(page,js)=>page.evaluate(js=>{eval(js);S._force=true;render();return document.getElementById('app').innerText;},js);

(async()=>{
  const srv=await serve(),base='http://127.0.0.1:'+srv.address().port;
  let browser;try{browser=await chromium.launch();}catch(e){browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});}
  try{
    /* --- moteur : taille et enseignement --- */
    console.log('Moteur');
    const A=loadApp(ROOT,['config','engine','modele']);
    ok(A.run(`[taiMod('Petite'),taiMod('Moyenne'),taiMod('Grande'),taiMod('Très grande'),taiMod('très grande — −2'),taiMod('')].join(',')`)==='1,0,-1,-2,-2,0','taiMod : +1 / 0 / −1 / −2');
    const r=A.run(`(()=>{const c=newChar('k','K','K','PJ');c.futiles=[{nom:'Musique',cur:0}];const n=buy(c,'fut:Musique',1,'2026-11-29',undefined,2);const a=n.achats[n.achats.length-1];return [a.cout,a.ens,/enseignement −2/.test(a.label)].join('|');})()`);
    ok(r==='0|2|true','enseignement : coût 0 au minimum, ens enregistré, libellé');
    const db=fakeDb(JSON.parse(JSON.stringify(DOCS)));
    const {page,errs,ctx}=await open(browser,base,db,'lorenzo');
    /* --- galerie PJ --- */
    console.log('Galerie');
    let t=await go(page,"S.view='sheet';S.sel='kerian';S.shTab='gal'");
    ok(/Galerie/.test(t)&&await E(page,()=>document.querySelectorAll('.gat').length)===3,'onglet Galerie : 3 images d\'origine');
    ok(await E(page,()=>[...document.querySelectorAll('.garoles')].map(x=>x.textContent).join('|'))==='Portrait|Forme masquée|Forme démasquée','rôles d\'origine');
    await page.click('[data-act=gaImg][data-k="ill-masque-kerian"]');await page.waitForTimeout(200);
    await page.click('[data-act=gaRole][data-r="fd"]');await page.waitForTimeout(300);
    ok(await E(page,()=>S.chars.kerian.galR&&S.chars.kerian.galR.fd==='ill-masque-kerian'&&S.chars.kerian.galR.por==='kerian'),'rôle Forme démasquée donné à une autre image (rôles d\'origine recopiés)');
    await page.click('[data-act=gaDelAsk]');await page.waitForTimeout(150);await page.click('[data-act=gaDelOk]');await page.waitForTimeout(300);
    ok(await E(page,()=>S.chars.kerian.galR.fm===''&&S.chars.kerian.galR.fd===''&&!S.ptr['ill-masque-kerian']),'suppression : rôles vidés, pas de reprise');
    t=await go(page,"S.view='sheet';S.sel='kerian';S.shTab='fiche';S.forme='d'");
    ok(/Pas d'image pour la forme démasquée/.test(t)&&/Choisir dans la galerie/.test(t),'onglet Fiche : cadre vide + Choisir dans la galerie');
    await page.click('[data-act=gaPick]');await page.waitForTimeout(200);await page.click('[data-act=gaPickOk]');await page.waitForTimeout(300);
    ok(await E(page,()=>S.chars.kerian.galR.fd==='kerian'),'choisir dans la galerie : rôle attribué');
    /* --- PNJ --- */
    console.log('PNJ');
    t=await go(page,"S.view='sheet';S.sel='caleis'");
    ok(/Forme/i.test(t)&&/Galerie/i.test(t),'PNJ Faux-Semblant : blocs Forme et Galerie');
    ok(await E(page,()=>document.querySelectorAll('#fb-pn-gal .gat').length)===2,'galerie PNJ : portrait + image du texte « Forme masquée »');
    t=await go(page,"S.pnFm={caleis:true};S.chars.caleis.idm='Le comte';S.view='sheet';S.sel='caleis'");
    ok(/Le comte/.test(t)&&/identité masquée/.test(t)&&/Un vieil homme/.test(t),'forme masquée : identité masquée et texte gardé');
    t=await go(page,"S.view='sheet';S.sel='elb'");
    ok(/Avalonien/.test(t)&&!/Démasquée/.test(t),'PNJ avalonien : Nature, pas de bloc Forme');
    await E(page,()=>{S.dlg={kind:'pc',id:'caleis'};render();});await page.waitForTimeout(200);
    const fsBtn=await page.$('[data-act=gaFs][data-id=caleis][data-v=inc]');ok(!!fsBtn,'fenêtre Identité : Nature Faux-Semblant / Avalonien / Inconnue');
    if(fsBtn){await fsBtn.click();await page.waitForTimeout(250);ok(await E(page,()=>S.chars.caleis.fs==='inc'&&!pnHasFm(S.chars.caleis)),'Nature Inconnue : sans masque');}
    await E(page,()=>{S.dlg=null;render();});
    t=await go(page,"S.view='team';S.teamSel='pnj'");
    ok(await E(page,()=>{const r=[...document.querySelectorAll('.pnli')].find(x=>/Isabeau/.test(x.textContent));return !!r&&!!r.querySelector('.gaskull')&&!/mort/.test(r.querySelector('.pndead,.pntx')?.textContent||'');}),'liste des PNJ : tête de mort');
    /* --- journal --- */
    console.log('Journaux et éditeur');
    t=await go(page,"S.view='sheet';S.sel='kerian';S.shTab='jour';S.jrSel='j';S.jrOpen=null");
    ok(await E(page,()=>!!document.querySelector('.jrrow .jrth')),'Carnets : vignette');
    await go(page,"S.jrOpen='j1'");ok(await E(page,()=>!!document.querySelector('.jrimg')),'journal : image sous l\'en-tête');
    await page.click('[data-act=jrEd]');await page.waitForTimeout(250);
    ok(await E(page,()=>/Image/.test(document.querySelector('.sheet').textContent)&&!!document.querySelector('.sheet [data-ptrfile="ill-jr-j1"]')),'fenêtre du journal : champ Image');
    ok(await E(page,()=>!!document.querySelector('.sheet .gatool')),'éditeur : bouton Image');
    await E(page,()=>{gaInsTok('ill-txt-test','Plan');});
    ok(await E(page,()=>/@\[img:ill-txt-test\|Plan\]/.test(S.dlg.txt)),'image insérée : jeton dans le texte');
    await E(page,()=>{S.dlg=null;render();});
    /* --- race --- */
    console.log('Race et dérivées');
    ok(await E(page,()=>{const c=S.chars.kerian;const d=derivedBase(c,'d').find(x=>x[0]==='Esquive')[1],m=derivedBase(c,'m').find(x=>x[0]==='Esquive')[1];return d-m===1;}),'Esquive : +1 en forme démasquée (Petite)');
    t=await go(page,"S.view='univers';S.uni='creatures';S.rf={id:'elfes'};S.rfTab='por'");
    ok(/\+1 en Esquive/.test(t),'fiche de race : effet de la taille');
    ok(await E(page,()=>{const b=[...document.querySelectorAll('.rblk')].find(x=>/Caractère/.test(x.querySelector('.rbt .t').textContent));return !!b&&[...b.querySelectorAll('.rtrc')].map(x=>x.textContent).join('|')==='Esthète|Fier'&&/1 à choisir/.test(b.innerText)&&!b.querySelector('[data-rftr]');}),'Portrait : traits en pastilles dans le bloc Caractère, sans champ d\'ajout');
    ok(await E(page,()=>{S.rfPor=null;riAct('rfEdBlk',{b:'por'});const v=S.rfPor&&S.rfPor.tr;S.rfPor.tr='Esthète ; Fier ; Hautain';riAct('rfPorSave',{});return v==='Esthète ; Fier'&&S.races.elfes.traits.join('|')==='Esthète|Fier|Hautain'&&S.races.elfes.por.car==='Raffiné.'&&!('tr' in S.races.elfes.por);}),'Portrait : traits modifiés avec le crayon du Portrait');
    /* --- arts et organisations --- */
    console.log('Arts obscurs');
    t=await go(page,"S.view='univers';S.uni='org';S.fi='f-drs'");
    ok(/≙ Druidisme : Adepte/.test(t)&&/Prérequis : Druidisme 7/.test(t),'rangs internes : ≙ et prérequis');
    t=await go(page,"S.view='sheet';S.sel='sloan';S.shTab='situ'");
    ok(/prérequis : Druidisme 7 \(a 3\)/.test(t),'Situation : avertissement de prérequis');
    t=await go(page,"S.view='sheet';S.sel='sloan';S.shTab='prog'");
    ok(/Saronide \(Adepte\)/.test(t),'Progrès : « Saronide (Adepte) »');
    ok(/Rituel du gui/.test(t)&&/Rituel de Beltane/.test(t)&&!/Rituel ovate/.test(t),'Progrès : rituels des niveaux atteints');
    t=await go(page,"S.view='univers';S.uni='art';S.fi='f-dru'");ok(/Rituels/i.test(t)&&/Rituel du gui/.test(t),'fiche d\'art : bloc Rituels');
    /* 29/11 : rituels activés par art, nom des rituels par niveau */
    ok(await E(page,()=>{const n=clone(S.fiches['f-dru']);n.niv=aoLvs(n).map((L,i)=>({...L,rn:['Philtre','Semence magique','Amulette',''][i]}));fiSave(n,true);S._force=true;render();const t=document.getElementById('app').innerText;return /Philtre · Eubage/i.test(t)&&/\+ Philtre/.test(t)&&/\+ Semence magique/.test(t)&&/\+ Sort/.test(t)&&/\+ Rituel/.test(t);}),'fiche d\'art : nom des sorts par niveau (« + Philtre »)');
    t=await go(page,"S.view='sheet';S.sel='sloan';S.shTab='prog'");ok(/Rituels · Eubage \(1\)/.test(t)&&/Rituels · Saronide \(1\)/.test(t)&&!/Philtre \(1\)/.test(t),'Progrès : rituels groupés par niveau (« Rituels · Eubage (1) »)');
    ok(await E(page,()=>{const n=clone(S.fiches['f-nca']);n.rit=[{id:'rx',nom:'Rite noir',niv:1}];fiSave(n,true);S.view='univers';S.uni='art';S.fi='f-nca';S._force=true;render();return !/Rite noir/.test(document.getElementById('app').innerText)&&!aoRitOn(S.fiches['f-nca']);}),'art sans la case Rituels : pas de bloc Rituels');
    ok(await E(page,()=>{S.aoPd=null;S.view='univers';S.uni='art';S.fi='f-dru';fiOpenDlg({kind:'aoReg',f:'f-dru'});S._force=true;render();const b=document.querySelector('[data-act=aoPRit]');if(!b||b.getAttribute('aria-checked')!=='true')return false;b.click();document.querySelector('[data-act=aoPSave]').click();const off=!S.fiches['f-dru'].rito;S.aoPd=null;fiOpenDlg({kind:'aoReg',f:'f-dru'});render();document.querySelector('[data-act=aoPRit]').click();document.querySelector('[data-act=aoPSave]').click();S.edit=false;return off&&S.fiches['f-dru'].rito===true;}),'réglages de l\'art : case Rituels (désactiver, réactiver)');
    /* --- objet --- */
    t=await go(page,"S.view='univers';S.uni='objet';S.fi='f-obj'");ok(/Remarquable/.test(t),'objet : catégorie dans l\'en-tête');
    /* --- enseignement dans la fenêtre d'achat --- */
    console.log('Enseignement');
    await go(page,"S.view='sheet';S.sel='kerian';S.shTab='prog'");
    await E(page,()=>{S.dlg={kind:'b',id:'kerian',key:'fut:Musique',from:0,nom:''};render();});await page.waitForTimeout(200);
    ok(await E(page,()=>!!document.querySelector('[data-act=bEns]')),'fenêtre d\'achat : choix Enseignement');
    await page.click('[data-act=bEns][data-v="1"]');await page.waitForTimeout(200);await page.click('[data-act=dlgOk]');await page.waitForTimeout(300);
    ok(await E(page,()=>{const a=S.chars.kerian.achats.slice(-1)[0];return a&&a.ens===1&&a.cout===0;}),'achat avec enseignement −1 (Musique 1 : 1 XP → 0)');
    await E(page,()=>{S.dlg={kind:'b',id:'kerian',key:'fut:Musique',from:1,nom:''};render();});await page.waitForTimeout(200);
    ok(await E(page,()=>{const c=document.querySelector('.sheet .calc'),e=document.querySelector('[data-act=bEns]');return !c||!e?false:!!(c.compareDocumentPosition(e)&Node.DOCUMENT_POSITION_FOLLOWING);}),'enseignement sous le calcul, juste au-dessus des boutons');
    ok(await E(page,()=>{const c=S.chars.kerian,k=lvlCostC(c,'fut',(ref(c,'fut:Musique').o.cur||0)+1),on=d=>!/disabled/.test((itemRow(c,'fut:Musique',d).match(/<button class="plus[^>]*>/)||[''])[0]);return on(k-2)&&!on(k-3);}),'bouton « + » actif si le prix moins 2 XP (enseignement) tient dans les XP');
    ok(await E(page,()=>{const c=S.chars.kerian,k=lvlCostC(c,'fut',(ref(c,'fut:Musique').o.cur||0)+1),b=d=>(itemRow(c,'fut:Musique',d).match(/<button class="plus[^"]*"/)||[''])[0];return /ens/.test(b(k-1))&&!/ens/.test(b(k))&&/class="toq"/.test(itemRow(c,'fut:Musique',k-1));}),'bouton hachuré avec toque seulement si l\'enseignement est nécessaire');
    console.log('Lot 6 bis');
    ok(await E(page,()=>{fiSave(clone(S.fiches['f-nca']),true);const R=S.fiches['f-nec'].rangs;return R.map(r=>r.m+':'+(r.niv||'')).join(',')==='Magister Maximus:,Magister:n4,Dominus:n3,Adeptus:n2,Discipulus:n1';}),'art → organisation : rangs créés depuis les niveaux (rang propre gardé)');
    ok(await E(page,()=>{const o=clone(S.fiches['f-nec']);o.rangs.find(r=>r.niv==='n2').m='Adepte';fiSave(o,true);return aoLvs(S.fiches['f-nca'])[1].nom==='Adepte';}),'organisation → art : rang renommé = niveau renommé');
    ok(await E(page,()=>{fiSave(clone(S.fiches['f-dru']),true);const R=S.fiches['f-drs'].rangs;return R.length===4&&R[0].niv==='n4'&&R[0].pre===7&&R[3].niv==='n1';}),'Druides : rangs existants reliés par leur nom');
    t=await go(page,"S.view='univers';S.uni='org';S.fi='f-nec'");ok(/Dominus/.test(t),'organisation : rangs visibles');
    t=await go(page,"S.view='univers';S.uni='pnj';S.fi=null;S.sel=null;S.pnF={}");
    ok(await E(page,()=>{const b=[...document.querySelectorAll('.pnli')].find(x=>/Caléïs/.test(x.textContent));return b&&/Duc de France/.test(b.textContent)&&/Monarchie/.test(b.textContent)&&/France$/.test(b.querySelector('small').textContent.trim());}),'liste PNJ : race · titre · organisation (déduite du titre) · lieu parent');
    ok(await E(page,()=>{S.pnF={orgs:'Monarchie'};render();return [...document.querySelectorAll('.pnli')].some(x=>/Caléïs/.test(x.textContent));}),'filtre Organisation : Monarchie trouvée par le titre');
    await E(page,()=>{S.dlg=null;S.pnF={};render();});await page.waitForTimeout(150);
    await page.hover('.pnli small[title]');await page.waitForTimeout(150);
    ok(await E(page,()=>{const t=document.querySelector('.gatip');return t&&!t.hidden&&t.textContent.length>0;}),'infobulle aux couleurs de l\'appli');
    /* 29/11 : recadrage de la vignette, carte « Import Kanka » retirée */
    await go(page,"S.dlg=null;S.view='sheet';S.sel='kerian';S.shTab='gal'");await page.waitForTimeout(150);
    const RK=await E(page,()=>gaKeys(S.chars.kerian)[0]);const R0=await E(page,()=>JSON.stringify(S.chars.kerian.galR||null));
    await page.click(`[data-act=gaImg][data-k="${RK}"]`);await page.waitForTimeout(200);
    ok(await E(page,()=>!!document.querySelector('[data-act=gaRecrop]')),'fenêtre Image : « Recadrer la vignette »');
    const bigBefore=await E(page,k=>FI_BIG[k]||null,RK),thBefore=await E(page,k=>S.ptr[k],RK);
    await page.click('[data-act=gaRecrop]');await page.waitForTimeout(400);
    ok(await E(page,()=>S.dlg&&S.dlg.kind==='ptr'&&S.dlg.recrop&&!!document.getElementById('ptrStage')&&/Vignette/.test(document.querySelector('.sheet h2').textContent)),'recadrage : fenêtre de cadrage ouverte (Vignette)');
    await E(page,()=>{const g=S.dlg;g.z=2;});await page.click('[data-act=ptrSave]');await page.waitForTimeout(300);
    ok(await E(page,a=>!S.dlg&&S.ptr[a.k]&&S.ptr[a.k]!==a.t&&(FI_BIG[a.k]||null)===a.b&&JSON.stringify(S.chars.kerian.galR||null)===a.r,{k:RK,t:thBefore,b:bigBefore,r:R0}),'recadrage : vignette refaite, grande image et rôles inchangés');
    t=await go(page,"S.view='params';S.ptab='donnees';S.edit=true");ok(!/Import Kanka/.test(t),'Données : carte « Import Kanka » retirée');
    ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs.slice(0,3).join(' | '):''));
    await ctx.close();
  }catch(e){fails++;console.error(e);}
  await browser.close();srv.close();
  console.log(fails?`\n${fails} échec(s)`:'\nTout est vert');process.exit(fails?1:0);})();
