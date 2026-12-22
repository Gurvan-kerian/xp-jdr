/* ---------- Lot 6 (29/11/2026) : galerie des personnages, Faux-Semblants, images dans les textes ----------
   Galerie : toutes les images d'un personnage (images d'origine + images ajoutées `gal`). Rôles `galR` {por, fm, fd, pri} :
   absent = rangement d'origine (portrait <id>, ill-masque-<id>, ill-demasque-<id>, image du texte « Forme masquée » d'un PNJ).
   Une image supprimée libère ses rôles, qui restent vides (pas de reprise automatique). */
const GA_ROLES={por:'Portrait',fm:'Forme masquée',fd:'Forme démasquée',pri:'Image principale'};
const GA_TOKRE=/@\[img:([^|\]]+)\|[^\]]*\]/g;
/* Faux-Semblant : PJ toujours ; PNJ : race non humaine, sauf `fs:false` */
/* Nature d'un PNJ fée : fs (Faux-Semblant, défaut), av (Avalonien ; ancien fs:false), inc (Inconnue) ; seuls les Faux-Semblants ont un masque */
/* Lot 6 ter : natures modifiables (meta/listes.nat : [{id, nom, masque}]) ; fs = Faux-Semblant (par défaut, masque) */
const GA_NAT0=[{id:'fs',nom:'Faux-Semblant',masque:true},{id:'av',nom:'Avalonien'},{id:'inc',nom:'Inconnue'}];
let GA_NAT={fs:'Faux-Semblant',av:'Avalonien',inc:'Inconnue'},GA_MASK=new Set(['fs']);
const gaNat=c=>!c||c.type==='PJ'?'fs':c.fs===false?'av':typeof c.fs==='string'&&GA_NAT[c.fs]?c.fs:'fs';
const gaMasque=c=>GA_MASK.has(gaNat(c));
const gaFS=c=>!!c&&!!c.race&&c.race!==HUMAIN&&gaMasque(c);
const gaFee=c=>!!c&&!!c.race&&c.race!==HUMAIN;
const gaFmToks=c=>{const t=((c&&c.por)||{}).fm||'',L=[];String(t).replace(GA_TOKRE,(m,k)=>{L.push(k);return m;});return L;};
const gaHas=k=>!!k&&((S.ptr&&S.ptr[k])||(typeof FI_BIG!=='undefined'&&FI_BIG[k])||/^ill-txt-/.test(k));
function gaLegacy(c){if(!c)return [];const P=S.ptr||{},L=[];if(P[c.id])L.push(c.id);
  if(c.type==='PJ'){for(const k of ['ill-masque-'+c.id,'ill-demasque-'+c.id])if(P[k])L.push(k);}
  else for(const k of gaFmToks(c))L.push(k);
  return L;}
function gaKeys(c){if(!c)return [];const seen=new Set(),out=[];for(const k of gaLegacy(c).concat((c.gal||[]).filter(k=>(S.ptr||{})[k]||(typeof FI_BIG!=='undefined'&&FI_BIG[k]))))if(!seen.has(k)){seen.add(k);out.push(k);}return out;}
function gaRoleDef(c){const P=S.ptr||{},pk=P[c.id]?c.id:'';
  if(c.type==='PJ')return {por:pk,fm:P['ill-masque-'+c.id]?'ill-masque-'+c.id:'',fd:P['ill-demasque-'+c.id]?'ill-demasque-'+c.id:'',pri:pk};
  return {por:pk,fm:gaFmToks(c)[0]||'',fd:pk,pri:pk};}
const gaRole=(c,r)=>{if(!c)return '';if(c.galR&&r in c.galR)return c.galR[r]||'';return gaRoleDef(c)[r]||'';};
const gaRolesOf=c=>!c?[]:(c.type==='PJ'?['por','fm','fd']:gaFS(c)?['por','fd','fm']:['por','pri']);
const gaSrc=k=>!k?null:((S.ptr&&S.ptr[k])||(typeof bigSrc==='function'?bigSrc(k,FI_PIX):null));
/* Portrait (vignette) : rôle Portrait s'il a été choisi, sinon l'ancien portrait */
const gaPortrait=c=>{if(c&&c.galR&&'por' in c.galR){const k=c.galR.por;return k?((S.ptr&&S.ptr[k])||(typeof bigSrc==='function'?bigSrc(k,null):null)):null;}return undefined;};
const gaCan=c=>!!c&&isUser()&&vis(c);
function gaTile(c,k,E){const R=gaRolesOf(c).filter(r=>gaRole(c,r)===k),src=gaSrc(k);
  return `<div class="gat"><button type="button" class="gaimg" data-act="gaView" data-cid="${esc(c.id)}" data-k="${esc(k)}" aria-label="Agrandir l'image"><img src="${src||FI_PIX}" data-big="${S.ptr&&S.ptr[k]?'':esc(k)}" alt=""></button>${R.length?`<div class="garoles">${R.map(r=>`<span>${GA_ROLES[r]}</span>`).join('')}</div>`:''}${E?`<button type="button" class="gadots" data-act="gaImg" data-cid="${esc(c.id)}" data-k="${esc(k)}" aria-label="Actions sur l'image"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg></button>`:''}</div>`;}
const gaAddIn=(c,role)=>`<input type="file" accept="image/*" data-ptrfile="${esc('gal-'+c.id+'-'+Date.now().toString(36)+Math.floor(Math.random()*1e3))}" data-plab="${esc(c.court||c.nom||'')}" data-ptrthen="${esc('gal:'+c.id+(role?':'+role:''))}" hidden>`;
function gaGrid(c){const E=gaCan(c),K=gaKeys(c);
  return `${E&&K.length&&typeof fiQ==='function'?fiQ('gal',`⋮ : donner un rôle à l'image (${gaRolesOf(c).map(r=>GA_ROLES[r].toLowerCase()).join(', ')}), la supprimer.`):''}<div class="gagrid">${K.map(k=>gaTile(c,k,E)).join('')}${E?`<label class="gaadd"><b aria-hidden="true">+</b>Ajouter une image${gaAddIn(c,'')}</label>`:''}</div>${!K.length&&!E?'<div class="muted small">Pas encore d\'image.</div>':''}`;} /* passe UX (Z4-6) : aide derrière « ? » */
/* PJ : onglet Galerie */
function gaView(c){const E=gaCan(c);return fiBlk('ga-'+c.id,'Galerie',String(gaKeys(c).length),gaGrid(c),{plus:''})+(E?'':'')+(typeof mdAppBlk==='function'?mdAppBlk('perso',c.id):'');}
/* PNJ : bloc Galerie (avant « Sur la carte ») */
function gaPnBlk(c){const K=gaKeys(c);if(!K.length&&!gaCan(c))return '';return fiBlk('pn-gal','Galerie',String(K.length),gaGrid(c));}
/* Passe UX — lot D (01/12/2026) : galerie des lieux et des objets — f.gal = [clés gal-<id>-<aléa>] ; ajout image par image, agrandir, supprimer ;
   qui peut modifier la fiche gère la galerie ; vide → « Compléter » */
const gaFiKeys=f=>!f?[]:(f.gal||[]).filter(k=>(S.ptr||{})[k]||(typeof FI_BIG!=='undefined'&&FI_BIG[k]));
const gaFiCan=f=>!!f&&typeof fiCanEd==='function'&&fiCanEd(f);
const gaFiAddIn=f=>`<input type="file" accept="image/*" data-ptrfile="${esc('gal-'+f.id+'-'+Date.now().toString(36)+Math.floor(Math.random()*1e3))}" data-plab="${esc(f.nom||'')}" data-ptrthen="${esc('galf:'+f.id)}" hidden>`;
function gaFiBlk(f,cx){const K=gaFiKeys(f),E=gaFiCan(f);
  if(!K.length){if(E&&Array.isArray(cx))cx.push(['Galerie','','',`<label class="ux2cb" style="cursor:pointer">+ Galerie${gaFiAddIn(f)}</label>`]);return '';}
  const tile=k=>`<div class="gat"><button type="button" class="gaimg" data-act="gaView" data-cid="${esc(f.id)}" data-k="${esc(k)}" aria-label="Agrandir l'image"><img src="${gaSrc(k)||FI_PIX}" data-big="${S.ptr&&S.ptr[k]?'':esc(k)}" alt=""></button>${E?`<button type="button" class="gadots" data-act="gaFImg" data-fid="${esc(f.id)}" data-k="${esc(k)}" aria-label="Actions sur l'image"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg></button>`:''}</div>`;
  return fiBlk('gal','Galerie',String(K.length),`<div class="gagrid">${K.map(tile).join('')}${E?`<label class="gaadd"><b aria-hidden="true">+</b>Ajouter une image${gaFiAddIn(f)}</label>`:''}</div>`);}
function gaFiDel(fid,k){const f0=S.fiches[fid];if(!gaFiCan(f0))return;const f=clone(f0);f.gal=(f.gal||[]).filter(x=>x!==k);fiSave(f,true);fiBigDel(k);
  if(S.ptr&&S.ptr[k]){const m={...S.ptr};delete m[k];S.ptr=m;persistDel('portraits/'+k);S.ptrV=Date.now();persist('meta/portraits',{v:S.ptrV});}}
/* Cadre vide d'une forme (onglet Fiche du PJ, bloc Forme du PNJ) */
function gaEmpty(c,role){const lab=GA_ROLES[role].toLowerCase();
  return `<div class="gaempty"><div class="gaet">Pas d'image pour la ${esc(lab)}</div>${gaCan(c)?`<div class="small muted">Choisis une image de la galerie, ou ajoutes-en une.</div><button type="button" class="btn pri" data-act="gaPick" data-cid="${esc(c.id)}" data-r="${role}">Choisir dans la galerie</button>`:''}</div>`;}
/* ---------- écritures ---------- */
function gaSetRole(c0,r,k){const c=clone(c0);c.galR={...gaRoleDef(c0),...(c0.galR||{})};c.galR[r]=k||'';return c;}
function gaAfterPtr(g){if(!g||!g.then)return;
  if(g.then==='ronce'){if(!ronCan())return;const k=g.cid;ronPut(G=>[...G.filter(e=>e&&e.k!==k),{k,cree:new Date().toISOString(),par:ME||''}]);return;} /* 05/12 : galerie commune (La galerie d'Albert Villefort depuis le 12/12) */
  {const mf=/^galf:(.+)$/.exec(g.then);if(mf){const f0=S.fiches[mf[1]];if(!f0)return;const f=clone(f0);f.gal=[...(f.gal||[]).filter(k=>k!==g.cid),g.cid];fiSave(f,true);return;}} /* passe UX (lot D) : galerie d'une fiche */
  const m=/^gal:([^:]+)(?::(\w+))?$/.exec(g.then);if(!m)return;const c0=S.chars[m[1]];if(!c0)return;
  let c=clone(c0);c.gal=[...(c.gal||[]).filter(k=>k!==g.cid),g.cid];if(m[2])c=gaSetRole(c,m[2],g.cid);saveChar(c);}
/* Changer le portrait depuis le médaillon (clé <id>) : il redevient le portrait si un autre rôle avait été choisi */
function gaPtrPortrait(cid){const c0=S.chars[cid];if(c0&&c0.galR&&c0.galR.por!==cid)saveChar(gaSetRole(c0,'por',cid));}
function gaDel(cid,k){const c0=S.chars[cid];if(!c0||!gaCan(c0))return;let c=clone(c0);c.galR={...gaRoleDef(c0),...(c0.galR||{})};
  for(const r in c.galR)if(c.galR[r]===k)c.galR[r]='';c.gal=(c.gal||[]).filter(x=>x!==k);
  if(c.type!=='PJ'&&c.por&&c.por.fm&&gaFmToks(c).includes(k)){c.por={...c.por,fm:String(c.por.fm).replace(new RegExp('@\\[img:'+k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\|[^\\]]*\\]\\n?','g'),'').trim()};}
  saveChar(c);fiBigDel(k);if(S.ptr&&S.ptr[k]){const m={...S.ptr};delete m[k];S.ptr=m;persistDel('portraits/'+k);S.ptrV=Date.now();persist('meta/portraits',{v:S.ptrV});}}
/* ---------- fenêtres ---------- */
['gaImg','gaPick','gaFImg'].forEach(k=>FI_DLG.add(k));
function gaSheet(g){if(g.kind==='gaCadEd')return gaCadSheet(g); /* lot 6 ter */
  if(g.kind==='gaRImg')return ronSheet(g); /* 05/12 : galerie commune (La galerie d'Albert Villefort depuis le 12/12) */
  if(g.kind==='gaFImg'){const f=S.fiches[g.fid];if(!f||!gaFiCan(f)||!gaFiKeys(f).includes(g.k))return null; /* passe UX (lot D) : image de la galerie d'une fiche */
    return fiShell(g,'Image',`<div class="blkhd" style="display:flex;align-items:center;gap:8px"><h2 style="flex:1;margin:0">Image</h2><button type="button" class="ibtn sm" data-act="closeSheet" aria-label="Fermer">✕</button></div>
      <div class="gaprev"><img src="${gaSrc(g.k)||FI_PIX}" alt=""><div class="muted small">${esc(f.nom)}<br><button type="button" class="lk" data-act="gaView" data-cid="${esc(f.id)}" data-k="${esc(g.k)}">Agrandir</button></div></div>
      ${g.del?`<div class="xpbox">Supprimer cette image de la galerie ?</div><div class="actions"><button class="btn" data-act="gaDelNo">Annuler</button><button class="btn danger" data-act="gaFDelOk">Confirmer</button></div>`:`<div class="actions"><button class="btn ghost" style="margin-right:auto;color:var(--bad)" data-act="gaDelAsk">Supprimer</button><button class="btn pri" data-act="closeSheet">Fermer</button></div>`}`);}
  const c=S.chars[g.cid];if(!c)return null;
  if(g.kind==='gaImg'){if(!gaKeys(c).includes(g.k))return null;const R=gaRolesOf(c);
    const opt=r=>{const on=gaRole(c,r)===g.k;return `<button type="button" class="garo${on?' on':''}" data-act="gaRole" data-r="${r}" aria-pressed="${on}"><span class="ck" aria-hidden="true">${on?'✓':''}</span><span class="tx"><b>${GA_ROLES[r]}</b><small>${r==='por'?"Vignette des listes, des cartes et de l'en-tête":r==='pri'?'Image affichée sur la fiche':'Image affichée en '+GA_ROLES[r].toLowerCase()}</small></span></button>`;};
    return fiShell(g,'Image',`<div class="blkhd" style="display:flex;align-items:center;gap:8px"><h2 style="flex:1;margin:0">Image</h2>${g.del?'':`<button type="button" class="ibtn sm del" data-act="gaDelAsk" aria-label="Supprimer l'image">${ICON.corbeille}</button>`}<button type="button" class="ibtn sm" data-act="closeSheet" aria-label="Fermer">✕</button></div>
      <div class="gaprev"><img src="${gaSrc(g.k)||FI_PIX}" alt=""><div class="muted small">${esc(c.court||c.nom)}<br><button type="button" class="lk" data-act="gaView" data-cid="${esc(c.id)}" data-k="${esc(g.k)}">Agrandir</button><br><button type="button" class="lk" data-act="gaRecrop" data-cid="${esc(c.id)}" data-k="${esc(g.k)}">Recadrer la vignette</button></div></div>
      ${g.del?`<div class="xpbox">Supprimer cette image ? Ses rôles resteront vides.</div><div class="actions"><button class="btn" data-act="gaDelNo">Annuler</button><button class="btn pri" data-act="gaDelOk">Supprimer</button></div>`:`<div class="flab" style="margin-top:6px">Utiliser comme</div>${R.map(opt).join('')}<p class="gahint">Un rôle ne va qu'à une image : le choisir ici le retire de l'image qui l'avait.</p><div class="actions"><button class="btn pri" data-act="closeSheet" style="flex:1">Fermer</button></div>`}`);}
  if(g.kind==='gaPick'){const K=gaKeys(c);
    return fiShell(g,'Choisir une image',`<div class="blkhd" style="display:flex;align-items:center"><h2 style="flex:1;margin:0">${esc(GA_ROLES[g.r])}</h2><button type="button" class="ibtn sm" data-act="closeSheet" aria-label="Fermer">✕</button></div><div class="muted small">${esc(c.court||c.nom)} · choisis une image de la galerie</div>
      <div class="gagrid" style="margin-top:10px">${K.map(k=>`<button type="button" class="gat gapk" data-act="gaPickOk" data-k="${esc(k)}" aria-label="Choisir cette image"><img src="${gaSrc(k)||FI_PIX}" alt=""></button>`).join('')}<label class="gaadd"><b aria-hidden="true">+</b>Ajouter une image${gaAddIn(c,g.r)}</label></div>`);}
  return null;}
function gaAct(a,d){if(/^gaCad/.test(a))return gaCadAct(a,d); /* lot 6 ter : recadrage */
  if(/^gaR[A-Z]/.test(a)&&ronAct(a,d))return true; /* 05/12 : galerie commune (La galerie d'Albert Villefort depuis le 12/12) */
  const g=S.dlg;
  if(a==='gaFs'){const c0=S.chars[d.id];if(!c0||!canEditC(c0)||c0.type!=='PNJ')return true;const c=clone(c0);if(d.v&&d.v!=='fs'&&GA_NAT[d.v])c.fs=d.v;else delete c.fs;saveChar(c);render();return true;}
  if(a==='gaView'){const k=d.k,c=S.chars[d.cid],f=!c&&S.fiches&&S.fiches[d.cid];const src=gaSrc(k);if(src)fiViewer(src,k,c?(c.court||c.nom):f?f.nom:'');return true;}
  if(a==='gaFImg'){const f=S.fiches[d.fid];if(!gaFiCan(f))return true;fiOpenDlg({kind:'gaFImg',fid:f.id,k:d.k});render();return true;}
  if(a==='gaFDelOk'){if(!g||g.kind!=='gaFImg')return true;gaFiDel(g.fid,g.k);S.dlg=null;render();setTimeout(()=>toast('Image supprimée'),0);return true;}
  if(a==='gaRecrop'){const c=S.chars[d.cid];if(!gaCan(c))return true;gaRecrop(c,d.k);return true;} /* recadrage de la vignette (29/11) */
  if(a==='gaImg'){const c=S.chars[d.cid];if(!gaCan(c))return true;fiOpenDlg({kind:'gaImg',cid:c.id,k:d.k});render();return true;}
  if(a==='gaPick'){const c=S.chars[d.cid];if(!gaCan(c))return true;fiOpenDlg({kind:'gaPick',cid:c.id,r:d.r});render();return true;}
  if(a==='gaRole'){if(!g||g.kind!=='gaImg')return true;const c=S.chars[g.cid];if(!gaCan(c))return true;const on=gaRole(c,d.r)===g.k;saveChar(gaSetRole(c,d.r,on?'':g.k));S._fiRedraw=true;render();return true;}
  if(a==='gaPickOk'){if(!g||g.kind!=='gaPick')return true;const c=S.chars[g.cid];if(!gaCan(c))return true;saveChar(gaSetRole(c,g.r,d.k));S.dlg=null;render();return true;}
  if(a==='gaDelAsk'){if(g&&(g.kind==='gaImg'||g.kind==='gaFImg'||g.kind==='gaRImg')){g.del=true;S._fiRedraw=true;render();}return true;}
  if(a==='gaDelNo'){if(g&&(g.kind==='gaImg'||g.kind==='gaFImg'||g.kind==='gaRImg')){g.del=false;S._fiRedraw=true;render();}return true;}
  if(a==='gaDelOk'){if(!g||g.kind!=='gaImg')return true;gaDel(g.cid,g.k);S.dlg=null;render();setTimeout(()=>toast('Image supprimée'),0);return true;}
  return false;}
/* ---------- Image dans un texte (éditeur « @ ») ---------- */
let GA_RNG=null;
/* Mise en page (22/12 : tous les textes à éditeur « @ ») ; le champ « Lieux » d'un événement tient sur une ligne : boutons masqués */
const ED_BTN='<button type="button" class="gatb" data-edins="h">Sous-titre</button><button type="button" class="gatb" data-edins="s">Séparateur</button>';
const edImgBtn=()=>`<label class="gatb"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M20.5 16l-5-5-8 8"/></svg> Image<input type="file" accept="image/*" data-gaedimg="1" hidden></label>${typeof mdPickOk==='function'&&mdPickOk()?`<button type="button" class="gatb" data-mdtxtopen="1">Médiathèque</button>`:''}`;
const edBtnSync=t=>{const x=t&&t.querySelector('.gaeds');if(x)x.hidden=!!(S.dlg&&S.dlg.kind==='chEv'&&S.dlg.ek==='lieux');};
function gaEdTool(root){const ed=root&&root.querySelector('#fiEd');if(!ed||root.querySelector('.gatool'))return;const w=ed.closest('.fiedw');if(!w)return;
  const t=document.createElement('div');t.className='gatool';t.innerHTML=`${edImgBtn()}<span class="gaeds">${ED_BTN}</span>`;edBtnSync(t);w.before(t);}
/* Sous-titre = « ## » au début de la ligne du curseur ; séparateur = ligne « *** » */
document.addEventListener('mousedown',ev=>{if(ev.target.closest&&ev.target.closest('[data-edins]'))ev.preventDefault();});
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-edins]');if(!b)return;ev.preventDefault();const bar=b.closest('.edbar'),ed=bar?bar.parentNode.querySelector('.fied'):document.getElementById('fiEd');if(!ed)return;const s=window.getSelection();
  if(!(s.rangeCount&&ed.contains(s.anchorNode))){ed.focus();const r=GA_RNG&&ed.contains(GA_RNG.startContainer)?GA_RNG:document.createRange();if(r!==GA_RNG){r.selectNodeContents(ed);r.collapse(false);}s.removeAllRanges();s.addRange(r);}
  s.collapseToEnd();const r=document.createRange();r.selectNodeContents(ed);r.setEnd(s.anchorNode,s.anchorOffset);const box=document.createElement('div');box.append(r.cloneContents());const bef=edRaw(box),deb=!bef||/\n$/.test(bef);
  if(b.dataset.edins==='s')document.execCommand('insertText',false,(deb?'':'\n')+'***\n');
  else{const ln=bef.slice(bef.lastIndexOf('\n')+1);if(/^##\s/.test(ln))return;if(!deb&&s.modify){for(let i=0;i<ln.length&&i<400;i++)s.modify('move','backward','character');}document.execCommand('insertText',false,'## ');if(!deb&&s.modify)for(let i=0;i<ln.length&&i<400;i++)s.modify('move','forward','character');}
  if(S.dlg&&FI_ED.has(S.dlg.kind))S.dlg.txt=fiSer(ed);});
/* Texte brut avant le curseur : une étiquette « @ » compte pour un caractère, comme pour le déplacement du curseur */
function edRaw(el){let o='';const w=n=>{for(const c of n.childNodes){if(c.nodeType===3){o+=c.nodeValue;continue;}if(c.nodeType!==1)continue;if(c.dataset&&c.dataset.tok){o+='\u0001';continue;}if(c.tagName==='BR'){o+='\n';continue;}const k=/^(DIV|P)$/.test(c.tagName);if(k&&o&&!o.endsWith('\n'))o+='\n';w(c);}};w(el);return o;}
document.addEventListener('selectionchange',()=>{const s=window.getSelection(),ed=document.getElementById('fiEd');if(s&&s.rangeCount&&ed&&ed.contains(s.anchorNode))GA_RNG=s.getRangeAt(0).cloneRange();});
document.addEventListener('change',ev=>{const t=ev.target;if(!t||!t.dataset||!t.dataset.gaedimg)return;const f=t.files&&t.files[0];t.value='';if(!f)return;const bar=t.closest('.gatool,.edbar'),ek=gaBarKey(bar);
  const rd=new FileReader();rd.onload=()=>{const im=new Image();im.onload=()=>gaInsPanel(im,rd.result,ek);im.src=rd.result;};rd.readAsDataURL(f);});
/* 22/12 : scènes à embranchements — une barre par texte, retrouvée par la clé du texte (la page peut être redessinée pendant le choix du fichier) */
const gaBarKey=b=>{const e=b&&b.classList.contains('edbar')&&b.parentNode.querySelector('.fied');return (e&&e.dataset.emk)||'';};
const gaEdOf=ek=>ek?[...document.querySelectorAll('#app .fied[data-emk]')].find(e=>e.dataset.emk===ek)||null:document.getElementById('fiEd');
const gaTxtKey=(ek,s)=>'ill-txt-'+(ek&&S.emD?'emb-'+S.emD.id+'-'+s:'')+Date.now().toString(36)+Math.floor(Math.random()*1e4).toString(36);
const gaPanEnd=()=>{if(S.dirty&&!S.dlg){S._force=true;render();}};
function gaInsPanel(im,src,ek){const e0=ek&&gaEdOf(ek),tool=ek?e0&&e0.closest('.field').querySelector('.edbar'):document.querySelector('.gatool');if(!tool)return;const old=document.querySelector('.gains');if(old)old.remove();
  const p=document.createElement('div');p.className='gains';p.innerHTML=`<img src="${src}" alt=""><div class="field"><label for="gaLeg">Légende — facultative</label><input id="gaLeg" type="text" autocomplete="off"></div><div class="actions"><button type="button" class="btn" data-gains="no">Annuler</button><button type="button" class="btn pri" data-gains="ok">Insérer</button></div>`;
  if(ek)S._force=false;tool.after(p);p.addEventListener('click',ev=>{const b=ev.target.closest('[data-gains]');if(!b)return;ev.preventDefault();ev.stopPropagation();
    if(b.dataset.gains==='ok'){const k=gaTxtKey(ek,'u'),lab=(p.querySelector('#gaLeg').value||'').trim().replace(/[|\]]/g,' ');p.remove();if(!gaEdOf(ek))return;fiBigSave(k,im);gaInsTok(k,lab,ek);return;}
    p.remove();gaPanEnd();});
  const i=p.querySelector('#gaLeg');if(i)i.focus();}
function gaInsTok(k,lab,ek){const ed=gaEdOf(ek);if(!ed)return;if(ed.id!=='fiEd'){GA_RNG=null;ed.focus();}const span=document.createElement('span');span.className='fitag fitagimg';span.contentEditable='false';span.dataset.tok='img:'+k;span.dataset.n=lab||'Image';span.textContent='Image'+(lab?' : '+lab:'');
  let r=GA_RNG&&ed.contains(GA_RNG.startContainer)?GA_RNG:null;if(!r){r=document.createRange();r.selectNodeContents(ed);r.collapse(false);}
  r.deleteContents();r.insertNode(span);const sp=document.createTextNode(' ');span.after(sp);
  const r2=document.createRange();r2.setStartAfter(sp);r2.collapse(true);const s=window.getSelection();s.removeAllRanges();s.addRange(r2);ed.focus();
  if(S.dlg&&FI_ED.has(S.dlg.kind))S.dlg.txt=fiSer(ed);if(ed.dataset.emk)ed.dispatchEvent(new Event('input',{bubbles:true}));}
/* Les fenêtres à éditeur reçoivent la barre « Image » */
{const _fsh=fiSheetHook;fiSheetHook=function(g,root){const r=_fsh(g,root);if(r)gaEdTool(root);return r;};}
/* ---------- Tête de mort (PNJ décédé) ---------- */
const GA_SKULL='<svg class="gaskull" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="Décédé"><title>Décédé</title><path d="M12 3c-4.4 0-8 3.1-8 7.2 0 2.4 1.2 4.4 3 5.6V19a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-3.2c1.8-1.2 3-3.2 3-5.6C20 6.1 16.4 3 12 3z"/><circle cx="9" cy="11" r="1.6" fill="currentColor"/><circle cx="15" cy="11" r="1.6" fill="currentColor"/><path d="M10 20v-2M14 20v-2M11.3 14.5h1.4"/></svg>';
const gaDead=c=>!!c&&c.statut==='mort';
/* ---------- Enseignement : réduction de 1 ou 2 XP (compétences utiles et futiles, spécialités, sorts) ---------- */
const ENS_KINDS=new Set(['comp','fut','spec']);
const ensSeg=(v,act)=>`<div class="field"><span class="flab">Enseignement</span><div class="seg ux2seg" role="group" aria-label="Enseignement">${[[0,'Aucun'],[1,'−1 XP'],[2,'−2 XP']].map(([n,l])=>`<button type="button" data-act="${act}" data-v="${n}" aria-pressed="${(+v||0)===n}">${l}</button>`).join('')}</div></div>`;

/* Lot 6 bis : infobulles lisibles dans les deux thèmes ; l'attribut title (bulle du système, illisible en thème sombre) est remplacé au survol par une bulle aux couleurs de l'appli */
(function(){if(typeof document==='undefined')return;let tip=null,el=null;
  const hide=()=>{if(el&&el.dataset.gattl!=null){el.setAttribute('title',el.dataset.gattl);delete el.dataset.gattl;}el=null;if(tip)tip.hidden=true;};
  document.addEventListener('pointerover',e=>{if(e.pointerType&&e.pointerType!=='mouse')return;const t=e.target.closest&&e.target.closest('[title]');if(!t||t===el)return;hide();
    const txt=t.getAttribute('title');if(!txt)return;el=t;t.dataset.gattl=txt;t.removeAttribute('title');
    if(!tip){tip=document.createElement('div');tip.className='gatip';tip.setAttribute('role','tooltip');document.body.appendChild(tip);}
    tip.textContent=txt;tip.hidden=false;const r=t.getBoundingClientRect(),w=tip.offsetWidth,h=tip.offsetHeight;
    let x=Math.min(Math.max(6,r.left+r.width/2-w/2),innerWidth-w-6),y=r.top-h-6;if(y<6)y=r.bottom+6;tip.style.left=x+'px';tip.style.top=y+'px';},true);
  document.addEventListener('pointerout',e=>{if(el&&(!e.relatedTarget||!el.contains(e.relatedTarget)))hide();},true);
  addEventListener('scroll',hide,true);document.addEventListener('pointerdown',hide,true);})();

/* Lot 6 bis, revu au lot 6 ter : rangs de l'organisation = niveaux de l'art obscur lié (champ org de l'art), dans les deux sens.
   Rang lié : niv = id du niveau (1-4 = ancien format → n1-n4) ; nl = délié (le rang et le niveau restent chacun de leur côté).
   Nom, ordre, préparé (h) et prérequis (niveau attribué) suivent ; un niveau retiré d'un côté l'est de l'autre (refusé s'il est atteint). */
const gaLvKey=v=>v==null||v===''?'':/^\d+$/.test(String(v))?'n'+v:String(v);
/* Fusionne une liste modifiée sans les éléments préparés (joueur) avec la liste complète : les éléments préparés gardent leur place */
function gaMergeHid(orig,ed,isH){const out=[],q=ed.slice();for(const o of orig){if(isH(o))out.push(o);else if(q.length)out.push(q.shift());}return out.concat(q);}
/* Qui ou quoi a atteint un niveau (retrait refusé) */
function aoLvUsed(f,L){const out=[];for(const c of Object.values(S.chars||{}))if(aoOwn(c,f.id)&&aoHas(c,f,L))out.push(fiCN(c));
  const n=aoSorts(f).concat(aoRits(f)).filter(x=>(gaLvKey(x.niv)||'n1')===L.id).length;if(n)out.push(isGest()?n+(n>1?' sorts ou rituels rangés à ce niveau':' sort ou rituel rangé à ce niveau'):'sorts ou rituels rangés à ce niveau');
  const o=ogOrgOfArt(f),r=o&&(o.rangs||[]).find(x=>gaLvKey(x.niv)===L.id);if(r)for(const m of ogMembers(o,true))if(m.rk&&m.rk.id===r.id)out.push(ogMN(m));
  return [...new Set(out)];}
function aoLvCheck(f,N,noRm){if(!N.length)return 'Il faut au moins un niveau.';let prev=0;
  for(let i=0;i<N.length;i++){const L=N[i];if(L.mode==='attr')continue;const de=+L.de,a=+L.a;
    if(!(de>=1)||!(a>=de))return `Niveau ${i+1} : tranche de rangs incomplète (de 1 au moins, « à » au moins égal à « de »).`;
    if(de<=prev)return `Niveau ${i+1} : les tranches de compétence se suivent du plus bas au plus haut, sans se chevaucher.`;prev=a;}
  const C=N.filter(L=>L.mode!=='attr');if(C.length){const mx=Math.max(...C.map(L=>+L.a)),over=Object.values(S.chars||{}).filter(c=>((aoOwn(c,f.id)||{}).cur||0)>mx);
    if(over.length)return `Rang maximum ${mx} : ${over.map(fiCN).join(', ')} ${over.length>1?'ont':'a'} déjà un rang plus haut.`;}
  if(!noRm)for(const L of aoLvs(f))if(!N.some(x=>x.id===L.id)){const u=aoLvUsed(f,L);if(u.length)return `« ${aoLvName(f,L)} » ne peut pas être retiré : ${u.join(', ')}.`;}
  return '';}
/* Art → organisation : un rang par niveau non délié, à sa place ; nom, préparé, prérequis ; rangs des niveaux retirés enlevés */
function gaArtOrg(a){if(!a||a.genre!=='art'||!a.org||!aoComp(a))return null;const o=S.fiches[a.org];if(!o||o.genre!=='org')return null;
  const LV=aoLvs(a),ix=id=>LV.findIndex(L=>L.id===id),R=clone(o.rangs||[]),old=stable(R);
  for(const r of R)if(r.niv)r.niv=gaLvKey(r.niv);
  for(let i=R.length-1;i>=0;i--){const r=R[i];if(!r.niv)continue;const L=LV[ix(r.niv)];if(!L){R.splice(i,1);continue;}if(L.nl){delete r.niv;r.nl=1;}}
  for(let k=LV.length-1;k>=0;k--){const L=LV[k];if(L.nl)continue;const nm=aoLvName(a,L);let i=R.findIndex(r=>r.niv===L.id);
    if(i<0){i=R.findIndex(r=>!r.niv&&!r.nl&&nrm(r.m)===nrm(nm));if(i>=0)R[i].niv=L.id;}
    if(i<0){let pos=R.findIndex(r=>r.niv&&ix(r.niv)<k);if(pos<0){let hi=-1;R.forEach((r,j)=>{if(r.niv&&ix(r.niv)>k)hi=j;});pos=hi>=0?hi+1:R.length;}R.splice(pos,0,{id:fiRid('r'),m:nm,niv:L.id});i=pos;}
    const r=R[i];r.m=nm;if(L.h)r.h=1;else delete r.h;if(L.mode==='attr'){if(+L.pre>0)r.pre=+L.pre;else delete r.pre;}}
  const slots=R.map((r,i)=>r.niv?i:-1).filter(i=>i>=0),seq=slots.map(i=>R[i]).sort((x,y)=>ix(y.niv)-ix(x.niv));slots.forEach((s,j)=>{R[s]=seq[j];});
  if(stable(R)===old)return null;const n=clone(o);n.rangs=R;return n;}
/* Organisation → art : liste des rangs R (du plus haut au plus bas) appliquée aux niveaux ; renvoie {R, art (null si inchangé)} ou {err} */
function gaRangsArt(o,art,R){let LV=clone(aoLvs(art));const before=stable(LV),O=o.rangs||[];
  for(const r of R){const o0=O.find(y=>y.id===r.id),k0=o0&&o0.niv?gaLvKey(o0.niv):'';
    if(k0&&!r.niv){r.nl=1;const L=LV.find(x=>x.id===k0);if(L)L.nl=1;}
    if(r.niv&&r.niv!=='new'){delete r.nl;const L=LV.find(x=>x.id===r.niv);if(L)delete L.nl;else delete r.niv;}}
  for(const o0 of O){if(!o0.niv||R.some(r=>r.id===o0.id))continue;const L=LV.find(x=>x.id===gaLvKey(o0.niv));if(!L||L.nl)continue;
    const u=aoLvUsed(art,L);if(u.length)return {err:`« ${o0.m} » est un niveau de ${art.nom} (${aoLvName(art,L)}) : ${u.join(', ')}. Retrait impossible.`};LV=LV.filter(x=>x!==L);}
  const NEW=[];for(const r of R)if(r.niv==='new'){const L={id:fiRid('nv-'),nom:r.m,com:'',mode:'attr'};if(+r.pre>0)L.pre=+r.pre;if(r.h)L.h=1;NEW.push([r,L]);r.niv=L.id;}
  for(const r of R){if(!r.niv)continue;const L=LV.find(x=>x.id===r.niv);if(!L)continue;
    if(!((L.nom||'').trim()===''&&nrm(r.m)===nrm(L.com||'')))L.nom=r.m;if(r.h)L.h=1;else delete L.h;if(L.mode==='attr'){if(+r.pre>0)L.pre=+r.pre;else delete L.pre;}}
  {const lk=R.filter(r=>r.niv&&LV.some(L=>L.id===r.niv)).map(r=>r.niv).reverse(),slots=LV.map((L,i)=>lk.includes(L.id)?i:-1).filter(i=>i>=0),seq=lk.map(id=>LV.find(L=>L.id===id));slots.forEach((s,j)=>{LV[s]=seq[j];});}
  /* nouveaux niveaux : juste au-dessus du niveau du rang lié qui les suit (plus bas), sinon juste en dessous de celui qui les précède */
  for(let k=NEW.length-1;k>=0;k--){const [r,L]=NEW[k],i=R.indexOf(r);let pos=-1;
    const at=j=>R[j].niv?LV.findIndex(x=>x.id===R[j].niv):-1;
    for(let j=i+1;j<R.length&&pos<0;j++){const q=at(j);if(q>=0)pos=q+1;}
    for(let j=i-1;j>=0&&pos<0;j--){const q=at(j);if(q>=0)pos=q;}
    LV.splice(pos<0?LV.length:pos,0,L);}
  const e=aoLvCheck(art,LV,true);if(e)return {err:e};
  if(stable(LV)===before)return {R,art:null};const an=clone(art);an.niv=LV;return {R,art:an};}
function gaOrgArt(o){if(!o||o.genre!=='org')return null;const a=ogArtAny(o);if(!a||!aoComp(a))return null;const r=gaRangsArt(o,a,clone(o.rangs||[]));return r&&r.art||null;}
var GA_FS=fiSave; /* enregistrement sans synchronisation */
{const _fs=fiSave;fiSave=function(f,quiet){_fs(f,quiet);try{const n=f&&(f.genre==='art'?gaArtOrg(S.fiches[f.id]):f.genre==='org'?gaOrgArt(S.fiches[f.id]):null);if(n){_fs(n,true);if(!quiet)render();}}catch(e){console.error(e);}};}

/* Lot 6 ter : recadrage de l'image d'en-tête (fiches, journaux et quêtes) : point central x, y (%) et zoom z ; l'image d'origine reste intacte */
const cadOk=c=>!!c&&(+c.z>1||+c.x!==50||+c.y!==50);
const cadSt=c=>cadOk(c)?` style="object-position:${+c.x}% ${+c.y}%;transform:scale(${Math.max(1,+c.z||1)});transform-origin:${+c.x}% ${+c.y}%"`:'';
function cadDoc(k,id){return k==='acc'?{...(S.accueil||{}),nom:"Image d'accueil"}:k==='jr'?(S.jour||{})[id]:S.fiches[id];} /* passe UX (Z5-3) : image de l'écran « Qui es-tu ? » */
const cadCan=(k,d)=>!!d&&!S.visit&&(k==='acc'?isTech():k==='jr'?jrCanEd(d):fiCanEd(d));
const cadSrc=(k,id)=>k==='acc'?(S.ptr&&S.ptr[ACC_IMG]&&(typeof bigSrc==='function'?bigSrc(ACC_IMG,S.ptr[ACC_IMG]):S.ptr[ACC_IMG])):k==='jr'?(S.ptr&&S.ptr['ill-jr-'+id]):illOf('fiche',id);
const cadBtn=(k,id)=>`<button type="button" class="cadbtn" data-act="gaCad" data-k="${k}" data-id="${esc(id)}" aria-label="Recadrer l'image" title="Recadrer l'image"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/></svg><span>Recadrer</span></button>`;
FI_DLG.add('gaCadEd');
function gaCadSheet(g){const d=cadDoc(g.k,g.id),src=cadSrc(g.k,g.id);if(!d||!src||!cadCan(g.k,d))return null;const c={x:g.x,y:g.y,z:g.z};
  return fiShell(g,'Recadrer',`<div class="shd"><h2>Recadrer l'image</h2><button class="x" data-act="closeSheet" aria-label="Fermer">✕</button></div><div class="muted small">${esc(d.nom||'')} · glisse l'image pour la déplacer ; zoom avec le curseur ou la molette</div>
    ${g.k==='acc'?`<div class="subtabs" role="group" aria-label="Format du bandeau" style="margin-top:8px"><button type="button" data-act="gaCadFmt" data-v="ph" aria-pressed="${g.fmt!=='pc'}">Téléphone</button><button type="button" data-act="gaCadFmt" data-v="pc" aria-pressed="${g.fmt==='pc'}">Ordinateur</button></div>`:''}
    <div class="cadfr${g.k==='jr'?' jr':''}${g.k==='acc'?(g.fmt==='pc'?' accpc':' accph'):''}" id="cadFr"><img src="${src}" alt="" draggable="false" style="object-position:${c.x}% ${c.y}%;transform:scale(${c.z});transform-origin:${c.x}% ${c.y}%"></div>
    <label class="cadz"><span>Zoom</span><input type="range" id="cadZ" min="1" max="4" step="0.05" value="${c.z}" aria-label="Zoom"></label>
    <div class="muted small">${g.k==='acc'?'Le cadre a le format du bandeau de l\'accueil ; le même cadrage sert au téléphone et à l\'ordinateur : vérifie les deux. ':''}L'image d'origine n'est pas modifiée ; seul le cadrage est enregistré.${g.k==='acc'?'':' Sur téléphone, le cadre est plus haut : le point central reste au centre.'}</div>
    <div class="actions" style="margin-top:10px"><button class="btn ghost" style="margin-right:auto" data-act="gaCadDef">Par défaut</button><button class="btn ghost" data-act="closeSheet">Annuler</button><button class="btn pri" data-act="gaCadOk">Enregistrer</button></div>`);}
function gaCadAct(a,d){const g=S.dlg;
  if(a==='gaCad'){const x=cadDoc(d.k,d.id);if(!cadCan(d.k,x))return true;const c=x.cad||{};fiOpenDlg({kind:'gaCadEd',k:d.k,id:d.id,fmt:typeof isWide==='function'&&isWide()?'pc':'ph',x:c.x!=null?+c.x:50,y:c.y!=null?+c.y:50,z:+c.z>1?+c.z:1});render();return true;}
  if(!g||g.kind!=='gaCadEd')return true;
  if(a==='gaCadFmt'){g.fmt=d.v==='pc'?'pc':'ph';S._fiRedraw=true;render();return true;} /* 01/12 : format du bandeau d'accueil */
  if(a==='gaCadDef'){g.x=50;g.y=50;g.z=1;S._fiRedraw=true;render();return true;}
  if(a==='gaCadOk'){const x=cadDoc(g.k,g.id);if(!cadCan(g.k,x))return true;const n=clone(x),c={x:Math.round(g.x*10)/10,y:Math.round(g.y*10)/10,z:Math.round(g.z*100)/100};
    if(cadOk(c))n.cad=c;else delete n.cad;S.dlg=null;if(g.k==='acc'){delete n.nom;S.accueil=n;persist('meta/accueil',n);render();}else if(g.k==='jr')jrSave(n);else fiSave(n);toast('Cadrage enregistré');return true;}
  return true;}
/* Glisser et zoomer dans le cadre (sans redessiner la fenêtre) */
(function(){if(typeof document==='undefined')return;let drag=null;
  const paint=()=>{const g=S.dlg,fr=document.getElementById('cadFr');if(!g||!fr)return;const im=fr.querySelector('img');im.style.objectPosition=`${g.x}% ${g.y}%`;im.style.transformOrigin=`${g.x}% ${g.y}%`;im.style.transform=`scale(${g.z})`;const z=document.getElementById('cadZ');if(z&&+z.value!==g.z)z.value=g.z;};
  document.addEventListener('pointerdown',e=>{const fr=e.target.closest&&e.target.closest('#cadFr');if(!fr||!S.dlg||S.dlg.kind!=='gaCadEd')return;e.preventDefault();fr.setPointerCapture&&fr.setPointerCapture(e.pointerId);drag={x0:e.clientX,y0:e.clientY,gx:S.dlg.x,gy:S.dlg.y,w:fr.clientWidth,h:fr.clientHeight};});
  document.addEventListener('pointermove',e=>{if(!drag||!S.dlg||S.dlg.kind!=='gaCadEd')return;const g=S.dlg,k=100/Math.max(1,g.z);
    g.x=Math.max(0,Math.min(100,drag.gx-(e.clientX-drag.x0)/drag.w*k*1.5));g.y=Math.max(0,Math.min(100,drag.gy-(e.clientY-drag.y0)/drag.h*k*1.5));paint();});
  document.addEventListener('pointerup',()=>{drag=null;});document.addEventListener('pointercancel',()=>{drag=null;});
  document.addEventListener('input',e=>{if(e.target&&e.target.id==='cadZ'&&S.dlg&&S.dlg.kind==='gaCadEd'){S.dlg.z=+e.target.value||1;paint();}});
  document.addEventListener('wheel',e=>{const fr=e.target.closest&&e.target.closest('#cadFr');if(!fr||!S.dlg||S.dlg.kind!=='gaCadEd')return;e.preventDefault();const g=S.dlg;g.z=Math.max(1,Math.min(4,Math.round((g.z-e.deltaY*0.002)*100)/100));paint();},{passive:false});})();

/* Lot 6 ter : listes de l'appli modifiables (meta/listes) : tailles des races [{nom, mod}], natures des fées [{id, nom, masque}],
   catégories d'objet [{id, nom, rem}] (rem = rangé dans les possessions notables). Absent = valeurs de départ. Gestion, mode édition. */
const OBJ_CAT0=[{id:'cour',nom:'Courant'},{id:'rem',nom:'Remarquable',rem:true}];
let OBJ_CAT=OBJ_CAT0;
const objCatOf=id=>OBJ_CAT.find(x=>x.id===id)||null;
const objCatNom=id=>{const x=objCatOf(id);return x?x.nom:id==='rem'?'Remarquable':id==='cour'?'Courant':String(id||'');};
const objCatRem=id=>{const x=objCatOf(id);return x?!!x.rem:id==='rem';};
const lsTai=()=>(S.listes&&Array.isArray(S.listes.tai)?S.listes.tai:TAI_L0.map(([nom,mod])=>({nom,mod})));
const lsNat=()=>(S.listes&&Array.isArray(S.listes.nat)?S.listes.nat:GA_NAT0);
const lsCat=()=>(S.listes&&Array.isArray(S.listes.cat)?S.listes.cat:OBJ_CAT0);
function listesApply(x){S.listes=x||null;TAI_L=lsTai().map(t=>[t.nom,+t.mod||0]);
  const N=lsNat();GA_NAT=Object.fromEntries(N.map(n=>[n.id,n.nom]));if(!GA_NAT.fs)GA_NAT.fs='Faux-Semblant';GA_MASK=new Set(N.filter(n=>n.masque).map(n=>n.id));if(!N.some(n=>n.id==='fs'))GA_MASK.add('fs');
  OBJ_CAT=lsCat();}
const lsUseTai=nm=>Object.values(S.races||{}).filter(r=>r&&r.por&&nrm(r.por.tai||'')===nrm(nm)).length;
const lsUseNat=id=>Object.values(S.chars||{}).filter(c=>c.type==='PNJ'&&gaNat(c)===id&&gaFee(c)).length;
const lsUsePrt=id=>typeof prtUse==='function'?prtUse(id):0;
const lsUseCat=id=>fiAll().filter(f=>f.genre==='objet'&&f.cat===id).length;
function lsView(){const E=canEdit(),dis=E?'':' disabled';if(!S.lsPd)S.lsPd={tai:clone(lsTai()).map(t=>({...t,_o:t.nom})),nat:clone(lsNat()),cat:clone(lsCat()),par:lsPrt().map(t=>({id:t.id,sym:!!t.sym,am:t.a.m,af:t.a.f,an:t.a.n,bm:(t.b||{}).m||'',bf:(t.b||{}).f||'',bn:(t.b||{}).n||''}))};const P=S.lsPd;
  const inp=(k,i,f,v,ph,ty)=>`<input type="${ty||'text'}" data-ls="${k}|${i}|${f}" value="${esc(v==null?'':String(v))}" placeholder="${esc(ph)}" aria-label="${esc(ph)}"${ty==='number'?' style="width:72px" inputmode="numeric"':''}${dis}>`;
  const chk=(k,i,f,v,lab)=>`<label class="chk small"><input type="checkbox" data-ls="${k}|${i}|${f}"${v?' checked':''}${dis}> ${lab}</label>`;
  const del=(k,i,n,lock)=>E?(n||lock?`<span class="muted small">${lock||n+' utilisation'+(n>1?'s':'')}</span>`:`<button type="button" class="ibtn" data-act="lsX" data-k="${k}" data-i="${i}" aria-label="Retirer">✕</button>`):'';
  const sec=(t,k,rows,help)=>`<div class="card"><h3 class="rs" style="margin-top:0">${t} <span class="muted small">${P[k].length}</span></h3>${rows}${E?`<div class="radd"><button class="btn" data-act="lsAdd" data-k="${k}">+ Ajouter</button></div>`:''}<div class="muted small" style="margin-top:6px">${help}</div></div>`;
  let h=sec('Tailles des races','tai',P.tai.map((t,i)=>`<div class="filvr lsr">${inp('tai',i,'nom',t.nom,'Nom')}${inp('tai',i,'mod',t.mod,'Modificateur','number')}${del('tai',i,t._o?lsUseTai(t._o):0)}</div>`).join(''),'Modificateur en Esquive (forme démasquée) et au SD des tirs qui visent. Renommer une taille met à jour les races qui l\'utilisent.');
  h+=sec('Natures des fées (PNJ)','nat',P.nat.map((n,i)=>`<div class="filvr lsr">${inp('nat',i,'nom',n.nom,'Nom')}${chk('nat',i,'masque',n.masque||n.id==='fs','a un masque')}${del('nat',i,n.id?lsUseNat(n.id):0,n.id==='fs'?'par défaut':'')}</div>`).join(''),'Seules les natures « a un masque » ont une forme masquée et une identité masquée.');
  h+=sec('Catégories d\'objet','cat',P.cat.map((c,i)=>`<div class="filvr lsr">${inp('cat',i,'nom',c.nom,'Nom')}${chk('cat',i,'rem',c.rem,'possession notable')}${del('cat',i,c.id?lsUseCat(c.id):0)}</div>`).join(''),'Range l\'objet dans les possessions courantes ou notables de son détenteur.');
  h+=sec('Liens de parenté','par',P.par.map((t,i)=>`<div class="lsprt"><div class="filvr lsr">${inp('par',i,'am',t.am,'Masculin')}${inp('par',i,'af',t.af,'Féminin')}${inp('par',i,'an',t.an,'Neutre')}</div><div class="lsr2">${chk('par',i,'sym',t.sym,'réciproque (même lien dans les deux sens)')}${del('par',i,lsUsePrt(t.id),t.id==='parent'?'par défaut':'')}</div>${t.sym?'':`<div class="filvr lsr"><span class="muted small">↔</span>${inp('par',i,'bm',t.bm,'Masculin (inverse)')}${inp('par',i,'bf',t.bf,'Féminin (inverse)')}${inp('par',i,'bn',t.bn,'Neutre (inverse)')}</div>`}</div>`).join(''),'Un lien se saisit sur une fiche et s\'affiche aussi, dans l\'autre sens, sur la fiche du personnage lié (ex. Père / Mère / Parent ↔ Fils / Fille / Enfant). La forme suit le genre du personnage ; neutre s\'il n\'est pas renseigné.');
  if(E)h+=`${P.err?`<div class="pinerr" role="alert">${esc(P.err)}</div>`:''}<div class="actions"><button class="btn ghost" data-act="lsReset">Annuler</button><button class="btn pri" data-act="lsSave">Enregistrer</button></div>`;
  return h;}
function lsAct(a,d){if(!canEdit())return true;if(a==='lsReset'){S.lsPd=null;render();return true;}const P=S.lsPd;if(!P)return true;
  if(a==='lsAdd'){const k=d.k;if(k==='tai')P.tai.push({nom:'',mod:0});else if(k==='par')P.par.push({id:fiRid('pl-'),sym:false,am:'',af:'',an:'',bm:'',bf:'',bn:''});else P[k].push({id:fiRid(k==='nat'?'na-':'oc-'),nom:''});P.err='';render();return true;}
  if(a==='lsX'){P[d.k].splice(+d.i,1);render();return true;}
  if(a==='lsSave'){const T=P.tai.map(t=>({nom:(t.nom||'').trim(),mod:Math.round(+t.mod||0),_o:t._o})).filter(t=>t.nom),N=P.nat.map(n=>({id:n.id,nom:(n.nom||'').trim(),...(n.masque||n.id==='fs'?{masque:true}:{})})).filter(n=>n.nom),C=P.cat.map(c=>({id:c.id,nom:(c.nom||'').trim(),...(c.rem?{rem:true}:{})})).filter(c=>c.nom);
    for(const L of [T,N,C])if(new Set(L.map(x=>nrm(x.nom))).size<L.length){P.err='Deux valeurs d\'une même liste portent le même nom.';render();return true;}
    const R=[];for(const t of P.par){const an=(t.an||'').trim()||(t.am||'').trim(),bn=(t.bn||'').trim()||(t.bm||'').trim();if(!an&&!bn&&!(t.am||t.af||t.bm||t.bf||'').trim()&&!lsUsePrt(t.id))continue;
      if(!an||(!t.sym&&!bn)){P.err='Chaque lien de parenté doit avoir sa forme neutre'+(t.sym?'':' dans les deux sens')+'.';render();return true;}
      const f=(m,fe,n)=>({m:(m||'').trim()||n,f:(fe||'').trim()||n,n});R.push(t.sym?{id:t.id,sym:true,a:f(t.am,t.af,an)}:{id:t.id,a:f(t.am,t.af,an),b:f(t.bm,t.bf,bn)});}
    if(!R.some(t=>t.id==='parent')){P.err='Le lien Parent / Enfant (par défaut) ne peut pas être retiré.';render();return true;}
    if(!N.some(n=>n.id==='fs')){P.err='La nature Faux-Semblant (par défaut) ne peut pas être retirée.';render();return true;}
    const ren=T.filter(t=>t._o&&nrm(t._o)!==nrm(t.nom));if(ren.length){const m={...S.races};let ch=false;for(const [id,r] of Object.entries(m)){const x=r&&r.por&&ren.find(t=>nrm(t._o)===nrm(r.por.tai||''));if(x){m[id]={...r,por:{...r.por,tai:x.nom}};ch=true;}}if(ch){S.races=m;persist('meta/races',{byId:m});}}
    const doc={tai:T.map(({nom,mod})=>({nom,mod})),nat:N,cat:C,par:R};persist('meta/listes',doc);listesApply(doc);S.lsPd=null;render();toast('Enregistré');return true;}
  return true;}
document.addEventListener('input',ev=>{const t=ev.target;if(!t||!t.dataset||t.dataset.ls===undefined||!S.lsPd)return;const [k,i,f]=t.dataset.ls.split('|'),x=S.lsPd[k]&&S.lsPd[k][+i];if(x)x[f]=t.type==='checkbox'?t.checked:t.value;});
document.addEventListener('change',ev=>{const t=ev.target;if(t&&t.dataset&&t.dataset.ls!==undefined&&t.type==='checkbox'&&S.lsPd){const [k,i,f]=t.dataset.ls.split('|'),x=S.lsPd[k]&&S.lsPd[k][+i];if(x)x[f]=t.checked;if(k==='par'&&f==='sym'){S._force=true;render();}}});

/* ---------- Recadrage de la vignette d'une image de la galerie (29/11/2026) ----------
   Fenêtre de cadrage du portrait (kind 'ptr') ouverte sur la grande image ; seule la vignette (portraits/<clé>) est refaite, la grande image reste intacte. */
async function gaRecrop(c,k){let src=(typeof FI_BIG!=='undefined'&&FI_BIG[k])||null;
  if(!src&&DB&&DB.img){try{const d=await DB.img.get(k);if(d&&typeof d==='string'){src=d;FI_BIG[k]=d;}}catch(e){}}
  if(!src)src=(S.ptr||{})[k]||null;if(!src){toast("Image introuvable");return;}
  const im=new Image();im.onload=()=>{window._ptrImg=im;const w=im.naturalWidth,h=im.naturalHeight,base=Math.max(220/w,220/h);
    S.dlg={kind:'ptr',cid:k,lab:c.court||c.nom||'',back:null,then:'',recrop:true,src,w,h,base,z:1,x:130-w*base/2,y:130-h*base/2};S._force=true;render();};
  im.onerror=()=>toast("Image illisible");im.src=src;}
/* ---------- Lot 7 (30/11/2026) : familiers ----------
   c.fam (personnage) et f.fam (lieu) = [{id:'fm-…', nom, esp, bete, n, note, ach}] ; purement narratifs.
   Achat de PP « animal dressé » : hors possessions ; relié (ach) sur la ligne du familier, sinon ligne provisoire à compléter. */
const fmIsAch=a=>!!(a&&a.ppel&&a.ppel.rub==='E'&&/animal dress/.test(nrm(a.ppel.nom)));
const fmOwner=(o,id)=>o==='f'?(S.fiches||{})[id]:(S.chars||{})[id];
const fmCan=(o,x)=>!!x&&isUser()&&(o==='f'?fiCanEd(x):canEditC(x));
function fmEsp(x){const b=x.bete&&S.fiches[x.bete],nm=b?b.nom:(x.esp||'').trim(),n=+x.n||1;if(!nm)return n>1?n+' animaux':'';
  const pl=n>1?(/[sxz]$/i.test(nm)?nm:nm.replace(/^(\S+)/,w=>/[sxz]$/i.test(w)?w:/al$/i.test(w)?w.replace(/al$/i,'aux'):/eau$/i.test(w)?w+'x':w+'s')):nm;
  const t=(n>1?n+' ':'')+(n>1?pl.charAt(0).toLowerCase()+pl.slice(1):pl);return b&&lnkOk({t:'fiche',id:b.id})?`${n>1?n+' ':''}${lk({t:'fiche',id:b.id},n>1?pl:nm)}`:esc(t);}
function fmFree(c){if(!c||c.type===undefined)return [];const used=new Set((c.fam||[]).map(x=>x.ach).filter(Boolean));return (c.achats||[]).filter(a=>fmIsAch(a)&&!a.ppel.fin&&!used.has(a.id));}
function fmRows(o,x){const E=fmCan(o,x),R=(x.fam||[]).map(f=>{const d=[fmEsp(f),f.note?esc(f.note):''].filter(Boolean).join(' · ');
    return `<div class="srow"><span><b>${esc(f.nom||'—')}</b>${d?`<span class="d">${d}</span>`:''}</span>${E?`<button type="button" class="ibtn sm" data-act="fmEd" data-o="${o}" data-oid="${esc(x.id)}" data-i="${esc(f.id)}" aria-label="Modifier ${esc(f.nom||'le familier')}">${ICON.crayon}</button>`:''}</div>`;});
  if(o==='c')for(const a of fmFree(x))R.push(`<div class="srow"><span><b>${esc((a.ppel.prec||'').trim()||'Familier à compléter')}</b><span class="d">à compléter</span></span>${E?`<button type="button" class="ibtn sm" data-act="fmEd" data-o="c" data-oid="${esc(x.id)}" data-a="${esc(a.id)}" aria-label="Compléter ce familier">${ICON.crayon}</button>`:''}</div>`);
  return R;}
const fmAdd=(o,x)=>fmCan(o,x)?`<button type="button" class="addl" data-act="fmEd" data-o="${o}" data-oid="${esc(x.id)}">+ Familier</button>`:'';
function fmSheet(g){const x=fmOwner(g.o,g.oid);if(!fmCan(g.o,x))return null;
  const B=fiSort(fiAll().filter(f=>f.genre==='bete'&&fiSee(f))),A=g.o==='c'?(x.achats||[]).filter(a=>fmIsAch(a)&&!a.ppel.fin&&(a.id===g.ach||!(x.fam||[]).some(f=>f.ach===a.id&&f.id!==g.i))):[];
  return sheetW('Familier',`<div class="shd" data-fidlg="${g._k||''}"><h2>${g.i?'Familier':'Nouveau familier'}</h2><div class="muted small">${esc(g.o==='f'?x.nom:(x.court||x.nom))}</div></div>
    <div class="field"><label for="fmNm">Nom(s)</label><input id="fmNm" type="text" data-fm="nom" value="${esc(g.nom||'')}" placeholder="Ex. Plif, Plaf et Plouf" autocomplete="off"></div>
    <div class="field"><label for="fmBe">Espèce</label><select id="fmBe" data-fm="bete"><option value="">— texte libre —</option>${B.map(f=>`<option value="${esc(f.id)}"${f.id===g.bete?' selected':''}>${esc(f.nom)}</option>`).join('')}</select>${g.bete?'':`<input type="text" data-fm="esp" value="${esc(g.esp||'')}" placeholder="Ex. chien, faucon" aria-label="Espèce (texte)" autocomplete="off" style="margin-top:6px">`}</div>
    <div class="field"><label for="fmN">Nombre</label><input id="fmN" type="number" min="1" data-fm="n" value="${esc(String(g.n||1))}"></div>
    ${g.o==='c'&&(A.length||g.ach)?`<div class="field"><label for="fmA">Achat de PP relié</label><select id="fmA" data-fm="ach"><option value="">— aucun —</option>${A.map(a=>`<option value="${esc(a.id)}"${a.id===g.ach?' selected':''}>${esc(a.ppel.nom+(a.ppel.prec?' : '+a.ppel.prec:''))}</option>`).join('')}</select></div>`:''}
    <div class="field"><label for="fmNo">Note</label><input id="fmNo" type="text" data-fm="note" value="${esc(g.note||'')}" autocomplete="off"></div>
    ${g.del?`<div class="delconf"><span>Supprimer ce familier ? L'achat de PP éventuel n'est pas annulé.</span><button type="button" class="btn" data-act="fmDelNo">Annuler</button><button type="button" class="btn danger" data-act="fmDelOk">Confirmer</button></div>`:''}
    <div class="actions">${g.i&&!g.del?`<button type="button" class="btn ghost" data-act="fmDel">Supprimer</button>`:''}<button type="button" class="btn" data-act="closeSheet">Annuler</button><button type="button" class="btn pri" data-act="fmOk"${(g.nom||'').trim()?'':' disabled'}>Enregistrer</button></div>`);}
function fmPut(o,x,L){if(o==='f'){fiSave({...x,fam:L},true);}else{const c=clone(x);c.fam=L;saveChar(c);}}
function fmAct(a,d){const g=S.dlg;
  if(a==='fmEd'){const x=fmOwner(d.o,d.oid);if(!fmCan(d.o,x))return true;const f=d.i?(x.fam||[]).find(y=>y.id===d.i):null,ac=d.a?(x.achats||[]).find(y=>y.id===d.a):null;
    S.dlg={kind:'fmEd',_k:'fm'+Date.now(),o:d.o,oid:d.oid,i:f?f.id:null,nom:f?f.nom:(ac&&(ac.ppel.prec||'').trim())||'',esp:f?f.esp||'':'',bete:f?f.bete||'':'',n:f?f.n||1:1,note:f?f.note||'':'',ach:f?f.ach||'':ac?ac.id:'',del:false};S._fiRedraw=true;render();return true;}
  if(!g||g.kind!=='fmEd')return false;
  if(a==='fmDel'){g.del=true;S._fiRedraw=true;render();return true;}
  if(a==='fmDelNo'){g.del=false;S._fiRedraw=true;render();return true;}
  const x=fmOwner(g.o,g.oid);if(!fmCan(g.o,x))return true;
  if(a==='fmDelOk'){fmPut(g.o,x,(x.fam||[]).filter(y=>y.id!==g.i));S.dlg=null;render();toast('Familier supprimé');return true;}
  if(a==='fmOk'){const nom=(g.nom||'').trim();if(!nom)return true;const f={id:g.i||'fm-'+Math.random().toString(36).slice(2,10),nom};
    if(g.bete)f.bete=g.bete;else if((g.esp||'').trim())f.esp=g.esp.trim();const n=Math.max(1,Math.floor(+g.n||1));if(n>1)f.n=n;if((g.note||'').trim())f.note=g.note.trim();if(g.o==='c'&&g.ach)f.ach=g.ach;
    const L=(x.fam||[]).slice(),i=L.findIndex(y=>y.id===f.id);if(i>=0)L[i]=f;else L.push(f);fmPut(g.o,x,L);S.dlg=null;render();toast('Familier enregistré');return true;}
  return false;}
document.addEventListener('input',ev=>{const t=ev.target;if(!t||!t.dataset||t.dataset.fm===undefined||!S.dlg||S.dlg.kind!=='fmEd')return;S.dlg[t.dataset.fm]=t.value;
  if(t.dataset.fm==='nom'){const b=document.querySelector('#sheetRoot [data-act="fmOk"]');if(b)b.disabled=!t.value.trim();}});
document.addEventListener('change',ev=>{const t=ev.target;if(!t||!t.dataset||t.dataset.fm===undefined||!S.dlg||S.dlg.kind!=='fmEd')return;S.dlg[t.dataset.fm]=t.value;if(t.dataset.fm==='bete'){S._fiRedraw=true;render();}});
/* ---------- La galerie d'Albert Villefort (05/12/2026, ex « La Ronce illustrée », renommée le 12/12) : galerie commune de la table — meta/ronce = {gal:[{k, cree, par}]} ;
   images seules (ni légende, ni lien, ni œil) ; ajout et suppression par tout identifié hors Visiteur ; plus récentes en tête ;
   page Univers › Récit (S.uni='ronce') et bloc sous les PJ (4 dernières + « Tout voir ») ---------- */
const RON_T="La galerie d'Albert Villefort";
const ronL=()=>((S.ronce&&Array.isArray(S.ronce.gal))?S.ronce.gal:[]).filter(e=>e&&e.k&&gaHas(e.k)).slice().sort((a,b)=>String(b.cree||'').localeCompare(String(a.cree||'')));
const ronCan=()=>isUser()&&!S.visit;
const ronAddIn=()=>`<input type="file" accept="image/*" data-ptrfile="${esc('gal-ronce-'+Date.now().toString(36)+Math.floor(Math.random()*1e3))}" data-plab="${esc(RON_T)}" data-ptrthen="ronce" hidden>`;
const ronDots=k=>`<button type="button" class="gadots" data-act="gaRImg" data-k="${esc(k)}" aria-label="Actions sur l'image"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg></button>`;
const ronTile=(k,E)=>`<div class="gat ron"><button type="button" class="gaimg" data-act="gaRView" data-k="${esc(k)}" aria-label="Agrandir l'image"><img src="${gaSrc(k)||FI_PIX}" data-big="${S.ptr&&S.ptr[k]?'':esc(k)}" alt=""></button>${E?ronDots(k):''}</div>`;
function ronSum(){const n=ronL().length;return n?n+' image'+(n>1?'s':''):'aucune image';}
function ronView(){const L=ronL(),E=ronCan();
  let h=fiUniBack()+`<div class="pghead"><h2>${RON_T}</h2>${E?`<label class="pbtn big" style="cursor:pointer" aria-label="Ajouter une image">+${ronAddIn()}</label>`:''}</div>`;
  if(!L.length)return h+`<div class="card empty">Pas encore d'image.${E?' Ajoute la première avec « + ».':''}</div>`;
  return h+`<div class="gagrid ronw">${L.map(e=>ronTile(e.k,E)).join('')}</div>`;}
/* Bloc sous les PJ (page Personnages) : absent tant que la galerie est vide */
function ronTeamBlk(){const L=ronL();if(!L.length)return '';
  return `<div class="ronhd"><h3 class="tgh" style="flex:1">${RON_T}</h3><button type="button" class="lk" data-act="gaRGo">Tout voir (${L.length})</button></div><div class="gagrid ronw ronb">${L.slice(0,4).map(e=>ronTile(e.k,false)).join('')}</div>`;}
function ronPut(fn){const d=S.ronce&&typeof S.ronce==='object'?S.ronce:{};const n={...d,gal:fn(Array.isArray(d.gal)?d.gal.slice():[])};S.ronce=n;persist('meta/ronce',n);}
function ronDel(k){if(!ronCan())return;ronPut(G=>G.filter(e=>e&&e.k!==k));fiBigDel(k);
  if(S.ptr&&S.ptr[k]){const m={...S.ptr};delete m[k];S.ptr=m;persistDel('portraits/'+k);S.ptrV=Date.now();persist('meta/portraits',{v:S.ptrV});}}
FI_DLG.add('gaRImg');
function ronSheet(g){if(!ronCan()||!ronL().some(e=>e.k===g.k))return null;
  return fiShell(g,'Image',`<div class="blkhd" style="display:flex;align-items:center;gap:8px"><h2 style="flex:1;margin:0">Image</h2><button type="button" class="ibtn sm" data-act="closeSheet" aria-label="Fermer">✕</button></div>
    <div class="gaprev"><img src="${gaSrc(g.k)||FI_PIX}" alt=""><div class="muted small">${RON_T}<br><button type="button" class="lk" data-act="gaRView" data-k="${esc(g.k)}">Agrandir</button></div></div>
    ${g.del?`<div class="xpbox">Supprimer cette image de la galerie ?</div><div class="actions"><button class="btn" data-act="gaDelNo">Annuler</button><button class="btn danger" data-act="gaRDelOk">Confirmer</button></div>`:`<div class="actions"><button class="btn ghost" style="margin-right:auto;color:var(--bad)" data-act="gaDelAsk">Supprimer</button><button class="btn pri" data-act="closeSheet">Fermer</button></div>`}`);}
function ronAct(a,d){const g=S.dlg;
  if(a==='gaRView'){const L=ronL(),i=L.findIndex(e=>e.k===d.k);if(i<0)return true;const src=gaSrc(d.k);if(src)fiViewer(src,d.k,RON_T,{L:L.map(e=>({k:e.k,lab:RON_T})),i});return true;}
  if(a==='gaRGo'){S.view='univers';S.uni='ronce';S.fi=null;S.sec=null;S.rf=null;S.chPage=null;S.ctEl=null;uniSeenSet('ronce');window.scrollTo(0,0);render();return true;}
  if(a==='gaRImg'){if(!ronCan())return true;fiOpenDlg({kind:'gaRImg',k:d.k});render();return true;}
  if(a==='gaRDelOk'){if(!g||g.kind!=='gaRImg')return true;ronDel(g.k);S.dlg=null;render();setTimeout(()=>toast('Image supprimée'),0);return true;}
  return false;}
