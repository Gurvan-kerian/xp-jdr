/* Passe UX — lot A « Socle » (01/12/2026). Usage : node tests/uxp-a.test.js — données inventées.
   Suppression du mode édition (MJ, gestion, joueur, Visiteur, « Voir comme un joueur »), réglages d'un art en fenêtre, ✕ sur les fenêtres,
   suppression par la corbeille de l'en-tête (fiche, PJ, PNJ, journal, pouvoir, événement) avec confirmation en ligne, confirmation en ligne des jauges,
   en-têtes (ordre des icônes, fil d'Ariane sans « › » final), barre du bas sur un PNJ, barre de liste (Filtres ▾, Tri ▾), tour des écrans. */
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
    'chars/kerian':ch('kerian','Kerian',{race:'Elfe'}),
    'chars/sloan':ch('sloan','Sloan',{race:'Elfe'}),
    'chars/wag':pnj('wag','Henriette Loubet',{race:'Humain',rang:'Pointure'}),
    'chars/bob':pnj('bob','Bob Terminus',{race:'Elfe',rang:'Larbin'}),
    'chars/ism':pnj('ism','Ismaël',{race:'Humain',pj:'kerian'}),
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
    console.log('1. Mode édition supprimé (Z1-4)');
    for(const [me,tech] of [['lorenzo',true],['gerard',true],['anne',false]]){const {page,errs,ctx}=await open(browser,base,db,me);
      ok(await E(page,()=>!document.getElementById('edBtn')),me+' : pas de bouton clé à molette');
      ok(await E(page,()=>!document.body.classList.contains('edmode')),me+' : pas de liseré de mode édition');
      ok(await E(page,()=>canEdit())===tech,me+' : droit de structure '+(tech?'actif sans bascule':'absent'));
      const pm=await plusTxt(page);
      ok(/Paramètres/.test(pm)===tech,me+' : « Paramètres » '+(tech?'visible':'absent')+' dans « Plus »');
      ok(!/mode édition requis/.test(pm),me+' : plus de « mode édition requis »');
      ok(await E(page,()=>{S.dlg={kind:'menu'};render();const R=[...document.querySelectorAll('#sheetRoot .pmrow')];const r=R.every(b=>!!b.querySelector('svg'));S.dlg=null;render();return r;}),me+' : une icône sur chaque entrée du menu « Plus » (Z1-4 b)');
      let t=await go(page,"S.view='univers';S.uni='art';S.fi='druid'");
      ok(await E(page,()=>!document.querySelector('#app .aoreg')),me+' : réglages de l\'art absents de la page');
      if(tech){await page.evaluate(()=>{fiOpenDlg({kind:'fiHead',id:'druid',nom:'Druidisme',type:'',parent:''});render();});
        ok(await E(page,()=>!!document.querySelector('#sheetRoot [data-act=aoRegOpen]')),me+' : bouton « Réglages de l\'art… » dans la fenêtre de modification');
        await page.click('#sheetRoot [data-act=aoRegOpen]');await page.waitForTimeout(150);
        ok(await E(page,()=>S.dlg&&S.dlg.kind==='aoReg'&&/Compétence cachée/.test(document.getElementById('sheetRoot').innerText)),me+' : fenêtre « Réglages de l\'art »');
        ok(await hasX(page),me+' : ✕ sur la fenêtre des réglages');
        await page.click('#sheetRoot [data-act=aoPComp]');await page.waitForTimeout(100);await page.click('#sheetRoot [data-act=aoPSave]');await page.waitForTimeout(250);
        ok(db.get('fiches/druid').comp===false&&!(await E(page,()=>S.dlg)),me+' : réglage enregistré, fenêtre refermée');
        await page.evaluate(()=>{const f=clone(S.fiches.druid);f.comp=true;fiSave(f,true);});await page.waitForTimeout(150);}
      t=await go(page,"S.view='univers';S.uni='lieu';S.fi=null");
      ok(/Cave secrète/.test(t)===(me==='lorenzo'),me+' : lieu préparé '+(me==='lorenzo'?'vu (MJ)':'invisible'));
      if(me==='gerard')ok(await E(page,()=>!isGest()&&canEdit()&&!fiSee(S.fiches.cave)),'gestion : structure sans accès au masqué');
      ok(!errs.length,me+' : aucune erreur'+(errs.length?' : '+errs[0]:''));await ctx.close();}
    {const {page,errs,ctx}=await open(browser,base,db,'lorenzo');
      await page.evaluate(()=>{S.asPlayer=true;render();});
      ok(await E(page,()=>!canEdit()),'« Voir comme un joueur » : structure coupée');
      ok(!/Paramètres/.test(await plusTxt(page)),'« Voir comme un joueur » : « Paramètres » absent');
      await page.evaluate(()=>{S.asPlayer=false;S.visit=true;render();});
      ok(await E(page,()=>!canEdit()&&!isUser()),'Visiteur : lecture seule');
      let t=await go(page,"S.view='univers';S.uni='lieu';S.fi='paris'");
      ok(await E(page,()=>!document.querySelector('#app [data-act=fiDelAsk],#app [data-act=fiHead]')),'Visiteur : ni crayon ni corbeille sur une fiche');
      await page.evaluate(()=>{S.visit=false;render();});
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs[0]:''));await ctx.close();}

    console.log('2. Suppression par la corbeille de l\'en-tête (Z1-2, Z1-3), confirmation en ligne');
    {const {page,errs,ctx,dialogs}=await open(browser,base,db,'anne');
      await go(page,"S.view='univers';S.uni='objet';S.fi='bague'");
      const ord=await E(page,()=>[...document.querySelectorAll('#app .ux2top .ibtn,#app .ux2top .ux4cpm,#app .ux2top button')].map(b=>b.dataset.act).filter(Boolean));
      ok(ord.indexOf('fiHead')>=0&&ord.indexOf('fiDelAsk')>ord.indexOf('fiHead'),'joueur : crayon puis corbeille sur une fiche ('+ord.join(', ')+')');
      await page.click('#app [data-act=fiDelAsk]');await page.waitForTimeout(100);
      ok(await E(page,()=>!!document.querySelector('#app .delconf [data-act=fiDelOk2]')),'confirmation en ligne sous l\'en-tête');
      ok(/Confirmer/.test(await E(page,()=>document.querySelector('#app [data-act=fiDelOk2]').textContent)),'bouton « Confirmer » (Z1-7)');
      await page.click('#app [data-act=fiDelOk2]');await page.waitForTimeout(250);
      ok(!db.get('fiches/bague'),'fiche supprimée par un joueur');
      await page.evaluate(()=>{fiOpenDlg({kind:'fiHead',id:'paris',nom:'Paris',type:'Ville',parent:''});render();});
      ok(await E(page,()=>!/Supprimer la fiche/.test(document.getElementById('sheetRoot').innerText)),'plus de « Supprimer la fiche » en bas de la fenêtre');
      ok(await hasX(page),'✕ sur la fenêtre de modification');
      await go(page,"navGo({t:'perso',id:'sloan'})");
      ok(await E(page,()=>!document.querySelector('#app [data-act=cDel]')),'joueur : pas de corbeille sur un PJ');
      await page.evaluate(()=>{S.dlg={kind:'pc',id:'sloan',sh:1};render();});
      ok(await E(page,()=>!/Zone sensible/.test(document.getElementById('sheetRoot').innerText)),'fenêtre d\'identité : plus de « Zone sensible »');
      await go(page,"navGo({t:'perso',id:'bob'})");
      ok(await E(page,()=>!!document.querySelector('#app [data-act=cDel]')),'joueur : corbeille sur un PNJ');
      ok(await E(page,()=>document.querySelector('#bnav [aria-current=true] span').textContent)==='Univers','page PNJ : « Univers » allumé dans la barre du bas (B1)');
      await page.click('#app [data-act=cDel]');await page.waitForTimeout(100);await page.click('#app [data-act=cDelOk]');await page.waitForTimeout(250);
      ok(!db.get('chars/bob'),'PNJ supprimé par un joueur');
      await go(page,"navGo({t:'perso',id:'ism'})");
      ok(await E(page,()=>document.querySelector('#bnav [aria-current=true] span').textContent)==='Personnages','page du féal : « Personnages » allumé');
      console.log('   carnet et jauge (D1)');
      await go(page,"navGo({t:'perso',id:'sloan'});S.shTab='jour';S.jrSel='q';S.jrOpen='q1'");
      const cr=await E(page,()=>document.querySelector('#app .crumb').innerText.replace(/\s+/g,' '));
      ok(/Personnages › Sloan › Carnets/.test(cr),'fil d\'Ariane « Personnages › Sloan › Carnets » en haut (A2) : '+cr);
      ok(await E(page,()=>document.querySelectorAll('#app .crumb').length===1),'un seul fil d\'Ariane');
      ok(await E(page,()=>!!document.querySelector('#app [data-act=jrDelAsk]')),'corbeille dans l\'en-tête du carnet');
      await page.click('#app [data-act=jrJgDel]');await page.waitForTimeout(150);
      ok(await E(page,()=>!!document.querySelector('#app .jgdc')),'fermer la jauge : confirmation en ligne');
      ok(dialogs.length===0,'aucune boîte confirm() du navigateur');
      await page.click('#app .jgdc [data-ok="1"]');await page.waitForTimeout(250);
      ok(!db.get('journaux/q1').jauge,'jauge fermée après « Confirmer »');
      await page.click('#app [data-act=jrDelAsk]');await page.waitForTimeout(100);await page.click('#app [data-act=jrDelNo]');await page.waitForTimeout(100);
      ok(!!db.get('journaux/q1')&&await E(page,()=>!document.querySelector('#app .delconf')),'« Annuler » garde le carnet');
      await page.evaluate(()=>{fiOpenDlg({kind:'jrHead',cid:'sloan',id:'q1',genre:'quete',nom:"La Cité d'Ys",type:'',qt:'perso',parts:['sloan'],txt:'',pub:true});render();});
      ok(await E(page,()=>!document.querySelector('#sheetRoot [data-act=jrDel]')),'fenêtre du carnet : plus de bouton de suppression');
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs[0]:''));await ctx.close();}
    {const {page,errs,ctx}=await open(browser,base,db,'lorenzo');
      await go(page,"navGo({t:'perso',id:'sloan'})");
      ok(await E(page,()=>!!document.querySelector('#app .ux2top [data-act=cDel]')),'MJ : corbeille sur un PJ');
      await page.click('#app [data-act=cDel]');await page.waitForTimeout(100);
      ok(await E(page,()=>!!document.querySelector('#app .delconf [data-act=cDelOk]')),'MJ : confirmation en ligne pour un PJ');
      await page.click('#app [data-act=cDelNo]');await page.waitForTimeout(100);ok(!!db.get('chars/sloan'),'« Annuler » garde le PJ');
      const h=await E(page,()=>{const t=document.querySelector('#app .shid');return t?t.getBoundingClientRect().bottom-document.getElementById('app').getBoundingClientRect().top:999;});
      ok(h<200,'en-tête PJ compact au téléphone ('+Math.round(h)+' px, A3)');
      ok(await E(page,()=>!!document.querySelector('#app .shname .shxp')),'nom et XP sur une ligne (A3)');
      let t=await go(page,"S.view='univers';S.uni='pouvoirs';S.fi='pw:pw-a'");
      const pcr=await E(page,()=>document.querySelector('#app .crumb').innerText);
      ok(!/Cri déstabilisant/.test(pcr),'page de pouvoir : nom non répété dans le fil d\'Ariane (A5)');
      ok(!/›\s*$/.test(pcr.trim()),'pas de « › » final');
      ok(await E(page,()=>!!document.querySelector('#app .ux2top [data-act=pwPgDel]')),'page de pouvoir : corbeille dans l\'en-tête');
      await page.click('#app [data-act=pwPgDel]');await page.waitForTimeout(100);
      ok(/Suppression impossible/.test(await E(page,()=>document.querySelector('#app .delconf').innerText)),'pouvoir utilisé : suppression refusée en ligne');
      await page.click('#app [data-act=pwPgDelNo]');
      await page.evaluate(()=>{S.dlg=elDraft('pw','pw-a');render();});
      ok(await E(page,()=>!/Zone sensible/.test(document.getElementById('sheetRoot').innerText)),'fenêtre du pouvoir : plus de « Zone sensible »');
      t=await go(page,"S.view='univers';S.uni='creatures';S.rf=null");
      ok(await E(page,()=>!!document.querySelector('#app .pghead [data-act=rfNew]'))&&!/\+ Nouvelle race/.test(t),'races : « + » d\'en-tête (C3)');
      ok(await E(page,()=>!!document.querySelector('#app [data-rfq]')),'races : recherche');
      t=await go(page,"S.view='univers';S.uni='creatures';S.rf=rfDraft('elfes');S.rfEd=false;S.rfTab='por'");
      ok(await E(page,()=>{const c=document.querySelector('#app .crumb');return c&&!/›\s*$/.test(c.innerText.trim());}),'race : pas de « › » final (A4)');
      ok(await E(page,()=>!!document.querySelector('#app .ux2top [data-act=rfEdBlk][data-b=id]'))&&!/Nom, famille, Kanka/.test(t),'race : crayon dans l\'en-tête (A4)');
      await go(page,"S.rf=null;S.view='univers';S.uni='evenement';S.fi='ev1'");
      ok(await E(page,()=>!/Le bal/.test(document.querySelector('#app .crumb').innerText)),'événement : nom non répété dans le fil d\'Ariane');
      ok(await E(page,()=>!!document.querySelector('#app .ux2top [data-act=chDelAsk]')),'événement : corbeille dans l\'en-tête');
      await page.click('#app [data-act=chEvEd]');await page.waitForTimeout(150);
      ok(await E(page,()=>!/Supprimer/.test(document.getElementById('sheetRoot').innerText)),'fenêtre de l\'événement : plus de bouton de suppression');
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs[0]:''));await ctx.close();}

    console.log('3. Listes (C1, C4), sections repliables (Z1-5)');
    {const {page,errs,ctx}=await open(browser,base,db,'anne');
      await go(page,"S.view='univers';S.uni='lieu';S.fi=null");
      ok(await E(page,()=>{const b=document.querySelector('#app .lbar');return !!b&&!!b.querySelector('input[type=search]')&&!!b.querySelector('details summary')&&!!b.querySelector('.lbso select');}),'lieux : recherche · Filtres ▾ · Tri ▾ sur une barre');
      await go(page,"S.view='univers';S.uni='pnj';S.fi=null");
      ok(await E(page,()=>!!document.querySelector('#app .pghead [data-act=pnNew]')),'PNJ : « + » pour un joueur (C4)');
      ok(await E(page,()=>!!document.querySelector('#app select[data-pnso]')),'PNJ : tri ajouté');
      await page.selectOption('#app select[data-pnso]','rang');await page.waitForTimeout(150);
      ok(await E(page,()=>[...document.querySelectorAll('#app .pgrp')].map(x=>x.textContent).some(x=>/Pointure/.test(x))),'PNJ : groupes par rang');
      await go(page,"navGo({t:'perso',id:'sloan'});S.shTab='prog'");
      ok(await E(page,()=>{const h=document.querySelector('#app .rblk .rbh');if(!h)return false;const k=[...h.children];return k[k.length-1].classList.contains('rbchev')&&/[⌄⌃]/.test(k[k.length-1].textContent);}),'section repliable : chevron au bord droit (⌄ / ⌃)');
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs[0]:''));await ctx.close();}

    console.log('4. ✕ sur les fenêtres (Z1-1) et tour des écrans');
    for(const [me,vp] of [['lorenzo',null],['gerard',{width:1280,height:900}],['anne',null]]){const {page,errs,ctx}=await open(browser,base,db,me,vp);
      const D=[{kind:'fiNew',genre:'lieu',nom:'',type:'',parent:'',vis:'rev'},{kind:'pnNew',nom:'',race:'',rang:''},{kind:'pc',id:'kerian',sh:1},{kind:'xpd',id:'kerian'},{kind:'sn'},{kind:'jrHead',cid:'kerian',id:'',genre:'journal',nom:'',type:'',qt:'perso',parts:['kerian'],txt:'',pub:false}];
      let miss=[];for(const g of D){await page.evaluate(g=>{S.dlg=null;render();if(/^(fi|pn|jr)/.test(g.kind))fiOpenDlg({...g});else S.dlg={...g};try{render();}catch(e){}},g);
        const st=await E(page,()=>{const sh=document.querySelector('#sheetRoot .sheet');return !sh?'none':(sh.querySelector('button.x,button.shx,[aria-label="Fermer"]')?'ok':'missing');});if(st==='missing')miss.push(g.kind);}
      ok(!miss.length,me+' : ✕ sur toutes les fenêtres testées'+(miss.length?' (manque : '+miss.join(', ')+')':''));
      await page.evaluate(()=>{S.dlg=null;render();});
      for(const st of [{view:'home'},{view:'team'},{view:'gains'},{view:'planning'},{view:'rules'},{view:'players'},{view:'params'},{view:'univers',uni:'home'},{view:'univers',uni:'lieu'},{view:'univers',uni:'objet'},{view:'univers',uni:'art'},{view:'univers',uni:'art',fi:'druid'},{view:'univers',uni:'pnj'},{view:'univers',uni:'pouvoirs'},{view:'univers',uni:'creatures'},{view:'univers',uni:'chron'},{view:'univers',uni:'secrets'},
        ...['prog','fiche','feerie','rel','situ','jour','gal'].map(t=>({view:'sheet',sel:'kerian',shTab:t})),{view:'sheet',sel:'wag'},{view:'sheet',sel:'ism'}])
        await page.evaluate(o=>{S.fi=null;S.dlg=null;S.rf=null;Object.assign(S,o);render();},st);
      ok(errs.length===0,me+' : aucune erreur sur tous les écrans'+(errs.length?' : '+errs.join(' | '):''));await ctx.close();}
  }catch(e){fails++;console.log('  ✗ '+e.stack);}
  await browser.close();srv.close();
  console.log(fails?`\n${fails} échec(s)`:'\nTout est bon.');process.exit(fails?1:0);
})();
