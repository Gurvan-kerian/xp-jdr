/* La belle appli — lot 3 (24/11/2026) : Chronique et calendrier
   Événements : collection « fiches », genre 'evenement' :
     {id:'f-…', genre:'evenement', nom (titre), num (texte tel quel), type ('Scénario'|'Interscénario'|'Vie du fief'),
      debut:{a,m,j?} (jour facultatif = période floue), duree (jours), pj:[personnages], lieux (texte, jetons « @ »),
      desc (résumé), notes (Notes MJ), vis:'rev', eye:{desc,sait}, par, cree, modif}
   Agenda : collection « fiches », genre 'agenda' : {id, genre:'agenda', nom, debut:{a,m,j}, duree, desc (note), vis:'rev', par, cree, modif}
   Calendrier : document meta/calendrier : {date:{a,m,j}, fetes:[{id, nom, mode:'fixe'|'calc', m, j, calc (0 à 3), nbj, desc, vis, surch:{<année>:{m,j}}}]}
   Personnage : naiss {a, m?, j?, env?}, ageLib (PNJ). Session du journal d'XP : evt (identifiant de l'événement).
   Vrai calendrier grégorien ; lune : cycle synodique moyen ; solstices et équinoxes : formule de Meeus (années 1000 à 3000). */
S.cal=null;S.calReady=false;S.chV='liste';S.chTy='tout';S.chTs=[];S.chFo=false;S.chPj=[];S.chM=null;S.chDay=null;S.chPage=null;S.chRat=null;S.chCp='';

/* ---------- Dates ---------- */
const CH_TYPES=['Scénario','Interscénario','Vie du fief','Autre']; /* UX2 : type Autre ; Rendez-vous = genre agenda */
const chCl=f=>CH_TCL[f.type]||'au';
const CH_TYP2=['Scénario','Interscénario','Vie du fief','Rendez-vous','Autre']; /* ordre de la fenêtre de création */
const CH_TF=[['sc','Scénarios'],['in','Interscénarios'],['fi','Vie du fief'],['au','Autres'],['ag','Rendez-vous']];
const CH_TCL={'Scénario':'sc','Interscénario':'in','Vie du fief':'fi'};
/* Numérotation affichée (26/11) : numéro seul, la couleur dit le type (Scénario 2 chiffres, autres 3) */
const chPad=(t,n)=>String(n).padStart(t==='Scénario'?2:3,'0');
function chNumOf(f){const x=chEvNum(f);return x?chPad(x.type,x.n):(f.num||'').trim();}
function chSessHead(e){const sn=chSessNum(e),ty=sn?sn.type:evType(e);let t=e.titre||'';
  if(sn)t=t.replace(sn.type==='Interscénario'?CH_RE_I:sn.type==='Scénario'?CH_RE_S:CH_RE_F,'').replace(/^\s*[.:\-–—]?\s*/,'');
  /* UX1 : la session porte le titre de son événement, suivi de son suffixe libre (« Épilogue », « Partie 2 ») */
  const f=e.evt&&S.fiches&&S.fiches[e.evt];if(f&&f.nom&&!CH_RE_S.test(e.titre||'')&&!CH_RE_I.test(e.titre||'')&&!CH_RE_F.test(e.titre||''))t=f.nom+(t?' — '+t:'');
  return {cl:CH_TCL[ty]||'',num:sn?chPad(sn.type,sn.n):'',t:t||e.titre||''};}
function chSessT(e){const h=chSessHead(e);return (h.num?`<span class="chsn ${h.cl}">${esc(h.num)}</span> `:'')+esc(h.t);}
const CH_JSC=['dim.','lun.','mar.','mer.','jeu.','ven.','sam.'];
const chOk=d=>!!d&&d.a>0&&d.m>=1&&d.m<=12;
const chDim=(a,m)=>new Date(Date.UTC(a,m,0)).getUTCDate();
const chUTC=d=>Date.UTC(d.a,d.m-1,d.j||1);
const chFrom=t=>{const x=new Date(t);return {a:x.getUTCFullYear(),m:x.getUTCMonth()+1,j:x.getUTCDate()};};
const chAdd=(d,n)=>chFrom(Date.UTC(d.a,d.m-1,(d.j||1)+n));
const chAddM=(d,n)=>{const t=new Date(Date.UTC(d.a,d.m-1+n,1)),a=t.getUTCFullYear(),m=t.getUTCMonth()+1;return {a,m,j:Math.min(d.j||1,chDim(a,m))};};
const chKey=d=>chOk(d)?d.a*10000+d.m*100+(d.j||0):null;
const chDays=(d1,d2)=>Math.round((chUTC(d2)-chUTC(d1))/864e5);
const chDow=d=>new Date(chUTC(d)).getUTCDay();
const chJ=j=>j===1?'1er':String(j);
const chMo=m=>JR_MOIS[m-1]||'';
function chDateTxt(d,noYear){if(!chOk(d))return '';if(!d.j)return chMo(d.m)+(noYear?'':' '+d.a);return JR_JS[chDow(d)]+' '+chJ(d.j)+' '+chMo(d.m)+(noYear?'':' '+d.a);}
const chEnd=(d,n)=>chOk(d)&&d.j&&(n||1)>1?chAdd(d,(n||1)-1):d;
/* « du lundi 30 avril au jeudi 3 mai 1900 » ; « courant mars 1900 » */
function chRangeTxt(d,n){if(!chOk(d))return 'Sans date';if(!d.j)return 'courant '+chMo(d.m)+' '+d.a;n=n||1;if(n<=1)return chDateTxt(d);
  const e=chEnd(d,n);return 'du '+chDateTxt(d,e.a===d.a)+' au '+chDateTxt(e);}
/* Forme courte avec l'année : « 27 – 28 avril 1900 », « mardi 8 mai 1900 » */
const chRangeMid=(d,n)=>!chOk(d)?'Sans date':(n||1)>1&&d.j?chRangeShort(d,n)+' '+chEnd(d,n).a:chRangeTxt(d,n);
/* Périodes d'un événement joué en plusieurs fois (16/12) : f.per = [{id, debut, duree, desc}], 2 au moins, par ordre de date ;
   f.debut / f.duree = copie de la première. Sans f.per : une seule période, comme avant. */
const chMulti=f=>!!f&&f.genre==='evenement'&&Array.isArray(f.per)&&f.per.length>1;
const chPerKey=p=>chOk(p.debut)?chKey(p.debut.j?p.debut:{...p.debut,j:32}):99999999;
const chPers=f=>chMulti(f)?f.per.slice().sort((a,b)=>chPerKey(a)-chPerKey(b)):[{debut:f.debut,duree:f.duree}];
function chPerTxt(f){const d=(x,noY)=>x.j?chJ(x.j)+' '+chMo(x.m)+(noY?'':' '+x.a):chDateTxt(x,noY);if(!chMulti(f))return chRangeTxt(f.debut,f.duree);const P=chPers(f),a=P[0].debut;let z=null;
  for(const p of P){const e=chEnd(p.debut,p.duree);if(chOk(e)&&(!z||chPerKey({debut:e})>chPerKey({debut:z})))z=e;}
  return d(a,a.a===z.a)+' – '+d(z)+' · '+P.length+' périodes';} /* 19/12 : étendue d'abord */
const chPerMore=f=>chSuites(f).length>1?' + '+(f.per.length-1)+' période'+(f.per.length>2?'s':''):'';
/* Suites de périodes consécutives (19/12) : la suivante commence au plus tard le lendemain de la fin de la précédente ; une période sans jour n'est jamais consécutive.
   [{i0, i1 (indices dans chPers), d (début), e (fin, null sans jour), du (jours)}] */
function chSuites(f){const P=chPers(f),out=[];P.forEach((p,i)=>{const d=p.debut,e=chOk(d)&&d.j?chEnd(d,p.duree):null,L=out[out.length-1];
    if(L&&L.e&&e&&chKey(d)<=chKey(chAdd(L.e,1))){L.i1=i;if(chKey(e)>chKey(L.e))L.e=e;}else out.push({i0:i,i1:i,d,e});});
  return out.map(x=>({...x,du:x.e&&x.d.j?chDays(x.d,x.e)+1:(P[x.i0].duree||1)}));}
/* Étendue d'un événement : premier début, fin la plus tardive */
function chSpan(f){const P=chPers(f),d=P[0].debut;let z=null;for(const p of P){const e=chEnd(p.debut,p.duree);if(chOk(e)&&e.j&&(!z||chKey(e)>chKey(z)))z=e;}return {d,z};}
function chSpanShort(f){const {d,z}=chSpan(f);if(!chOk(d))return '';if(!d.j||!z)return chRangeShort(d,1);return chRangeShort(d,chDays(d,z)+1);}
/* Date courte d'un événement dans les listes (Feuilleton, Histoire, Secrets, Récit) : étendue si d'un seul tenant, sinon début « + n périodes » */
function chEvShort(f,y){if(!chOk(f.debut))return '';if(chSuites(f).length>1)return chRangeShort(f.debut,f.duree)+(y?' '+f.debut.a:'')+chPerMore(f);const {d,z}=chSpan(f);return chSpanShort(f)+(y?' '+((z||d).a):'');}
/* Repère d'une ligne de la frise : « 2/3 », « 2-3/3 » ; seulement si l'événement a plusieurs suites */
const chSuLab=it=>it.pi+(it.pz>it.pi?'-'+it.pz:'')+'/'+it.pn;
/* Forme courte pour les listes : « 30 avril – 3 mai » */
function chRangeShort(d,n){if(!chOk(d))return '';if(!d.j)return 'courant '+chMo(d.m);n=n||1;const e=chEnd(d,n);
  if(n<=1)return chJ(d.j)+' '+chMo(d.m);if(e.m===d.m&&e.a===d.a)return chJ(d.j)+' – '+chJ(e.j)+' '+chMo(d.m);return chJ(d.j)+' '+chMo(d.m)+' – '+chJ(e.j)+' '+chMo(e.m);}
/* Lune : âge en jours dans le cycle (nouvelle lune de référence : 6 janvier 2000, 18 h 14 TU) */
const CH_SYN=29.530588853,CH_NL=Date.UTC(2000,0,6,18,14);
const chMoonAge=d=>{const x=((Date.UTC(d.a,d.m-1,d.j,12)-CH_NL)/864e5)%CH_SYN;return x<0?x+CH_SYN:x;};
const CH_PH=[['nl','○','Nouvelle lune'],['pq','◐','Premier quartier'],['pl','●','Pleine lune'],['dq','◑','Dernier quartier']];
/* Phase marquée sur un jour : le jour le plus proche de chaque phase (un seul jour par phase) */
function chPhase(d){const ag=chMoonAge(d);for(let k=0;k<4;k++){const t=k*CH_SYN/4;let x=ag-t;if(x<-CH_SYN/2)x+=CH_SYN;if(x>CH_SYN/2)x-=CH_SYN;if(x>=-.5&&x<.5)return CH_PH[k];}return null;}
/* Équinoxes et solstices (Meeus, Astronomical Algorithms, chap. 27) : 0 printemps, 1 été, 2 automne, 3 hiver */
function chSeason(y,k){const Y=(y-2000)/1000,C=[[2451623.80984,365242.37404,.05169,-.00411,-.00057],[2451716.56767,365241.62603,.00325,.00888,-.0003],[2451810.21715,365242.01767,-.11575,.00337,.00078],[2451900.05952,365242.74049,-.06223,-.00823,.00032]][k];
  const J0=C[0]+C[1]*Y+C[2]*Y*Y+C[3]*Y**3+C[4]*Y**4,T=(J0-2451545)/36525,W=(35999.373*T-2.47)*Math.PI/180,dl=1+.0334*Math.cos(W)+.0007*Math.cos(2*W);
  const A=[485,203,199,182,156,136,77,74,70,58,52,50,45,44,29,18,17,16,14,12,12,12,9,8],B=[324.96,337.23,342.08,27.85,73.14,171.52,222.54,296.72,243.58,119.81,297.17,21.02,247.54,325.15,60.93,155.12,288.79,198.04,199.76,95.39,287.11,320.81,227.73,15.45],
    Cc=[1934.136,32964.467,20.186,445267.112,45036.886,22518.443,65928.934,3034.906,9037.513,33718.147,150.678,2281.226,29929.562,31555.956,4443.417,67555.328,4562.452,62894.029,31436.921,14577.848,31931.756,34777.259,1222.114,16859.074];
  let s=0;for(let i=0;i<24;i++)s+=A[i]*Math.cos((B[i]+Cc[i]*T)*Math.PI/180);const jde=J0+.00001*s/dl;
  return chFrom(Date.UTC(2000,0,1,12)+(jde-2451545)*864e5+9*6e4);} /* heure de Paris (méridien, ~9 min) */

/* ---------- Date actuelle du jeu ---------- */
const chNow=()=>{const d=S.cal&&S.cal.date;return chOk(d)&&d.j?d:null;};
function chCalSave(c){S.cal=clone(c);persist('meta/calendrier',S.cal);render();}

/* ---------- Fêtes ---------- */
const CH_CALC=[['Équinoxe de printemps','équinoxe'],['Solstice d\'été','solstice'],['Équinoxe d\'automne','équinoxe'],['Solstice d\'hiver','solstice']];
const CH_FETES0=[{id:'imbolc',nom:'Imbolc',mode:'fixe',m:2,j:1,nbj:2},{id:'ostara',nom:'Ostara',mode:'calc',calc:0,nbj:1},{id:'beltane',nom:'Beltane',mode:'fixe',m:4,j:30,nbj:2},{id:'litha',nom:'Litha',mode:'calc',calc:1,nbj:1},
  {id:'lugnasad',nom:'Lugnasad',mode:'fixe',m:8,j:1,nbj:1},{id:'mabon',nom:'Mabon',mode:'calc',calc:2,nbj:1},{id:'samain',nom:'Samain',mode:'fixe',m:10,j:31,nbj:2},{id:'yule',nom:'Yule',mode:'calc',calc:3,nbj:1}].map(f=>({desc:'',vis:true,surch:{},...f}));
const chFetes=()=>(S.cal&&Array.isArray(S.cal.fetes)?S.cal.fetes:CH_FETES0);
const chFeSee=f=>isGest()||f.vis!==false;
function chFeDate(f,a){const s=f.surch&&f.surch[a];if(s&&s.m&&s.j)return {a,m:s.m,j:s.j};if(f.mode==='calc')return chSeason(a,f.calc||0);return {a,m:f.m||1,j:Math.min(f.j||1,chDim(a,f.m||1))};}
const chFeOrd=f=>{const d=chFeDate(f,1900);return d.m*100+d.j;};

/* ---------- Événements, agenda, anniversaires ---------- */
const chEvs=()=>Object.values(S.fiches||{}).filter(f=>f&&f.genre==='evenement');
const chAgs=()=>Object.values(S.fiches||{}).filter(f=>f&&f.genre==='agenda');
const chCanEv=()=>!S.visit&&(isGest()||!!ME);
const chCanAg=f=>!!f&&!S.visit&&(isGest()||(!!ME&&f.par===ME));
const chLast=()=>chEvs().flatMap(chPers).filter(p=>chOk(p.debut)).sort((a,b)=>chKey(b.debut)-chKey(a.debut))[0]||null;
const chEvLab=f=>((f.num||'').trim()?f.num.trim()+' ':'')+(f.nom||'');
/* ---------- Campagnes et actes (19/12) ----------
   Campagne : collection « fiches », genre 'campagne' : {id, genre:'campagne', nom, desc (résumé), actes:[{id, nom, desc, vis:'rev'|'prep'}] (ordre voulu), vis, eye, par, cree, modif}
   Événement : camp (campagne, facultatif), acte (acte de cette campagne, facultatif). Préparé (campagne ou acte) : MJ seul. */
const chCps=()=>fiAll().filter(f=>f&&f.genre==='campagne'&&fiSee(f));
const chActSee=a=>!!a&&(isGest()||a.vis==='rev');
const chActes=c=>((c&&c.actes)||[]).filter(chActSee);
const chEvCp=f=>{const c=f&&f.camp&&S.fiches&&S.fiches[f.camp];return c&&c.genre==='campagne'&&fiSee(c)?c:null;};
const chEvActe=f=>{const c=chEvCp(f);return c&&f.acte?chActes(c).find(a=>a.id===f.acte)||null:null;};
const chActN=(c,a)=>{const i=chActes(c).indexOf(a);return ROMAN[i]||String(i+1);};
const chCpLab=f=>{const c=chEvCp(f);if(!c)return '';const a=chEvActe(f);return c.nom+(a?' · Acte '+chActN(c,a):'');};
const chCpEvs=c=>chEvs().filter(f=>f.camp===c.id);
/* Joué : commence au plus tard à la date du jeu ; sans date avec jour : à venir */
function chPlayed(f){const d=chPers(f)[0].debut;if(!chOk(d)||!d.j)return false;const n=chNow();return !n||chKey(d)<=chKey(n);}
const chEvAsc=(a,b)=>chPerKey(chPers(a)[0])-chPerKey(chPers(b)[0])||(+a.n||0)-(+b.n||0)||String(a.nom||'').localeCompare(String(b.nom||''),'fr');
/* Filtre « Campagne » : '' toutes, 'hors', 'c:<campagne>', 'a:<campagne>:<acte>' */
function chCpOk(f){const v=S.chCp||'';if(!v)return true;if(v==='hors')return !chEvCp(f);const c=chEvCp(f);if(!c)return false;
  if(v.startsWith('c:'))return c.id===v.slice(2);const [,ci,ai]=v.split(':');return c.id===ci&&!!chEvActe(f)&&f.acte===ai;}
function chCpSpanTxt(L){let d=null,z=null;for(const f of L){const s=chSpan(f);if(chOk(s.d)&&(!d||chPerKey({debut:s.d})<chPerKey({debut:d})))d=s.d;const e=s.z||(chOk(s.d)?s.d:null);if(e&&(!z||chPerKey({debut:e})>chPerKey({debut:z})))z=e;}
  if(!d)return '';const t=(x,noY)=>x.j?chJ(x.j)+' '+chMo(x.m)+(noY?'':' '+x.a):chMo(x.m)+(noY?'':' '+x.a);if(!z||chKey(z)===chKey(d))return t(d);return t(d,d.a===z.a)+' – '+t(z);}
const chCpCanDel=c=>!!c&&chCanEv()&&isUser()&&(isGest()||!(c.actes||[]).some(a=>a.vis!=='rev'));
/* Âge et naissance */
function chAge(n,now){if(!n||!(n.a>0)||!now)return null;let y=now.a-n.a;if(n.m&&(now.m<n.m||(now.m===n.m&&n.j&&now.j<n.j)))y--;return y;}
const chNe=c=>c&&c.genre==='f'?'née':'né';
function chNaissTxt(c){const n=c.naiss;if(!n||!(n.a>0))return '';const ne=chNe(c);
  if(n.j&&n.m)return ne+' le '+chJ(n.j)+' '+chMo(n.m)+' '+n.a;if(n.m)return ne+' en '+chMo(n.m)+' '+n.a;return ne+(n.env?' vers ':' en ')+n.a;}
function chAgeTxt(c){const n=c.naiss,now=chNow();if(n&&n.a>0){const y=chAge(n,now),b=chNaissTxt(c);if(y==null||y<0)return {age:'',naiss:b};return {age:(n.env?'environ ':'')+y+' an'+(y>1?'s':''),naiss:b};}
  const L=(c.ageLib||'').trim();return L&&c.type==='PNJ'?{age:L,naiss:'',lib:true}:null;}
const chAnnivChars=()=>Object.values(S.chars).filter(c=>c&&vis(c)&&c.naiss&&c.naiss.a>0&&c.naiss.m&&c.naiss.j);

/* Éléments du calendrier sur une période [d1, d2] (clés incluses) : événements, agenda, fêtes, anniversaires */
function chItems(o){o=o||{};const out=[],k1=o.from?chKey(o.from):-Infinity,k2=o.to?chKey(o.to):Infinity,T=S.chTs||[],ty=T.length?'x':'tout',pj=S.chPj||[];
  const inR=(d,e)=>{const a=chKey(d),b=chKey(e);return b>=k1&&a<=k2;};
  for(const f of chEvs()){if(T.length&&!T.includes(chCl(f)))continue;if(pj.length&&!(f.pj||[]).some(x=>pj.includes(x)))continue;if(!chCpOk(f))continue;
    const P=chPers(f),pn=P.length,SU=chSuites(f),ns=SU.length;SU.forEach(u=>{const d=u.d,x={k:'ev',f,du:u.du,pi:u.i0+1,pz:u.i1+1,pn,ns,pid:u.i0===u.i1?P[u.i0].id:''}; /* 19/12 : un élément par suite de périodes consécutives */
      if(!chOk(d)){if(o.nodate)out.push({...x,d:null});return;}
      const e=d.j?chEnd(d,u.du):{a:d.a,m:d.m,j:chDim(d.a,d.m)},s=d.j?d:{a:d.a,m:d.m,j:1};if(inR(s,e))out.push({...x,d,e,s,flou:!d.j});});}
  if(pj.length||(T.length&&!T.includes('ag'))||S.chCp)return out;
  for(const f of chAgs()){if(!chOk(f.debut)||!f.debut.j)continue;const e=chEnd(f.debut,f.duree);if(inR(f.debut,e))out.push({k:'ag',f,d:f.debut,e,s:f.debut});}
  if(T.length||!o.from||!o.to)return out;
  for(let a=o.from.a;a<=o.to.a;a++){
    for(const fe of chFetes()){if(!chFeSee(fe))continue;const d=chFeDate(fe,a),e=chEnd(d,fe.nbj);if(inR(d,e))out.push({k:'fe',fe,d,e,s:d,a});}
    for(const c of chAnnivChars()){const n=c.naiss;if(n.a>a)continue;const d={a,m:n.m,j:Math.min(n.j,chDim(a,n.m))};if(inR(d,d))out.push({k:'an',c,d,e:d,s:d,age:a-n.a});}}
  return out;}
const chSortDesc=(x,y)=>(chKey(y.flou?{...y.d,j:32}:y.d)-chKey(x.flou?{...x.d,j:32}:x.d))||String((y.f&&y.f.num)||'').localeCompare(String((x.f&&x.f.num)||''),'fr',{numeric:true});

/* ---------- Petits morceaux d'affichage ---------- */
const CH_SAB=FI_SVG(FI_IC.chron,16);
const chTag=(t,l)=>`<span class="chk ${t}">${esc(l)}</span>`;
const chEvTag=f=>chTag(CH_TCL[f.type]||'in',f.type||'Événement');
function chMed(c,on,act){const im=portrait(c);return `<button type="button" class="chpc${on?' on':''}" data-act="${act}" data-v="${esc(c.id)}" aria-pressed="${!!on}" aria-label="${esc(c.court||c.nom)}" title="${esc(c.court||c.nom)}">${im?`<img src="${im}" alt="">`:esc((c.court||'?').slice(0,1))}</button>`;}
const chPerTag=(i,n)=>`<span class="chper" title="Période ${i} sur ${n}">${i}/${n}</span>`;
const chAv=id=>{const c=S.chars[id];if(!c||!vis(c))return '';const im=portrait(c);return `<span class="chav" title="${esc(c.court)}">${im?`<img src="${im}" alt="">`:esc((c.court||'?').slice(0,1))}</span>`;};
const chPJs=()=>pjIds().map(i=>S.chars[i]).filter(c=>c&&actif(c));
function chRow(it){
  if(it.k==='ev'){const f=it.f,d=it.d;
    return `<button type="button" class="chrow ux2ch" data-act="chOpen" data-id="${esc(f.id)}"${it.pn>1&&it.pid?` data-p="${esc(it.pid)}"`:''}><span class="chdd">${d?(d.j?`<small>${CH_JSC[chDow(d)]}</small><b>${d.j}</b>`:`<small>${esc(chMo(d.m).slice(0,4))}.</small><b>—</b>`):'<b>?</b>'}</span>${(()=>{const im=illOf('fiche',f.id);return im?`<span class="chth" aria-hidden="true"><img src="${im}" alt=""></span>`:'';})()}<span class="chpil ${chCl(f)}" title="${esc(f.type||'Événement')}">${esc(chNumOf(f)||'')}</span><span class="chtx"><b>${esc(f.nom)}</b><small>${esc((d?chRangeShort(d,it.du):'sans date')+(it.pn>1&&it.pid&&(chPers(f)[it.pi-1].nom||'').trim()?' · '+chPers(f)[it.pi-1].nom.trim():''))}</small>${(c=>c?`<small class="chcpm">${esc(c)}</small>`:'')(chCpLab(f))}</span>${it.ns>1?`<span class="chper" title="Période${it.pz>it.pi?'s '+it.pi+' à '+it.pz:' '+it.pi} sur ${it.pn}">${chSuLab(it)}</span>`:''}</button>`;} /* 02/12 : vignette de l'illustration dans la liste */
  if(it.k==='ag'){const f=it.f,p=S.players[f.par];
    return `<button type="button" class="chrow ag" data-act="chOpen" data-id="${esc(f.id)}"><span class="chdd"><small>${CH_JSC[chDow(it.d)]}</small><b>${it.d.j}</b></span><span class="chpil ag" title="Rendez-vous"></span><span class="chtx"><b>${esc(f.nom)}</b><small>${esc((f.duree||1)>1?chRangeShort(it.d,f.duree):'Rendez-vous')}</small></span></button>`;}
  if(it.k==='fe'){const fe=it.fe;
    return `<button type="button" class="chrow fe${fe.vis===false?' prep':''}" data-act="chFeOpen" data-id="${esc(fe.id)}" data-a="${it.a}"><span class="chdd"><small>${CH_JSC[chDow(it.d)]}</small><b>${it.d.j}</b></span><span class="chtx"><b>${esc(fe.nom)}</b> ${chTag('fe','Fête')}<small>${esc(chRangeShort(it.d,fe.nbj))}</small></span></button>`;}
  if(it.k==='an'){const c=it.c;
    return `<button type="button" class="chrow an" data-act="lnk" data-t="perso" data-id="${esc(c.id)}"><span class="chdd"><small>${CH_JSC[chDow(it.d)]}</small><b>${it.d.j}</b></span><span class="chtx"><b>Anniversaire de ${esc(c.court||c.nom)}</b>${!c.naiss.env&&it.age>0?' '+chTag('an',it.age+' an'+(it.age>1?'s':'')):' '+chTag('an','Anniversaire')}</span></button>`;}
  return '';}

/* ---------- Univers › Chronique ---------- */
function chUniView(){
  if(S.uni==='evenement'||S.uni==='agenda'||S.uni==='scene'||S.uni==='campagne'){const f=S.fi&&S.fiches[S.fi];
    if(!f||!fiSee(f)){if(S.fichesReady){S.fi=null;S.uni='chron';}else return `<div class="card empty">Chargement…</div>`;}
    else return f.genre==='agenda'?chAgView(f):f.genre==='scene'?chScView(f):f.genre==='campagne'?chCpView(f):chEvView(f);}
  if(S.chPage==='fetes')return chFetesView();
  if(S.chPage==='ratt'&&chRatCan())return chRattView();
  S.chPage=null;return chView();}
function chNowLine(){const n=chNow(),E=canEdit();
  return `<div class="chnow ux2now"><span>${n?`Nous sommes le <b>${esc(chDateTxt(n))}</b>`:E?'<span class="muted">Date du jeu pas encore réglée</span>':''}</span>${E?`<button type="button" class="ibtn sm" data-act="chNowEd" aria-label="Régler la date du jeu">${ICON.crayon}</button>`:''}<span class="ux2sp"></span><button type="button" class="lnk" data-act="chPage" data-v="fetes">Fêtes ›</button></div>`;}
function chView(){
  let h=fiUniBack()+`<div class="pghead"><h2>Chronique</h2>${chCanEv()?`<button type="button" class="pbtn big" data-act="chEvNew" aria-label="Ajouter à la Chronique">+</button>`:''}</div>`;
  if(!S.fichesReady)return h+`<div class="card empty">Chargement…</div>`;
  h+=chNowLine();
  if(chRatCan()){const n=chRattProps().filter(r=>r.ev).length;if(n)h+=`<button type="button" class="chratt" data-act="chPage" data-v="ratt">Rattachements à vérifier <span class="bdg">${n}</span></button>`;}
  const T=S.chTs||[],P=S.chPj||[],CP=chCps(),nf=T.length+P.length+(S.chCp?1:0);
  const nEv=new Set(chItems({nodate:true}).filter(it=>it.k==='ev'||it.k==='ag').map(it=>it.f.id)).size;
  h+=`<div class="ux2tb chbar"><div class="seg chsw" role="group" aria-label="Affichage">${[['liste','Liste'],['mois','Mois'],['recit','Récit']].map(([v,l])=>`<button type="button" data-act="chV" data-v="${v}" aria-pressed="${S.chV===v}">${l}</button>`).join('')}</div>
    <details class="ux2flt chflt"${S.chFo?' open':''}><summary class="${nf?'on':''}">Filtres${nf?' · '+nf:''} ▾</summary><div class="ux2fltb">
      <div class="fimg">Types</div><div class="chtys">${CH_TF.map(([v,l])=>`<label class="chtyc"><input type="checkbox" data-chty="${v}"${T.includes(v)?' checked':''}><span class="chpil ${v}"></span>${l}</label>`).join('')}</div>
      <div class="fimg">PJ présents</div><div class="chpcs" role="group" aria-label="Filtrer par PJ">${chPJs().map(c=>chMed(c,P.includes(c.id),'chPj')).join('')}</div>
      ${CP.length?`<div class="fimg"><label for="chCpF">Campagne</label></div><select id="chCpF" data-chcpf="1"><option value="">Toutes</option><option value="hors"${S.chCp==='hors'?' selected':''}>Hors campagne</option>${CP.slice().sort((a,b)=>(a.nom||'').localeCompare(b.nom||'','fr')).map(c=>`<option value="c:${esc(c.id)}"${S.chCp==='c:'+c.id?' selected':''}>${esc(c.nom)}</option>${chActes(c).map((a,i)=>`<option value="a:${esc(c.id)}:${esc(a.id)}"${S.chCp==='a:'+c.id+':'+a.id?' selected':''}>— Acte ${ROMAN[i]||i+1} · ${esc(a.nom)}</option>`).join('')}`).join('')}</select>`:''}
      <div class="acts"><button type="button" class="btn" data-act="chFltOff">Tout effacer</button><button type="button" class="btn pri" data-act="chFltGo">Voir ${nEv} élément${nEv>1?'s':''}</button></div></div></details></div>`;
  h+=S.chV==='mois'?chMonth():S.chV==='recit'?chRecit():chList();
  return h;}
function chList(){const now=chNow(),ty=(S.chTs||[]).length?'x':'tout',pjf=(S.chPj||[]).length;
  let from=null,to=null;if(now){from={a:now.a,m:now.m,j:1};const nx=chAddM(from,1);to={a:nx.a,m:nx.m,j:chDim(nx.a,nx.m)};}
  const all=chItems({nodate:true}).filter(it=>it.k==='ev'||it.k==='ag');
  const extra=from&&!pjf&&!(S.chTs||[]).length?chItems({from,to}).filter(it=>it.k==='fe'||it.k==='an'):[];
  const L=[...all,...extra],nd=L.filter(it=>!it.d),D=L.filter(it=>it.d).sort(chSortDesc);
  if(!L.length)return `<div class="card empty">${ty!=='tout'||pjf?'Rien ne correspond à ces filtres.':'Aucun événement pour l\'instant.'+(chCanEv()?' Ajoute le premier avec « + ».':'')}</div>`;
  const G=[];for(const it of D){const k=it.d.a*100+it.d.m;let g=G.find(x=>x.k===k);if(!g){g={k,a:it.d.a,m:it.d.m,L:[]};G.push(g);}g.L.push(it);}
  const nk=now?now.a*100+now.m:null;if(now&&!G.some(g=>g.k===nk)){G.push({k:nk,a:now.a,m:now.m,L:[]});G.sort((x,y)=>y.k-x.k);}
  const nowKey=now?chKey(now):null,line=`<div class="chnowl" role="separator"><span>aujourd'hui · ${esc(CH_JSC[chDow(now||{a:2000,m:1,j:1})]+' '+(now?now.j:''))}</span></div>`;
  let h='';
  for(const g of G){let rows='',put=false;
    for(const it of g.L){const k=it.flou?chKey({...it.d,j:32}):chKey(it.d);if(g.k===nk&&!put&&k<=nowKey){rows+=line;put=true;}rows+=chRow(it);}
    if(g.k===nk&&!put)rows+=line;
    h+=`<div class="chmo"><span>${esc(chMo(g.m).replace(/^./,c=>c.toUpperCase())+' '+g.a)}</span><small>${g.L.length||''}</small></div><div class="chlst">${rows}</div>`;}
  if(nd.length)h+=`<div class="chmo"><span>Sans date</span><small>${nd.length}</small></div><div class="chlst">${nd.map(chRow).join('')}</div>`;
  return h;}
function chMonth(){const now=chNow();if(!S.chM){const b=now||chLast()&&chLast().debut||{a:1900,m:1};S.chM={a:b.a,m:b.m};}
  const M=S.chM,first={a:M.a,m:M.m,j:1},dim=chDim(M.a,M.m),off=(chDow(first)+6)%7,start=chAdd(first,-off),cells=Math.ceil((off+dim)/7)*7,end=chAdd(start,cells-1);
  const its=chItems({from:start,to:end}),flou=its.filter(it=>it.flou&&it.d.m===M.m&&it.d.a===M.a),span=its.filter(it=>!it.flou);
  span.sort((x,y)=>chKey(x.s)-chKey(y.s)||chDays(y.s,y.e)-chDays(x.s,x.e));
  /* une ligne (piste) par élément, gardée d'un jour à l'autre */
  const lanes=[];for(const it of span){let l=0;while(lanes[l]&&lanes[l].some(o=>!(chKey(o.e)<chKey(it.s)||chKey(o.s)>chKey(it.e))))l++;(lanes[l]=lanes[l]||[]).push(it);it.l=l;}
  const nk=now?chKey(now):null,sel=S.chDay;
  let h=`<div class="chmhd"><button type="button" class="chmn" data-act="chMo" data-v="-1" aria-label="Mois précédent">‹</button><b>${esc(chMo(M.m).replace(/^./,c=>c.toUpperCase())+' '+M.a)}</b><button type="button" class="chmn" data-act="chMo" data-v="1" aria-label="Mois suivant">›</button></div>`;
  if(now&&(now.a!==M.a||now.m!==M.m))h+=`<div style="text-align:center;margin:-4px 0 6px"><button type="button" class="lk" data-act="chMo" data-v="0">Revenir au mois du jeu</button></div>`;
  h+=`<div class="chcal" role="grid" aria-label="${esc(chMo(M.m)+' '+M.a)}">`+['L','M','M','J','V','S','D'].map(x=>`<div class="chwd" aria-hidden="true">${x}</div>`).join('');
  for(let i=0;i<cells;i++){const d=chAdd(start,i),k=chKey(d),out=d.m!==M.m,we=i%7>=5,ph=chPhase(d),wk=i%7===0;
    const here=span.filter(it=>chKey(it.s)<=k&&chKey(it.e)>=k),maxl=here.reduce((m,it)=>Math.max(m,it.l),-1);
    let bars='';for(let l=0;l<=Math.min(maxl,2);l++){const it=here.find(x=>x.l===l);if(!it){bars+='<i class="chb vide"></i>';continue;}
      const st=chKey(it.s)===k,en=chKey(it.e)===k,lab=st||wk;const t=it.k==='ev'?chCl(it.f):it.k;
      const nm=it.k==='ev'?(chNumOf(it.f)||it.f.nom)+(it.ns>1?' · '+chSuLab(it):''):it.k==='ag'?it.f.nom:it.k==='fe'?it.fe.nom:(it.c.court||'');
      bars+=`<i class="chb ${t}${st?' st':''}${en?' en':''}">${lab?esc(nm):'&nbsp;'}</i>`;}
    if(maxl>2)bars+=`<i class="chmore">+${here.filter(x=>x.l>2).length}</i>`;
    h+=`<button type="button" class="chc${out?' o':''}${we?' we':''}${k===nk?' now':''}${k===sel?' sel':''}" data-act="chDay" data-v="${k}" aria-label="${esc(chDateTxt(d))}${here.length?', '+here.length+' élément'+(here.length>1?'s':''):''}"><span class="chn">${d.j}</span>${ph?`<span class="chph" title="${ph[2]}" aria-hidden="true">${ph[1]}</span>`:''}${bars}</button>`;}
  h+=`</div><div class="chleg"><span><i class="sc"></i>Scénario</span><span><i class="in"></i>Interscénario</span><span><i class="fi"></i>Vie du fief</span><span><i class="au"></i>Autre</span><span><i class="ag"></i>Rendez-vous</span><span><i class="fe"></i>Fête</span><span><i class="an"></i>Anniversaire</span><span>○ ◐ ● ◑ lune</span></div>`;
  if(flou.length)h+=`<div class="chmo"><span>Courant ${esc(chMo(M.m))}</span><small>${flou.length}</small></div><div class="chlst">${flou.map(chRow).join('')}</div>`;
  const sk=sel;
  if(sk){const L=span.filter(it=>chKey(it.s)<=sk&&chKey(it.e)>=sk),d={a:Math.floor(sk/10000),m:Math.floor(sk/100)%100,j:sk%100},ph=chPhase(d);
    h+=`<div class="chmo"><span>${esc(chDateTxt(d).replace(/^./,c=>c.toUpperCase()))}</span><small>${ph?esc(ph[2]):''}</small></div>`+(L.length?`<div class="chlst">${L.map(chRow).join('')}</div>`:`<div class="muted small" style="padding:4px 2px">Rien ce jour-là.</div>`);}
  return h;}

/* ---------- Vue Récit (19/12) : campagnes › actes › événements, puis « Hors campagne » ---------- */
function chRcRow(f){const pl=chPlayed(f),ns=chSuites(f).length;
  return `<button type="button" class="chsc chrc" data-act="chOpen" data-id="${esc(f.id)}"><span class="chpil ${chCl(f)}" title="${esc(f.type||'Événement')}">${esc(chNumOf(f)||'')}</span><span class="chtx"><b>${esc(f.nom)}</b><small>${esc((chSpanShort(f)||'Sans date')+(ns>1?' · '+chPers(f).length+' périodes':''))}</small></span><span class="chst${pl?'':' av'}">${pl?'Joué':'À venir'}</span></button>`;}
function chRecit(){const T=S.chTs||[],pj=S.chPj||[],flt=!!(T.length||pj.length||S.chCp);
  const E=chEvs().filter(f=>(!T.length||T.includes(chCl(f)))&&(!pj.length||(f.pj||[]).some(x=>pj.includes(x)))&&chCpOk(f)).sort(chEvAsc);
  const last=c=>{let k=-1;for(const f of chCpEvs(c)){const s=chSpan(f),e=s.z||s.d;if(chOk(e))k=Math.max(k,chPerKey({debut:e}));}return k;};
  const C=chCps().filter(c=>!flt||E.some(f=>f.camp===c.id)||S.chCp==='c:'+c.id).sort((a,b)=>last(b)-last(a)||(a.nom||'').localeCompare(b.nom||'','fr'));
  let h=chCanEv()?`<div class="chrch"><button type="button" class="btn" data-act="chCpNew">+ Campagne</button></div>`:'';
  for(const c of C){const L=E.filter(f=>f.camp===c.id),A=chActes(c),all=chCpEvs(c),np=all.filter(chPlayed).length,sans=L.filter(f=>!A.some(a=>a.id===f.acte));
    h+=`<div class="card chcpc${c.vis==='rev'?'':' prep'}"><button type="button" class="chcph" ${lnkAttrs({t:'fiche',id:c.id})}><span class="chtx"><b>${esc(c.nom)}</b><small>${esc([chCpSpanTxt(all),A.length?'':(all.length?'sans actes':''),np+' joué'+(np>1?'s':'')+' sur '+all.length].filter(Boolean).join(' · '))}</small></span><span class="chev" aria-hidden="true">›</span></button>`;
    A.forEach((a,i)=>{const R=L.filter(f=>f.acte===a.id),k='cpa-'+a.id,fold=fiFolded(k);if(flt&&!R.length)return;
      h+=`<div class="chcpa${a.vis==='rev'?'':' prep'}"><button type="button" class="chcpab" data-act="fiFold" data-k="${esc(k)}" aria-expanded="${!fold}"><span>Acte ${ROMAN[i]||i+1} · ${esc(a.nom)}</span><small>${a.vis==='rev'?'':'Caché · '}${R.length}</small><span aria-hidden="true">${fold?'⌄':'⌃'}</span></button>${fold?'':R.map(chRcRow).join('')||'<div class="muted small chcpe">Aucun événement.</div>'}</div>`;});
    if(sans.length)h+=`${A.length?`<div class="chcpa"><div class="chcpab"><span>Sans acte</span><small>${sans.length}</small></div>`:'<div class="chcpa">'}${sans.map(chRcRow).join('')}</div>`;
    else if(!A.length&&!L.length)h+=`<div class="muted small chcpe">Aucun événement rattaché.</div>`;
    h+=`</div>`;}
  const H=S.chCp&&S.chCp!=='hors'?[]:E.filter(f=>!chEvCp(f));
  if(H.length)h+=`<div class="card chcpc"><div class="chcph"><span class="chtx"><b>Hors campagne</b></span><small class="muted">${H.length}</small></div><div class="chcpa">${H.map(chRcRow).join('')}</div></div>`;
  if(!C.length&&!H.length)h+=`<div class="card empty">${flt?'Rien ne correspond à ces filtres.':'Aucune campagne ni aucun événement pour l\'instant.'}</div>`;
  else if(!C.length&&!flt)h+=`<div class="muted small" style="margin:8px 2px">Aucune campagne pour l'instant.${chCanEv()?' Crée-la avec « + Campagne ».':''}</div>`;
  return h;}

/* ---------- Page d'une campagne (19/12) ---------- */
function chCpStep(f){const pl=chPlayed(f);
  return `<button type="button" class="chstp" data-act="chOpen" data-id="${esc(f.id)}"><span class="chdot${pl?' on':''}" aria-hidden="true"></span><span class="chpil ${chCl(f)}">${esc(chNumOf(f)||'')}</span><span class="chtx"><b>${esc(f.nom)}</b><small>${esc((chSpanShort(f)||'Sans date')+(chSuites(f).length>1?' · '+chPers(f).length+' périodes':'')+(pl?'':' · à venir'))}</small></span></button>`;}
function chCpView(c){const ed=chCanEv(),G=isGest(),A=chActes(c),all=chCpEvs(c).sort(chEvAsc),np=all.filter(chPlayed).length,comp=[];
  let h=`<div class="ux2top">${crumb(CR_UNI,['Chronique','data-act="chRecit"'],['Récit','data-act="chRecit"'])}<span class="ux2sp"></span>${G?(c.vis==='rev'?`<button type="button" class="ibtn" data-act="chCpEye" aria-label="Campagne révélée : la préparer (masquer)" title="Campagne révélée">${EYE_O}</button>`:`<button type="button" class="ibtn prepi" data-act="chCpEye" aria-label="Campagne préparée : la révéler" title="Campagne préparée">${EYE_C}</button>`):''}${ed?`<button type="button" class="ibtn" data-act="chCpEd" aria-label="Modifier la campagne">${ICON.crayon}</button>`:''}${chCpCanDel(c)?`<button type="button" class="ibtn del" data-act="chCpDel" data-v="ask" aria-label="Supprimer la campagne">${ICON.corbeille}</button>`:''}</div>`;
  if(G&&S.chCpRev===c.id)h+=`<div class="delconf ux2conf"><div><b>Révéler la campagne ?</b> Elle devient visible de toute la table ; ses actes préparés restent cachés.</div><div class="acts"><button class="btn" data-act="chCpEye" data-v="no">Annuler</button><button class="btn pri" data-act="chCpEye" data-v="ok">Révéler</button></div></div>`;
  if(S.chDelAsk===c.id)h+=`<div class="delconf"><div><b>Supprimer « ${esc(c.nom)} » ?</b> Ses ${all.length} événement${all.length>1?'s':''} ne sont pas supprimé${all.length>1?'s':''} : ${all.length>1?'ils perdent':'il perd'} seulement leur campagne et leur acte.</div><div class="acts"><button class="btn" data-act="chCpDel" data-v="no">Annuler</button><button class="btn danger" data-act="chCpDel" data-v="ok">Confirmer</button></div></div>`;
  h+=`<div class="card fihead chhead"><div class="chhm"><span class="muted small">Campagne${c.vis==='rev'?'':' · préparée'}</span></div><h2 class="finm">${esc(c.nom)}</h2><div class="small">${esc([chCpSpanTxt(all),A.length?A.length+' acte'+(A.length>1?'s':''):'',np+' joué'+(np>1?'s':'')+' sur '+all.length].filter(Boolean).join(' · '))}</div></div>`;
  if((c.desc||'').trim())h+=fiBlk('cp-desc','Résumé','',fiClamp(c.id+':desc',fiRich(c.desc)),{edit:ed?'chCpEd':''});else if(ed)comp.push(['Résumé','chCpEd','']);
  A.forEach((a,i)=>{const R=all.filter(f=>f.acte===a.id),n=R.filter(chPlayed).length;
    h+=fiBlk('cpa-'+a.id,'Acte '+(ROMAN[i]||i+1)+' · '+esc(a.nom),n+' / '+R.length+' joué'+(n>1?'s':''),((a.desc||'').trim()?`<div class="chcpd">${fiClamp(c.id+':a:'+a.id,fiRich(a.desc))}</div>`:'')+(R.length?`<div class="chstps">${R.map(chCpStep).join('')}</div>`:'<div class="muted small">Aucun événement dans cet acte.</div>'),
      {cls:a.vis==='rev'?'':'fihid',keepEye:G,eye:G?eyeBtn('chAcEye',`data-i="${esc(a.id)}"`,a.vis==='rev','Acte '+a.nom):'',edit:ed?'chAcEd':'',ea:` data-i="${esc(a.id)}"`});});
  const sans=all.filter(f=>!A.some(a=>a.id===f.acte));
  if(sans.length)h+=fiBlk('cp-sans',A.length?'Sans acte':'Événements',String(sans.length),`<div class="chstps">${sans.map(chCpStep).join('')}</div>`);
  else if(!all.length)h+=`<div class="card empty">Aucun événement rattaché.</div>`;
  if(ed)h+=`<div class="chpea chcpac"><button type="button" class="lnk" data-act="chAcEd" data-i="">+ Acte</button><button type="button" class="lnk" data-act="chCpAt">+ Rattacher un événement</button></div>`;
  const M=fiMentDedup(fiMentions('fiche',c.id),h);if(M.length)h+=fiBlk('ment','Mentions',String(M.length),fiMentionsHtml(M));
  return h+fiComp(comp);}

/* ---------- Fiche Événement ---------- */
function chEvView(f){const ed=chCanEv(),comp=[];
  /* Passe UX (A1, A5, Z1-2) : nom non répété dans le fil d'Ariane ; corbeille dans l'en-tête (confirmation en ligne) */
  const cp=chEvCp(f),ac=chEvActe(f); /* 19/12 : fil d'Ariane « Campagne › Acte » */
  let h=`<div class="ux2top">${crumb(CR_UNI,['Chronique','data-act="chBack"'],cp?[esc(cp.nom),lnkAttrs({t:'fiche',id:cp.id})]:null,ac?['Acte '+chActN(cp,ac)+' · '+esc(ac.nom),lnkAttrs({t:'fiche',id:cp.id})]:null)}<span class="ux2sp"></span>${ed?`<button type="button" class="ibtn" data-act="chEvEd" aria-label="Modifier l'événement">${ICON.crayon}</button>`:''}${ed&&isUser()?`<button type="button" class="ibtn del" data-act="chDelAsk" aria-label="Supprimer l'événement">${ICON.corbeille}</button>`:''}</div>`;
  if(ed&&S.chDelAsk===f.id)h+=`<div class="delconf"><div><b>Supprimer « ${esc(f.nom)} » ?</b> Les liens vers cet événement deviendront du texte simple et les sessions rattachées perdront leur lien.${(n=>n?` ${n>1?'Ses '+n+' scènes seront supprimées':'Sa scène sera supprimée'} aussi.`:'')(chScAll(f.id).length)}</div><div class="acts"><button class="btn" data-act="chDelNo">Annuler</button><button class="btn danger" data-act="chDelOk">Confirmer</button></div></div>`;
  const P=(f.pj||[]).map(id=>S.chars[id]).filter(c=>c&&vis(c));
  const im=illOf('fiche',f.id),ik=illId('fiche',f.id); /* 02/12 : illustration en tête, pleine largeur, grande image (à la demande) + Recadrer */
  if(im)h+=`<div class="ux2hero chhero"><div class="cadw"><button type="button" class="ux2heroimg${cadOk(f.cad)?' cad':''}" data-act="fiImg" data-id="${esc(ik)}" aria-label="Agrandir l'image de ${esc(f.nom)}"><img src="${bigSrc(ik,im)}" data-big="${esc(ik)}" alt=""${cadSt(f.cad)}></button>${cadCan('fiche',f)?cadBtn('fiche',f.id):''}</div></div>`;
  h+=`<div class="card fihead chhead"><div class="chhm"><span class="chpil ${chCl(f)}">${esc(chNumOf(f)||'')}</span><span class="muted small">${esc(f.type||'Événement')}</span></div><h2 class="finm">${esc(f.nom)}</h2>
    <div class="small">${esc(chPerTxt(f))}</div>
    ${P.length?`<div class="chpjs">${P.map(c=>{const ip=portrait(c);return `<button type="button" class="chpjp" data-act="lnk" data-t="perso" data-id="${esc(c.id)}">${ip?`<img src="${ip}" alt="">`:''}${esc(c.court||c.nom)}</button>`;}).join('')}</div>`:''}
    ${(f.lieux||'').trim()?`<div class="chkv"><span>Lieux</span><div>${fiInline(f.lieux)}</div></div>`:''}</div>`;
  if((f.desc||'').trim())h+=fiBlk('ev-desc','Résumé','',fiClamp(f.id+':desc',fiRich(f.desc)),{edit:ed?'chTxt':'',ea:' data-b="desc"'});else if(ed)comp.push(['Résumé','chTxt',' data-b="desc"']);
  if(chMulti(f)){const L=chPers(f),fl=chScFlt(f);h+=fiBlk('ev-per','Périodes',String(L.length),chScBar(f)+L.map((p,i)=>{const has=(p.desc||'').trim(),b=` data-act="chTxt" data-b="per" data-i="${esc(p.id)}"`,R=chScOf(f,fl).filter(s=>chScPi(s,f)===i),k='chp-'+p.id,fold=fiFolded(k); /* 17/12 : période repliable */
    return `<div class="chpe" id="chpe-${esc(p.id)}"><div class="chpeh"><button type="button" class="chpeb" data-act="fiFold" data-k="${esc(k)}" aria-expanded="${!fold}" aria-controls="chpb-${esc(p.id)}">${chPerTag(i+1,L.length)}${(p.nom||'').trim()?`<b>${esc(p.nom.trim())} <span class="muted small">· ${esc(chRangeMid(p.debut,p.duree))}</span></b>`:`<b>${esc(chRangeMid(p.debut,p.duree))}</b>`}${fold&&R.length?`<span class="muted small">${R.length} scène${R.length>1?'s':''}</span>`:''}</button>${ed&&has&&!fold?`<button type="button" class="ibtn sm"${b} aria-label="Modifier le résumé de la période ${i+1}">${ICON.crayon}</button>`:''}<button type="button" class="rbchev" data-act="fiFold" data-k="${esc(k)}" tabindex="-1" aria-hidden="true">${fold?'⌄':'⌃'}</button></div>${fold?'':`<div id="chpb-${esc(p.id)}">${has?fiClamp(f.id+':per:'+p.id,fiRich(p.desc)):''}${R.length?`<div class="chscs">${R.map(s=>chScRow(s,f)).join('')}</div>`:''}${ed?`<div class="chpea">${has?'':`<button type="button" class="lnk"${b} aria-label="Ajouter le résumé de la période ${i+1}">+ Résumé</button>`}<button type="button" class="lnk" data-act="chScNew" data-ev="${esc(f.id)}" data-p="${esc(p.id)}" aria-label="Ajouter une scène à la période ${i+1}">+ Scène</button></div>`:''}</div>`}</div>`;}).join(''));}
  else{const R=chScOf(f,chScFlt(f)),at=` data-ev="${esc(f.id)}"`;if(chScAll(f.id).length)h+=fiBlk('ev-sc','Scènes',String(chScAll(f.id).length),chScBar(f)+`<div class="chscs">${R.map(s=>chScRow(s,f)).join('')}</div>`,{hplus:ed?'chScNew':'',hpa:at,hlab:'une scène'});else if(ed)comp.push(['Scène','chScNew',at]);}
  h+=emBlk(f); /* 22/12 : scènes à embranchements en cours */
  h+=caOnMap('fiche',f.id);
  const S2=chSessOf(f.id);
  if(S2.length)h+=fiBlk('ev-xp','Sessions et XP',String(S2.length),S2.map(e=>{const by={};for(const en of e.entries||[]){const c=S.chars[en.perso];if(!c||c.type!=='PJ'||!vis(c)||!en.montant)continue;by[c.id]=(by[c.id]||0)+en.montant;}
    const xp=orderPJ(Object.keys(by)).map(id=>esc(S.chars[id].court)+' <b class="xpn">+'+by[id]+'</b>').join(' · ');
    return `<div class="chses"><div><b>${chSessT(e)}</b><div class="muted small">${[e.date?fmtDate(e.date):e.textuelle?'Session textuelle':'',esc(evType(e))].filter(Boolean).join(' · ')}</div></div><div class="small">${xp||'<span class="muted">pas d\'XP</span>'}</div></div>`;}).join(''));
  const M=fiMentDedup(fiMentions('fiche',f.id),h); /* lot 4 : sans ce qui est déjà lié plus haut */
  if(M.length)h+=fiBlk('ment','Mentions',String(M.length),fiMentionsHtml(M));
  return h+fiComp(comp);}
const chSessOf=id=>S.events.filter(e=>e.session&&e.evt===id);
/* ---------- Scènes (17/12) : sous-entrées d'un événement — fiche de genre « scene » : {ev, per (facultatif), nom, debut, pj[], desc} ---------- */
const chScAll=id=>fiAll().filter(s=>s.genre==='scene'&&s.ev===id&&fiSee(s));
/* Période d'une scène : celle choisie si elle existe encore, sinon d'après la date */
function chScPi(s,f){const P=chPers(f);if(P.length<2)return 0;const i=P.findIndex(p=>p.id===s.per);if(i>=0)return i;if(!chOk(s.debut))return 0;
  const k=chPerKey(s);let r=0;P.forEach((p,n)=>{if(chPerKey(p)<=k)r=n;});return r;}
const chScOf=(f,pj)=>chScAll(f.id).filter(s=>!pj||(s.pj||[]).includes(pj)).sort((a,b)=>chScPi(a,f)-chScPi(b,f)||chPerKey(a)-chPerKey(b)||String(a.cree||'').localeCompare(String(b.cree||''))||String(a.id).localeCompare(String(b.id)));
const chScPjs=s=>orderPJ((s.pj||[]).filter(id=>S.chars[id]&&vis(S.chars[id])));
/* PJ de l'événement : base du raccourci « Tous » et du repère « Tous les PJ » */
const chScRef=f=>{const L=((f&&f.pj)||[]).filter(id=>S.chars[id]&&vis(S.chars[id]));return L.length?L:chPJs().map(c=>c.id);};
const chScFull=(s,f)=>{const R=chScRef(f);return R.length>2&&R.every(id=>(s.pj||[]).includes(id));};
const chScWho=(s,f)=>chScFull(s,f)?'Tous les PJ':chScPjs(s).map(id=>S.chars[id].court||S.chars[id].nom).join(', ');
/* Filtre par PJ, propre à un événement ; un PJ sans scène = pas de filtre */
const chScFlt=f=>S.chScF&&f&&S.chScF.ev===f.id&&chScAll(f.id).some(s=>(s.pj||[]).includes(S.chScF.pj))?S.chScF.pj:'';
function chScBar(f){const A=chScAll(f.id),pj=orderPJ([...new Set(A.flatMap(chScPjs))]),fl=chScFlt(f);if(pj.length<2)return '';const n=chScOf(f,fl).length;
  return `<div class="chscf" role="group" aria-label="Filtrer les scènes par PJ"><button type="button" class="chip" data-act="chScF" data-ev="${esc(f.id)}" data-v="" aria-pressed="${!fl}">Tous</button>${pj.map(id=>chMed(S.chars[id],fl===id,'chScF').replace('data-v=','data-ev="'+esc(f.id)+'" data-v=')).join('')}</div><div class="muted small chscn" aria-live="polite">${n} scène${n>1?'s':''}${fl?' avec '+esc(S.chars[fl].court||S.chars[fl].nom):''}</div>`;}
/* 19/12 : scène sur plusieurs jours (s.duree, seulement avec un jour) */
const chScDu=s=>s&&chOk(s.debut)&&s.debut.j?Math.max(1,+s.duree||1):1;
function chScRow(s,f){const d=s.debut,ok=chOk(d),L=chScPjs(s),n=chScDu(s),e=n>1?chEnd(d,n):null;
  return `<button type="button" class="chsc" data-act="chScGo" data-id="${esc(s.id)}"><span class="chdd${e?' chdd2':''}">${ok?(e?(e.m===d.m?`<b>${d.j}–${e.j}</b><small>${esc(chMo(d.m))}</small>`:`<b>${d.j}</b><small>${esc(chMo(d.m).slice(0,4))}. › ${esc(chMo(e.m).slice(0,4))}.</small>`):`<b>${d.j||'—'}</b><small>${esc(chMo(d.m))}</small>`):'<b>?</b>'}</span><span class="chtx"><b>${esc(s.nom)}</b><small>${esc(chScWho(s,f))}</small></span><span class="chavs" aria-hidden="true">${chScFull(s,f)?`<span class="chav">${L.length}</span>`:L.map(chAv).join('')}</span></button>`;}
function chScView(s){const f=S.fiches[s.ev]||null,ed=chCanEv(),fl=f?chScFlt(f):'',all=f?chScOf(f,''):[s];let L=f?chScOf(f,fl):[s],fil=!!fl;if(!L.some(x=>x.id===s.id)){L=all;fil=false;}
  const i=L.findIndex(x=>x.id===s.id),pv=L[i-1],nx=L[i+1],P=f?chPers(f):[];
  let h=`<div class="ux2top">${crumb(CR_UNI,['Chronique','data-act="uni" data-v="chron"'],f?[esc(f.nom),`data-act="chScUp" data-id="${esc(f.id)}"`]:null)}<span class="ux2sp"></span>${ed?`<button type="button" class="ibtn" data-act="chScEd" aria-label="Modifier la scène">${ICON.crayon}</button><button type="button" class="ibtn del" data-act="chScDel" data-v="ask" aria-label="Supprimer la scène">${ICON.corbeille}</button>`:''}</div>`;
  if(ed&&S.chDelAsk===s.id)h+=`<div class="delconf"><div><b>Supprimer la scène « ${esc(s.nom)} » ?</b> Son texte sera perdu ; les liens vers elle deviendront du texte simple.</div><div class="acts"><button class="btn" data-act="chScDel" data-v="no">Annuler</button><button class="btn danger" data-act="chScDel" data-v="ok">Confirmer</button></div></div>`;
  h+=`<div class="card fihead chhead"><div class="chhm">${f?`<span class="chpil ${chCl(f)}">${esc(chNumOf(f)||'')}</span>${P.length>1?chPerTag(chScPi(s,f)+1,P.length):''}`:''}<span class="muted small">${esc(chOk(s.debut)?chRangeTxt(s.debut,chScDu(s)):'Sans date')}</span></div><h2 class="finm">${esc(s.nom)}</h2>
    <div class="chpjs">${chScPjs(s).map(id=>{const c=S.chars[id],ip=portrait(c);return `<button type="button" class="chpjp" data-act="lnk" data-t="perso" data-id="${esc(id)}">${ip?`<img src="${ip}" alt="">`:''}${esc(c.court||c.nom)}</button>`;}).join('')}</div></div>`;
  h+=`<div class="card chread">${(s.desc||'').trim()?fiRich(s.desc):`<div class="muted small">Pas encore de texte.${ed?' Ajoute-le avec le crayon.':''}</div>`}</div>`;
  if(L.length>1)h+=`<nav class="chscnav" aria-label="Scènes">${pv?`<button type="button" class="btn" data-act="chScGo" data-id="${esc(pv.id)}"><small>‹ Précédente</small><b>${esc(pv.nom)}</b></button>`:'<span></span>'}${nx?`<button type="button" class="btn chnx" data-act="chScGo" data-id="${esc(nx.id)}"><small>Suivante ›</small><b>${esc(nx.nom)}</b></button>`:'<span></span>'}</nav><div class="muted small chscpos">Scène ${i+1} sur ${L.length}${fil?` avec ${esc(S.chars[fl].court||S.chars[fl].nom)} · <button type="button" class="lnk" data-act="chScF" data-ev="${esc(f.id)}" data-v="">Suivre toutes les scènes</button>`:''}</div>`;
  const M=fiMentDedup(fiMentions('fiche',s.id),h);if(M.length)h+=fiBlk('ment','Mentions',String(M.length),fiMentionsHtml(M));
  return h;}
/* Appui sur une notification : adresse #sc-<scène> */
function chScHashGo(){const id=window.__openSc;if(!id||!S.ready||!S.fichesReady||!S.playersReady||!S.id||S.id.state!=='ok')return;window.__openSc=null;if(lnkOk({t:'fiche',id})){navGo({t:'fiche',id});window.scrollTo(0,0);}}
function chAgView(f){const p=S.players[f.par];
  let h=`<div class="ux2top">${crumb(CR_UNI,['Chronique','data-act="chBack"'])}<span class="ux2sp"></span>${chCanAg(f)?`<button type="button" class="ibtn" data-act="chAgEd" aria-label="Modifier le rendez-vous">${ICON.crayon}</button><button type="button" class="ibtn del" data-act="chDelAsk" aria-label="Supprimer le rendez-vous">${ICON.corbeille}</button>`:''}</div>`;
  if(chCanAg(f)&&S.chDelAsk===f.id)h+=`<div class="delconf"><div><b>Supprimer « ${esc(f.nom)} » ?</b> Le rendez-vous sera retiré de l'agenda.</div><div class="acts"><button class="btn" data-act="chDelNo">Annuler</button><button class="btn danger" data-act="chDelOk">Confirmer</button></div></div>`;
  h+=`<div class="card fihead chhead"><div class="chhm"><span class="chpil ag"></span><span class="muted small">Rendez-vous</span></div><h2 class="finm">${esc(f.nom)}</h2><div class="small">${esc(chRangeTxt(f.debut,f.duree))}</div>${p?`<div class="muted small" style="margin-top:4px">Ajouté par ${esc(p.nom)}</div>`:''}
    ${(f.desc||'').trim()?`<div style="margin-top:8px">${fiRich(f.desc)}</div>`:''}
</div>`;
  return h;}

/* ---------- Fêtes ---------- */
function chFetesView(){const E=canEdit(),a=(chNow()||{a:new Date().getFullYear()}).a,L=chFetes().filter(chFeSee).slice().sort((x,y)=>chFeOrd(x)-chFeOrd(y));
  let h=crumb(CR_UNI,['Chronique','data-act="chPage" data-v=""'],[''])+`<h2 style="margin-top:2px">Fêtes</h2>`;
  h+=`<div class="plst">${L.map(f=>{const d=chFeDate(f,a),sub=(f.mode==='calc'?CH_CALC[f.calc||0][1]+' · ':'')+chRangeShort(d,f.nbj)+' en '+a+(f.surch&&f.surch[a]?' (date modifiée)':'');
    return `<div class="chfer${f.vis===false?' prep':''}"><button type="button" class="pli" data-act="chFeOpen" data-id="${esc(f.id)}" data-a="${a}"><span class="ptx"><b>${esc(f.nom)}</b><small>${esc(sub)}</small></span></button>${isGest()?eyeBtn('chFeEye',`data-id="${esc(f.id)}"`,f.vis!==false,'Fête '+f.nom):''}</div>`;}).join('')}</div>`;
  if(E)h+=`<button type="button" class="addl" data-act="chFeNew">+ Nouvelle fête</button>`;
  h+=`<div class="muted small" style="margin-top:8px">${E?'Fête cachée (œil fermé) : visible de la gestion seulement. ':''}Solstices et équinoxes : date calculée chaque année ; les autres fêtes reviennent à la même date.${E?'':' Les fêtes se modifient par le MJ et la gestion.'}</div>`;
  return h;}

/* ---------- Rattachements des sessions du journal d'XP ---------- */
const CH_RE_S=/^\s*S\.?\s*0*(\d+)/i,CH_RE_I=/^\s*\[\s*Int\.?\s*0*(\d+)\s*\]/i,CH_RE_F=/^\s*\(\s*0*(\d+)\s*\)/;
/* lot 4 : événement prérempli à partir d'une session (numéro tiré de l'intitulé, titre, type, PJ présents, date du jeu actuelle) */
function chEvAuto(e){const sn=chSessNum(e),p=n=>String(n).padStart(3,'0');
  const num=sn?(sn.type==='Scénario'?String(sn.n).padStart(2,'0')+'.':sn.type==='Interscénario'?'['+p(sn.n)+']':'('+p(sn.n)+')'):'';
  const nom=String(e.titre||'').replace(CH_RE_I,'').replace(CH_RE_S,'').replace(CH_RE_F,'').replace(/^\s*\.\s*/,'').trim()||String(e.titre||'').trim()||'Événement';
  const ty=sn?sn.type:(e.type||evType(e)),n=chNow(),now=new Date().toISOString();
  const f={id:fiRid('f-'),genre:'evenement',vis:'rev',eye:{desc:true,sait:true},desc:'',notes:'',par:ME||'',cree:now,nom,num,type:CH_TYPES.includes(ty)?ty:'Interscénario',duree:1,pj:(e.pj||[]).filter(id=>S.chars[id]),lieux:''};
  if(n)f.debut={a:n.a,m:n.m,j:n.j};return f;}
const chEvOpts=()=>chEvs().slice().sort((a,b)=>(chKey(b.debut)||0)-(chKey(a.debut)||0)||String(b.num||'').localeCompare(String(a.num||'')));
function chSessNum(e){{const f=e.evt&&S.fiches&&S.fiches[e.evt];const x=f&&chEvNum(f);if(x)return x;}const t=e.titre||'';let m=t.match(CH_RE_I);if(m)return {type:'Interscénario',n:+m[1]};m=t.match(CH_RE_S);if(m)return {type:'Scénario',n:+m[1]};m=t.match(CH_RE_F);if(m)return {type:'Vie du fief',n:+m[1]};return null;}
function chEvNum(f){if(f&&f.n>0&&CH_TCL[f.type])return {type:f.type,n:+f.n}; /* UX1 : numéro entier par type */
  const t=(f.num||'').trim();let m=t.match(/^\[\s*0*(\d+)\s*\]/);if(m)return {type:'Interscénario',n:+m[1]};m=t.match(/^\(\s*0*(\d+)\s*\)/);if(m)return {type:'Vie du fief',n:+m[1]};m=t.match(/^0*(\d+)\s*\.?$/);if(m)return {type:'Scénario',n:+m[1]};return null;}
const chBare=t=>nrm(String(t||'').replace(CH_RE_I,'').replace(CH_RE_S,'').replace(/^\s*\.\s*/,'').replace(/\s*[—–-]\s*[ée]pilogue.*$/i,'').replace(/\s*part\.?\s*\d+\s*$/i,'').replace(/[^\p{L}\p{N} ]/gu,' ').replace(/\s+/g,' ').trim());
/* UX3 : rattacher une session est ouvert à tout joueur identifié (les joueurs créent les sessions) */
const chRatCan=()=>isUser()&&!S.visit;
function chRattProps(){const E=chEvs(),out=[];
  for(const e of S.events){if(!e.session||e.rattrapage)continue;if(e.evt&&S.fiches[e.evt])continue;
    const sn=chSessNum(e);let ev=null;
    if(sn)ev=E.find(f=>{const x=chEvNum(f);return x&&x.type===sn.type&&x.n===sn.n;})||null;
    if(!ev){const b=chBare(e.titre);if(b)ev=E.find(f=>chBare(f.nom)===b)||null;}
    out.push({e,sn,ev});}
  return out;}
function chRattView(){const R=chRattProps();if(!S.chRat)S.chRat={sel:{},chk:{}};const st=S.chRat,E=chEvs().slice().sort((a,b)=>(chKey(a.debut)||0)-(chKey(b.debut)||0));
  let h=crumb(CR_UNI,['Chronique','data-act="chPage" data-v=""'],[''])+`<h2 style="margin-top:2px">Rattachements proposés</h2>
    <div class="muted small" style="margin-bottom:8px">Sessions du journal d'XP sans événement. Rapprochement par numéro (« S03. » ↔ « 03. », « [Int. 012] » ↔ « [012] »), sinon par titre. Rien n'est rattaché sans validation.</div>`;
  if(!R.length)return h+`<div class="card empty">Toutes les sessions sont rattachées.</div>`;
  const opts=sel=>`<option value="">— aucun —</option>`+E.map(f=>`<option value="${esc(f.id)}"${f.id===sel?' selected':''}>${esc(chEvLab(f))}</option>`).join('');
  h+=`<div class="card chrat">`+R.map(r=>{const id=r.e.id,sel=id in st.sel?st.sel[id]:(r.ev?r.ev.id:''),chk=id in st.chk?st.chk[id]:!!r.ev;
    return `<div class="chratr"><label class="chratc"><input type="checkbox" data-chrk="${esc(id)}"${chk&&sel?' checked':''}${sel?'':' disabled'} aria-label="Rattacher ${esc(r.e.titre)}"></label><div class="chratt"><b>${esc(r.e.titre)}</b><div class="muted small">${[r.e.date?fmtDate(r.e.date):'',esc(evType(r.e))].filter(Boolean).join(' · ')}</div>
      <select data-chrs="${esc(id)}" aria-label="Événement pour ${esc(r.e.titre)}">${opts(sel)}</select>${!r.ev?`<button type="button" class="addl" data-act="chEvFromS" data-id="${esc(id)}">Créer l'événement</button>`:''}</div></div>`;}).join('')+`</div>`;
  const n=R.filter(r=>{const id=r.e.id,sel=id in st.sel?st.sel[id]:(r.ev?r.ev.id:''),chk=id in st.chk?st.chk[id]:!!r.ev;return chk&&sel;}).length;
  h+=`<div class="actions"><button class="btn" data-act="chPage" data-v="">Plus tard</button><button class="btn pri" data-act="chRatOk"${n?'':' disabled'}>Valider les ${n} coché${n>1?'s':''}</button></div>`;
  return h;}
document.addEventListener('change',ev=>{const t=ev.target;if(!t||!t.dataset||!S.chRat)return;
  if(t.dataset.chrs!==undefined){S.chRat.sel[t.dataset.chrs]=t.value;if(t.value)S.chRat.chk[t.dataset.chrs]=true;S._force=true;render();}
  else if(t.dataset.chrk!==undefined){S.chRat.chk[t.dataset.chrk]=t.checked;S._force=true;render();}});

/* ---------- Ligne de session (journal d'XP) ---------- */
function chSessLine(e){const f=e.evt&&S.fiches[e.evt],E=canEdit();if(!f&&!E)return '';
  return `<div class="chsl${f&&CH_TCL[f.type]?' '+CH_TCL[f.type]:''}">${f?`${CH_SAB} ${lk({t:'fiche',id:f.id},(chNumOf(f)?chNumOf(f)+' · ':'')+(f.nom||''))}`:''}${E?` <button type="button" class="chslb" data-act="chRat" data-id="${esc(e.id)}">${f?'changer':'Rattacher à un événement'}</button>`:''}</div>`;}

/* ---------- Fiche de personnage : âge (onglet Fiche) et Feuilleton (onglet Chronique) ---------- */
function chAgeBlk(c){const t=chAgeTxt(c),ed=canEditC(c);if(!t&&!ed)return '';
  const line=t?`<b>${esc(t.age||'')}</b>${t.age&&t.naiss?' <span class="muted">· </span>':''}${t.naiss?`<span class="muted">${esc(t.naiss)}</span>`:''}`:'';
  return `<div class="chage">${t?`<span class="chagel">Âge</span><span class="chagev">${line}</span>${ed?`<button type="button" class="ibtn" data-act="chNa" data-id="${esc(c.id)}" aria-label="Modifier l'âge">✎</button>`:''}`:`<button type="button" class="addl" style="margin-top:0" data-act="chNa" data-id="${esc(c.id)}">+ Âge</button>`}</div>`;}
function chFeuil(c){const L=chEvs().filter(f=>(f.pj||[]).includes(c.id)||chScAll(f.id).some(s=>(s.pj||[]).includes(c.id))).sort((a,b)=>(chKey(b.debut)||0)-(chKey(a.debut)||0));
  if(!L.length)return `<div class="muted small" style="padding:6px 2px">Aucun événement pour l'instant.</div>`;
  const ex=t=>String(t||'').split('\n').filter(l=>!/^\s*(@\[perso:[^\]]*\]\s*)+$/.test(l)).join('\n').replace(/^##\s+|^\s*(\*\s*){3,}$/gm,'').replace(FI_TOK,(m,ty,id,nom)=>nom).replace(/\s+/g,' ').trim(); /* UX1 : sans la ligne des joueurs / personnages venue de Kanka */
  return `<div class="muted small" style="margin:2px 0 6px">${L.length} événement${L.length>1?'s':''} vécu${L.length>1?'s':''} · du plus récent au plus ancien</div><div class="card chfeu">`+L.map(f=>{const txt=(f.desc||'').trim()?f.desc:chMulti(f)?chPers(f).map(p=>p.desc||'').join('\n'):'',oth=(f.pj||[]).filter(x=>x!==c.id).map(x=>S.chars[x]).filter(x=>x&&vis(x)).map(x=>x.court);
    return `<button type="button" class="chfu" data-act="lnk" data-t="fiche" data-id="${esc(f.id)}"><span class="chsq ${CH_TCL[f.type]||''}">${esc(chNumOf(f)||'—')}</span><span class="chtx"><b>${esc(f.nom)}</b><small>${esc([chOk(f.debut)?chEvShort(f,true):'sans date',oth.length?'avec '+oth.join(', '):'seul'].join(' · '))}</small>${txt.trim()?`<span class="chex">${esc(ex(txt))}</span>`:''}</span></button>${(R=>R.length?`<div class="chfsc">${R.map(s=>`<button type="button" class="lnk" data-act="chScGo" data-id="${esc(s.id)}" data-pj="${esc(c.id)}">${chOk(s.debut)?`<span class="muted">${esc(chRangeShort(s.debut,chScDu(s)))} ·</span> `:''}${esc(s.nom)}</button>`).join('')}</div>`:'')(chScOf(f,c.id))}`;}).join('')+`</div>`;}

/* ---------- Accueil : bandeau « Dans le jeu » ---------- */
function chHomeBits(){const now=chNow();if(!now)return null;const B=[];
  for(let i=0;i<=2;i++){const d=chAdd(now,i),ph=chPhase(d);if(ph&&ph[0]!=='nl'){B.push(ph[2]+(i===0?' aujourd\'hui':i===1?' demain':' dans 2 jours'));break;}}
  let best=null;for(const f of chFetes()){if(!chFeSee(f)||f.vis===false)continue;for(const a of [now.a,now.a+1]){const d=chFeDate(f,a),e=chEnd(d,f.nbj);if(chKey(e)<chKey(now))continue;const n=Math.max(0,chDays(now,d));if(!best||n<best.n)best={f,n};break;}}
  if(best)B.push(best.f.nom+(best.n===0?' aujourd\'hui':best.n===1?' demain':' dans '+best.n+' jours'));
  let an=null;for(const c of chAnnivChars()){for(const a of [now.a,now.a+1]){const d={a,m:c.naiss.m,j:Math.min(c.naiss.j,chDim(a,c.naiss.m))};const n=chDays(now,d);if(n<0)continue;if(n<=30&&(!an||n<an.n))an={c,n,d};break;}}
  if(an)B.push('Anniversaire de '+(an.c.court||an.c.nom)+(an.n===0?' aujourd\'hui':an.n===1?' demain':' le '+chJ(an.d.j)));
  return {now,B:B.slice(0,3)};}

/* ---------- Fenêtres ---------- */
['chEv','chTxt','chAg','chNow','chFe','chFeV','chNa','chRatS','chSc','chCp','chAc','chCpAt','emPv'].forEach(k=>FI_DLG.add(k));
['chEv','chTxt','chAg','chFe','chSc','chCp','chAc'].forEach(k=>FI_ED.add(k));
const chDateFields=(g,p,lab,req)=>`<div class="field"><span class="flab">${lab}</span><div class="jrdt"><input type="number" min="1" max="31" inputmode="numeric" data-fin="${p}j" value="${esc(g[p+'j']||'')}" aria-label="Jour" placeholder="jour"><select data-fin="${p}m" aria-label="Mois"><option value="">— mois —</option>${JR_MOIS.map((m,i)=>`<option value="${i+1}"${String(g[p+'m'])===String(i+1)?' selected':''}>${m}</option>`).join('')}</select><input type="number" min="1" inputmode="numeric" data-fin="${p}a" value="${esc(g[p+'a']||'')}" aria-label="Année" placeholder="année"></div><div class="muted small" data-chprev="${p}">${esc(chPrevTxt(g,p,req))}</div></div>`;
function chDateOf(g,p){const a=parseInt(g[p+'a'],10),m=parseInt(g[p+'m'],10),j=parseInt(g[p+'j'],10);if(!(a>0)||!(m>=1&&m<=12))return null;const o={a,m};if(j>0)o.j=j;return o;}
function chPrevTxt(g,p,req){const d=chDateOf(g,p);if(!d)return req||'';if(d.j&&d.j>chDim(d.a,d.m))return 'Ce jour n\'existe pas dans ce mois.';return chDateTxt(d).replace(/^./,c=>c.toUpperCase());}
const chEdField=(g,lab,hint)=>`<div class="field"><span class="flab">${lab}</span><div class="fiedw"><div id="fiEd" class="fied jrfied" contenteditable="true" role="textbox" aria-multiline="true" aria-label="${esc(lab.replace(/<[^>]+>/g,''))}" spellcheck="true">${fiEdHtml(g.txt)}</div><div id="fiSug" class="fisug" role="listbox" hidden></div></div><div class="muted small">${hint||FI_MEP}</div></div>`;
/* Plusieurs éditeurs dans une fenêtre (17/12) : celui qui a le curseur porte l'identifiant fiEd ; textes dans g.txts, clé active g.ek */
const chMulEd=(g,k,lab,hint)=>{const on=g.ek===k;return `<div class="field"><span class="flab">${lab}</span><div class="fiedw"><div ${on?'id="fiEd" ':''}class="fied jrfied" data-ek="${k}" contenteditable="true" role="textbox" aria-multiline="true" aria-label="${esc(lab.replace(/<[^>]+>/g,''))}" spellcheck="true">${fiEdHtml(g.txts[k]||'')}</div><div ${on?'id="fiSug" ':''}class="fisug" role="listbox" hidden></div></div>${hint?`<div class="muted small">${hint}</div>`:''}</div>`;};
function chEdKeep(g){if(!g||!g.txts)return;document.querySelectorAll('#sheetRoot .fied[data-ek]').forEach(el=>{if(el.dataset.ek in g.txts)g.txts[el.dataset.ek]=fiSer(el);});}
document.addEventListener('focusin',ev=>{const t=ev.target,g=S.dlg;if(!t||!t.dataset||!t.dataset.ek||!g||!g.txts||t.id==='fiEd')return;const o=document.getElementById('fiEd');
  if(o){g.txts[g.ek]=fiSer(o);o.removeAttribute('id');const b=document.getElementById('fiSug');if(b){b.hidden=true;b.innerHTML='';b.removeAttribute('id');}}
  FI_AT=null;t.id='fiEd';const b=t.parentNode.querySelector('.fisug');if(b)b.id='fiSug';g.ek=t.dataset.ek;g.txt=fiSer(t);const w=t.closest('.fiedw'),tl=document.querySelector('#sheetRoot .gatool');if(w&&tl){w.before(tl);edBtnSync(tl);}});
const chErr=g=>g.err?`<div class="small" role="alert" style="color:var(--bad)">${esc(g.err)}</div>`:'';
const chSeg=(k,v,opts,l)=>`<div class="field"><span class="flab">${l}</span><div class="seg" role="group" aria-label="${esc(l)}">${opts.map(([o,t])=>`<button type="button" data-act="chSet" data-k="${k}" data-v="${esc(o)}" aria-pressed="${String(v)===String(o)}">${t}</button>`).join('')}</div></div>`;
function chSheet(g){
  if(g.kind==='chEv'){const f=g.id&&S.fiches[g.id];if(!chCanEv()||(g.id&&!f))return null;const pjs=Object.values(S.chars).filter(c=>c.type==='PJ'&&((vis(c)&&actif(c))||g.pj.includes(c.id)));
    return fiShell(g,f?'Modifier l\'événement':'Ajouter à la Chronique',`<h2>${f?'Modifier l\'événement':'Ajouter à la Chronique'}</h2>
      ${f&&canEdit()&&CH_TCL[g.type]&&g.type===f.type?`<div class="chnf"><div class="field"><label for="chNum">Numéro</label><input id="chNum" type="text" inputmode="numeric" data-fin="num" value="${esc(g.num)}" autocomplete="off"></div><div class="field"><label for="jrNm">Titre</label><input id="jrNm" type="text" data-fin="nom" value="${esc(g.nom)}" autocomplete="off"></div></div>`:`<div class="field"><label for="jrNm">Titre</label><input id="jrNm" type="text" data-fin="nom" value="${esc(g.nom)}" autocomplete="off"></div>${CH_TCL[g.type]&&(!f||g.type!==f.type)&&!g.sess?`<div class="muted small">Numéro attribué automatiquement : ${esc(chPad(g.type,xpNextN(g.type)))}</div>`:''}`}
      ${chSeg('type',g.type,(f?CH_TYPES:CH_TYP2).map(t=>[t,t]),'Type')}
      ${chCpFields(g)}
      ${chPerFields(g)}
      <div class="field"><span class="flab">PJ impliqués</span><div class="jrparts">${pjs.map(c=>{const on=g.pj.includes(c.id);return `<button type="button" class="jrpc${on?' on':''}" data-act="chPjT" data-v="${esc(c.id)}" aria-pressed="${on}">${esc(c.court||c.nom)}</button>`;}).join('')}</div></div>
      ${chMulEd(g,'lieux','Lieux <span class="muted">— facultatif</span>','Tape <b>@</b> pour lier une fiche Lieu, ou écris simplement le nom.')}
      ${f?`<div class="field"><label>Image</label>${illEdit('fiche',f.id,f.nom)}</div>`:''}
      ${chErr(g)}
      ${g.ovAsk?`<div class="delconf" role="alert"><div><b>Des périodes se chevauchent.</b> Une période commence avant la fin de la précédente.</div><div class="acts"><button type="button" class="btn" data-act="chEvSave" data-ov="1">Enregistrer quand même</button></div></div>`:''}
      <div class="actions"><button class="btn" data-act="closeSheet">Annuler</button><button class="btn pri" data-act="chEvSave">${f?'Enregistrer':'Créer'}</button></div>
      `);}
  if(g.kind==='emPv')return emPvSheet(g);
  if(g.kind==='chSc'){const s=g.id&&S.fiches[g.id],f=S.fiches[g.ev];if(!chCanEv()||!f||(g.id&&!s))return null;if(g.emb&&!emCan())g.emb='';const P=chPers(f),R=chScRef(f),pjs=orderPJ([...new Set([...chPJs().map(c=>c.id),...R,...g.pj.filter(id=>S.chars[id])])]).map(id=>S.chars[id]),tous=R.length&&R.every(id=>g.pj.includes(id));
    return fiShell(g,s||g.emId?'Modifier la scène':'Nouvelle scène',`<div><h2>${s||g.emId?'Modifier la scène':'Nouvelle scène'}</h2><div class="muted small">${esc(chEvLab(f))}</div></div>
      ${!s&&!g.emId&&emCan()?chSeg('emb',g.emb||'',[['','Texte simple'],['1','À embranchements']],'Type de scène'):''}
      <div class="field"><label for="jrNm">Titre</label><input id="jrNm" type="text" data-fin="nom" value="${esc(g.nom)}" autocomplete="off"></div>
      ${P.length>1?`<div class="field"><label for="chScP">Période</label><select id="chScP" data-fin="per">${P.map((p,i)=>`<option value="${esc(p.id)}"${p.id===g.per?' selected':''}>${i+1}/${P.length} · ${esc(chRangeMid(p.debut,p.duree))}</option>`).join('')}</select></div>`:''}
      ${chDateFields(g,'d','Date du jeu <span class="muted">— facultative ; le jour peut rester vide</span>','')}
      <div id="chScDuW"${(chDateOf(g,'d')||{}).j?'':' hidden'}>${chPerDu(g,'','chScDu','fin')}</div>
      <div class="field"><span class="flab">${g.emb?'PJ concerné, un seul':'PJ présents'}</span><div class="jrparts">${g.emb?'':`<button type="button" class="jrpc${tous?' on':''}" data-act="chPjT" data-v="*" aria-pressed="${!!tous}">Tous</button>`}${(g.emLock?pjs.filter(c=>g.pj.includes(c.id)):pjs).map(c=>{const on=g.pj.includes(c.id);return `<button type="button" class="jrpc${on?' on':''}" data-act="chPjT" data-v="${esc(c.id)}" aria-pressed="${on}">${esc(c.court||c.nom)}</button>`;}).join('')}</div></div>
      ${g.emb?(g.emId?'':'<div class="muted small">Le joueur fera un ou deux choix au fil du récit. Il ne reçoit rien tant que tu n\'as pas envoyé la scène.</div>'):`<div class="chsced">${chEdField(g,'Texte',FI_MEP)}</div>
      ${s?'':`<label class="jrck"><input type="checkbox" data-fin="notif"${g.notif!==false?' checked':''}> Notifier les joueurs de tous les PJ</label>`}`}
      ${chErr(g)}
      <div class="actions"><button class="btn" data-act="closeSheet">Annuler</button><button class="btn pri" data-act="chScSave">${s||g.emId?'Enregistrer':g.emb?'Écrire la scène':'Ajouter'}</button></div>`);}
  /* 19/12 : campagne, acte, rattachement */
  if(g.kind==='chCp'){const c=g.id&&S.fiches[g.id];if(!chCanEv()||(g.id&&(!c||!fiSee(c))))return null;const t=c?'Modifier la campagne':'Nouvelle campagne';
    return fiShell(g,t,`<h2>${t}</h2>
      <div class="field"><label for="jrNm">Nom</label><input id="jrNm" type="text" data-fin="nom" value="${esc(g.nom)}" autocomplete="off"></div>
      ${!c&&isGest()?chSeg('vis',g.vis,[['rev','Visible par la table'],['prep','Préparée (MJ seul)']],'Visibilité'):''}
      ${chEdField(g,'Résumé <span class="muted">— facultatif</span>',FI_MEP)}
      ${chErr(g)}
      <div class="actions"><button class="btn" data-act="closeSheet">Annuler</button><button class="btn pri" data-act="chCpSave">${c?'Enregistrer':'Créer'}</button></div>`);}
  if(g.kind==='chAc'){const c=S.fiches[g.cid];if(!c||c.genre!=='campagne'||!fiSee(c)||!chCanEv())return null;const a=g.aid&&(c.actes||[]).find(x=>x.id===g.aid);if(g.aid&&(!a||!chActSee(a)))return null;
    const V=chActes(c),n=a?chCpEvs(c).filter(f=>f.acte===a.id).length:0,t=a?'Modifier l\'acte':'Nouvel acte';
    return fiShell(g,t,`<div><h2>${t}</h2><div class="muted small">${esc(c.nom)}</div></div>
      <div class="field"><label for="jrNm">Nom</label><input id="jrNm" type="text" data-fin="nom" value="${esc(g.nom)}" autocomplete="off"></div>
      ${!a&&isGest()?chSeg('vis',g.vis,[['rev','Visible par la table'],['prep','Préparé (MJ seul)']],'Visibilité'):''}
      ${a&&V.length>1?`<div class="field"><label for="chAcP">Position</label><select id="chAcP" data-fin="pos">${V.map((x,i)=>`<option value="${i}"${String(g.pos)===String(i)?' selected':''}>Acte ${ROMAN[i]||i+1}${x.id===a.id?' (actuelle)':' · à la place de « '+esc(x.nom)+' »'}</option>`).join('')}</select></div>`:''}
      ${chEdField(g,'Résumé <span class="muted">— facultatif</span>',FI_MEP)}
      ${chErr(g)}
      <div class="actions"><button class="btn" data-act="closeSheet">Annuler</button><button class="btn pri" data-act="chAcSave">${a?'Enregistrer':'Ajouter'}</button></div>
      ${a?`<div class="fidel">${g.confirm?`<div class="delconf"><div><b>Supprimer l'acte « ${esc(a.nom)} » ?</b>${n?` Ses ${n} événement${n>1?'s restent':' reste'} dans la campagne, sans acte.`:''}</div><div class="acts"><button type="button" class="btn" data-act="chSet" data-k="confirm" data-v="">Annuler</button><button type="button" class="btn danger" data-act="chAcDel">Supprimer</button></div></div>`:`<button type="button" class="btn ghost" style="color:var(--bad)" data-act="chSet" data-k="confirm" data-v="1">Supprimer l'acte</button>`}</div>`:''}`);}
  if(g.kind==='chCpAt'){const c=S.fiches[g.cid];if(!c||c.genre!=='campagne'||!fiSee(c)||!chCanEv())return null;const A=chActes(c),E=chEvs().filter(f=>!f.camp||f.camp===c.id||!S.fiches[f.camp]).sort((x,y)=>chEvAsc(y,x));
    return fiShell(g,'Rattacher un événement',`<div><h2>Rattacher un événement</h2><div class="muted small">${esc(c.nom)}</div></div>
      <div class="field"><label for="chAtE">Événement</label><select id="chAtE" data-fin="evt"><option value="">— choisir —</option>${E.map(f=>`<option value="${esc(f.id)}"${g.evt===f.id?' selected':''}>${esc((chNumOf(f)?chNumOf(f)+' · ':'')+f.nom)}${f.camp===c.id?' (déjà dans la campagne)':''}</option>`).join('')}</select><div class="muted small">Événements sans campagne, ou déjà dans celle-ci pour changer d'acte.</div></div>
      ${A.length?`<div class="field"><label for="chAtA">Acte</label><select id="chAtA" data-fin="acte"><option value="">Aucun</option>${A.map((a,i)=>`<option value="${esc(a.id)}"${g.acte===a.id?' selected':''}>Acte ${ROMAN[i]||i+1} · ${esc(a.nom)}</option>`).join('')}</select></div>`:''}
      ${chErr(g)}
      <div class="actions"><button class="btn" data-act="closeSheet">Annuler</button><button class="btn pri" data-act="chCpAtSave">Rattacher</button></div>`);}
  if(g.kind==='chTxt'){const f=S.fiches[g.fid];if(!f||!chCanEv()||(g.b==='notes'&&!isGest()))return null;const pi=g.b==='per'?chPers(f).findIndex(p=>p.id===g.pid):-1;if(g.b==='per'&&pi<0)return null;const tt=g.b==='notes'?'Notes MJ':g.b==='per'?'Résumé de la période '+(pi+1):'Résumé';
    return fiShell(g,'Modifier : '+tt,`<div><h2>Modifier : ${tt}</h2><div class="muted small">${esc(chEvLab(f)+(pi>=0?' · '+chRangeTxt(chPers(f)[pi].debut,chPers(f)[pi].duree):''))}</div></div>
      <div class="fiedw"><div id="fiEd" class="fied" contenteditable="true" role="textbox" aria-multiline="true" aria-label="${tt}" spellcheck="true">${fiEdHtml(g.txt)}</div><div id="fiSug" class="fisug" role="listbox" hidden></div></div>
      <div class="muted small">${FI_MEP}</div>
      <div class="actions"><button class="btn" data-act="closeSheet">Annuler</button><button class="btn pri" data-act="chTxtSave">Enregistrer</button></div>`);}
  if(g.kind==='chAg'){const f=g.id&&S.fiches[g.id];if(g.id?!chCanAg(f):!chCanEv())return null;
    return fiShell(g,f?'Rendez-vous':'Nouveau rendez-vous',`<h2>${f?'Modifier le rendez-vous':'Ajouter à la Chronique'}</h2>${f?'':chSeg('type','Rendez-vous',CH_TYP2.map(t=>[t,t]),'Type')}
      <div class="field"><label for="jrNm">Titre</label><input id="jrNm" type="text" data-fin="nom" value="${esc(g.nom)}" autocomplete="off"></div>
      ${chDateFields(g,'d','Date','Jour, mois et année')}
      ${chSeg('plus',g.plus?'1':'',[['','Un jour'],['1','Plusieurs jours']],'Durée')}
      ${g.plus?chDateFields(g,'f','Jusqu\'au','Date de fin'):''}
      ${chEdField(g,'Note <span class="muted">— facultative</span>')}
      <div class="muted small">Visible par toute la table. Modifiable par ${f&&f.par!==ME?'son auteur':'toi'} et le MJ.</div>
      ${chErr(g)}
      <div class="actions"><button class="btn" data-act="closeSheet">Annuler</button><button class="btn pri" data-act="chAgSave">${f?'Enregistrer':'Ajouter'}</button></div>
      `);}
  if(g.kind==='chNow'){if(!canEdit())return null;const last=chLastEnd();
    return fiShell(g,'Date actuelle du jeu',`<h2>Date actuelle du jeu</h2>
      ${chDateFields(g,'d','Date','Jour, mois et année')}
      <div class="field"><span class="flab">Avancer</span><div class="chstep"><button type="button" class="chip" data-act="chNowAdd" data-v="1">+1 jour</button><button type="button" class="chip" data-act="chNowAdd" data-v="7">+1 semaine</button><button type="button" class="chip" data-act="chNowAdd" data-v="m">+1 mois</button>${last?`<button type="button" class="chip" data-act="chNowAdd" data-v="last">Fin du dernier événement</button>`:''}</div>${last?`<div class="muted small" style="margin-top:4px">Fin du dernier événement : ${esc(chDateTxt(last.d))} (${esc(chEvLab(last.f))}).</div>`:''}</div>
      ${chErr(g)}
      <div class="actions"><button class="btn" data-act="closeSheet">Annuler</button><button class="btn pri" data-act="chNowSave">Enregistrer</button></div>`);}
  if(g.kind==='chFeV'){const f=chFetes().find(x=>x.id===g.id);if(!f||!chFeSee(f))return null;const d=chFeDate(f,g.a);
    return fiShell(g,f.nom,`<h2>${esc(f.nom)}</h2><div class="small"><b>${esc(chRangeTxt(d,f.nbj))}</b></div>${(f.desc||'').trim()?fiRich(f.desc):''}<div class="muted small">Fête · tous les ans${f.mode==='calc'?' · '+CH_CALC[f.calc||0][0].toLowerCase():''}${f.vis===false?' · cachée aux joueurs':''}</div>
      <div class="actions">${canEdit()?`<button class="btn" data-act="chFeEd" data-id="${esc(f.id)}" data-a="${g.a}">${ICON.crayon} Modifier</button>`:''}<button class="btn" data-act="closeSheet">Fermer</button></div>`);}
  if(g.kind==='chFe'){if(!canEdit())return null;const f=g.id&&chFetes().find(x=>x.id===g.id);const calc=g.mode==='calc',cd=calc?chSeason(+g.a,+g.calc||0):null;
    return fiShell(g,f?'Fête':'Nouvelle fête',`<h2>${f?esc(f.nom):'Nouvelle fête'}</h2>
      <div class="field"><label for="jrNm">Nom</label><input id="jrNm" type="text" data-fin="nom" value="${esc(g.nom)}" autocomplete="off"></div>
      ${chSeg('mode',g.mode,[['fixe','Date fixe'],['calc','Calculée']],'Date')}
      ${calc?`<div class="field"><label for="chCa">Calcul</label><select id="chCa" data-fin="calc">${CH_CALC.map(([l],i)=>`<option value="${i}"${String(g.calc)===String(i)?' selected':''}>${l}</option>`).join('')}</select><div class="muted small">En ${g.a} : ${esc(chDateTxt(cd))}.</div></div>
        <div class="field"><span class="flab">Remplacer la date en ${g.a} <span class="muted">— facultatif</span></span><div class="jrdt"><input type="number" min="1" max="31" inputmode="numeric" data-fin="sj" value="${esc(g.sj)}" aria-label="Jour" placeholder="jour"><select data-fin="sm" aria-label="Mois"><option value="">— mois —</option>${JR_MOIS.map((m,i)=>`<option value="${i+1}"${String(g.sm)===String(i+1)?' selected':''}>${m}</option>`).join('')}</select></div><div class="muted small">Vide : date calculée.</div></div>`
       :`<div class="field"><span class="flab">Jour et mois</span><div class="jrdt"><input type="number" min="1" max="31" inputmode="numeric" data-fin="j" value="${esc(g.j)}" aria-label="Jour" placeholder="jour"><select data-fin="m" aria-label="Mois"><option value="">— mois —</option>${JR_MOIS.map((m,i)=>`<option value="${i+1}"${String(g.m)===String(i+1)?' selected':''}>${m}</option>`).join('')}</select></div></div>`}
      <div class="field"><label for="chNb">Nombre de jours</label><input id="chNb" type="number" min="1" inputmode="numeric" data-fin="nbj" value="${esc(g.nbj)}"></div>
      ${chEdField(g,'Description <span class="muted">— facultative</span>')}
      ${chErr(g)}
      <div class="actions"><button class="btn" data-act="closeSheet">Annuler</button><button class="btn pri" data-act="chFeSave">Enregistrer</button></div>
      ${f?`<div class="fidel">${g.confirm?`<div class="actions"><button class="btn ghost" data-act="chSet" data-k="confirm" data-v="">Annuler</button><button class="btn" style="color:var(--bad)" data-act="chFeDelOk">Confirmer</button></div>`:`<button class="btn ghost" style="color:var(--bad)" data-act="chSet" data-k="confirm" data-v="1">Supprimer la fête</button>`}</div>`:''}`);}
  if(g.kind==='chNa'){const c=S.chars[g.cid];if(!c||!canEditC(c))return null;const pnj=c.type==='PNJ',lib=pnj&&g.lib;
    return fiShell(g,'Âge de '+(c.court||c.nom),`<h2>Âge · ${esc(c.court||c.nom)}</h2>
      ${pnj?chSeg('lib',lib?'1':'',[['','Date de naissance'],['1','Âge libre']],'Saisie'):''}
      ${lib?`<div class="field"><label for="chAl">Âge</label><input id="chAl" type="text" data-fin="ageLib" value="${esc(g.ageLib)}" placeholder="la quarantaine" autocomplete="off"></div>`
        :`${chDateFields(g,'n','Date de naissance <span class="muted">— jour et mois facultatifs</span>','')}${chSeg('env',g.env?'1':'',[['','Exacte'],['1','Environ (« vers »)']],'Précision')}${chNow()?'':'<div class="muted small">Date du jeu pas encore réglée : l\'âge s\'affichera quand elle le sera.</div>'}`}
      ${chErr(g)}
      <div class="actions">${c.naiss||c.ageLib?`<button class="btn ghost" style="margin-right:auto" data-act="chNaDel">Effacer</button>`:''}<button class="btn" data-act="closeSheet">Annuler</button><button class="btn pri" data-act="chNaSave">Enregistrer</button></div>`);}
  if(g.kind==='chRatS'){if(!chRatCan())return null;const e=S.events.find(x=>x.id===g.sid);if(!e)return null;const E=chEvs().slice().sort((a,b)=>(chKey(a.debut)||0)-(chKey(b.debut)||0));
    return fiShell(g,'Rattacher la session',`<h2>Rattacher la session</h2><div class="muted small">${esc(e.titre)}</div>
      <div class="field"><label for="chRe">Événement</label><select id="chRe" data-fin="evt"><option value="">— aucun —</option>${E.map(f=>`<option value="${esc(f.id)}"${f.id===g.evt?' selected':''}>${esc(chEvLab(f))}</option>`).join('')}</select></div>
      <div class="muted small">Plusieurs sessions peuvent être rattachées au même événement (épilogue, Part.1 / Part.2).</div>
      <div><button type="button" class="addl" style="margin-top:0" data-act="chEvFromS" data-id="${esc(e.id)}" data-stay="1">+ Créer un nouvel événement</button><div class="muted small" style="margin-top:4px">Prérempli avec le titre, le numéro, le type et les PJ présents ; la session y sera rattachée.</div></div>
      <div class="actions"><button class="btn" data-act="closeSheet">Annuler</button><button class="btn pri" data-act="chRatSave">Enregistrer</button></div>`);}
  return null;}
/* 19/12 : campagne et acte d'un événement (cachés si sa campagne est préparée et invisible) */
function chCpFields(g){const x=g.id&&S.fiches[g.id];if(x&&x.camp&&!chEvCp(x))return '';const C=chCps().sort((a,b)=>(a.nom||'').localeCompare(b.nom||'','fr'));if(!C.length)return '';
  const c=g.camp&&S.fiches[g.camp],A=c&&c.genre==='campagne'&&fiSee(c)?chActes(c):[];
  return `<div class="field"><label for="chCpS">Campagne <span class="muted">— facultative</span></label><select id="chCpS" data-fin="camp" data-chcps="1"><option value="">Aucune</option>${C.map(y=>`<option value="${esc(y.id)}"${g.camp===y.id?' selected':''}>${esc(y.nom)}${y.vis==='rev'?'':' (préparée)'}</option>`).join('')}</select></div>`
    +(A.length?`<div class="field"><label for="chAcS">Acte</label><select id="chAcS" data-fin="acte"><option value="">Aucun</option>${A.map((a,i)=>`<option value="${esc(a.id)}"${g.acte===a.id?' selected':''}>Acte ${ROMAN[i]||i+1} · ${esc(a.nom)}${a.vis==='rev'?'':' (préparé)'}</option>`).join('')}</select></div>`:'');}
document.addEventListener('change',ev=>{const t=ev.target,g=S.dlg;if(!t||!t.dataset||!t.dataset.chcps||!g||g.kind!=='chEv')return;chEdKeep(g);g.camp=t.value;g.acte='';S._fiRedraw=true;render();});
/* Périodes dans la fenêtre : la première garde les champs d'origine (dj, dm, da, duree) ; les suivantes ont un préfixe (g.pers = [{k:'q1_', id}]) */
const chPerDu=(g,k,id,pv)=>`<div class="field"><label for="${id}">Durée en jours</label><div class="chdu"><input id="${id}" type="number" min="1" inputmode="numeric" data-fin="${k}duree" value="${esc(g[k+'duree']||'')}"><span class="muted small" data-chprev="${pv}">${esc(chFinTxt(g,k))}</span></div></div>`;
function chPerFields(g){const X=g.pers||[],lab='Début <span class="muted">— le jour peut rester vide (période floue)</span>',add='<button type="button" class="addl" style="margin-top:0;align-self:flex-start" data-act="chPerAdd">+ Ajouter une période</button>';
  if(!X.length)return chDateFields(g,'d',lab,'')+chPerDu(g,'','chDu','fin')+`<div class="field">${add}<div class="muted small">Pour un événement joué en plusieurs fois, à des dates séparées.</div></div>`;
    const box=(n,pid,k,body)=>`<div class="chpbox" role="group" aria-label="Période ${n}"><div class="chpbh"><b>Période ${n}</b><button type="button" class="ibtn sm del" data-act="chPerDel" data-v="${k}" aria-label="Retirer la période ${n}">${ICON.corbeille}</button></div>${g.perAsk===k?`<div class="delconf"><div><b>Retirer la période ${n} ?</b>${(g.txts[k]||'').trim()?' Son résumé sera supprimé à l\'enregistrement.':''}</div><div class="acts"><button type="button" class="btn" data-act="chSet" data-k="perAsk" data-v="">Annuler</button><button type="button" class="btn danger" data-act="chPerDelOk" data-v="${k}">Retirer</button></div></div>`:''}<div class="field"><label for="chPn${k}">Titre <span class="muted">— facultatif</span></label><input id="chPn${k}" type="text" data-fin="pn_${k}" value="${esc(g['pn_'+k]||'')}" autocomplete="off"></div>${body}${chMulEd(g,k,'Résumé <span class="muted">— facultatif</span>')}</div>`;
  return box(1,g.pid0,'d',chDateFields(g,'d',lab,'')+chPerDu(g,'','chDu','fin'))+X.map((x,i)=>box(i+2,x.id,x.k,chDateFields(g,x.k,lab,'')+chPerDu(g,x.k,'chDu'+x.k,x.k+'fin'))).join('')
    +`<div class="field">${add}<div class="muted small">Le résumé général de l'événement reste à part, sur sa page.</div></div>`;}
/* Champs de la fenêtre à partir de la fiche */
function chPerForm(f){const P=chPers(f),o={pers:[],pid0:P[0].id||'',pk:P.length,txts:{lieux:f.lieux||''},ek:'lieux'};const put=(p,k,d)=>{o.txts[d]=p.desc||'';o['pn_'+d]=p.nom||'';const b=p.debut||{};for(const c of ['j','m','a'])o[d+c]=b[c]?String(b[c]):'';o[k+'duree']=String(p.duree||1);};
  put(P[0],'','d');P.slice(1).forEach((p,i)=>{const k='q'+(i+1)+'_';o.pers.push({k,id:p.id});put(p,k,k);});return o;}
function chFinTxt(g,k){k=k||'';const d=chDateOf(g,k||'d'),n=parseInt(g[k+'duree'],10)||1;if(!d||!d.j)return n>1?n+' jours':'';if(n<=1)return 'un jour';return 'jusqu\'au '+chDateTxt(chEnd(d,n));}
function chLastEnd(){let best=null;for(const f of chEvs())for(const p of chPers(f)){if(!chOk(p.debut)||!p.debut.j)continue;const e=chEnd(p.debut,p.duree);if(!best||chKey(e)>chKey(best.d))best={f,d:e};}return best;}
/* Aperçus pendant la saisie */
function chPrevUpd(){const g=S.dlg;if(!g||!/^ch/.test(g.kind))return;if(g.kind==='chSc'){const w=document.getElementById('chScDuW');if(w)w.hidden=!(chDateOf(g,'d')||{}).j;}document.querySelectorAll('#sheetRoot [data-chprev]').forEach(el=>{const p=el.dataset.chprev;el.textContent=/fin$/.test(p)?chFinTxt(g,p.slice(0,-3)):chPrevTxt(g,p,'');});}
document.addEventListener('input',chPrevUpd);document.addEventListener('change',chPrevUpd);

/* ---------- Clics ---------- */
function chGo(id){const f=S.fiches[id];if(!f)return;S.fi=f.id;S.uni=f.genre;S.view='univers';window.scrollTo(0,0);render();}
function chAct(a,d){
  const redraw=()=>{S._fiRedraw=true;render();},g=S.dlg,now=new Date().toISOString();
  if(a==='chHome'){navClear();S.view='univers';S.uni='chron';S.fi=null;S.chPage=null;S.chV='mois';S.chM=null;S.chDay=chNow()?chKey(chNow()):null;window.scrollTo(0,0);render();return true;}
  if(a==='chV'){S.chV=d.v==='mois'?'mois':d.v==='recit'?'recit':'liste';if(S.chV==='mois'&&!S.chDay&&chNow())S.chDay=chKey(chNow());render();return true;}
  if(a==='chTy'){S.chTy=d.v||'tout';render();return true;}
  if(a==='chFltOff'){S.chTs=[];S.chPj=[];S.chCp='';render();return true;}
  if(a==='chFltGo'){S.chFo=false;render();return true;}
  if(a==='chPj'){const L=S.chPj||[];S.chPj=L.includes(d.v)?L.filter(x=>x!==d.v):[...L,d.v];render();return true;}
  if(a==='chMo'){const n=+d.v;if(n===0){S.chM=null;S.chDay=chNow()?chKey(chNow()):null;}else{const x=chAddM({a:S.chM.a,m:S.chM.m,j:1},n);S.chM={a:x.a,m:x.m};S.chDay=null;}render();return true;}
  if(a==='chDay'){const k=+d.v;S.chDay=S.chDay===k?null:k;render();return true;}
  if(a==='chOpen'){if(d.p&&fiFolded('chp-'+d.p))S.fiFold={...S.fiFold,['chp-'+d.p]:false};if(d.p&&fiFolded('ev-per'))S.fiFold={...S.fiFold,'ev-per':false};chGo(d.id);if(d.p)setTimeout(()=>{const el=document.getElementById('chpe-'+d.p);if(el&&el.scrollIntoView)el.scrollIntoView({block:'start'});},60);return true;} /* 17/12 : ligne « 2/3 » → la période */
  if(a==='chBack'){if(S.nav.length){navBack();return true;}S.fi=null;S.uni='chron';window.scrollTo(0,0);render();return true;}
  if(a==='chRecit'){S.fi=null;S.uni='chron';S.chPage=null;S.chV='recit';S.view='univers';window.scrollTo(0,0);render();return true;}
  if(a==='chPage'){S.chPage=d.v||null;if(S.chPage==='ratt')S.chRat=null;window.scrollTo(0,0);render();return true;}
  if(a==='chFeOpen'){fiOpenDlg({kind:'chFeV',id:d.id,a:+d.a||(chNow()||{a:new Date().getFullYear()}).a});render();return true;}
  if(a==='chScF'){S.chScF=d.v?{ev:d.ev,pj:d.v}:null;render();return true;}
  if(a==='chScGo'){const s=S.fiches[d.id];if(!s)return true;if(d.pj){S.chScF={ev:s.ev,pj:d.pj};navGo({t:'fiche',id:s.id});window.scrollTo(0,0);}else chGo(s.id);return true;}
  if(a==='chScUp'){chGo(d.id);return true;}
  if(S.visit)return true;
  if(a==='chScNew'){const f=S.fiches[d.ev];if(!f||!chCanEv())return true;const P=chPers(f),p=P.find(x=>x.id===d.p)||P[0],b=p.debut||{},fl=chScFlt(f);
    fiOpenDlg({kind:'chSc',id:'',ev:f.id,per:P.length>1?p.id:'',nom:'',dj:b.j?String(b.j):'',dm:b.m?String(b.m):'',da:b.a?String(b.a):'',duree:'1',pj:fl?[fl]:[],txt:'',notif:true});render();return true;}
  if(a==='chScEd'){const s=S.fiches[S.fi],f=s&&S.fiches[s.ev];if(!f||s.genre!=='scene'||!chCanEv())return true;const b=s.debut||{},P=chPers(f);
    fiOpenDlg({kind:'chSc',id:s.id,ev:f.id,per:P.length>1?P[chScPi(s,f)].id:'',nom:s.nom||'',dj:b.j?String(b.j):'',dm:b.m?String(b.m):'',da:b.a?String(b.a):'',duree:String(chScDu(s)),pj:(s.pj||[]).slice(),txt:s.desc||''});render();return true;}
  if(a==='chScSave'){if(!g||g.kind!=='chSc'||!chCanEv())return true;const f=S.fiches[g.ev];if(!f)return true;const ed=document.getElementById('fiEd'),txt=ed?fiSer(ed):(g.txt||''),nom=(g.nom||'').trim(),db=chDateOf(g,'d');g.txt=txt;
    const err=m=>{g.err=m;redraw();return true;};if(!nom)return err('Le titre est obligatoire.');
    if(['dj','dm','da'].some(k=>String(g[k]||'').trim())&&!db)return err('Date : indique au moins le mois et l\'année (le jour est facultatif).');
    if(db&&db.j&&db.j>chDim(db.a,db.m))return err('Ce jour n\'existe pas dans ce mois.');
    const pj=g.pj.filter(id=>S.chars[id]);if(!pj.length)return err(g.emb?'Choisis le PJ concerné.':'Choisis au moins un PJ.');
    if(g.emb)return emHeadSave(g,nom,db,pj[0],err);
    let s;if(g.id){const x=S.fiches[g.id];if(!x)return true;s=clone(x);}else s={id:fiRid('f-'),genre:'scene',ev:f.id,vis:'rev',eye:{desc:true,sait:true},par:ME||'',cree:now};
    s.nom=nom;s.pj=pj;s.desc=txt;if(g.per)s.per=g.per;else delete s.per;if(db)s.debut=db;else delete s.debut;
    {const du=Math.max(1,parseInt(g.duree,10)||1);if(db&&db.j&&du>1)s.duree=du;else delete s.duree;} /* 19/12 */
    S.dlg=null;FI_AT=null;S.fiches={...S.fiches,[s.id]:s};fiSave(s,true);
    if(!g.id){if(g.notif!==false&&ME)setTimeout(()=>notify({kind:'scene',sId:s.id,from:ME}),2500);chGo(s.id);}else render();
    setTimeout(()=>toast(g.id?'Scène enregistrée':'Scène ajoutée'),0);return true;}
  if(a==='chScDel'){const s=S.fiches[S.fi];if(!s||s.genre!=='scene'||!chCanEv())return true;if(d.v==='ask'){S.chDelAsk=s.id;render();return true;}S.chDelAsk=null;
    if(d.v==='ok'){const ev=s.ev;fiRemove(s.id);if(S.fiches[ev])chGo(ev);else{S.fi=null;S.uni='chron';render();}setTimeout(()=>toast('Scène supprimée'),0);}else render();return true;}
  if(a==='chSet'&&g&&d.k==='type'&&!g.id&&(g.kind==='chEv'||g.kind==='chAg')){
    if(g.kind==='chEv'&&d.v==='Rendez-vous'){S.dlg={kind:'chAg',id:'',nom:g.nom||'',dj:g.dj||'',dm:g.dm||'',da:g.da||'',plus:'',fj:'',fm:'',fa:'',txt:''};redraw();return true;}
    if(g.kind==='chAg'&&d.v!=='Rendez-vous'){S.dlg={kind:'chEv',id:'',num:'',nom:g.nom||'',type:d.v,dj:g.dj||'',dm:g.dm||'',da:g.da||'',duree:'1',pj:[],txt:'',txts:{lieux:''},ek:'lieux'};redraw();return true;}}
  if(a==='chSet'){if(g&&/^ch/.test(g.kind)){chEdKeep(g);if(d.k==='emb'){const e=document.getElementById('fiEd');if(e)g.txt=fiSer(e);if(d.v)g.pj=g.pj.slice(0,1);}g[d.k]=d.v;if(d.k==='confirm')g.confirm=!!d.v;redraw();}return true;}
  /* Campagnes et actes (19/12) */
  const cpc=()=>{const c=S.fiches[S.fi];return c&&c.genre==='campagne'&&fiSee(c)?c:null;};
  if(a==='chCpNew'){if(!chCanEv())return true;fiOpenDlg({kind:'chCp',id:'',nom:'',txt:'',vis:'rev'});render();return true;}
  if(a==='chCpEd'){const c=cpc();if(!c||!chCanEv())return true;fiOpenDlg({kind:'chCp',id:c.id,nom:c.nom||'',txt:c.desc||''});render();return true;}
  if(a==='chCpSave'){if(!g||g.kind!=='chCp'||!chCanEv())return true;const ed=document.getElementById('fiEd'),txt=ed?fiSer(ed):(g.txt||''),nom=(g.nom||'').trim();g.txt=txt;if(!nom){g.err='Le nom est obligatoire.';redraw();return true;}
    const x=g.id&&S.fiches[g.id];if(g.id&&(!x||!fiSee(x)))return true;const c=x?clone(x):{id:fiRid('f-'),genre:'campagne',vis:isGest()&&g.vis==='prep'?'prep':'rev',eye:{desc:true,sait:true},actes:[],par:ME||'',cree:now};
    c.nom=nom;c.desc=txt;S.dlg=null;FI_AT=null;S.fiches={...S.fiches,[c.id]:c};fiSave(c,true);if(!x)chGo(c.id);else render();setTimeout(()=>toast(x?'Campagne enregistrée':'Campagne créée'),0);return true;}
  if(a==='chCpEye'){const c=cpc();if(!c||!isGest())return true;if(d.v==='no'){S.chCpRev=null;render();return true;}
    if(c.vis==='rev'){const n=clone(c);n.vis='prep';fiSave(n);return true;}if(d.v!=='ok'){S.chCpRev=c.id;render();return true;}S.chCpRev=null;const n=clone(c);n.vis='rev';fiSave(n);return true;}
  if(a==='chCpDel'){const c=cpc();if(!chCpCanDel(c))return true;if(d.v==='ask'){S.chDelAsk=c.id;render();return true;}S.chDelAsk=null;if(d.v!=='ok'){render();return true;}
    for(const f of chCpEvs(c)){const n=clone(f);delete n.camp;delete n.acte;fiSave(n,true);}fiRemove(c.id);S.fi=null;S.uni='chron';S.chV='recit';render();setTimeout(()=>toast('Campagne supprimée'),0);return true;}
  if(a==='chAcEd'){const c=cpc();if(!c||!chCanEv())return true;const x=d.i&&(c.actes||[]).find(y=>y.id===d.i);if(d.i&&(!x||!chActSee(x)))return true;
    fiOpenDlg({kind:'chAc',cid:c.id,aid:x?x.id:'',nom:x?x.nom||'':'',txt:x?x.desc||'':'',vis:'rev',pos:x?String(chActes(c).indexOf(x)):'',confirm:false});render();return true;}
  if(a==='chAcSave'){if(!g||g.kind!=='chAc'||!chCanEv())return true;const x=S.fiches[g.cid];if(!x||!fiSee(x))return true;const ed=document.getElementById('fiEd'),txt=ed?fiSer(ed):(g.txt||''),nom=(g.nom||'').trim();g.txt=txt;
    if(!nom){g.err='Le nom est obligatoire.';redraw();return true;}const c=clone(x),L=c.actes=c.actes||[];let ac=g.aid&&L.find(y=>y.id===g.aid);
    if(g.aid&&(!ac||!chActSee(ac)))return true;if(!ac){ac={id:fiRid('a-'),vis:isGest()&&g.vis==='prep'?'prep':'rev'};L.push(ac);}ac.nom=nom;ac.desc=txt;
    if(g.aid&&g.pos!==''&&g.pos!=null){const V=L.filter(chActSee),p=+g.pos,cur=V.indexOf(ac);if(p>=0&&p<V.length&&p!==cur){const O=L.filter(y=>y.id!==ac.id),Vo=V.filter(y=>y.id!==ac.id),i=p<Vo.length?O.indexOf(Vo[p]):O.indexOf(Vo[Vo.length-1])+1;O.splice(i,0,ac);c.actes=O;}}
    S.dlg=null;FI_AT=null;fiSave(c);setTimeout(()=>toast(g.aid?'Acte enregistré':'Acte ajouté'),0);return true;}
  if(a==='chAcDel'){if(!g||g.kind!=='chAc'||!chCanEv())return true;const x=S.fiches[g.cid],ac=x&&(x.actes||[]).find(y=>y.id===g.aid);if(!ac||!chActSee(ac))return true;
    for(const f of chCpEvs(x).filter(f=>f.acte===ac.id)){const n=clone(f);delete n.acte;fiSave(n,true);}const c=clone(x);c.actes=c.actes.filter(y=>y.id!==ac.id);S.dlg=null;fiSave(c);setTimeout(()=>toast('Acte supprimé'),0);return true;}
  if(a==='chAcEye'){const x=cpc();if(!x||!isGest())return true;const c=clone(x),ac=(c.actes||[]).find(y=>y.id===d.i);if(!ac)return true;ac.vis=ac.vis==='rev'?'prep':'rev';fiSave(c);return true;}
  if(a==='chCpAt'){const c=cpc();if(!c||!chCanEv())return true;fiOpenDlg({kind:'chCpAt',cid:c.id,evt:'',acte:''});render();return true;}
  if(a==='chCpAtSave'){if(!g||g.kind!=='chCpAt'||!chCanEv())return true;const c=S.fiches[g.cid],x=g.evt&&S.fiches[g.evt];if(!c||!fiSee(c))return true;if(!x||x.genre!=='evenement'){g.err='Choisis un événement.';redraw();return true;}
    const f=clone(x);f.camp=c.id;const ac=g.acte&&chActes(c).find(y=>y.id===g.acte);if(ac)f.acte=ac.id;else delete f.acte;S.dlg=null;fiSave(f);setTimeout(()=>toast('Événement rattaché'),0);return true;}
  /* Événements */
  if(a==='chEvNew'){if(!chCanEv())return true;const n=chNow();fiOpenDlg({kind:'chEv',id:'',num:'',nom:'',type:'Interscénario',dj:n?String(n.j):'',dm:n?String(n.m):'',da:n?String(n.a):'',duree:'1',pj:[],txt:'',txts:{lieux:''},ek:'lieux'});render();return true;}
  if(a==='chEvFromS'){if(!canEdit())return true;const e=S.events.find(x=>x.id===d.id);if(!e)return true;const sn=chSessNum(e),p=n=>String(n).padStart(3,'0');
    const num=sn?(sn.type==='Scénario'?String(sn.n).padStart(2,'0')+'.':sn.type==='Interscénario'?'['+p(sn.n)+']':'('+p(sn.n)+')'):'';
    const nom=String(e.titre||'').replace(CH_RE_I,'').replace(CH_RE_S,'').replace(CH_RE_F,'').replace(/^\s*\.\s*/,'').replace(/\s*[—–-]\s*[ée]pilogue.*$/i,'').replace(/\s*part\.?\s*\d+\s*$/i,'').trim();
    const ty=sn?sn.type:evType(e);fiOpenDlg({kind:'chEv',id:'',num,nom,type:CH_TYPES.includes(ty)?ty:'Interscénario',dj:'',dm:'',da:'',duree:'1',pj:orderPJ(presents(e)),txt:'',txts:{lieux:''},ek:'lieux',sess:e.id,stay:d.stay==='1'});render();return true;}
  if(a==='chEvEd'){const f=S.fiches[S.fi];if(!f||!chCanEv())return true;fiOpenDlg({kind:'chEv',id:f.id,num:f.n?String(f.n):(f.num||''),nom:f.nom||'',type:f.type||'Interscénario',...chPerForm(f),pj:(f.pj||[]).slice(),txt:f.lieux||'',camp:chEvCp(f)?f.camp:'',acte:chEvActe(f)?f.acte:''});S.dlg.t0={...S.dlg.txts};render();return true;}
  if(a==='chPerAdd'){if(!g||g.kind!=='chEv')return true;const X=g.pers=g.pers||[],l=X.length?X[X.length-1].k:'d',k='q'+(g.pk=(g.pk||0)+1)+'_';
    chEdKeep(g);X.push({k,id:''});g.txts[k]='';if(!('d' in g.txts))g.txts.d='';g[k+'j']='';g[k+'m']=g[l+'m']||'';g[k+'a']=g[l+'a']||'';g[k+'duree']='1';g['pn_'+k]='';g.perAsk='';g.err='';redraw();return true;} /* mois et année repris de la précédente */
  if(a==='chPerDel'){if(g&&g.kind==='chEv'){chEdKeep(g);g.perAsk=d.v;redraw();}return true;}
  if(a==='chPerDelOk'){if(!g||g.kind!=='chEv'||!(g.pers||[]).length)return true;chEdKeep(g);g.perAsk='';g.err='';const gone=d.v==='d'?g.pers[0].k:d.v;
    if(d.v==='d'){const x=g.pers[0];g.txts.d=g.txts[x.k];if(g.t0)g.t0.d=g.t0[x.k];for(const c of ['j','m','a'])g['d'+c]=g[x.k+c];g.duree=g[x.k+'duree'];g['pn_d']=g['pn_'+x.k]||'';g.pid0=x.id;g.pers=g.pers.slice(1);}
    else g.pers=g.pers.filter(x=>x.k!==d.v);delete g.txts[gone];if(!(g.ek in g.txts))g.ek='lieux';g.txt=g.txts[g.ek];redraw();return true;}
  if(a==='chPjT'){if(g&&(g.kind==='chEv'||g.kind==='chSc')){chEdKeep(g);if(g.emb){if(!g.emLock)g.pj=[d.v];redraw();return true;}if(d.v==='*'){const R=chScRef(S.fiches[g.ev]);g.pj=R.every(id=>g.pj.includes(id))?[]:[...new Set([...g.pj,...R])];}else g.pj=g.pj.includes(d.v)?g.pj.filter(x=>x!==d.v):[...g.pj,d.v];redraw();}return true;}
  if(a==='chEvSave'){if(!g||g.kind!=='chEv'||!chCanEv())return true;chEdKeep(g);const nom=(g.nom||'').trim();if(!nom){g.err='Le titre est obligatoire.';redraw();return true;}
    const any=['dj','dm','da'].some(k=>String(g[k]||'').trim()),db=chDateOf(g,'d');
    if(any&&!db){g.err='Début : indique au moins le mois et l\'année (le jour est facultatif).';redraw();return true;}
    if(db&&db.j&&db.j>chDim(db.a,db.m)){g.err='Ce jour n\'existe pas dans ce mois.';redraw();return true;}
    const X=g.pers||[],PF=[];
    if(X.length)for(const [i,y] of [{k:'d',id:g.pid0},...X].entries()){const b=chDateOf(g,y.k);
      if(!b||(b.j&&b.j>chDim(b.a,b.m))){g.err='Période '+(i+1)+' : '+(b?'ce jour n\'existe pas dans ce mois.':'indique au moins le mois et l\'année (le jour est facultatif).');redraw();return true;}
      PF.push({k:y.k,id:y.id||fiRid('p-'),debut:b,duree:Math.max(1,parseInt(g[(y.k==='d'?'':y.k)+'duree'],10)||1),nom:String(g['pn_'+y.k]||'').trim()});}
    g.ovAsk=false;if(PF.length&&d.ov!=='1'){let z=null;for(const p of PF.slice().sort((a,b)=>chPerKey(a)-chPerKey(b))){if(!p.debut.j){z=null;continue;}if(z&&chKey(p.debut)<chKey(z)){g.ovAsk=true;g.err='';redraw();return true;}const e=chEnd(p.debut,p.duree);if(!z||chKey(e)>chKey(z))z=e;}} /* 19/12 : chevauchement, non bloquant */
    const du=Math.max(1,parseInt(g.duree,10)||1),lieux=g.txts.lieux||'';
    const pj=g.pj.filter(id=>S.chars[id]),type=CH_TYPES.includes(g.type)?g.type:'Interscénario';
    let f;if(g.id){const x=S.fiches[g.id];if(!x)return true;f=clone(x);}else f={id:fiRid('f-'),genre:'evenement',vis:'rev',eye:{desc:true,sait:true},desc:'',notes:'',par:ME||'',cree:now};
    f.nom=nom;f.num=(g.num||'').trim();f.type=type;{const old=g.id&&S.fiches[g.id],nn=parseInt(String(f.num).replace(/\D/g,''),10);f.num='';
      /* UX2 : numéro automatique (plus grand du type + 1) ; corrigeable en mode édition ; changement de type = numéro suivant du nouveau type */
      if(!CH_TCL[type])delete f.n;
      else if(old&&old.type===type)f.n=canEdit()&&nn>0?nn:(old.n||nn||xpNextN(type));
      else if(!old&&g.sess&&nn>0)f.n=nn; /* rattachement d'une ancienne session : numéro repris de son titre */
      else f.n=xpNextN(type);}f.duree=du;f.pj=pj;f.lieux=lieux;if(db)f.debut=db;else delete f.debut;
    {const O=f.per||[],ds=(id,k)=>{const t=g.txts[k]||'',o=id&&O.find(p=>p.id===id);return o&&g.t0&&(g.t0[k]||'')===t?o.desc||'':t;}; /* résumé non touché ici : version la plus récente */
      if(PF.length){f.per=PF.map(({k,...p})=>({...p,desc:ds(p.id,k)}));f.per.forEach(p=>{if(!p.nom)delete p.nom;});f.per=chPers(f);f.debut=f.per[0].debut;f.duree=f.per[0].duree;}
      else if(f.per){const t=ds(g.pid0,'d');if(t.trim())f.desc=(f.desc||'').trim()?f.desc+'\n\n'+t:t;delete f.per;}} /* une seule période restante : son résumé rejoint le résumé de l'événement */
    {const x=(g.id&&S.fiches[g.id])||{},hidC=!!x.camp&&!chEvCp(x),hidA=!!x.acte&&!!chEvCp(x)&&!chEvActe(x); /* 19/12 : campagne et acte ; ce qu'on ne voit pas reste */
      if(!hidC){const c=g.camp&&S.fiches[g.camp];if(c&&c.genre==='campagne'&&fiSee(c)){f.camp=c.id;const a=g.acte&&chActes(c).find(y=>y.id===g.acte);if(a)f.acte=a.id;else if(!(hidA&&c.id===x.camp))delete f.acte;}else{delete f.camp;delete f.acte;}}}
    S.dlg=null;FI_AT=null;S.fiches={...S.fiches,[f.id]:f};fiSave(f,true);
    if(g.sess&&canEdit()){saveEvents(S.events.map(e=>e.id===g.sess?{...e,evt:f.id}:e));}
    if(!g.id&&!g.stay){S.fi=f.id;S.uni='evenement';S.view='univers';window.scrollTo(0,0);} /* créé depuis le journal d'XP : on y reste */
    render();setTimeout(()=>toast(g.id?'Événement enregistré':'Événement créé'),0);return true;}
  if(a==='chDelAsk'||a==='chDelNo'||a==='chDelOk'){const x=S.fiches[S.fi];if(!x)return true;const ok=x.genre==='agenda'?chCanAg(x):chCanEv()&&isUser();if(!ok)return true; /* passe UX (Z1-2) */
    if(a==='chDelAsk')S.chDelAsk=x.id;else if(a==='chDelNo')S.chDelAsk=null;
    else{S.chDelAsk=null;S.fi=null;S.uni='chron';fiRemove(x.id);setTimeout(()=>toast(x.genre==='agenda'?'Rendez-vous supprimé':'Événement supprimé'),0);}
    render();return true;}
  if(a==='chEvDelOk'){if(!g||g.kind!=='chEv'||!chCanEv())return true;const x=S.fiches[g.id];S.dlg=null;if(x){S.fi=null;S.uni='chron';fiRemove(x.id);}render();setTimeout(()=>toast('Événement supprimé'),0);return true;}
  if(a==='chTxt'){const f=S.fiches[S.fi];if(!f||!chCanEv()||(d.b==='notes'&&!isGest()))return true;
    if(d.b==='per'){const p=(f.per||[]).find(x=>x.id===d.i);if(p){fiOpenDlg({kind:'chTxt',fid:f.id,b:'per',pid:p.id,txt:p.desc||''});render();}return true;}
    fiOpenDlg({kind:'chTxt',fid:f.id,b:d.b==='notes'?'notes':'desc',txt:d.b==='notes'?(f.notes||''):(f.desc||'')});render();return true;}
  if(a==='chTxtSave'){if(!g||g.kind!=='chTxt')return true;const x=S.fiches[g.fid];if(!x||!chCanEv()||(g.b==='notes'&&!isGest()))return true;const ed=document.getElementById('fiEd'),txt=ed?fiSer(ed):(g.txt||'');
    const n=clone(x);if(g.b==='notes')n.notes=txt;else if(g.b==='per'){const p=(n.per||[]).find(y=>y.id===g.pid);if(!p){setTimeout(()=>toast('Cette période n\'existe plus'),0);return true;}p.desc=txt;}else n.desc=txt;FI_AT=null;S.dlg=null;fiSave(n);return true;}
  /* Agenda */
  if(a==='chAgNew'){if(!chCanEv())return true;const n=chNow();fiOpenDlg({kind:'chAg',id:'',nom:'',dj:n?String(n.j):'',dm:n?String(n.m):'',da:n?String(n.a):'',plus:'',fj:'',fm:'',fa:'',txt:''});render();return true;}
  if(a==='chAgEd'){const f=S.fiches[S.fi];if(!chCanAg(f))return true;const b=f.debut||{},e=chEnd(b,f.duree),pl=(f.duree||1)>1;
    fiOpenDlg({kind:'chAg',id:f.id,nom:f.nom||'',dj:String(b.j||''),dm:String(b.m||''),da:String(b.a||''),plus:pl?'1':'',fj:pl?String(e.j):'',fm:pl?String(e.m):'',fa:pl?String(e.a):'',txt:f.desc||''});render();return true;}
  if(a==='chAgSave'){if(!g||g.kind!=='chAg')return true;const x=g.id&&S.fiches[g.id];if(g.id?!chCanAg(x):!chCanEv())return true;
    const nom=(g.nom||'').trim(),db=chDateOf(g,'d');if(!nom){g.err='Le titre est obligatoire.';redraw();return true;}
    if(!db||!db.j||db.j>chDim(db.a,db.m)){g.err='Date : jour, mois et année.';redraw();return true;}
    let du=1;if(g.plus){const fe=chDateOf(g,'f');if(!fe||!fe.j||fe.j>chDim(fe.a,fe.m)){g.err='Date de fin : jour, mois et année.';redraw();return true;}du=chDays(db,fe)+1;if(du<1){g.err='La date de fin est avant le début.';redraw();return true;}}
    const ed=document.getElementById('fiEd'),txt=ed?fiSer(ed):(g.txt||'');
    const f=x?clone(x):{id:fiRid('f-'),genre:'agenda',vis:'rev',eye:{desc:true,sait:true},par:ME||'',cree:now};f.nom=nom;f.debut=db;f.duree=du;f.desc=txt;
    S.dlg=null;FI_AT=null;fiSave(f);setTimeout(()=>toast(x?'Enregistré':'Rendez-vous ajouté'),0);return true;}
  if(a==='chAgDelOk'){if(!g||g.kind!=='chAg')return true;const x=S.fiches[g.id];if(!chCanAg(x))return true;S.dlg=null;S.fi=null;S.uni='chron';fiRemove(x.id);render();setTimeout(()=>toast('Rendez-vous supprimé'),0);return true;}
  /* Date du jeu */
  if(a==='chNowEd'){if(!canEdit())return true;const n=chNow()||{};fiOpenDlg({kind:'chNow',dj:String(n.j||''),dm:String(n.m||''),da:String(n.a||'')});render();return true;}
  if(a==='chNowAdd'){if(!g||g.kind!=='chNow')return true;let x=chDateOf(g,'d');if(d.v==='last'){const l=chLastEnd();if(l)x=l.d;}else if(x&&x.j){x=d.v==='m'?chAddM(x,1):chAdd(x,+d.v);}
    if(x&&x.j){g.dj=String(x.j);g.dm=String(x.m);g.da=String(x.a);g.err='';}redraw();return true;}
  if(a==='chNowSave'){if(!g||g.kind!=='chNow'||!canEdit())return true;const x=chDateOf(g,'d');if(!x||!x.j||x.j>chDim(x.a,x.m)){g.err='Indique le jour, le mois et l\'année.';redraw();return true;}
    S.dlg=null;const c=clone(S.cal||{});c.date={a:x.a,m:x.m,j:x.j};if(!Array.isArray(c.fetes))c.fetes=clone(CH_FETES0);chCalSave(c);S.chM=null;setTimeout(()=>toast('Date du jeu enregistrée'),0);return true;}
  /* Fêtes */
  if(a==='chFeEye'){if(!isGest())return true;const c=clone(S.cal||{});c.fetes=clone(chFetes());const f=c.fetes.find(x=>x.id===d.id);if(!f)return true;if(f.vis!==false&&!canEdit()){toast('Cacher une fête : MJ et gestion');return true;}f.vis=f.vis===false;chCalSave(c);return true;}
  if(a==='chFeNew'||a==='chFeEd'){if(!canEdit())return true;const f=a==='chFeEd'&&chFetes().find(x=>x.id===d.id),yr=+d.a||(chNow()||{a:new Date().getFullYear()}).a,s=f&&f.surch&&f.surch[yr];
    fiOpenDlg({kind:'chFe',id:f?f.id:'',nom:f?f.nom:'',mode:f?f.mode:'fixe',calc:f?String(f.calc||0):'0',m:f&&f.m?String(f.m):'',j:f&&f.j?String(f.j):'',nbj:String(f?f.nbj||1:1),a:yr,sm:s?String(s.m):'',sj:s?String(s.j):'',txt:f?f.desc||'':''});render();return true;}
  if(a==='chFeSave'){if(!g||g.kind!=='chFe'||!canEdit())return true;const nom=(g.nom||'').trim();if(!nom){g.err='Le nom est obligatoire.';redraw();return true;}
    const c=clone(S.cal||{});c.fetes=clone(chFetes());let f=g.id&&c.fetes.find(x=>x.id===g.id);if(!f){f={id:fiRid('fe-'),vis:true,surch:{}};c.fetes.push(f);}
    f.nom=nom;f.mode=g.mode==='calc'?'calc':'fixe';f.nbj=Math.max(1,parseInt(g.nbj,10)||1);
    if(f.mode==='fixe'){const m=parseInt(g.m,10),j=parseInt(g.j,10);if(!(m>=1&&m<=12)||!(j>=1&&j<=chDim(2000,m))){g.err='Indique le jour et le mois.';redraw();return true;}f.m=m;f.j=j;delete f.calc;}
    else{f.calc=Math.min(3,Math.max(0,parseInt(g.calc,10)||0));const sm=parseInt(g.sm,10),sj=parseInt(g.sj,10);f.surch={...(f.surch||{})};
      if(sm>=1&&sm<=12&&sj>=1&&sj<=chDim(+g.a,sm))f.surch[g.a]={m:sm,j:sj};else if(String(g.sm||g.sj||'').trim()){g.err='Date remplacée : jour et mois.';redraw();return true;}else delete f.surch[g.a];}
    const ed=document.getElementById('fiEd');f.desc=ed?fiSer(ed):(g.txt||'');S.dlg=null;FI_AT=null;chCalSave(c);setTimeout(()=>toast('Fête enregistrée'),0);return true;}
  if(a==='chFeDelOk'){if(!g||g.kind!=='chFe'||!canEdit())return true;const c=clone(S.cal||{});c.fetes=clone(chFetes()).filter(x=>x.id!==g.id);S.dlg=null;chCalSave(c);setTimeout(()=>toast('Fête supprimée'),0);return true;}
  if(a==='chFeV')return true;
  /* Âge */
  if(a==='chNa'){const c=S.chars[d.id];if(!canEditC(c))return true;const n=c.naiss||{};fiOpenDlg({kind:'chNa',cid:c.id,lib:c.type==='PNJ'&&!c.naiss&&!!(c.ageLib||'').trim(),nj:String(n.j||''),nm:String(n.m||''),na:String(n.a||''),env:n.env?'1':'',ageLib:c.ageLib||''});render();return true;}
  if(a==='chNaSave'){if(!g||g.kind!=='chNa')return true;const c=S.chars[g.cid];if(!canEditC(c))return true;const n=clone(c);
    if(c.type==='PNJ'&&g.lib){const L=(g.ageLib||'').trim();if(!L){g.err='Indique l\'âge.';redraw();return true;}n.ageLib=L;delete n.naiss;}
    else{const a2=parseInt(g.na,10),m=parseInt(g.nm,10),j=parseInt(g.nj,10);if(!(a2>0)){g.err='L\'année est obligatoire.';redraw();return true;}
      if(String(g.nj||'').trim()&&!(m>=1&&m<=12)){g.err='Un jour sans mois ne suffit pas : indique le mois.';redraw();return true;}
      const o={a:a2};if(m>=1&&m<=12){o.m=m;if(j>0){if(j>chDim(a2,m)){g.err='Ce jour n\'existe pas dans ce mois.';redraw();return true;}o.j=j;}}if(g.env)o.env=true;n.naiss=o;delete n.ageLib;}
    S.dlg=null;saveChar(n);setTimeout(()=>toast('Enregistré'),0);return true;}
  if(a==='chNaDel'){if(!g||g.kind!=='chNa')return true;const c=S.chars[g.cid];if(!canEditC(c))return true;const n=clone(c);delete n.naiss;delete n.ageLib;S.dlg=null;saveChar(n);return true;}
  /* Rattachements */
  if(a==='chRat'){if(!chRatCan())return true;const e=S.events.find(x=>x.id===d.id);if(!e)return true;fiOpenDlg({kind:'chRatS',sid:e.id,evt:e.evt&&S.fiches[e.evt]?e.evt:''});render();return true;}
  if(a==='chRatSave'){if(!g||g.kind!=='chRatS'||!chRatCan())return true;const v=g.evt&&S.fiches[g.evt]?g.evt:'';S.dlg=null;
    saveEvents(S.events.map(e=>{if(e.id!==g.sid)return e;const n={...e};if(v)n.evt=v;else delete n.evt;return n;}));setTimeout(()=>toast(v?'Session rattachée':'Rattachement retiré'),0);return true;}
  if(a==='chRatOk'){if(!chRatCan()||!S.chRat)return true;const st=S.chRat,R=chRattProps(),m={};
    for(const r of R){const id=r.e.id,sel=id in st.sel?st.sel[id]:(r.ev?r.ev.id:''),chk=id in st.chk?st.chk[id]:!!r.ev;if(chk&&sel&&S.fiches[sel])m[id]=sel;}
    const n=Object.keys(m).length;if(!n)return true;S.chRat=null;S.chPage=null;saveEvents(S.events.map(e=>m[e.id]?{...e,evt:m[e.id]}:e));setTimeout(()=>toast(n+' session'+(n>1?'s':'')+' rattachée'+(n>1?'s':'')),0);return true;}
  return true;}

/* UX2 : filtres de la Chronique (types à cocher ; volet gardé ouvert d'un rendu à l'autre) */
document.addEventListener('change',ev=>{const t=ev.target;if(!t||!t.dataset||t.dataset.chty===undefined)return;const v=t.dataset.chty,L=S.chTs||[];S.chTs=t.checked?[...new Set([...L,v])]:L.filter(x=>x!==v);S.chFo=true;render();});
document.addEventListener('toggle',ev=>{const t=ev.target;if(t&&t.classList&&t.classList.contains('chflt'))S.chFo=t.open;},true);
document.addEventListener('change',ev=>{const t=ev.target;if(!t||!t.dataset||!t.dataset.chcpf)return;S.chCp=t.value||'';S.chFo=true;render();}); /* 19/12 : filtre Campagne */
/* ---------- Scènes à embranchements (22/12/2026) ----------
   Écrites par un MJ, jouées par le joueur d'un PJ (1 ou 2 choix), relues et validées par le MJ : le récit devient alors une scène normale.
   Tant qu'elles ne sont pas validées, elles vivent dans la table scenes_emb (fonctions xp_emb_*, supabase/scenes-embranchements.sql), hors de S.fiches :
   le serveur n'envoie au joueur que les passages débloqués ; seuls le MJ auteur et le joueur les voient (jeton du PIN).
   Arbre : {dep, q1, o1:[{id, lab, txt, m:'t' tronc commun | 'p' propre choix | 'f' fin, q, o:[{id,lab,txt}]}], tr, c2, q2, o2:[{id,lab,txt}], fin}
   S.embL = liste (null : fonctions absentes ou identité sans jeton), S.embO[id] = scène ouverte, S.emD = brouillon en cours d'écriture. */
const EM_ST={prep:['En préparation','pr'],joue:['Au joueur','jo'],relire:['À valider','re']},EM_MAX=5;
const emTok=()=>(typeof toks==='function'&&ME&&toks()[ME])||'';
const emOn=()=>!!S.embL&&!S.asView&&!S.visit&&!!ME&&S.emFor===ME;
const emCan=()=>emOn()&&isGest();
const emList=()=>emOn()?S.embL:[];
const emRpc=(fn,a)=>DB.rpc('xp_emb_'+fn,{p_player:ME,p_token:emTok(),...(a||{})});
const emPJ=id=>{const c=S.chars[id];return c?(c.court||c.nom):'?';};
/* Liste : à l'ouverture, au changement d'identité, au retour au premier plan et après chaque action (pas toutes les 5 s) */
let EM_BUSY=false;
async function emLoad(){if(!DB||!DB.rpc||!ME||S.visit)return;const me=ME;S.emFor=me;
  if(!emTok()){S.embL=null;return;}
  try{const r=await emRpc('liste');if(ME!==me)return;S.embL=Array.isArray(r)?r:[];S.emFail=false;}catch(e){if(ME!==me)return;if(e&&e.status)S.embL=null;else S.emFail=true;}
  render();}
async function emOpen(id){const me=ME;try{const r=await emRpc('lire',{p_id:id});if(ME!==me)return;S.embO={...(S.embO||{}),[id]:r||{absent:true}};
    if(r&&r.arbre&&!(S.emD&&S.emD.id===id&&S.emD.dirty))S.emD={...emDraft(r),...(S.emD&&S.emD.id===id?{open:S.emD.open,l1:S.emD.l1,l2:S.emD.l2}:{})};}
  catch(e){if(ME===me)S.embO={...(S.embO||{}),[id]:{err:true}};}
  render();}
function emTick(){if(!S.id||S.id.state!=='ok'||!S.playersReady||S.gate)return;
  if(ME&&!S.visit&&S.emFor!==ME){S.embL=null;S.embO={};S.emD=null;S.emFor=ME;emLoad();}
  const id=window.__openEmb;if(id&&ME&&!S.visit&&S.ready&&S.fichesReady){window.__openEmb=null;S.view='univers';S.uni='emb';S.fi=id;if(S.embO)delete S.embO[id];window.scrollTo(0,0);}}
document.addEventListener('visibilitychange',()=>{if(document.hidden||!(emOn()||S.emFail))return;emLoad();if(S.view==='univers'&&S.uni==='emb'&&S.fi&&!(S.emD&&S.emD.dirty))emOpen(S.fi);});
const emDraft=r=>({id:r.id,arbre:clone(r.arbre),pj:r.pj,ev:r.ev,meta:clone(r.meta||{}),dirty:false,open:{o1:0,o2:-1},l1:0,l2:0,st:''});
const emOpt=m=>({id:'o'+Math.random().toString(36).slice(2,8),lab:'',txt:'',...(m?{m}:{})});
const emNewTree=()=>({dep:'',q1:'Que fais-tu ?',o1:[emOpt('t'),emOpt('t')],tr:'',c2:false,q2:'Que fais-tu ?',o2:[emOpt(),emOpt()],fin:''});
/* Chemin suivi : même calcul que public.xp_emb_chemin */
function emPath(a,c){const fil=[{t:a.dep||''}];if(!c.length)return {fil,q:a.q1,o:a.o1,fini:false};
  const x=(a.o1||[]).find(o=>o.id===c[0]);if(!x)return null;const m=x.m||'t';fil.push({c:x.lab,t:x.txt||''});if(m==='f')return {fil,fini:true};
  let l,q;if(m==='p'){l=x.o||[];q=x.q;}else{fil.push({t:a.tr||''});if(!a.c2)return {fil,fini:true};l=a.o2||[];q=a.q2;}
  if(c.length<2)return {fil,q,o:l,fini:false};const y=l.find(o=>o.id===c[1]);if(!y)return null;fil.push({c:y.lab,t:y.txt||''});
  if(m==='t'&&(a.fin||'').trim())fil.push({t:a.fin});return {fil,fini:true};}
/* Ce qui manque avant l'envoi (contrôlé aussi par le serveur) */
function emManque(a){const L='ABCDE',M=[],v=s=>!String(s||'').trim(),op=(l,ou)=>(l||[]).forEach((o,i)=>{if(v(o.lab)||v(o.txt))M.push('option '+L[i]+' '+ou);});
  if(v(a.dep))M.push('le départ');if(v(a.q1))M.push('la question du premier choix');op(a.o1,'du premier choix');
  (a.o1||[]).forEach((o,i)=>{if(o.m!=='p')return;if(v(o.q))M.push('la question propre à l\'option '+L[i]);op(o.o,'du choix propre à l\'option '+L[i]);});
  if((a.o1||[]).some(o=>(o.m||'t')==='t')){if(v(a.tr))M.push('le tronc commun');if(a.c2){if(v(a.q2))M.push('la question du deuxième choix');op(a.o2,'du deuxième choix');}}
  return M;}
const emCount=a=>{const t=(a.o1||[]).some(o=>(o.m||'t')==='t');return 1+a.o1.length+a.o1.reduce((n,o)=>n+(o.m==='p'?(o.o||[]).length:0),0)+(t?1+(a.c2?a.o2.length+((a.fin||'').trim()?1:0):0):0);};
/* Après l'envoi : questions, options et enchaînement affichés au joueur = verrouillés ; textes débloqués (dep, tr, fin, t:…) = seulement signalés, toujours modifiables (22/12). Côté serveur : xp_emb_fixe */
function emLock(r){const K=new Set();if(!r||r.etat==='prep')return K;const a=r.arbre,c=r.choix||[];K.add('dep').add('q1').add('o1');(a.o1||[]).forEach(o=>K.add('l:o1:'+o.id));
  const x=(a.o1||[]).find(o=>o.id===c[0]);if(!x)return K;K.add('t:o1:'+x.id).add('m:'+x.id);
  if(x.m==='p'){K.add('q:'+x.id).add('p:'+x.id);(x.o||[]).forEach(o=>K.add('l:p:'+x.id+':'+o.id));if(c[1])K.add('t:p:'+x.id+':'+c[1]);}
  else if((x.m||'t')==='t'){K.add('tr').add('c2');if(a.c2){K.add('q2').add('o2');(a.o2||[]).forEach(o=>K.add('l:o2:'+o.id));if(c[1])K.add('t:o2:'+c[1]).add('fin');}}
  return K;}
/* ----- Entrées : page de l'événement, « À traiter » ----- */
const emPill=x=>{const s=EM_ST[x.etat]||EM_ST.prep,mine=x.mj===ME;return `<span class="empil ${s[1]}">${esc(!mine&&x.etat==='joue'?'À toi de jouer':!mine?'En relecture':s[0])}</span>`;};
const emSub=x=>x.mj!==ME?(x.etat==='joue'?(x.n?'Commencée':'À découvrir'):'Terminée, relue par le MJ'):x.etat==='prep'?(x.complet?'Prête à envoyer':'Textes à compléter'):x.etat==='joue'?(x.n?'Premier choix fait':'Pas encore commencée'):'Scène terminée';
function emRow(x){const d=(x.meta||{}).debut,ok=chOk(d);return `<button type="button" class="chsc" data-act="emGo" data-id="${esc(x.id)}"><span class="chdd">${ok?`<b>${d.j||'—'}</b><small>${esc(chMo(d.m))}</small>`:'<b>?</b>'}</span><span class="chtx"><b>${esc((x.meta||{}).nom||'Sans titre')}</b><small>${esc(emPJ(x.pj)+' · '+emSub(x))}</small></span>${emPill(x)}</button>`;}
function emBlk(f){const L=emList().filter(x=>x.ev===f.id);if(!L.length)return '';
  return fiBlk('ev-em','Scènes en cours',String(L.length),`<div class="chscs">${L.map(emRow).join('')}</div>${L.some(x=>x.mj===ME)?'<div class="muted small">Visibles de toi seul. Chaque joueur voit les siennes une fois envoyées.</div>':''}`);}
function emTodo(){return emList().filter(x=>(x.etat==='joue'&&x.joueur===ME)||(x.etat==='relire'&&x.mj===ME)).map(x=>{const f=S.fiches[x.ev],j=x.etat==='joue';
  return {txt:(j?'Scène à jouer · ':'Scène à valider · ')+((x.meta||{}).nom||''),sub:emPJ(x.pj)+(f?' · '+f.nom:''),attrs:`data-act="emGo" data-id="${esc(x.id)}"`};});}
/* ----- Page ----- */
function emView(){const id=S.fi,r=(S.embO||{})[id];
  if(!ME||S.visit||S.asView)return fiUniBack()+`<div class="card empty">Cette scène n'est pas visible avec ce compte.</div>`;
  if(!r){if(S.emFor===ME&&DB&&S.emReq!==id){S.emReq=id;emOpen(id).finally(()=>{S.emReq=null;});}return `<div class="card empty">Chargement de la scène…</div>`;}
  if(r.err)return fiUniBack()+`<div class="card empty">Scène injoignable pour l'instant.<div class="actions"><button type="button" class="btn" data-act="emRe">Réessayer</button></div></div>`;
  if(r.absent)return fiUniBack()+`<div class="card empty">Cette scène n'est plus en cours : elle a été validée ou retirée.</div>`;
  const f=S.fiches[r.ev],mj=r.mj===ME&&!!r.arbre,play=r.joueur===ME&&r.etat==='joue'&&(!mj||S.emPlay===id),ed=mj&&!play,b=S.emD&&S.emD.id===id?S.emD:null;
  const st=play?'<span class="empil jo">À toi de jouer</span>':mj?`<span class="empil ${EM_ST[r.etat][1]}">${EM_ST[r.etat][0]}</span>`:'<span class="empil re">En relecture</span>';
  let h=`<div class="ux2top">${crumb(CR_UNI,['Chronique','data-act="uni" data-v="chron"'],f&&fiSee(f)?[esc(f.nom),`data-act="chScUp" data-id="${esc(f.id)}"`]:null)}<span class="ux2sp"></span>${ed?`<button type="button" class="ibtn" data-act="emHead" aria-label="Modifier le titre, la date ou le PJ">${ICON.crayon}</button><button type="button" class="ibtn del" data-act="emDel" data-v="ask" aria-label="Supprimer la scène">${ICON.corbeille}</button>`:''}</div>`;
  if(ed&&S.emAsk==='del')h+=`<div class="delconf"><div><b>Supprimer « ${esc(r.meta.nom||'')} » ?</b> Tous ses textes seront perdus${r.etat==='prep'?'':', et le joueur n\'y aura plus accès'}.</div><div class="acts"><button class="btn" data-act="emAsk" data-v="">Annuler</button><button class="btn danger" data-act="emDel" data-v="ok">Confirmer</button></div></div>`;
  h+=`<div class="card fihead chhead"><div class="chhm">${f?`<span class="chpil ${chCl(f)}">${esc(chNumOf(f)||'')}</span>`:''}<span class="muted small">${esc(chOk(r.meta.debut)?chRangeTxt(r.meta.debut,r.meta.duree||1):'Sans date')}</span><span class="ux2sp"></span>${st}</div><h2 class="finm">${esc(r.meta.nom||'')}</h2><div class="muted small">${esc(emPJ(r.pj))}</div></div>`;
  if(mj&&r.joueur===ME&&r.etat==='joue')h+=`<div class="empl"><button type="button" class="lnk" data-act="emPlay">${play?'Revenir à l\'écriture':'Jouer la scène'}</button></div>`;
  if(!ed)return h+emPlayHtml(r,play);
  return h+(r.etat==='relire'&&!(S.emEdit===id&&b)?emRelire(r,f):b?emWrite(r,b):'');}
/* Joueur : son chemin, puis le choix en cours */
function emPlayHtml(r,play){const c=r.chemin||{fil:[]},sel=S.emSel&&S.emSel.id===r.id&&S.emSel.n===r.n?S.emSel.v:'';
  let h=`<div class="card chread emread">${c.fil.map(p=>(p.c?`<div class="emch">${esc(p.c)}</div>`:'')+fiRich(p.t)).join('')}`;
  if(play&&!c.fini)h+=`<div class="emq"><h3>${esc(c.q||'')}</h3>${(c.o||[]).map(o=>`<button type="button" class="emo" data-act="emSel" data-v="${esc(o.id)}" aria-pressed="${sel===o.id}">${esc(o.lab)}</button>`).join('')}${sel?`<button type="button" class="btn emok" data-act="emOk"${EM_BUSY?' disabled':''}>Confirmer ce choix</button>`:''}${S.emErr?`<div class="small emerr" role="alert">${esc(S.emErr)}</div>`:''}<div class="muted small">Un choix confirmé est définitif. Tu peux fermer et reprendre plus tard.</div></div>`;
  else if(c.fini)h+=`<div class="emfin"><b>Fin de la scène.</b> Le MJ la relit, puis elle rejoindra la Chronique.</div>`;
  return h+'</div>';}
/* MJ : relecture et validation */
function emRelire(r,f){const p=emPath(r.arbre,r.choix)||{fil:[]},nb=emCount(r.arbre)-p.fil.length,ch=p.fil.filter(x=>x.c),x1=r.arbre.o1.find(o=>o.id===r.choix[0])||{},qs=[r.arbre.q1,x1.m==='p'?x1.q:r.arbre.q2],ask=S.emAsk||'';
  return `<div class="emcols"><div class="emmain"><div class="card chread">${p.fil.map(x=>fiRich(x.t)).join('')}</div><button type="button" class="btn ghost emadd" data-act="emEdOn">${ICON.crayon} Corriger les textes</button></div><aside class="emside">
    <div class="card"><h3 class="emh">Choix de ${esc(emPJ(r.pj))}</h3>${ch.map((x,i)=>`<div class="emcx"><span class="cmain"><small class="muted">${esc(qs[i]||'')}</small><b>${esc(x.c)}</b></span><button type="button" class="lnk emred" data-act="emAsk" data-v="c${i+1}" aria-label="Annuler le choix : ${esc(x.c)}">Annuler</button></div>${ask==='c'+(i+1)?`<div class="delconf"><div>${i===0&&ch.length>1?'Le joueur reprendra au premier choix. Le deuxième sera annulé aussi.':'Le joueur reprendra à ce choix.'}</div><div class="acts"><button class="btn" data-act="emAsk" data-v="">Garder</button><button class="btn danger" data-act="emUndo" data-n="${i+1}">Annuler le choix</button></div></div>`:''}`).join('')}</div>
    <div class="card emsend">${f&&fiSee(f)?'':`<div class="field"><label for="emEv">L'événement n'existe plus : choisis-en un autre</label><select id="emEv">${fiAll().filter(e=>e.genre==='evenement'&&fiSee(e)).sort((a,b)=>chPerKey(b)-chPerKey(a)).map(e=>`<option value="${esc(e.id)}">${esc(e.nom)}</option>`).join('')}</select></div>`}
      <div class="small">${ask==='v'?(nb>0?`${nb>1?`Les ${nb} textes non lus seront supprimés`:'Le texte non lu sera supprimé'} définitivement et les choix ne pourront plus être annulés.`:'Les choix ne pourront plus être annulés.'):'Après validation, toute la table lit cette scène dans la Chronique.'}</div>
      <label class="jrck"><input type="checkbox" id="emNot" data-emnot${S.emNot===false?'':' checked'}> Notifier les joueurs de tous les PJ</label>${S.emErr?`<div class="small emerr" role="alert">${esc(S.emErr)}</div>`:''}
      <div class="actions">${ask==='v'?`<button type="button" class="btn" data-act="emAsk" data-v="">Revenir</button><button type="button" class="btn pri" data-act="emVal"${EM_BUSY?' disabled':''}>Confirmer</button>`:'<button type="button" class="btn pri" data-act="emAsk" data-v="v">Valider la scène</button>'}</div></div></aside></div>`;}
/* MJ : écriture */
const emEd=(k,v,lab,lk)=>`<div class="field"><span class="flab">${lab}</span>${lk?'<div class="small emlu">Déjà débloqué par le joueur</div>':''}<div class="edbar">${edImgBtn()}${ED_BTN}</div><div class="fiedw"><div class="fied emfied" data-emk="${esc(k)}" contenteditable="true" role="textbox" aria-multiline="true" aria-label="${esc(lab.replace(/<[^>]+>/g,''))}" spellcheck="true">${fiEdHtml(v||'')}</div><div class="fisug" role="listbox" hidden></div></div></div>`;
const emIn=(k,v,lab,lk)=>`<div class="field"><label for="em-${esc(k)}">${lab}</label><input id="em-${esc(k)}" type="text" data-emk="${esc(k)}" value="${esc(v||'')}" autocomplete="off" maxlength="200"${lk?' disabled':''}></div>`;
const EM_M=[['t','Rejoint le tronc commun'],['p','A son propre choix'],['f','S\'arrête là']],EM_ML={t:'tronc commun',p:'son propre choix',f:'s\'arrête là'};
function emOpts(b,k,l,K,base){const lock=K.has(k),fix=l.length<=2;return l.map((o,i)=>{const key=k+':'+o.id,op=base?b.open[k]===i:true,lk=K.has('l:'+key),tk=K.has('t:'+key);
    const body=`${emIn('l:'+key,o.lab,'Ce que le joueur choisit',lk)}${emEd('t:'+key,o.txt,'Sa suite'+(k==='o1'?' propre':''),tk)}${k==='o1'?`<div class="field"><span class="flab">Et après ?</span><div class="seg emseg" role="group" aria-label="Et après ?">${EM_M.map(([v,t])=>`<button type="button" data-act="emMode" data-id="${esc(o.id)}" data-v="${v}" aria-pressed="${(o.m||'t')===v}"${K.has('m:'+o.id)?' disabled':''}>${t}</button>`).join('')}</div></div>${o.m==='p'?`<div class="emsub">${emIn('q:'+o.id,o.q,'Sa question',K.has('q:'+o.id))}${emOpts(b,'p:'+o.id,o.o||[],K,false)}</div>`:''}`:''}
      <div class="emfoot">${k==='o1'?`<button type="button" class="lnk" data-act="emRead" data-i="${i}">Lire ce chemin</button>`:'<span></span>'}${lock||fix?'':`<button type="button" class="lnk emred" data-act="emOptDel" data-k="${esc(k)}" data-id="${esc(o.id)}">${b.ask===key?'Confirmer le retrait':'Retirer l\'option'}</button>`}</div>`;
    return base?`<div class="emopt"><button type="button" class="emoh" data-act="emFold" data-k="${esc(k)}" data-i="${i}" aria-expanded="${op}"><span class="emlt">${'ABCDE'[i]}</span><span class="cmain" data-emt="${esc(key)}">${esc(o.lab||'Nouvelle option')}</span>${k==='o1'?`<small class="muted">${esc(EM_ML[o.m||'t'])}</small>`:''}<span aria-hidden="true">${op?'⌃':'⌄'}</span></button>${op?`<div class="emob">${body}</div>`:''}</div>`:`<div class="emopt"><div class="emob"><b class="small">Option ${'ABCDE'[i]}</b>${body}</div></div>`;}).join('')
  +(lock||l.length>=EM_MAX?'':`<button type="button" class="btn ghost emadd" data-act="emOptAdd" data-k="${esc(k)}">+ Option (${l.length} sur ${EM_MAX})</button>`);}
function emWrite(r,b){const a=b.arbre,K=emLock(r),t=a.o1.some(o=>(o.m||'t')==='t'),sec=(ti,body,ex)=>`<section class="card emsec"><div class="emsh"><h3 class="emh">${ti}</h3>${ex||''}</div>${body}</section>`;
  let h=`<div class="emcols"><div class="emmain">`;
  if(r.etat!=='prep')h+=`<div class="muted small emnote">${r.etat==='relire'?'Le joueur a terminé.':'La scène est chez le joueur.'} Tous les textes se corrigent, puis s'enregistrent : il verra la nouvelle version à la prochaine ouverture, sans être prévenu. Les questions et les options qu'il a déjà vues sont verrouillées.${r.etat==='relire'?'<div class="actions"><button type="button" class="btn" data-act="emEdNo">Revenir à la relecture</button></div>':''}</div>`;
  h+=sec('Départ',emEd('dep',a.dep,'Texte lu en premier',K.has('dep'))+(r.etat==='prep'?`<div class="muted small">${FI_MEP}</div>`:''));
  h+=sec('Premier choix',emIn('q1',a.q1,'Question posée au joueur',K.has('q1'))+emOpts(b,'o1',a.o1,K,true));
  if(t){h+=sec('Tronc commun',emEd('tr',a.tr,'L\'histoire se rejoint ici',K.has('tr'))+`<div class="muted small">Ce texte doit rester vrai pour toutes les options qui le rejoignent. Une blessure, un objet trouvé ou une rencontre se raconte dans la suite propre de l'option.</div>`);
    if(a.c2){h+=sec('Deuxième choix',emIn('q2',a.q2,'Question posée au joueur',K.has('q2'))+emOpts(b,'o2',a.o2,K,true),K.has('c2')?'':`<button type="button" class="lnk emred" data-act="emC2">${b.ask==='c2'?'Confirmer le retrait':'Retirer ce choix'}</button>`);
      h+=sec('Fin commune',emEd('fin',a.fin,'Facultative',K.has('fin')));}
    else if(!K.has('c2'))h+=`<button type="button" class="btn ghost emadd" data-act="emC2">+ Deuxième choix</button>`;}
  return h+`</div><aside class="emside"><div class="card emsend"><div id="emSt" aria-live="polite">${emStHtml(r,b)}</div></div><div class="card empv" id="emPv">${emPvHtml(b)}</div></aside></div>`;}
function emStHtml(r,b){const M=emManque(b.arbre),ask=S.emAsk==='env',n=emCount(b.arbre),prep=r.etat==='prep',pjo=Object.values(S.players).some(p=>!p.parti&&(p.persos||[]).includes(b.pj)),nm=esc(emPJ(b.pj));
  return `<div class="small">${M.length?`<b>Il manque :</b> ${esc(M.slice(0,4).join(', '))}${M.length>4?` et ${M.length-4} autre${M.length>5?'s':''}`:''}.`:`<b>Tout est écrit.</b> ${n} textes en tout.`}${pjo?'':` <span class="emerr">${nm} n'a pas de joueur : la scène ne peut pas être envoyée.</span>`}</div>
    ${ask?`<div class="small">Envoyer la scène à ${nm} ? Son joueur reçoit une notification et peut commencer tout de suite.</div>`:''}${S.emErr?`<div class="small emerr" role="alert">${esc(S.emErr)}</div>`:''}
    <div class="muted small" id="emSv">${esc(b.st||(b.dirty?(prep?'Enregistrement automatique…':'Corrections non enregistrées'):'Enregistré'))}</div>
    <div class="actions">${!prep?`<button type="button" class="btn pri" data-act="emSave"${M.length||!b.dirty||EM_BUSY?' disabled':''}>Enregistrer les corrections</button>`
      :ask?`<button type="button" class="btn" data-act="emAsk" data-v="">Annuler</button><button type="button" class="btn pri" data-act="emSend"${EM_BUSY?' disabled':''}>Confirmer</button>`
      :`<button type="button" class="btn" data-act="emKeep">Garder en préparation</button><button type="button" class="btn pri" data-act="emAsk" data-v="env"${M.length||!pjo?' disabled':''}>Envoyer à ${nm}</button>`}</div>`;}
/* Récit tel que le joueur le lira */
function emPvHtml(b){const a=b.arbre,L='ABCDE',x=a.o1[b.l1]||a.o1[0],l2=x.m==='p'?(x.o||[]):(x.m||'t')==='t'&&a.c2?a.o2:[],y=l2[b.l2]||l2[0],p=emPath(a,y?[x.id,y.id]:[x.id])||{fil:[]};
  const chips=(l,on,k)=>`<div class="chips">${l.map((o,i)=>`<button type="button" class="chip" data-act="emPvS" data-k="${k}" data-i="${i}" aria-pressed="${o===on}">${esc((o.lab||'').trim()||'Option '+L[i])}</button>`).join('')}</div>`;
  return `<h3 class="emh">Ce que lira le joueur</h3><span class="flab">Premier choix</span>${chips(a.o1,x,'l1')}${l2.length?`<span class="flab">Deuxième choix</span>${chips(l2,y,'l2')}`:''}<div class="empvt">${p.fil.map(q=>(q.t||'').trim()?fiRich(q.t):'<p class="muted small">[texte à écrire]</p>').join('')}</div>`;}
const emPvSheet=g=>S.emD?fiShell(g,'Lire ce chemin',`<div class="empv">${emPvHtml(S.emD)}</div><div class="actions"><button class="btn" data-act="closeSheet">Fermer</button></div>`):null;
/* ----- Brouillon : lecture d'une clé, saisie, enregistrement ----- */
function emSetK(a,k,v){const s=k.split(':');if(s.length===1){a[k]=v;return;}if(s[0]==='q'){const o=a.o1.find(x=>x.id===s[1]);if(o)o.q=v;return;}
  const w=s[0]==='l'?'lab':'txt',l=s[1]==='p'?((a.o1.find(x=>x.id===s[2])||{}).o||[]):a[s[1]]||[],o=l.find(x=>x.id===s[s.length-1]);if(o)o[w]=v;}
const emLst=(a,k)=>k.startsWith('p:')?(a.o1.find(x=>x.id===k.slice(2))||{}).o:a[k];
let EM_T=null;
function emTouch(){const b=S.emD;if(!b)return;b.dirty=true;b.st='';b.rev=(b.rev||0)+1;S.emErr='';const r=(S.embO||{})[b.id];clearTimeout(EM_T);if(r&&r.etat==='prep')EM_T=setTimeout(()=>emSave(true),2500);}
function emLive(){const b=S.emD,r=b&&(S.embO||{})[b.id];if(!r)return;const s=document.getElementById('emSt'),p=document.getElementById('emPv');if(s)s.innerHTML=emStHtml(r,b);if(p)p.innerHTML=emPvHtml(b);}
const EM_ERR={forbidden:'Cette scène n\'est pas modifiable avec ce compte.',lu:'Le joueur vient d\'avancer : une question ou une option modifiée est maintenant sous ses yeux et ne peut plus changer. La scène est rechargée, refais tes autres corrections.',manque:'Il manque un texte.',joueur:'Ce PJ n\'a pas de joueur.',deja:'La scène a changé entre-temps : elle est rechargée.',ev:'L\'événement n\'existe plus : choisis-en un autre.',option:'Ce choix n\'est plus proposé.',taille:'Les textes sont trop longs.'};
const emErrT=r=>r&&EM_ERR[r.err]||'Connexion impossible, réessaie.';
async function emSave(auto,b){b=b||S.emD;if(!b)return false;clearTimeout(EM_T);if(!b.dirty)return true;const rev=b.rev;let r=null;
  try{r=await emRpc('set',{p_id:b.id,p_pj:b.pj,p_ev:b.ev,p_meta:b.meta,p_arbre:b.arbre});}catch(e){r=null;}
  if(r&&r.ok){if(b.rev===rev)b.dirty=false;b.st='';const o=(S.embO||{})[b.id];if(o&&o.arbre){o.arbre=clone(b.arbre);if(o.chemin){const c=emPath(o.arbre,o.choix||[]);if(c)o.chemin={...o.chemin,fil:c.fil};}o.meta=clone(b.meta);o.pj=b.pj;o.ev=b.ev;}
    if(S.embL)S.embL=S.embL.map(x=>x.id===b.id?{...x,meta:clone(b.meta),pj:b.pj,ev:b.ev,complet:!emManque(b.arbre).length}:x);emLive();return true;}
  if(auto&&!r){b.st='Hors connexion : nouvel essai dans quelques secondes';EM_T=setTimeout(()=>emSave(true),8000);}else{S.emErr=emErrT(r);if(r&&r.err==='lu')b.dirty=false;}
  emLive();return false;}
/* Fenêtre « Nouvelle scène » › À embranchements, et crayon de la page */
function emHeadSave(g,nom,db,pj,err){if(!emCan()&&!g.emId)return true;const du=Math.max(1,parseInt(g.duree,10)||1),meta={nom};if(db)meta.debut=db;if(db&&db.j&&du>1)meta.duree=du;if(g.per)meta.per=g.per;
  if(g.emId){const b=S.emD;if(!b||b.id!==g.emId)return true;b.meta=meta;if(!g.emLock)b.pj=pj;emTouch();S.dlg=null;FI_AT=null;S._force=true;render();emSave(false).then(()=>render());return true;}
  if(EM_BUSY)return true;EM_BUSY=true;const id=fiRid('em-'),arbre=emNewTree();
  emRpc('set',{p_id:id,p_pj:pj,p_ev:g.ev,p_meta:meta,p_arbre:arbre}).catch(()=>null).then(r=>{EM_BUSY=false;if(!r||!r.ok){err(emErrT(r));return;}
    S.dlg=null;FI_AT=null;S.embO={...(S.embO||{}),[id]:{id,mj:ME,joueur:null,pj,ev:g.ev,etat:'prep',meta,n:0,arbre,choix:[]}};S.emD=emDraft(S.embO[id]);S.embL=[...(S.embL||[]),{id,mj:ME,joueur:null,pj,ev:g.ev,etat:'prep',meta,n:0,complet:false}];
    S.emAsk='';S.emErr='';S.view='univers';S.uni='emb';S.fi=id;S._force=true;window.scrollTo(0,0);render();});return true;}
const emNotify=(k,id)=>notify({kind:k,eId:id,from:ME,tok:emTok()});
async function emDo(fn,a,then){if(EM_BUSY)return;EM_BUSY=true;S.emErr='';S._force=true;render();const id=S.fi;let r=null;try{r=await emRpc(fn,{p_id:id,...a});}catch(e){r=null;}EM_BUSY=false;
  if(r&&r.ok){await then(r,id);}else{S.emErr=emErrT(r);if(r&&(r.err==='deja'||r.err==='lu'||r.err==='option')){await emOpen(id);S.emErr=emErrT(r);}}
  S._force=true;render();emLoad();}
function emAct(a,d){const b=S.emD,redraw=()=>{S._force=true;render();return true;},id=S.fi,r=(S.embO||{})[id];
  if(a==='emGo'){const kp=S.emD&&S.emD.dirty&&S.emD.id===d.id;if(S.emD&&S.emD.dirty&&!kp&&((S.embO||{})[S.emD.id]||{}).etat==='prep')emSave(true,S.emD);if(S.embO&&!kp)delete S.embO[d.id];S.emAsk='';S.emErr='';S.emSel=null;S.emPlay=null;S.emEdit=null;S.emNot=true;S.dlg=null;S.view='univers';S.uni='emb';S.fi=d.id;window.scrollTo(0,0);return redraw();}
  if(!ME||S.visit||S.asView)return true;
  if(a==='emRe'){if(S.embO)delete S.embO[id];return redraw();}
  if(a==='emPvS'){if(!b)return true;b[d.k]=+d.i;if(d.k==='l1')b.l2=0;if(S.dlg&&S.dlg.kind==='emPv')S._fiRedraw=true;emLive();if(S.dlg)render();return true;}
  if(!r)return true;
  if(a==='emAsk'){S.emAsk=d.v||'';S.emErr='';return redraw();}
  if(a==='emPlay'){S.emPlay=S.emPlay===id?null:id;S.emSel=null;return redraw();}
  if(a==='emSel'){S.emSel={id,n:r.n,v:d.v};return redraw();}
  if(a==='emOk'){const s=S.emSel;if(!s||s.id!==id||s.n!==r.n)return true;
    emDo('choisir',{p_n:r.n+1,p_opt:s.v},async(x,i)=>{S.emSel=null;const mine=(S.embO[i]||{}).arbre;if(mine)await emOpen(i);else S.embO={...S.embO,[i]:x.sc};if(x.sc.etat==='relire'){S.emPlay=null;emNotify('embFin',i);}});return true;}
  if(r.mj!==ME||!r.arbre)return true;
  if(a==='emEdOn'){S.emEdit=id;S.emAsk='';S.emErr='';window.scrollTo(0,0);if(!b||b.id!==id)S.emD=emDraft(r);return redraw();}
  if(a==='emEdNo'){emSave(false).then(ok=>{if(ok){S.emEdit=null;window.scrollTo(0,0);}redraw();});return true;}
  if(a==='emUndo'){S.emEdit=null;emDo('annuler',{p_n:+d.n},async(x,i)=>{S.emAsk='';await emOpen(i);emNotify('embAnn',i);toast('Choix annulé, le joueur est prévenu');});return true;}
  if(a==='emVal'){const e=document.getElementById('emEv'),nt=S.emNot!==false;
    emDo('valider',{p_ev:e?e.value:r.ev},async(x,i)=>{S.emAsk='';S.embL=(S.embL||[]).filter(y=>y.id!==i);S.emD=null;delete S.embO[i];S.fiches={...S.fiches,[x.sid]:x.fiche};mdEmbEnd(i,x.fiche.desc);S.fi=x.sid;S.uni='scene';window.scrollTo(0,0);if(nt)notify({kind:'scene',sId:x.sid,from:ME});toast('Scène publiée dans la Chronique');});return true;}
  if(a==='emDel'){if(d.v!=='ok'){S.emAsk='del';return redraw();}clearTimeout(EM_T);
    emDo('suppr',{},async(x,i)=>{mdEmbEnd(i,'');S.emAsk='';S.emD=null;S.embL=(S.embL||[]).filter(y=>y.id!==i);delete S.embO[i];if(S.fiches[r.ev]){S.fi=r.ev;S.uni='evenement';}else{S.fi=null;S.uni='chron';}toast('Scène supprimée');});return true;}
  if(!b||b.id!==id)return true;const A=b.arbre;
  if(a==='emHead'){const m=b.meta||{},t=m.debut||{};fiOpenDlg({kind:'chSc',id:'',emb:'1',emId:id,emLock:r.etat!=='prep',ev:S.fiches[b.ev]?b.ev:'',per:m.per||'',nom:m.nom||'',dj:t.j?String(t.j):'',dm:t.m?String(t.m):'',da:t.a?String(t.a):'',duree:String(m.duree||1),pj:[b.pj],txt:''});if(!S.dlg.ev)S.dlg=null;render();return true;}
  if(a==='emKeep'){emSave(false).then(ok=>{if(ok){if(S.fiches[b.ev])chGo(b.ev);toast('Gardée en préparation');}else redraw();});return true;}
  if(a==='emSave'){emSave(false).then(ok=>{if(ok)toast('Corrections enregistrées');else if(!b.dirty){const e=S.emErr;emOpen(id).then(()=>{S.emErr=e;redraw();});}redraw();});return true;}
  if(a==='emSend'){(async()=>{if(!await emSave(false)){redraw();return;}emDo('envoyer',{},async(x,i)=>{S.emAsk='';await emOpen(i);emNotify('embEnv',i);toast('Scène envoyée');});})();return true;}
  if(a==='emFold'){b.open[d.k]=b.open[d.k]===+d.i?-1:+d.i;b.ask='';return redraw();}
  if(a==='emRead'){b.l1=+d.i;b.l2=0;if((window.innerWidth||0)<1000){fiOpenDlg({kind:'emPv'});render();}else{emLive();const p=document.getElementById('emPv');if(p&&p.scrollIntoView)p.scrollIntoView({block:'nearest'});}return true;}
  const K=emLock(r);
  if(a==='emMode'){const o=A.o1.find(x=>x.id===d.id);if(!o||K.has('m:'+o.id))return true;o.m=d.v;if(d.v==='p'&&!(o.o||[]).length){o.q=o.q||'Que fais-tu ?';o.o=[emOpt(),emOpt()];}emTouch();return redraw();}
  if(a==='emOptAdd'){const l=emLst(A,d.k);if(!l||K.has(d.k)||l.length>=EM_MAX)return true;l.push(emOpt(d.k==='o1'?'t':''));if(d.k in b.open)b.open[d.k]=l.length-1;emTouch();return redraw();}
  if(a==='emOptDel'){const l=emLst(A,d.k),i=l?l.findIndex(x=>x.id===d.id):-1,key=d.k+':'+d.id;if(i<0||K.has(d.k)||l.length<=2)return true;
    const o=l[i],plein=(o.lab||'').trim()||(o.txt||'').trim();if(plein&&b.ask!==key){b.ask=key;return redraw();}l.splice(i,1);b.ask='';if(d.k in b.open)b.open[d.k]=-1;b.l1=b.l2=0;emTouch();return redraw();}
  if(a==='emC2'){if(K.has('c2'))return true;const plein=A.c2&&(A.o2.some(o=>(o.lab||'').trim()||(o.txt||'').trim())||(A.fin||'').trim());if(plein&&b.ask!=='c2'){b.ask='c2';return redraw();}b.ask='';A.c2=!A.c2;if(A.c2)b.open.o2=0;b.l2=0;emTouch();return redraw();}
  return true;}
/* Saisie sur la page : le brouillon suit chaque frappe ; l'éditeur qui a le curseur porte #fiEd / #fiSug (liens « @ ») */
document.addEventListener('input',ev=>{const t=ev.target;if(!t||!t.dataset)return;if(t.dataset.emnot!==undefined){S.emNot=t.checked;return;}const k=t.dataset.emk;if(!k||!S.emD)return;S._force=false; /* une synchronisation ne redessine pas la page pendant la saisie */
  emSetK(S.emD.arbre,k,t.isContentEditable?fiSer(t):t.value);emTouch();if(S.emAsk==='env')S.emAsk='';emLive();
  if(k.startsWith('l:')){const e=document.querySelector(`[data-emt="${k.slice(2)}"]`);if(e)e.textContent=t.value||'Nouvelle option';}});
document.addEventListener('focusin',ev=>{const t=ev.target;if(!t||!t.dataset||!t.dataset.emk)return;S._force=false;if(!t.isContentEditable||t.id==='fiEd')return;const o=document.getElementById('fiEd'),s=document.getElementById('fiSug');if(o)o.removeAttribute('id');if(s){s.hidden=true;s.innerHTML='';s.removeAttribute('id');}
  FI_AT=null;t.id='fiEd';const b=t.parentNode.querySelector('.fisug');if(b)b.id='fiSug';});
