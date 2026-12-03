/* Global Casoretto — "Il piano del Casoretto" */
(function(){
'use strict';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const gc=(p,t)=>{ try{ window.goatcounter&&window.goatcounter.count&&window.goatcounter.count({path:p,title:t||p,event:true}); }catch(e){} };

/* old links: /#san-materno -> /san-materno/ */
if(document.body.classList.contains('pg-home')){
  const h=decodeURIComponent(location.hash.slice(1)).replace(/^via-accademia$/,'san-materno');
  if(h && $(`.ov-b[data-id="${h}"]`)) location.replace(h+'/');
}

/* ---------- compare slider ---------- */
$$('.cmp').forEach(el=>{
  const r=$('.cmp__r',el); let on=false, sx=0, sy=0, dragging=false, id=null;
  const set=v=>{ v=Math.max(0,Math.min(100,v)); el.style.setProperty('--x',v+'%'); r.value=Math.round(v); };
  const at=e=>{ const b=el.getBoundingClientRect(); return (e.clientX-b.left)/b.width*100; };
  el.addEventListener('pointerdown',e=>{ if(e.button>0) return; on=true; dragging=e.pointerType==='mouse'; sx=e.clientX; sy=e.clientY; id=e.pointerId;
    if(dragging){ el.setPointerCapture(id); set(at(e)); } });
  el.addEventListener('pointermove',e=>{ if(!on||e.pointerId!==id) return;
    if(!dragging){ const dx=Math.abs(e.clientX-sx), dy=Math.abs(e.clientY-sy); if(dx<6&&dy<6) return; if(dy>dx){ on=false; return; } dragging=true; try{el.setPointerCapture(id);}catch(_){} }
    set(at(e)); e.preventDefault(); });
  const end=e=>{ if(on&&!dragging&&e.type==='pointerup'&&Math.abs(e.clientX-sx)<6&&Math.abs(e.clientY-sy)<6) set(at(e)); if(dragging) gc('confronto/'+(document.body.dataset.id||'home')); on=false; dragging=false; };
  el.addEventListener('pointerup',end); el.addEventListener('pointercancel',()=>{ on=false; dragging=false; });
  r.addEventListener('input',()=>set(+r.value));
  el.addEventListener('keydown',e=>{ if(e.target!==r) return; });
});

/* ---------- overview: systems and hover ---------- */
const ov=$('.ov--home');
if(ov){
  const chips=$$('.sys__b'), texts=$$('.sys__d p');
  const show=s=>{ chips.forEach(c=>c.setAttribute('aria-pressed',String(c.dataset.sys===s)));
    texts.forEach(t=>t.hidden=t.dataset.sys!==s);
    $$('.ov-z',ov).forEach(z=>{ z.classList.toggle('is-on',!!s&&z.dataset.sys===s); z.classList.toggle('is-off',!!s&&z.dataset.sys!==s); });
    $$('.ov-b,.legend a').forEach(b=>b.classList.toggle('is-off',!!s&&b.dataset.sys!==s));
    if(s) gc('sistema/'+s); };
  chips.forEach(c=>c.addEventListener('click',()=>show(c.dataset.sys)));
  const hl=(id,on)=>{ $$(`.ov-z[data-id="${id}"]`,ov).forEach(z=>z.classList.toggle('is-on',on||(!!$('.sys__b[aria-pressed="true"]').dataset.sys&&z.dataset.sys===$('.sys__b[aria-pressed="true"]').dataset.sys)));
    $$(`.ov-b[data-id="${id}"]`,ov).forEach(b=>b.classList.toggle('is-hl',on)); };
  $$('.ov-b,.legend a').forEach(a=>{ a.addEventListener('pointerenter',()=>hl(a.dataset.id,true)); a.addEventListener('pointerleave',()=>hl(a.dataset.id,false));
    a.addEventListener('focus',()=>hl(a.dataset.id,true)); a.addEventListener('blur',()=>hl(a.dataset.id,false)); });
}
/* locator on intervention pages */
const cur=document.body.dataset.id;
if(cur) $$(`.ov--loc .ov-z[data-id="${cur}"]`).forEach(z=>z.classList.add('is-cur'));

/* ---------- plan markers <-> list ---------- */
const plan=$('.plan'), zi=$('.zi');
if(plan){
  const items=$$('.items li'), pms=$$('.pm',plan);
  const located=new Set(pms.map(b=>b.dataset.k));
  items.forEach(li=>{ if(located.has(li.dataset.k)) li.dataset.loc=''; });
  const inView=el=>{ const b=el.getBoundingClientRect(), top=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--top'))||56; return b.top>=top+40&&b.bottom<=innerHeight; };
  const pick=(k,from)=>{ pms.forEach(b=>b.classList.toggle('is-on',b.dataset.k===k)); items.forEach(li=>li.classList.toggle('is-on',li.dataset.k===k));
    const li=items.find(x=>x.dataset.k===k);
    if(zi&&li) zi.innerHTML=`<h3><span class="n">${+k+1}</span>${li.querySelector('h3').innerHTML}</h3><p>${li.querySelector('p').innerHTML}</p>`;
    if(from==='list'){ const b=pms.find(x=>x.dataset.k===k); if(b&&!inView(b)) plan.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'center'}); }
    if(from==='plan'&&matchMedia('(min-width:1000px)').matches&&li&&!inView(li)) li.scrollIntoView({behavior:'smooth',block:'nearest'}); };
  pms.forEach(b=>b.addEventListener('click',e=>{ e.stopPropagation(); pick(b.dataset.k,'plan'); }));
  items.forEach(li=>{ if(li.dataset.loc!==undefined) li.addEventListener('click',()=>pick(li.dataset.k,'list')); });
  $('.plan__z',plan).addEventListener('click',()=>openZoom(plan.dataset.full,plan));
}
$$('.fig__img').forEach(b=>b.addEventListener('click',()=>openZoom(b.dataset.full)));

/* ---------- zoom viewer (pinch, drag, wheel, double tap) ---------- */
const zv=$('#zv');
let Z=null;
function openZoom(src,planEl){
  if(!zv) return; const vp=$('.zv__vp',zv), inn=$('.zv__in',zv);
  inn.innerHTML=''; const img=new Image(); img.alt=''; img.src=src; inn.appendChild(img);
  if(planEl){ const svg=$('svg',planEl).cloneNode(true); svg.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none'; inn.appendChild(svg);
    $$('.pm',planEl).forEach(b=>{ const c=b.cloneNode(true); c.addEventListener('click',()=>{ $$('.pm',inn).forEach(x=>x.classList.toggle('is-on',x===c)); const li=$(`.items li[data-k="${c.dataset.k}"]`); $('.zv__hint',zv).textContent=li?`${+c.dataset.k+1}. ${li.querySelector('h3').textContent}`:''; }); inn.appendChild(c); }); }
  $('.zv__hint',zv).textContent='Due dita o rotellina per ingrandire';
  zv.showModal(); history.pushState({zv:1},'');
  const fit=()=>{ const W=vp.clientWidth, H=vp.clientHeight, iw=img.naturalWidth||1000, ih=img.naturalHeight||700;
    const s=Math.min(W/iw,H/ih); Z={s, min:s, max:Math.max(s*6,1.5), x:(W-iw*s)/2, y:(H-ih*s)/2, iw, ih}; inn.style.width=iw+'px'; apply(); };
  if(img.complete&&img.naturalWidth) fit(); else img.onload=fit;
  gc('zoom/'+(cur||'home'));
}
function apply(){ const inn=$('.zv__in',zv), vp=$('.zv__vp',zv); if(!Z) return;
  const W=vp.clientWidth, H=vp.clientHeight, w=Z.iw*Z.s, h=Z.ih*Z.s;
  Z.x = w<=W ? (W-w)/2 : Math.min(0,Math.max(W-w,Z.x)); Z.y = h<=H ? (H-h)/2 : Math.min(0,Math.max(H-h,Z.y));
  inn.style.transform=`translate(${Z.x}px,${Z.y}px) scale(${Z.s})`;
  $$('.pm',inn).forEach(b=>b.style.transform=`translate(-50%,-50%) scale(${1/Z.s})`); }
function zoomAt(f,cx,cy){ if(!Z) return; const ns=Math.max(Z.min,Math.min(Z.max,Z.s*f)); const k=ns/Z.s; Z.x=cx-(cx-Z.x)*k; Z.y=cy-(cy-Z.y)*k; Z.s=ns; apply(); }
if(zv){
  const vp=$('.zv__vp',zv), pts=new Map(); let last=null, lastTap=0, pinch=null;
  const rel=e=>{ const b=vp.getBoundingClientRect(); return [e.clientX-b.left,e.clientY-b.top]; };
  const cap=id=>{ try{ vp.setPointerCapture(id); }catch(_){} };
  vp.addEventListener('pointerdown',e=>{ pts.set(e.pointerId,rel(e)); if(pts.size===2) [...pts.keys()].forEach(cap);
    if(pts.size===1){ last=rel(e); const now=Date.now(); if(now-lastTap<300){ const [x,y]=rel(e); zoomAt(Z&&Z.s>Z.min*1.5?Z.min/Z.s:2.5,x,y); lastTap=0; } else lastTap=now; }
    if(pts.size===2){ const [a,b]=[...pts.values()]; pinch={d:Math.hypot(a[0]-b[0],a[1]-b[1]),c:[(a[0]+b[0])/2,(a[1]+b[1])/2]}; } });
  vp.addEventListener('pointermove',e=>{ if(!pts.has(e.pointerId)||!Z) return; const p=rel(e); pts.set(e.pointerId,p);
    if(pts.size===2&&pinch){ const [a,b]=[...pts.values()], d=Math.hypot(a[0]-b[0],a[1]-b[1]), c=[(a[0]+b[0])/2,(a[1]+b[1])/2];
      Z.x+=c[0]-pinch.c[0]; Z.y+=c[1]-pinch.c[1]; zoomAt(d/pinch.d,c[0],c[1]); pinch={d,c}; }
    else if(pts.size===1&&last){ if(!vp.hasPointerCapture(e.pointerId)){ if(Math.hypot(p[0]-last[0],p[1]-last[1])<4) return; cap(e.pointerId); } Z.x+=p[0]-last[0]; Z.y+=p[1]-last[1]; last=p; apply(); } });
  const up=e=>{ pts.delete(e.pointerId); if(pts.size<2) pinch=null; if(pts.size===1) last=[...pts.values()][0]; if(!pts.size) last=null; };
  vp.addEventListener('pointerup',up); vp.addEventListener('pointercancel',up);
  vp.addEventListener('wheel',e=>{ e.preventDefault(); const [x,y]=rel(e); zoomAt(Math.exp(-e.deltaY*(e.ctrlKey?0.01:0.0025)),x,y); },{passive:false});
  addEventListener('resize',()=>{ if(zv.open&&Z) apply(); });
  const close=()=>{ if(zv.open){ zv.close(); } };
  $('.zv__x',zv).addEventListener('click',()=>{ if(history.state&&history.state.zv) history.back(); else close(); });
  zv.addEventListener('cancel',e=>{ e.preventDefault(); if(history.state&&history.state.zv) history.back(); else close(); });
  addEventListener('popstate',()=>close());
}

/* ---------- share ---------- */
const toast=(t)=>{ const el=$('.toast'); if(!el) return; el.textContent=t; el.classList.add('is-on'); clearTimeout(toast.t); toast.t=setTimeout(()=>el.classList.remove('is-on'),2200); };
$$('[data-share]').forEach(b=>b.addEventListener('click',async()=>{
  const url=($('link[rel=canonical]')||{}).href||location.href, title=document.title;
  gc('condividi/'+(cur||'home'));
  if(navigator.share){ try{ await navigator.share({title,url}); }catch(e){} return; }
  try{ await navigator.clipboard.writeText(url); toast('Link copiato'); }catch(e){ prompt('Copia il link',url); }
}));

/* keep the current chip in view in the switcher */
const sc=$('.sw a[aria-current]'); if(sc){ const sw=sc.closest('.sw'); sw.scrollLeft=sc.offsetLeft-sw.clientWidth/2+sc.clientWidth/2; }
})();
