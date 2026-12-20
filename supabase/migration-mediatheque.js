/* Migration « Médiathèque » (20/12/2026) — phase 1, à coller dans la console de l'appli en ligne (compte MJ), jamais chargé par l'appli.
   Entrées (relevées par SQL, sans egress notable) :
     G    = groupes d'ids de la table images au contenu identique : select string_agg(id, ',' order by id) from public.images group by md5(data::text)
     TH   = vignettes sans grande image : ids de docs/portraits absents de images (hors im-…)
     ORPH = grandes images orphelines, non reprises
   Pour chaque groupe : lecture de la grande image, recompression (mdEncode, WebP), écriture images/<im-id> + media/<im-id> avec tous les emplacements du groupe.
   Les anciennes grandes images (ids d'emplacement) ne sont PAS supprimées : la phase 2 (SQL, après recette) les retire puis fait vacuum full public.images.
   Option th : recompresse aussi les vignettes des emplacements (même taille, même cadrage) quand le WebP est plus léger. */
async function mdMigrate(G,TH,ORPH,opt){opt=opt||{};const raw=(DB.img&&DB.img.raw)||MD_RAW;if(!raw)throw new Error('médiathèque absente');
  const rep={groupes:G.length,faits:0,deja:0,err:[],avant:0,apres:0,vSeules:0,vRecomp:0,vAvant:0,vApres:0};
  const load=src=>new Promise((ok,ko)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=()=>ko(new Error('image illisible'));im.src=src;});
  const sorte=ids=>ids.some(k=>/^ill-fiche-/.test(k)&&(S.fiches[k.slice(10)]||{}).genre==='carte')?'carte':ids.some(k=>/^ill-rg-/.test(k))?'rg':'big';
  const ORP=new Set(ORPH||[]),M={...(S.media||{})};
  const put=async(id,doc)=>{await DB.doc('media/'+id).set(doc);M[id]=doc;};
  for(const grp of G){const ids=grp.filter(k=>!ORP.has(k)&&!/^im-/.test(k));if(!ids.length)continue;if(ids.every(k=>MEDIA_OF[k])){rep.deja++;continue;}
    try{const d=await raw.get(grp[0]);if(!d||typeof d!=='string'){rep.err.push(grp[0]+' : vide');continue;}
      const im=await load(d),e=mdEncode(im,sorte(ids)),best=e.data.length<d.length,data=best?e.data:d;
      const id=mdNewId();await raw.set(id,data);
      await put(id,{use:Object.fromEntries(ids.map(k=>[k,1])),nom:mdDefName(ids[0])||'',cat0:mdSlot(ids[0]).cat,cree:new Date().toISOString(),par:'',
        w:best?e.w:im.naturalWidth,h:best?e.h:im.naturalHeight,ko:mdKo(data),fmt:mdFmt(data),mig:1});
      ids.forEach(k=>{MEDIA_OF[k]=id;delete FI_BIG[k];});rep.avant+=d.length;rep.apres+=data.length;rep.faits++;
      if(opt.log&&rep.faits%25===0)console.log('médiathèque : '+rep.faits+' / '+G.length);}
    catch(x){rep.err.push(grp[0]+' : '+(x&&x.message||x));}}
  for(const k of TH||[]){if(MEDIA_OF[k]||/^im-/.test(k))continue;const t=(S.ptr||{})[k];if(!t)continue;
    try{const im=await load(t),id=mdNewId();await raw.set(id,t);
      await put(id,{use:{[k]:1},nom:mdDefName(k)||'',cat0:mdSlot(k).cat,cree:new Date().toISOString(),par:'',w:im.naturalWidth,h:im.naturalHeight,ko:mdKo(t),fmt:mdFmt(t),mig:1});
      MEDIA_OF[k]=id;rep.vSeules++;}catch(x){rep.err.push(k+' : '+(x&&x.message||x));}}
  S.media=M;mdIndex();
  if(opt.th){const P={...(S.ptr||{})};for(const [k,v] of Object.entries(P)){if(!v||/^data:image\/webp/.test(v))continue;
      try{const im=await load(v),cv=document.createElement('canvas');cv.width=im.naturalWidth;cv.height=im.naturalHeight;const cx=cv.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,cv.width,cv.height);cx.drawImage(im,0,0);
        const n=cv.toDataURL(mdMime(),.78);rep.vAvant+=v.length;if(n.length<v.length*.9){await DB.doc('portraits/'+k).set({img:n,t:Date.now()});P[k]=n;rep.vRecomp++;rep.vApres+=n.length;}else rep.vApres+=v.length;}
      catch(x){rep.err.push('vignette '+k+' : '+(x&&x.message||x));}}
    S.ptr=P;S.ptrV=Date.now();await DB.doc('meta/portraits').set({v:S.ptrV});}
  rep.avantMo=+(rep.avant/1048576).toFixed(1);rep.apresMo=+(rep.apres/1048576).toFixed(1);rep.vAvantMo=+(rep.vAvant/1048576).toFixed(1);rep.vApresMo=+(rep.vApres/1048576).toFixed(1);
  render();return rep;}
/* Phase 2 (SQL, après recette et sauvegarde hors base) :
   delete from public.images where id not like 'im-%' and id in (select jsonb_object_keys(data->'use') from public.docs where coll='media');
   vacuum full public.images; */
