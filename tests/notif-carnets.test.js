/* Lot « Notifications des Carnets » (03/12/2026). Usage : node tests/notif-carnets.test.js — données inventées.
   Destinataires calculés par la fonction notify (jrNotifTo, reprise de notify-index.ts), case « Notifier » de la nouvelle entrée,
   envoi seulement à l'ajout, ouverture du carnet par l'adresse #jr-…, MJ, gestion, joueur, Visiteur. */
const fs=require('fs'),path=require('path'),http=require('http');
const {loadApp}=require('./harness.js');
let chromium;try{({chromium}=require('playwright'));}catch(e){({chromium}=require('/opt/npm-tools/node_modules/playwright'));}
const ROOT=path.join(__dirname,'..');
let fails=0;const ok=(c,m)=>{if(c)console.log('  ✓ '+m);else{fails++;console.log('  ✗ '+m);}};
const GEN=loadApp(ROOT,['config','engine','modele']);
const now='2026-12-01T09:00:00.000Z';
const NOTIF=[];
function demoDocs(){const ch=(id,court,o)=>({...GEN.run(`newChar(${JSON.stringify(id)},${JSON.stringify(court)},${JSON.stringify(court)},"PJ")`),...o});
  const ent=(id,by,pc)=>({id,nom:'Entrée '+id,txt:'',auteur:'Père Anselme',by,pc,cree:now});
  return {'meta/schema':{v:2},
    'players/lorenzo':{id:'lorenzo',nom:'Lorenzo',role:'MJ',persos:[]},
    'players/vieux':{id:'vieux',nom:'Ancien MJ',role:'MJ',parti:true,persos:[]},
    'players/gerard':{id:'gerard',nom:'Gérard',role:'Joueur',gestion:true,persos:[]},
    'players/anne':{id:'anne',nom:'Anne',role:'Joueur',persos:['kerian']},
    'players/paul':{id:'paul',nom:'Paul',role:'Joueur',persos:['sloan']},
    'players/marc':{id:'marc',nom:'Marc',role:'Joueur',persos:['maral']},
    'chars/kerian':ch('kerian','Kerian',{race:'Elfe'}),'chars/sloan':ch('sloan','Sloan',{race:'Elfe'}),'chars/maral':ch('maral','Maral',{race:'Elfe'}),
    'journaux/j1':{id:'j1',genre:'journal',perso:'kerian',parts:['kerian'],nom:'Carnet de voyage',type:'Correspondance',desc:'',pub:false,ent:[ent('e1','anne','kerian')],par:'anne',cree:now},
    'journaux/q1':{id:'q1',genre:'quete',perso:'kerian',parts:['kerian'],aides:['sloan'],nom:'La clé perdue',type:'perso',statut:'cours',desc:'',pub:false,ent:[],par:'anne',cree:now},
    'journaux/q2':{id:'q2',genre:'quete',perso:'kerian',parts:['kerian','sloan','maral'],nom:"Le Masque d'argent",type:'groupe',statut:'cours',desc:'',pub:false,ent:[],par:'anne',cree:now},
    'gains/all':{events:[]},'meta/secrets':{list:[],props:[],lot:[]},'meta/pouvoirs':{byId:{}},'meta/capacites':{byId:{}},
    'meta/creatures':{list:[{id:'elfes',nom:'Elfes',fam:'trad'}]},
    'meta/races':{byId:{elfes:{sing:'Elfe',plur:'Elfes',car:{},cap:[],traits:[],eye:{fiche:true},pw:{m:[],d:[],p:'',l:''}}}}};}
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
async function open(browser,base,db,me,vp,hash){const ctx=await browser.newContext({viewport:vp||{width:390,height:844}});const page=await ctx.newPage();const errs=[],dialogs=[];
  page.on('pageerror',e=>errs.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|service ?worker/i.test(m.text()))errs.push(m.text());});
  page.on('dialog',d=>{dialogs.push(d.message());d.dismiss().catch(()=>{});});
  await page.route('**/rest/v1/rpc/**',r=>db.handle(r));await page.route('**/functions/v1/notify',r=>{NOTIF.push(JSON.parse(r.request().postData()||'{}'));r.fulfill({status:200,contentType:'application/json',body:'{"sent":0}'});});await page.route(/fonts\.(googleapis|gstatic)/,r=>r.fulfill({status:200,body:''}));
  await page.addInitScript(([me])=>{localStorage.setItem('xp.code','test');localStorage.setItem('xp.me',me);},[me]);
  await page.goto(base+'/index.html'+(hash||''));await page.waitForFunction(()=>typeof S!=='undefined'&&S.schemaReady&&S.playersReady&&S.racesReady,null,{timeout:60000});await page.waitForTimeout(600);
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

/* Fonction de la fonction notify, reprise de notify-index.ts sans ses types */
const TS=fs.readFileSync(path.join(ROOT,'notify-index.ts'),'utf8');
const jrSrc=TS.slice(TS.indexOf('// [jrNotifTo:début]'),TS.indexOf('// [jrNotifTo:fin]')).replace('(rows: any[], jId: string, eId: string, from: any): any','(rows, jId, eId, from)');
const jrNotifTo=new Function(jrSrc+';return jrNotifTo;')();
const ROWS=Object.entries(DOCS).map(([k,data])=>{const i=k.indexOf('/');return {coll:k.slice(0,i),id:k.slice(i+1),data};});
const withEnt=(jid,eid,by)=>ROWS.map(r=>r.coll==='journaux'&&r.id===jid?{...r,data:{...r.data,ent:[...r.data.ent,{id:eid,nom:'x',by,pc:'kerian'}]}}:r);
const S_=a=>a.slice().sort().join(',');
(async()=>{
  console.log('1. Destinataires (fonction notify)');
  {let R=jrNotifTo(withEnt('j1','n1','lorenzo'),'j1','n1','lorenzo');
    ok(R&&S_(R.to)==='anne','journal, entrée du MJ → le joueur du PJ seul');
    ok(R.body==='Le Docte a ajouté une entrée au journal Carnet de voyage','texte : « Le Docte » pour un compte MJ (champ Auteur ignoré)');
    ok(R.hash==='#jr-j1~n1'&&R.title==='Nouvelle entrée','adresse d\'ouverture et titre');
    R=jrNotifTo(ROWS,'j1','e1','anne');ok(S_(R.to)==='lorenzo'&&R.body==='Anne a ajouté une entrée au journal Carnet de voyage','journal, entrée du joueur → le MJ (prénom du compte ; ancien MJ parti exclu)');
    R=jrNotifTo(withEnt('j1','n2','gerard'),'j1','n2','gerard');ok(S_(R.to)==='anne,lorenzo','journal, entrée de la gestion → joueur et MJ');
    R=jrNotifTo(withEnt('q1','n3','lorenzo'),'q1','n3','lorenzo');ok(S_(R.to)==='anne'&&/à la quête La clé perdue$/.test(R.body),'quête personnelle aidée, entrée du MJ → joueur du porteur, pas l\'aidant');
    R=jrNotifTo(withEnt('q1','n4','paul'),'q1','n4','paul');ok(S_(R.to)==='anne,lorenzo','quête personnelle, entrée de l\'aidant → porteur et MJ');
    R=jrNotifTo(withEnt('q2','n5','anne'),'q2','n5','anne');ok(S_(R.to)==='lorenzo,marc,paul','quête de groupe, entrée d\'un joueur → MJ et autres participants');
    R=jrNotifTo(withEnt('q2','n6','lorenzo'),'q2','n6','lorenzo');ok(S_(R.to)==='anne,marc,paul','quête de groupe, entrée du MJ → tous les participants');
    R=jrNotifTo(ROWS,'q2','absente','paul');ok(S_(R.to)==='anne,lorenzo,marc'&&/^Paul /.test(R.body),'entrée pas encore enregistrée : auteur = expéditeur');
    ok(jrNotifTo(ROWS,'zz','e','anne')===null,'carnet inconnu → rien');}

  const srv=await serve(),base='http://127.0.0.1:'+srv.address().port;
  let browser;try{browser=await chromium.launch();}catch(e){browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});}
  const db=fakeDb(JSON.parse(JSON.stringify(DOCS)));
  const setNom=(page,v)=>E(page,v=>{const el=document.querySelector('#sheetRoot #jrNm');el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));},v);
  try{
    console.log('2. MJ : nouvelle entrée notifiée, case décochée, modification');
    {const {page,errs,ctx}=await open(browser,base,db,'lorenzo');
      await go(page,"navGo({t:'jour',id:'q2'})");
      ok(await clk(page,'#app [data-act=jrEnt][data-j=q2]:not([data-e])'),'« + » nouvelle entrée');await W(150);
      ok(await E(page,()=>{const c=document.querySelector('#sheetRoot input[data-fin=notif]');return !!c&&c.checked&&/Notifier/.test(c.parentElement.textContent);}),'case « Notifier » cochée par défaut');
      await setNom(page,'Rapport du Docte');await clk(page,'#sheetRoot [data-act=jrEntSave]');await W(2900);
      const ent=(db.get('journaux/q2').ent||[]).find(e=>e.nom==='Rapport du Docte');
      const n=NOTIF.filter(x=>x.kind==='jrEnt');
      ok(ent&&n.length===1&&n[0].jId==='q2'&&n[0].eId===ent.id&&n[0].from==='lorenzo'&&n[0].code==='test','envoi jrEnt (carnet, entrée, expéditeur)');
      await clk(page,'#app [data-act=jrEnt][data-j=q2]:not([data-e])');await W(150);
      await E(page,()=>{const c=document.querySelector('#sheetRoot input[data-fin=notif]');c.checked=false;c.dispatchEvent(new Event('input',{bubbles:true}));});
      await setNom(page,'Note discrète');await clk(page,'#sheetRoot [data-act=jrEntSave]');await W(2900);
      ok((db.get('journaux/q2').ent||[]).some(e=>e.nom==='Note discrète')&&NOTIF.filter(x=>x.kind==='jrEnt').length===1,'case décochée : entrée enregistrée sans notification');
      await go(page,"S.jrEm={q2:true}");
      ok(await clk(page,`#app [data-act=jrEnt][data-j=q2][data-e="${ent.id}"]`),'crayon d\'une entrée');await W(150);
      ok(await E(page,()=>!document.querySelector('#sheetRoot input[data-fin=notif]')),'modification : pas de case « Notifier »');
      await setNom(page,'Rapport du Docte (corrigé)');await clk(page,'#sheetRoot [data-act=jrEntSave]');await W(2900);
      ok(NOTIF.filter(x=>x.kind==='jrEnt').length===1,'modification : aucune notification');
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs[0]:''));await ctx.close();}

    console.log('3. Joueur : entrée dans son journal');
    {const {page,errs,ctx}=await open(browser,base,db,'anne',{width:1280,height:900});
      await go(page,"navGo({t:'jour',id:'j1'})");await clk(page,'#app [data-act=jrEnt][data-j=j1]:not([data-e])');await W(150);
      await setNom(page,'Lettre reçue');await clk(page,'#sheetRoot [data-act=jrEntSave]');await W(2900);
      const n=NOTIF.filter(x=>x.kind==='jrEnt').pop();ok(n&&n.jId==='j1'&&n.from==='anne','envoi jrEnt depuis un joueur');
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs[0]:''));await ctx.close();}

    console.log('4. Appui sur la notification : ouverture du carnet');
    {const e0=((db.get('journaux/q2').ent||[])[0]||{}).id;const {page,errs,ctx}=await open(browser,base,db,'paul',null,'#jr-q2~'+e0);
      /* open() remet l'accueil après le chargement : on lit ce que l'adresse a ouvert */
      const st=await E(page,e0=>({sel:S.sel,tab:S.shTab,jo:S.jrOpen,eo:!!(S.jrEo||{})[e0],h:location.hash,w:window.__openJr}),e0);
      ok(st.sel==='kerian'&&st.tab==='jour'&&st.jo==='q2'&&st.eo&&st.h===''&&!st.w,'adresse #jr-… : quête ouverte, entrée dépliée, adresse nettoyée');
      await go(page,"S.view='home'");await E(page,()=>{location.hash='#jr-j1';});await W(300);
      const st2=await E(page,()=>({v:S.view,jo:S.jrOpen}));ok(st2.v==='home'&&st2.jo!=='j1','carnet privé d\'un autre : pas ouvert');
      await E(page,()=>{location.hash='#jr-q1';});await W(300);
      ok(await E(page,()=>S.view==='sheet'&&S.jrOpen==='q1'),'appli déjà ouverte (changement d\'adresse) : quête de l\'aidant ouverte');
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs[0]:''));await ctx.close();}

    console.log('5. Visiteur');
    {const {page,errs,ctx}=await open(browser,base,db,'anne');
      await page.evaluate(()=>{S.visit=true;ME=null;});const nb=NOTIF.length;
      await go(page,"S.jour.q2.pub=true;navGo({t:'jour',id:'q2'})");
      ok(await E(page,()=>!document.querySelector('#app [data-act=jrEnt]')),'Visiteur : pas de « + » d\'entrée');
      ok(NOTIF.length===nb,'Visiteur : aucune notification');
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs[0]:''));await ctx.close();}
  }catch(e){fails++;console.log('  ✗ exception : '+(e&&e.stack||e));}
  await browser.close();srv.close();
  console.log(fails?`\n${fails} échec(s)`:'\nTout est vert');process.exit(fails?1:0);})();
