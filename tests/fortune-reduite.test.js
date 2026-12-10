/* Ajout du 10/12/2026 : réduction du coût de la Fortune par la spécialité Argent (Classe) ou Finance (Sciences).
   Coût d'un rang = niveau visé × 2 − niveau de la compétence (la plus haute si les deux), 0 au minimum.
   Usage : node tests/fortune-reduite.test.js — données inventées, sans navigateur. */
const path=require('path');
const {loadApp,setDocs}=require('./harness.js');
const ROOT=path.join(__dirname,'..');
let fails=0;const ok=(c,m)=>{if(c)console.log('  ✓ '+m);else{fails++;console.log('  ✗ '+m);}};
const GEN=loadApp(ROOT,['config','engine','modele']);
function docs(){const k=GEN.run(`newChar('rowen','Rowen','Rowen','PJ')`);k.fortune={cur:4,max:15};k.creation=false;
  return {'meta/schema':{v:2},'players/lorenzo':{id:'lorenzo',nom:'Lorenzo',role:'MJ',persos:[]},
    'players/anne':{id:'anne',nom:'Anne',role:'Joueur',persos:['rowen']},'chars/rowen':k,
    'gains/all':{events:[]}};}
const app=loadApp(ROOT,['config','engine','modele','migrations','core','vues','univers','fiches','chronique','planning','parametres','donnees','identite','rendu']),r=c=>app.run(c);
setDocs(app,docs());r(`ME='anne';S.visit=false;S.sel='rowen';`);try{r(`toast=()=>{}`);}catch(e){}
const setComp=(n,v)=>r(`(()=>{const x=ref(S.chars.rowen,'comp:${n}');x.o.cur=${v};})()`);
const setSpecs=l=>r(`S.chars.rowen.specs=${JSON.stringify(l)};S.chars.rowen.spec={cur:${l.length}};`);
const cost=l=>r(`lvlCostC(S.chars.rowen,'fortune',${l})`);
ok(r(`!!ref(S.chars.rowen,'comp:Classe')&&!!ref(S.chars.rowen,'comp:Sciences')`),'compétences Classe et Sciences présentes');
setComp('Classe',3);setComp('Sciences',2);

console.log('1. Sans spécialité');
setSpecs([]);ok(cost(5)===10,'Fortune 4 → 5 : 10 XP');
setSpecs([{nom:'Élégance',cible:'comp:Classe'}]);ok(cost(5)===10,'autre spécialité de Classe : aucune réduction');

console.log('2. Argent ou Finance');
setSpecs([{nom:'Argent',cible:'comp:Classe'}]);ok(cost(5)===7,'Argent, Classe 3 : 10 − 3 = 7 XP');
setSpecs([{nom:'Finance',cible:'comp:Sciences'}]);ok(cost(5)===8,'Finance, Sciences 2 : 10 − 2 = 8 XP');
setSpecs([{nom:'argent',cible:'comp:Classe'}]);ok(cost(5)===7,'nom sans majuscule reconnu');
setSpecs([{nom:'Argent',cible:'comp:Sciences'}]);ok(cost(5)===10,'Argent rattachée à une autre compétence : pas de réduction');

console.log('3. Non cumulables');
setSpecs([{nom:'Argent',cible:'comp:Classe'},{nom:'Finance',cible:'comp:Sciences'}]);ok(cost(5)===7,'les deux : compétence la plus haute (Classe 3) → 7 XP');
setComp('Sciences',5);ok(cost(5)===5,'Sciences 5 devient la plus haute → 5 XP');setComp('Sciences',2);

console.log('4. Plancher à 0');
setComp('Classe',5);ok(cost(1)===0&&cost(2)===0&&cost(3)===1,'Classe 5 : rang 1 → 0, rang 2 → 0, rang 3 → 1 XP');setComp('Classe',3);
setSpecs([{nom:'Argent',cible:'comp:Classe'}]);

console.log('5. Affichage et achat');
let h=r(`itemRow(S.chars.rowen,'fortune',summary(S.chars.rowen,S.events).dispo)`);ok(/aria-label="Acheter un niveau de Fortune pour 7 XP"/.test(h),'Progrès : « +7 » sur la Fortune');
r(`S.dlg={kind:'b',id:'rowen',key:'fortune',from:4};globalThis.__root={innerHTML:'',querySelector:()=>null};document.getElementById=id=>id==='sheetRoot'?__root:null;renderSheet0();`);
h=r(`__root.innerHTML`);
ok(/Coût normal 10 XP, −3 XP \(Argent, Classe 3\)/.test(h),'fenêtre d\'achat : « Coût normal 10 XP, −3 XP (Argent, Classe 3) »');
ok(/<span>Coût<\/span><b>7 XP<\/b>/.test(h),'fenêtre d\'achat : coût 7 XP');
r(`document.getElementById=()=>null;`);
r(`S.dlg=null;`);
const d0=r(`spent(S.chars.rowen)`);
r(`S.chars.rowen=buy(S.chars.rowen,'fortune',5,'2026-12-10')`);
ok(r(`S.chars.rowen.fortune.cur`)===5&&r(`spent(S.chars.rowen)`)===d0+7,'achat : Fortune 5, 7 XP dépensés');
ok(r(`S.chars.rowen.achats.slice(-1)[0].cout`)===7,'historique : coût payé 7 XP');
r(`S.chars.rowen=buy(S.chars.rowen,'fortune',7,'2026-12-10')`);
ok(r(`S.chars.rowen.achats.slice(-1)[0].cout`)===(12-3)+(14-3),'achat de deux rangs (5 → 7) : 9 + 11 = 20 XP');
r(`S.chars.rowen=undoLevel(S.chars.rowen,'fortune').c||S.chars.rowen`);
ok(r(`S.chars.rowen.fortune.cur`)===6&&r(`S.chars.rowen.achats.slice(-1)[0].cout`)===9,'annulation d\'un rang : 11 XP rendus, reste 9 XP');

console.log('6. Règles');
ok(/Fortune réduite/.test(r(`viewRules()`))||/Fortune réduite/.test(r(`JSON.stringify(rgData?rgData():'')`)),'Règles › Barèmes d\'XP : ligne « Fortune réduite »');

console.log(fails?`\n${fails} échec(s)`:'\nTout est vert');process.exit(fails?1:0);
