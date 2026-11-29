/* Lot 6 ter « Rangs et niveaux souples, recadrage, listes de l'appli » (29/11/2026). Usage : node tests/lot6ter.test.js — données inventées.
   Niveaux d'art en liste libre (compétence / attribué), synchronisation avec les rangs (lier, délier, nouveau niveau), œil par niveau et par rang,
   attribution, sorts requis, rang maximum, retrait refusé, recadrage de l'image d'en-tête, listes modifiables (tailles, natures, catégories d'objet). */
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
  const fi=(id,genre,nom,o)=>({id,genre,nom,type:'',parent:'',vis:'rev',eye:{desc:true,sait:true,niv:true,sorts:true,rangs:true,prat:true,pre:true,mem:true},desc:'',sait:[],notes:'',par:'lorenzo',cree:now,modif:now,...o});
  const EYE={fiche:true,por:true,car:true,cap:true,av:true,dv:true,pred:true,fut:true,sp:true,at:true,typ:true,pw:[true,true,true,true,true,true,true,true]};
  return {'meta/schema':{v:2},
    'players/lorenzo':{id:'lorenzo',nom:'Lorenzo',role:'MJ',persos:['kerian']},
    'players/anne':{id:'anne',nom:'Anne',role:'Joueur',persos:['sloan']},
    'chars/kerian':ch('kerian','Kerian',{race:'Elfe',arts:{'f-dru':{cur:7,d:'2026-11-29',sorts:['s1','s2','s3','s4','s5','s6']}}}),
    'chars/sloan':ch('sloan','Sloan',{race:'Elfe',arts:{'f-dru':{cur:2,d:'2026-11-29',sorts:['s1']}}}),
    'chars/elb':pnj('elb','Elbertus',{race:'Elfe',fs:'av'}),
    'fiches/f-dru':fi('f-dru','art','Druidisme',{comp:true,org:'f-drs',niv:['Eubage','Saronide','Ovate','Archidruide'],sorts:[{id:'s1',nom:'Philtre',niv:1},{id:'s2',nom:'Gui',niv:1},{id:'s3',nom:'Brume',niv:2},{id:'s4',nom:'Pluie',niv:2},{id:'s5',nom:'Chêne',niv:3},{id:'s6',nom:'Orage',niv:3}],rit:[]}),
    'fiches/f-drs':fi('f-drs','org','Druides',{rangs:[{id:'r9',m:'Archidruide'},{id:'r2',m:'Ovate'},{id:'r3',m:'Saronide'},{id:'r4',m:'Eubage'}],img:''}),
    'portraits/ill-fiche-f-drs':{img:PIX},
    'fiches/f-obj':fi('f-obj','objet','Tube',{cat:'rem'}),
    'gains/all':{events:[]},'meta/secrets':{list:[],props:[],lot:[]},'meta/pouvoirs':{byId:{}},
    'meta/creatures':{list:[{id:'elfes',nom:'Elfes',fam:'trad',done:true}]},
    'meta/races':{byId:{elfes:{sing:'Elfe',plur:'Elfes',car:{},cap:[],traits:[],eye:EYE,por:{tai:'Petite'}}}}};}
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
    const db=fakeDb(JSON.parse(JSON.stringify(DOCS)));
    let {page,errs,ctx}=await open(browser,base,db,'lorenzo');let t;
    console.log('Niveaux en liste libre');
    ok(await E(page,()=>aoLvs(S.fiches['f-dru']).map(L=>L.id+':'+aoLvRg(L)).join(',')==='n1:1-2,n2:3-4,n3:5-6,n4:7'),'ancien format lu : 4 niveaux, tranches 1-2 … 7');
    await E(page,()=>{fiSave(clone(S.fiches['f-dru']),true);});
    ok(await E(page,()=>S.fiches['f-drs'].rangs.map(r=>r.m+':'+(r.niv||'')).join(',')==='Archidruide:n4,Ovate:n3,Saronide:n2,Eubage:n1'),'rangs reliés aux niveaux');
    /* fenêtre Niveaux : ajout d'un 5e niveau attribué, préparé */
    t=await go(page,"S.view='univers';S.uni='art';S.fi='f-dru';S.edit=true");
    await E(page,()=>{fiAct('aoNiv',{});});await page.waitForTimeout(100);
    ok(await E(page,()=>document.querySelectorAll('.aolvr').length===4),'fenêtre Niveaux : 4 lignes');
    await E(page,()=>{fiAct('aoLvAdd',{});const g=S.dlg,L=g.L[4];L.nom='Barde de la 5e saison';L.com='Légende';fiAct('aoLvMode',{i:'4',v:'attr'});g.L[4].pre='7';fiAct('aoLvH',{i:'4'});fiAct('aoNivSave',{});});
    ok(await E(page,()=>{const L=aoLvs(S.fiches['f-dru']);return L.length===5&&L[4].mode==='attr'&&L[4].pre===7&&L[4].h===1;}),'5e niveau attribué, prérequis 7, préparé');
    ok(await E(page,()=>{const R=S.fiches['f-drs'].rangs;return R[0].m==='Barde de la 5e saison'&&R[0].h===1&&R[0].pre===7&&/^nv-/.test(R[0].niv);}),'organisation : rang créé en tête, préparé, prérequis');
    /* tranches qui se chevauchent : refus */
    await E(page,()=>{fiAct('aoNiv',{});const g=S.dlg;g.L[1].de='2';fiAct('aoNivSave',{});});
    ok(await E(page,()=>S.dlg&&/se suivent/.test(S.dlg.err||'')),'tranches qui se chevauchent : refusé');
    /* retrait d'un niveau atteint : refusé */
    await E(page,()=>{S.dlg=null;fiAct('aoNiv',{});const g=S.dlg;g.L.splice(3,1);fiAct('aoNivSave',{});});
    ok(await E(page,()=>S.dlg&&/Kerian/.test(S.dlg.err||'')),'retrait d\'un niveau atteint (Kerian) : refusé');
    /* rang maximum : 8e rang en compétence */
    await E(page,()=>{S.dlg=null;fiAct('aoNiv',{});const g=S.dlg;g.L.splice(4,0,{id:'nv-gd',nom:'Grand druide',com:'',mode:'comp',de:'8',a:'9'});fiAct('aoNivSave',{});});
    ok(await E(page,()=>aoMax(S.fiches['f-dru'])===9&&ref(S.chars.kerian,'art:f-dru').max===9),'rang maximum = fin de la dernière tranche (9)');
    ok(await E(page,()=>/2 sorts Archidruide requis/.test(aoGate(S.chars.kerian,'art:f-dru',8))),'montée vers la nouvelle tranche : 2 sorts du niveau précédent requis');
    /* œil : invisible des joueurs */
    t=await go(page,"S.dlg=null;S.view='univers';S.uni='art';S.fi='f-dru'");
    ok(/Barde de la 5e saison/.test(t),'MJ : niveau préparé visible');
    /* attribution */
    t=await go(page,"S.view='sheet';S.sel='kerian';S.shTab='prog'");
    ok(/Barde de la 5e saison/.test(t)&&/Attribuer/.test(t),'Progrès : niveau attribuable (MJ)');
    await E(page,()=>{fiAct('aoAtt',{id:'kerian',f:'f-dru',l:aoLvs(S.fiches['f-dru'])[5].id});});
    ok(await E(page,()=>aoAtt(S.chars.kerian,S.fiches['f-dru']).length===1&&aoTop(S.chars.kerian,S.fiches['f-dru']).nom==='Barde de la 5e saison'),'niveau attribué : plus haut niveau de Kerian');
    /* délier / lier depuis l'organisation */
    await E(page,()=>{S.view='univers';S.uni='org';S.fi='f-drs';fiAct('fiORangs',{});const g=S.dlg,r=g.R.find(x=>x.m==='Ovate');r.niv='';fiAct('fiORSave',{});});
    ok(await E(page,()=>{const L=aoLvs(S.fiches['f-dru']).find(x=>x.id==='n3'),r=S.fiches['f-drs'].rangs.find(x=>x.m==='Ovate');return L&&L.nl===1&&r&&!r.niv&&r.nl===1;}),'délier : le rang et le niveau restent, sans lien');
    await E(page,()=>{fiSave(clone(S.fiches['f-dru']),true);});
    ok(await E(page,()=>S.fiches['f-drs'].rangs.filter(x=>x.m==='Ovate').length===1),'délié : pas de rang recréé');
    await E(page,()=>{fiAct('fiORangs',{});const g=S.dlg;g.R.unshift({id:'rmm',m:'Merlin',niv:'new',pre:'9'});fiAct('fiORSave',{});});
        ok(await E(page,()=>{const L=aoLvs(S.fiches['f-dru']).find(x=>x.nom==='Merlin');const r=S.fiches['f-drs'].rangs.find(x=>x.m==='Merlin');return L&&L.mode==='attr'&&L.pre===9&&r&&r.niv===L.id;}),'nouveau niveau depuis un rang : niveau attribué créé et lié');
    await E(page,()=>{fiAct('fiORangs',{});const g=S.dlg;g.R=g.R.filter(x=>x.m!=='Eubage');fiAct('fiORSave',{});});
    ok(await E(page,()=>S.dlg&&/Retrait impossible/.test(S.dlg.err||'')),'retrait d\'un rang lié atteint : refusé');
    t=await go(page,"S.dlg=null;S.view='univers';S.uni='org';S.fi='f-drs'");
    ok(/≙ Druidisme/.test(t),'rangs internes : ≙');
    /* recadrage */
    console.log('Recadrage');
    t=await go(page,"S.view='univers';S.uni='org';S.fi='f-drs'");
    ok(await E(page,()=>!!document.querySelector('.cadbtn')),'bouton Recadrer sur l\'image d\'en-tête');
    await E(page,()=>{fiAct('gaCad',{k:'fiche',id:'f-drs'});});await page.waitForTimeout(600); /* fenêtre ouverte (animation) */
    ok(await E(page,()=>!!document.getElementById('cadFr')),'fenêtre de recadrage');
    const fr=await page.$('#cadFr');const bb=await fr.boundingBox();await page.mouse.move(bb.x+bb.width/2,bb.y+bb.height/2);await page.mouse.down();await page.mouse.move(bb.x+bb.width/2-60,bb.y+bb.height/2-30,{steps:4});await page.mouse.up();
    await E(page,()=>{const z=document.getElementById('cadZ');z.value='2';z.dispatchEvent(new Event('input',{bubbles:true}));});
    ok(await E(page,()=>S.dlg.x>50&&S.dlg.y>50&&S.dlg.z===2),'glisser et zoom');
    await E(page,()=>{fiAct('gaCadOk',{});});
    ok(await E(page,()=>{const c=S.fiches['f-drs'].cad;const im=document.querySelector('.ux2heroimg img');return c&&c.z===2&&im&&/scale\(2\)/.test(im.getAttribute('style')||'');}),'cadrage enregistré et appliqué à l\'en-tête');
    /* listes de l'appli */
    console.log('Listes de l\'appli');
    t=await go(page,"S.view='params';S.ptab='listes';S.edit=true;S.fiLv='app'");
    ok(/Tailles des races/i.test(t)&&/Natures des fées/i.test(t)&&/Catégories d'objet/i.test(t),'Listes de valeurs : listes de l\'appli');
    await E(page,()=>{const P=S.lsPd;P.tai.push({nom:'Minuscule',mod:2});P.tai[0].nom='Petite taille';P.nat.push({id:'na-x',nom:'Sidhe',masque:true});P.cat.push({id:'oc-x',nom:'Relique',rem:true});fiAct('lsSave',{});});
    ok(await E(page,()=>taiMod('Minuscule')===2&&S.races.elfes.por.tai==='Petite taille'&&taiMod('Petite taille')===1),'taille ajoutée ; renommée dans les races');
    ok(await E(page,()=>GA_NAT['na-x']==='Sidhe'&&(()=>{const c={type:'PNJ',race:'Elfe',fs:'na-x'};return gaMasque(c);})()),'nature ajoutée, avec masque');
    ok(await E(page,()=>objCatNom('oc-x')==='Relique'&&objCatRem('oc-x')),'catégorie d\'objet ajoutée');
    ok(!errs.length,'aucune erreur (MJ)'+(errs.length?' : '+errs.slice(0,3).join(' | '):''));
    await ctx.close();
    /* joueur : niveau et rang préparés invisibles */
    console.log('Joueur');
    ({page,errs,ctx}=await open(browser,base,db,'anne'));
    t=await go(page,"S.view='univers';S.uni='art';S.fi='f-dru'");
    ok(!/Barde de la 5e saison/.test(t)&&/Archidruide/.test(t),'niveau préparé invisible du joueur');
    t=await go(page,"S.view='univers';S.uni='org';S.fi='f-drs'");
    ok(!/Barde de la 5e saison/.test(t),'rang préparé invisible du joueur');
    await E(page,()=>{fiAct('fiORangs',{});const g=S.dlg;g.R[0].note='note';fiAct('fiORSave',{});});
    ok(await E(page,()=>S.fiches['f-drs'].rangs.some(r=>r.m==='Barde de la 5e saison'&&r.h)),'joueur : rang préparé gardé à l\'enregistrement');
    ok(!errs.length,'aucune erreur (joueur)'+(errs.length?' : '+errs.slice(0,3).join(' | '):''));
    await ctx.close();
  }catch(e){fails++;console.error(e);}
  await browser.close();srv.close();
  console.log(fails?`\n${fails} échec(s)`:'\nTout est vert');process.exit(fails?1:0);})();
