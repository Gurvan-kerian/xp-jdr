/* Rang d'héritage calculé (20/12/2026) ; vignette du choix définitif sur l'onglet Féerie (20/12, v=20261220b), vignettes des pouvoirs et du choix sur la fiche de race (v=20261220c) : règle des étoiles, plafond sur le rang disponible, dépenses par tous les joueurs, 3 derniers événements, historique et annulation. Usage : node tests/heritage.test.js — données inventées. */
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
  'players/anne':{id:'anne',nom:'Anne',role:'Joueur',persos:['kerian']},
  'chars/kerian':{...ch('kerian','Kerian'),capx:{nom:'Sens décuplé',v:'vision'}},
  'meta/capacites':{byId:{'cap-sens':{id:'cap-sens',nom:'Sens décuplé',rev:true,var:[{id:'v-vue',nom:'vision',fx:[]}]}}},
  'meta/races':{byId:{elfes:{sing:'Elfe',plur:'Elfes',car:{},cap:[],choix:[['acc','Agilité'],['cap','cap-sens','v-vue']],traits:[],eye:{fiche:true,cap:true,pw:[true,true,true,true,true,true,true,true]},pw:{m:['pw-a'],d:[],p:'',l:''}}}},
  'meta/pouvoirs':{byId:{'pw-a':{id:'pw-a',nom:'Coup d\'œil',rev:true}}},'meta/creatures':{list:[{id:'elfes',nom:'Elfes',fam:'trad'}]},
  'meta/calendrier':{date:{a:1900,m:5,j:10}},
  'meta/heritage':{score:'6',delta:0,deps:[{id:'hd-ant',q:7,at:12,lab:'Dépenses antérieures',ant:true}]},
  'gains/all':{events:[]}};
for(let i=1;i<=12;i++){DOCS['fiches/f-s'+i]=fi('f-s'+i,'Scénario '+i,{n:i});DOCS['gains/all'].events.push({id:'g'+i,session:true,type:'Scénario',titre:'',date:'2026-'+String(i).padStart(2,'0')+'-01',evt:'f-s'+i,entries:[]});}
DOCS['gains/all'].events.push({id:'g12b',session:true,type:'Scénario',titre:'Partie 2',date:'2026-12-10',evt:'f-s12',entries:[]});
DOCS['fiches/f-i1']=fi('f-i1','Poudre aux yeux',{type:'Interscénario',n:23});DOCS['gains/all'].events.push({id:'gi1',session:true,type:'Interscénario',titre:'',date:'2026-12-05',evt:'f-i1',entries:[]});
DOCS['fiches/f-v1']=fi('f-v1','Une si grande famille',{type:'Vie du fief',n:3});DOCS['gains/all'].events.push({id:'gv1',session:true,type:'Vie du fief',titre:'',date:'2026-12-08',evt:'f-v1',entries:[]});
DOCS['fiches/f-h']=fi('f-h','Zzz préparé',{type:'Interscénario',n:24,vis:'prep'});DOCS['gains/all'].events.push({id:'gh',session:true,type:'Interscénario',titre:'',date:'2026-12-15',evt:'f-h',entries:[]});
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
    if(fn==='xp_img_get'){BIG.n++;return J(route,BIGPIX);}
    if(/^xp_img/.test(fn))return J(route,null);
    return route.fulfill({status:404,body:'absent'});}};}
async function open(browser,base,db,me,vp,hash){const ctx=await browser.newContext({viewport:vp||{width:420,height:900}});const page=await ctx.newPage();const errs=[];
  page.on('pageerror',e=>errs.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|service ?worker/i.test(m.text()))errs.push(m.text());});
  await page.route('**/rest/v1/rpc/**',r=>db.handle(r));await page.route('**/functions/v1/notify',r=>{NOTIF.push(JSON.parse(r.request().postData()||'{}'));r.fulfill({status:200,contentType:'application/json',body:'{"sent":0}'});});await page.route(/fonts\.(googleapis|gstatic)/,r=>r.fulfill({status:200,body:''}));
  await page.addInitScript(([me])=>{localStorage.setItem('xp.code','test');localStorage.setItem('xp.me',me);},[me]);
  await page.goto(base+'/index.html'+(hash||''));await page.waitForFunction(()=>typeof S!=='undefined'&&S.schemaReady&&S.playersReady&&S.racesReady,null,{timeout:60000});await page.waitForTimeout(400);
  await page.evaluate(()=>{S.fichesReady=true;S.id&&(S.id.state='ok');S.view='team';render();});
  return {page,errs,ctx};}
const wait=(page,n)=>page.waitForTimeout(n||250);
const txt=page=>page.evaluate(()=>document.getElementById('app').innerText);
const sheet=page=>page.evaluate(()=>{const r=document.getElementById('sheetRoot');return r?r.innerText:'';});
const gest=(page,fid)=>page.evaluate(fid=>{S.fiTab='gest';navGo({t:'fiche',id:fid});S._force=true;render();return document.getElementById('app').innerText;},fid);
const fill=async(page,sel,v)=>{await page.fill(sel,String(v));await page.dispatchEvent(sel,'input');};




(async()=>{
  console.log('Calcul (herCalc)');
  const C=(n,d,b,m)=>GEN.run(`herCalc(${n},${JSON.stringify(d)},${b},${m})`);
  {const r=C(12,[{q:7,at:12}],5,15);ok(r.rang===6&&r.earned===8&&r.spent===7&&r.lost===0,'12 étoiles, 7 dépensés : rang 6 (5 + 8 − 7)');ok(r.st.length===13&&r.st[12]==='g'&&r.st[11]==='n'&&r.st[10]==='g','étoiles jouées + la prochaine (13ᵉ : +1 ; 12ᵉ : sans effet ; 11ᵉ : +1)');}
  {const r=C(18,[],5,15);ok(r.rang===15&&r.lost===1&&r.st[17]==='c'&&r.st[14]==='g','sans dépense : rang 15 à la 15ᵉ étoile, 18ᵉ perdue');}
  {const r=C(18,[{q:7,at:12}],5,15);ok(r.rang===9&&r.lost===0&&r.st[17]==='g','7 dépensés à la 12ᵉ : 18ᵉ étoile compte (rang 9)');}
  {const r=C(31,[],5,15);ok(r.st[29]==='c'&&r.st.length===32&&r.st[30]==='n','au-delà de 30 étoiles : pas de plafond d\'affichage');}
  {const r=C(5,[{q:3,at:2}],5,15);ok(r.rang===7,'dépense au milieu : retirée au moment voulu');}
  {const r=C(3,[{q:20,at:3}],5,15);ok(r.rang===0,'jamais sous 0');}
  {const g=[1,2,3,4,5,7,9,11,13,15,18,21,24,27,30];ok(g.every(i=>GEN.run(`herGain(${i})`))&&[6,8,10,12,14,16,17,19,20].every(i=>!GEN.run(`herGain(${i})`)),'étoiles qui rapportent : 1-5, 7…15 une sur 2, 18… une sur 3');}
  const srv=await serve(),base='http://127.0.0.1:'+srv.address().port;
  let browser;try{browser=await chromium.launch();}catch(e){browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});}
  const clk=(p,sel)=>p.evaluate(sel=>{const b=document.querySelector(sel);if(!b)throw new Error('absent : '+sel);b.click();},sel);
  try{
    const db=fakeDb(JSON.parse(JSON.stringify(DOCS)));
    for(const [me,lab] of [['anne','Joueur'],['lorenzo','MJ'],['gaston','Gestion']]){
      console.log(lab);const {page,errs,ctx}=await open(browser,base,db,me,{width:420,height:900});
      const t=await txt(page);
      if(me==='anne'){const fe=await page.evaluate(PIX=>{S.ptr=S.ptr||{};S.ptr[illId('cap','cap-sens')]=PIX;window.__PIX=PIX;S.ptr[illId('pw','pw-a')]=PIX;S.view='sheet';S.sel='kerian';S.shTab='feer';S.dlg=null;S._force=true;render();const b=[...document.querySelectorAll('#app .fi')].find(x=>/Choix définitif/.test(x.textContent));const r=b?{img:!!b.querySelector('img.illt'),t:b.textContent}:null;S.view='team';S._force=true;render();return r;},PIX);
        ok(fe&&fe.img&&/Sens décuplé \(vision\)/.test(fe.t),'choix définitif : vignette et précision');
        const rc=await page.evaluate(()=>{S.view='univers';S.uni='creatures';S.rf=rfDraft('elfes');const out=[];for(const b of [...document.querySelectorAll('x')]);for(const t of ['nat','pw','cap','pouv','fiche','info','por']){S.rfTab=t;S._force=true;render();const c=[...document.querySelectorAll('#app .rchip')];if(c.length){out.push(...c.map(x=>({img:!!x.querySelector('img.illt'),t:x.textContent})));const p=[...document.querySelectorAll('#app .rslot')].find(x=>/Coup d'œil/.test(x.textContent));window.__pwImg=!!(p&&p.querySelector('img.illt'));break;}}S.rf=null;S.view='team';S._force=true;render();return out;});
        ok(rc.length===2&&rc.find(x=>/Sens décuplé \(vision\)/.test(x.t)&&x.img),'fiche de race : vignette sur l\'option du choix définitif');
        ok(await page.evaluate(()=>window.__pwImg),'fiche de race : vignette des pouvoirs');}
      if(me==='anne'){ok(/Rang d'héritage 6/.test(t)&&/★ 12(?!\s*\/)/.test(t),'ligne : rang calculé 6 et ★ 12 sans « / 30 »');}
      await clk(page,'[data-act="herOpen"]');await wait(page);
      let s=await sheet(page);
      const st=await page.evaluate(()=>[...document.querySelectorAll('.hrst .hrs')].map(x=>x.className.replace('hrs ','')));
      if(me==='anne'){
        ok(st.length===13&&st[0]==='g on'&&st[11]==='n on'&&st[12]==='g','13 étoiles : dorées jouées, grise jouée, dorée en contour pour la prochaine');
        ok(/Départ 5 \+ 8 gagnés − 7 dépensés/.test(s),'détail du calcul');
        const opts=await page.evaluate(()=>[...document.querySelectorAll('#herEv option')].map(o=>o.textContent));
        ok(opts.length===4&&/Scénario 12 · Scénario 12/.test(opts[1])&&/Vie du fief 003/.test(opts[2])&&/Interscénario 023/.test(opts[3])&&!opts.some(o=>/préparé/.test(o)),'3 derniers événements visibles, du plus récent (préparé absent)');
        await clk(page,'[data-act="herDep"]');await wait(page);s=await sheet(page);ok(/Choisis l'événement/.test(s),'événement obligatoire');
        await page.fill('#herQ','9');await page.selectOption('#herEv','f-v1');await clk(page,'[data-act="herDep"]');await wait(page);s=await sheet(page);ok(/n'a que 6 points/.test(s),'pas plus que le rang');
        await page.fill('#herQ','2');await page.selectOption('#herEv','f-v1');await clk(page,'[data-act="herDep"]');await wait(page);
        const h=db.get('meta/heritage');ok(h.deps.length===2&&h.deps[1].q===2&&h.deps[1].at===12&&h.deps[1].evt==='f-v1'&&h.deps[1].par==='anne','dépense enregistrée (points, étoiles, événement, compte)');
        s=await sheet(page);ok(/^\s*4\s*$/m.test(s)||/\b4\s*\n?\s*sur 15/.test(s),'rang 4 après la dépense');
        await page.evaluate(()=>{document.querySelector('.hrh').open=true;});s=await sheet(page);
        ok(/9 points dépensés · historique/.test(s)&&/−2 · Vie du fief 003 · Une si grande famille/.test(s)&&/−7 · Dépenses antérieures/.test(s),'historique : points et événement');
        ok(await page.evaluate(()=>document.querySelectorAll('[data-act="herUndo"]').length)===1,'Annuler sur la dernière dépense seulement');
        await clk(page,'[data-act="herUndo"]');await wait(page);ok(db.get('meta/heritage').deps.length===1,'annulation');
        await page.evaluate(()=>{S.dlg=null;render();});
        const tv=await page.evaluate(()=>{asSet('visit');S._force=true;render();const b=document.querySelector('[data-act="herOpen"]');if(!b)return 'pas de ligne '+S.view+' '+S.visit;b.click();const r=document.getElementById('sheetRoot');return (r?r.textContent:'')+' | visit='+S.visit+' dlg='+JSON.stringify(S.dlg);});
        ok(!/Dépenser/.test(tv)&&/sur 15/.test(tv),'Visiteur : lecture seule');
      }
      if(me==='lorenzo'){const opts=await page.evaluate(()=>[...document.querySelectorAll('#herEv option')].map(o=>o.textContent));ok(/préparé/.test(opts[1]),'MJ : événement préparé proposé');
        const r=await page.evaluate(()=>{const v=paramActive();return [v.herBase,v.herMax];});ok(r[0]===5&&r[1]===15,'réglages par défaut 5 et 15');
        const pt=await page.evaluate(()=>{S.dlg=null;S.view='params';S.ptab='couts';S._force=true;render();return document.getElementById('app').textContent;});ok(/Rang d'héritage/.test(pt),'Paramètres › Coûts et gains : bloc Rang d\'héritage');
        const rt=await page.evaluate(()=>JSON.stringify(rgData()));ok(/une sur 3/.test(rt)&&!/30 au maximum/.test(rt),'Règles : nouvelle règle');}
      if(me==='gaston'){ok(/Dépenser/.test(s),'gestion : peut dépenser');}
      ok(!errs.length,'aucune erreur'+(errs.length?' : '+errs.join(' | '):''));await ctx.close();
    }
  }catch(e){fails++;console.log('  ✗ exception : '+e.message);}
  await browser.close();srv.close();console.log(fails?`\n${fails} échec(s)`:'\nTout est vert');process.exit(fails?1:0);
})();
