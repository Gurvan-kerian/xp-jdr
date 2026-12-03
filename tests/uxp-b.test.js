/* Passe UX — lot B « Fiche PJ et féal » (01/12/2026). Usage : node tests/uxp-b.test.js — données inventées.
   Ordre des onglets, aide « ? », titre de profil, Fortune, historique des achats (groupe Création, pastilles, filtres, libellés nettoyés),
   Situation (précision en nom principal, ordre des blocs, ligne « Ajouter : … »), Relations (pastilles, contact de groupe, bonus « même organisation »),
   féal (Progrès · Portrait · Relations, dérivées, profils, traits, Situation et familiers dans le Portrait, sans Mentions), tour des écrans. */
const fs=require('fs'),path=require('path'),http=require('http');
const {loadApp}=require('./harness.js');
let chromium;try{({chromium}=require('playwright'));}catch(e){({chromium}=require('/opt/npm-tools/node_modules/playwright'));}
const ROOT=path.join(__dirname,'..');
let fails=0;const ok=(c,m)=>{if(c)console.log('  ✓ '+m);else{fails++;console.log('  ✗ '+m);}};
const GEN=loadApp(ROOT,['config','engine','modele']);
const now='2026-12-01T09:00:00.000Z';
function demoDocs(){const ch=(id,court,o)=>({...GEN.run(`newChar(${JSON.stringify(id)},${JSON.stringify(court)},${JSON.stringify(court)},"PJ")`),...o});
  const pnj=(id,nom,o)=>({...GEN.run(`newChar(${JSON.stringify(id)},${JSON.stringify(nom)},${JSON.stringify(nom)},"PNJ")`),vis:'rev',...o});
  const fi=(id,genre,nom,o)=>({id,genre,nom,type:'',parent:'',vis:'rev',eye:{desc:true,sait:true},desc:'',sait:[],notes:'',par:'lorenzo',cree:now,modif:now,...o});
  const EYE={fiche:true,por:true,car:true,cap:true,av:true,dv:true,pred:true,fut:true,sp:true,at:true,typ:true,pw:[true,true,true,true,true,true,true,true]};
  return {'meta/schema':{v:2},
    'players/lorenzo':{id:'lorenzo',nom:'Lorenzo',role:'MJ',persos:['kerian']},
    'players/gerard':{id:'gerard',nom:'Gérard',role:'Joueur',gestion:true,persos:[]},
    'players/anne':{id:'anne',nom:'Anne',role:'Joueur',persos:['sloan']},
    'chars/kerian':ch('kerian','Kerian',{race:'Elfe',achats:[
      {id:'a1',label:'Feerie 4',cout:20},{id:'a2',label:'Art de la Guerre 1',cout:3},
      {id:'a3',label:'Dépense · Triche',cout:3,key:'autre:Triche',date:'2026-11-14'},
      {id:'a4',label:'Spécialité (Beau monde) · offerte par Spécialités typiques',cout:0,key:'spec',date:'2026-11-16'},
      {id:'a5',label:'PP Aventurier - 3 - grand voilier à coque en fer avec son équipage : Atalante · création',cout:0,pp:3,crea:true,key:'pp:Aventurier',date:'2026-11-29',ppel:{id:'pp-46',nom:'grand voilier à coque en fer avec son équipage',rub:'E',prec:'Atalante',prof:'Aventurier'}},
      {id:'a6',label:'PP Aventurier - 3 - archéologue (principale) · création',cout:0,pp:3,crea:true,key:'pp:Aventurier',date:'2026-11-29',ppel:{id:'pp-15',nom:'archéologue',rub:'A',opt:'p',fort:4,prof:'Aventurier'}},
      {id:'a7',label:'PP Erudit - 1 - 1 langue rare au choix : Arabe · création',cout:0,pp:1,crea:true,key:'pp:Erudit',date:'2026-11-29',ppel:{id:'pp-x',nom:'1 langue rare au choix',rub:'L',prec:'Arabe',prof:'Erudit'}},
      {id:'a8',label:'Gain en jeu · Tir 6',cout:0,gain:true,date:'2026-11-20'},
      {id:'a9',label:'Conduite 5',cout:15,date:'2026-11-21'},{id:'a10',label:'Perception 6',cout:24,date:'2026-11-22'},{id:'a11',label:'Masque 5',cout:20,date:'2026-11-23'}],
      rel:[{id:'rg1',grp:true,niv:'contact',nom:'Équipage de l\'Atalante',orig:'PP Aventurier : Humains non féaux'}]}),
    'chars/sloan':ch('sloan','Sloan',{race:'Elfe'}),
    'chars/wag':pnj('wag','Henriette Loubet',{race:'Humain',rang:'Pointure'}),
    'chars/bob':pnj('bob','Bob Terminus',{race:'Elfe',rang:'Larbin'}),
    'chars/ism':pnj('ism','Ismaël',{race:'Humain',pj:'kerian',traits:{maj:{p:'Erudit',n:'Loyal'}},por:{app:'Petit homme sec'}}),
    'fiches/paris':fi('paris','lieu','Paris',{type:'Ville'}),
    'fiches/cave':fi('cave','lieu','Cave secrète',{vis:'prep'}),
    'fiches/bague':fi('bague','objet','Bague des Communards',{type:'Signe de reconnaissance'}),
    'fiches/druid':fi('druid','art','Druidisme',{comp:true,niv:[{id:'n1',nom:'Eubage',mode:'comp',de:1,a:2}],sorts:[]}),
    'fiches/ev1':fi('ev1','evenement','Le bal',{type:'Scénario',n:1,debut:{a:1900,m:3,j:2}}),
    'journaux/q1':{id:'q1',genre:'quete',type:'perso',perso:'sloan',parts:['sloan'],nom:"La Cité d'Ys",pub:true,statut:'cours',cree:now,ent:[],jauge:{id:'jg1',nom:'Indices',taille:4,cases:1,ouv:'2026-11-20',hist:[]}},
    'gains/all':{events:[]},'meta/secrets':{list:[],props:[],lot:[]},
    'meta/pouvoirs':{byId:{'pw-a':{nom:'Cri déstabilisant',cat:'ordinaire',type:'actif'}}},
    'meta/capacites':{byId:{}},
    'meta/creatures':{list:[{id:'elfes',nom:'Elfes',fam:'trad',done:true}]},
    'meta/races':{byId:{elfes:{sing:'Elfe',plur:'Elfes',car:{},cap:[],traits:[],eye:EYE,pw:{m:['pw-a'],d:[],p:'',l:''}}}}};}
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
async function open(browser,base,db,me,vp){const ctx=await browser.newContext({viewport:vp||{width:390,height:844}});const page=await ctx.newPage();const errs=[],dialogs=[];
  page.on('pageerror',e=>errs.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|service ?worker/i.test(m.text()))errs.push(m.text());});
  page.on('dialog',d=>{dialogs.push(d.message());d.dismiss().catch(()=>{});});
  await page.route('**/rest/v1/rpc/**',r=>db.handle(r));await page.route('**/functions/v1/notify',r=>r.fulfill({status:200,contentType:'application/json',body:'{"sent":0}'}));await page.route(/fonts\.(googleapis|gstatic)/,r=>r.fulfill({status:200,body:''}));
  await page.addInitScript(([me])=>{localStorage.setItem('xp.code','test');localStorage.setItem('xp.me',me);},[me]);
  await page.goto(base+'/index.html');await page.waitForFunction(()=>typeof S!=='undefined'&&S.schemaReady&&S.playersReady&&S.racesReady,null,{timeout:60000});await page.waitForTimeout(600);
  await page.evaluate(()=>{S.fichesReady=true;S.id&&(S.id.state='ok');S.view='home';render();});
  return {page,errs,ctx,dialogs};}
const E=(page,js,arg)=>page.evaluate(js,arg);
const go=(page,js)=>page.evaluate(js=>{S.dlg=null;eval(js);S._force=true;render();return document.getElementById('app').innerText;},js);
const plusTxt=page=>page.evaluate(()=>{S.dlg={kind:'menu'};render();const t=document.getElementById('sheetRoot').innerText;S.dlg=null;render();return t;});
const hasX=page=>page.evaluate(()=>{const sh=document.querySelector('#sheetRoot .sheet');return !!sh&&!!sh.querySelector('button.x,button.shx,[aria-label="Fermer"]');});


(async()=>{
  const srv=await serve(),base='http://127.0.0.1:'+srv.address().port;
  let browser;try{browser=await chromium.launch();}catch(e){browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});}
  const db=fakeDb(JSON.parse(JSON.stringify(DOCS)));
  try{
    console.log('1. Fiche PJ : onglets, Progrès, historique');
    {const {page,errs,ctx}=await open(browser,base,db,'lorenzo');
      await go(page,"navGo({t:'perso',id:'kerian'});S.shTab='prog'");
      const tabs=await E(page,()=>[...document.querySelectorAll('#app .tabs6 button')].map(b=>b.textContent.trim()));
      ok(tabs.indexOf('Situation')>=0&&tabs.indexOf('Situation')<tabs.indexOf('Relations'),'Z2-0 : Situation avant Relations ('+tabs.join(' · ')+')');
      let t=await E(page,()=>document.getElementById('app').innerText);
      ok(!/♥ = prévu/.test(t)&&await E(page,()=>!!document.querySelector('#app [data-act=xpHelp][data-k=prog]')),'Z2-1 : légende ♥ derrière « ? »');
      ok(!/Fortune : dont/.test(t),'Z2-2 : composition de la Fortune retirée');
      await page.evaluate(()=>{S.shFold={...(S.shFold||{}),'pg-hist':false};S._force=true;render();});
      const H=await E(page,()=>{const b=document.querySelector('#app #pg-hist');return b?b.innerText:'';});
      ok(/XP · 7 PP dépensés/.test(H),'H4 : en-tête « … XP · 7 PP dépensés »');
      const rows=await E(page,()=>[...document.querySelectorAll('#app #pg-hist > * .hrow:not(.hcre .hrow)')].filter(r=>!r.closest('.hcre')).map(r=>r.innerText.replace(/\s+/g,' ')));
      ok(rows.length===5,'H1 : 5 dernières lignes ('+rows.length+')');
      ok(/Création/.test(H)&&/7 PP/.test(H)&&await E(page,()=>!!document.querySelector('#app .hcreh[aria-expanded=false]')),'H1 : groupe « Création » replié en bas, avec son total');
      ok(/Tout afficher \(7\)/.test(H),'« Tout afficher (7) »');
      await page.click('#app [data-act=histToggle]');await page.waitForTimeout(100);
      const all=await E(page,()=>document.querySelector('#app #pg-hist').innerText);
      ok(/Féerie 4/.test(all)&&/Art de la guerre 1/.test(all),'H3 : orthographe (Féerie, Art de la guerre)');
      ok(/Triche/.test(all)&&!/Dépense ·/.test(all),'H3 : préfixe « Dépense · » retiré');
      ok(!/Beau monde/.test(all)&&/Gain en partie/.test(all),'spécialités offertes par un atout absentes de l\'historique ; gain en jeu = « Gain en partie »');
      ok(/Tir 6/.test(all)&&!/Gain en jeu ·/.test(all),'gain en jeu : libellé nettoyé');
      ok(!/sans date/.test(all),'plus de « sans date »');
      await page.click('#app .hcreh');await page.waitForTimeout(100);
      const cr=await E(page,()=>document.querySelector('#app .hcre').innerText.replace(/\s+/g,' '));
      ok(/Atalante/.test(cr)&&/grand voilier .* — Aventurier/.test(cr)&&/3 PP/.test(cr),'H2 : précision en nom, élément et profil en gris, pastille PP');
      ok(/Arabe/.test(cr)&&/Érudit/.test(cr)&&!/· création/.test(cr),'H2-H3 : « Arabe — Érudit », plus de « · création »');
      await page.evaluate(()=>{S.histF={kerian:'pp'};S._force=true;render();});
      ok(await E(page,()=>document.querySelectorAll('#app #pg-hist .hpill.xp').length===0),'H5 : filtre PP');
      await page.evaluate(()=>{S.histF={};S._force=true;render();});
      console.log('   Situation et Relations');
      t=await go(page,"S.shTab='situ'");
      ok(/Atalante/.test(t)&&!/grand voilier/.test(t),'Z2-7 : nom renommé affiché seul, sans le nom du catalogue (02/12)');
      ok(/archéologue · principale/.test(t),'Z2-7 : activité « archéologue · principale »');
      ok(!/depuis la création/.test(t)&&await E(page,()=>!document.querySelector('#app .srcb')),'Z2-7 : ni « depuis la création » ni pastille PP');
      const ord=await E(page,()=>[...document.querySelectorAll('#app .rblk .rbt .t')].map(x=>x.textContent));
      const iA=ord.indexOf('Activités'),iN=ord.indexOf('Possessions notables'),iC=ord.indexOf('Possessions courantes');
      ok(iA===0&&(iN<0||iC<0||iN<iC),'Z2-8 : ordre des blocs ('+ord.join(', ')+')');
      ok(/Ajouter :/.test(t)&&/Familiers/.test(await E(page,()=>document.querySelector('#app .addline').innerText)),'Z2-14 : blocs vides en une ligne « Ajouter : … »');
      await page.click('#app .addline [data-act=fmEd]');await page.waitForTimeout(150);
      ok(await E(page,()=>S.dlg&&S.dlg.kind==='fmEd'),'un nom de la ligne ouvre la saisie');
      t=await go(page,"S.shTab='rel';S.relF='all'");
      ok(!/PP Aventurier :/.test(t),'Z2-5 : contact de groupe : « Contact de groupe · note » (pas l\'origine)');
      ok(await E(page,()=>!document.querySelector('#app .rv3ch.pp,#app .rv3ch.fe')),'Z2-5 : pastilles PP et Féal retirées');
      ok(await E(page,()=>relOrgBonus(S.chars.kerian,{pnj:'wag'})===0),'Z2-6 : bonus « même organisation » supprimé');
      await page.evaluate(()=>{const n=clone(S.chars.kerian);n.rel=(n.rel||[]).concat([{id:'rl1',lib:true,niv:'contact',nom:'Sylinth',fiche:'paris',note:'vouivre'}]);saveChar(n);S._force=true;render();});
      t=await E(page,()=>document.getElementById('app').innerText);
      ok(/Sylinth/.test(t)&&/Paris · vouivre/.test(t),'contact sans fiche PNJ : nom, fiche liée et note');
      await page.click('#app [data-act=relGrp][data-id=rl1]');await page.waitForTimeout(150);
      ok(await E(page,()=>/Contact sans fiche PNJ/.test(document.getElementById('sheetRoot').innerText)),'fenêtre « Contact sans fiche PNJ »');
      ok(await E(page,()=>!document.querySelector('#sheetRoot [data-act=relLibPnj]')&&!!document.querySelector('#sheetRoot [data-act=lnk][data-t=fiche][data-id=paris]')),'fiche liée : lien « Fiche : Paris », pas de « Créer la fiche PNJ »');
      await page.evaluate(()=>{document.querySelector('#sheetRoot [data-act=lnk][data-t=fiche]').click();});await page.waitForTimeout(200);
      ok(await E(page,()=>!S.dlg&&/Paris/.test(document.getElementById('app').innerText)),'le lien ouvre la fiche liée');
      await page.evaluate(()=>{const n=clone(S.chars.kerian);n.rel=n.rel.concat([{id:'rl2',lib:true,niv:'contact',nom:'Grogh'}]);saveChar(n);navGo({t:'perso',id:'kerian'});S.shTab='rel';S._force=true;render();});
      await page.evaluate(()=>{document.querySelector('#app [data-act=relGrp][data-id=rl2]').click();});await page.waitForTimeout(150);
      await page.evaluate(()=>{document.querySelector('#sheetRoot [data-act=relLibPnj]').click();});await page.waitForTimeout(300);
      const r1=(db.get('chars/kerian').rel||[]).find(x=>x.id==='rl2');
      ok(r1&&r1.pnj&&!r1.lib&&r1.nom==='Grogh'&&db.get('chars/'+r1.pnj)&&db.get('chars/'+r1.pnj).nom==='Grogh','sans fiche liée : « + Créer la fiche PNJ » crée et relie (nom gardé)');
      await page.evaluate(id=>{delete S.chars[id];S._force=true;render();},r1.pnj);
      t=await E(page,()=>document.getElementById('app').innerText);
      ok(/Grogh/.test(t)&&!!(await E(page,()=>document.querySelector('#app [data-act=relGrp][data-id=rl2]'))),'PNJ relié supprimé : nom gardé, fenêtre « Contact » ouverte au clic');
      t=await go(page,"S.view='params';S.ptab='pnj';S.shFold={'pn-j':false}");
      ok(/Jauges de relation/i.test(t)&&!/même organisation/.test(t),'Paramètres : réglage du bonus retiré');
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs[0]:''));await ctx.close();}

    console.log('2. Féal');
    {const {page,errs,ctx}=await open(browser,base,db,'anne');
      await go(page,"navGo({t:'perso',id:'ism'});S.shTab='prog'");
      const tabs=await E(page,()=>[...document.querySelectorAll('#app .tabs6 button')].map(b=>b.textContent.trim()));
      ok(tabs.join('|')==='Progrès|Portrait|Relations','Z2-13 : onglets Progrès · Portrait · Relations');
      let t=await E(page,()=>document.getElementById('app').innerText);
      ok(/Caractéristiques dérivées/i.test(t)&&!/Valeurs dérivées/i.test(t),'Z2-11 : « Caractéristiques dérivées »');
      ok(await E(page,()=>document.querySelectorAll('#app h2').length===0),'Z2-11 : sections repliables (plus de titres h2)');
      ok(/Érudit/.test(t)&&!/rang 0/.test(t),'Z2-11 : une ligne par profil, « Érudit » accentué');
      ok(!/Traits/i.test(t),'Z2-11 : traits absents de Progrès');
      t=await go(page,"S.shTab='por'");
      ok(/Loyal/.test(t),'Z2-11 : traits dans Portrait');
      ok(!/Mentions/.test(t),'Z2-10 : pas de bloc Mentions');
      ok(/Ajouter :/.test(t)&&/Familiers/.test(t),'Z2-13 / Z2-14 : Situation et familiers en bas du Portrait');
      ok(!/Pouvoirs et capacités/.test(t),'féal : pas de « Pouvoirs et capacités »');
      t=await go(page,"S.shTab='rel'");
      ok(!/Calculé depuis les Relations des PJ/.test(t),'Z2-12 : phrase retirée');
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs[0]:''));await ctx.close();}

    console.log('2 bis. Situation : terminer, fenêtres de ligne, collections, barre collée');
    {const {page,errs,ctx}=await open(browser,base,db,'anne');
      await page.evaluate(()=>{const n=clone(S.chars.kerian);n.situ={...(n.situ||{}),orgs:[{id:'so1',nom:'Héritiers'}]};saveChar(n);
        const now=new Date().toISOString(),mk=(id,nom,o)=>fiSave({id,genre:'objet',nom,type:'Artefact',parent:'',vis:'rev',eye:{det:true,desc:true},desc:'',sait:[],par:'anne',cree:now,modif:now,det:[{id:'kerian'}],...o},true);
        mk('col','Collection privée',{});mk('o1','Stèle',{parent:'col',cat:'rem'});mk('o2','Tube',{parent:'col',cat:'rem'});});
      let t=await go(page,"navGo({t:'perso',id:'kerian'});S.shTab='situ'");
      const blkN=await E(page,()=>{const b=[...document.querySelectorAll('#app .rblk')].find(x=>/Possessions notables/i.test(x.innerText));return b?b.innerText:'';});
      ok(/Collection privée · 2 objets/.test(blkN)&&!/Stèle/.test(blkN),'collection en Possessions notables, repliée, objets non répétés');
      await page.click('#app [data-act=fiOcFold]');await page.waitForTimeout(100);
      ok(await E(page,()=>/Stèle/.test(document.querySelector('#app .ocol').innerText)),'collection dépliée : ses objets');
      await page.click('#app .ocolk [data-act=objHoldEd][data-o=o1]');await page.waitForTimeout(150);
      await page.click('#sheetRoot [data-act=objEnd]');await page.waitForTimeout(300);
      ok(((db.get('fiches/o1').det||[])[0]||{}).fin!=null,'objet : « Terminer » enregistré sur le détenteur');
      try{await page.waitForSelector('#app .ocolk .srow.end',{timeout:3000});}catch(e){} /* 02/12 : attente au lieu d'un délai fixe (test instable) */
      ok(await E(page,()=>!!document.querySelector('#app .ocolk .srow.end')),'objet terminé grisé');
      /* 03/12 : note propre à la possession */
      await E(page,()=>document.querySelector('#app .ocolk [data-act=objHoldEd][data-o=o2]').click());await page.waitForTimeout(200);
      ok(await E(page,()=>!!document.getElementById('ohNote')&&!!document.querySelector('#sheetRoot [data-act=objNoteOk]')),'fenêtre de l\'objet : champ Note et « Enregistrer »');
      await E(page,()=>{document.getElementById('ohNote').value='Offert par sa tante';document.querySelector('#sheetRoot [data-act=objNoteOk]').click();});await page.waitForTimeout(400);
      ok(((db.get('fiches/o2').det||[])[0]||{}).note==='Offert par sa tante','note enregistrée sur le détenteur');
      try{await page.waitForFunction(()=>/Offert par sa tante/.test((document.querySelector('#app .ocolk')||{}).innerText||''),null,{timeout:3000});}catch(e){}
      ok(await E(page,()=>[...document.querySelectorAll('#app .ocolk .srow')].some(r=>/Tube/.test(r.innerText)&&r.querySelector('.d')&&/Offert par sa tante/.test(r.querySelector('.d').textContent))),'note en gris sous le nom de l\'objet');
      ok(await E(page,()=>{S.shTab='prog';S.shFold={};S._force=true;render();const b=document.querySelector('[data-act=shFold][data-k="pg-fut"]');return !!b&&b.getAttribute('aria-expanded')==='false';}),'Progrès : compétences futiles repliées par défaut');
      await E(page,()=>{S.shTab='situ';S._force=true;render();});
      await page.click('#app [data-act=situEd][data-k=orgs][data-i=so1]');await page.waitForTimeout(150);
      await page.click('#sheetRoot [data-act=situEnd]');await page.waitForTimeout(300);
      ok(!!((db.get('chars/kerian').situ.orgs||[])[0]||{}).fin,'organisation quittée : fin enregistrée');
      ok(await E(page,()=>[...document.querySelectorAll('#app .srow.end')].some(r=>/Héritiers/.test(r.innerText))),'organisation quittée grisée « jusqu\'au … »');
      await page.click('#app [data-act=ppAb]');await page.waitForTimeout(150);
      ok(await E(page,()=>!!document.querySelector('#sheetRoot [data-ppl=prec]')&&!!document.querySelector('#sheetRoot [data-ppl=note]')),'ligne de PP : fenêtre avec nom affiché et détail');
      await page.fill('#sheetRoot [data-ppl=note]','Mouillé à Saint-Malo');await page.click('#sheetRoot [data-act=ppLineSave]');await page.waitForTimeout(300);
      ok((db.get('chars/kerian').achats||[]).some(a=>a.ppel&&a.ppel.note==='Mouillé à Saint-Malo'),'détail enregistré');
      ok(!/Abandonner \/ retirer/.test(await E(page,()=>document.getElementById('app').innerText)),'plus de lien « Abandonner / retirer » sur les lignes');
      await page.evaluate(()=>{S.shTab='prog';S._force=true;render();window.scrollTo(0,0);shStuck();});
      ok(await E(page,()=>!document.body.classList.contains('shstuck')),'haut de la fiche : barre collée masquée');
      await page.evaluate(()=>{window.scrollTo(0,1500);shStuck();});
      ok(await E(page,()=>document.body.classList.contains('shstuck')&&getComputedStyle(document.querySelector('.shstk')).display==='flex'),'fiche défilée : barre collée visible');
      ok(await E(page,()=>document.querySelectorAll('.shstk .shstkt button').length===7&&!!document.querySelector('.shstk [data-act=shPick]')),'barre : portrait ▾ et 7 onglets');
      await page.click('.shstk [data-act=shTab][data-v=fiche]');await page.waitForTimeout(150);
      ok(await E(page,()=>S.shTab==='fiche'),'onglet changé depuis la barre');
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs[0]:''));await ctx.close();}

    console.log('3. Tour des écrans');
    for(const [me,vp] of [['lorenzo',{width:1280,height:900}],['anne',null]]){const {page,errs,ctx}=await open(browser,base,db,me,vp);
      for(const st of [...['prog','fiche','feer','situ','rel','jour','gal'].map(t=>({view:'sheet',sel:'kerian',shTab:t})),...['prog','por','rel'].map(t=>({view:'sheet',sel:'ism',shTab:t})),{view:'sheet',sel:'wag'},{view:'params',ptab:'pnj'}])
        await page.evaluate(o=>{S.fi=null;S.dlg=null;Object.assign(S,o);S.shFold={'pg-hist':false};render();},st);
      ok(errs.length===0,me+' : aucune erreur'+(errs.length?' : '+errs.join(' | '):''));await ctx.close();}
  }catch(e){fails++;console.log('  ✗ '+e.stack);}
  await browser.close();srv.close();
  console.log(fails?`\n${fails} échec(s)`:'\nTout est bon.');process.exit(fails?1:0);
})();
