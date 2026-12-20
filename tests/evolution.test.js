/* Notification « Évolution de [PJ] » (20/12/2026).
   Usage : node tests/evolution.test.js — sans navigateur.
   1. Fonction notify (evoNotifTo) : achats du jour en XP ou en PP, rangs successifs fusionnés, exclusions (création, gain en jeu,
      dépense « autre », jour précédent), destinataires (comptes MJ, jamais l'auteur ni un compte parti), « Le Docte », annulation silencieuse.
   2. Appli (evoWatch) : un achat envoie, une annulation du jour envoie en silencieux, rien pour un PNJ, un Visiteur ou un gain en jeu ;
      plusieurs achats rapprochés = un seul envoi. */
const fs=require('fs'),path=require('path');
const {loadApp,setDocs}=require('./harness.js');
const ROOT=path.join(__dirname,'..');
let fails=0;const ok=(c,m)=>{if(c)console.log('  ✓ '+m);else{fails++;console.log('  ✗ '+m);}};
const TS=fs.readFileSync(path.join(ROOT,'notify-index.ts'),'utf8');
const src=TS.slice(TS.indexOf('// [evoNotifTo:début]'),TS.indexOf('// [evoNotifTo:fin]')).replace(/\((a|rows|x|r): any(\[\])?\)/g,'($1)')
  .replace('(a): string','(a)').replace('(rows: any[], cId: string, day: string, from: any, silent: boolean): any','(rows, cId, day, from, silent)')
  .replace(/: any\[\] = \[\], byKey: any = \{\}/,' = [], byKey = {}');
const evoNotifTo=new Function(src+';return evoNotifTo;')();
const D='2026-12-20';
const A=(o)=>({id:'a'+Math.random().toString(36).slice(2),date:D,cout:3,...o});
const DOCS={
  'players/lorenzo':{id:'lorenzo',nom:'Lorenzo',role:'MJ',persos:[]},
  'players/marc':{id:'marc',nom:'Marc',role:'MJ',persos:[],parti:true},
  'players/joe':{id:'joe',nom:'Joe',role:'Joueur',persos:['kerian']},
  'players/anne':{id:'anne',nom:'Anne',role:'Joueur',persos:[]},
  'chars/kerian':{id:'kerian',type:'PJ',court:'Kerian',nom:'Kerian',achats:[
    A({label:'Druidisme 2',key:'art:dru',from:1,to:2}),A({label:'Druidisme 3',key:'art:dru',from:2,to:3}),
    A({label:'Musique 1 · enseignement −1',key:'fut:Musique',from:0,to:1,cout:0,ens:1}),
    A({label:'Spécialité (Botanique)',key:'spec',from:0,to:1}),
    A({label:'Druidisme · sort « Philtre de guérison »',key:'aosort:dru:s1',cout:5}),
    A({label:'PP Aventurier - 3 - Cheval (possession)',key:'pp:Aventurier',cout:0,pp:3}),
    A({label:'Mouvement 2 · création',key:'comp:Mouvement',from:1,to:2,crea:true}),
    A({label:'Gain en jeu · Survie 4',key:'comp:Survie',from:3,to:4,gain:true,cout:0}),
    A({label:'Dépense · Fief (contribution)',key:'autre:Domaine',cout:4}),
    A({label:'Esprit 2',key:'carac:Esprit',from:1,to:2,date:'2026-12-19'})]},
  'chars/vide':{id:'vide',type:'PJ',court:'Vide',achats:[]},
  'chars/pnj':{id:'pnj',type:'PNJ',court:'Pnj',achats:[A({label:'Esprit 2',key:'carac:Esprit',from:1,to:2})]}};
const rows=Object.entries(DOCS).map(([k,data])=>{const i=k.indexOf('/');return {coll:k.slice(0,i),id:k.slice(i+1),data};});

console.log('1. Fonction notify');
{const R=evoNotifTo(rows,'kerian',D,'joe',false);
  ok(R&&R.title==='Évolution de Kerian','titre');
  ok(R.body==='Joe a fait évoluer Kerian : Druidisme 1 → 3 · Musique 0 → 1 · Spécialité (Botanique) · Druidisme · sort « Philtre de guérison » · Cheval (possession) (PP Aventurier)','texte : ce qui a évolué, rangs fusionnés, sans montant ni enseignement — '+R.body);
  ok(!/Mouvement|Survie|Fief|Esprit/.test(R.body),'ni création, ni gain en jeu, ni dépense « autre », ni la veille');
  ok(R.to.join()==='lorenzo','comptes MJ seulement (compte parti exclu, joueur non notifié)');
  ok(R.tag==='evo-kerian-'+D&&R.hash==='#evo-kerian'&&R.silent===false,'un sujet par PJ et par jour, appui vers la fiche');
  const M=evoNotifTo(rows,'kerian',D,'lorenzo',false);ok(/^Le Docte a fait évoluer/.test(M.body)&&!M.to.includes('lorenzo'),'compte MJ : « Le Docte », jamais notifié de ses achats');
  ok(evoNotifTo(rows,'vide',D,'joe',false)===null,'rien à dire, non silencieux → aucun envoi');
  const S0=evoNotifTo(rows,'vide',D,'joe',true);ok(S0&&S0.body==='Vide : évolution annulée'&&S0.silent===true,'annulation sans reste → « évolution annulée », silencieuse');
  ok(evoNotifTo(rows,'pnj',D,'joe',false)===null&&evoNotifTo(rows,'zz',D,'joe',false)===null,'PNJ ou inconnu → rien');}

console.log('2. Appli');
(async()=>{
  const app=loadApp(ROOT,['config','engine','modele','migrations','core']);setDocs(app,DOCS);
  app.run(`S.chars.kerian=newChar('kerian','Kerian','Kerian','PJ');S.chars.pnj=newChar('pnj','Pnj','Pnj','PNJ');globalThis.__N=[];notify=function(p){__N.push(p);};ME='joe';S.visit=false;S.asView=null;`);
  const N=()=>app.run('__N.slice()');const wait=ms=>new Promise(r=>setTimeout(r,ms));
  app.run(`saveChar(buy(S.chars.kerian,'carac:Force',(ref(S.chars.kerian,'carac:Force').o.cur||0)+1,today()));`);
  app.run(`saveChar(buy(S.chars.kerian,'carac:Agilité',(ref(S.chars.kerian,'carac:Agilité').o.cur||0)+1,today()));`);
  await wait(2700);let n=N();
  ok(n.length===1&&n[0].kind==='evo'&&n[0].cId==='kerian'&&n[0].from==='joe'&&n[0].silent===false&&n[0].day===app.run('today()'),'deux achats rapprochés → un seul envoi, non silencieux');
  app.run(`__N.length=0;(()=>{const a=S.chars.kerian.achats.slice(-1)[0];saveChar(cancelAchat(S.chars.kerian,a.id).c);})();`);
  await wait(2700);n=N();ok(n.length===1&&n[0].silent===true,'annulation d\'un achat du jour → envoi silencieux');
  app.run(`__N.length=0;(()=>{const n=buy(S.chars.kerian,'carac:Esprit',(ref(S.chars.kerian,'carac:Esprit').o.cur||0)+1,today()),x=n.achats[n.achats.length-1];x.gain=true;x.cout=0;saveChar(n);})();`);
  app.run(`saveChar(spendAutre(S.chars.kerian,'Domaine',2,today()));`);
  await wait(2700);ok(N().length===0,'gain en jeu et dépense « autre » → rien');
  app.run(`__N.length=0;saveChar(buy(S.chars.pnj,'carac:Esprit',(ref(S.chars.pnj,'carac:Esprit').o.cur||0)+1,today()));`);
  app.run(`S.visit=true;saveChar(buy(S.chars.kerian,'carac:Force',(ref(S.chars.kerian,'carac:Force').o.cur||0)+1,today()));S.visit=false;`);
  await wait(2700);ok(N().length===0,'PNJ ou Visiteur → rien');
  app.run(`__N.length=0;(()=>{const m=buy(S.chars.kerian,'carac:Force',(ref(S.chars.kerian,'carac:Force').o.cur||0)+1,today());saveChar(m);saveChar(cancelAchat(S.chars.kerian,m.achats.slice(-1)[0].id).c);})();`);
  await wait(2700);n=N();ok(n.length===1&&n[0].silent===false,'achat puis annulation rapprochés → un envoi normal (liste à jour)');
  app.run(`location.hash='#evo-kerian';jrHashRead();`);ok(app.run('window.__openEvo')==='kerian','adresse #evo-<PJ> lue');
  console.log(fails?`\n${fails} échec(s)`:'\nTout est vert');process.exit(fails?1:0);})();
