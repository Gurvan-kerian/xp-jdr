/* Images dans les scènes à embranchements (22/12/2026) : envoi, choix dans la médiathèque, image cachée jusqu'à la validation, nettoyage. Usage : node tests/embranchements-images.test.js — données inventées. SHOTS=dossier pour des captures. */
const fs=require('fs'),path=require('path'),http=require('http');
const {loadApp}=require('./harness.js');
let chromium;try{({chromium}=require('playwright'));}catch(e){({chromium}=require('/opt/npm-tools/node_modules/playwright'));}
const ROOT=path.join(__dirname,'..');
let fails=0;const ok=(c,m)=>{if(c)console.log('  ✓ '+m);else{fails++;console.log('  ✗ '+m);}};
const GEN=loadApp(ROOT,['config','engine','modele']);
const now='2026-11-27T09:00:00.000Z';
const PIX='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const BIGPIX='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const BIG={n:0};
const fi=(id,nom,o)=>({id,genre:'evenement',nom,type:'Scénario',n:1,debut:{a:1900,m:4,j:12},duree:3,vis:'rev',par:'lorenzo',cree:now,modif:now,desc:'',...o});
const NOTIF=[];
const ch=(id,court)=>({...GEN.run(`newChar(${JSON.stringify(id)},${JSON.stringify(court)},${JSON.stringify(court)},"PJ")`),race:'Elfe'});
const sc=(id,nom,o)=>({id,genre:'scene',ev:'f-ev1',nom,vis:'rev',par:'lorenzo',cree:now,modif:now,desc:'',pj:['kerian'],...o});
const DOCS={'meta/schema':{v:2},'players/lorenzo':{id:'lorenzo',nom:'Lorenzo',role:'MJ',persos:[]},'players/gaston':{id:'gaston',nom:'Gaston',role:'Joueur',gestion:true,persos:[]},
  'players/anne':{id:'anne',nom:'Anne',role:'Joueur',persos:['kerian']},'players/paul':{id:'paul',nom:'Paul',role:'Joueur',persos:['sloan']},'players/marc':{id:'marc',nom:'Marc',role:'Joueur',persos:['rowen'],parti:true},
  'chars/kerian':ch('kerian','Kerian'),'chars/sloan':ch('sloan','Sloan'),'chars/rowen':ch('rowen','Rowen'),
  'meta/races':{byId:{elfes:{sing:'Elfe',plur:'Elfes',car:{},cap:[],traits:[],eye:{fiche:true},pw:{m:[],d:[],p:'',l:''}}}},'meta/creatures':{list:[{id:'elfes',nom:'Elfes',fam:'trad'}]},
  'meta/calendrier':{date:{a:1900,m:5,j:10}},
  'gains/all':{events:[{id:'se1',session:true,titre:'Session',type:'Interscénario',date:'2026-12-01',evt:'f-ev2',entries:[]}]},
  'fiches/f-ev1':fi('f-ev1','Le manoir',{pj:['kerian','sloan','rowen'],desc:'Avant.\n***\nAprès.',per:[{id:'p1',debut:{a:1900,m:4,j:12},duree:3,desc:''},{id:'p2',debut:{a:1900,m:4,j:30},duree:7,desc:'Introduction.'}]}),
  'fiches/f-ev2':fi('f-ev2','Une visite',{type:'Interscénario',debut:{a:1900,m:4,j:20},duree:1,desc:'Ancien texte.',pj:['sloan']}),
  'fiches/s1':sc('s1','Le bal',{per:'p2',debut:{a:1900,m:4,j:30},pj:['kerian','sloan'],desc:'Vous entrez.\n\n## Kerian\nTu vois @[fiche:f-lieu|Vieux phare].\n***\nFin zinzolin.'}),
  'fiches/s2':sc('s2','Les cartes',{debut:{a:1900,m:5,j:4},pj:['rowen']}),
  'fiches/s3':sc('s3','Arrivée',{per:'disparue',debut:{a:1900,m:4,j:13},pj:['kerian','sloan','rowen']}),
  'fiches/s4':sc('s4','La course',{per:'p2',debut:{a:1900,m:5,j:6},pj:['kerian']}),
  'fiches/f-lieu':{id:'f-lieu',genre:'lieu',nom:'Vieux phare',vis:'rev',eye:{desc:true,sait:true},desc:'',sait:[],cree:now,modif:now}};
const TYPES={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.json':'application/json','.jpg':'image/jpeg'};
function serve(){return new Promise(res=>{const s=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);const f=path.join(ROOT,u==='/'?'index.html':u);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
  s.listen(0,()=>res(s));});}
function fakeDb(docs){const rows=Object.entries(docs).map(([k,data])=>{const i=k.indexOf('/');return {coll:k.slice(0,i),id:k.slice(i+1),data};});
  const J=(route,b)=>route.fulfill({status:200,contentType:'application/json',body:b===undefined?'':JSON.stringify(b)});
  return {rows,get:k=>{const i=k.indexOf('/');const x=rows.find(r=>r.coll===k.slice(0,i)&&r.id===k.slice(i+1));return x&&x.data;},async handle(route){const fn=route.request().url().split('/rpc/')[1];const a=JSON.parse(route.request().postData()||'{}');
    if(/^xp_emb_/.test(fn))return emb(route,fn,a,this,J);
    if(fn==='xp_pin_status')return J(route,['lorenzo','gaston','anne','paul']);if(fn==='xp_pin_token')return J(route,a.p_token==='tk-'+a.p_player);
    if(fn==='xp_list')return J(route,rows);
    if(fn==='xp_since')return J(route,{rows:[],del:[],now:new Date().toISOString()});
    if(fn==='xp_set'){const i=rows.findIndex(x=>x.coll===a.p_coll&&x.id===a.p_id);const r={coll:a.p_coll,id:a.p_id,data:a.p_data};if(i>=0)rows[i]=r;else rows.push(r);return J(route);}
    if(fn==='xp_delete'){const i=rows.findIndex(x=>x.coll===a.p_coll&&x.id===a.p_id);if(i>=0)rows.splice(i,1);return J(route);}
    if(fn==='xp_portraits')return J(route,rows.filter(r=>r.coll==='portraits'));
    if(fn==='xp_img_get'){BIG.n++;return J(route,BIGPIX);}
    if(/^xp_img/.test(fn))return J(route,null);
    return route.fulfill({status:404,body:'absent'});}};}
async function open(browser,base,db,me,vp,hash,tok){const ctx=await browser.newContext({viewport:vp||{width:420,height:900}});const page=await ctx.newPage();const errs=[];
  page.on('pageerror',e=>errs.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|service ?worker/i.test(m.text()))errs.push(m.text());});
  await page.route('**/rest/v1/rpc/**',r=>db.handle(r));await page.route('**/functions/v1/notify',r=>{NOTIF.push(JSON.parse(r.request().postData()||'{}'));r.fulfill({status:200,contentType:'application/json',body:'{"sent":0}'});});await page.route(/fonts\.(googleapis|gstatic)/,r=>r.fulfill({status:200,body:''}));
  await page.addInitScript(([me,tok])=>{localStorage.setItem('xp.code','test');localStorage.setItem('xp.me',me);if(tok)localStorage.setItem('xp.tok',JSON.stringify({[me]:tok}));},[me,tok]);
  await page.goto(base+'/index.html'+(hash||''));await page.waitForFunction(()=>typeof S!=='undefined'&&S.schemaReady&&S.playersReady&&S.racesReady,null,{timeout:60000});await page.waitForTimeout(400);
  await page.evaluate(()=>{S.fichesReady=true;S.id&&(S.id.state='ok');S.view='team';render();});
  return {page,errs,ctx};}
const wait=(page,n)=>page.waitForTimeout(n||250);
const txt=page=>page.evaluate(()=>document.getElementById('app').innerText);
const sheet=page=>page.evaluate(()=>{const r=document.getElementById('sheetRoot');return r?r.innerText:'';});
const gest=(page,fid)=>page.evaluate(fid=>{S.fiTab='gest';navGo({t:'fiche',id:fid});S._force=true;render();return document.getElementById('app').innerText;},fid);
const fill=async(page,sel,v)=>{await page.fill(sel,String(v));await page.dispatchEvent(sel,'input');};



/* Serveur d'essai : les fonctions xp_emb_* imitées en JavaScript, ou les vraies avec EMBPG="-h /tmp -p 5499 -U postgres"
   (base d'essai vide où schema-complet.sql est installé ; règles SQL détaillées : tests/embranchements.sql). */
const PG=process.env.EMBPG,EMB={rows:{},off:false};
const psql=q=>require('child_process').execFileSync('psql',[...PG.split(' '),'-v','ON_ERROR_STOP=1','-qtA'],{input:q}).toString().trim();
const lit=v=>v==null?'null':typeof v==='object'?"'"+JSON.stringify(v).replace(/'/g,"''")+"'::jsonb":typeof v==='number'?String(v):"'"+String(v).replace(/'/g,"''")+"'";
function pathOf(a,c){const L=l=>l.map(o=>({id:o.id,lab:o.lab})),fil=[{t:a.dep}];if(!c.length)return {fil,q:a.q1,o:L(a.o1),fini:false};const x=a.o1.find(o=>o.id===c[0]);fil.push({c:x.lab,t:x.txt});if(x.m==='f')return {fil,fini:true};
  let l=x.o,q=x.q;if(x.m!=='p'){fil.push({t:a.tr});if(!a.c2)return {fil,fini:true};l=a.o2;q=a.q2;}if(c.length<2)return {fil,q,o:L(l),fini:false};const y=l.find(o=>o.id===c[1]);fil.push({c:y.lab,t:y.txt});if(x.m!=='p'&&(a.fin||'').trim())fil.push({t:a.fin});return {fil,fini:true};}
function emb(route,fn,a,db,J){if(EMB.off)return route.fulfill({status:404,body:'absent'});EMB.n=(EMB.n||0)+1;const f=fn.slice(7),me=a.p_player;
  if(PG){const args=Object.entries(a).map(([k,v])=>k+'=>'+lit(k==='p_code'?'T':v)).join(',');let r;try{r=JSON.parse(psql(`select ${fn}(${args})`)||'null');}catch(e){return route.fulfill({status:400,body:String(e.stderr||e)});}
    if(f==='valider'&&r&&r.ok)db.rows.push({coll:'fiches',id:r.sid,data:r.fiche});return J(route,r);}
  if(a.p_token!=='tk-'+me)return route.fulfill({status:400,body:'identité'});
  const R=EMB.rows,r=R[a.p_id],vue=(r,t)=>({...r,n:r.choix.length,chemin:pathOf(r.arbre,r.choix),arbre:t?r.arbre:null,choix:t?r.choix:null}),no=e=>J(route,{ok:false,err:e}),cl=x=>JSON.parse(JSON.stringify(x));
  if(f==='liste')return J(route,Object.values(R).filter(r=>r.mj===me||(r.joueur===me&&r.etat!=='prep')).map(r=>({id:r.id,mj:r.mj,joueur:r.joueur,pj:r.pj,ev:r.ev,etat:r.etat,meta:r.meta,n:r.choix.length,complet:true})));
  if(f==='lire')return J(route,!r||!(r.mj===me||(r.joueur===me&&r.etat!=='prep'))?null:vue(r,r.mj===me));
  if(f==='set'){if(!r){R[a.p_id]=cl({id:a.p_id,mj:me,joueur:null,pj:a.p_pj,ev:a.p_ev,etat:'prep',meta:a.p_meta,arbre:a.p_arbre,choix:[]});return J(route,{ok:true});}if(r.mj!==me)return no('forbidden');
    if(r.etat!=='prep'&&JSON.stringify(pathOf(a.p_arbre,r.choix))!==JSON.stringify(pathOf(r.arbre,r.choix)))return no('lu');Object.assign(r,cl({ev:a.p_ev,meta:a.p_meta,arbre:a.p_arbre}));if(r.etat==='prep')r.pj=a.p_pj;return J(route,{ok:true});}
  if(f==='envoyer'){r.etat='joue';r.joueur=db.rows.find(x=>x.coll==='players'&&(x.data.persos||[]).includes(r.pj)).id;return J(route,{ok:true});}
  if(f==='choisir'){if(r.joueur!==me)return no('forbidden');if(a.p_n!==r.choix.length+1)return no('deja');r.choix.push(a.p_opt);if(pathOf(r.arbre,r.choix).fini)r.etat='relire';return J(route,{ok:true,sc:vue(r,false)});}
  if(r.mj!==me)return no('forbidden');
  if(f==='annuler'){r.choix=r.choix.slice(0,a.p_n-1);r.etat='joue';return J(route,{ok:true});}
  if(f==='suppr'){delete R[a.p_id];return J(route,{ok:true});}
  if(f==='valider'){const sid='f-emb1',d={id:sid,genre:'scene',ev:a.p_ev,vis:'rev',eye:{desc:true,sait:true},par:me,cree:now,modif:now,...r.meta,pj:[r.pj],desc:pathOf(r.arbre,r.choix).fil.map(x=>x.t).join('\n\n')};db.rows.push({coll:'fiches',id:sid,data:d});delete R[a.p_id];return J(route,{ok:true,sid,fiche:d});}
  return route.fulfill({status:404,body:'absent'});}
Object.assign(DOCS,{'players/zoe':{id:'zoe',nom:'Zoé',role:'MJ',persos:[]},
  'media/im-libre':{use:{},nom:'Ambiance du bal',cats:['sc'],cree:now,par:'anne',w:64,h:48,ko:1,fmt:'png'}});
(async()=>{
  const srv=await serve(),base='http://127.0.0.1:'+srv.address().port;
  let browser;try{browser=await chromium.launch();}catch(e){browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});}
  const shot=async(p,n,full)=>{if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,n+'.png'),fullPage:!!full});};
  const db=fakeDb(JSON.parse(JSON.stringify(DOCS))),IMG={},h0=db.handle.bind(db),E=[];
  db.handle=async route=>{const fn=route.request().url().split('/rpc/')[1],a=JSON.parse(route.request().postData()||'{}'),J=b=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(b)});
    if(fn==='xp_img_set'){IMG[a.p_id]=a.p_data;return J(null);}if(fn==='xp_img_del'){delete IMG[a.p_id];return J(null);}if(fn==='xp_img_get')return J(IMG[a.p_id]||BIGPIX);
    if(fn==='xp_pin_status')return J(['lorenzo','gaston','anne','paul','zoe']);return h0(route);};
  const as=(me,vp)=>open(browser,base,db,me,vp||{width:1280,height:900},'','tk-'+me).then(async x=>{E.push(x.errs);await wait(x.page,500);return x;});
  const go=(p,js)=>p.evaluate(js=>{(0,eval)(js);S._force=true;render();return document.getElementById('app').innerText;},js);
  const media=()=>db.rows.filter(r=>r.coll==='media').map(r=>({id:r.id,...r.data})),libre=()=>media().find(x=>x.id==='im-libre');
  const PNG=Buffer.from(PIX.split(',')[1],'base64');
  const put=async(p,k,leg)=>{const bar=p.locator(`.field:has(> .fiedw > [data-emk="${k}"]) > .edbar`);await bar.locator('input[data-gaedimg]').setInputFiles({name:'a.png',mimeType:'image/png',buffer:PNG});await p.waitForSelector('#app .gains #gaLeg');
    await p.fill('#gaLeg',leg);await p.evaluate(()=>{render();});if(!await p.$('#app .gains'))throw new Error('panneau perdu au rendu');await p.click('.gains [data-gains="ok"]');await wait(p,300);};
  try{
    const M=await as('lorenzo'),m=M.page;
    const make=async nom=>{await go(m,"fiAct('chScNew',{ev:'f-ev2'});");for(const s of ['[data-act="chSet"][data-k="emb"][data-v="1"]','[data-act="chPjT"][data-v="kerian"]']){await m.click('#sheetRoot '+s);await wait(m);}
      if(await m.evaluate(()=>S.dlg.pj.join()!=='kerian')){await m.click('#sheetRoot [data-act="chPjT"][data-v="kerian"]');await wait(m);}await fill(m,'#jrNm',nom);await m.click('[data-act="chScSave"]');await wait(m,500);return m.evaluate(()=>S.fi);};
    console.log('Écriture');const id=await make('La lueur');
    const [A,B]=await m.evaluate(()=>S.emD.arbre.o1.map(o=>o.id));
    await m.evaluate(([A,B])=>{const a=S.emD.arbre;a.dep='Départ.';a.q1='Que fais-tu ?';a.o1[0].lab='Porte';a.o1[0].txt='Suite porte.';a.o1[1].lab='Cave';a.o1[1].txt='Suite cave.';a.tr='Tronc.';emTouch();S._force=true;render();},[A,B]);
    ok(await m.evaluate(()=>[...document.querySelectorAll('#app .edbar')].every(b=>b.querySelector('[data-gaedimg]')&&b.querySelector('[data-mdtxtopen]'))),'boutons Image et Médiathèque sur chaque texte');
    await put(m,'dep','Facade');ok(await m.evaluate(()=>/^Départ\.\s*@\[img:ill-txt-emb-.+-u\w+\|Facade\]/.test(S.emD.arbre.dep)),'image insérée dans le bon texte, sans clic préalable '+await m.evaluate(()=>S.emD.arbre.dep));
    await put(m,'t:o1:'+A,'Couloir');await m.click('[data-act="emFold"][data-k="o1"][data-i="1"]');await wait(m);await put(m,'t:o1:'+B,'Crypte');
    const bar=m.locator('.field:has(> .fiedw > [data-emk="tr"]) > .edbar');await bar.locator('[data-mdtxtopen]').click();await m.click('.gains [data-mdtxt="im-libre"]');await m.click('.gains [data-mdok]');await wait(m,300);
    ok(await m.evaluate(()=>/img:ill-txt-emb-.+-m\w+\|/.test(S.emD.arbre.tr)&&!document.querySelector('.gains')),'image choisie dans la médiathèque');
    await wait(m,3200);const N=media().filter(x=>x.id!=='im-libre');ok(N.length===3&&N.every(x=>!x.nom&&Object.values(x.use).join()==='e')&&Object.keys(IMG).length===3,'3 images enregistrées, sans nom, en attente');
    ok(await m.evaluate(()=>document.querySelectorAll('#emPv .fitimg').length===3),'aperçu : images du chemin');await shot(m,'emimg-ecrire',true);
    await m.setViewportSize({width:390,height:844});await go(m,'');ok(await m.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'téléphone : pas de débordement');await shot(m,'emimg-tel',true);await m.setViewportSize({width:1280,height:900});
    ok(await m.evaluate(()=>mdList().length===4),'MJ auteur : ses images dans la médiathèque');
    console.log('Autres comptes, scène en cours');
    for(const who of ['anne','gaston','zoe']){const X=await as(who),x=X.page;ok(await x.evaluate(()=>mdList().join()==='im-libre'&&!mdUsesSeen('im-libre').length&&Object.keys(mdAll()).filter(i=>i!=='im-libre').every(i=>!mdSee(i))),who+' : images envoyées cachées ; image de la médiathèque toujours là, sans usage signalé');
      const t=await go(x,"S.view='univers';S.uni='images';S.fi=null;");ok(!/en cours/i.test(t)&&/1 image/.test(await x.evaluate(()=>mdSum())),who+' : page Médiathèque sans trace');await X.ctx.close();}
    console.log('Jeu');
    await go(m,'');await m.click('[data-act="emAsk"][data-v="env"]');await m.click('[data-act="emSend"]');await wait(m,600);
    const P=await as('anne',{width:390,height:844}),p=P.page;await go(p,`emAct('emGo',{id:'${id}'});`);await wait(p,600);
    const im=()=>p.evaluate(()=>[...document.querySelectorAll('.emread .fitimg')].map(b=>b.dataset.lab+':'+(/^data:image\/(webp|jpeg|png)/.test(b.querySelector('img').src))).join());
    ok(await im()==='Facade:true','joueur : image du départ affichée, pas celles des suites '+await im());
    await p.click(`[data-act="emSel"][data-v="${A}"]`);await p.click('[data-act="emOk"]');await wait(p,600);ok(/^Facade:true,Couloir:true,/.test(await im())&&!/Crypte/.test(await p.evaluate(()=>document.getElementById('app').innerHTML)),'image du choix fait, rien de l\'autre branche');await shot(p,'emimg-joueur',true);
    ok(await p.evaluate(()=>mdList().join()==='im-libre'),'joueur : médiathèque inchangée');
    console.log('Validation');
    await m.evaluate(id=>emOpen(id),id);await wait(m,500);await m.click('[data-act="emAsk"][data-v="v"]');await m.click('[data-act="emVal"]');await wait(m,1200);
    {const R=media(),L=libre();ok(R.length===3&&Object.keys(IMG).length===2&&R.every(x=>Object.values(x.use).every(v=>v===1)),'images du récit gardées, image de l\'autre branche supprimée');ok(Object.keys(L.use).length===1,'image de la médiathèque : utilisée par la scène');}
    ok(await m.evaluate(()=>S.uni==='scene'&&document.querySelectorAll('.chread .fitimg').length===3),'scène publiée avec ses images');
    const G=await as('gaston');ok(await G.page.evaluate(()=>mdList().length===3&&mdList().every(i=>mdUsesSeen(i).length===1)&&mdList().some(i=>/La lueur/.test(mdName(i)))),'toute la table : images visibles, nommées d\'après la scène');
    console.log('Suppression');const id2=await make('Essai');await put(m,'dep','Perdue');
    await m.locator('.field:has(> .fiedw > [data-emk="tr"]) > .edbar [data-mdtxtopen]').click();await m.click('.gains [data-mdtxt="im-libre"]');await m.click('.gains [data-mdok]');await wait(m,3200);ok(media().length===4,'image ajoutée');
    await go(m,'');await m.click('[data-act="emDel"][data-v="ask"]');await m.click('[data-act="emDel"][data-v="ok"]');await wait(m,900);
    ok(media().length===3&&Object.keys(IMG).length===2&&Object.keys(libre().use).length===1,'scène supprimée : son image effacée, celle de la médiathèque gardée');
    ok(E.every(x=>!x.length),'aucune erreur '+E.flat().slice(0,3).join(' | '));
  }catch(e){fails++;console.log('  ✗ '+(e.stack||e));}
  await browser.close();srv.close();console.log(fails?fails+' échec(s)':'Tout est vert');process.exit(fails?1:0);})();
