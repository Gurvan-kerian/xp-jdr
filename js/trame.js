/* ---------- La Trame (lot du 12/12/2026) : toile commune des secrets de la campagne, Univers › Récit (S.uni='trame')
   Collection « trame », un document par élément : pos-<n> {x,y} · app-<aléa> {n,x,y} · lien-<aléa> {a,b,pts,aa,ba,color,dash,arrow,lab,lt}
   hyp-<aléa> {txt,x,y} · zone-<aléa> {name,x,y,w,h,c} · ep-<aléa> {name,x} ; + par, cree, modif, mpar.
   Le contenu des secrets est lu en direct (S.secrets), jamais recopié ; le préparé n'apparaît que chez le MJ en action.
   Tout identifié modifie (hors Visiteur) ; enregistrement à la fin de chaque geste ; dernier écrit gagnant par élément.
   La page vit dans un bloc persistant (TR.root) replacé dans #trHost après chaque render() ; pas de redessin pendant un geste. ---------- */
const TR_T='La Trame';
const TR_META=['par','cree','modif','mpar'];
const TR_CW=220,TR_MR=48,TR_MY=48;
const TR_KN={vm:'Vérité majeure',vmin:'Vérité mineure',h:'Indice'},TR_KC={vm:'#2c7a6e',vmin:'#7d5aa6',h:'#b07a22'};
const TR_ZC=['#4f8f6a','#8a63b8','#c08a2e','#4a72a8','#b5566a','#7d8f3a'];
const TR_LC=['#7a5a3a','#23395b','#2c7a6e','#7d5aa6','#b07a22','#b5452f'];
const trCan=()=>isUser()&&!S.visit;
let TR=null;
const trStab=o=>o===undefined?'∅':JSON.stringify(trSort(o));
function trSort(o){if(Array.isArray(o))return o.map(trSort);if(o&&typeof o==='object'){const r={};for(const k of Object.keys(o).sort())r[k]=trSort(o[k]);return r;}return o;}
const trContent=x=>{if(!x)return undefined;const o={};for(const k in x)if(!TR_META.includes(k))o[k]=x[k];return o;};
const trUid=p=>p+'-'+Date.now().toString(36).slice(-4)+Math.random().toString(36).slice(2,7);
const trP=p=>(+p[0]).toFixed(1)+','+(+p[1]).toFixed(1);

/* ---------- lecture des secrets (en direct) ---------- */
function trEls(s,G){const L=[];for(const k of ['vm','vmin','h'])((s.slots||{})[k]||[]).forEach((x,i)=>{
  if(x&&!x.hid)L.push({k,i,st:'rv',txt:x.txt||''});else if(x&&x.hid&&G)L.push({k,i,st:'prep',txt:x.txt||''});else L.push({k,i,st:'sc'});});return L;}
function trTitle(s,G){if(titreVis(s))return {t:s.titre,prep:false};if(G&&s.titre)return {t:s.titre,prep:true};return {t:'',prep:false};}
const trLab=n=>ROMAN[n-1]||String(n);
/* clés révélées (pastille « nouveau » jusqu'à la prochaine visite) */
function trRevKeys(){const K=[];for(const s of S.secrets||[]){if(titreVis(s))K.push(s.n+':titre');for(const k of ['vm','vmin','h'])((s.slots||{})[k]||[]).forEach((x,i)=>{if(x&&!x.hid)K.push(s.n+':'+k+':'+i);});}return K;}
function trSeenGet(){try{const v=JSON.parse(localStorage.getItem('xp.trSeen')||'null');return Array.isArray(v)?v:null;}catch(e){return null;}}
function trSeenSet(){try{localStorage.setItem('xp.trSeen',JSON.stringify(trRevKeys()));}catch(e){}}
function trNewKeys(seen){if(!seen)return new Set();const S0=new Set(seen);return new Set(trRevKeys().filter(k=>!S0.has(k)));}
/* tuile de l'accueil Univers */
function trDocs(){return Object.entries(S.trame||{}).map(([id,x])=>({id,...x}));}
function trSum(){const L=trDocs(),f=L.filter(x=>/^lien-/.test(x.id)).length,h=L.filter(x=>/^hyp-/.test(x.id)).length;
  return S.trameReady?f+' fil'+(f>1?'s':'')+' · '+h+' hypothèse'+(h>1?'s':''):'chargement…';}
function trNew(){const k=trNewKeys(trSeenGet()).size;return k+uniNewCount('trame',trDocs().filter(x=>x.mpar&&x.mpar!==ME));}
/* recherche générale : hypothèses et textes des liens */
function trSrch(){const R=[];for(const x of trDocs()){if(/^hyp-/.test(x.id)&&x.txt)R.push({id:x.id,sub:'Hypothèse',txt:x.txt});else if(/^lien-/.test(x.id)&&x.lab)R.push({id:x.id,sub:'Lien',txt:x.lab});}return R;}

/* ---------- état local ---------- */
function trInit(){if(TR)return TR;TR={root:null,D:{},base:{},pend:{},meta:{},sig:'',secrets:[],eras:[],notes:[],links:[],zones:[],undo:[],redo:[],
  sel:null,msel:new Set(),hl:null,tool:'sel',drag:null,led:null,ghost:null,routes:{},panel:false,view:{x:40,y:40,k:.7},space:false,linkFrom:null,
  pts:new Map(),seen0:null,newK:new Set(),attached:false,fitted:false,lp:null,more:false};return TR;}
const trQ=s=>TR.root.querySelector(s);
const trRR=()=>TR.root.getBoundingClientRect();
const trW=()=>TR.root.clientWidth,trH=()=>TR.root.clientHeight;
const trLoc=e=>{const r=trRR();return [e.clientX-r.left,e.clientY-r.top];};
const trWorld=e=>{const [x,y]=trLoc(e),v=TR.view;return [(x-v.x)/v.k,(y-v.y)/v.k];};
const trE=()=>trCan();

/* synchronisation : S.trame (base partagée) → TR.D (travail), sans écraser un écrit local en attente */
function trSync(){const T=TR,m=S.trame||{},now=Date.now();let ch=false;
  const ids=new Set([...Object.keys(m),...Object.keys(T.base)]);
  for(const id of ids){const rc=trContent(m[id]);if(m[id])T.meta[id]={par:m[id].par,cree:m[id].cree,modif:m[id].modif,mpar:m[id].mpar};
    if(T.pend[id]){if(trStab(rc)===trStab(T.base[id])){delete T.pend[id];continue;}if(now-T.pend[id]<20000)continue;delete T.pend[id];}
    if(trStab(rc)!==trStab(T.base[id])){if(rc===undefined){delete T.base[id];delete T.D[id];}else{T.base[id]=JSON.parse(JSON.stringify(rc));T.D[id]=JSON.parse(JSON.stringify(rc));}ch=true;}}
  return ch;}
/* tableaux de travail (les objets sont ceux de TR.D, plus leur id) */
function trBuild(){const T=TR,D=T.D,G=isGest(),by=p=>Object.keys(D).filter(k=>k.startsWith(p)).sort().map(k=>Object.assign(D[k],{id:k}));
  T.eras=by('ep-');T.notes=by('hyp-');T.zones=by('zone-');const L=by('lien-');const apps=by('app-');
  const secs=(S.secrets||[]).slice().sort((a,b)=>a.n-b.n);let placed=[],todo=[];
  T.secrets=secs.map(s=>{const p=D['pos-'+s.n],o={id:'s'+s.n,n:s.n,s,els:trEls(s,G),title:trTitle(s,G),echo:apps.filter(a=>+a.n===s.n),x:p?p.x:null,y:p?p.y:null};
    if(p)placed.push(o);else todo.push(o);return o;});
  if(todo.length){const ys=[...placed,...T.notes].map(o=>o.y),y0=ys.length?Math.max(...ys)+260:60;todo.forEach((o,j)=>{o.x=40+(j%8)*250;o.y=y0+Math.floor(j/8)*230;o.auto=true;});}
  const ok=new Set([...T.secrets.map(o=>o.id),...apps.filter(a=>T.secrets.some(o=>o.n===+a.n)).map(a=>a.id),...T.notes.map(o=>o.id)]);
  T.links=L.filter(l=>ok.has(l.a)&&ok.has(l.b));
  T.orphans=apps.filter(a=>!T.secrets.some(o=>o.n===+a.n)).map(a=>a.id).concat(L.filter(l=>!(ok.has(l.a)&&ok.has(l.b))).map(l=>l.id));}
/* documents attendus d'après les tableaux (sans les champs techniques) */
function trOut(){const T=TR,o={},cp=x=>{const r={};for(const k in x)if(k!=='id'&&k!=='open')r[k]=x[k];return JSON.parse(JSON.stringify(r));};
  for(const a of [...T.eras,...T.notes,...T.zones,...T.links])o[a.id]=cp(a);
  for(const s of T.secrets){if(!s.auto||s.moved)o['pos-'+s.n]={x:Math.round(s.x),y:Math.round(s.y)};for(const e of s.echo)o[e.id]={n:s.n,x:Math.round(e.x),y:Math.round(e.y)};}
  for(const id in T.D)if(/^pos-/.test(id)&&!o[id]&&!(S.secrets||[]).some(s=>'pos-'+s.n===id))o[id]=cp(T.D[id]); /* position d'un secret absent : gardée */
  return o;}
/* enregistrement : un document par élément changé ; suppression → docs_supprimes */
function trCommit(){const T=TR;if(!trE()||!S.secretsReady||!S.trameReady)return;const out=trOut(),now=new Date().toISOString();
  for(const id in out){const c=out[id];if(trStab(c)===trStab(T.base[id]))continue;const m=T.meta[id]||{};const doc={...c,par:m.par||ME,cree:m.cree||now,modif:now,mpar:ME};
    T.meta[id]={par:doc.par,cree:doc.cree,modif:now,mpar:ME};T.base[id]=JSON.parse(JSON.stringify(c));T.pend[id]=Date.now();persist('trame/'+id,doc);S.trame={...(S.trame||{}),[id]:doc};}
  for(const id of Object.keys(T.base))if(!(id in out)){delete T.base[id];T.pend[id]=Date.now();persistDel('trame/'+id);const n={...(S.trame||{})};delete n[id];S.trame=n;}
  T.D=JSON.parse(JSON.stringify(out));T.sig='';trBuild();}
/* placement automatique des nouveaux secrets : enregistré une fois (identifiés) */
function trPlaceNew(){if(!trE())return;const T=TR;if(!T.secrets.some(s=>s.auto))return;for(const s of T.secrets)if(s.auto)s.moved=true;trCommit();}
function trSnap(){const T=TR;T.undo.push(JSON.stringify(trOut()));if(T.undo.length>100)T.undo.shift();T.redo=[];}
function trChanged(){trCommit();}
function trUndo(){const T=TR;if(!T.undo.length)return;T.redo.push(JSON.stringify(trOut()));trRestore(T.undo.pop());}
function trRedo(){const T=TR;if(!T.redo.length)return;T.undo.push(JSON.stringify(trOut()));trRestore(T.redo.pop());}
function trRestore(js){const T=TR;T.D=JSON.parse(js);trBuild();for(const s of T.secrets)if(T.D['pos-'+s.n])s.auto=false;T.sel=null;T.msel.clear();trCommit();trPaint();trPanel();}

/* ---------- recherche d'éléments ---------- */
function trNode(id){if(!id)return null;const T=TR;for(const s of T.secrets){if(s.id===id)return {k:'sec',s,o:s,id};const e=s.echo.find(x=>x.id===id);if(e)return {k:'echo',s,o:e,id};}
  const n=T.notes.find(x=>x.id===id);return n?{k:'note',o:n,id}:null;}
const trLink=id=>TR.links.find(l=>l.id===id),trZone=id=>TR.zones.find(z=>z.id===id),trEra=id=>TR.eras.find(e=>e.id===id);
const trAll=()=>[...TR.secrets,...TR.secrets.flatMap(s=>s.echo),...TR.notes];
const trEl=id=>TR.root.querySelector(`[data-id="${CSS.escape(id)}"]`);

/* ---------- rendu ---------- */
function trRing(o){const L=[...o.els],n=L.length;if(!n)return '';const r=44,C=2*Math.PI*r,seg=C/n,gap=Math.min(4,seg*.3);
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><g transform="rotate(-90 50 50)">${L.map((e,i)=>`<circle cx="50" cy="50" r="${r}" fill="none" stroke="${e.st==='rv'?TR_KC[e.k]:e.st==='prep'?'url(#trH'+e.k+')':'#ddd0b3'}" stroke-width="${e.st==='sc'?4:6}" stroke-dasharray="${(seg-gap).toFixed(2)} ${(C-seg+gap).toFixed(2)}" stroke-dashoffset="${(-i*seg).toFixed(2)}"/>`).join('')}</g></svg>`;}
function trSheet(o){const rv=o.els.filter(e=>e.st!=='sc'),t=o.title;
  return `<div class="trsh"><h4>Secret ${esc(trLab(o.n))} · ${t.t?esc(t.t)+(t.prep?' <small class="trprep">préparé</small>':''):'<i>Titre scellé</i>'}</h4>`+
    (rv.length?rv.map(e=>`<div class="trit${e.st==='prep'?' is-prep':''}" style="--c:${TR_KC[e.k]}"><small>${TR_KN[e.k]}${e.st==='prep'?' · préparé':''}</small>${esc(e.txt)}</div>`).join(''):'<div class="trnone">Rien de révélé pour l\'instant.</div>')+'</div>';}
function trCardHTML(o,id,echo){const rv=o.els.filter(e=>e.st==='rv').length,lb=trLab(o.n),op=echo?echo.open:o.open,t=o.title;
  return `<div class="trmed">${trRing(o)}<div class="trcore"><span class="trrn" style="font-size:${[0,27,27,25,21,18,16][Math.min(6,lb.length)]}px">${esc(lb)}</span></div>${TR.newK.size&&[...TR.newK].some(k=>k.split(':')[0]==String(o.n))?'<span class="trnew">nouveau</span>':''}</div>`+
    `<div class="trtt${t.t?'':' unk'}${t.prep?' prep':''}">${esc(t.t||'Titre scellé')}</div><div class="trcap">${echo?'<i>apparition · </i>':''}${rv} / ${o.els.length} · <button type="button" class="trtog" data-tog="${esc(id)}">${op?'replier':'lire'}</button></div>`+
    (op?`<div class="trtxt">${trSheet(o)}</div>`:'');}
function trMatch(o,q){return JSON.stringify([o.title.t,o.els.map(e=>e.txt||'')]).toLowerCase().includes(q);}
function trPaint(){const T=TR;if(!T.root)return;const qi=trQ('#trQ'),q=(qi?qi.value:'').trim().toLowerCase();
  trQ('#trGuides').innerHTML=T.eras.map(e=>`<div class="trguide" style="left:${e.x}px"></div>`).join('');
  trQ('#trZones').innerHTML=T.zones.map(z=>`<div class="trzone${T.msel.has(z.id)?' is-msel':''}" data-id="${esc(z.id)}" style="left:${z.x}px;top:${z.y}px;width:${z.w}px;height:${z.h}px;--zc:${esc(z.c||TR_ZC[0])}"><div class="trzl">${esc(z.name||'Zone')}</div>${trE()?`<div class="trrs" data-rs="${esc(z.id)}"></div>`:''}</div>`).join('');
  const card=(o,id,x,y,echo)=>{const op=echo?echo.open:o.open,cls=(o.title.t?'':' is-seal')+(op?' is-open':'')+(echo?' is-echo':'')+(T.msel.has(id)?' is-msel':'')+(q?(trMatch(o,q)?' is-match':' is-dim'):'');
    return `<div class="trcard${cls}" data-id="${esc(id)}" style="left:${x}px;top:${y}px">${trCardHTML(o,id,echo)}</div>`;};
  trQ('#trCards').innerHTML=T.secrets.map(o=>card(o,o.id,o.x,o.y)+o.echo.map(e=>card(o,e.id,e.x,e.y,e)).join('')).join('')+
    T.notes.map(n=>{const st=trNoteSt(n.id);return `<div class="trnote${st?' st-'+st:''}${T.msel.has(n.id)?' is-msel':''}${st&&(T.nOpen||T.msel.has(n.id))?' is-open':''}${q&&!String(n.txt||'').toLowerCase().includes(q)?' is-dim':''}" data-id="${esc(n.id)}" style="left:${n.x}px;top:${n.y}px">${st?'<span class="trnb" aria-label="Hypothèse"><i class="trs1"></i><i class="trs2"></i><span class="trnt">'+esc(n.txt||'')+'</span></span>':`<b>Hypothèse</b><span class="trnt">${esc(n.txt||'')}</span>`}</div>`;}).join('');
  trQ('#trCards').querySelectorAll('.trnb').forEach(b=>b.classList.toggle('is-cut',b.scrollHeight>b.clientHeight+2));
  trLinks();trFrise();}

/* ---------- géométrie des liens ---------- */
function trGeom(id){const el=trEl(id),N=trNode(id);if(!el||!N)return null;
  if(N.k!=='note')return {circ:1,cx:el.offsetLeft+TR_CW/2,cy:el.offsetTop+TR_MY,r:TR_MR+3};
  return {circ:0,cx:el.offsetLeft+el.offsetWidth/2,cy:el.offsetTop+el.offsetHeight/2,w:el.offsetWidth/2+3,h:el.offsetHeight/2+3};}
const trCenter=id=>{const g=trGeom(id);return g?[g.cx,g.cy]:null;};
function trEdge(g,a){const c=Math.cos(a),s=Math.sin(a);if(g.circ)return {p:[g.cx+c*g.r,g.cy+s*g.r],n:[c,s]};
  const t=Math.min(Math.abs(g.w/(c||1e-9)),Math.abs(g.h/(s||1e-9)));return {p:[g.cx+c*t,g.cy+s*t],n:Math.abs(Math.abs(c*t)-g.w)<1?[Math.sign(c),0]:[0,Math.sign(s)]};}
const trAng=(g,p)=>Math.atan2(p[1]-g.cy,p[0]-g.cx);
function trRoute(l,ov){ov=ov||{};const ga=trGeom(ov.aId||l.a);if(!ga)return null;const pts=l.pts||[];
  const bId=ov.p?null:(ov.bId||l.b),gb=bId?trGeom(bId):null;if(!gb&&!ov.p)return null;
  const tb=gb?[gb.cx,gb.cy]:ov.p,aa=(!ov.aId&&l.aa!=null)?l.aa:trAng(ga,pts[0]||tb),A=trEdge(ga,aa);let B,nb=null;
  if(gb){const ba=(!ov.bId&&l.ba!=null)?l.ba:trAng(gb,pts.length?pts[pts.length-1]:A.p);const e=trEdge(gb,ba);B=e.p;nb=e.n;}else B=ov.p;
  const Q=[A.p,...pts,B],n=Q.length,Tg=[],mids=[];
  for(let i=0;i<n;i++){if(i===0){const d=Math.hypot(Q[1][0]-Q[0][0],Q[1][1]-Q[0][1]);Tg.push([A.n[0]*d,A.n[1]*d]);}
    else if(i===n-1){const d=Math.hypot(Q[i][0]-Q[i-1][0],Q[i][1]-Q[i-1][1]);Tg.push(nb?[-nb[0]*d,-nb[1]*d]:[Q[i][0]-Q[i-1][0],Q[i][1]-Q[i-1][1]]);}
    else Tg.push([(Q[i+1][0]-Q[i-1][0])/2,(Q[i+1][1]-Q[i-1][1])/2]);}
  let d='M'+trP(Q[0]);for(let i=0;i<n-1;i++){const c1=[Q[i][0]+Tg[i][0]/3,Q[i][1]+Tg[i][1]/3],c2=[Q[i+1][0]-Tg[i+1][0]/3,Q[i+1][1]-Tg[i+1][1]/3];
    d+=` C${trP(c1)} ${trP(c2)} ${trP(Q[i+1])}`;mids.push([(Q[i][0]+3*c1[0]+3*c2[0]+Q[i+1][0])/8,(Q[i][1]+3*c1[1]+3*c2[1]+Q[i+1][1])/8]);}
  return {d,Q,A:A.p,B,mids};}
function trFam(id){const N=trNode(id);return N&&N.s?[N.s.id,...N.s.echo.map(e=>e.id)]:[id];}
function trLinks(){const T=TR,L=trQ('#trLinks'),focus=T.hl||(T.sel&&!trLink(T.sel)&&!trZone(T.sel)?T.sel:null);let h='';T.routes={};
  for(const s of T.secrets)for(const e of s.echo){const a=trCenter(s.id),b=trCenter(e.id);if(a&&b)h+=`<path class="trthr" d="M${trP(a)} L${trP(b)}"/>`;}
  const F=focus?(T.hlF||trFam(focus)):null;
  const list=[...T.links];if(T.ghost)list.push(T.ghost.l);
  for(const l of list){const r=trRoute(l,T.ghost&&T.ghost.l===l?T.ghost.ov:null);if(!r)continue;T.routes[l.id]=r;
    const on=F&&(F.includes(l.a)||F.includes(l.b)),c=(T.sel===l.id||(T.ghost&&T.ghost.l===l))?'is-sel':on?'is-on':'',col=l.color||TR_LC[0],w=2.4+(c?1:0),da=l.dash==='dash'?`${(w*3.5).toFixed(1)} ${(w*2.6).toFixed(1)}`:l.dash==='dot'?`0.1 ${(w*2.8).toFixed(1)}`:'none';
    h+=`<g class="trlk ${c}" data-lk="${esc(l.id)}" style="--c:${esc(col)}"><path class="trhalo" d="${r.d}" style="stroke-width:${w+6}"/><path class="trln" d="${r.d}" style="stroke:${esc(col)};stroke-width:${w};stroke-dasharray:${da}"/><path class="trhit" data-id="${esc(l.id)}" d="${r.d}"/></g>`;}
  L.innerHTML=h;L.classList.toggle('is-fade',!!(F||(T.sel&&trLink(T.sel))));
  for(const l of list){const g=L.querySelector(`[data-lk="${CSS.escape(l.id)}"]`),p=g&&g.querySelector('.trln');if(!p)continue;let Tl=0;try{Tl=p.getTotalLength();}catch(e){}if(!Tl)continue;let x='';
    const ar=st=>{const e=p.getPointAtLength(st?0:Tl),q=p.getPointAtLength(st?Math.min(Tl,14):Math.max(0,Tl-14)),a=Math.atan2(e.y-q.y,e.x-q.x),s=13;return `<path class="trah" style="fill:${esc(l.color||TR_LC[0])}" d="M${trP([e.x,e.y])} L${trP([e.x-s*Math.cos(a-.42),e.y-s*Math.sin(a-.42)])} L${trP([e.x-s*Math.cos(a+.42),e.y-s*Math.sin(a+.42)])}Z"/>`;};
    if(l.arrow==='end'||l.arrow==='both')x+=ar(false);if(l.arrow==='start'||l.arrow==='both')x+=ar(true);
    if(l.lab){const m=p.getPointAtLength(Tl*(l.lt??.5));x+=`<g class="trlb" data-lab="${esc(l.id)}" transform="translate(${trP([m.x,m.y])})"><title>${esc(trWho(l.id))}</title><rect rx="7"/><text text-anchor="middle" dy="6">${esc(l.lab)}</text></g>`;}
    if(x)g.insertAdjacentHTML('beforeend',x);}
  for(const g of L.querySelectorAll('g.trlb')){try{const t=g.querySelector('text'),b=t.getBBox(),q=g.querySelector('rect');q.setAttribute('x',b.x-8);q.setAttribute('y',b.y-3);q.setAttribute('width',b.width+16);q.setAttribute('height',b.height+6);}catch(e){}}
  trHandles();}
/* Hypothèses par joueur (13/12) : billet selon le nom du joueur qui a créé l'hypothèse (par ; ME pour une hypothèse pas encore enregistrée) ; autres comptes : post-it */
const TR_NST={gurvan:'gu',joe:'jo',emilie:'em',alice:'al',florent:'fl'};
function trNoteSt(id){const m=TR.meta[id],p=(m&&m.par)||ME,pl=p&&S.players&&S.players[p];if(!pl||!pl.nom)return '';return TR_NST[String(pl.nom).trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')]||'';}
function trWho(id){const m=TR.meta[id];if(!m)return '';const nm=p=>(S.players[p]&&S.players[p].nom)||'';const a=nm(m.par),b=nm(m.mpar);return a?('Par '+a+(b&&b!==a?' · modifié par '+b:'')):'';}
function trHandles(){const T=TR;let h='';const l=T.sel&&trLink(T.sel),r=l&&T.routes[l.id];
  if(l&&r&&!T.ghost&&trE()){const R=8/T.view.k,r2=6/T.view.k;
    r.mids.forEach((m,i)=>{h+=`<circle class="tradd" data-add="${i}" cx="${m[0]}" cy="${m[1]}" r="${r2}"><title>Glisser pour ajouter un point de passage</title></circle>`;});
    (l.pts||[]).forEach((p,i)=>{h+=`<circle class="trwp" data-wp="${i}" cx="${p[0]}" cy="${p[1]}" r="${R}"><title>Glisser ; double-clic pour retirer</title></circle>`;});
    h+=`<circle class="trend" data-end="a" cx="${r.A[0]}" cy="${r.A[1]}" r="${R}"><title>Glisser autour du secret, ou vers un autre élément</title></circle><circle class="trend" data-end="b" cx="${r.B[0]}" cy="${r.B[1]}" r="${R}"><title>Glisser autour du secret, ou vers un autre élément</title></circle>`;}
  trQ('#trHdl').innerHTML=h;trLbar();}
const TR_LI={solid:'<path d="M2 10 H18" stroke="currentColor" stroke-width="2.4"/>',dash:'<path d="M2 10 H18" stroke="currentColor" stroke-width="2.4" stroke-dasharray="4 3"/>',dot:'<path d="M2 10 H18" stroke="currentColor" stroke-width="2.6" stroke-dasharray="0.1 4.5" stroke-linecap="round"/>',
  none:'<path d="M2 10 H18" stroke="currentColor" stroke-width="2"/>',end:'<path d="M2 10 H16 M11 5 L17 10 L11 15" fill="none" stroke="currentColor" stroke-width="2"/>',start:'<path d="M18 10 H4 M9 5 L3 10 L9 15" fill="none" stroke="currentColor" stroke-width="2"/>',both:'<path d="M4 10 H16 M8 5 L3 10 L8 15 M12 5 L17 10 L12 15" fill="none" stroke="currentColor" stroke-width="2"/>'};
const trLic=k=>`<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">${TR_LI[k]}</svg>`;
function trLbar(){const T=TR,t=trQ('#trLtb'),l=T.sel&&trLink(T.sel),r=l&&T.routes[l.id];if(!l||!r||T.ghost||T.led||(T.drag&&T.drag.moved)||!trE()){t.className='';return;}
  const on=(k,v,d)=>(l[k]||d)===v?'is-on':'';
  t.innerHTML=`<div class="trtg">${TR_LC.map(c=>`<button type="button" class="${on('color',c,TR_LC[0])}" data-lt="color" data-v="${c}" aria-label="Couleur"><i class="trcl" style="background:${c}"></i></button>`).join('')}</div>
    <div class="trtg">${[['solid','Trait plein'],['dash','Tirets'],['dot','Points']].map(([v,n])=>`<button type="button" class="${on('dash',v,'solid')}" data-lt="dash" data-v="${v}" title="${n}" aria-label="${n}">${trLic(v)}</button>`).join('')}</div>
    <div class="trtg">${[['none','Sans flèche'],['end','Flèche vers l\'arrivée'],['start','Flèche vers le départ'],['both','Double flèche']].map(([v,n])=>`<button type="button" class="${on('arrow',v,'none')}" data-lt="arrow" data-v="${v}" title="${n}" aria-label="${n}">${trLic(v)}</button>`).join('')}</div>
    <div class="trtg"><button type="button" class="trwide" data-lt="text">Texte</button><button type="button" class="trwide trdel" data-lt="del">Supprimer</button></div>`;
  t.className='is-on';const b=t.getBoundingClientRect(),v=T.view,ys=[r.A[1],r.B[1],...(l.pts||[]).map(p=>p[1]),...r.mids.map(m=>m[1])].map(y=>v.y+y*v.k),xs=[r.A[0],r.B[0]].map(x=>v.x+x*v.k),x=(xs[0]+xs[1])/2;
  let left=Math.min(Math.max(70,x-b.width/2),trW()-b.width-8),top=Math.min(...ys)-b.height-24;const bh=trQ('#trBar').offsetHeight;if(top<bh+8)top=Math.max(...ys)+24;if(top+b.height>trH()-56)top=bh+8;t.style.left=Math.max(4,left)+'px';t.style.top=top+'px';}
function trFrise(){trQ('#trEvs').innerHTML=[...TR.eras].sort((a,b)=>a.x-b.x).map(e=>`<div class="trev" data-ev="${esc(e.id)}" title="${esc(e.name)}">${esc(e.name)}</div>`).join('');trPlace();}
function trPlace(){const v=TR.view,L=[...TR.root.querySelectorAll('#trEvs .trev')].map(el=>({el,e:trEra(el.dataset.ev)})).filter(x=>x.e).sort((a,b)=>a.e.x-b.e.x);L.forEach((x,i)=>{const l=v.x+x.e.x*v.k,n=L[i+1];x.el.style.left=l+'px';x.el.style.maxWidth=n?Math.max(40,(n.e.x-x.e.x)*v.k-6)+'px':'none';});}
function trApply(){const v=TR.view;trQ('#trWorld').style.transform=`translate(${v.x}px,${v.y}px) scale(${v.k})`;trQ('#trWorld').classList.toggle('is-far',v.k<.55);trPlace();trHandles();trKeep();}
let trKvT=null;function trKeep(){clearTimeout(trKvT);trKvT=setTimeout(()=>{try{sessionStorage.setItem('xp.trView',JSON.stringify(TR.view));}catch(e){}},300);}
function trBounds(ids){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;const L=ids?trAll().filter(o=>ids.includes(o.id)):trAll();
  for(const o of L){const el=trEl(o.id);if(!el)continue;x0=Math.min(x0,o.x);y0=Math.min(y0,o.y);x1=Math.max(x1,o.x+el.offsetWidth);y1=Math.max(y1,o.y+Math.min(el.offsetHeight,170));}
  if(!ids)for(const z of TR.zones){x0=Math.min(x0,z.x);y0=Math.min(y0,z.y);x1=Math.max(x1,z.x+z.w);y1=Math.max(y1,z.y+z.h);}return x0>x1?{x0:0,y0:0,x1:1000,y1:800}:{x0,y0,x1,y1};}
function trFit(ids,kMax){const B=trBounds(ids),vw=trW(),top=trQ('#trBar').offsetHeight+10,vh=trH()-top-60,W=B.x1-B.x0+60,H=B.y1-B.y0+60,v=TR.view;
  v.k=Math.max(.12,Math.min(kMax||1,Math.min(vw/W,vh/H)));v.x=(vw-W*v.k)/2-(B.x0-30)*v.k;v.y=top+(vh-H*v.k)/2-(B.y0-30)*v.k;trApply();}
function trZoomAt(cx,cy,k,abs){const v=TR.view,nk=Math.max(.12,Math.min(2.5,abs?k:v.k*k)),wx=(cx-v.x)/v.k,wy=(cy-v.y)/v.k;v.k=nk;v.x=cx-wx*nk;v.y=cy-wy*nk;trApply();}

/* ---------- outils ---------- */
const TR_TI={sel:['Sélection','V','<path d="M5 3 L5 17 L9 13 L12 19 L14 18 L11 12 L16 12 Z" fill="currentColor"/>'],hand:['Déplacer la vue','H','<path d="M7 11 V5 a1.3 1.3 0 0 1 2.6 0 V10 M9.6 9 V3.8 a1.3 1.3 0 0 1 2.6 0 V10 M12.2 9.5 V5 a1.3 1.3 0 0 1 2.6 0 V11 M14.8 10 V7.5 a1.3 1.3 0 0 1 2.6 0 V13 a6 6 0 0 1 -6 6 H10 a5 5 0 0 1 -4 -2 L3.5 13 a1.4 1.4 0 0 1 2.2 -1.7 L7 13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>'],
  link:['Lien : glisser d\'un élément à un autre','L','<circle cx="5" cy="15" r="2.6" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="16" cy="5" r="2.6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M7 13.5 C 10 13, 10 7, 13.6 6.3" fill="none" stroke="currentColor" stroke-width="1.8"/>'],
  note:['Hypothèse : cliquer pour la poser','N','<path d="M4 3 H16 V13 L12 17 H4 Z M12 17 V13 H16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>'],
  zone:['Zone : tracer un cadre','Z','<rect x="3" y="4" width="14" height="12" rx="4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-dasharray="3 2.4"/>']};
const TR_HELP={sel:'Clic : sélectionner · glisser : déplacer · glisser dans le vide : sélection multiple · double-clic : lire ou modifier · ronds creux d\'un lien : ajouter un point · clic droit : menu',hand:'Glisser pour déplacer la vue (ou Espace + glisser, à tout moment)',
  link:'Glisse d\'un médaillon à un autre ; l\'outil reste actif (Échap ou V pour revenir à la sélection)',note:'Clique là où poser l\'hypothèse (ou double-clic dans le vide, à tout moment)',zone:'Trace le cadre de la zone ; l\'outil reste actif (Échap ou V pour revenir)'};
const trToolBtn=k=>`<button type="button" data-tool="${k}" class="trtl-${k}" title="${TR_TI[k][0]} (${TR_TI[k][1]})" aria-label="${TR_TI[k][0]}"><svg width="22" height="22" viewBox="0 0 20 20" aria-hidden="true">${TR_TI[k][2]}</svg><kbd>${TR_TI[k][1]}</kbd></button>`;
function trSetTool(t){const T=TR;if(!trE()&&t!=='sel'&&t!=='hand')t='sel';T.tool=t;for(const b of TR.root.querySelectorAll('#trTools [data-tool]'))b.classList.toggle('is-on',b.dataset.tool===t);const v=trQ('#trVp');v.className=v.className.replace(/\bt-\w+/g,'').trim();v.classList.add('t-'+t);trQ('#trHelp').textContent=trE()?TR_HELP[t]:'Lecture seule · glisser pour déplacer la vue · double-clic sur un secret : lire';}
function trMsg(t){const m=trQ('#trMsg');m.textContent=t;m.style.display='block';clearTimeout(trMsg.t);trMsg.t=setTimeout(()=>m.style.display='none',3200);}

/* ---------- sélection et fiche ---------- */
function trSelect(id,keep){const T=TR;if(!keep){T.msel.clear();if(id&&!trLink(id))T.msel.add(id);}T.sel=id;if(!id||trLink(id)||trZone(id))T.panel=false;trPaint();trPanel();}
function trOpenSheet(id){const T=TR,N=trNode(id);if(!N||!N.s)return;T.sel=id;T.msel=new Set([id]);T.panel=true;trPaint();trPanel();}
function trPanel(){const T=TR,p=trQ('#trPan'),N=trNode(T.sel);if(!T.panel||!N||!N.s){p.className='';p.innerHTML='';return;}const o=N.s,rv=o.els.filter(e=>e.st==='rv').length;p.className='is-on';
  p.innerHTML=`<button type="button" class="trx" data-p="close" aria-label="Fermer">×</button><div class="trsub">${rv} révélé${rv>1?'s':''} sur ${o.els.length}</div>${trSheet(o)}
    <div class="trfoot"><button type="button" class="trb" data-act="lnk" data-t="secret" data-n="${o.n}">Ouvrir dans Secrets</button></div>`;}

/* ---------- édition sur place ---------- */
const trEditing=()=>!!(TR&&TR.root&&TR.root.querySelector('[contenteditable=true]'))||!!(TR&&TR.led);
function trInline(el,done){el.contentEditable='true';el.focus();const r=document.createRange();r.selectNodeContents(el);const s=getSelection();s.removeAllRanges();s.addRange(r);
  const fin=ok=>{el.removeEventListener('blur',bl);el.removeEventListener('keydown',kd);el.contentEditable='false';done(ok?el.innerText.replace(/\n+$/,''):null);trRelease();};
  const bl=()=>fin(true),kd=e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();el.removeEventListener('blur',bl);fin(false);}else if(e.key==='Enter'&&!e.shiftKey&&el.classList.contains('trzl')){e.preventDefault();el.blur();}};
  el.addEventListener('blur',bl);el.addEventListener('keydown',kd);}
function trEditNote(id){if(!trE())return;const el=TR.root.querySelector(`[data-id="${CSS.escape(id)}"] .trnt`),n=trNode(id);if(!el||!n)return;trInline(el,v=>{if(v!=null&&v!==n.o.txt){trSnap();n.o.txt=v;trChanged();}trPaint();});}
function trEditZone(id){if(!trE())return;const el=TR.root.querySelector(`.trzone[data-id="${CSS.escape(id)}"] .trzl`),z=trZone(id);if(!el||!z)return;trInline(el,v=>{if(v!=null&&v.trim()&&v!==z.name){trSnap();z.name=v.trim();trChanged();}trPaint();});}
let trLedT=0;
function trEditLab(l,at){if(!trE())return;const T=TR;if(at!=null)l.lt=at;const i=trQ('#trLed');T.led=l;let x=trW()/2,y=trH()/2;
  const p=TR.root.querySelector(`#trLinks [data-lk="${CSS.escape(l.id)}"] .trln`);if(p){try{const Tl=p.getTotalLength(),m=p.getPointAtLength(Tl*(l.lt??.5));x=T.view.x+m.x*T.view.k;y=T.view.y+m.y*T.view.k;}catch(e){}}
  i.value=l.lab||'';i.style.left=x+'px';i.style.top=y+'px';i.style.display='block';trLedT=Date.now();i.focus();i.select();setTimeout(()=>{if(T.led)i.focus();},30);trLbar();}
function trCloseLab(ok){const T=TR,i=trQ('#trLed');if(!T.led)return;const l=T.led;T.led=null;i.style.display='none';
  if(ok&&i.value.trim()!==(l.lab||'')){trSnap();l.lab=i.value.trim();if(!l.lab)delete l.lt;trChanged();}else{const b=TR.base[l.id];if(b){if(b.lt==null)delete l.lt;else l.lt=b.lt;}}trLinks();trRelease();}
function trEditEra(id){if(!trE())return;const e=trEra(id),ev=TR.root.querySelector(`#trEvs [data-ev="${CSS.escape(id)}"]`);if(!e||!ev)return;const i=document.createElement('input');i.value=e.name;i.style.left=ev.style.left;i.className='trein';trQ('#trFrise').appendChild(i);TR.eraEd=true;i.focus();i.select();
  let done=false;const fin=ok=>{if(done)return;done=true;TR.eraEd=false;if(ok&&i.value.trim()&&i.value!==e.name){trSnap();e.name=i.value.trim();trChanged();}i.remove();trFrise();trRelease();};
  i.addEventListener('keydown',k=>{k.stopPropagation();if(k.key==='Enter')fin(true);else if(k.key==='Escape')fin(false);});i.addEventListener('blur',()=>fin(true));}

/* ---------- menu contextuel ---------- */
let trCtxAct={};
function trCtxOpen(e,items){const c=trQ('#trCtx');trCtxAct={};c.innerHTML=items.map((it,i)=>{if(it==='-')return '<hr>';if(it.html)return it.html;trCtxAct[i]=it.f;return `<button type="button" data-ci="${i}" class="${it.cls||''}"${it.at||''}>${esc(it.t)}</button>`;}).join('');c.className='is-on';
  const r=c.getBoundingClientRect(),[x,y]=trLoc(e);c.style.left=Math.max(4,Math.min(x,trW()-r.width-8))+'px';c.style.top=Math.max(4,Math.min(y,trH()-r.height-8))+'px';}
function trCtxClose(){const c=TR&&TR.root&&trQ('#trCtx');if(c)c.className='';}
function trMenuFor(e,t){const T=TR,w=trWorld(e),E=trE();t=t||e.target;
  const lk=t.closest('#trLinks [data-id],#trLinks g.trlb'),c=t.closest('.trcard,.trnote'),zn=t.closest('.trzone'),ev=t.closest('[data-ev]');
  if(ev){if(!E)return null;const id=ev.dataset.ev;return [{t:'Renommer l\'époque',f:()=>trEditEra(id)},{t:'Supprimer l\'époque',cls:'trdel',f:()=>{trSnap();T.eras=T.eras.filter(x=>x.id!==id);trChanged();trPaint();}}];}
  if(lk){if(!E)return null;const l=trLink(lk.dataset.id||lk.dataset.lab);if(!l)return null;trSelect(l.id);return [
    {t:l.lab?'Modifier le texte':'Ajouter du texte',f:()=>trEditLab(l)},{t:'Inverser le sens',f:()=>{trSnap();[l.a,l.b]=[l.b,l.a];[l.aa,l.ba]=[l.ba,l.aa];for(const k of ['aa','ba'])if(l[k]==null)delete l[k];l.pts=(l.pts||[]).reverse();if(l.lt!=null)l.lt=1-l.lt;trChanged();trPaint();}},
    {t:'Redresser (retirer les points)',f:()=>{trSnap();l.pts=[];delete l.aa;delete l.ba;trChanged();trPaint();}},'-',{t:'Supprimer le lien',cls:'trdel',f:()=>{trSnap();T.links=T.links.filter(x=>x!==l);T.sel=null;trChanged();trPaint();}}];}
  if(c){const id=c.dataset.id,N=trNode(id);if(!N)return null;if(!T.msel.has(id))trSelect(id);
    if(N.k==='note')return E?[{t:'Modifier le texte',f:()=>trEditNote(id)},{t:'Relier à…',f:()=>trLinkFrom(id)},'-',{t:'Supprimer l\'hypothèse',cls:'trdel',f:()=>trDelSel()}]:null;
    const it=[{t:'Lire la fiche',f:()=>trOpenSheet(id)},{t:'Ouvrir dans Secrets',at:` data-act="lnk" data-t="secret" data-n="${N.s.n}"`,f:null}];
    if(E){it.push({t:'Relier à…',f:()=>trLinkFrom(id)},'-');
      if(N.k==='sec')it.push({t:'Ajouter une apparition (autre époque)',f:()=>{trSnap();const e2={id:trUid('app'),n:N.s.n,x:N.o.x+260,y:N.o.y+40};N.s.echo.push(e2);trChanged();trSelect(e2.id);trMsg('Apparition ajoutée : place-la où le secret intervient aussi');}});
      else it.push({t:'Retirer cette apparition',cls:'trdel',f:()=>trDelIds([id])});}
    return it;}
  if(zn){if(!E)return null;const z=trZone(zn.dataset.id);if(!z)return null;trSelect(z.id);return [{t:'Renommer la zone',f:()=>trEditZone(z.id)},{html:`<div class="trttl">Couleur</div><div class="trsw">${TR_ZC.map(c=>`<button type="button" data-zc="${c}" data-zid="${esc(z.id)}" style="background:${c}" aria-label="Couleur"></button>`).join('')}</div>`},'-',{t:'Supprimer la zone (garde son contenu)',cls:'trdel',f:()=>{trSnap();T.zones=T.zones.filter(x=>x!==z);T.sel=null;T.msel.clear();trChanged();trPaint();}}];}
  if(!E)return [{t:'Tout voir',f:()=>trFit()}];
  return [{t:'Nouvelle hypothèse ici',f:()=>trNewNote(w)},{t:'Nouvelle zone ici',f:()=>{trSnap();const z={id:trUid('zone'),name:'Nouvelle zone',x:Math.round(w[0]-150),y:Math.round(w[1]-100),w:520,h:380,c:TR_ZC[T.zones.length%TR_ZC.length]};T.zones.push(z);trChanged();trSelect(z.id);trEditZone(z.id);}},
    {t:'Nouvelle époque ici',f:()=>trNewEra(Math.round(w[0]))},'-',{t:'Tout voir',f:()=>trFit()}];}
function trNewEra(x){trSnap();const n={id:trUid('ep'),name:'Nouvelle époque',x};TR.eras.push(n);trChanged();trPaint();setTimeout(()=>trEditEra(n.id),30);}
function trNewNote(w){if(!trE())return;trSnap();const n={id:trUid('hyp'),x:Math.round(w[0]-110),y:Math.round(w[1]-30),txt:''};TR.notes.push(n);trChanged();trSelect(n.id);trEditNote(n.id);}
function trLinkFrom(id){TR.linkFrom=id;trSetTool('link');trMsg('Clique maintenant l\'élément à relier');}
/* suppression : un secret ne se supprime pas d'ici ; une hypothèse ou une apparition emporte ses liens */
function trDelIds(ids){const T=TR;let skipped=0;trSnap();
  for(const id of ids){const N=trNode(id);if(trLink(id))T.links=T.links.filter(l=>l.id!==id);else if(trZone(id))T.zones=T.zones.filter(z=>z.id!==id);
    else if(N&&N.k==='note'){T.notes=T.notes.filter(n=>n.id!==id);T.links=T.links.filter(l=>l.a!==id&&l.b!==id);}
    else if(N&&N.k==='echo'){N.s.echo=N.s.echo.filter(x=>x.id!==id);T.links=T.links.filter(l=>l.a!==id&&l.b!==id);}else if(N&&N.k==='sec')skipped++;}
  T.sel=null;T.msel.clear();trChanged();trPaint();trPanel();if(skipped)trMsg('Un secret ne se retire pas de la Trame');}
function trDelSel(){if(!trE())return;const ids=[...new Set([...TR.msel,TR.sel].filter(Boolean))];if(ids.length)trDelIds(ids);}

/* ---------- gestes ---------- */
function trNodeAt(e,not){for(const el of document.elementsFromPoint(e.clientX,e.clientY)){const c=el.closest&&el.closest('#trRoot .trcard,#trRoot .trnote');if(c&&c.dataset.id!==not)return c.dataset.id;}return null;}
function trNearT(p,w){let Tl=0;try{Tl=p.getTotalLength();}catch(e){return .5;}let b=[1e9,.5];for(let i=1;i<80;i++){const q=p.getPointAtLength(Tl*i/80),d=Math.hypot(q.x-w[0],q.y-w[1]);if(d<b[0])b=[d,i/80];}return Math.min(.95,Math.max(.05,b[1]));}
function trInside(z){const out=[];for(const o of trAll()){const c=trCenter(o.id);if(c&&c[0]>z.x&&c[0]<z.x+z.w&&c[1]>z.y&&c[1]<z.y+z.h)out.push(o);}return out;}
function trMoveSet(ids){const T=TR,objs=[],zs=[];for(const id of ids){const N=trNode(id);if(N)objs.push(N.o);const z=trZone(id);if(z){zs.push(z);for(const o of trInside(z))if(!objs.includes(o))objs.push(o);}}
  const idset=new Set(objs.map(o=>o.id)),lp=[];for(const l of T.links)if(idset.has(l.a)&&idset.has(l.b))(l.pts||[]).forEach(p=>lp.push({p,x:p[0],y:p[1]}));
  for(const z of zs)for(const l of T.links)(l.pts||[]).forEach(p=>{if(p[0]>z.x&&p[0]<z.x+z.w&&p[1]>z.y&&p[1]<z.y+z.h&&!lp.some(q=>q.p===p))lp.push({p,x:p[0],y:p[1]});});
  return {objs:objs.map(o=>({o,x:o.x,y:o.y})),zs:zs.map(z=>({o:z,x:z.x,y:z.y})),lp};}
const trDist=()=>{const [a,b]=[...TR.pts.values()];return Math.hypot(a.x-b.x,a.y-b.y);},trMid=()=>{const [a,b]=[...TR.pts.values()];return {x:(a.x+b.x)/2,y:(a.y+b.y)/2};};
function trPanStart(e){const v=TR.view;TR.drag={pan:1,sx:e.clientX,sy:e.clientY,vx:v.x,vy:v.y};trQ('#trVp').classList.add('is-pan');}
function trLasso(d,e){const r=trQ('#trLasso'),[x0,y0]=trLoc({clientX:Math.min(e.clientX,d.sx),clientY:Math.min(e.clientY,d.sy)});Object.assign(r.style,{display:'block',left:x0+'px',top:y0+'px',width:Math.abs(e.clientX-d.sx)+'px',height:Math.abs(e.clientY-d.sy)+'px'});}
function trDown(e){const T=TR,E=trE();trCtxClose();if(e.button===2)return;T.pts.set(e.pointerId,{x:e.clientX,y:e.clientY});trQ('#trTip').style.display='none';clearTimeout(T.lp);
  if(T.pts.size===2){T.drag={pinch:1,d:trDist(),k:T.view.k,c:trMid()};return;}
  const t=e.target;if(t.closest('[contenteditable=true]'))return;if(t.closest('[data-tog]')||t.closest('.trtxt'))return;
  /* double-clic détecté ici : le dessin change entre les deux clics (le dblclick natif ne part plus) */
  const now=Date.now(),L0=T.lastDown;T.lastDown={t:now,x:e.clientX,y:e.clientY};
  if(e.button===0&&L0&&now-L0.t<420&&Math.hypot(e.clientX-L0.x,e.clientY-L0.y)<8){T.lastDown=null;T.drag=null;trDbl(e);return;}
  if(T.led)trCloseLab(true);
  const vp=trQ('#trVp');try{vp.setPointerCapture(e.pointerId);}catch(er){}
  if(e.pointerType==='touch'){const ev0={clientX:e.clientX,clientY:e.clientY,target:t};T.lp=setTimeout(()=>{if(T.drag&&T.drag.moved)return;T.drag=null;const it=trMenuFor(ev0,t);if(it)trCtxOpen(ev0,it);},550);}
  if(e.button===1||T.space||T.tool==='hand'){trPanStart(e);return;}
  const c=t.closest('.trcard,.trnote'),w=trWorld(e);
  if(T.tool==='link'&&E){const id=T.linkFrom||(c&&c.dataset.id);if(id){T.drag={mk:id,sx:e.clientX,sy:e.clientY,moved:0};if(T.linkFrom&&c&&c.dataset.id!==T.linkFrom){trFinishLink(id,c.dataset.id);T.drag=null;}}else if(e.pointerType==='touch')trPanStart(e);return;}
  if(T.tool==='note'&&E){trNewNote(w);return;}
  if(T.tool==='zone'&&E){T.drag={mkz:w,sx:e.clientX,sy:e.clientY};return;}
  const en=t.closest('[data-end]'),wp=t.closest('[data-wp]'),ad=t.closest('[data-add]'),lb=t.closest('#trLinks g.trlb'),hit=t.closest('#trLinks .trhit'),rs=t.closest('[data-rs]'),zn=t.closest('.trzone');
  const L=T.sel&&trLink(T.sel);
  if(E&&en&&L){T.drag={end:en.dataset.end,l:L,sx:e.clientX,sy:e.clientY,moved:0};return;}
  if(E&&wp&&L){T.drag={wp:+wp.dataset.wp,l:L,sx:e.clientX,sy:e.clientY,moved:0};return;}
  if(E&&ad&&L){T.drag={add:+ad.dataset.add,l:L,sx:e.clientX,sy:e.clientY,moved:0};return;}
  if(lb){const l=trLink(lb.dataset.lab);if(l&&T.sel!==l.id)trSelect(l.id);T.drag=E&&l?{lab:l,sx:e.clientX,sy:e.clientY,moved:0}:null;return;}
  if(hit){if(T.sel!==hit.dataset.id)trSelect(hit.dataset.id);T.drag=null;return;}
  if(E&&rs){const z=trZone(rs.dataset.rs);T.drag={rs:z,sx:e.clientX,sy:e.clientY,ow:z.w,oh:z.h,moved:0};return;}
  if(c){const id=c.dataset.id;if(e.shiftKey){T.msel.has(id)?T.msel.delete(id):T.msel.add(id);T.sel=id;trPaint();T.drag=null;return;}
    if(!T.msel.has(id)){T.msel=new Set([id]);T.sel=id;}else T.sel=id;
    if(!E){T.drag={click:id,sx:e.clientX,sy:e.clientY,moved:0,ro:1,pan:1,vx:T.view.x,vy:T.view.y};return;}
    T.drag={mv:trMoveSet([...T.msel]),sx:e.clientX,sy:e.clientY,moved:0,click:id};return;}
  if(zn&&E){const id=zn.dataset.id;if(!T.msel.has(id)){T.msel=new Set([id]);T.sel=id;}T.drag={mv:trMoveSet([...T.msel]),sx:e.clientX,sy:e.clientY,moved:0,click:id};return;}
  if(e.pointerType==='touch'||!E){trPanStart(e);T.drag.tap=1;return;}
  T.drag={lasso:1,sx:e.clientX,sy:e.clientY,moved:0,add:e.shiftKey};}
function trMove(e){const T=TR;if(T.pts.has(e.pointerId))T.pts.set(e.pointerId,{x:e.clientX,y:e.clientY});const d=T.drag;if(!d)return;
  if(d.pinch){if(T.pts.size===2){const r=trRR();trZoomAt(d.c.x-r.left,d.c.y-r.top,d.k*trDist()/d.d,true);}return;}
  const dx=e.clientX-d.sx,dy=e.clientY-d.sy;if(!d.moved&&Math.hypot(dx,dy)<4)return;clearTimeout(T.lp);
  if(d.pan){d.moved=1;T.view.x=d.vx+dx;T.view.y=d.vy+dy;trApply();return;}
  const first=!d.moved;d.moved=1;const wx=dx/T.view.k,wy=dy/T.view.k,w=trWorld(e);
  if(d.lasso||d.mkz){trLasso(d,e);return;}
  if(d.mk){const t=trNodeAt(e,d.mk);T.hl=t;T.hlF=null;T.ghost={l:{id:'__new',a:d.mk,pts:[]},ov:t?{bId:t}:{p:w}};d.t=t;trLinks();return;}
  if(first)trSnap();
  if(d.mv){for(const i of d.mv.objs){i.o.x=Math.round(i.x+wx);i.o.y=Math.round(i.y+wy);if(i.o.auto)i.o.moved=true;const el=trEl(i.o.id);if(el){el.style.left=i.o.x+'px';el.style.top=i.o.y+'px';}}
    for(const i of d.mv.zs){i.o.x=Math.round(i.x+wx);i.o.y=Math.round(i.y+wy);const el=TR.root.querySelector(`.trzone[data-id="${CSS.escape(i.o.id)}"]`);if(el){el.style.left=i.o.x+'px';el.style.top=i.o.y+'px';}}
    for(const i of d.mv.lp){i.p[0]=Math.round(i.x+wx);i.p[1]=Math.round(i.y+wy);}trLinks();return;}
  if(d.rs){d.rs.w=Math.max(200,Math.round(d.ow+wx));d.rs.h=Math.max(140,Math.round(d.oh+wy));const el=TR.root.querySelector(`.trzone[data-id="${CSS.escape(d.rs.id)}"]`);if(el){el.style.width=d.rs.w+'px';el.style.height=d.rs.h+'px';}return;}
  if(d.end){const l=d.l,other=d.end==='a'?l.b:l.a,t=trNodeAt(e,other),own=d.end==='a'?l.a:l.b;
    if(t&&t!==own){T.ghost={l,ov:d.end==='a'?{aId:t}:{bId:t}};d.t=t;T.hl=t;}else{T.ghost=null;d.t=null;const g=trGeom(own);if(g)l[d.end==='a'?'aa':'ba']=Math.atan2(w[1]-g.cy,w[0]-g.cx);}
    trLinks();return;}
  if(d.wp!=null&&d.l){d.l.pts[d.wp]=[Math.round(w[0]),Math.round(w[1])];trLinks();return;}
  if(d.add!=null&&d.l){const l=d.l;l.pts=l.pts||[];l.pts.splice(d.add,0,[Math.round(w[0]),Math.round(w[1])]);T.drag={wp:d.add,l,sx:d.sx,sy:d.sy,moved:1};trLinks();return;}
  if(d.lab){const p=TR.root.querySelector(`#trLinks [data-lk="${CSS.escape(d.lab.id)}"] .trln`);if(p){d.lab.lt=trNearT(p,w);trLinks();}return;}}
function trFinishLink(a,b){if(!b||a===b)return;trSnap();const l={id:trUid('lien'),a,b,pts:[],lab:''};TR.links.push(l);TR.linkFrom=null;trChanged();trSelect(l.id);setTimeout(()=>{const x=trLink(l.id);if(x)trEditLab(x);},40);}
function trUp(e){const T=TR;T.pts.delete(e.pointerId);clearTimeout(T.lp);const d=T.drag;if(!d){trRelease();return;}T.drag=null;trQ('#trVp').classList.remove('is-pan');trQ('#trLasso').style.display='none';
  const fin=()=>trRelease();
  if(d.pinch)return fin();
  if(d.ro){if(!d.moved){trPaint();}return fin();}
  if(d.pan){if(d.tap&&!d.moved)trSelect(null);return fin();}
  if(d.lasso){if(!d.moved){if(T.linkFrom){T.linkFrom=null;trSetTool('sel');}trSelect(null);return fin();}
    const [x0,y0]=trWorld({clientX:Math.min(d.sx,e.clientX),clientY:Math.min(d.sy,e.clientY)}),[x1,y1]=trWorld({clientX:Math.max(d.sx,e.clientX),clientY:Math.max(d.sy,e.clientY)});
    if(!d.add)T.msel.clear();for(const o of trAll()){const el=trEl(o.id);if(!el)continue;const w=el.offsetWidth,h=Math.min(el.offsetHeight,170);if(o.x<x1&&o.x+w>x0&&o.y<y1&&o.y+h>y0)T.msel.add(o.id);}
    for(const z of T.zones)if(z.x>=x0&&z.y>=y0&&z.x+z.w<=x1&&z.y+z.h<=y1)T.msel.add(z.id);
    T.sel=T.msel.size===1?[...T.msel][0]:null;T.panel=false;trPaint();trPanel();return fin();}
  if(d.mkz){T.ghost=null;if(!d.moved)return fin();const [ax,ay]=trWorld({clientX:Math.min(d.sx,e.clientX),clientY:Math.min(d.sy,e.clientY)}),[bx,by]=trWorld({clientX:Math.max(d.sx,e.clientX),clientY:Math.max(d.sy,e.clientY)});
    trSnap();const z={id:trUid('zone'),name:'Nouvelle zone',x:Math.round(ax),y:Math.round(ay),w:Math.max(200,Math.round(bx-ax)),h:Math.max(140,Math.round(by-ay)),c:TR_ZC[T.zones.length%TR_ZC.length]};T.zones.push(z);trChanged();trSelect(z.id);trEditZone(z.id);return fin();}
  if(d.mk){const t=d.t;T.ghost=null;T.hl=null;if(t)trFinishLink(d.mk,t);else if(!d.moved){T.linkFrom=d.mk;trMsg('Clique maintenant l\'élément à relier');trLinks();}else trLinks();return fin();}
  if(d.end){const l=d.l;T.ghost=null;T.hl=null;if(d.t){if(d.end==='a'){l.a=d.t;delete l.aa;}else{l.b=d.t;delete l.ba;}}if(d.moved||d.t)trChanged();trPaint();return fin();}
  if(d.mv){if(d.moved){trChanged();trPaint();return fin();}if(!e.shiftKey){T.msel=new Set([d.click]);T.sel=d.click;trPaint();trPanel();}return fin();}
  if(d.wp!=null||d.add!=null||d.lab||d.rs){if(d.moved)trChanged();trPaint();return fin();}
  fin();}
function trDbl(e){const T=TR;e.preventDefault();const T0=document.elementFromPoint(e.clientX,e.clientY)||e.target;if(T0.closest('[contenteditable=true]'))return;const E=trE();
  const L=T.sel&&trLink(T.sel),wp=T0.closest('[data-wp]'),en=T0.closest('[data-end]');
  if(E&&wp&&L){trSnap();L.pts.splice(+wp.dataset.wp,1);trChanged();trLinks();return;}
  if(E&&en&&L){trSnap();delete L[en.dataset.end==='a'?'aa':'ba'];trChanged();trLinks();return;}
  const lb=T0.closest('#trLinks g.trlb');if(lb){const l=trLink(lb.dataset.lab);if(l)trEditLab(l);return;}
  const h=T0.closest('#trLinks .trhit');if(h){const l=trLink(h.dataset.id),w=trWorld(e);if(!l)return;if(T.sel!==l.id)trSelect(l.id);const p=TR.root.querySelector(`#trLinks [data-lk="${CSS.escape(l.id)}"] .trln`);trEditLab(l,l.lab||!p?undefined:trNearT(p,w));return;}
  const c=T0.closest('.trcard,.trnote');if(c){const N=trNode(c.dataset.id);if(!N)return;if(N.k==='note')trEditNote(N.id);else trOpenSheet(N.id);return;}
  const zl=T0.closest('.trzone .trzl');if(zl){trEditZone(zl.parentNode.dataset.id);return;}
  if(E&&T0.closest('#trVp'))trNewNote(trWorld(e));}
function trShowTip(o,ev){const T=TR,tip=trQ('#trTip');if(T.drag||T.tool!=='sel'){tip.style.display='none';return;}tip.innerHTML=trSheet(o);tip.style.display='block';const r=tip.getBoundingClientRect(),[lx,ly]=trLoc(ev);let x=lx+18,y=ly+18;if(x+r.width>trW()-8)x=lx-r.width-18;if(y+r.height>trH()-56)y=Math.max(trQ('#trBar').offsetHeight+6,trH()-56-r.height);tip.style.left=Math.max(4,x)+'px';tip.style.top=y+'px';}
function trKey(e){const T=TR;if(!T||!T.attached||S.dlg||S.gate)return;const t=e.target;if(t&&t.closest&&!t.closest('#trRoot')&&t!==document.body&&t!==document.documentElement)return;
  const inF=trEditing()||T.eraEd||(t&&/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)),m=e.ctrlKey||e.metaKey,k=(e.key||'').toLowerCase();if(inF)return;
  if(m&&k==='z'){e.preventDefault();e.shiftKey?trRedo():trUndo();return;}if(m&&k==='y'){e.preventDefault();trRedo();return;}
  if(e.key===' '&&!T.space){T.space=true;trQ('#trVp').classList.add('is-space');e.preventDefault();return;}
  if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();trDelSel();return;}
  if(e.key==='Escape'){trCtxClose();if(T.drag){T.drag=null;T.ghost=null;trQ('#trLasso').style.display='none';trLinks();trRelease();}if(T.linkFrom||T.tool!=='sel'){T.linkFrom=null;trSetTool('sel');return;}T.panel=false;trSelect(null);return;}
  if(e.key==='Enter'&&T.sel&&trNode(T.sel)){const N=trNode(T.sel);if(N.k==='note')trEditNote(N.id);else trOpenSheet(N.id);return;}
  if(!m&&!e.altKey){const To={v:'sel',h:'hand',l:'link',n:'note',z:'zone'}[k];if(To){trSetTool(To);T.linkFrom=null;}}}

/* ---------- construction du bloc persistant ---------- */
function trFonts(){if(document.getElementById('trFonts'))return;const l=document.createElement('link');l.id='trFonts';l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family=IM+Fell+English+SC&family=IM+Fell+English:ital@0;1&family=Alegreya+Sans:wght@400;500;700&family=Caveat:wght@500;600&family=Petit+Formal+Script&family=Permanent+Marker&family=Pinyon+Script&family=Kalam:wght@300;400&display=swap';document.head.appendChild(l);}
const trHat=(k,c)=>`<pattern id="trH${k}" patternUnits="userSpaceOnUse" width="4" height="4" patternTransform="rotate(45)"><rect width="4" height="4" fill="${c}" fill-opacity=".18"/><rect width="2" height="4" fill="${c}"/></pattern>`;
function trEnsure(){const T=trInit();if(T.root)return T.root;trFonts();const r=document.createElement('div');r.id='trRoot';r.setAttribute('role','region');r.setAttribute('aria-label',TR_T);
  r.innerHTML=`<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${Object.entries(TR_KC).map(([k,c])=>trHat(k,c)).join('')}</defs></svg>
  <div id="trBar"><h2>${TR_T}</h2><div class="trgrp"><input id="trQ" type="search" placeholder="Chercher un mot…" aria-label="Chercher dans la Trame" autocomplete="off"><button type="button" class="trb trE" data-a="era">+ Époque</button></div>
    <div class="trgrp"><button type="button" class="trb trE" data-a="undo" title="Annuler (Ctrl+Z)">Annuler</button><button type="button" class="trb trE" data-a="redo" title="Rétablir (Ctrl+Y)">Rétablir</button><button type="button" class="trb" data-a="fit">Tout voir</button><button type="button" class="trb" data-a="zin" aria-label="Zoomer">+</button><button type="button" class="trb" data-a="zout" aria-label="Dézoomer">−</button><button type="button" class="trb" data-a="open">Tout déplier</button></div><span id="trSt"></span></div>
  <div id="trVp" aria-label="Toile des secrets"><div id="trWorld"><div id="trGuides"></div><div id="trZones"></div><svg id="trLinks"></svg><div id="trCards"></div><svg id="trHdl"></svg></div></div>
  <nav id="trTools" aria-label="Outils">${trToolBtn('sel')}${trToolBtn('hand')}<hr>${trToolBtn('link')}${trToolBtn('note')}${trToolBtn('zone')}<button type="button" class="trmore" data-more="1" aria-label="Autres outils">⋯</button></nav>
  <div id="trTip"></div><div id="trLtb" role="toolbar" aria-label="Style du lien"></div><input id="trLed" aria-label="Texte du lien" placeholder="Texte du lien…" autocomplete="off">
  <div id="trFrise" aria-label="Frise des époques"><div class="trax"></div><div id="trEvs"></div></div>
  <aside id="trPan" aria-live="polite"></aside><div id="trLasso"></div><div id="trCtx" role="menu"></div><div id="trHelp"></div><div id="trMsg" role="status"></div>`;
  T.root=r;
  const vp=r.querySelector('#trVp');
  vp.addEventListener('pointerdown',trDown);vp.addEventListener('pointermove',trMove);vp.addEventListener('pointerup',trUp);vp.addEventListener('pointercancel',trUp);vp.addEventListener('dblclick',e=>e.preventDefault());
  vp.addEventListener('contextmenu',e=>{e.preventDefault();if(T.drag&&T.drag.moved)return;const it=trMenuFor(e);if(it)trCtxOpen(e,it);});
  vp.addEventListener('click',e=>{const t=e.target.closest('[data-tog]');if(!t)return;const N=trNode(t.dataset.tog);if(!N)return;N.o.open=!N.o.open;trQ('#trTip').style.display='none';trPaint();});
  vp.addEventListener('wheel',e=>{if(e.target.closest('.trtxt'))return;e.preventDefault();trCtxClose();const [x,y]=trLoc(e),mouse=e.deltaMode!==0||(!e.deltaX&&Math.abs(e.deltaY)>=50);if(e.ctrlKey||e.metaKey||mouse)trZoomAt(x,y,e.deltaY<0?1.12:1/1.12);else{T.view.x-=e.deltaX;T.view.y-=e.deltaY;trApply();}},{passive:false});
  vp.addEventListener('pointerover',e=>{if(T.drag)return;const c=e.target.closest('.trcard,.trnote');if(c){if(T.hl!==c.dataset.id){T.hl=c.dataset.id;T.hlF=null;trLinks();}const N=trNode(c.dataset.id);if(e.pointerType==='mouse'&&N&&N.s&&!N.o.open&&!e.target.closest('.trtxt'))trShowTip(N.s,e);
      if(N&&N.k==='note'){const w=trWho(N.id);c.title=w;}}
    else if(T.hl&&!e.target.closest('#trHdl circle,#trLinks g.trlb,#trLinks .trhit')){T.hl=null;T.hlF=null;trLinks();}});
  vp.addEventListener('pointerout',e=>{const c=e.target.closest('.trcard');if(c&&!c.contains(e.relatedTarget))trQ('#trTip').style.display='none';});
  r.querySelector('#trTools').addEventListener('click',e=>{if(e.target.closest('[data-more]')){r.querySelector('#trTools').classList.toggle('is-more');return;}const b=e.target.closest('[data-tool]');if(b){trSetTool(b.dataset.tool);T.linkFrom=null;r.querySelector('#trTools').classList.remove('is-more');}});
  const ltb=r.querySelector('#trLtb');ltb.addEventListener('pointerdown',e=>e.stopPropagation());
  ltb.addEventListener('click',e=>{const b=e.target.closest('[data-lt]'),l=T.sel&&trLink(T.sel);if(!b||!l)return;const k=b.dataset.lt,v=b.dataset.v;if(k==='text'){trEditLab(l);return;}trSnap();if(k==='del'){T.links=T.links.filter(x=>x!==l);T.sel=null;}else l[k]=v;trChanged();trPaint();});
  const led=r.querySelector('#trLed');led.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();trCloseLab(true);}else if(e.key==='Escape'){e.preventDefault();trCloseLab(false);}});
  led.addEventListener('blur',()=>{if(Date.now()-trLedT<400){setTimeout(()=>T.led&&led.focus(),0);return;}trCloseLab(true);});
  const ctx=r.querySelector('#trCtx');ctx.addEventListener('pointerdown',e=>e.stopPropagation());
  ctx.addEventListener('click',e=>{const b=e.target.closest('[data-ci]');if(b){const f=trCtxAct[b.dataset.ci];trCtxClose();f&&f();return;}const z=e.target.closest('[data-zc]');if(z){const o=trZone(z.dataset.zid);if(o){trSnap();o.c=z.dataset.zc;trChanged();trPaint();}trCtxClose();}});
  r.querySelector('#trPan').addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(b&&b.dataset.p==='close'){T.panel=false;trPanel();}});
  r.querySelector('#trQ').addEventListener('input',()=>trPaint());
  r.querySelector('#trQ').addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();e.target.value='';trPaint();e.target.blur();}});
  r.querySelector('#trBar').addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,v=T.view,c=[(trW()/2-v.x)/v.k,(trH()/2-v.y)/v.k];
    if(a==='era'&&trE())trNewEra(Math.round(c[0]));else if(a==='undo')trUndo();else if(a==='redo')trRedo();else if(a==='fit')trFit();
    else if(a==='zin')trZoomAt(trW()/2,trH()/2,1.2);else if(a==='zout')trZoomAt(trW()/2,trH()/2,1/1.2);
    else if(a==='open'){const every=T.secrets.every(s=>s.open)&&!!T.nOpen;T.secrets.forEach(s=>s.open=!every);T.nOpen=!every; /* hypothèses comprises (13/12) */b.textContent=every?'Tout déplier':'Tout replier';trPaint();}});
  const evs=r.querySelector('#trEvs');let fd=null;
  evs.addEventListener('pointerdown',e=>{const ev=e.target.closest('[data-ev]');if(!ev||e.button!==0||!trE())return;const o=trEra(ev.dataset.ev);if(!o)return;fd={o,sx:e.clientX,ox:o.x,moved:0};T.drag={era:1};ev.setPointerCapture(e.pointerId);});
  evs.addEventListener('pointermove',e=>{if(!fd)return;const dx=e.clientX-fd.sx;if(!fd.moved&&Math.abs(dx)<5)return;if(!fd.moved){fd.moved=1;trSnap();}fd.o.x=Math.round(fd.ox+dx/T.view.k);trQ('#trGuides').innerHTML=T.eras.map(x=>`<div class="trguide" style="left:${x.x}px"></div>`).join('');trPlace();});
  const evUp=()=>{if(!fd)return;const d=fd;fd=null;T.drag=null;if(d.moved)trChanged();trRelease();};evs.addEventListener('pointerup',evUp);evs.addEventListener('pointercancel',evUp);
  evs.addEventListener('dblclick',e=>{const ev=e.target.closest('[data-ev]');if(ev)trEditEra(ev.dataset.ev);});
  r.querySelector('#trFrise').addEventListener('contextmenu',e=>{const ev=e.target.closest('[data-ev]');if(!ev)return;e.preventDefault();const it=trMenuFor(e);if(it)trCtxOpen(e,it);});
  document.addEventListener('keydown',trKey);
  document.addEventListener('keyup',e=>{if(e.key===' '&&TR&&TR.space){TR.space=false;const v=TR.root&&trQ('#trVp');if(v)v.classList.remove('is-space');}});
  window.addEventListener('resize',()=>{if(TR&&TR.attached){trLayout();trPlace();}});
  return r;}

/* ---------- intégration à render() ---------- */
/* pas de redessin de l'appli pendant un geste ou une saisie sur la Trame (repris à la fin) */
function trHold(){return !!(TR&&TR.attached&&(TR.drag||trEditing()||TR.eraEd));}
function trRelease(){if(typeof TR_PEND!=='undefined'&&TR_PEND&&!trHold()){TR_PEND=false;setTimeout(()=>{if(!trHold())render();},0);}}
var TR_PEND=false;
function trLayout(){const T=TR,h=document.getElementById('trHost');if(!h)return;const r=h.getBoundingClientRect(),bn=document.getElementById('bnav'),bb=bn&&getComputedStyle(bn).display!=='none'?bn.offsetHeight:0;
  T.root.style.top=Math.max(0,Math.round(r.top))+'px';T.root.style.bottom=bb+'px';}
function trAfter(){const h=document.getElementById('trHost');
  if(!h){if(TR&&TR.attached){TR.attached=false;trSeenSet();if(TR.root.parentNode)TR.root.remove();document.body.classList.remove('trfull');trCtxClose();}return;}
  const T=TR||trInit(),r=trEnsure(),first=!T.attached;
  if(r.parentNode!==h)h.appendChild(r);T.attached=true;document.body.classList.add('trfull');trLayout();
  r.classList.toggle('is-ro',!trE());r.querySelector('#trSt').textContent=trE()?'':'Lecture seule';
  if(first){T.seen0=trSeenGet();T.newK=trNewKeys(T.seen0);trSeenSet();T.sel=null;T.msel.clear();T.panel=false;T.sig='';trSetTool(trE()?T.tool:'sel');}
  else T.newK=new Set([...T.newK,...trNewKeys(T.seen0)]);
  trRefresh(first);}
function trRefresh(first){const T=TR,ch=trSync(),G=isGest(),sig=trStab([G,trE(),(S.secrets||[]).map(s=>[s.n,s.titre,s.titreHid,s.slots]),T.D]);
  if(!ch&&!first&&sig===T.sig)return;T.sig=sig;
  const open=new Set([...T.secrets.filter(s=>s.open).map(s=>s.id),...T.secrets.flatMap(s=>s.echo.filter(e=>e.open).map(e=>e.id))]);
  trBuild();for(const s of T.secrets){if(open.has(s.id))s.open=true;for(const e of s.echo)if(open.has(e.id))e.open=true;}
  if(T.sel&&!trNode(T.sel)&&!trLink(T.sel)&&!trZone(T.sel)){T.sel=null;T.panel=false;}for(const id of [...T.msel])if(!trNode(id)&&!trZone(id))T.msel.delete(id);
  {const tp=trQ('#trTip');tp.style.display='none';tp.innerHTML='';}
  trPaint();trPanel();
  if(first){let v=null;try{v=JSON.parse(sessionStorage.getItem('xp.trView')||'null');}catch(e){}
    const f=S.trFocus;S.trFocus=null;
    const go=()=>{if(f){const N=f.n?T.secrets.find(s=>s.n===+f.n):null,ids=N?[N.id,...N.echo.map(e=>e.id)]:f.id?[f.id]:null;
        if(ids&&ids.length){trPaint();trFit(ids,.9);T.hl=ids[0];T.hlF=ids;if(f.id){T.sel=f.id;if(!trLink(f.id))T.msel=new Set([f.id]);}trPaint();if(trLink(f.id||'')){const L=trLink(f.id);const B=T.routes[L.id];if(B){const v=T.view;v.x=trW()/2-(B.A[0]+B.B[0])/2*v.k;v.y=trH()/2-(B.A[1]+B.B[1])/2*v.k;trApply();}}return;}}
      if(v&&v.k){Object.assign(T.view,v);trApply();}else trFit();};
    requestAnimationFrame(go);
    trPlaceNew();}
  else trApply();}
/* page : fil d'Ariane + hôte du bloc persistant */
function trView(){return fiUniBack()+`<div id="trHost" class="trhost"></div>`;}
/* actions de l'appli (data-act="tm…") */
function tmAct(a,d){if(a==='tmGo'){S.dlg=null;S.view='univers';S.uni='trame';S.fi=null;S.sec=null;S.rf=null;S.chPage=null;S.ctEl=null;S.trFocus=d.n?{n:+d.n}:d.id?{id:d.id}:null;uniSeenSet('trame');window.scrollTo(0,0);render();return true;}return false;}

/* ---------- reprise de la carte de l'artefact (carte-secrets.json, format v4) → documents « trame » ---------- */
function trFromCarte(o){const out={},map={},R=s=>String(s||'').replace(/[^a-z0-9]/gi,'').slice(-8)||Math.random().toString(36).slice(2,8);
  for(const s of o.secrets||[]){const n=+s.n;if(!n)continue;map[s.id]='s'+n;out['pos-'+n]={x:Math.round(+s.x||0),y:Math.round(+s.y||0)};
    for(const e of s.echo||[]){const id='app-'+R(e.id);map[e.id]=id;out[id]={n,x:Math.round(+e.x||0),y:Math.round(+e.y||0)};}}
  for(const x of o.notes||[]){const id='hyp-'+R(x.id);map[x.id]=id;out[id]={txt:String(x.txt||''),x:Math.round(+x.x||0),y:Math.round(+x.y||0)};}
  for(const z of o.zones||[])out['zone-'+R(z.id)]={name:String(z.name||'Zone'),x:Math.round(+z.x||0),y:Math.round(+z.y||0),w:Math.round(+z.w||520),h:Math.round(+z.h||380),c:z.c||TR_ZC[0]};
  for(const e of o.eras||[])out['ep-'+R(e.id)]={name:String(e.name||'Époque'),x:Math.round(+e.x||0)};
  for(const l of o.links||[]){const a=map[l.a],b=map[l.b];if(!a||!b)continue;const x={a,b,pts:(l.pts||[]).map(p=>[Math.round(+p[0]),Math.round(+p[1])])};
    for(const k of ['aa','ba','lt'])if(l[k]!=null&&isFinite(+l[k]))x[k]=+l[k];for(const k of ['color','dash','arrow','lab'])if(l[k])x[k]=String(l[k]);out['lien-'+R(l.id)]=x;}
  return out;}
