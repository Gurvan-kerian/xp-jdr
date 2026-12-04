/* Correctif du 04/12/2026 : « + Autre achat » (saisie libre de PP) avec catégorie,
   activité principale / secondaire et bonus de Fortune facultatif.
   Usage : node tests/autre-achat.test.js — données inventées, sans navigateur. */
const path=require('path');
const {loadApp,setDocs}=require('./harness.js');
const ROOT=path.join(__dirname,'..');
let fails=0;const ok=(c,m)=>{if(c)console.log('  ✓ '+m);else{fails++;console.log('  ✗ '+m);}};
const GEN=loadApp(ROOT,['config','engine','modele']);
function docs(){const ch=(id,court)=>({...GEN.run(`newChar(${JSON.stringify(id)},${JSON.stringify(court)},${JSON.stringify(court)},'PJ')`)});
  const k=ch('kerian','Kerian');k.fortune={cur:5,max:15};(k.profils.find(p=>p.nom==='Gentleman')||{}).note=6;(k.profils.find(p=>p.nom==='Roublard')||{}).note=3;
  return {'meta/schema':{v:2},
    'players/lorenzo':{id:'lorenzo',nom:'Lorenzo',role:'MJ',persos:[]},
    'players/gerard':{id:'gerard',nom:'Gérard',role:'Gestion',persos:[]},
    'players/anne':{id:'anne',nom:'Anne',role:'Joueur',persos:['kerian']},
    'chars/kerian':k,'gains/all':{events:[]}};}
const app=loadApp(ROOT,['config','engine','modele','migrations','core','vues','univers','fiches','chronique','planning','parametres','donnees','identite']),r=c=>app.run(c);
setDocs(app,docs());
r(`ME='anne';S.visit=false;`);try{r(`toast=()=>{}`);}catch(e){}
const open=(prof)=>r(`S.dlg={kind:'ppBuy',cid:'kerian',prof:'${prof}'};pfAct('ppOther',{},null);S.dlg.sel`);
const note=p=>r(`(S.chars.kerian.profils.find(x=>x.nom==='${p}')||{}).note`);

console.log('1. Fenêtre');
ok(open('Gentleman')==='other','« + Autre achat » ouvre la saisie libre');
let h=r(`pfSheet(S.dlg)`);
ok(/data-ppb="orub"/.test(h)&&/Aucune \(historique seulement\)/.test(h)&&/Famille, titres et statuts/.test(h),'champ Catégorie : Aucune par défaut + 5 rubriques');
ok(!/data-ppb="ofort"/.test(h)&&!/Principale/.test(h),'sans catégorie Activités : ni choix principale / secondaire ni Fortune');
r(`S.dlg.olab='directeur d\\'une troupe d\\'acteurs';S.dlg.ocost='4';S.dlg.orub='A';pfInput({dataset:{ppb:'orub'},value:'A'},'change');`);
h=r(`pfSheet(S.dlg)`);
ok(r(`S.dlg.opt`)==='p'&&/Principale/.test(h)&&/Secondaire/.test(h)&&/data-ppb="ofort"/.test(h),'catégorie Activités : Principale (par défaut, aucune principale) / Secondaire, Bonus de Fortune');
ok(r(`ppOthOk(S.dlg)`)===true,'Acheter actif : intitulé, coût, catégorie, principale');
ok(r(`ppOthOk({olab:'x',ocost:'2',orub:'A',opt:''})`)===false,'activité sans principale / secondaire : Acheter inactif');

console.log('2. Achat sans catégorie (comportement d\'avant)');
r(`S.dlg={kind:'ppBuy',cid:'kerian',prof:'Roublard'};pfAct('ppOther',{},null);S.dlg.olab='Corde et grappin';S.dlg.ocost='1';pfAct('ppBuyOk',{},null);`);
ok(note('Roublard')===2,'PP retirés du profil');
ok(r(`(()=>{const a=S.chars.kerian.achats.slice(-1)[0];return !a.ppel&&a.label==='PP Roublard - 1 - Corde et grappin'&&a.pp===1;})()`),'ligne d\'historique seule, sans élément (pas dans la Situation)');

console.log('3. Activité principale libre avec bonus de Fortune');
r(`S.dlg={kind:'ppBuy',cid:'kerian',prof:'Gentleman'};pfAct('ppOther',{},null);Object.assign(S.dlg,{olab:'directeur d\\'une troupe d\\'acteurs',ocost:'4',orub:'A',opt:'p',ofort:'7'});pfAct('ppBuyOk',{},null);`);
ok(note('Gentleman')===2,'Gentleman 6 → 2');
ok(r(`(()=>{const a=S.chars.kerian.achats.slice(-1)[0],x=a.ppel;return x.id==='pp-libre'&&x.rub==='A'&&x.opt==='p'&&x.fort===7&&x.prof==='Gentleman'&&x.nom==='directeur d\\'une troupe d\\'acteurs'&&a.label==='PP Gentleman - 4 - directeur d\\'une troupe d\\'acteurs (principale)';})()`),'élément hors catalogue pp-libre, rubrique A, principale, Fortune 7');
ok(r(`S.chars.kerian.fortune.cur`)===7&&r(`S.chars.kerian.achats.slice(-1)[0].fortD`)===2,'Fortune ajustée comme un achat du catalogue (5 → 7, fortD 2)');
let A=r(`ppLinesOf(S.chars.kerian,'A').join('')`);
ok(/directeur d'une troupe d'acteurs|directeur d&#39;une troupe d&#39;acteurs/.test(A)&&/principale/.test(A)&&/Fortune 7/.test(A),'Situation › Activités : nom, « · principale », « Fortune 7 »');

console.log('4. Secondaire, puis nouvelle principale (remplacement)');
r(`S.dlg={kind:'ppBuy',cid:'kerian',prof:'Roublard'};pfAct('ppOther',{},null);Object.assign(S.dlg,{olab:'courtisane',ocost:'1',orub:'A'});pfInput({dataset:{ppb:'orub'},value:'A'},'change');`);
ok(r(`S.dlg.opt`)==='s','une principale existe : Secondaire proposé par défaut');
r(`S.dlg.ofort='1';pfAct('ppBuyOk',{},null);`);
ok(r(`S.chars.kerian.fortune.cur`)===8&&/Fortune \+1/.test(r(`ppLinesOf(S.chars.kerian,'A').join('')`)),'secondaire : « Fortune +1 », Fortune 7 → 8');
r(`S.dlg={kind:'ppBuy',cid:'kerian',prof:'Gentleman'};pfAct('ppOther',{},null);Object.assign(S.dlg,{olab:'mécène',ocost:'1',orub:'A',opt:'p',ofort:'5'});pfAct('ppBuyOk',{},null);`);
ok(r(`(()=>{const L=S.chars.kerian.achats.filter(a=>a.ppel&&a.ppel.rub==='A'&&a.ppel.opt==='p');return L.length===2&&!!L[0].ppel.fin&&L[0].ppel.finT==='remp'&&L[1].remp===L[0].id&&!L[1].ppel.fin;})()`),'nouvelle principale : l\'ancienne terminée (remplacée)');
ok(r(`S.chars.kerian.fortune.cur`)===6,'Fortune ajustée de l\'écart entre les deux principales (7 → 5 : 8 → 6)');
r(`(()=>{const a=S.chars.kerian.achats.slice(-1)[0];const o=cancelAchat(S.chars.kerian,a.id);S.chars.kerian=o.c;})()`);
ok(r(`S.chars.kerian.fortune.cur`)===8&&r(`S.chars.kerian.achats.some(a=>a.ppel&&a.ppel.opt==='p'&&a.ppel.rub==='A'&&!a.ppel.fin)`)&&note('Gentleman')===2,'annulation : PP rendus, Fortune rétablie, ancienne principale remise en cours');

console.log('5. Activité sans bonus de Fortune ; autres catégories');
r(`S.dlg={kind:'ppBuy',cid:'kerian',prof:'Gentleman'};pfAct('ppOther',{},null);Object.assign(S.dlg,{olab:'Lavallière luxueuse',ocost:'1',orub:'E'});pfAct('ppBuyOk',{},null);`);
ok(/Lavallière luxueuse/.test(r(`ppLinesOf(S.chars.kerian,'E',false).join('')`)),'catégorie Équipement : ligne dans Possessions courantes');
r(`S.dlg={kind:'ppBuy',cid:'kerian',prof:'Gentleman'};pfAct('ppOther',{},null);Object.assign(S.dlg,{olab:'Famille Catsith',ocost:'0.5',orub:'T'});pfAct('ppBuyOk',{},null);`);
ok(/Famille Catsith/.test(r(`ppLinesOf(S.chars.kerian,'T').join('')`)),'catégorie Famille, titres et statuts : ligne dans Titres');
ok(r(`S.chars.kerian.fortune.cur`)===8,'catégories hors Activités : Fortune inchangée');
const f0=r(`S.chars.kerian.fortune.cur`);
r(`S.dlg={kind:'ppBuy',cid:'kerian',prof:'Gentleman'};pfAct('ppOther',{},null);Object.assign(S.dlg,{olab:'dandy',ocost:'0.5',orub:'A',opt:'s',ofort:''});pfAct('ppBuyOk',{},null);`);
ok(r(`(()=>{const x=S.chars.kerian.achats.slice(-1)[0].ppel;return x.opt==='s'&&x.fortS===undefined&&x.fort===undefined;})()`),'bonus de Fortune vide : rien d\'enregistré');

console.log('6. Droits');
for(const [who,vis,exp] of [['lorenzo',false,true],['gerard',false,true],['anne',false,true],['anne',true,false]]){
  r(`ME='${who}';S.visit=${vis};`);const n0=r(`S.chars.kerian.achats.length`);
  r(`S.dlg={kind:'ppBuy',cid:'kerian',prof:'Gentleman'};pfAct('ppOther',{},null);if(S.dlg)Object.assign(S.dlg,{olab:'essai ${who}',ocost:'0.5',orub:'E'});pfAct('ppBuyOk',{},null);`);
  ok((r(`S.chars.kerian.achats.length`)===n0+1)===exp,`${who}${vis?' (Visiteur)':''} : ${exp?'peut acheter':'ne peut pas acheter'}`);}

console.log(fails?`\n${fails} échec(s)`:'\nTout est vert');process.exit(fails?1:0);
