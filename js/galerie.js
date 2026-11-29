/* ---------- Lot 6 (29/11/2026) : galerie des personnages, Faux-Semblants, images dans les textes ----------
   Galerie : toutes les images d'un personnage (images d'origine + images ajoutées `gal`). Rôles `galR` {por, fm, fd, pri} :
   absent = rangement d'origine (portrait <id>, ill-masque-<id>, ill-demasque-<id>, image du texte « Forme masquée » d'un PNJ).
   Une image supprimée libère ses rôles, qui restent vides (pas de reprise automatique). */
const GA_ROLES={por:'Portrait',fm:'Forme masquée',fd:'Forme démasquée',pri:'Image principale'};
const GA_TOKRE=/@\[img:([^|\]]+)\|[^\]]*\]/g;
/* Faux-Semblant : PJ toujours ; PNJ : race non humaine, sauf `fs:false` */
const gaFS=c=>!!c&&!!c.race&&c.race!==HUMAIN&&(c.type==='PJ'||c.fs!==false);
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
  return `<div class="gagrid">${K.map(k=>gaTile(c,k,E)).join('')}${E?`<label class="gaadd"><b aria-hidden="true">+</b>Ajouter une image${gaAddIn(c,'')}</label>`:''}</div>${E&&K.length?`<p class="gahint">⋮ : donner un rôle à l'image (${gaRolesOf(c).map(r=>GA_ROLES[r].toLowerCase()).join(', ')}), la supprimer.</p>`:''}${!K.length&&!E?'<div class="muted small">Pas encore d\'image.</div>':''}`;}
/* PJ : onglet Galerie */
function gaView(c){const E=gaCan(c);return fiBlk('ga-'+c.id,'Galerie',String(gaKeys(c).length),gaGrid(c),{plus:''})+(E?'':'');}
/* PNJ : bloc Galerie (avant « Sur la carte ») */
function gaPnBlk(c){const K=gaKeys(c);if(!K.length&&!gaCan(c))return '';return fiBlk('pn-gal','Galerie',String(K.length),gaGrid(c));}
/* Cadre vide d'une forme (onglet Fiche du PJ, bloc Forme du PNJ) */
function gaEmpty(c,role){const lab=GA_ROLES[role].toLowerCase();
  return `<div class="gaempty"><div class="gaet">Pas d'image pour la ${esc(lab)}</div>${gaCan(c)?`<div class="small muted">Choisis une image de la galerie, ou ajoutes-en une.</div><button type="button" class="btn pri" data-act="gaPick" data-cid="${esc(c.id)}" data-r="${role}">Choisir dans la galerie</button>`:''}</div>`;}
/* ---------- écritures ---------- */
function gaSetRole(c0,r,k){const c=clone(c0);c.galR={...gaRoleDef(c0),...(c0.galR||{})};c.galR[r]=k||'';return c;}
function gaAfterPtr(g){if(!g||!g.then)return;const m=/^gal:([^:]+)(?::(\w+))?$/.exec(g.then);if(!m)return;const c0=S.chars[m[1]];if(!c0)return;
  let c=clone(c0);c.gal=[...(c.gal||[]).filter(k=>k!==g.cid),g.cid];if(m[2])c=gaSetRole(c,m[2],g.cid);saveChar(c);}
/* Changer le portrait depuis le médaillon (clé <id>) : il redevient le portrait si un autre rôle avait été choisi */
function gaPtrPortrait(cid){const c0=S.chars[cid];if(c0&&c0.galR&&c0.galR.por!==cid)saveChar(gaSetRole(c0,'por',cid));}
function gaDel(cid,k){const c0=S.chars[cid];if(!c0||!gaCan(c0))return;let c=clone(c0);c.galR={...gaRoleDef(c0),...(c0.galR||{})};
  for(const r in c.galR)if(c.galR[r]===k)c.galR[r]='';c.gal=(c.gal||[]).filter(x=>x!==k);
  if(c.type!=='PJ'&&c.por&&c.por.fm&&gaFmToks(c).includes(k)){c.por={...c.por,fm:String(c.por.fm).replace(new RegExp('@\\[img:'+k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\|[^\\]]*\\]\\n?','g'),'').trim()};}
  saveChar(c);fiBigDel(k);if(S.ptr&&S.ptr[k]){const m={...S.ptr};delete m[k];S.ptr=m;persistDel('portraits/'+k);S.ptrV=Date.now();persist('meta/portraits',{v:S.ptrV});}}
/* ---------- fenêtres ---------- */
['gaImg','gaPick'].forEach(k=>FI_DLG.add(k));
function gaSheet(g){const c=S.chars[g.cid];if(!c)return null;
  if(g.kind==='gaImg'){if(!gaKeys(c).includes(g.k))return null;const R=gaRolesOf(c);
    const opt=r=>{const on=gaRole(c,r)===g.k;return `<button type="button" class="garo${on?' on':''}" data-act="gaRole" data-r="${r}" aria-pressed="${on}"><span class="ck" aria-hidden="true">${on?'✓':''}</span><span class="tx"><b>${GA_ROLES[r]}</b><small>${r==='por'?"Vignette des listes, des cartes et de l'en-tête":r==='pri'?'Image affichée sur la fiche':'Image affichée en '+GA_ROLES[r].toLowerCase()}</small></span></button>`;};
    return fiShell(g,'Image',`<div class="blkhd" style="display:flex;align-items:center;gap:8px"><h2 style="flex:1;margin:0">Image</h2>${g.del?'':`<button type="button" class="ibtn sm del" data-act="gaDelAsk" aria-label="Supprimer l'image">${ICON.corbeille}</button>`}<button type="button" class="ibtn sm" data-act="closeSheet" aria-label="Fermer">✕</button></div>
      <div class="gaprev"><img src="${gaSrc(g.k)||FI_PIX}" alt=""><div class="muted small">${esc(c.court||c.nom)}<br><button type="button" class="lk" data-act="gaView" data-cid="${esc(c.id)}" data-k="${esc(g.k)}">Agrandir</button></div></div>
      ${g.del?`<div class="xpbox">Supprimer cette image ? Ses rôles resteront vides.</div><div class="actions"><button class="btn" data-act="gaDelNo">Annuler</button><button class="btn pri" data-act="gaDelOk">Supprimer</button></div>`:`<div class="flab" style="margin-top:6px">Utiliser comme</div>${R.map(opt).join('')}<p class="gahint">Un rôle ne va qu'à une image : le choisir ici le retire de l'image qui l'avait.</p><div class="actions"><button class="btn pri" data-act="closeSheet" style="flex:1">OK</button></div>`}`);}
  if(g.kind==='gaPick'){const K=gaKeys(c);
    return fiShell(g,'Choisir une image',`<div class="blkhd" style="display:flex;align-items:center"><h2 style="flex:1;margin:0">${esc(GA_ROLES[g.r])}</h2><button type="button" class="ibtn sm" data-act="closeSheet" aria-label="Fermer">✕</button></div><div class="muted small">${esc(c.court||c.nom)} · choisis une image de la galerie</div>
      <div class="gagrid" style="margin-top:10px">${K.map(k=>`<button type="button" class="gat gapk" data-act="gaPickOk" data-k="${esc(k)}" aria-label="Choisir cette image"><img src="${gaSrc(k)||FI_PIX}" alt=""></button>`).join('')}<label class="gaadd"><b aria-hidden="true">+</b>Ajouter une image${gaAddIn(c,g.r)}</label></div>`);}
  return null;}
function gaAct(a,d){const g=S.dlg;
  if(a==='gaFs'){const c0=S.chars[d.id];if(!c0||!canEditC(c0)||c0.type!=='PNJ')return true;const c=clone(c0);if(c.fs===false)delete c.fs;else c.fs=false;saveChar(c);render();return true;}
  if(a==='gaView'){const k=d.k,c=S.chars[d.cid];const src=gaSrc(k);if(src)fiViewer(src,k,c?(c.court||c.nom):'');return true;}
  if(a==='gaImg'){const c=S.chars[d.cid];if(!gaCan(c))return true;fiOpenDlg({kind:'gaImg',cid:c.id,k:d.k});render();return true;}
  if(a==='gaPick'){const c=S.chars[d.cid];if(!gaCan(c))return true;fiOpenDlg({kind:'gaPick',cid:c.id,r:d.r});render();return true;}
  if(a==='gaRole'){if(!g||g.kind!=='gaImg')return true;const c=S.chars[g.cid];if(!gaCan(c))return true;const on=gaRole(c,d.r)===g.k;saveChar(gaSetRole(c,d.r,on?'':g.k));S._fiRedraw=true;render();return true;}
  if(a==='gaPickOk'){if(!g||g.kind!=='gaPick')return true;const c=S.chars[g.cid];if(!gaCan(c))return true;saveChar(gaSetRole(c,g.r,d.k));S.dlg=null;render();return true;}
  if(a==='gaDelAsk'){if(g&&g.kind==='gaImg'){g.del=true;S._fiRedraw=true;render();}return true;}
  if(a==='gaDelNo'){if(g&&g.kind==='gaImg'){g.del=false;S._fiRedraw=true;render();}return true;}
  if(a==='gaDelOk'){if(!g||g.kind!=='gaImg')return true;gaDel(g.cid,g.k);S.dlg=null;render();setTimeout(()=>toast('Image supprimée'),0);return true;}
  return false;}
/* ---------- Image dans un texte (éditeur « @ ») ---------- */
let GA_RNG=null;
function gaEdTool(root){const ed=root&&root.querySelector('#fiEd');if(!ed||root.querySelector('.gatool'))return;const w=ed.closest('.fiedw');if(!w)return;
  const t=document.createElement('div');t.className='gatool';t.innerHTML=`<label class="gatb"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M20.5 16l-5-5-8 8"/></svg> Image<input type="file" accept="image/*" data-gaedimg="1" hidden></label>`;w.before(t);}
document.addEventListener('selectionchange',()=>{const s=window.getSelection(),ed=document.getElementById('fiEd');if(s&&s.rangeCount&&ed&&ed.contains(s.anchorNode))GA_RNG=s.getRangeAt(0).cloneRange();});
document.addEventListener('change',ev=>{const t=ev.target;if(!t||!t.dataset||!t.dataset.gaedimg)return;const f=t.files&&t.files[0];t.value='';if(!f)return;
  const rd=new FileReader();rd.onload=()=>{const im=new Image();im.onload=()=>gaInsPanel(im,rd.result);im.src=rd.result;};rd.readAsDataURL(f);});
function gaInsPanel(im,src){const tool=document.querySelector('.gatool');if(!tool)return;const old=document.querySelector('.gains');if(old)old.remove();
  const p=document.createElement('div');p.className='gains';p.innerHTML=`<img src="${src}" alt=""><div class="field"><label for="gaLeg">Légende — facultative</label><input id="gaLeg" type="text" autocomplete="off"></div><div class="actions"><button type="button" class="btn" data-gains="no">Annuler</button><button type="button" class="btn pri" data-gains="ok">Insérer</button></div>`;
  tool.after(p);p.addEventListener('click',ev=>{const b=ev.target.closest('[data-gains]');if(!b)return;ev.preventDefault();ev.stopPropagation();
    if(b.dataset.gains==='ok'){const k='ill-txt-'+Date.now().toString(36)+Math.floor(Math.random()*1e4).toString(36),lab=(p.querySelector('#gaLeg').value||'').trim().replace(/[|\]]/g,' ');fiBigSave(k,im);gaInsTok(k,lab);}
    p.remove();});
  const i=p.querySelector('#gaLeg');if(i)i.focus();}
function gaInsTok(k,lab){const ed=document.getElementById('fiEd');if(!ed)return;const span=document.createElement('span');span.className='fitag fitagimg';span.contentEditable='false';span.dataset.tok='img:'+k;span.dataset.n=lab||'Image';span.textContent='Image'+(lab?' : '+lab:'');
  let r=GA_RNG&&ed.contains(GA_RNG.startContainer)?GA_RNG:null;if(!r){r=document.createRange();r.selectNodeContents(ed);r.collapse(false);}
  r.deleteContents();r.insertNode(span);const sp=document.createTextNode(' ');span.after(sp);
  const r2=document.createRange();r2.setStartAfter(sp);r2.collapse(true);const s=window.getSelection();s.removeAllRanges();s.addRange(r2);ed.focus();
  if(S.dlg&&FI_ED.has(S.dlg.kind))S.dlg.txt=fiSer(ed);}
/* Les fenêtres à éditeur reçoivent la barre « Image » */
{const _fsh=fiSheetHook;fiSheetHook=function(g,root){const r=_fsh(g,root);if(r)gaEdTool(root);return r;};}
/* ---------- Tête de mort (PNJ décédé) ---------- */
const GA_SKULL='<svg class="gaskull" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="Décédé"><title>Décédé</title><path d="M12 3c-4.4 0-8 3.1-8 7.2 0 2.4 1.2 4.4 3 5.6V19a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-3.2c1.8-1.2 3-3.2 3-5.6C20 6.1 16.4 3 12 3z"/><circle cx="9" cy="11" r="1.6" fill="currentColor"/><circle cx="15" cy="11" r="1.6" fill="currentColor"/><path d="M10 20v-2M14 20v-2M11.3 14.5h1.4"/></svg>';
const gaDead=c=>!!c&&c.statut==='mort';
/* ---------- Enseignement : réduction de 1 ou 2 XP (compétences utiles et futiles, spécialités, sorts) ---------- */
const ENS_KINDS=new Set(['comp','fut','spec']);
const ensSeg=(v,act)=>`<div class="field"><span class="flab">Enseignement</span><div class="seg ux2seg" role="group" aria-label="Enseignement">${[[0,'Aucun'],[1,'−1 XP'],[2,'−2 XP']].map(([n,l])=>`<button type="button" data-act="${act}" data-v="${n}" aria-pressed="${(+v||0)===n}">${l}</button>`).join('')}</div></div>`;
