/* Lot du 04/12/2026 : crayon d'une ligne de PP de la Situation — catégorie d'affichage (bloc) et fiche liée
   (rattacher ou créer une fiche Famille, Organisation, Lieu, Objet). Usage : node tests/pp-categorie.test.js
   — données inventées, sans navigateur. */
const path=require('path');
const {loadApp,setDocs}=require('./harness.js');
const ROOT=path.join(__dirname,'..');
let fails=0;const ok=(c,m)=>{if(c)console.log('  ✓ '+m);else{fails++;console.log('  ✗ '+m);}};
const GEN=loadApp(ROOT,['config','engine','modele']);
const ach=(id,rub,nom,prof)=>({id,date:'2026-11-30',label:`PP ${prof||'Roublard'} - 1 - ${nom} · création`,cout:0,crea:true,pp:1,key:'pp:'+(prof||'Roublard'),ppel:{id:'pp-libre',prof:prof||'Roublard',rub,nom}});
function docs(){const k=GEN.run(`newChar('rowen','Rowen','Rowen','PJ')`);k.fortune={cur:5,max:15};
  k.achats=(k.achats||[]).concat([ach('a1','T','espion des Carwent'),ach('a2','T','famille féerique noble mineure','Gentleman'),ach('a3','E','arme de jet et arme de poing','Aventurier'),
    ach('a4','E','petit appartement parisien','Gentleman'),ach('a5','C','acteur has been'),ach('a6','A','courtisane')]);k.achats[k.achats.length-1].ppel.opt='p';
  k.ppLk={a4:'f-lieu1'};
  const now='2026-11-30T00:00:00Z',fi=(id,genre,nom,x)=>({id,genre,nom,type:'',parent:'',vis:'rev',eye:{desc:true,sait:true},desc:'',sait:[],cree:now,modif:now,...(x||{})});
  return {'meta/schema':{v:2},'players/lorenzo':{id:'lorenzo',nom:'Lorenzo',role:'MJ',persos:[]},'players/gerard':{id:'gerard',nom:'Gérard',role:'Gestion',persos:[]},
    'players/anne':{id:'anne',nom:'Anne',role:'Joueur',persos:['rowen']},'chars/rowen':k,'gains/all':{events:[]},
    'fiches/f-lieu1':fi('f-lieu1','lieu','Appartement de Rowen'),'fiches/f-carw':fi('f-carw','famille','Carwent'),'fiches/f-org1':fi('f-org1','org','Espions des Carwent'),
    'fiches/f-prep':fi('f-prep','org','Organisation préparée',{vis:'prep'})};}
const app=loadApp(ROOT,['config','engine','modele','migrations','core','vues','univers','fiches','chronique','planning','parametres','donnees','identite']),r=c=>app.run(c);
r(`var objCatRem=id=>id==='rem';`);setDocs(app,docs());r(`S.fiches={};for(const k in __docs)if(k.startsWith('fiches/'))S.fiches[k.slice(7)]=JSON.parse(JSON.stringify(__docs[k]));`);r(`ME='anne';S.visit=false;S.sel='rowen';`);try{r(`toast=()=>{}`);}catch(e){}r(`window.scrollTo=()=>{}`);
const C=()=>'S.chars.rowen',sit=()=>r(`viewSituation(S.chars.rowen)`);
const blk=(id)=>{const h=sit(),i=h.indexOf(`data-blk="${id}"`)>=0?h.indexOf(`data-blk="${id}"`):h.indexOf(id);return h;};
const lines=k=>r(`ppSitLines(S.chars.rowen,'${k}').join('')`);
const openAb=aid=>{r(`S.dlg=null;pfAct('ppAb',{id:'rowen',a:'${aid}'},null);`);return r(`ppAbSheet(S.dlg)`);};
const sel=(k,v)=>r(`ppAbSel(S.dlg,'${k}','${v}')`);
const save=()=>r(`pfAct('ppLineSave',{},S.dlg)`);

console.log('1. Catégories par défaut (rien ne bouge)');
ok(/espion des Carwent/.test(lines('titres'))&&/famille féerique/.test(lines('titres')),'rubrique T → Titres');
ok(/courtisane/.test(lines('act'))&&/principale/.test(lines('act')),'rubrique A → Activités (« · principale »)');
ok(/arme de jet/.test(lines('poss'))&&!/arme de jet/.test(lines('possN')),'équipement → Possessions courantes');
ok(/Appartement de Rowen/.test(lines('lieux'))&&/propriétaire/.test(lines('lieux')),'logement relié → Résidence et lieux « · propriétaire »');
ok(!/acteur has been/.test(['act','titres','familles','orgs','lieux','possN','poss'].map(lines).join('')),'contact : dans aucun bloc de la Situation');

console.log('2. Fenêtre du crayon');
let h=openAb('a1');
ok(/data-ppl="sit"/.test(h)&&/Organisations/.test(h)&&/Possessions notables/.test(h)&&/value="titres" selected/.test(h),'Catégorie : 7 blocs, catégorie actuelle sélectionnée (Titres)');
ok(!/data-ppl="fk"/.test(h),'Titres : pas de fiche');
h=openAb('a5');ok(!/data-ppl="sit"/.test(h),'contact : pas de choix de catégorie');
h=openAb('a4');ok(/value="lieux" selected/.test(h)&&/value="f-lieu1" selected/.test(h)&&/Ouvrir la fiche/.test(h),'logement : Résidence et lieux, fiche liée sélectionnée, lien « Ouvrir la fiche »');

console.log('3. Titres → Organisations, fiche existante');
openAb('a1');sel('sit','orgs');h=r(`ppAbSheet(S.dlg)`);
ok(/Fiche \(organisation\)/.test(h)&&/Espions des Carwent/.test(h)&&!/Organisation préparée/.test(h)&&/\+ Créer une fiche organisation/.test(h),'Fiche (organisation) : fiches visibles + « Créer »');
sel('fk','f-org1');save();
ok(r(`S.chars.rowen.achats.find(a=>a.id==='a1').ppel.sit`)==='orgs'&&r(`S.chars.rowen.ppLk.a1`)==='f-org1','enregistré : sit = orgs, ppLk');
ok(!/Espions des Carwent|espion des Carwent/.test(lines('titres'))&&/Espions des Carwent/.test(lines('orgs')),'la ligne quitte Titres pour Organisations, au nom de la fiche');
ok(/Espions des Carwent/.test(sit()),'affichée dans la Situation');
ok(r(`ogMembers(S.fiches['f-org1']).some(m=>m.c&&m.c.id==='rowen')`),'Rowen membre de l\'organisation (calculé)');

console.log('4. Familles + création de fiche');
r(`S.nav=S.nav||[];`);openAb('a2');sel('sit','familles');sel('prec','Famille Catsith');r(`S.dlg.prec='Famille Catsith'`);sel('fk','__new');save();
const fid=r(`S.chars.rowen.ppLk.a2`),F=r(`JSON.stringify(S.fiches[S.chars.rowen.ppLk.a2]||null)`);
ok(fid&&JSON.parse(F).genre==='famille'&&JSON.parse(F).nom==='Famille Catsith'&&JSON.parse(F).vis==='rev','fiche Famille créée, révélée, au nom affiché');
ok(r(`S.chars.rowen.achats.find(a=>a.id==='a2').ppel.sit`)==='familles'&&/Famille Catsith/.test(lines('familles')),'ligne dans Familles');
ok(r(`faMembers(S.fiches['${fid}']).some(m=>m.c&&m.c.id==='rowen')`),'Rowen membre de la famille (calculé)');
ok(r(`S.fi`)===fid,'fiche ouverte ensuite');

console.log('5. Objet : création en Possessions notables, puis changement de catégorie');
openAb('a3');sel('sit','possN');sel('fk','__new');save();
const oid=r(`S.chars.rowen.ppLk.a3`),O=JSON.parse(r(`JSON.stringify(S.fiches['${oid}'])`));
ok(O.genre==='objet'&&O.cat==='rem'&&(O.det||[]).some(y=>y.id==='rowen'),'objet créé : Remarquable, Rowen détenteur');
ok(/arme de jet/.test(lines('possN'))&&!/arme de jet/.test(lines('poss')),'ligne dans Possessions notables');
ok(r(`S.chars.rowen.achats.find(a=>a.id==='a3').ppel.sit`)===undefined,'catégorie égale à celle par défaut (objet Remarquable) : rien d\'enregistré');
ok(!r(`situObjRows(S.chars.rowen,true).join('')`).includes(oid),'pas de doublon par l\'objet détenu');
openAb('a3');sel('sit','act');ok(r(`S.dlg.fk`)==='','catégorie sans fiche : fiche retirée du choix');save();
ok(!r(`S.chars.rowen.ppLk.a3`)&&!(r(`JSON.stringify(S.fiches['${oid}'].det||[])`).includes('rowen')),'détaché : lien et détenteur retirés');
ok(/arme de jet/.test(lines('act'))&&!/arme de jet/.test(lines('possN')),'ligne dans Activités');
openAb('a3');sel('sit','poss');save();ok(r(`S.chars.rowen.achats.find(a=>a.id==='a3').ppel.sit`)===undefined&&/arme de jet/.test(lines('poss')),'retour à la catégorie par défaut : sit effacé');

console.log('6. Logement détaché');
openAb('a4');sel('fk','');save();ok(!r(`S.chars.rowen.ppLk.a4`)&&r(`S.chars.rowen.achats.find(a=>a.id==='a4').ppel.sit`)==='lieux'&&/petit appartement/.test(lines('lieux')),'fiche détachée : reste en Résidence et lieux (catégorie gardée)');

console.log('7. Droits');
r(`ME='anne';S.visit=true;S.dlg=null;`);r(`pfAct('ppAb',{id:'rowen',a:'a1'},null)`);ok(!r(`S.dlg`),'Visiteur : pas de fenêtre');
for(const who of ['lorenzo','gerard']){r(`ME='${who}';S.visit=false;S.dlg=null;`);openAb('a6');ok(r(`!!S.dlg`)&&/data-ppl="sit"/.test(r(`ppAbSheet(S.dlg)`)),`${who} : fenêtre avec catégorie`);}

console.log(fails?`\n${fails} échec(s)`:'\nTout est vert');process.exit(fails?1:0);
