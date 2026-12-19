/* Règles (19/12/2026) : raccourci de l'en-tête, blocs dans l'ordre choisi, pages du livre rangées dans leurs blocs, texte libre à sous-titres, images reliées à une ou plusieurs lignes, nouveau bloc, droits. Usage : node tests/regles-blocs.test.js — données inventées. SHOTS=dossier pour des captures. */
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




const GIF='data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==';
const rg=(id,nom,o)=>({id,genre:'regle',nom,ord:1,imgs:['1','2','3'],kanka:'',vis:'rev',par:'lorenzo',cree:now,...o});
Object.assign(DOCS,{'fiches/rgm':rg('rgm','Manœuvres de combat',{bloc:'rg-m',lien:{'1':['s:manœuvres de tir'],'3':['s:manœuvres de tir','s:melee']}}),
  'fiches/rgp':rg('rgp','Tableaux de Points de Personnage',{bloc:'rg-pf'}),'fiches/rgx':rg('rgx','Page sans bloc',{imgs:['1']}),
  'meta/regles':{txt:{'rg-m':'Avant-propos.\n## Manœuvres de tir\nViser, tirer.\n## Mêlée\nFrapper.'}}});
for(const f of ['rgm','rgp'])for(const u of ['1','2','3'])DOCS['portraits/ill-rg-'+f+'-'+u]={img:GIF,t:1};DOCS['portraits/ill-rg-rgx-1']={img:GIF,t:1};

(async()=>{
  const srv=await serve(),base='http://127.0.0.1:'+srv.address().port;
  let browser;try{browser=await chromium.launch();}catch(e){browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});}
  const shot=async(p,n,full)=>{if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,n+'.png'),fullPage:!!full});};
  const go=(p,js)=>p.evaluate(js=>{(0,eval)(js);S._force=true;render();return document.getElementById('app').innerText;},js);
  const clk=(p,sel)=>p.evaluate(sel=>{const b=document.querySelector(sel);if(!b)throw new Error('absent : '+sel);b.click();},sel);
  const sec=(p,k)=>p.evaluate(k=>{const e=document.getElementById('sec-'+k);return e?e.innerText:'';},k);
  const ALL="S.shFold={'rg-m':false,'rg-cs':false,'rg-pf':false,'rg-l':false};S.view='rules';S.rgNote=null;";
  try{
    for(const [me,vp,lab] of [['lorenzo',{width:390,height:844},'MJ téléphone'],['anne',{width:390,height:844},'joueur téléphone'],['lorenzo',{width:1280,height:900},'MJ ordinateur']]){
      console.log(lab);const db=fakeDb(JSON.parse(JSON.stringify(DOCS)));const {page,errs,ctx}=await open(browser,base,db,me,vp);const MJ=me==='lorenzo';
      await page.waitForFunction(()=>S.ptr&&S.ptr['ill-rg-rgm-1'],null,{timeout:20000}).catch(()=>{});
      /* raccourci */
      ok(await page.evaluate(()=>{const s=document.getElementById('srBtn'),r=document.getElementById('rgBtn'),m=document.getElementById('meBtn');return !!r&&s.nextElementSibling===r&&r.nextElementSibling===m&&!r.hidden;}),'en-tête : bouton Règles entre la recherche et l\'initiale');
      await clk(page,'#rgBtn');await wait(page);ok(await page.evaluate(()=>S.view==='rules'&&document.getElementById('rgBtn').classList.contains('on')&&document.getElementById('rgBtn').getAttribute('aria-current')==='page'),'raccourci : ouvre les Règles, bouton allumé');
      ok(await page.evaluate(()=>[...document.querySelectorAll('#app .rgmain > div[id^=sec-]')].map(d=>d.id).join()==='sec-rg-m,sec-rg-cs,sec-rg-pf,sec-rg-f,sec-rg-b,sec-rg-c,sec-rg-r,sec-rg-l'),'blocs dans l\'ordre, « Pages à ranger » en dernier');
      let T=await page.evaluate(()=>document.getElementById('app').innerText);
      ok(/Barèmes de progression/.test(T)&&await page.evaluate(()=>!document.getElementById('sec-rg-p'))&&/1 page du livre/.test(await sec(page,'rg-m')),'Barèmes de progression ; nombre de pages dans le résumé');await shot(page,me+vp.width+'-regles');
      await go(page,"S.shFold={'rg-b':false};");ok(/PP gagnés/.test(await sec(page,'rg-b'))&&/Titre de profil/.test(await sec(page,'rg-b')),'lignes des PP dans Barèmes de progression');
      await go(page,ALL);T=await sec(page,'rg-m');
      ok(/Avant-propos/.test(T)&&/Manœuvres de tir/.test(T)&&/Viser, tirer/.test(T)&&/Manœuvres de combat/.test(T)&&/3 images/.test(T),'Manœuvres de combat : texte à sous-titres et sa page');
      ok(await page.evaluate(()=>{const b=[...document.querySelectorAll('#sec-rg-m .rglb')].map(x=>x.dataset.l+'='+x.innerText.trim());return b.join('|')==='s:manœuvres de tir=Pages du livre · 2 ›|s:melee=Page du livre ›';}),'sous-titres : boutons selon les images reliées (une image sur deux lignes)');
      await clk(page,'#sec-rg-m .rglb[data-l="s:manœuvres de tir"]');await wait(page);ok(await page.evaluate(()=>!!FI_VW&&FI_VW.nav&&FI_VW.nav.L.map(x=>x.k).join()==='ill-rg-rgm-1,ill-rg-rgm-3'),'bouton : visionneuse sur les images reliées');await page.evaluate(()=>fiViewerClose());
      T=await sec(page,'rg-l');ok(/Page sans bloc/.test(T),'page sans bloc : dans « Pages à ranger »');
      ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'pas de débordement');await shot(page,me+vp.width+'-blocs',true);
      ok(MJ===await page.evaluate(()=>!!document.querySelector('#sec-rg-m [data-act="rgTxtEd"]')&&!!document.querySelector('#sec-rg-cs [data-act="rgNoteEd"][data-b="rg-cs"]')),MJ?'MJ : crayon du texte et « + Page du livre »':'joueur : ni crayon ni « + Page du livre »');
      if(MJ){
        /* relier une image à une ligne calculée (profil) */
        await clk(page,'#sec-rg-pf [data-act="rgOpen"]');await wait(page);ok(/Profils et points de personnage/.test(await page.evaluate(()=>document.querySelector('.crumb').innerText)),'page : fil d\'Ariane vers son bloc');
        await clk(page,'[data-act="rgNoteEd"][data-id="rgp"]');await wait(page);
        const lk=await page.evaluate(()=>rgLinesOf('rg-pf')[0].lk);
        ok(await page.evaluate(()=>document.querySelectorAll('.rglk').length===3&&document.querySelector('.rglk [data-l=""]').getAttribute('aria-pressed')==='true'),'fenêtre : une ligne par image, « Toute la page » par défaut');
        await clk(page,`.rglk [data-u="1"][data-l="${lk}"]`);await wait(page);await clk(page,`.rglk [data-u="2"][data-l="${lk}"]`);await wait(page);
        ok(await page.evaluate(()=>document.querySelector('.rglk [data-u="1"][data-l=""]').getAttribute('aria-pressed')==='false'),'ligne choisie : « Toute la page » décoché');await shot(page,me+vp.width+'-fenetre');
        await clk(page,'[data-act="rgNoteSave"]');await wait(page,400);ok(JSON.stringify(db.get('fiches/rgp').lien)===JSON.stringify({'1':[lk],'2':[lk]})&&db.get('fiches/rgp').bloc==='rg-pf','liens enregistrés');
        await go(page,ALL);ok(await page.evaluate(lk=>{const b=document.querySelector(`#sec-rg-pf .rglb[data-l="${lk}"]`);return !!b&&/Pages du livre · 2/.test(b.innerText);},lk),'ligne du profil : bouton des 2 images');
        /* renommer un sous-titre : les images restent reliées */
        await clk(page,'#sec-rg-m [data-act="rgTxtEd"]');await wait(page);await page.evaluate(()=>{document.getElementById('fiEd').innerText='Avant-propos.\n## Tir\nViser, tirer.\n## Mêlée\nFrapper.';});
        await clk(page,'[data-act="rgTxtSave"]');await wait(page,400);ok(db.get('meta/regles').txt['rg-m'].includes('## Tir')&&JSON.stringify(db.get('fiches/rgm').lien)===JSON.stringify({'1':['s:tir'],'3':['s:tir','s:melee']}),'sous-titre renommé : liens suivis');
        /* nouvelle page dans un nouveau bloc */
        await go(page,ALL);await clk(page,'#sec-rg-cs [data-act="rgNoteEd"]');await wait(page);ok(await page.evaluate(()=>S.dlg.bloc==='rg-cs'),'« + Page du livre » : bloc prérempli');
        await page.fill('#rgNm','Grimoire');await page.selectOption('#rgBl','__new');await wait(page);await page.fill('#rgNb','Magie');await clk(page,'[data-act="rgNoteSave"]');await wait(page,400);
        const R=db.get('meta/regles'),nb=(R.blocs||[])[0],pg=db.rows.find(r=>r.coll==='fiches'&&r.data.nom==='Grimoire');
        ok(nb&&nb.t==='Magie'&&pg&&pg.data.bloc===nb.k,'nouveau bloc créé, page rangée dedans');
        await go(page,"S.view='rules';S.rgNote=null;");ok(await page.evaluate(k=>{const L=[...document.querySelectorAll('#app .rgmain > div[id^=sec-]')].map(d=>d.id);return L.indexOf('sec-'+k)===7;},nb.k),'nouveau bloc après les 7 blocs');
        /* supprimer un bloc ajouté : impossible tant qu'il a des pages */
        await go(page,`S.shFold={'${nb.k}':false};`);await clk(page,`#sec-${nb.k} [data-act="rgTxtEd"]`);await wait(page);ok(/range d'abord/.test(await sheet(page)),'bloc ajouté : suppression bloquée tant qu\'il a des pages');await clk(page,'[data-act="closeSheet"]');
        /* recherche */
        ok(await page.evaluate(()=>srRun('frapper').T.some(x=>/Règles/.test(x.g+x.sub+x.where))||srRun('mêlée').N.some(x=>/Règles/.test(x.sub||''))),'recherche : texte des blocs');
      }
      ok(!errs.length,'aucune erreur '+errs.join(' | '));await ctx.close();}
  }finally{await browser.close();srv.close();}
  console.log(fails?fails+' échec(s)':'Tout est conforme');process.exit(fails?1:0);
})();
