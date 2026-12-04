/* Correctif du 04/12/2026 : Situation › Activités, « + Activité » libre (sans PP),
   principale / secondaire / sans précision, bonus de Fortune compté.
   Usage : node tests/activite-libre.test.js — données inventées, sans navigateur. */
const path=require('path');
const {loadApp,setDocs}=require('./harness.js');
const ROOT=path.join(__dirname,'..');
let fails=0;const ok=(c,m)=>{if(c)console.log('  ✓ '+m);else{fails++;console.log('  ✗ '+m);}};
const GEN=loadApp(ROOT,['config','engine','modele']);
function docs(){const k=GEN.run(`newChar('rowen','Rowen','Rowen','PJ')`);k.fortune={cur:5,max:15};
  return {'meta/schema':{v:2},'players/lorenzo':{id:'lorenzo',nom:'Lorenzo',role:'MJ',persos:[]},'players/gerard':{id:'gerard',nom:'Gérard',role:'Gestion',persos:[]},
    'players/anne':{id:'anne',nom:'Anne',role:'Joueur',persos:['rowen']},'chars/rowen':k,'gains/all':{events:[]}};}
const app=loadApp(ROOT,['config','engine','modele','migrations','core','vues','univers','fiches','chronique','planning','parametres','donnees','identite']),r=c=>app.run(c);
setDocs(app,docs());r(`ME='anne';S.visit=false;S.sel='rowen';`);try{r(`toast=()=>{}`);}catch(e){}
const act=(a,d)=>r(`shCharAct(${JSON.stringify(a)},${JSON.stringify(d||{})})`);
const F=()=>r(`S.chars.rowen.fortune.cur`),acts=()=>r(`JSON.stringify((S.chars.rowen.situ||{}).acts||[])`);
const sit=()=>r(`viewSituation(S.chars.rowen)`);

console.log('1. Bloc vide et fenêtre');
let h=sit();ok(/data-act="situEd" data-k="acts"/.test(h),'bloc Activités vide : « Activités » dans la ligne « Ajouter : … »');
act('situEd',{k:'acts'});h=r(`shDlgSheet(S.dlg)`);
ok(/Ajouter : activité/.test(h)&&/Principale/.test(h)&&/Secondaire/.test(h)&&/Sans précision/.test(h)&&/data-dk="fort"/.test(h)&&/data-dk="note"/.test(h),'fenêtre : nom, Principale / Secondaire / Sans précision, bonus de Fortune, note');

console.log('2. Ajout sans précision, sans bonus');
r(`Object.assign(S.dlg.f,{nom:'directeur de théâtre',opt:'',fort:''});`);act('situSave');
ok(F()===5&&JSON.parse(acts()).length===1&&!JSON.parse(acts())[0].fort,'enregistré, Fortune inchangée (5)');
h=sit();ok(/directeur de théâtre/.test(h)&&/\+ Activité/.test(h)&&!/Fortune \+/.test(h),'ligne affichée, bouton « + Activité », pas de ligne Fortune');

console.log('3. Ajout avec bonus (compté)');
act('situEd',{k:'acts'});r(`Object.assign(S.dlg.f,{nom:'mécène',opt:'s',fort:'2',note:'cadeau du Duc'});`);act('situSave');
let L=JSON.parse(acts());const id=L[1].id;
ok(F()===7&&L[1].fort===2&&L[1].fd===2&&L[1].opt==='s','bonus 2 ajouté : Fortune 5 → 7');
h=sit();ok(/mécène/.test(h)&&/secondaire/.test(h)&&/Fortune \+2/.test(h)&&/cadeau du Duc/.test(h),'ligne : « · secondaire », « Fortune +2 », note');
act('situEd',{k:'acts',i:id});r(`S.dlg.f.fort='3';`);act('situSave');ok(F()===8,'bonus modifié 2 → 3 : Fortune 7 → 8');
act('situEd',{k:'acts',i:id});act('situEnd');ok(F()===5&&!!JSON.parse(acts())[1].fin,'Terminer : bonus retiré (8 → 5), ligne gardée terminée');
ok(/jusqu|terminé/.test(sit()),'ligne terminée grisée');
act('situEd',{k:'acts',i:id});act('situUnend');ok(F()===8,'Reprendre : bonus remis (5 → 8)');
act('situEd',{k:'acts',i:id});act('situDel');act('situDel');ok(F()===5&&JSON.parse(acts()).length===1,'Retirer (confirmé) : ligne effacée, bonus retiré (8 → 5)');

console.log('4. Plafond de la Fortune');
r(`S.chars.rowen.fortune={cur:14,max:15};`);act('situEd',{k:'acts'});r(`Object.assign(S.dlg.f,{nom:'rentier',opt:'p',fort:'4'});`);act('situSave');
L=JSON.parse(acts());ok(F()===15&&L[1].fd===1,'bonus borné au maximum : seul l\'écart appliqué est retenu (fd 1)');
act('situEd',{k:'acts',i:L[1].id});act('situDel');act('situDel');ok(F()===14,'retrait : seul l\'écart appliqué est retiré (15 → 14)');
act('situEd',{k:'acts'});r(`Object.assign(S.dlg.f,{nom:'x',fort:'-2'});`);act('situSave');ok(/nombre entier positif/.test(r(`S.dlg&&S.dlg.err||''`)),'bonus négatif refusé');r(`S.dlg=null`);

console.log('5. Droits');
for(const [who,vis,exp] of [['lorenzo',false,true],['gerard',false,true],['anne',false,true],['anne',true,false]]){
  r(`ME='${who}';S.visit=${vis};S.dlg=null;`);const n0=JSON.parse(acts()).length;act('situEd',{k:'acts'});
  if(r(`!!S.dlg`)){r(`Object.assign(S.dlg.f,{nom:'essai ${who}'});`);act('situSave');}
  ok((JSON.parse(acts()).length===n0+1)===exp,`${who}${vis?' (Visiteur)':''} : ${exp?'peut ajouter':'ne peut pas ajouter'}`);}
r(`ME='anne';S.visit=true;`);ok(!/\+ Activité/.test(sit()),'Visiteur : pas de bouton « + Activité »');

console.log(fails?`\n${fails} échec(s)`:'\nTout est vert');process.exit(fails?1:0);
