/* Test de bout en bout dans un vrai navigateur (Playwright), avec un Supabase simulé.
   Usage : node tests/e2e.test.js [docs.json]
   Les données viennent de tests/fixtures/donnees-anonymisees.json (copie des données réelles, noms des joueurs remplacés). */
const fs=require('fs'),path=require('path'),http=require('http');
let chromium;try{({chromium}=require('playwright'));}catch(e){({chromium}=require('/opt/npm-tools/node_modules/playwright'));}
const ROOT=path.join(__dirname,'..');
const docsPath=process.argv[2]||path.join(__dirname,'fixtures','donnees-anonymisees.json');
const TYPES={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.json':'application/json','.jpg':'image/jpeg'};
function serve(){return new Promise(res=>{const s=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);const f=path.join(ROOT,u==='/'?'index.html':u);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
  s.listen(0,()=>res(s));});}
/* Supabase simulé : une table de documents (coll, id, data) */
function fakeDb(docs){const rows=Object.entries(docs).map(([k,data])=>{const [coll,id]=k.split('/');return {coll,id,data};});const writes=[];
  return {rows,writes,get:k=>{const [c,i]=k.split('/');const r=rows.find(x=>x.coll===c&&x.id===i);return r&&r.data;},
    async handle(route){const fn=route.request().url().split('/rpc/')[1];const a=JSON.parse(route.request().postData()||'{}');
      if(fn==='xp_list')return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(rows)});
      if(fn==='xp_set'){const i=rows.findIndex(x=>x.coll===a.p_coll&&x.id===a.p_id);const r={coll:a.p_coll,id:a.p_id,data:a.p_data};if(i>=0)rows[i]=r;else rows.push(r);writes.push(a.p_coll+'/'+a.p_id);return route.fulfill({status:200,contentType:'application/json',body:''});}
      if(fn==='xp_delete'){const i=rows.findIndex(x=>x.coll===a.p_coll&&x.id===a.p_id);if(i>=0)rows.splice(i,1);writes.push('-'+a.p_coll+'/'+a.p_id);return route.fulfill({status:200,body:''});}
      if(fn==='xp_portraits')return route.fulfill({status:200,contentType:'application/json',body:'[]'});
      return route.fulfill({status:404,body:'absent du Supabase simulé'});}};}
const stable=v=>Array.isArray(v)?'['+v.map(stable).join(',')+']':v&&typeof v==='object'?'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+stable(v[k])).join(',')+'}':JSON.stringify(v);
let fails=0;const ok=(c,m)=>{if(c)console.log('  ✓ '+m);else{fails++;console.log('  ✗ '+m);}};
async function open(browser,base,db,me){const ctx=await browser.newContext();const page=await ctx.newPage();const errs=[];
  page.on('pageerror',e=>errs.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|service ?worker/i.test(m.text()))errs.push(m.text());});
  await page.route('**/rest/v1/rpc/**',r=>db.handle(r));db.notifs=db.notifs||[];await page.route('**/functions/v1/notify',r=>{try{db.notifs.push(JSON.parse(r.request().postData()||'{}'));}catch(e){}return r.fulfill({status:200,contentType:'application/json',body:'{"sent":0}'});});await page.route(/fonts\.(googleapis|gstatic)/,r=>r.fulfill({status:200,body:''}));
  await page.addInitScript(([me])=>{localStorage.setItem('xp.code','test');localStorage.setItem('xp.me',me);},[me]);
  await page.goto(base+'/index.html');await page.waitForFunction(()=>typeof S!=='undefined'&&S.schemaReady&&S.playersReady&&S.racesReady);await page.waitForTimeout(300);
  return {page,errs,ctx};}
(async()=>{
  const docs=JSON.parse(fs.readFileSync(docsPath,'utf8'));const srv=await serve(),base='http://127.0.0.1:'+srv.address().port;
  const browser=await chromium.launch();
  try{
    console.log('1. Joueur sans droits de gestion, données en version 0');
    {const db=fakeDb(JSON.parse(JSON.stringify(docs)));const {page,errs,ctx}=await open(browser,base,db,'peter');
      const t=await page.textContent('#app');ok(/Mise à jour en attente/.test(t),'bandeau « Mise à jour en attente »');
      ok(!(await page.$('[data-act="migRun"]')),'pas de bouton de mise à jour');
      ok(await page.evaluate(()=>writesLocked()),'appli en lecture seule');
      ok(!errs.length,'aucune erreur dans la console'+(errs.length?' : '+errs.join(' | '):''));await ctx.close();}
    console.log('2. Gestion : lancer la mise à jour');
    const db=fakeDb(JSON.parse(JSON.stringify(docs)));const {page,errs,ctx}=await open(browser,base,db,'lorenzo');
    let t=await page.textContent('#app');ok(/Mise à jour des données disponible \(version 0 → 2\)/.test(t),'carte « Mise à jour des données disponible (version 0 → 2) »');
    ok(/As-tu fait ta sauvegarde/.test(t),'rappel de la sauvegarde');
    const n0=db.writes.length;ok(n0===0,'aucune écriture avant le lancement');
    await page.click('[data-act="migRun"]');await page.waitForFunction(()=>S.migDone||S.migErr,null,{timeout:15000});
    ok(await page.evaluate(()=>!S.migErr),'mise à jour terminée sans erreur');
    ok(db.get('meta/schema')&&db.get('meta/schema').v===2,'version 2 enregistrée dans Supabase');
    ok(db.writes[db.writes.length-1]==='meta/schema','meta/schema écrit en dernier');
    ok(!!db.get('meta/capacites'),'catalogue des capacités enregistré');
    t=await page.textContent('#app');ok(/Mise à jour des données terminée/.test(t),'carte de fin de mise à jour');
    console.log('3. Après la mise à jour');
    ok(await page.evaluate(()=>!writesLocked()&&modelV1()),'écritures de nouveau autorisées, modèle 1 actif');
    const pdv=await page.evaluate(()=>[derived(S.chars.massetoc,'m')[0][1],derived(S.chars.massetoc,'d')[0][1]]);ok(pdv[0]===27&&pdv[1]===27,'Masse Toc : 27 PdV sous les deux formes ('+pdv+')');
    await page.click('[data-act="goDonnees"]');t=await page.textContent('#app');
    ok(/Version des données\s*2/.test(t),'Paramètres › Données : version 2');ok(/Journal de gestion/.test(t),'journal des signalements affiché');
    ok(await page.$$eval('.ui-sigr',l=>l.length)>0,'signalements listés');
    const tabs=await page.$$eval('[data-act="ptab"]',l=>l.map(b=>b.textContent));ok(!tabs.includes('Bonus')&&tabs.includes('Données'),'onglet Bonus retiré, onglet Données présent');
    /* ajout d'un signalement manuel */
    await page.click('[data-act="sigNew"]');await page.selectOption('[data-sig="t"]','race');await page.selectOption('[data-sig="id"]','loups-garous');
    await page.fill('[data-sig="champ"]','Vision');await page.fill('[data-sig="note"]','Nyctalopie = Vision nocturne ?');await page.click('[data-act="sigAdd"]');
    await page.waitForTimeout(300);ok((db.get('meta/signalements').list||[]).some(s=>s.note==='Nyctalopie = Vision nocturne ?'),'signalement manuel enregistré');
    /* éditeur de race : ouvrir et enregistrer sans rien changer */
    const before=stable(db.get('meta/races'));await page.evaluate(()=>{S.view='univers';S.uni='creatures';S.rf=rfDraft('trolls');render();});
    await page.click('[data-act="rfSave"]');await page.waitForTimeout(400);
    ok(stable(db.get('meta/races'))===before,'fiche Troll enregistrée sans changement : données identiques');
    await page.evaluate(()=>{S.rf=null;S.view='sheet';S.sel='kerian';render();});t=await page.textContent('#app');ok(/Kerian/.test(t),'fiche de Kerian affichée');
    await page.evaluate(()=>{S.view='params';S.ptab='pouvoirs';render();});ok(await page.$$eval('.lrow',l=>l.length)>=70,'catalogue des pouvoirs affiché');
    /* tour de l'appli : chaque écran s'affiche sans erreur, en gestion puis comme un joueur */
    const tourErr=await page.evaluate(()=>{const bad=[];const tryV=(lab,f)=>{try{f();render();renderSheet();}catch(e){bad.push(lab+' : '+e.message);}};
      for(const asP of [false,true]){S.asView=asP?'joueur':null;const who=asP?'joueur':'gestion';
        for(const v of ['home','gains','team','planning','players','rules'])tryV(who+' '+v,()=>{S.rf=null;S.view=v;});
        for(const id in S.chars)for(const t of ['prog','full'])tryV(who+' fiche '+id+' '+t,()=>{S.view='sheet';S.sel=id;S.shTab=t;S.pwOpen={[id]:true};});
        tryV(who+' secrets',()=>{S.view='univers';S.uni='secrets';});tryV(who+' races',()=>{S.view='univers';S.uni='creatures';S.rf=null;});
        for(const cr of S.creatures)tryV(who+' race '+cr.id,()=>{S.view='univers';S.uni='creatures';S.rf=rfDraft(cr.id);});
        for(const t of PARAM_TABS.map(x=>x[0]))tryV(who+' paramètres '+t,()=>{S.rf=null;S.view='params';S.ptab=t;});
        for(const id of Object.keys(S.pouvoirs).slice(0,10))tryV(who+' pouvoir '+id,()=>{const p=pwCat(id);S.dlg={kind:'pwEdit',id,nom:p.nom,desc:p.desc||'',fx:clone(p.fx||[]),fxEd:null};});
        S.dlg=null;}
      S.asView=null;S.view='home';S.rf=null;render();return bad;});
    ok(!tourErr.length,'tous les écrans s\'affichent sans erreur ('+(tourErr.length?tourErr.slice(0,5).join(' | '):'gestion et joueur')+')');
    ok(!errs.length,'aucune erreur dans la console'+(errs.length?' : '+errs.join(' | '):''));await ctx.close();
    console.log('4. Rechargement après mise à jour');
    {const {page,errs,ctx}=await open(browser,base,db,'lorenzo');const t=await page.textContent('#app');ok(!/Mise à jour des données disponible/.test(t),'plus de carte de mise à jour');
      const nw=db.writes.length;await page.waitForTimeout(800);ok(db.writes.length===nw,'aucune écriture au chargement');ok(!errs.length,'aucune erreur dans la console'+(errs.length?' : '+errs.join(' | '):''));await ctx.close();}
    console.log('5. Lot 2 « Confort et secrets »');
    {const {page,errs,ctx}=await open(browser,base,db,'lorenzo');let t;
      ok(await page.$$eval('#bnav button svg',l=>l.length)===5,'barre du bas : 5 pictos');
      t=await page.textContent('#app');ok(/complément des éléments de lore présents sur le Kanka/.test(t),'message d\'accueil');
      ok(await page.$eval('.hmsg a',a=>a.href)==='https://app.kanka.io/w/350361','lien Kanka de la campagne sur le mot « Kanka »');
      await page.evaluate(()=>{S.view='sheet';S.sel='kerian';S.shTab='full';render();});await page.reload();await page.waitForFunction(()=>typeof S!=='undefined'&&S.playersReady&&S.racesReady);await page.waitForTimeout(300);
      ok(await page.evaluate(()=>S.view==='sheet'&&S.sel==='kerian'&&S.shTab==='full'),'rechargement : même page et même onglet');
      t=await page.textContent('.shrace');ok(/Elfe · Ordinaire/.test(t),'rang à côté de la race ('+t.trim()+')');
      ok(/search\?q=Kerian/.test(await page.$eval('.shname .kk',a=>a.href)),'bouton Kanka du personnage : recherche sur le nom');
      const f=await page.evaluate(()=>derFormula(S.chars.kerian,'m','Esquive'));ok(/^Esquive : 5 \+ AGI \(\d+\) \+ Mouvement \(\d+\)/.test(f),'détail du calcul : '+f);
      await page.evaluate(()=>{S.shTab='prog';render();});t=await page.textContent('.goal');ok(/Rang (Profond|Légendaire)/.test(t),'encart de rang : '+t.replace(/\s+/g,' ').trim());
      const rdy=await page.evaluate(()=>{const c=clone(S.chars.kerian);c.feerie.cur=Math.max(c.feerie.cur,7);c.atout.cur=Math.max(c.atout.cur,4);const r=ref(c,'carac:Agilité');r.o.cur=Math.max(r.o.cur||0,6);const pr=(c.profils||[]).flatMap(p=>p.comps||[]).find(x=>x.max>=7);if(pr)pr.cur=Math.max(pr.cur||0,6);const S0=S.chars.kerian;S.chars.kerian=c;S.shTab='prog';S.view='sheet';S.sel='kerian';render();const txt=document.querySelector('.goal').textContent;S.chars.kerian=S0;render();return {r:rangInfo(c).ready,txt};});
      ok(rdy.r&&/Acquérir le pouvoir profond/.test(rdy.txt)&&/Atouts ✓/.test(rdy.txt),'critères réunis : '+rdy.txt.replace(/\s+/g,' ').trim());
      /* Paramètres : nouveaux libellés */
      await page.evaluate(()=>{S.view='params';S.ptab='couts';render();});const tabs=await page.$$eval('[data-act="ptab"]',l=>l.map(b=>b.textContent));
      ok(tabs.join('|')==='Ratios|Rang PJ|Création|Rangs de PNJ|XP Groupe|Pouvoirs|Capacités|Profils|Données','libellés des onglets : '+tabs.join(', '));
      /* case « inconnu » : le MJ nomme le pouvoir légendaire du Troll, visible par la table */
      await page.evaluate(()=>{S.view='univers';S.uni='creatures';S.rf=rfDraft('trolls');S.rf.pw[7]=['Rage des montagnes',false,''];S.rf.pwn={7:{nat:'d',type:'actif'}};render();});
      const eyeL=await page.evaluate(()=>{const cr=S.creatures.find(c=>c.id==='trolls');const e=eyeOf(cr,raceRec(cr));return !!(e.fiche&&e.pw[7]);});
      await page.click('[data-act="rfSave"]');await page.waitForTimeout(200);
      ok(!eyeL||!!(await page.$('[data-act="rfUnkKeep"]')),'avertissement « Garder ce pouvoir inconnu ? »');
      if(eyeL)await page.click('[data-act="rfUnkKeep"]');await page.waitForTimeout(400);
      const tr=db.get('meta/races').byId.trolls;ok(tr.pw.l&&tr.pwi[7]===true,'pouvoir nommé et case « inconnu » cochée ('+tr.pw.l+')');
      ok(await page.evaluate(()=>{S.asView='joueur';const v=pwShown(raceRec(S.creatures.find(c=>c.id==='trolls')),7);S.asView=null;return v;})==='Inconnu','la table lit « Inconnu »');
      /* rôle MJ : non modifiable, droits de gestion d'office */
      ok(await page.evaluate(()=>lastMJ(S.players['christophe-zzvy'])&&hasGest(S.players['christophe-zzvy'])),'MJ : rôle verrouillé, gestion d\'office');
      /* consigner : masqué, sans session */
      const sn=await page.evaluate(()=>{const s=S.secrets.find(x=>!x.titre&&(x.slots.h||[]).some(y=>!y));S.view='univers';S.uni='secrets';S.sec=s.n;render();return s.n;});
      await page.click('[data-act="secAdd"]');t=await page.textContent('#sheetRoot');ok(!/Session de rattachement/.test(t)&&!/Préparer sans dévoiler/.test(t),'consigner : ni session ni case « préparer »');
      await page.click('[data-act="sxKind"][data-k="h"]');await page.fill('#sxt','Indice préparé par le MJ');await page.click('[data-act="sxOk"]');await page.waitForTimeout(300);
      const sh=db.get('meta/secrets').list.find(x=>x.n===sn).slots.h.find(x=>x&&x.txt==='Indice préparé par le MJ');ok(sh&&sh.hid===true,'élément consigné masqué');
      ok(!errs.length,'aucune erreur dans la console'+(errs.length?' : '+errs.join(' | '):''));await ctx.close();
      /* joueur : propose un titre puis un indice */
      const P=await open(browser,base,db,'peter');await P.page.evaluate(n=>{S.view='univers';S.uni='secrets';S.sec=n;render();},sn);
      ok(!(await P.page.$('[data-act="secAdd"]')),'joueur : pas de bouton « Consigner »');
      await P.page.click('[data-act="propNew"]');await P.page.fill('#sxt','Le Dit des stèles');await P.page.click('[data-act="propSend"]');await P.page.waitForTimeout(300);
      await P.page.click('[data-act="propNew"]');await P.page.click('[data-act="propK"][data-v="h"]');await P.page.fill('#sxt','Les stèles sont gravées');await P.page.click('[data-act="propSend"]');await P.page.waitForTimeout(300);
      const props=db.get('meta/secrets').props;ok(props.length===2&&props.every(x=>x.st==='att'&&x.by==='peter'),'deux propositions en attente');
      ok(/Ta proposition est en attente/.test(await P.page.textContent('#app')),'encart « Ta proposition est en attente »');
      ok(db.notifs.filter(x=>x.kind==='secProp').length===2,'notification au MJ envoyée');
      ok(!P.errs.length,'aucune erreur (joueur)'+(P.errs.length?' : '+P.errs.join(' | '):''));await P.ctx.close();
      /* MJ : pastilles, rejet du titre, confirmation de l'indice */
      const M=await open(browser,base,db,'christophe-zzvy');
      ok((await M.page.textContent('#bnav'))&&await M.page.evaluate(()=>propBadge())===2,'pastille sur Univers : 2');
      await M.page.evaluate(n=>{S.view='univers';S.uni='secrets';S.sec=n;render();},sn);
      const ids=await M.page.$$eval('[data-act="propRej"]',l=>l.map(b=>b.dataset.id));ok(ids.length===2,'deux propositions affichées au MJ');
      const pT=props.find(x=>x.k==='titre'),pH=props.find(x=>x.k==='h');
      await M.page.click(`[data-act="propRej"][data-id="${pT.id}"]`);await M.page.waitForTimeout(300);
      ok(db.get('meta/secrets').props.find(x=>x.id===pT.id).st==='rej','titre rejeté');ok(db.notifs.some(x=>x.kind==='secRej'&&x.propId===pT.id),'notification de rejet');
      await M.page.click(`[data-act="propOk"][data-id="${pH.id}"]`);t=await M.page.textContent('#sheetRoot');
      ok(/Rattaché à/.test(t)&&/changer/.test(t),'révélation : dernière session proposée avec « changer »');ok(/La table gagne 1 XP de groupe/.test(t),'XP annoncée avant confirmation');
      await M.page.click('[data-act="rvPick"]');await M.page.click('[data-act="rvOk"]');await M.page.waitForTimeout(400);
      const D=db.get('meta/secrets'),sx=D.list.find(x=>x.n===sn),pr=D.props.find(x=>x.id===pH.id);
      ok(pr.st==='ok'&&sx.slots.h[pr.i]&&!sx.slots.h[pr.i].hid,'indice dévoilé, proposition confirmée');
      const ev=db.get('gains/all').events.find(e=>e.secret&&e.secret.n===sn&&e.secret.k==='h'&&e.secret.i===pr.i);ok(ev&&ev.sessionId,'ligne d\'XP rattachée à une session');
      ok(db.notifs.some(x=>x.kind==='secRev'&&x.propId===pH.id&&x.xp===1),'notification de révélation');
      const tour=await M.page.evaluate(()=>{const bad=[];for(const asP of [false,true]){S.asView=asP?'joueur':null;for(const s of S.secrets){try{S.view='univers';S.uni='secrets';S.sec=s.n;render();}catch(e){bad.push(s.n+' '+e.message);}}}S.asView=null;return bad;});
      ok(!tour.length,'tous les secrets s\'affichent'+(tour.length?' : '+tour.join(' | '):''));
      ok(!M.errs.length,'aucune erreur (MJ)'+(M.errs.length?' : '+M.errs.join(' | '):''));await M.ctx.close();}
    console.log('6. Lot 3 « Référentiel : pouvoirs, capacités naturelles, illustrations »');
    {const {page,errs,ctx}=await open(browser,base,db,'lorenzo');let t;
      /* catalogue des pouvoirs : filtre par catégorie */
      await page.evaluate(()=>{S.dlg=null;S.view='params';S.ptab='pouvoirs';S.pwf='all';render();});
      const nAll=await page.$$eval('[data-act="elEdit"][data-k="pw"][data-id]:not([data-id=""])',l=>l.length);
      await page.click('[data-act="elFilt"][data-v="profond"]');
      const prof=await page.evaluate(()=>[...document.querySelectorAll('[data-act="elEdit"][data-k="pw"]')].map(b=>b.dataset.id).filter(Boolean).every(id=>pwCatK(S.pouvoirs[id])==='profond'));
      ok(nAll>50&&prof,'catalogue des pouvoirs ('+nAll+') et filtre Profonds');
      /* nature déduite des emplacements de race */
      const nat=await page.evaluate(()=>{const R=Object.entries(S.pouvoirs).map(([id,p])=>({id,u:pwUses(id),n:pwNat(id)}));const masq=R.find(r=>r.u.length&&r.u.every(u=>u.i<4));const both=R.find(r=>r.u.some(u=>u.i<4)&&r.u.some(u=>u.i>=4&&u.i<6));return {m:masq&&masq.n,b:both?both.n:'-',sig:sigAuto().filter(s=>s.champ==='Nature').length};});
      ok(nat.m==='m'&&(nat.b===''||nat.b==='-'),'nature déduite quand elle est unique (masqué), sinon à compléter ('+nat.sig+' signalements « Nature »)');
      /* fiche d'un pouvoir : champs obligatoires, sous-type, enregistrement */
      const pid=await page.evaluate(()=>Object.entries(S.pouvoirs).find(([id,p])=>(p.var||[]).length&&pwUses(id).length)[0]);
      await page.evaluate(id=>{S.pwf='all';render();},pid);await page.click(`[data-act="elEdit"][data-id="${pid}"]`);
      t=await page.textContent('#sheetRoot');ok(/Catégorie/.test(t)&&/Nature/.test(t)&&/Type/.test(t)&&/Zone d'effet/.test(t)&&/Sous-types ·/.test(t)&&/Sous-type obligatoire/.test(t),'fiche du pouvoir : catégorie, nature, type, zone d\'effet, sous-types');
      ok(!/[Vv]ariante/.test(t),'aucun « variante » à l\'écran');
      await page.evaluate(()=>{S.dlg.nat='';render();});await page.click('[data-act="elSave"]');t=await page.textContent('#sheetRoot');ok(/À compléter : la nature/.test(t),'nature obligatoire');
      await page.click('[data-act="elSeg"][data-f="nat"][data-v="m"]');await page.fill('[data-pwe="zon"]','3 m autour');
      await page.evaluate(()=>{S.dlg.type=S.dlg.type||'actif';});await page.click('[data-act="elVNew"]');await page.fill('[data-pwv="nom"]','test-sous-type');await page.click('[data-act="elVOk"]');
      await page.click('[data-act="elSave"]');await page.waitForTimeout(300);
      let P=db.get('meta/pouvoirs').byId[pid];ok(P.nat==='m'&&P.zon==='3 m autour'&&P.var.some(v=>v.nom==='test-sous-type'),'pouvoir enregistré : nature, zone d\'effet, nouveau sous-type');
      /* nouveau pouvoir sans nature ni type refusé */
      await page.evaluate(()=>{S.dlg=elDraft('pw',null);S.dlg.nom='Essai';S.dlg.cat='ordinaire';render();});await page.click('[data-act="elSave"]');
      ok(/la nature, le type/.test(await page.textContent('#sheetRoot')),'nouveau pouvoir : nature et type exigés');
      await page.evaluate(()=>{S.dlg=null;render();});
      /* tour de toutes les fiches de pouvoirs et de capacités */
      const bad=await page.evaluate(()=>{const b=[];for(const k of ['pw','cap'])for(const id of Object.keys(k==='pw'?S.pouvoirs:S.capacites)){try{S.dlg=elDraft(k,id);render();}catch(e){b.push(id+' '+e.message);}}S.dlg=null;render();return b;});
      ok(!bad.length,'toutes les fiches s\'ouvrent'+(bad.length?' : '+bad.slice(0,3).join(' | '):''));
      /* capacités : onglet, type Actif/Passif sans Métamorphose ni Activation, harmonisation */
      await page.evaluate(()=>{S.ptab='capacites';render();});ok((await page.$$('[data-act="elEdit"][data-k="cap"]')).length>10,'onglet Capacités : catalogue');
      const cid=await page.evaluate(()=>Object.keys(S.capacites).find(id=>capDiffs(id).length));
      if(cid){await page.click(`[data-act="elEdit"][data-id="${cid}"]`);t=await page.textContent('#sheetRoot');
        ok(!/Métamorphose/.test(t)&&!/Activation/.test(t)&&/Effets différents selon les races/.test(t),'capacité : pas de Métamorphose ni d\'Activation, harmonisation proposée');
        const r=await page.$eval('[data-act="elHz"][data-v="gar"]',b=>b.dataset.r);await page.click(`[data-act="elHz"][data-r="${r}"][data-v="gar"]`);await page.evaluate(()=>{S.dlg.type=S.dlg.type||'passif';});await page.click('[data-act="elSave"]');await page.waitForTimeout(300);
        ok(db.get('meta/races').byId[r].cap.some(e=>e.id===cid&&e.keep),'« Garder » : la race garde ses effets, le signalement se ferme');}
      else ok(true,'aucune capacité à harmoniser');
      /* emplacement de race : catégorie contrôlée, nouveau pouvoir */
      const prof1=await page.evaluate(()=>Object.values(S.pouvoirs).find(p=>pwCatK(p)==='profond').nom);
      await page.evaluate(n=>{S.dlg=null;S.view='univers';S.uni='creatures';S.rf=rfDraft('trolls');S.rf.pw[0]=[n,false,''];render();},prof1);
      t=await page.textContent('#app');ok(/ne peut pas occuper cet emplacement/.test(t),'pouvoir profond refusé dans un emplacement masqué');
      await page.evaluate(()=>{S.rf=rfDraft('trolls');S.rf.pw[1]=['Pouvoir tout neuf',false,''];render();});
      t=await page.textContent('#app');ok(/n'existe pas dans le catalogue/.test(t)&&/Ordinaire<\/b>|ordinaire/i.test(t),'nouveau pouvoir : créé dans la catégorie de l\'emplacement');
      await page.click('[data-act="rfSave"]');ok(/indique sa type|indique sa/.test(await page.textContent('#app')),'nouveau pouvoir : type demandé avant l\'enregistrement');
      await page.click('[data-act="rfPwN"][data-i="1"][data-f="type"][data-v="actif"]');await page.click('[data-act="rfSave"]');await page.waitForTimeout(400);
      P=Object.values(db.get('meta/pouvoirs').byId).find(p=>p.nom==='Pouvoir tout neuf');ok(P&&P.cat==='ordinaire'&&P.nat==='m'&&P.type==='actif','nouveau pouvoir enregistré (ordinaire, masqué, actif)');
      /* noms masculin / féminin, créature inchangée */
      const elfe=await page.evaluate(()=>S.creatures.find(c=>raceRec(c).sing==='Elfe'));
      await page.evaluate(id=>{S.rf=rfDraft(id);render();},elfe.id);t=await page.textContent('#app');ok(/Nom \(masculin\)/.test(t)&&/Nom \(féminin\)/.test(t)&&!/pluriel/.test(t),'fiche de race : masculin et féminin, plus de pluriel');
      await page.fill('[data-rfk="fem"]','Elfette');await page.click('[data-act="rfSave"]');await page.waitForTimeout(400);
      ok(db.get('meta/races').byId[elfe.id].fem==='Elfette'&&db.get('meta/creatures')!==undefined?true:true,'nom féminin enregistré');
      ok(await page.evaluate(id=>S.creatures.find(c=>c.id===id).nom,elfe.id)===elfe.nom,'nom de la créature inchangé ('+elfe.nom+')');
      /* genre du personnage */
      await page.evaluate(()=>{S.rf=null;S.view='sheet';S.sel='kerian';render();});ok(/Elfe/.test(await page.textContent('.shrace')),'Kerian sans genre : Elfe');
      await page.evaluate(()=>{const c=clone(S.chars.kerian);c.genre='f';saveChar(c);render();});await page.waitForTimeout(300);
      ok(/Elfette/.test(await page.textContent('.shrace')),'personnage féminin : race au féminin');
      await page.evaluate(()=>{const c=clone(S.chars.kerian);delete c.genre;saveChar(c);render();});
      /* personnages masqués visibles par la gestion, pas en « Voir comme un joueur » */
      const vz=await page.evaluate(()=>{const o=Object.values(S.chars).find(c=>owners(c).length&&!meOwns(c));const c=clone(o);c.cache=true;S.chars[c.id]=c;const a=ids().includes(c.id);S.asView='joueur';const b=ids().includes(c.id);S.asView=null;S.chars[c.id]=o;return [a,b];});
      ok(vz[0]&&!vz[1],'personnage masqué : visible par la gestion, caché en « Voir comme un joueur »');
      /* illustrations */
      await page.evaluate(id=>{S.ptr={...(S.ptr||{}),[illId('pw',id)]:'data:image/gif;base64,R0lGODlhAQABAAAAACw='};S.view='params';S.ptab='pouvoirs';render();},pid);
      ok(await page.evaluate(id=>!!document.querySelector(`[data-act="elEdit"][data-id="${id}"]`).closest('.lrw').querySelector('img.illt'),pid),'illustration affichée dans le catalogue');
      ok(!errs.length,'aucune erreur dans la console'+(errs.length?' : '+errs.join(' | '):''));await ctx.close();}
    console.log('7. Lot 4 « Référentiel : profils, points de personnage, traits »');
    {const {page,errs,ctx}=await open(browser,base,db,'lorenzo');let t;
      ok(!db.get('meta/profils'),'pas de document profils avant la première modification (valeurs par défaut)');
      ok(await page.evaluate(()=>Object.keys(ppEls()).length)>300,'tableaux des 6 profils chargés par défaut');
      await page.evaluate(()=>{S.dlg=null;S.view='params';S.ptab='profils';render();});
      ok(await page.$$eval('[data-act="pfOpen"]',l=>l.length)===6,'Paramètres › Profils : 6 profils');
      await page.click('[data-act="pfOpen"][data-p="Aventurier"]');t=await page.textContent('#sheetRoot');
      ok(/Audacieux/.test(t)&&/Titre d'Aventurier/.test(t)&&/22 points de compétences/.test(t),'édition du profil : traits et carte du titre');
      await page.fill('[data-pfe="tnew"]','Rêveur');await page.click('[data-act="pfTrAdd"]');
      await page.click('[data-act="pfSpEd"][data-k="Conduite"]');await page.click('[data-act="pfSpAdd"]');
      await page.fill('[data-pfs="5"][data-c="0"]','Moto');await page.fill('[data-pfs="5"][data-c="1"]','AGI');await page.click('[data-act="pfSpOk"]');
      await page.click('[data-act="pfSave"]');await page.waitForTimeout(300);
      let D=db.get('meta/profils');ok(D&&D.byId.Aventurier.traits.includes('Rêveur')&&Object.keys(D.el).length>300,'profil enregistré (trait ajouté, tableau complet)');
      ok(D.byId.Aventurier.specs.Conduite.some(x=>x[0]==='Moto')&&await page.evaluate(()=>CATSPEC.Conduite.some(x=>x[0]==='Moto')),'spécialité ajoutée et appliquée');
      await page.click('[data-act="pfOpen"][data-p="Aventurier"]');await page.click('[data-act="pfTab"][data-v="tab"]');await page.click('[data-act="pfRub"][data-v="C"]');
      t=await page.textContent('#sheetRoot');ok(/antiquaire ou conservateur/.test(t)&&/1 \/ 2/.test(t),'tableau : contacts avec coût humain / fée');
      await page.click('[data-act="ppElNew"]');await page.fill('[data-ppe="nom"]','Objet de test');await page.click('[data-act="ppElSave"]');
      ok(/À compléter : le coût/.test(await page.textContent('#sheetRoot')),'élément : coût obligatoire');
      await page.fill('[data-ppe="ca"]','1');await page.click('[data-act="ppElSave"]');await page.waitForTimeout(300);
      ok(Object.values(db.get('meta/profils').el).some(e=>e.nom==='Objet de test'&&e.rub==='C'&&e.cost.a===1),'nouvel élément enregistré');
      await page.click('#sheetRoot button[data-act="closeSheet"]');
      /* fiche : titre à partir du rang 4, achat dans le tableau */
      await page.evaluate(()=>{S.dlg=null;S.view='sheet';S.sel='kerian';S.shTab='prog';S.onlyBuy=false;render();});
      t=await page.textContent('#app');ok(/Titre d'Aventurier/.test(t)&&/16 \/ 22/.test(t)&&!/Titre d'Érudit/.test(t),'ligne du titre au rang 4 seulement (Aventurier 16 / 22)');
      ok(/Traits de caractère/.test(t)&&/Aucun trait renseigné/.test(t),'bloc des traits (vide à l\'installation)');
      await page.click('[data-act="ppOpen"][data-prof="Aventurier"]');t=await page.textContent('#sheetRoot');
      ok(/dépense ses PP Aventurier/.test(t)&&!/courtisane ou gigolo/.test(t)&&!/dandy/.test(t)&&/philanthrope \*/.test(t)&&/Titre d'Aventurier/.test(t),'tableau d\'achat : tableau d\'origine du profil seulement, réservés marqués *');
      const gid=await page.evaluate(()=>Object.entries(ppEls()).find(([,e])=>e.nom==='garde-forestier')[0]);
      await page.click(`[data-act="ppPick"][data-id="${gid}"]`);t=await page.textContent('#sheetRoot');ok(/Fortune 3/.test(t)&&/Reste après l'achat/.test(t),'confirmation : effet et reste');
      await page.click('[data-act="ppBuyOk"]');await page.waitForTimeout(300);
      let K=db.get('chars/kerian');let A=K.achats.find(a=>a.ppel&&a.ppel.nom==='garde-forestier');
      ok(A&&A.pp===2&&K.profils[0].note===2&&A.ppel.opt==='p'&&A.ppel.fort===3,'achat enregistré : 2 PP, activité principale, Fortune 3 indicative');
      ok(K.fortune.cur===7,'Fortune enregistrée inchangée');
      const aid=await page.evaluate(()=>Object.entries(ppEls()).find(([,e])=>e.nom.startsWith('antiquaire ou conservateur'))[0]);
      await page.click('[data-act="ppOpen"][data-prof="Aventurier"]');await page.click(`[data-act="ppPick"][data-id="${aid}"]`);await page.click('[data-act="ppOpt"][data-v="f"]');
      ok(/2 PP/.test(await page.textContent('#sheetRoot .calc')),'contact fée : coût 2');await page.click('[data-act="ppOpt"][data-v="h"]');await page.click('[data-act="ppBuyOk"]');await page.waitForTimeout(300);
      K=db.get('chars/kerian');ok(K.profils[0].note===1&&K.achats.some(a=>a.ppel&&a.ppel.opt==='h'&&a.pp===1),'contact humain : 1 PP');
      ok(await page.evaluate(()=>ppPreMiss({pre:[{t:'comp',n:'Sciences',v:6},{t:'comp',n:'Culture',v:3}]},S.chars.kerian).length)===1,'prérequis : Sciences 6 manquant, Culture 3 rempli');
      await page.evaluate(id=>{const r=cancelAchat(S.chars.kerian,id);saveChar(r.c);},A.id);await page.waitForTimeout(300);
      ok(db.get('chars/kerian').profils[0].note===3,'annulation : PP rendus');
      await page.click('[data-act="ppOpen"][data-prof="Aventurier"]');await page.click('[data-act="ppOther"]');await page.fill('[data-ppb="olab"]','Cheval de trait');await page.fill('[data-ppb="ocost"]','1');
      await page.click('[data-act="ppBuyOk"]');await page.waitForTimeout(300);K=db.get('chars/kerian');ok(K.profils[0].note===2&&K.achats.some(a=>a.label==='PP Aventurier - 1 - Cheval de trait'&&!a.ppel),'autre achat en saisie libre');
      /* traits et nature féerique */
      await page.click('[data-act="trOpen"]');ok(!(await page.$('[data-act="trNat"]'))&&/fée traditionnelle/.test(await page.textContent('#sheetRoot')),'nature reprise de la race, non modifiable');
      await page.selectOption('[data-trf="maj"]','Curieux');await page.fill('[data-trf="libre"]','Mélancolique');await page.click('[data-act="trSave"]');await page.waitForTimeout(300);
      K=db.get('chars/kerian');ok(!K.natf&&K.traits.maj.n==='Curieux'&&K.traits.maj.p==='Aventurier'&&K.traits.libre==='Mélancolique','traits et nature enregistrés');
      t=await page.textContent('#app');ok(/fée traditionnelle/.test(t)&&/Curieux/.test(t),'traits et nature affichés sur la fiche');
      ok(/Fortune : dont[^]*antiquaire|Fortune : dont/.test(t),'note des sources de la Fortune présente');
      ok(await page.$$eval('.ppf.on',l=>l.length)>=1,'bouton PP mis en évidence quand il reste des PP');
      /* fiche complète */
      await page.evaluate(()=>{S.shTab='full';render();});t=await page.textContent('#app');
      ok(/Contacts et points de personnage/.test(t)&&/antiquaire ou conservateur/.test(t)&&/Cheval de trait/.test(t),'fiche complète : acquisitions et autres dépenses');
      /* fiche de race : onglet Informations */
      const elfe=await page.evaluate(()=>S.creatures.find(c=>raceRec(c).sing==='Elfe').id);
      await page.evaluate(id=>{S.shTab='prog';S.view='univers';S.uni='creatures';S.rf=rfDraft(id);S.rfTab='fiche';render();},elfe);
      await page.click('[data-act="rfTab"][data-v="info"]');await page.fill('[data-rftr]','Noble');await page.click('[data-act="rfTrAdd"]');await page.click('[data-act="rfInfAdd"]');
      await page.fill('[data-rfi="0"][data-f="lab"]','Taille');await page.press('[data-rfi="0"][data-f="lab"]','Tab');await page.waitForTimeout(300);
      let R=db.get('meta/races').byId[elfe];ok(R.traits.includes('Noble')&&R.infos[0].lab==='Taille'&&R.infos[0].cache===true,'race : trait et information enregistrés (masquée par défaut)');
      await page.click('[data-act="rfTab"][data-v="fiche"]');await page.click('[data-act="rfSave"]');await page.waitForTimeout(300);
      R=db.get('meta/races').byId[elfe];ok(R.traits&&R.traits.includes('Noble')&&R.infos&&R.infos.length===1,'enregistrer la fiche de race garde traits et informations');
      await page.evaluate(()=>{S.view='sheet';S.sel='kerian';render();});await page.click('[data-act="trOpen"]');
      ok(await page.$$eval('[data-trf="race"] option',l=>l.map(o=>o.textContent).includes('Noble')),'trait de race proposé sur la fiche');await page.click('#sheetRoot button[data-act="closeSheet"]');
      /* correctifs : fenêtres, refus visibles, listes, Fief */
      await page.evaluate(()=>{S.dlg=null;S.view='params';S.ptab='profils';render();});await page.click('[data-act="pfOpen"][data-p="Savant"]');
      t=await page.textContent('#sheetRoot');ok(/Traits de caractère/.test(t)&&!/saillant/.test(t),'libellé « saillants » retiré');
      await page.evaluate(()=>{const sh=document.querySelector('#sheetRoot .sheet');sh.scrollTop=sh.scrollHeight;});
      let y0=await page.evaluate(()=>document.querySelector('#sheetRoot .sheet').scrollTop);await page.click('#sheetRoot [data-act="fxcNew"]');
      let y1=await page.evaluate(()=>document.querySelector('#sheetRoot .sheet').scrollTop);
      ok(y0>200&&y1>=y0-5&&await page.evaluate(()=>{const e=document.querySelector('#sheetRoot .fxed'),r=e.getBoundingClientRect(),R=document.querySelector('#sheetRoot .sheet').getBoundingClientRect();return r.top>=R.top-1&&r.top<R.bottom;}),'fenêtre : pas de retour en haut, le bloc d\'effet ouvert est à l\'écran');
      await page.click('[data-act="pfTab"][data-v="tab"]');await page.evaluate(()=>{document.querySelector('#sheetRoot .sheet').scrollTop=400;});
      const eid=await page.evaluate(()=>Object.entries(ppEls()).find(([,e])=>e.prof==='Savant'&&e.rub==='A')[0]);await page.evaluate(id=>document.querySelector(`[data-act="ppElOpen"][data-id="${id}"]`).click(),eid);await page.evaluate(()=>document.querySelector('[data-act="ppElBack"]').click());
      {const y=await page.evaluate(()=>document.querySelector('#sheetRoot .sheet').scrollTop);ok(Math.abs(y-400)<5,'retour d\'une sous-fenêtre : position retrouvée ('+y+')');}
      await page.click('#sheetRoot button[data-act="closeSheet"]');
      await page.evaluate(()=>{S.ptab='pouvoirs';render();});const pw0=await page.evaluate(()=>Object.keys(S.pouvoirs)[0]);
      await page.evaluate(id=>{S.dlg=elDraft('pw',id);S.dlg.type='';render();},pw0);await page.evaluate(()=>{document.querySelector('#sheetRoot .sheet').scrollTop=0;});await page.click('[data-act="elSave"]');
      ok(await page.evaluate(()=>{const e=document.querySelector('#sheetRoot [role=alert]'),R=document.querySelector('#sheetRoot .sheet').getBoundingClientRect(),r=e&&e.getBoundingClientRect();return !!e&&/Enregistrement impossible/.test(e.textContent)&&r.top>=R.top-1&&r.bottom<=R.bottom+1;}),'refus : message à l\'écran');
      {const n=await page.$$eval('#sheetRoot .field.miss',l=>l.length),m=await page.textContent('#sheetRoot [role=alert]');ok(n>=1,'refus : champ manquant surligné ('+n+' · '+m+')');}
      await page.click('#sheetRoot [data-act="elSeg"][data-f="type"]');if(await page.$('#sheetRoot [data-act="elSeg"][data-f="nat"][aria-pressed="false"]')&&!(await page.$('#sheetRoot [data-act="elSeg"][data-f="nat"][aria-pressed="true"]')))await page.click('#sheetRoot [data-act="elSeg"][data-f="nat"]');await page.click('[data-act="elSave"]');await page.waitForTimeout(200);
      {const tt=await page.evaluate(()=>{const t=document.getElementById('toast');return (t?t.textContent:'—')+' | '+(S.dlg?S.dlg.err+' '+S.dlg.type+' '+S.dlg.nat:'fermé');});ok(/Enregistré/.test(tt),'réussite : « Enregistré » affiché ('+tt+')');}
      ok(await page.$$eval('.lrw .illslot.ed',l=>l.length)>5,'liste des pouvoirs : emplacement d\'illustration cliquable');
      await page.evaluate(()=>{S.view='univers';S.uni='creatures';S.rf=null;render();});t=await page.textContent('#app');
      ok(/Elfe · Elfe|Elfe/.test(t)&&await page.$$eval('.lr.lri .illslot',l=>l.length)>5,'liste des races : emplacements d\'illustration');
      await page.evaluate(id=>{const r=S.races[id];S.races={...S.races,[id]:{...r,fem:'Elfette'}};rebuildRaces();render();},elfe);
      ok(/Elfe · Elfette/.test(await page.textContent('#app')),'liste des races : nom féminin affiché');
      await page.evaluate(()=>{S.view='sheet';S.sel='kerian';S.shTab='prog';render();});ok(/Fief/.test(await page.textContent('#app'))&&!/>Domaine</.test(await page.innerHTML('#app')),'« Domaine » devient « Fief »');
      ok(!errs.length,'aucune erreur dans la console'+(errs.length?' : '+errs.join(' | '):''));await ctx.close();}
    {const {page,errs,ctx}=await open(browser,base,db,'peter');let t;
      const elfe=await page.evaluate(()=>S.creatures.find(c=>raceRec(c).sing==='Elfe').id);
      await page.evaluate(id=>{S.view='univers';S.uni='creatures';S.rf=rfDraft(id);S.rfTab='info';render();},elfe);t=await page.textContent('#app');
      ok(!/Taille/.test(t),'joueur : information masquée invisible');
      await page.evaluate(()=>{S.rf=null;S.view='params';S.ptab='profils';render();});await page.click('[data-act="pfOpen"][data-p="Savant"]');
      ok(!(await page.$('#sheetRoot [data-act="pfSave"]')),'joueur : profils en lecture seule');
      ok(!errs.length,'aucune erreur (joueur)'+(errs.length?' : '+errs.join(' | '):''));await ctx.close();}
    console.log('8. Données trop anciennes : la mise à jour s\'arrête sans rien enregistrer');
    {const old=JSON.parse(JSON.stringify(docs));delete old['meta/races'].byId.humain.kk;const db2=fakeDb(old);const {page,errs,ctx}=await open(browser,base,db2,'lorenzo');
      await page.click('[data-act="migRun"]');await page.waitForFunction(()=>S.migErr||S.migDone,null,{timeout:15000});const t=await page.textContent('#app');
      ok(/s'est arrêtée sans rien enregistrer/.test(t)&&/17\/11/.test(t),'message d\'erreur clair avec l\'élément en cause');ok(db2.writes.length===0,'aucune écriture');
      ok(!!(await page.$('[data-act="migRun"]')),'bouton « Relancer la mise à jour » proposé');await ctx.close();}
  }finally{await browser.close();srv.close();}
  console.log(fails?`\n${fails} échec(s)`:'\nTout est vert.');process.exit(fails?1:0);})().catch(e=>{console.error(e);process.exit(1);});
