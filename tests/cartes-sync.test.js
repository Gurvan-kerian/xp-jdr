/* Correctif 01/12/2026 — Paramètres › Cartes suit les données. Données inventées, sans navigateur.
   1. Brouillon non modifié : une catégorie, un type ou un moyen créés ailleurs (carte, autre appareil) apparaissent.
   2. Brouillon modifié : il n'est pas écrasé ; à l'enregistrement, ce qui a été créé ailleurs entre-temps est gardé.
   3. Ce qui est supprimé ou fusionné dans le brouillon disparaît bien ; « Annuler les changements » reprend les données. */
const path=require('path');
const {loadApp,setDocs}=require('./harness.js');
const ROOT=path.join(__dirname,'..');
let fails=0;const ok=(c,m)=>{if(c)console.log('  ✓ '+m);else{fails++;console.log('  ✗ '+m);}};
const rep=(id,cat,typ)=>({id,genre:'rep',carte:'cp',x:.5,y:.5,nom:id,cat,...(typ?{typ}:{}),vis:'rev',par:'lorenzo'});
const DOCS={'meta/schema':{v:2},'players/lorenzo':{id:'lorenzo',nom:'Lorenzo',role:'MJ',persos:[]},'gains/all':{events:[]},
  'meta/cartes':{cats:[{id:'pub',nom:'Lieu public',coul:'#2f5f9e'},{id:'dan',nom:'Danger',coul:'#b23a2a'}],moy:[{id:'m1',nom:'À pied',v:5}],types:[{id:'typ-a',nom:'Boutique',pic:'boutique'}]},
  'fiches/cp':{id:'cp',genre:'carte',nom:'Paris',type:'',parent:'',kanka:'',vis:'rev',eye:{},desc:'',sait:[],notes:'',par:'lorenzo',iw:1000,ih:1000},
  'fiches/r1':rep('r1','pub','typ-a'),'fiches/r2':rep('r2','dan')};
const app=loadApp(ROOT,['config','engine','modele','migrations','core','vues','univers','fiches','chronique','planning','parametres','donnees']),r=c=>app.run(c);
setDocs(app,DOCS);
r(`toast=function(){};persistDel=function(){};persist=function(p,d){__docs[p]=JSON.parse(JSON.stringify(d));};S.fiches={};for(const k in __docs)if(k.startsWith('fiches/'))S.fiches[k.slice(7)]=JSON.parse(JSON.stringify(__docs[k]));S.fichesReady=true;S.ptr={};S.caCfg=JSON.parse(JSON.stringify(__docs['meta/cartes']));window.scrollTo=()=>{};S.nav=S.nav||[];`);
r(`ME='lorenzo';S.visit=false;S.asPlayer=false;S.players=S.players||{};S.players.lorenzo=__docs['players/lorenzo'];`);
const ext=(k,x)=>r(`(()=>{const C=JSON.parse(JSON.stringify(S.caCfg));C.${k}.push(${JSON.stringify(x)});S.caCfg=C;})()`); /* création ailleurs (carte ou autre appareil) */
console.log('1. Brouillon non modifié');
r(`caParams()`);
ext('cats',{id:'cat-x',nom:'Druidisme',coul:'#4d7a2a'});ext('types',{id:'typ-x',nom:'Portail',pic:'libre'});ext('moy',{id:'m2',nom:'Fiacre',v:15});
{const h=r(`caParams()`);ok(/Druidisme/.test(h)&&/Portail/.test(h)&&/Fiacre/.test(h),'catégorie, type et moyen créés ailleurs visibles');}
console.log('2. Brouillon modifié');
r(`S.caPd.cats.find(c=>c.id==='pub').nom='Lieu ouvert';caParams();`);
ext('cats',{id:'cat-y',nom:'Loisir',coul:'#8026ed'});ext('types',{id:'typ-y',nom:'Théâtre',pic:'theatre'});
ok(r(`S.caPd.cats.find(c=>c.id==='pub').nom`)==='Lieu ouvert','modification en cours gardée (pas écrasée)');
r(`S.caPd.cats=S.caPd.cats.filter(c=>c.id!=='dan');S.caPd.merge=[['dan','pub']];S.caPd.types=S.caPd.types.filter(t=>t.id!=='typ-x');S.caPd.tmerge=[['typ-x','typ-a']];caParamAct('caPdSave',{});`);
{const C=r(`JSON.stringify(__docs['meta/cartes'])`),c=JSON.parse(C),ci=c.cats.map(x=>x.id),ti=c.types.map(x=>x.id);
  ok(ci.includes('cat-y')&&ti.includes('typ-y'),'enregistrement : catégorie et type créés ailleurs entre-temps gardés');
  ok(c.cats.find(x=>x.id==='pub').nom==='Lieu ouvert','enregistrement : modification du brouillon appliquée');
  ok(!ci.includes('dan')&&!ti.includes('typ-x')&&r(`S.fiches.r2.cat`)==='pub','enregistrement : fusions appliquées (repères reclassés)');
  ok(ci.includes('cat-x')&&c.moy.some(m=>m.id==='m2'),'enregistrement : éléments vus avant la modification gardés');}
console.log('3. Annuler');
r(`caParams();S.caPd.cats[0].nom='Essai';`);ext('cats',{id:'cat-z',nom:'Nouvelle',coul:'#000000'});
r(`caParamAct('caPdReset',{});`);{const h=r(`caParams()`);ok(/Nouvelle/.test(h)&&!/Essai/.test(h),'« Annuler les changements » reprend les données à jour');}
console.log('4. Fenêtres catégorie et type (enregistrement immédiat)');
r(`S.caPd=null;caParams();{const i=S.caPd.cats.findIndex(c=>c.id==='pub');caParamAct('caPdCat',{i});caPdInput({dataset:{i:String(i),cap:'coul'},value:'#ff0000'});caParamAct('caPdOk',{});}`);
ok(r(`__docs['meta/cartes'].cats.find(c=>c.id==='pub').coul`)==='#ff0000'&&r(`caCat('pub').coul`)==='#ff0000'&&!r(`S.dlg`),'couleur : « Enregistrer » de la fenêtre applique tout de suite (carte comprise)');
r(`caParams();{const i=S.caPd.cats.findIndex(c=>c.id==='pub');caParamAct('caPdCat',{i});caPdInput({dataset:{i:String(i),cap:'coul'},value:'#00ff00'});caParamAct('caPdCancel',{});}caParams();`);
ok(r(`S.caPd.cats.find(c=>c.id==='pub').coul`)==='#ff0000'&&r(`__docs['meta/cartes'].cats.find(c=>c.id==='pub').coul`)==='#ff0000','« Annuler » : changement abandonné');
r(`caParams();{const i=S.caPd.types.findIndex(t=>t.id==='typ-a');caParamAct('caPdTyp',{i});caPdInput({dataset:{i:String(i),cap:'tnom'},value:'Échoppe'});S.dlg&&caPdCancel();}caParams();`);
ok(r(`S.caPd.types.find(t=>t.id==='typ-a').nom`)==='Boutique','fermer (✕) = annuler');
r(`caParams();caParamAct('caPdAdd',{k:'types'});{const g=S.dlg;S.caPd.types[g.i].nom='Gare';}caParamAct('caPdOk',{});`);
ok(r(`__docs['meta/cartes'].types.some(t=>t.nom==='Gare')`)&&r(`caTypes().some(t=>t.nom==='Gare')`),'nouveau type : créé et utilisable tout de suite');
r(`caParams();caParamAct('caPdAdd',{k:'cats'});caParamAct('caPdCancel',{});caParams();`);
ok(!r(`S.caPd.cats.some(c=>c.nom==='Nouvelle catégorie')`),'nouvelle catégorie annulée : rien ajouté');
console.log(fails?`\n${fails} échec(s)`:'\nTout est vert');process.exit(fails?1:0);
