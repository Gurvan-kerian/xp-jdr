/* Chronique : scènes à embranchements (22/12/2026). Usage : node tests/embranchements.test.js — données inventées. SHOTS=dossier pour des captures. */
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
function fixeOf(a,c){const L=l=>(l||[]).map(o=>[o.id,o.lab]),r=[a.q1,L(a.o1)];if(!c.length)return r;const x=a.o1.find(o=>o.id===c[0]);r.push(x.m||'t');if(x.m==='p')r.push(x.q,L(x.o));else if(x.m!=='f'&&a.c2)r.push(a.q2,L(a.o2));return r;}
function emb(route,fn,a,db,J){if(EMB.off)return route.fulfill({status:404,body:'absent'});EMB.n=(EMB.n||0)+1;const f=fn.slice(7),me=a.p_player;
  if(PG){const args=Object.entries(a).map(([k,v])=>k+'=>'+lit(k==='p_code'?'T':v)).join(',');let r;try{r=JSON.parse(psql(`select ${fn}(${args})`)||'null');}catch(e){return route.fulfill({status:400,body:String(e.stderr||e)});}
    if(f==='valider'&&r&&r.ok)db.rows.push({coll:'fiches',id:r.sid,data:r.fiche});return J(route,r);}
  if(a.p_token!=='tk-'+me)return route.fulfill({status:400,body:'identité'});
  const R=EMB.rows,r=R[a.p_id],vue=(r,t)=>({...r,n:r.choix.length,chemin:pathOf(r.arbre,r.choix),arbre:t?r.arbre:null,choix:t?r.choix:null}),no=e=>J(route,{ok:false,err:e}),cl=x=>JSON.parse(JSON.stringify(x));
  if(f==='liste')return J(route,Object.values(R).filter(r=>r.mj===me||(r.joueur===me&&r.etat!=='prep')).map(r=>({id:r.id,mj:r.mj,joueur:r.joueur,pj:r.pj,ev:r.ev,etat:r.etat,meta:r.meta,n:r.choix.length,complet:true})));
  if(f==='lire')return J(route,!r||!(r.mj===me||(r.joueur===me&&r.etat!=='prep'))?null:vue(r,r.mj===me));
  if(f==='set'){if(!r){R[a.p_id]=cl({id:a.p_id,mj:me,joueur:null,pj:a.p_pj,ev:a.p_ev,etat:'prep',meta:a.p_meta,arbre:a.p_arbre,choix:[]});return J(route,{ok:true});}if(r.mj!==me)return no('forbidden');
    if(r.etat!=='prep'&&JSON.stringify(fixeOf(a.p_arbre,r.choix))!==JSON.stringify(fixeOf(r.arbre,r.choix)))return no('lu');Object.assign(r,cl({ev:a.p_ev,meta:a.p_meta,arbre:a.p_arbre}));if(r.etat==='prep')r.pj=a.p_pj;return J(route,{ok:true});}
  if(f==='envoyer'){r.etat='joue';r.joueur=db.rows.find(x=>x.coll==='players'&&(x.data.persos||[]).includes(r.pj)).id;return J(route,{ok:true});}
  if(f==='choisir'){if(r.joueur!==me)return no('forbidden');if(a.p_n!==r.choix.length+1)return no('deja');r.choix.push(a.p_opt);if(pathOf(r.arbre,r.choix).fini)r.etat='relire';return J(route,{ok:true,sc:vue(r,false)});}
  if(r.mj!==me)return no('forbidden');
  if(f==='annuler'){r.choix=r.choix.slice(0,a.p_n-1);r.etat='joue';return J(route,{ok:true});}
  if(f==='suppr'){delete R[a.p_id];return J(route,{ok:true});}
  if(f==='valider'){const sid='f-emb1',d={id:sid,genre:'scene',ev:a.p_ev,vis:'rev',eye:{desc:true,sait:true},par:me,cree:now,modif:now,...r.meta,pj:[r.pj],desc:pathOf(r.arbre,r.choix).fil.map(x=>x.t).join('\n\n')};db.rows.push({coll:'fiches',id:sid,data:d});delete R[a.p_id];return J(route,{ok:true,sid,fiche:d});}
  return route.fulfill({status:404,body:'absent'});}
(async()=>{
  if(PG)psql(`truncate scenes_emb,docs,pins cascade;delete from settings;insert into settings values('code_hash',encode(sha256('T'),'hex'));`+['lorenzo','gaston','anne','paul'].map(p=>`insert into pins(player,hash) values('${p}','x');insert into pin_tokens(token,player) values('tk-${p}','${p}');`).join('')
    +Object.entries(DOCS).map(([k,d])=>`insert into docs(coll,id,data) values(${lit(k.split('/')[0])},${lit(k.split('/')[1])},${lit(d)});`).join(''));
  const srv=await serve(),base='http://127.0.0.1:'+srv.address().port;
  let browser;try{browser=await chromium.launch();}catch(e){browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});}
  const shot=async(p,n,full)=>{if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,n+'.png'),fullPage:!!full});};
  const db=fakeDb(JSON.parse(JSON.stringify(DOCS))),PC={width:1280,height:900},TEL={width:390,height:844},E=[];
  const go=(p,js)=>p.evaluate(js=>{(0,eval)(js);S._force=true;render();return document.getElementById('app').innerText;},js);
  const EV=id=>`S.view='univers';S.uni='evenement';S.fi='${id}';S.nav=[];`;
  const has=(p,s)=>p.evaluate(s=>!!document.querySelector(s),s),count=(p,s)=>p.evaluate(s=>document.querySelectorAll(s).length,s);
  const clk=async(p,sel)=>{await p.evaluate(sel=>{const b=document.querySelector(sel);if(!b)throw new Error('absent : '+sel);if(b.disabled)throw new Error('inactif : '+sel);b.click();},sel);await wait(p,350);};
  const inp=async(p,k,v)=>{await p.evaluate(([k,v])=>{const e=document.querySelector(`[data-emk="${k}"]`);if(!e)throw new Error('champ absent : '+k);e.focus();if(e.isContentEditable)e.textContent=v;else e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));},[k,v]);};
  const tree=p=>p.evaluate(()=>S.emD.arbre),as=(me,vp,hash)=>open(browser,base,db,me,vp,hash,'tk-'+me).then(async x=>{E.push(x.errs);await wait(x.page,500);return x;});
  const large=p=>p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
  try{
    console.log('Entrée (MJ, ordinateur)');
    const M=await as('lorenzo',PC),m=M.page;await go(m,EV('f-ev2'));ok(!await has(m,'#fb-ev-em'),'pas de bloc sans scène en cours');
    await go(m,"document.body.dataset.x='1';fiAct('chScNew',{ev:'f-ev2'});");let T=await sheet(m);
    ok(/embranchements/i.test(T)&&await has(m,'#sheetRoot #fiEd'),'« Nouvelle scène » : choix du type, texte simple par défaut');
    await clk(m,'[data-act="chPjT"][data-v="kerian"]');await clk(m,'[data-act="chPjT"][data-v="sloan"]');await clk(m,'[data-act="chSet"][data-k="emb"][data-v="1"]');
    ok(!await has(m,'#sheetRoot #fiEd')&&!await has(m,'#sheetRoot [data-v="*"]')&&await count(m,'#sheetRoot .jrpc.on')===1,'à embranchements : ni texte ni « Tous », un seul PJ');
    await clk(m,'[data-act="chPjT"][data-v="kerian"]');await clk(m,'[data-act="chScSave"]');ok(/titre est obligatoire/.test(await sheet(m)),'titre obligatoire');
    await fill(m,'#jrNm',"Une lueur à l'étage");await clk(m,'[data-act="chScSave"]');await wait(m,300);
    ok(await m.evaluate(()=>S.uni==='emb'&&!S.dlg),'« Écrire la scène » ouvre la page');const id=await m.evaluate(()=>S.fi);
    console.log('Écriture');
    ok(await m.evaluate(()=>document.querySelector('[data-act="emAsk"][data-v="env"]').disabled)&&/Il manque/.test(await txt(m)),'envoi bloqué, textes manquants annoncés');
    let a=await tree(m);const [A,B]=a.o1.map(o=>o.id);
    await inp(m,'dep','Minuit passé.\n\nTout est éteint.');await inp(m,'q1','Par où entres-tu ?');await inp(m,'l:o1:'+A,'Par la porte');await inp(m,'t:o1:'+A,'La serrure cède.');
    ok(await m.evaluate(()=>document.activeElement&&document.activeElement.id==='fiEd'),'l\'éditeur actif accepte les liens « @ »');
    await m.evaluate(()=>{S.fiches={...S.fiches};render();});ok(await m.evaluate(()=>document.activeElement&&document.activeElement.id==='fiEd'),'pas de redessin pendant la saisie');
    await clk(m,'[data-act="emFold"][data-k="o1"][data-i="1"]');await inp(m,'l:o1:'+B,'Attendre dehors');await inp(m,'t:o1:'+B,'La lueur s\'éteint.');await clk(m,`[data-act="emMode"][data-id="${B}"][data-v="f"]`);
    await clk(m,'[data-act="emOptAdd"][data-k="o1"]');a=await tree(m);const C=a.o1[2].id;await inp(m,'l:o1:'+C,'Par la cave');await inp(m,'t:o1:'+C,'SECRETCAVE');await clk(m,`[data-act="emMode"][data-id="${C}"][data-v="p"]`);
    a=await tree(m);const [X,Y]=a.o1[2].o.map(o=>o.id);for(const [i,o] of [X,Y].entries()){await inp(m,`l:p:${C}:${o}`,'Cave '+i);await inp(m,`t:p:${C}:${o}`,'Fin cave '+i);}
    await clk(m,'[data-act="emOptAdd"][data-k="o1"]');await clk(m,'[data-act="emOptAdd"][data-k="o1"]');ok(!await has(m,'[data-act="emOptAdd"][data-k="o1"]'),'5 options au plus');
    for(let i=0;i<2;i++){a=await tree(m);await go(m,'S.emD.open.o1='+(a.o1.length-1));await clk(m,`[data-act="emOptDel"][data-k="o1"][data-id="${a.o1[a.o1.length-1].id}"]`);}ok((await tree(m)).o1.length===3,'options vides retirées sans confirmation');
    await inp(m,'tr','Un vieil homme t\'attend.');await clk(m,'[data-act="emC2"]');a=await tree(m);const [D,F]=a.o2.map(o=>o.id);
    await inp(m,'l:o2:'+D,'Lui parler');await inp(m,'t:o2:'+D,'Il sourit.');await clk(m,'[data-act="emFold"][data-k="o2"][data-i="1"]');await inp(m,'l:o2:'+F,'Fuir');await inp(m,'t:o2:'+F,'Tu cours.');await inp(m,'fin','Il pleut.');
    ok(/Tout est écrit/.test(await txt(m)),'plus rien ne manque');
    await clk(m,'[data-act="emPvS"][data-k="l1"][data-i="0"]');await clk(m,'[data-act="emPvS"][data-k="l2"][data-i="1"]');T=await m.evaluate(()=>document.querySelector('.empvt').innerText);
    ok(/Minuit[\s\S]*serrure[\s\S]*vieil homme[\s\S]*Tu cours[\s\S]*Il pleut/.test(T)&&!/Par la porte/.test(T),'récit à droite : texte continu, sans titres de choix');await shot(m,'ecrire',true);
    await wait(m,3000);ok(/Enregistré/.test(await txt(m))&&!await m.evaluate(()=>S.emD.dirty),'enregistrement automatique en préparation');
    await clk(m,'[data-act="emKeep"]');await wait(m,300);T=await txt(m);ok(/Scènes en cours/i.test(T)&&/En préparation/.test(T)&&/Prête à envoyer/.test(T),'bloc « Scènes en cours » de l\'événement');await shot(m,'evenement');
    ok(await m.evaluate(()=>!JSON.stringify(S.fiches).includes('SECRETCAVE')),'branches absentes des données partagées');
    const P0=await as('anne',PC),j0=P0.page;ok(!/Une lueur/.test(await go(j0,EV('f-ev2')))&&await j0.evaluate(()=>S.embL.length===0),'joueur : rien en préparation');await P0.ctx.close();
    await clk(m,`[data-act="emGo"]`);await wait(m,300);ok((await tree(m)).fin==='Il pleut.','reprise de l\'écriture');
    NOTIF.length=0;await clk(m,'[data-act="emAsk"][data-v="env"]');ok(/Envoyer la scène à Kerian/.test(await txt(m)),'confirmation avant l\'envoi');await clk(m,'[data-act="emSend"]');await wait(m,600);
    ok(NOTIF.some(n=>n.kind==='embEnv'&&n.eId===id&&n.from==='lorenzo'&&n.tok==='tk-lorenzo'),'notification au joueur');ok(/Au joueur/.test(await txt(m)),'état « Au joueur »');
    ok(await has(m,'[data-emk="dep"]')&&await count(m,'.emlu')===1&&!await has(m,'[data-emk="q1"]:not([disabled])')&&await has(m,'[data-emk="tr"]'),'départ modifiable et signalé, choix affiché verrouillé');
    console.log('Joueur (téléphone, par la notification)');
    const P=await as('anne',TEL,'#emb-'+id),j=P.page;await wait(j,500);await go(j,"S.view='univers';S.uni='emb';S.fi='"+id+"';");await wait(j,400);T=await txt(j);
    ok(/Minuit/.test(T)&&/À toi de jouer/i.test(T)&&await count(j,'.emo')===3,'départ et trois options');ok(await j.evaluate(()=>!/SECRETCAVE|vieil homme|Il pleut/.test(JSON.stringify(S.embO))),'rien d\'autre reçu du serveur');ok(await large(j)<=0,'pas de débordement');await shot(j,'joueur1',true);
    ok(!await has(j,'[data-act="emOk"]'),'confirmer seulement après avoir choisi');await clk(j,`.emo[data-v="${A}"]`);await clk(j,'[data-act="emOk"]');await wait(j,500);T=await txt(j);
    ok(/Par la porte/.test(T)&&/vieil homme/.test(T)&&await count(j,'.emo')===2,'suite et tronc commun débloqués, deuxième choix');await shot(j,'joueur2',true);
    ok(/Scène à jouer/.test(await go(j,"S.view='todo';")),'« À traiter » du joueur');await go(j,"S.view='univers';S.uni='emb';");
    console.log('Correction par le MJ');
    await clk(m,'[data-act="emFold"][data-k="o1"][data-i="0"]').catch(()=>{});await m.evaluate(()=>document.activeElement.blur());await go(m,'');await inp(m,'fin','Il neige.');await clk(m,'[data-act="emSave"]');await wait(m,400);ok(!await m.evaluate(()=>S.emD.dirty),'passage non lu corrigé');
    await inp(m,'q2','AUTRE');await clk(m,'[data-act="emSave"]');await wait(m,600);T=await txt(m);ok(/vient d'avancer/.test(T)&&await m.evaluate(()=>S.emD.arbre.q2!=='AUTRE'),'question affichée entre-temps : refusée et rechargée');
    NOTIF.length=0;await m.evaluate(()=>{S.emD.open.o1=0;});await go(m,'');ok(await count(m,'.emlu')===3&&!await has(m,'[data-emk="q2"]:not([disabled])'),'départ, suite et tronc commun signalés « Déjà débloqué »');await shot(m,'corriger',true);
    await inp(m,'dep','Minuit passé.\n\nPrès du @[fiche:f-lieu|Vieux phare], rien.');await m.evaluate(()=>{S.emD.arbre.dep='Minuit passé.\n\nPrès du @[fiche:f-lieu|Vieux phare], rien.';});await clk(m,'[data-act="emSave"]');await wait(m,500);ok(!await m.evaluate(()=>S.emD.dirty)&&!NOTIF.length,'texte déjà débloqué corrigé, sans notification');
    await go(j,`emAct('emGo',{id:'${id}'});`);await wait(j,400);ok(/Près du Vieux phare/.test(await txt(j))&&await has(j,'.emread [data-act="lnk"],.emread .lk'),'le joueur voit la correction et la mention');
    NOTIF.length=0;await clk(j,`.emo[data-v="${D}"]`);await clk(j,'[data-act="emOk"]');await wait(j,600);T=await txt(j);ok(/Fin de la scène/.test(T)&&/Il neige/.test(T),'fin du chemin');ok(NOTIF.length===1&&NOTIF[0].kind==='embFin','MJ prévenu à la fin seulement');
    console.log('Autres comptes');
    for(const [me,vp] of [['paul',TEL],['gaston',PC]]){const O=await as(me,vp),o=O.page;ok(!/Une lueur/.test(await go(o,EV('f-ev2')))&&/plus en cours/.test((await go(o,"S.uni='emb';S.fi='"+id+"';"),await wait(o,400),await txt(o))),me+' : rien de visible');await go(o,"fiAct('chScNew',{ev:'f-ev2'});");ok(!/embranchements/i.test(await sheet(o)),me+' : pas de type « À embranchements »');await O.ctx.close();}
    console.log('Relecture');
    await go(m,"S.view='home';");await m.evaluate(()=>emLoad());await wait(m,400);ok(/Scène à valider/.test(await go(m,"S.view='todo';")),'« À traiter » du MJ');await clk(m,'[data-act="emGo"]');await wait(m,400);T=await txt(m);
    ok(/Choix de Kerian/i.test(T)&&/Par la porte/.test(T)&&/Lui parler/.test(T),'choix faits et récit');await shot(m,'relire');
    ok(!/Une lueur/.test(await go(m,"S.asView='joueur';"+EV('f-ev2'))),'« Voir comme » masque la scène');await go(m,"S.asView=null;S.uni='emb';S.fi='"+id+"';");
    await clk(m,'[data-act="emEdOn"]');ok(await has(m,'[data-emk="fin"]')&&await has(m,'[data-act="emEdNo"]'),'relecture : « Corriger les textes »');await inp(m,'fin','Il grêle.');await clk(m,'[data-act="emEdNo"]');await wait(m,500);ok(/Il grêle/.test(await txt(m))&&await has(m,'[data-act="emAsk"][data-v="v"]'),'retour à la relecture : correction enregistrée');
    NOTIF.length=0;await clk(m,'[data-act="emAsk"][data-v="c1"]');ok(/deuxième sera annulé/.test(await txt(m)),'annuler le premier choix : conséquence annoncée');await clk(m,'[data-act="emUndo"]');await wait(m,600);ok(NOTIF.some(n=>n.kind==='embAnn'),'joueur prévenu');
    await j.evaluate(id=>emOpen(id),id);await wait(j,400);ok(await count(j,'.emo')===3,'le joueur reprend au premier choix');await clk(j,`.emo[data-v="${C}"]`);await clk(j,'[data-act="emOk"]');await wait(j,400);ok(/SECRETCAVE/.test(await txt(j))&&await count(j,'.emo')===2,'option avec son propre choix');await clk(j,`.emo[data-v="${Y}"]`);await clk(j,'[data-act="emOk"]');await wait(j,500);
    await m.evaluate(id=>emOpen(id),id);await wait(m,400);await clk(m,'[data-act="emAsk"][data-v="v"]');T=await txt(m);ok(/textes non lus seront supprimés/.test(T)&&await has(m,'#emNot:checked'),'suppression annoncée, « Notifier » coché');
    NOTIF.length=0;await clk(m,'[data-act="emVal"]');await wait(m,700);T=await txt(m);
    ok(await m.evaluate(()=>S.uni==='scene')&&/Minuit passé[\s\S]*SECRETCAVE[\s\S]*Fin cave 1/.test(T)&&!/Par la cave/.test(T),'scène publiée : récit continu');ok(NOTIF.some(n=>n.kind==='scene'),'toute la table prévenue');
    ok(await m.evaluate(()=>emList().length===0)&&!/Scènes en cours/i.test(await go(m,EV('f-ev2'))),'plus rien en cours');
    console.log('Suppression, repli');
    await go(m,"fiAct('chScNew',{ev:'f-ev2'});");await clk(m,'[data-act="chSet"][data-k="emb"][data-v="1"]');await fill(m,'#jrNm','Essai');await clk(m,'[data-act="chPjT"][data-v="kerian"]');await clk(m,'[data-act="chScSave"]');await wait(m,300);
    await m.setViewportSize(TEL);await go(m,'');ok(await large(m)<=0,'écriture au téléphone sans débordement');await clk(m,'[data-act="emRead"]');ok(/Ce que lira le joueur/i.test(await sheet(m)),'téléphone : « Lire ce chemin » en fenêtre');await go(m,'S.dlg=null;');await shot(m,'ecriretel',true);
    await clk(m,'[data-act="emDel"][data-v="ask"]');await clk(m,'[data-act="emDel"][data-v="ok"]');await wait(m,400);ok(await m.evaluate(()=>S.uni==='evenement'&&emList().length===0),'scène supprimée');
    EMB.off=true;const Z=await as('lorenzo',PC),z=Z.page;await go(z,EV('f-ev2'));await go(z,"fiAct('chScNew',{ev:'f-ev2'});");ok(!/embranchements/i.test(await sheet(z))&&await has(z,'#sheetRoot #fiEd'),'fonctions SQL absentes : fenêtre comme avant');
    const n0=EMB.n;await wait(z,1500);ok(EMB.n===n0,'pas d\'appels en boucle');
    ok(E.every(x=>!x.length),'aucune erreur'+(E.flat().length?' : '+E.flat().slice(0,3).join(' | '):''));
  }catch(e){fails++;console.log('  ✗ '+(e.stack||e));}
  await browser.close();srv.close();console.log(fails?fails+' échec(s)':'Tout est vert');process.exit(fails?1:0);})();
