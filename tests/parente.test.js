/* Lot « Parenté » (02/12/2026). Usage : node tests/parente.test.js — données inventées.
   Lien saisi une fois et affiché des deux côtés (forme selon le genre, élision), texte libre, modification et retrait depuis l'autre fiche,
   PNJ préparé masqué, féal, fiche Famille (ascendance en gris), liste modifiable (gestion), Visiteur en lecture. */
const fs=require('fs'),path=require('path'),http=require('http');
const {loadApp}=require('./harness.js');
let chromium;try{({chromium}=require('playwright'));}catch(e){({chromium}=require('/opt/npm-tools/node_modules/playwright'));}
const ROOT=path.join(__dirname,'..');
let fails=0;const ok=(c,m)=>{if(c)console.log('  ✓ '+m);else{fails++;console.log('  ✗ '+m);}};
const GEN=loadApp(ROOT,['config','engine','modele']);
const now='2026-12-01T09:00:00.000Z';
function demoDocs(){const ch=(id,court,o)=>({...GEN.run(`newChar(${JSON.stringify(id)},${JSON.stringify(court)},${JSON.stringify(court)},"PJ")`),...o});
  const pnj=(id,nom,o)=>({...GEN.run(`newChar(${JSON.stringify(id)},${JSON.stringify(nom)},${JSON.stringify(nom)},"PNJ")`),vis:'rev',...o});
  const fi=(id,genre,nom,o)=>({id,genre,nom,type:'',parent:'',vis:'rev',eye:{desc:true,sait:true,terr:true,mem:true,vas:true},desc:'',sait:[],notes:'',par:'lorenzo',cree:now,modif:now,...o});
  const fam=id=>({situ:{familles:[{id:'sf-'+id,f:'fr',nom:'Frédon'}]}});
  const EYE={fiche:true,por:true,car:true,cap:true,av:true,dv:true,pred:true,fut:true,sp:true,at:true,typ:true,pw:[true,true,true,true,true,true,true,true]};
  return {'meta/schema':{v:2},
    'players/lorenzo':{id:'lorenzo',nom:'Lorenzo',role:'MJ',persos:['kerian']},
    'players/gerard':{id:'gerard',nom:'Gérard',role:'Joueur',gestion:true,persos:[]},
    'players/anne':{id:'anne',nom:'Anne',role:'Joueur',persos:['sloan']},
    'chars/kerian':ch('kerian','Kerian',{race:'Elfe',genre:'m',...fam('k')}),
    'chars/sloan':ch('sloan','Sloan',{race:'Elfe'}),
    'chars/hel':pnj('hel','Hélène Frédon',{race:'Elfe',genre:'f',...fam('h')}),
    'chars/luc':pnj('luc','Lucien Frédon',{race:'Elfe',genre:'m',...fam('l'),parente:[{id:'pr-l1',l:'parent',s:'b',c:'hel',nom:'Hélène Frédon'}]}),
    'chars/sec':pnj('sec','Comte Secret',{race:'Elfe',genre:'m',vis:'prep'}),
    'chars/ism':pnj('ism','Ismaël',{race:'Humain',genre:'m',pj:'kerian'}),
    'fiches/fr':fi('fr','famille','Frédon',{type:'Majeure'}),
    'gains/all':{events:[]},'meta/secrets':{list:[],props:[],lot:[]},
    'meta/pouvoirs':{byId:{}},'meta/capacites':{byId:{}},
    'meta/creatures':{list:[{id:'elfes',nom:'Elfes',fam:'trad',done:true}]},
    'meta/races':{byId:{elfes:{sing:'Elfe',plur:'Elfes',car:{},cap:[],traits:[],eye:EYE,pw:{m:[],d:[],p:'',l:''}}}}};}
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



const txt=page=>E(page,()=>document.getElementById('app').innerText.replace(/\s+/g,' '));
const sheet=page=>E(page,()=>document.getElementById('sheetRoot').textContent.replace(/\s+/g,' '));
const clk=(page,sel)=>E(page,sel=>{const b=document.querySelector(sel);if(!b)return false;b.click();return true;},sel);
const setv=(page,k,v)=>E(page,([k,v])=>{const el=document.querySelector(`#sheetRoot [data-prt="${k}"]`);if(!el)return false;el.value=v;el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}));return true;},[k,v]);
const W=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const srv=await serve(),base='http://127.0.0.1:'+srv.address().port;
  let browser;try{browser=await chromium.launch();}catch(e){browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});}
  const db=fakeDb(JSON.parse(JSON.stringify(DOCS)));
  try{
    console.log('1. MJ : saisie sur la fiche PJ, affichage des deux côtés');
    {const {page,errs,ctx}=await open(browser,base,db,'lorenzo');
      let t=await go(page,"navGo({t:'perso',id:'kerian'});S.shTab='situ'");t=await txt(page);
      ok(/Familles et parenté/i.test(t),'bloc « Familles et parenté »');
      ok(await clk(page,'#app [data-act=prtEd][data-c=kerian]'),'« + Lien de parenté »');await W(150);
      let sh=await sheet(page);ok(/Nouveau lien de parenté/.test(sh)&&/Kerian est…/.test(sh)&&/Fils de…/.test(sh)&&/Père de…/.test(sh),'fenêtre : formes accordées au genre de Kerian');
      ok(await E(page,()=>document.querySelector('#sheetRoot [data-act=prtOk]').disabled),'Enregistrer désactivé tant que rien n\'est choisi');
      await setv(page,'v','parent|b');await setv(page,'o','hel');await W(100);
      sh=await sheet(page);ok(/Sur la fiche d'Hélène Frédon : « Mère de Kerian »/.test(sh),'rappel du lien inverse');
      ok(await E(page,()=>!!document.querySelector('#sheetRoot [data-act=prtOk]:not([disabled])')),'Enregistrer actif');
      await clk(page,'#sheetRoot [data-act=prtOk]');await W(250);
      const k=db.get('chars/kerian').parente||[];ok(k.length===1&&k[0].l==='parent'&&k[0].s==='b'&&k[0].c==='hel'&&k[0].nom==='Hélène Frédon','enregistré une fois, sur Kerian');
      ok(!(db.get('chars/hel').parente||[]).length,'rien enregistré sur Hélène');
      t=await txt(page);ok(/Fils d'Hélène Frédon/.test(t),'Kerian : « Fils d\'Hélène Frédon » (élision)');
      ok(/Familles Frédon/.test(t)&&/Parenté Fils/.test(t)||/FAMILLES/.test(t),'sous-titres Familles / Parenté');
      console.log('   texte libre');
      await clk(page,'#app [data-act=prtEd][data-c=kerian]:not([data-i])');await W(120);
      await setv(page,'v','parent|a');await setv(page,'nom','Aurore');await setv(page,'note','née en 1890');await W(80);
      await clk(page,'#sheetRoot [data-act=prtOk]');await W(250);
      t=await txt(page);ok(/Père d'Aurore/.test(t)&&/née en 1890/.test(t),'« Père d\'Aurore » (sans fiche) et sa note');
      const ord=await E(page,()=>[...document.querySelectorAll('#app .prtr')].map(r=>r.innerText.replace(/\s+/g,' ')));
      ok(ord.length===2&&/Fils/.test(ord[0])&&/Père/.test(ord[1]),'ordre : enfant de… puis parent de…');
      console.log('   page PNJ');
      t=await go(page,"navGo({t:'perso',id:'hel'})");t=await txt(page);
      ok(/Mère de Kerian/.test(t)&&/Mère de Lucien Frédon/.test(t),'Hélène : « Mère de Kerian », « Mère de Lucien Frédon »');
      ok(await E(page,()=>{const f=[...document.querySelectorAll('#app .fimg')].map(x=>x.textContent);return f.indexOf('Parenté')===f.indexOf('Familles')+1;}),'rubrique « Parenté » sous « Familles »');
      ok(/Lien de parenté/.test(await E(page,()=>(document.querySelector('#app .ux4cp, #app .ficomp')||document.getElementById('app')).innerText)),'« + Lien de parenté » dans Compléter');
      console.log('   PNJ préparé');
      await go(page,"navGo({t:'perso',id:'kerian'});S.shTab='situ'");
      await clk(page,'#app [data-act=prtEd][data-c=kerian]:not([data-i])');await W(120);
      ok(await E(page,()=>!!document.querySelector('#sheetRoot option[value=sec]')),'MJ : PNJ préparé proposé');
      await setv(page,'v','oncle|b');await setv(page,'o','sec');await W(80);await clk(page,'#sheetRoot [data-act=prtOk]');await W(250);
      ok(/Neveu du Comte|Neveu de Comte Secret/.test(await txt(page)),'MJ : « Neveu de Comte Secret »');
      console.log('   fiche Famille (option B)');
      t=await go(page,"navGo({t:'fiche',id:'fr'})");
      const mem=await E(page,()=>[...document.querySelectorAll('#app .ogm')].map(r=>r.innerText.replace(/\s+/g,' ')));
      ok(mem.some(m=>/Kerian/.test(m)&&/fils d'Hélène Frédon/.test(m))&&mem.some(m=>/Lucien/.test(m)&&/fils d'Hélène Frédon/.test(m)),'membres : « fils d\'Hélène Frédon » en gris');
      ok(mem.some(m=>/Hélène/.test(m)&&!/fille|fils/.test(m)),'pas d\'ascendance sans lien de parent');
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs[0]:''));await ctx.close();}

    console.log('2. Joueur : modification et retrait depuis l\'autre fiche, PNJ préparé masqué, féal');
    {const {page,errs,ctx}=await open(browser,base,db,'anne');
      let t=await go(page,"navGo({t:'perso',id:'kerian'});S.shTab='situ'");t=await txt(page);
      ok(/Fils d'Hélène Frédon/.test(t)&&!/Secret/.test(t),'joueur : PNJ préparé absent');
      await go(page,"navGo({t:'perso',id:'hel'})");
      ok(await clk(page,'#app [data-act=prtEd][data-h=kerian]'),'crayon du lien saisi sur Kerian');await W(150);
      let sh=await sheet(page);ok(await E(page,()=>document.querySelector('#sheetRoot [data-prt=v]').value==='parent|a'&&document.querySelector('#sheetRoot [data-prt=o]').value==='kerian'),'fenêtre vue depuis Hélène : « Mère de… Kerian »');
      await setv(page,'v','gparent|a');await setv(page,'note','côté maternel');await W(80);await clk(page,'#sheetRoot [data-act=prtOk]');await W(250);
      let k=(db.get('chars/kerian').parente||[]).find(e=>e.c==='hel');ok(k&&k.l==='gparent'&&k.s==='b'&&k.note==='côté maternel'&&!(db.get('chars/hel').parente||[]).length,'modifié là où il est enregistré (Kerian, côté Petit-enfant)');
      t=await txt(page);ok(/Grand-mère de Kerian/.test(t),'Hélène : « Grand-mère de Kerian »');
      await go(page,"navGo({t:'perso',id:'kerian'});S.shTab='situ'");ok(/Petit-fils d'Hélène Frédon/.test(await txt(page)),'Kerian : « Petit-fils d\'Hélène Frédon »');
      await go(page,"navGo({t:'perso',id:'hel'})");await clk(page,'#app [data-act=prtEd][data-h=kerian]');await W(120);
      await clk(page,'#sheetRoot [data-act=prtDel]');await W(80);ok(/Retirer ce lien \?/.test(await sheet(page)),'retrait : confirmation en ligne');
      await clk(page,'#sheetRoot [data-act=prtDelOk]');await W(250);
      ok(!(db.get('chars/kerian').parente||[]).some(e=>e.c==='hel')&&!/Kerian/.test(await E(page,()=>[...document.querySelectorAll('#app .prtr')].map(r=>r.innerText).join(' '))),'retiré des deux fiches');
      console.log('   genre non renseigné');
      await go(page,"navGo({t:'perso',id:'sloan'});S.shTab='situ'");t=await txt(page);
      ok(/Ajouter :.*Parenté/.test(t),'bloc vide : « Parenté » dans la ligne Ajouter');
      await clk(page,'#app .addline [data-act=prtEd]');await W(120);sh=await sheet(page);
      ok(/Enfant de…/.test(sh)&&/forme neutre/.test(sh),'Sloan sans genre : formes neutres');
      await setv(page,'v','fratrie|a');await setv(page,'o','kerian');await W(80);await clk(page,'#sheetRoot [data-act=prtOk]');await W(250);
      t=await txt(page);ok(/Frère ou sœur de Kerian/.test(t),'Sloan : « Frère ou sœur de Kerian »');
      await go(page,"navGo({t:'perso',id:'kerian'});S.shTab='situ'");ok(/Frère de Sloan/.test(await txt(page)),'Kerian : « Frère de Sloan » (réciproque)');
      console.log('   changement de personnage depuis l\'autre fiche');
      await clk(page,'#app [data-act=prtEd][data-h=sloan]');await W(120);await setv(page,'o','luc');await W(80);await clk(page,'#sheetRoot [data-act=prtOk]');await W(250);
      ok(!(db.get('chars/sloan').parente||[]).length&&(db.get('chars/kerian').parente||[]).some(e=>e.c==='luc'&&e.l==='fratrie'),'le lien passe sur la fiche ouverte');
      console.log('   féal');
      await go(page,"navGo({t:'perso',id:'ism'});S.shTab='por'");t=await txt(page);
      ok(/Familles et parenté|Parenté/.test(t),'féal : « Familles » / « Parenté » proposés');
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs[0]:''));await ctx.close();}

    console.log('3. Gestion : liste des liens');
    {const {page,errs,ctx}=await open(browser,base,db,'gerard');
      let t=await go(page,"S.view='params';S.ptab='listes';S.fiLv='app';S.lsPd=null");t=await txt(page);
      ok(/Liens de parenté/i.test(t),'section « Liens de parenté »');
      ok(await E(page,()=>/par défaut/.test(document.querySelector('#app .lsprt').innerText)),'Parent / Enfant non retirable');
      await clk(page,'#app [data-act=lsAdd][data-k=par]');await W(100);
      await E(page,()=>{const L=[...document.querySelectorAll('#app .lsprt')].pop();const f=(k,v)=>{const el=L.querySelector(`[data-ls$="|${k}"]`);el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));};f('am','Tuteur');f('af','Tutrice');f('an','Tuteur ou tutrice');f('bn','Pupille');});
      await clk(page,'#app [data-act=lsSave]');await W(250);
      const L=(db.get('meta/listes')||{}).par||[];const tu=L.find(x=>x.a&&x.a.n==='Tuteur ou tutrice');
      ok(L.length===7&&tu&&tu.b.m==='Pupille'&&tu.b.f==='Pupille','nouveau lien enregistré (formes manquantes = neutre)');
      await go(page,"navGo({t:'perso',id:'kerian'});S.shTab='situ'");await clk(page,'#app [data-act=prtEd][data-c=kerian]:not([data-i])');await W(120);
      ok(/Tuteur de…/.test(await sheet(page))&&/Pupille de…/.test(await sheet(page)),'le nouveau lien est proposé');
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs[0]:''));await ctx.close();}

    console.log('4. Visiteur : lecture seule');
    {const {page,errs,ctx}=await open(browser,base,db,'anne');
      await page.evaluate(()=>{S.visit=true;});let t=await go(page,"navGo({t:'perso',id:'kerian'});S.shTab='situ'");t=await txt(page);
      ok(/Frère de Lucien Frédon/.test(t),'Visiteur : liens affichés');
      ok(await E(page,()=>!document.querySelector('#app [data-act=prtEd]')),'Visiteur : ni crayon ni « + Lien de parenté »');
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs[0]:''));await ctx.close();}
  }catch(e){fails++;console.log('  ✗ exception : '+(e&&e.stack||e));}
  await browser.close();srv.close();
  console.log(fails?`\n${fails} échec(s)`:'\nTout est vert');process.exit(fails?1:0);})();
