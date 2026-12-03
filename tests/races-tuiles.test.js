/* Lot « Races en tuiles » (03/12/2026). Usage : node tests/races-tuiles.test.js — données inventées.
   Liste en tuiles avec marqueurs de découverte (œil ouvert ET bloc renseigné), complète = tout plein (Portrait compris), bouton « Fiche complète » qui prévaut,
   avertissement et signalement des blocs vides, Avantages et désavantages sous un seul œil ; MJ au téléphone, joueur sur ordinateur, Visiteur. */
const fs=require('fs'),path=require('path'),http=require('http');
const {loadApp}=require('./harness.js');
let chromium;try{({chromium}=require('playwright'));}catch(e){({chromium}=require('/opt/npm-tools/node_modules/playwright'));}
const ROOT=path.join(__dirname,'..');
let fails=0;const ok=(c,m)=>{if(c)console.log('  ✓ '+m);else{fails++;console.log('  ✗ '+m);}};
const GEN=loadApp(ROOT,['config','engine','modele']);
const CAR={'Agilité':[2,6],'Esprit':[1,5]};
const T8=[true,true,true,true,true,true,true,true],F8=[false,false,false,false,false,false,false,false];
const EYE=(o)=>({fiche:true,por:true,car:true,cap:true,av:true,dv:true,pred:true,fut:true,at:true,typ:true,sp:true,pw:T8.slice(),...o});
const race=(sing,o)=>({sing,fem:'',car:CAR,cap:[{id:'cap-vision',v:''}],choix:[],av:[{id:'av-1',nom:'Grâce',desc:'',fx:[]}],dv:[{id:'dv-1',nom:'Fragile',desc:'',fx:[]}],
  at:[{id:'at-1',nom:'Pas léger',desc:'',fx:[]}],typ:[],sp:[],spf:[],pred:['Classe'],fut:['Danse'],por:{acc:'Une accroche.'},traits:[],
  pw:{m:['pw-a','pw-b','pw-c','pw-d'],d:['pw-e','pw-f'],p:'pw-g',l:'pw-h'},pwi:F8.slice(),pwv:[],kanka:'',eye:EYE({}),...o});
const P={};'abcdefgh'.split('').forEach((c,i)=>P['pw-'+c]={nom:'Pouvoir '+c.toUpperCase(),desc:'d',fx:[],var:[],type:'actif',nat:i<4?'m':i<6?'d':'m'});
const DOCS={'meta/schema':{v:2},'players/lorenzo':{id:'lorenzo',nom:'Lorenzo',role:'MJ',persos:[]},'players/anne':{id:'anne',nom:'Anne',role:'Joueur',persos:['kerian']},
  'chars/kerian':{...GEN.run(`newChar('kerian','Kerian','Kerian','PJ')`),race:'Elfe'},
  'meta/creatures':{list:[{id:'elfes',nom:'Elfes',fam:'trad',done:false},{id:'trolls',nom:'Trolls',fam:'trad',done:true,date:'2026-11-20'},{id:'gnomes',nom:'Gnomes',fam:'trad',done:false},
    {id:'ogres',nom:'Ogres',fam:'trad',done:false},{id:'smogs',nom:'Smogs',fam:'mod',done:false}]},
  'meta/races':{byId:{
    elfes:race('Elfe',{eye:EYE({pw:[true,true,true,true,true,true,true,false]})}),
    trolls:race('Troll',{dv:[],pw:{m:['pw-a','pw-b','pw-c','pw-d'],d:['pw-e','pw-f'],p:'pw-g',l:''},eye:EYE({por:false})}),
    gnomes:race('Gnome',{at:[],typ:[],pw:{m:['pw-a','pw-b','pw-c','pw-d'],d:['pw-e','pw-f'],p:'pw-g',l:''},pwi:[false,false,false,false,false,false,false,true]}),
    ogres:race('Ogre',{eye:EYE({fiche:false})}),
    smogs:race('Smog',{pw:{m:['pw-a','pw-b','pw-c','pw-d'],d:['pw-e','pw-f'],p:'',l:'pw-h'},eye:{fiche:true,car:true,pw:[true,true,false,false,false,false,false,false]}})}},
  'meta/pouvoirs':{byId:P},'meta/capacites':{byId:{'cap-vision':{nom:'Vision nocturne',desc:'d',fx:[]}}},
  'gains/all':{events:[{id:'g-trolls',date:'2026-11-20',titre:'Trolls complété',type:'Race de l\'univers',creature:{id:'trolls'},entries:[{perso:'kerian',nature:'Groupe',montant:1}]},
    {id:'s1',date:'2026-11-28',titre:'Session',type:'Scénario',session:true,entries:[{perso:'kerian',nature:'Groupe',montant:2}]}]}};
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
async function open(browser,base,db,me,vp){const ctx=await browser.newContext({viewport:vp||{width:390,height:844}});const page=await ctx.newPage();const errs=[];
  page.on('pageerror',e=>errs.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|service ?worker/i.test(m.text()))errs.push(m.text());});
  await page.route('**/rest/v1/rpc/**',r=>db.handle(r));await page.route('**/functions/v1/notify',r=>r.fulfill({status:200,contentType:'application/json',body:'{"sent":0}'}));await page.route(/fonts\.(googleapis|gstatic)/,r=>r.fulfill({status:200,body:''}));
  await page.addInitScript(([me])=>{localStorage.setItem('xp.code','test');localStorage.setItem('xp.me',me);},[me]);
  await page.goto(base+'/index.html');await page.waitForFunction(()=>typeof S!=='undefined'&&S.schemaReady&&S.playersReady&&S.racesReady&&S.creaturesReady&&S.pouvoirsReady,null,{timeout:60000});await page.waitForTimeout(400);
  await page.evaluate(()=>{S.fichesReady=true;S.id&&(S.id.state='ok');S.view='team';render();});
  return {page,errs,ctx};}
const wait=(page,n)=>page.waitForTimeout(n||300);
const list=page=>page.evaluate(()=>{S.view='univers';S.uni='creatures';S.rf=null;S._force=true;render();
  return [...document.querySelectorAll('.rtile')].map(t=>{const m=[...t.querySelectorAll('.rmk')];const on=l=>l?l.querySelectorAll('.on').length:-1;
    return {id:t.querySelector('[data-act=rfOpen]').dataset.id,l1:on(m[0]),l2:on(m[1]),n1:m[0]&&m[0].children.length,n2:m[1]&&m[1].querySelectorAll('i').length,ok:!!t.querySelector('.rtok'),cache:!!t.querySelector('.rtcache'),eye:!!t.querySelector('.rteye .eye')};});});
const tile=(L,id)=>L.find(t=>t.id===id)||{};

(async()=>{
  const srv=await serve(),base='http://127.0.0.1:'+srv.address().port;
  let browser;try{browser=await chromium.launch();}catch(e){browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});}
  try{
    console.log('MJ téléphone');{const db=fakeDb(JSON.parse(JSON.stringify(DOCS)));const {page,errs,ctx}=await open(browser,base,db,'lorenzo');
      let L=await list(page);
      ok(L.length===5,'5 tuiles (race cachée comprise pour le MJ)');
      const cols=await page.evaluate(()=>getComputedStyle(document.querySelector('.rtgrid')).gridTemplateColumns.split(' ').length);ok(cols===2,'grille de 2 colonnes au téléphone');
      const e=tile(L,'elfes');ok(e.n1===5&&e.n2===9,'5 marqueurs (Portrait, Nature) puis 9 (Capacités, 8 pouvoirs)');
      ok(e.l1===5&&e.l2===8&&!e.ok,'Elfe : légendaire fermé → 8 sur 9, pas complète');
      const t=tile(L,'trolls');ok(t.l1===5&&t.l2===9&&t.ok,'Troll complète (Portrait fermé, blocs vides) : tous les marqueurs pleins, ★ Complète');
      const g=tile(L,'gnomes');ok(g.l1===4&&g.l2===9,'Gnome : atouts vides → marqueur vide ; légendaire « Inconnu » ouvert → plein');
      const o=tile(L,'ogres');ok(o.cache&&o.eye,'race cachée : mention « Cachée » et œil sur la tuile');
      const s=tile(L,'smogs');ok(s.l1===1&&s.l2===2,'Smog : seuls les marqueurs ouverts et renseignés (Caractéristiques, 2 pouvoirs)');
      const cls=await page.evaluate(()=>{const m=document.querySelector('[data-act=rfOpen][data-id=elfes]').closest('.rtile').querySelectorAll('.rmk')[1];return [...m.querySelectorAll('i')].map(i=>i.className).join('|');});
      ok(/rmi sq bl.*rmi rd bl.*rmi rd bl.*rmi rd bl.*rmi rd bl.*rmi rd pu.*rmi rd pu.*rmi rd la.*rmst/.test(cls),'ligne Pouvoirs : carré, 4 ronds bleus, 2 pourpres, rond laiton, étoile');
      ok(await page.evaluate(()=>{const a=document.querySelector('.rmk .rd.la');const b=document.querySelector('.rmk .rd.bl');return a.getBoundingClientRect().width===b.getBoundingClientRect().width;}),'rond du profond de même taille que les autres');
      await page.evaluate(()=>document.querySelector('.rtsum .qbtn').click());await wait(page);
      ok(await page.evaluate(()=>/profond/.test((document.querySelector('.rtleg')||{}).textContent||'')&&/œil d'une tuile/.test(document.querySelector('.rtleg').textContent)),'légende derrière « ? » (avec l\'aide de l\'œil pour le MJ)');
      ok(await page.evaluate(()=>sigAuto().some(x=>x.obj.id==='trolls'&&/blocs vides/.test(x.champ)&&/légendaire/.test(x.note))),'signalement « À traiter » : race complète avec blocs vides (pouvoir légendaire)');
      ok(await page.evaluate(()=>!sigAuto().some(x=>x.obj.id==='elfes'&&/blocs vides/.test(x.champ))),'pas de signalement sur une race non complète');
      /* fiche : en-tête et onglet Nature */
      const F=await page.evaluate(()=>{document.querySelector('[data-act=rfOpen][data-id=elfes]').click();S.rfTab='nat';S._force=true;render();
        return {mk:document.querySelectorAll('.rhmk .rmk').length,gau:!!document.querySelector('.rgau'),blk:[...document.querySelectorAll('.rblk .rbt .t')].map(t=>t.textContent).join('|'),eyes:[...document.querySelectorAll('.rblk .eye')].map(b=>b.dataset.k).join(',')};});
      ok(F.mk===2&&!F.gau,'en-tête de la fiche : marqueurs à la place de la jauge « Visibilité »');
      ok(F.blk==='Caractéristiques|Avantages et désavantages|Atouts féeriques|Compétences de prédilection'&&F.eyes==='car,avdv,atyp,comp','Nature : 4 blocs, Avantages et désavantages sous un seul œil');
      await page.evaluate(()=>document.querySelector('.rblk .eye[data-k=avdv]').click());await wait(page);
      ok(/Avantages et désavantages/.test(await page.evaluate(()=>document.getElementById('sheetRoot').innerText)),'confirmation de l\'œil « Avantages et désavantages »');
      await page.evaluate(()=>document.querySelector('[data-act=eyeOk]').click());await wait(page,500);
      let R=db.get('meta/races').byId.elfes.eye;ok(R.av===false&&R.dv===false,'un seul œil ferme avantages et désavantages');
      await page.evaluate(()=>raceEyeSet('elfes','avdv',0,true,'s1'));await wait(page,400);
      /* ouverture du dernier œil → complète, XP avec session */
      await page.evaluate(()=>{S.dlg={kind:'eye',t:'race',id:'elfes',k:'pw',i:7,open:true,sess:'s1'};S._force=true;render();});await wait(page);
      ok(/devient complète/.test(await page.evaluate(()=>document.getElementById('sheetRoot').innerText)),'ouvrir le dernier œil : la fiche devient complète (annoncé)');
      await page.evaluate(()=>document.querySelector('[data-act=eyeOk]').click());await wait(page,600);
      let C=db.get('meta/creatures').list,E=db.get('gains/all').events;
      ok(C.find(c=>c.id==='elfes').done&&E.some(v=>v.creature&&v.creature.id==='elfes'&&v.sessionId==='s1'),'Elfe complète : ligne d\'XP rattachée à la session');
      /* refermer un œil d'une race complète : plus complète, ligne retirée */
      await page.evaluate(()=>raceEyeSet('elfes','por',0,false));await wait(page,500);
      C=db.get('meta/creatures').list;E=db.get('gains/all').events;
      ok(!C.find(c=>c.id==='elfes').done&&!E.some(v=>v.creature&&v.creature.id==='elfes'),'refermer le Portrait : plus complète, ligne d\'XP retirée');
      /* bouton « Fiche complète » : avertissement des blocs vides, complète quand même */
      await page.evaluate(()=>{document.querySelector('[data-act=rfBack]')&&document.querySelector('[data-act=rfBack]').click();S.dlg={kind:'eye',t:'race',id:'smogs',k:'all',i:0,open:true,sess:'s1'};S._force=true;render();});await wait(page);
      const sh=await page.evaluate(()=>document.getElementById('sheetRoot').innerText);
      ok(/Encore vide/.test(sh)&&/Pouvoir profond/.test(sh)&&/quand même complète/.test(sh),'bouton « Fiche complète » : avertissement « Encore vide : Pouvoir profond »');
      await page.evaluate(()=>document.querySelector('[data-act=eyeOk]').click());await wait(page,600);
      C=db.get('meta/creatures').list;ok(C.find(c=>c.id==='smogs').done&&db.get('gains/all').events.some(v=>v.creature&&v.creature.id==='smogs'),'Smog complète malgré le bloc vide, XP donnée');
      L=await list(page);ok(tile(L,'smogs').l1===5&&tile(L,'smogs').l2===9,'Smog : tous les marqueurs pleins');
      ok(await page.evaluate(()=>sigAuto().some(x=>x.obj.id==='smogs'&&/Pouvoir profond/.test(x.note))),'signalement des blocs vides de Smog');
      ok(db.get('meta/creatures').list.find(c=>c.id==='trolls').done&&db.get('gains/all').events.some(v=>v.id==='g-trolls'),'race déjà complète : reste complète, XP gardée');
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs.join(' | '):''));await ctx.close();}
    console.log('Joueur ordinateur');{const db=fakeDb(JSON.parse(JSON.stringify(DOCS)));const {page,errs,ctx}=await open(browser,base,db,'anne',{width:1280,height:900});
      let L=await list(page);
      ok(L.length===4&&!tile(L,'ogres').id,'race cachée absente pour le joueur');
      ok(L.every(t=>!t.eye&&!t.cache),'ni œil ni « Cachée » pour le joueur');
      ok(tile(L,'elfes').l2===8&&tile(L,'trolls').ok,'jauges visibles du joueur');
      const cols=await page.evaluate(()=>getComputedStyle(document.querySelector('.rtgrid')).gridTemplateColumns.split(' ').length);ok(cols>=3,'plusieurs colonnes sur ordinateur ('+cols+')');
      /* le joueur renseigne les atouts (bloc ouvert vide) : la race devient complète, XP sans session */
      await page.evaluate(()=>{const r=clone(S.races.gnomes);r.at=[{id:'at-x',nom:'Bricoleur',desc:'',fx:[]}];saveRaces({...S.races,gnomes:r});});await wait(page,800);
      const C=db.get('meta/creatures').list,E=db.get('gains/all').events;
      ok(C.find(c=>c.id==='gnomes').done&&E.some(v=>v.creature&&v.creature.id==='gnomes'&&!v.sessionId),'dernier bloc renseigné par un joueur : race complète, XP sans session');
      L=await list(page);ok(tile(L,'gnomes').ok&&tile(L,'gnomes').l1===5,'tuile du Gnome : ★ Complète');
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs.join(' | '):''));
      const v=await page.evaluate(()=>{S.visit=true;S.view='univers';S.uni='creatures';S.rf=null;S._force=true;render();return {n:document.querySelectorAll('.rtile').length,eye:!!document.querySelector('.rtile .eye'),mk:document.querySelectorAll('.rtile .rmk').length};});
      ok(v.n===4&&!v.eye&&v.mk===8,'Visiteur : tuiles et jauges, sans œil');
      const n0=db.get('meta/creatures').list.filter(c=>c.done).length;await page.evaluate(()=>raceDoneSweep());await wait(page,300);
      ok(db.get('meta/creatures').list.filter(c=>c.done).length===n0,'Visiteur : aucun passage à complète');
      await ctx.close();}
  }catch(e){fails++;console.log('ERREUR',e);}
  await browser.close();srv.close();console.log(fails?fails+' échec(s)':'Tout est vert');process.exit(fails?1:0);})();
