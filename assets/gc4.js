/* Global Casoretto — one map, the same everywhere.
   Rules: names = interventions, numbers = points inside one intervention.
   Phone: one finger scrolls the page, two fingers move the map; "schermo intero" frees the map. */
(function(){
'use strict';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const gc=(p)=>{ try{ window.goatcounter&&window.goatcounter.count&&window.goatcounter.count({path:p,title:p,event:true}); }catch(e){} };
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const desk=matchMedia('(min-width:1000px)');
const cur=document.body.dataset.id||null;

/* old links: /#san-materno -> /san-materno/ */
if(document.body.classList.contains('pg-home')){
  const h=decodeURIComponent(location.hash.slice(1)).replace(/^via-accademia$/,'san-materno');
  if(h&&/^[a-z-]+$/.test(h)&&$(`.row[data-id="${h}"]`)) location.replace(h+'/');
}

/* ---------- share ---------- */
const toast=t=>{ const el=$('.toast'); if(!el) return; el.textContent=t; el.classList.add('is-on'); clearTimeout(toast.t); toast.t=setTimeout(()=>el.classList.remove('is-on'),2200); };
$$('[data-share]').forEach(b=>b.addEventListener('click',async()=>{
  const url=($('link[rel=canonical]')||{}).href||location.href; gc('condividi/'+(cur||'home'));
  if(navigator.share){ try{ await navigator.share({title:document.title,url}); }catch(e){} return; }
  try{ await navigator.clipboard.writeText(url); toast('Link copiato'); }catch(e){ prompt('Copia il link',url); } }));
const sc=$('.sw a[aria-current]'); if(sc){ const sw=sc.closest('.sw'); sw.scrollLeft=sc.offsetLeft-sw.clientWidth/2+sc.clientWidth/2; }

/* ---------- image viewer (pinch, drag, wheel, double tap) ---------- */
const zv=$('#zv'); let Z=null;
function openZoom(src){ if(!zv) return; const vp=$('.zv__vp',zv), inn=$('.zv__in',zv);
  inn.innerHTML=''; const img=new Image(); img.alt=''; img.src=src; inn.appendChild(img);
  zv.showModal(); history.pushState({zv:1},'');
  const fit=()=>{ const W=vp.clientWidth,H=vp.clientHeight,iw=img.naturalWidth||1000,ih=img.naturalHeight||700, s=Math.min(W/iw,H/ih);
    Z={s,min:s,max:Math.max(s*6,1.5),x:(W-iw*s)/2,y:(H-ih*s)/2,iw,ih}; inn.style.width=iw+'px'; apply(); };
  if(img.complete&&img.naturalWidth) fit(); else img.onload=fit; gc('immagine/'+(cur||'home')); }
function apply(){ if(!Z) return; const vp=$('.zv__vp',zv), inn=$('.zv__in',zv), W=vp.clientWidth,H=vp.clientHeight,w=Z.iw*Z.s,h=Z.ih*Z.s;
  Z.x=w<=W?(W-w)/2:Math.min(0,Math.max(W-w,Z.x)); Z.y=h<=H?(H-h)/2:Math.min(0,Math.max(H-h,Z.y)); inn.style.transform=`translate(${Z.x}px,${Z.y}px) scale(${Z.s})`; }
function zoomAt(f,cx,cy){ if(!Z) return; const ns=Math.max(Z.min,Math.min(Z.max,Z.s*f)), k=ns/Z.s; Z.x=cx-(cx-Z.x)*k; Z.y=cy-(cy-Z.y)*k; Z.s=ns; apply(); }
if(zv){ const vp=$('.zv__vp',zv), pts=new Map(); let last=null,lastTap=0,pinch=null;
  const rel=e=>{ const b=vp.getBoundingClientRect(); return [e.clientX-b.left,e.clientY-b.top]; };
  const cap=id=>{ try{ vp.setPointerCapture(id); }catch(_){} };
  vp.addEventListener('pointerdown',e=>{ pts.set(e.pointerId,rel(e)); if(pts.size===2){ [...pts.keys()].forEach(cap); const [a,b]=[...pts.values()]; pinch={d:Math.hypot(a[0]-b[0],a[1]-b[1]),c:[(a[0]+b[0])/2,(a[1]+b[1])/2]}; }
    if(pts.size===1){ last=rel(e); const now=Date.now(); if(now-lastTap<300&&Z){ zoomAt(Z.s>Z.min*1.5?Z.min/Z.s:2.5,last[0],last[1]); lastTap=0; } else lastTap=now; } });
  vp.addEventListener('pointermove',e=>{ if(!pts.has(e.pointerId)||!Z) return; const p=rel(e); pts.set(e.pointerId,p);
    if(pts.size===2&&pinch){ const [a,b]=[...pts.values()], d=Math.hypot(a[0]-b[0],a[1]-b[1]), c=[(a[0]+b[0])/2,(a[1]+b[1])/2]; Z.x+=c[0]-pinch.c[0]; Z.y+=c[1]-pinch.c[1]; zoomAt(d/pinch.d,c[0],c[1]); pinch={d,c}; }
    else if(pts.size===1&&last){ if(!vp.hasPointerCapture(e.pointerId)){ if(Math.hypot(p[0]-last[0],p[1]-last[1])<4) return; cap(e.pointerId); } Z.x+=p[0]-last[0]; Z.y+=p[1]-last[1]; last=p; apply(); } });
  const up=e=>{ pts.delete(e.pointerId); if(pts.size<2) pinch=null; if(pts.size===1) last=[...pts.values()][0]; if(!pts.size) last=null; };
  vp.addEventListener('pointerup',up); vp.addEventListener('pointercancel',up);
  vp.addEventListener('wheel',e=>{ e.preventDefault(); const [x,y]=rel(e); zoomAt(Math.exp(-e.deltaY*(e.ctrlKey?0.01:0.0025)),x,y); },{passive:false});
  addEventListener('resize',()=>{ if(zv.open) apply(); });
  const back=()=>{ if(history.state&&history.state.zv) history.back(); else zv.close(); };
  $('.zv__x',zv).addEventListener('click',back); zv.addEventListener('cancel',e=>{ e.preventDefault(); back(); });
  addEventListener('popstate',()=>{ if(zv.open) zv.close(); }); }
document.addEventListener('click',e=>{ const b=e.target.closest('.fig__img'); if(b){ e.stopPropagation(); openZoom(b.dataset.full); } },true);

/* ---------- street names: written along the streets, only where they fit and nothing else is there ---------- */
const VIE=(window.GC_DATA||{}).vie, mctx=document.createElement('canvas').getContext('2d'), NF=[['700',12],['700',11.5],['400',11],['700',12.5]], NW={};
const nfont=c=>`${NF[c][0]} ${NF[c][1]}px "Cami01 Text", system-ui, sans-serif`;
const nwidth=i=>{ if(!(i in NW)){ mctx.font=nfont(VIE.c[i]); NW[i]=mctx.measureText(VIE.n[i]).width; } return NW[i]; };
// W,H: the frame; px: map units -> pixels; k: pixels per unit; obs: rectangles to avoid; from: smallest scale at which each kind of street is named
function pickNames({W,H,px,k,obs,from,skip,keep}){ const out=[], taken=obs.slice(), cx=W/2, cy=H/2, cand=[];
  for(const a of VIE.a){ const i=a[0], c=VIE.c[i]; if(k<from[c]||(skip&&skip.has(VIE.n[i]))) continue; const w=nwidth(i); if(2*a[4]*k<w+8) continue;
    const q=px(a[1],a[2]), r=a[3]*Math.PI/180, ux=Math.cos(r), uy=Math.sin(r), hw=w/2+3; if(q.x-Math.abs(ux)*hw<6||q.x+Math.abs(ux)*hw>W-6||q.y-Math.abs(uy)*hw-6<4||q.y+Math.abs(uy)*hw+6>H-4) continue;
    const id=a.join(); cand.push({id,i,a,w,x:q.x,y:q.y,ux,uy,c,s:(keep&&keep.has(id)?-1e6:0)+(c===3?0:c)*900+Math.hypot(q.x-cx,q.y-cy)}); }
  cand.sort((a,b)=>a.s-b.s);
  for(const m of cand){ if(out.some(o=>o.i===m.i&&Math.hypot(o.x-m.x,o.y-m.y)<Math.max(420,m.w*3))) continue;
    const n=Math.max(2,Math.ceil(m.w/9)), pts=[]; for(let j=0;j<=n;j++){ const t=(j/n-.5)*m.w; pts.push([m.x+m.ux*t,m.y+m.uy*t]); }
    if(pts.some(p=>taken.some(r=>p[0]>r.x-8&&p[0]<r.r+8&&p[1]>r.y-8&&p[1]<r.b+8))) continue;
    out.push(m); pts.forEach(p=>taken.push({x:p[0]-4,y:p[1]-4,r:p[0]+4,b:p[1]+4})); }
  return out; }
function drawName(g,m,x,y,al){ g.save(); g.globalAlpha=al; g.translate(x,y); g.rotate(m.a[3]*Math.PI/180); g.font=nfont(m.c); g.textAlign='center'; g.textBaseline='middle'; g.lineJoin='round';
  g.lineWidth=4; g.strokeStyle='rgba(255,255,255,.92)'; g.strokeText(VIE.n[m.i],0,.5); g.fillStyle=m.c===2?'#3355f0':'#1c44ff'; g.fillText(VIE.n[m.i],0,.5); g.restore(); }
const sizeCanvas=(cv,W,H)=>{ const d=Math.min(3,devicePixelRatio||1); if(cv.width!==Math.round(W*d)||cv.height!==Math.round(H*d)){ cv.width=Math.round(W*d); cv.height=Math.round(H*d); } const g=cv.getContext('2d'); g.setTransform(d,0,0,d,0,0); g.clearRect(0,0,W,H); return g; };
const fontsIn=document.fonts?Promise.all([document.fonts.load('700 12px "Cami01 Text"'),document.fonts.load('400 12px "Cami01 Text"')]).catch(()=>{}):Promise.resolve();

/* ---------- home: today / project, one image over the other ---------- */
{ const box=$('.cmp__box'); if(box){ const a=$('.cmp__a',box), b=$('.cmp__b',box), r=$('.cmp__r',box), go=$('.cmp__go a'), tabs=$$('.cmp__tabs button');
  const set=v=>{ v=Math.max(0,Math.min(100,v)); box.style.setProperty('--x',v+'%'); r.value=Math.round(v); $('.cmp__l--b',box).style.opacity=v<14?0:1; $('.cmp__l--a',box).style.opacity=v>84?0:1; };
  r.addEventListener('input',()=>set(+r.value));
  const at=e=>{ const q=box.getBoundingClientRect(); return (e.clientX-q.left)/q.width*100; };
  let on=false, s=null;
  box.addEventListener('pointerdown',e=>{ s=[e.clientX,e.clientY]; if(e.pointerType==='mouse'){ on=true; box.setPointerCapture(e.pointerId); set(at(e)); } });
  box.addEventListener('pointermove',e=>{ if(!s) return; if(!on&&Math.abs(e.clientX-s[0])>6){ on=true; try{ box.setPointerCapture(e.pointerId); }catch(_){} } if(on) set(at(e)); });
  const end=e=>{ if(s&&!on&&e.type==='pointerup') set(at(e)); if(on) gc('confronto/'+(box.dataset.id||'piazza-durante')); on=false; s=null; };
  box.addEventListener('pointerup',end); box.addEventListener('pointercancel',end);
  const cv=$('.cmp__v',box), names=()=>{ if(!VIE||!cv) return; const W=box.clientWidth, H=box.clientHeight; if(!W) return; const t=tabs.find(x=>x.getAttribute('aria-pressed')==='true'), w=t.dataset.w.split(',').map(Number);
    const s=Math.max(W/1600,H/1067), k=s*1600/w[2], q=box.getBoundingClientRect(), g=sizeCanvas(cv,W,H);
    const obs=$$('.cmp__l',box).map(e=>{ const r=e.getBoundingClientRect(); return {x:r.left-q.left,y:r.top-q.top,r:r.right-q.left,b:r.bottom-q.top}; });
    obs.push({x:W/2-6,y:0,r:W/2+6,b:H},{x:W/2-26,y:H/2-26,r:W/2+26,b:H/2+26});   // the handle starts in the middle
    pickNames({W,H,px:(x,y)=>({x:W/2+(x-w[0])*k,y:H/2+(y-w[1])*k}),k,obs,from:[0,0,0,0],skip:new Set(/^p|^l/i.test(t.textContent)?[t.textContent]:[])}).forEach(m=>drawName(g,m,m.x,m.y,1)); };
  fontsIn.then(names); if(window.ResizeObserver) new ResizeObserver(()=>names()).observe(box);
  tabs.forEach(t=>t.addEventListener('click',()=>{ const id=t.dataset.id, nm=t.textContent; box.dataset.id=id; tabs.forEach(x=>x.setAttribute('aria-pressed',String(x===t)));
    a.src=box.dataset.root+id+'-progetto.webp'; b.src=box.dataset.root+id+'-oggi.webp'; a.alt=nm+' nel progetto'; b.alt=nm+' oggi'; set(50); names();
    go.href=id+'/'; go.firstChild.textContent='Vedi '+nm.charAt(0).toLowerCase()+nm.slice(1)+' '; t.scrollIntoView({block:'nearest',inline:'center',behavior:reduce?'auto':'smooth'}); })); } }

/* ---------- list of points (works without the map too) ---------- */
const items=$$('.items li'), zi=$('.zi');
let pickOnMap=null;
function pick(k,from){ k=String(k);
  items.forEach(li=>li.classList.toggle('is-on',li.dataset.k===k));
  const li=items.find(x=>x.dataset.k===k);
  if(zi){ const im=li&&li.querySelector('.items__im'), tg=li&&li.querySelector('.itag'); zi.innerHTML=li?`<h3><span class="n">${+k+1}</span>${li.querySelector('h3').innerHTML}</h3>${tg?tg.outerHTML:''}<p>${li.querySelector('p:not(.itag)').innerHTML}</p>${im?im.outerHTML:''}`:''; }
  if(pickOnMap) pickOnMap(k,from);
  if(from==='map'&&desk.matches&&li){ const b=li.getBoundingClientRect(); if(b.top<80||b.bottom>innerHeight) li.scrollIntoView({behavior:reduce?'auto':'smooth',block:'center'}); }
  if(from==='list'&&!desk.matches){ const m=$('.mp'); if(m){ const b=m.getBoundingClientRect(); if(b.top<0||b.bottom>innerHeight) m.scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'}); } } }
items.forEach(li=>{ if(li.dataset.loc!==undefined) li.addEventListener('click',e=>{ if(e.target.closest('a')) return; pick(li.dataset.k,'list'); }); });

/* ================= the map ================= */
const el=$('.mp');
function boot(){ if(!el||!window.maplibregl||!window.GC_DATA) return;
const ML=window.maplibregl, D=window.GC_DATA, VIEW=window.GC_VIEW||{}, ROOT=el.dataset.root||'', TQ=el.dataset.tv?'?v='+el.dataset.tv:'';
const [X0,Y0,X1,Y1]=D.extent, K=12, OX=2048, OY=2048, Q=2**K;
const toLL=(x,y)=>new ML.MercatorCoordinate((OX+(x-X0)/2048)/Q,(OY+(y-Y0)/2048)/Q).toLngLat();
const toU=ll=>{ const m=ML.MercatorCoordinate.fromLngLat(ll); return [X0+(m.x*Q-OX)*2048,Y0+(m.y*Q-OY)*2048]; };
const LLB=b=>{ const a=toLL(b[0],b[3]), c=toLL(b[2],b[1]); return [[a.lng,a.lat],[c.lng,c.lat]]; };
const grow=(b,f,m=0)=>{ const w=b[2]-b[0], h=b[3]-b[1]; return [b[0]-w*f-m,b[1]-h*f-m,b[2]+w*f+m,b[3]+h*f+m]; };

/* tiles: the existing pyramid, every tile opaque */
const TS=devicePixelRatio>=1.5?128:256;
const idx={}; for(const k of ['oggi','domani']){ idx[k]={}; for(const z in D.tiles[k]) idx[k][z]=new Set(D.tiles[k][z]); }
const SOLID=(()=>{ const c=document.createElement('canvas'); c.width=c.height=256; const g=c.getContext('2d'); g.fillStyle='#eef1ff'; g.fillRect(0,0,256,256);
  const b=atob(c.toDataURL('image/png').split(',')[1]); const u=new Uint8Array(b.length); for(let i=0;i<b.length;i++) u[i]=b.charCodeAt(i); return u.buffer; })();
const inExt=(z,x,y)=>{ const u=32*2**(6-z); return x>=0&&y>=0&&x<Math.ceil((X1-X0)/u)&&y<Math.ceil((Y1-Y0)/u); };
const has=(f,z,x,y)=>{ if(!inExt(z,x,y)) return false; if(f==='oggi'&&z<=5) return true; const s=idx[f][z]; return !!(s&&s.has(x+'_'+y)); };
const bmp=new Map();
async function bitmap(z,x,y,signal){ const k=z+'/'+x+'/'+y; if(bmp.has(k)) return bmp.get(k);
  const pr=(async()=>{ if(has('oggi',z,x,y)){ const r=await fetch(`${ROOT}tiles/oggi/${z}/${x}/${y}.webp${TQ}`,{signal}); if(!r.ok) return null; return await createImageBitmap(await r.blob()); }
    if(z<=0) return null; const par=await bitmap(z-1,x>>1,y>>1,signal); if(!par) return null;
    const h=par.width/2, cv=new OffscreenCanvas(256,256), c=cv.getContext('2d'); c.drawImage(par,(x&1)*h,(y&1)*h,h,h,0,0,256,256); return cv.transferToImageBitmap(); })();
  bmp.set(k,pr); if(bmp.size>400) bmp.delete(bmp.keys().next().value); pr.catch(()=>bmp.delete(k)); return pr; }
async function oggiTile(z,x,y,signal){
  if(z<=5){ if(!inExt(z,x,y)) return SOLID.slice(0); const r=await fetch(`${ROOT}tiles/oggi/${z}/${x}/${y}.webp${TQ}`,{signal}); return r.ok?await r.arrayBuffer():SOLID.slice(0); }
  if(has('oggi',z,x,y)){ const r=await fetch(`${ROOT}tiles/oggi/${z}/${x}/${y}.webp${TQ}`,{signal}); if(r.ok) return await r.arrayBuffer(); }
  if(typeof OffscreenCanvas==='undefined') return SOLID.slice(0);
  const b=await bitmap(z,x,y,signal); if(!b) return SOLID.slice(0);
  const cv=new OffscreenCanvas(256,256); cv.getContext('2d').drawImage(b,0,0,256,256); return await (await cv.convertToBlob({type:'image/jpeg',quality:0.92})).arrayBuffer(); }
ML.addProtocol('gcz',async(params,ab)=>{ const m=params.url.match(/^gcz:\/\/(\w+)\/(\d+)\/(\d+)\/(\d+)/); if(!m) return {data:SOLID.slice(0)};
  const s=m[1], z=+m[2]-K, n=2**z, x=+m[3]-OX*n, y=+m[4]-OY*n, signal=ab&&ab.signal; if(z<0||x<0||y<0||z>6||x>=n*2||y>=n*2) return {data:SOLID.slice(0)};
  try{ if(s==='domani'&&has('domani',z,x,y)){ const r=await fetch(`${ROOT}tiles/domani/${z}/${x}/${y}.webp${TQ}`,{signal}); if(r.ok) return {data:await r.arrayBuffer()}; }
    return {data:await oggiTile(z,x,y,signal)}; }
  catch(e){ if(e&&e.name==='AbortError') throw e; return {data:SOLID.slice(0)}; } });

/* places. On the general map the areas do not overlap (hom); on its own page each one is drawn whole (dom) */
const P=D.places, byId={}; P.forEach(p=>{ byId[p.id]=p; p.parts=!cur&&p.hom?p.hom:Array.isArray(p.dom[0][0])?p.dom:[p.dom];
  p.area=p.parts.reduce((a,r)=>{ let s=0; for(let k=0;k<r.length;k++){ const u=r[k], v=r[(k+1)%r.length]; s+=u[0]*v[1]-v[0]*u[1]; } return a+Math.abs(s/2); },0);
  let b=[1e9,1e9,-1e9,-1e9]; p.parts.forEach(r=>r.forEach(q=>{ b=[Math.min(b[0],q[0]),Math.min(b[1],q[1]),Math.max(b[2],q[0]),Math.max(b[3],q[1])]; })); p.bb=b; });
const ring=r=>{ const o=r.map(q=>{ const l=toLL(q[0],q[1]); return [l.lng,l.lat]; }); const a=o[0], b=o[o.length-1]; if(a[0]!==b[0]||a[1]!==b[1]) o.push(a); return o; };
const feat=(p,i)=>({type:'Feature',id:i,properties:{id:p.id},geometry:p.parts.length>1?{type:'MultiPolygon',coordinates:p.parts.map(r=>[ring(r)])}:{type:'Polygon',coordinates:[ring(p.parts[0])]}});
// casoretto first, so piazza San Materno is drawn above it
const drawOrder=[...P].sort((a,b)=>(a.id==='via-casoretto'?-1:0)-(b.id==='via-casoretto'?-1:0));

const zone=cur&&byId[cur];
// a long, flat street gets a lower map on the phone, so it fills the frame instead of floating in empty space
if(zone&&!desk.matches){ const w=zone.bb[2]-zone.bb[0], h=zone.bb[3]-zone.bb[1]; if(w/h>2.5) el.style.height=Math.round(Math.max(300,Math.min(420,el.clientWidth*0.82)))+'px'; }
const minBox=(b,m)=>{ const cx=(b[0]+b[2])/2, cy=(b[1]+b[3])/2, w=Math.max(b[2]-b[0],m)/2, h=Math.max(b[3]-b[1],m)/2; return [cx-w,cy-h,cx+w,cy+h]; };
const fitB=zone?grow(minBox(zone.bb,240),0.06,10):(D.home||[300,-190,2330,1110]);
// room to move: as wide as the zone's longest side in every direction, so a long street is never forced to zoom in
const maxB=zone?(()=>{ const b=zone.bb, side=Math.max(b[2]-b[0],b[3]-b[1],400), cx=(b[0]+b[2])/2, cy=(b[1]+b[3])/2; return [Math.max(X0,cx-side),Math.max(Y0,cy-side),Math.min(X1,cx+side),Math.min(Y1,cy+side)]; })():[X0,Y0,X1,Y1];
const style={version:8,sources:{
    oggi:{type:'raster',tiles:['gcz://oggi/{z}/{x}/{y}'],tileSize:TS,minzoom:K,maxzoom:K+6},
    domani:{type:'raster',tiles:['gcz://domani/{z}/{x}/{y}'],tileSize:TS,minzoom:K,maxzoom:K+6},
    oggiB:{type:'raster',tiles:['gcz://oggi/{z}/{x}/{y}'],tileSize:TS,minzoom:K,maxzoom:K+4},
    domaniB:{type:'raster',tiles:['gcz://domani/{z}/{x}/{y}'],tileSize:TS,minzoom:K,maxzoom:K+4}},
  // every state has its own soft layer below: while the sharp tiles arrive one sees the same map, less detailed, never the other one
  layers:[{id:'bg',type:'background',paint:{'background-color':'#eef1ff'}},
    {id:'oggiB',type:'raster',source:'oggiB',minzoom:K+3.4,paint:{'raster-fade-duration':0,'raster-opacity':0,'raster-opacity-transition':{duration:0}}},
    {id:'oggi',type:'raster',source:'oggi',paint:{'raster-fade-duration':100,'raster-opacity':0,'raster-opacity-transition':{duration:0}}},
    {id:'domaniB',type:'raster',source:'domaniB',minzoom:K+3.4,paint:{'raster-fade-duration':0,'raster-opacity':1,'raster-opacity-transition':{duration:300}}},
    {id:'domani',type:'raster',source:'domani',paint:{'raster-fade-duration':100,'raster-opacity':1,'raster-opacity-transition':{duration:300}}}]};
const LOCALE={'CooperativeGesturesHandler.WindowsHelpText':'Usa Ctrl + rotellina per ingrandire la mappa','CooperativeGesturesHandler.MacHelpText':'Usa ⌘ + rotellina per ingrandire la mappa','CooperativeGesturesHandler.MobileHelpText':'Usa due dita per muovere la mappa'};
const map=new ML.Map({container:$('.mp__map',el),style,bounds:LLB(fitB),fitBoundsOptions:{padding:{top:56,bottom:56,left:24,right:24}},maxBounds:LLB(maxB),maxZoom:K+5.6,
  renderWorldCopies:false,attributionControl:false,dragRotate:false,pitchWithRotate:false,touchPitch:false,boxZoom:false,fadeDuration:100,locale:LOCALE,cooperativeGestures:false});
map.touchZoomRotate.disableRotation(); map.keyboard.disableRotation();
const fitZ=map.getZoom(), fitC=map.getCenter(); map.setMinZoom(zone?fitZ-0.6:fitZ);
// home: the whole plan stays still; it can only be moved once zoomed in, and zooming back out puts it back in place
const homeFree=()=>zone||map.getZoom()>fitZ+0.05;
el.dataset.s='domani'; el.classList.add('is-live');
// the map appears in one go, once its tiles are in, instead of square by square
const shown=()=>el.classList.add('is-ready'); map.once('idle',shown); setTimeout(shown,5000);

/* controls */
const I={plus:'<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 4v12M4 10h12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  minus:'<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  frame:'<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 7V3h4M13 3h4v4M17 13v4h-4M7 17H3v-4M7.5 10h5M10 7.5v5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  close:'<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'};
const bt=document.createElement('div'); bt.className='mbtns';
bt.innerHTML=`<button class="mbtn" type="button" data-b="fit" aria-label="${zone?'Inquadra tutto l’intervento':'Inquadra tutto il quartiere'}">${I.frame}</button><button class="mbtn" type="button" data-b="in" aria-label="Ingrandisci">${I.plus}</button><button class="mbtn" type="button" data-b="out" aria-label="Riduci">${I.minus}</button>`;
el.appendChild(bt);
$('[data-b="in"]',bt).onclick=()=>map.zoomIn({duration:250}); $('[data-b="out"]',bt).onclick=()=>map.zoomOut({duration:250});
$('[data-b="fit"]',bt).onclick=()=>map.fitBounds(LLB(fitB),{padding:{top:56,bottom:56,left:24,right:24},duration:reduce?0:500});
// once the map is still, the tiles just outside the frame are fetched too, so a small move finds them ready
if(!(navigator.connection&&navigator.connection.saveData)){ const asked=new Set(); map.on('idle',()=>{ const s=el.dataset.s, z=Math.max(0,Math.min(6,Math.round(map.getZoom()+Math.log2(512/TS))-K)); if(z<4) return;
  const b=map.getBounds(), a=toU(b.getNorthWest()), c=toU(b.getSouthEast()), u=32*2**(6-z), mx=(c[0]-a[0])*.6, my=(c[1]-a[1])*.6; let n=0;
  for(let x=Math.floor((a[0]-mx-X0)/u);x<=(c[0]+mx-X0)/u;x++) for(let y=Math.floor((a[1]-my-Y0)/u);y<=(c[1]+my-Y0)/u;y++){ const f=s==='domani'&&has('domani',z,x,y)?'domani':'oggi', k=f+z+'/'+x+'/'+y; if(n>=40||asked.has(k)||!has(f,z,x,y)) continue;
    asked.add(k); n++; fetch(`${ROOT}tiles/${f}/${z}/${x}/${y}.webp${TQ}`,{priority:'low'}).then(r=>r.arrayBuffer()).catch(()=>asked.delete(k)); } }); }
const seg=$$('.mp__seg button',el);
const setS=s=>{ el.dataset.s=s; seg.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.s===s))); // today is switched on only for the time of the cross-fade or while it is the chosen map
  const op=(ids,v)=>ids.forEach(i=>map.setPaintProperty(i,'raster-opacity',v)); clearTimeout(setS.t); op(['oggi','oggiB'],1); op(['domani','domaniB'],s==='domani'?1:0);
  if(s==='domani') setS.t=setTimeout(()=>op(['oggi','oggiB'],0),420); gc('mappa/'+s); };
seg.forEach(b=>b.addEventListener('click',()=>setS(b.dataset.s)));
const lgb=$('.mp__lgb',el), lg=$('.mp__lg',el);
lgb.addEventListener('click',()=>{ const o=lg.hidden; lg.hidden=!o; lgb.setAttribute('aria-expanded',String(o)); });
// no full screen: one finger moves the map, two fingers zoom; the map stays shorter than the screen, so the page can still be scrolled above and below it
function applyMode(){ const d=desk.matches; homeFree()?map.dragPan.enable():map.dragPan.disable();
  [map.scrollZoom,map.keyboard].forEach(h=>d?h.enable():h.disable());
  map.touchZoomRotate.enable(); map.touchZoomRotate.disableRotation(); map.doubleClickZoom.enable(); map.keyboard.disableRotation();
  el.classList.toggle('is-touch',!d); }
desk.addEventListener('change',applyMode); applyMode();
if(!zone){ map.on('zoom',()=>{ homeFree()?map.dragPan.enable():map.dragPan.disable(); });
  map.on('zoomend',()=>{ if(!homeFree()){ const c=map.getCenter(); if(Math.abs(c.lng-fitC.lng)>1e-7||Math.abs(c.lat-fitC.lat)>1e-7) map.easeTo({center:fitC,zoom:fitZ,duration:reduce?0:250}); } }); }
// on the phone, once the map has reached its top or bottom edge, a vertical swipe goes on scrolling the page
{ let ty=null; const box=map.getCanvasContainer();
  const atEdge=dy=>{ const b=map.getBounds(), m=map.getMaxBounds(); if(!m) return true; const e=(b.getNorth()-b.getSouth())*0.004;
    return dy<0 ? b.getSouth()<=m.getSouth()+e : b.getNorth()>=m.getNorth()-e; };
  box.addEventListener('touchstart',e=>{ ty=(e.touches.length===1&&!desk.matches)?e.touches[0].clientY:null; },{passive:true});
  box.addEventListener('touchmove',e=>{ if(ty===null||e.touches.length!==1){ ty=null; return; } const y=e.touches[0].clientY, dy=y-ty; ty=y;
    if(dy&&atEdge(dy)) window.scrollBy(0,-dy); },{passive:true});
  box.addEventListener('touchend',()=>{ ty=null; },{passive:true}); }

/* zone outlines */
map.on('load',()=>{
  map.addSource('zones',{type:'geojson',data:{type:'FeatureCollection',features:(zone?[zone]:drawOrder).map((p,i)=>feat(p,P.indexOf(p)))}});
  // the areas are only outlined, not filled; on hover the outline gets thicker
  map.addLayer({id:'zones-fill',type:'fill',source:'zones',paint:{'fill-color':'#1c44ff','fill-opacity':zone?0:['case',['boolean',['feature-state','hov'],false],0.08,0]}});
  map.addLayer({id:'zones-line',type:'line',source:'zones',paint:{'line-color':'#1c44ff','line-width':zone?1.6:['case',['boolean',['feature-state','hov'],false],2.8,1.6],'line-opacity':zone?0.8:0.9,'line-dasharray':[1,0]}});
  // on the cinema page the drawing of the facade points at the building: no outline
  if(zone&&zone.id==='cinema') map.setLayoutProperty('zones-line','visibility','none');
  relayout(); });

/* ---------- home: the eight names, placed next to their zone, never overlapping ---------- */
let relayout=()=>{};
if(!zone){
  const layer=document.createElement('div'); layer.className='gl-layer'; map.getCanvasContainer().appendChild(layer);
  let dragT=0; map.on('dragstart',()=>{ dragT=Date.now(); });
  const L=P.map(p=>{ const g=document.createElement('div'); g.className='gl is-off';
    g.innerHTML=`<svg class="gl__ld" width="1" height="1" aria-hidden="true"></svg><a class="gl__t" href="${p.id}/">${esc(p.name)}</a>`;
    layer.appendChild(g); const t=g.lastElementChild; t.addEventListener('click',e=>{ if(Date.now()-dragT<250) e.preventDefault(); });
    t.addEventListener('pointerenter',()=>hl(p.id,true)); t.addEventListener('pointerleave',()=>hl(p.id,false));
    return {p,el:g,t,sv:g.firstElementChild,pos:-1,w:0,h:0,A:null}; });
  const rows=$$('.row');
  rows.forEach(r=>{ r.addEventListener('pointerenter',()=>hl(r.dataset.id,true)); r.addEventListener('pointerleave',()=>hl(r.dataset.id,false)); });
  function hl(id,on){ const i=P.findIndex(p=>p.id===id); if(i<0||!map.getSource('zones')) return; map.setFeatureState({source:'zones',id:i},{hov:on});
    L.forEach(g=>g.el.classList.toggle('is-hl',on&&g.p.id===id)); rows.forEach(r=>r.classList.toggle('is-hl',on&&r.dataset.id===id)); }
  // each name looks for the nearest free spot: away from other names, from the buttons and from the drawn zones, with air around it
  const PREF={'piazza-durante':'nw','cinema':'n','san-materno':'s','via-casoretto':'n','largo-gemito':'ne','viale-lombardia':'w','via-teodosio':'e','via-porpora':'s','via-predabissi':'w'};
  const PRIO=['piazza-durante','san-materno','via-casoretto','cinema','largo-gemito','via-porpora','viale-lombardia','via-teodosio','via-predabissi'];
  const AT=Object.assign({},VIEW.anchors||{});
  const DIRS=['n','ne','e','se','s','sw','w','nw'], VEC={n:[0,-1],ne:[.72,-.72],e:[1,0],se:[.72,.72],s:[0,1],sw:[-.72,.72],w:[-1,0],nw:[-.72,-.72]};
  const rectAt=(A,dir,w,h,g)=>{ const v=VEC[dir], cx=A.x+v[0]*(g+w/2), cy=A.y+v[1]*(g+h/2); return {x:cx-w/2,y:cy-h/2,r:cx+w/2,b:cy+h/2}; };
  const nearPt=(r,p)=>({x:Math.max(r.x,Math.min(p.x,r.r)),y:Math.max(r.y,Math.min(p.y,r.b))});
  const segHits=(a,b,r)=>{ for(let t=0;t<=1;t+=0.1){ const x=a.x+(b.x-a.x)*t, y=a.y+(b.y-a.y)*t; if(x>r.x&&x<r.r&&y>r.y&&y<r.b) return true; } return false; };
  relayout=()=>{ const c=map.getContainer(), W=c.clientWidth, H=c.clientHeight, M=8, AIR=12, mr=c.getBoundingClientRect(), taken=[], leads=[];
    for(const e of $$('.mbtns,.mp__seg,.mp__lgb,.mp__lg:not([hidden])',el)){ const r=e.getBoundingClientRect(); if(r.width) taken.push({x:r.left-mr.left,y:r.top-mr.top,r:r.right-mr.left,b:r.bottom-mr.top}); }
    // the drawn zones, as points every few pixels along their outlines
    const zpts=[]; for(const p of P) for(const rg of p.parts){ let prev=null; for(const q of rg){ const P0=map.project(toLL(q[0],q[1]));
      if(prev){ const n=Math.ceil(Math.hypot(P0.x-prev.x,P0.y-prev.y)/6); for(let i=1;i<=n;i++) zpts.push({x:prev.x+(P0.x-prev.x)*i/n,y:prev.y+(P0.y-prev.y)*i/n,id:p.id}); } prev=P0; } }
    const KIN={'san-materno':'via-casoretto','via-casoretto':'san-materno'};
    const crossesOther=(a,b,id)=>{ const L2=Math.hypot(b.x-a.x,b.y-a.y), n=Math.max(2,Math.ceil(L2/4)); for(let i=1;i<n;i++){ if(L2*(1-i/n)<12) continue; const x=a.x+(b.x-a.x)*i/n, y=a.y+(b.y-a.y)*i/n; for(const z of zpts) if(z.id!==id&&z.id!==KIN[id]&&Math.abs(z.x-x)<3.5&&Math.abs(z.y-y)<3.5) return true; } return false; };
    // via Casoretto may sit over the outline of via Teodosio, so its line stays short in the middle of the street
    const OVER={'via-casoretto':'via-teodosio'};
    const clear=(r,soft,id)=>{ if(r.x<M||r.y<M||r.r>W-M||r.b>H-M) return false;
      const air=soft?6:AIR; if(taken.some(q=>r.x<q.r+air&&r.r>q.x-air&&r.y<q.b+air&&r.b>q.y-air)) return false;
      if(anchorsPx.some(a=>a.x>r.x-10&&a.x<r.r+10&&a.y>r.y-10&&a.y<r.b+10)) return false;
      if(!soft) for(const z of zpts) if(z.id!==OVER[id]&&z.x>r.x-4&&z.x<r.r+4&&z.y>r.y-4&&z.y<r.b+4) return false; return true; };
    const P2=(x,y)=>map.project(toLL(x,y));
    const centre=p=>{ let best=null; for(const r of p.parts){ let A=0,cx=0,cy=0; for(let i=0;i<r.length;i++){ const a=r[i], c=r[(i+1)%r.length], k=a[0]*c[1]-c[0]*a[1]; A+=k; cx+=(a[0]+c[0])*k; cy+=(a[1]+c[1])*k; }
        if(Math.abs(A)>1e-6&&(!best||Math.abs(A)>best[2])) best=[cx/(3*A),cy/(3*A),Math.abs(A)]; } return best?[best[0],best[1]]:p.anchor; };
    const along=(p,t)=>{ const b=p.bb, horiz=(b[2]-b[0])>(b[3]-b[1]); const v=horiz?b[0]+(b[2]-b[0])*t:b[1]+(b[3]-b[1])*t; const near=[], i0=horiz?0:1, i1=horiz?1:0;
      for(const r of p.parts) for(let k=0;k<r.length;k++){ const a=r[k], c=r[(k+1)%r.length]; if((a[i0]-v)*(c[i0]-v)<=0&&a[i0]!==c[i0]) near.push(a[i1]+(c[i1]-a[i1])*(v-a[i0])/(c[i0]-a[i0])); }
      if(!near.length) return null; const o=near.reduce((a,c)=>a+c,0)/near.length; return horiz?[v,o]:[o,v]; };
    const anchorSets=L.map(g=>{ const p=g.p, b=p.bb, long=Math.max(b[2]-b[0],b[3]-b[1])/Math.max(1,Math.min(b[2]-b[0],b[3]-b[1]))>3;
      const fixed=(VIEW.labelAt||{})[p.id]; if(fixed) return fixed.map(a=>P2(a[0],a[1]));
      const list=[centre(p)]; if(long) for(const t of [.62,.38,.72,.28]){ const a=along(p,t); if(a) list.push(a); } return list.map(a=>P2(a[0],a[1])); });
    const anchorsPx=anchorSets.map(l=>l[0]);
    for(const g of [...L].sort((a,b)=>PRIO.indexOf(a.p.id)-PRIO.indexOf(b.p.id))){ if(!g.w){ g.w=g.t.offsetWidth; g.h=g.t.offsetHeight; }
      const pref=PREF[g.p.id]||'n', main=pref.includes('n')?'n':pref.includes('s')?'s':pref;
      const order={n:['n','s','e','w'],s:['s','n','e','w'],e:['e','w','n','s'],w:['w','e','n','s']}[main];
      const W2=W, H2=H; let r=null, A=null;
      // every candidate anchor is tried and the shortest line wins, so a long street does not end up with a long leader
      search: for(const soft of [false,true]){ let best=null; anchorSets[L.indexOf(g)].forEach((A0,ai)=>{
        if(A0.x<0||A0.y<0||A0.x>W2||A0.y>H2) return;
        const cands=[]; order.forEach((dir,di)=>{ for(let gap=14;gap<=220;gap+=6){
          if(dir==='n'||dir==='s'){ let x=A0.x-g.w/2; const y=dir==='n'?A0.y-gap-g.h:A0.y+gap;
            if(soft){ const cx=Math.min(Math.max(x,8),W2-8-g.w); if(Math.abs(cx-x)<=g.w*0.3) x=cx; }
            cands.push({q:{x,y,r:x+g.w,b:y+g.h},cost:gap+di*60+ai*6}); }
          else { const y=A0.y-g.h/2, x=dir==='e'?A0.x+gap:A0.x-gap-g.w; cands.push({q:{x,y,r:x+g.w,b:y+g.h},cost:gap+di*60+ai*6}); } } });
        cands.sort((a,b)=>a.cost-b.cost);
        for(const cd of cands){ if(best&&cd.cost>=best.cost) break; const q=cd.q; if(!clear(q,soft,g.p.id)) continue; const n=nearPt(q,A0);
          if(leads.some(l=>segHits(l[0],l[1],q))||taken.some(t=>segHits(n,A0,t))) continue; if(!soft&&crossesOther(n,A0,g.p.id)) continue; best={q,A0,cost:cd.cost}; break; } });
        if(best){ r=best.q; A=best.A0; break search; } }
      if(!r){ g.el.classList.add('is-off'); g.A=null; continue; }
      taken.push(r); leads.push([nearPt(r,A),A]); g.A=map.unproject([A.x,A.y]); g.el.classList.remove('is-off');
      g.el.style.transform=`translate(${A.x}px,${A.y}px)`; g.t.style.left=(r.x-A.x)+'px'; g.t.style.top=(r.y-A.y)+'px';
      const n=nearPt(r,A); g.sv.innerHTML=`<line x1="${n.x-A.x}" y1="${n.y-A.y}" x2="0" y2="0"/><circle cx="0" cy="0" r="3.5"/>`; } };
  map.on('move',()=>{ for(const g of L){ if(!g.A||g.el.classList.contains('is-off')) continue; const q=map.project(g.A); g.el.style.transform=`translate(${q.x}px,${q.y}px)`; } });
  let t=0; const later=()=>{ clearTimeout(t); t=setTimeout(()=>requestAnimationFrame(relayout),80); };
  map.on('moveend',later); map.on('resize',()=>{ L.forEach(g=>g.w=0); later(); });
  lgb.addEventListener('click',later);
  if(document.fonts) document.fonts.ready.then(()=>{ L.forEach(g=>g.w=0); relayout(); });
  map.on('mousemove','zones-fill',e=>{ map.getCanvas().style.cursor='pointer'; });
  map.on('mouseleave','zones-fill',()=>{ map.getCanvas().style.cursor=''; });
  map.on('click','zones-fill',e=>{ const ids=e.features.map(f=>f.properties.id).map(id=>byId[id]).sort((a,b)=>a.area-b.area); if(ids[0]) location.href=ids[0].id+'/'; });
}

/* ---------- intervention page: a dot on the exact spot, its number just outside the street (same logic as the home names) ---------- */
if(zone){
  const layer=document.createElement('div'); layer.className='pm-layer'; layer.innerHTML='<svg aria-hidden="true"></svg>'; map.getCanvasContainer().appendChild(layer);
  const svg=layer.firstElementChild, street=/^(via|viale)-/.test(zone.id);
  const zb=zone.bb, flat=(zb[2]-zb[0])>=(zb[3]-zb[1]);
  // in the data each point is [label x, label y, [exact spots]]: the dot goes on the exact spot, or on the point itself when it has none
  const spots=it=>(it.pts||[]).flatMap(pt=>{ const tg=(pt[2]||[]).filter(t=>Math.hypot(t[0]-pt[0],t[1]-pt[1])>2); return tg.length?tg:[[pt[0],pt[1]]]; });
  const M=[]; zone.items.forEach((it,k)=>spots(it).forEach((pt,j)=>{
    const d=document.createElement('button'); d.type='button'; d.className='pmd'; d.tabIndex=-1; d.setAttribute('aria-hidden','true');
    const b=document.createElement('button'); b.type='button'; b.className='pm'; b.dataset.k=k; b.setAttribute('aria-label',`${k+1}. ${it.title}`);
    b.innerHTML=`<span class="pm__n">${k+1}</span><span class="pm__t">${esc(it.title)}</span>`;
    layer.appendChild(d); layer.appendChild(b);
    [d,b].forEach(x=>x.addEventListener('click',e=>{ e.stopPropagation(); pick(k,'map'); }));
    M.push({k,j,ll:toLL(pt[0],pt[1]),b,d,on:false,chip:false,ox:0,oy:0,lx:0,ly:0}); }));
  let selK=null;
  relayout=()=>{ const c=map.getContainer(), W=c.clientWidth, H=c.clientHeight, mr=c.getBoundingClientRect(), E=6, taken=[];
    for(const e of $$('.mbtns,.mp__seg,.mp__lgb,.mp__lg:not([hidden])',el)){ const r=e.getBoundingClientRect(); if(r.width) taken.push({x:r.left-mr.left,y:r.top-mr.top,r:r.right-mr.left,b:r.bottom-mr.top}); }
    // the street edges, as points every few pixels
    const zpts=[]; for(const rg of zone.parts){ let prev=null; for(const q of [...rg,rg[0]]){ const P0=map.project(toLL(q[0],q[1]));
      if(prev){ const n=Math.ceil(Math.hypot(P0.x-prev.x,P0.y-prev.y)/5); for(let i=1;i<=n;i++) zpts.push({x:prev.x+(P0.x-prev.x)*i/n,y:prev.y+(P0.y-prev.y)*i/n}); } prev=P0; } }
    const detail=map.getZoom()>=fitZ+1.2;
    M.forEach(m=>{ const p=map.project(m.ll); m.a=p; m.on=p.x>E&&p.y>E&&p.x<W-E&&p.y<H-E; m.chip=m.on&&(detail||String(m.k)===selK); });
    // seen whole, one number per item: of its spots, the one farthest from the numbers already given, so they spread along the street.
    // The other spots keep just a smaller dot. Zooming in, or picking the item, numbers them all
    if(!detail){ const chosen=M.filter(m=>m.chip).map(m=>m.a);
      [...new Set(M.map(m=>m.k))].forEach(k=>{ if(String(k)===selK) return; const c=M.filter(m=>m.k===k&&m.on); if(!c.length) return;
        let best=c[0], bd=-1; for(const m of c){ const d=chosen.length?Math.min(...chosen.map(a=>Math.hypot(a.x-m.a.x,a.y-m.a.y))):1e9-m.j; if(d>bd){ bd=d; best=m; } }
        best.chip=true; chosen.push(best.a); }); }
    M.forEach(m=>m.d.classList.toggle('is-sub',m.on&&!m.chip));
    const dots=M.filter(m=>m.on).map(m=>m.a);
    const order=flat?['n','s','e','w']:['e','w','n','s'];
    const box=(r,pad)=>({x:r.x-pad,y:r.y-pad,r:r.r+pad,b:r.b+pad});
    const hit=(r,q)=>r.x<q.r&&r.r>q.x&&r.y<q.b&&r.b>q.y;
    const near=(r,p)=>({x:Math.max(r.x,Math.min(p.x,r.r)),y:Math.max(r.y,Math.min(p.y,r.b))});
    const segHits=(a,b,r)=>{ for(let t=0.08;t<=0.92;t+=0.06){ const x=a.x+(b.x-a.x)*t, y=a.y+(b.y-a.y)*t; if(x>r.x&&x<r.r&&y>r.y&&y<r.b) return true; } return false; };
    const leads=[];
    const list=M.filter(m=>m.chip).sort((a,b)=>(String(b.k)===selK)-(String(a.k)===selK)||a.k-b.k||a.j-b.j);
    M.forEach(m=>{ if(!m.chip) m.b.hidden=true; });
    let lead=false; M.forEach(m=>m.b.classList.remove('is-lead'));
    for(const m of list){ m.b.hidden=false; if(String(m.k)===selK&&!lead){ m.b.classList.add('is-lead'); lead=true; } const w=m.b.offsetWidth, h=m.b.offsetHeight, A=m.a; let got=null;
      search: for(const soft of [false,true]){ const cands=[];
        order.forEach((dir,di)=>{ for(let g=10;g<=150;g+=4){ let x,y;
          if(dir==='n'||dir==='s'){ x=A.x-w/2; y=dir==='n'?A.y-g-h:A.y+g; } else { y=A.y-h/2; x=dir==='e'?A.x+g:A.x-g-w; }
          cands.push({q:{x,y,r:x+w,b:y+h},cost:g+di*(street?40:14)}); } });
        cands.sort((a,b)=>a.cost-b.cost);
        for(const cd of cands){ const q=cd.q; if(q.x<E||q.y<E||q.r>W-E||q.b>H-E) continue;
          const air=soft?3:7; if(taken.some(t=>hit(box(q,air),t))) continue;
          if(dots.some(p=>p!==A&&p.x>q.x-7&&p.x<q.r+7&&p.y>q.y-7&&p.y<q.b+7)) continue;
          if(!soft&&street&&zpts.some(z=>z.x>q.x-3&&z.x<q.r+3&&z.y>q.y-3&&z.y<q.b+3)) continue;
          const n=near(q,A); if(taken.some(t=>segHits(n,A,t))||leads.some(l=>segHits(l[0],l[1],q))) continue;
          got=q; break search; } }
      if(!got){ m.b.hidden=true; m.chip=false; m.d.classList.add('is-sub'); continue; }
      taken.push(got); const n=near(got,A); leads.push([n,A]);
      m.ox=got.x-A.x; m.oy=got.y-A.y; m.lx=n.x-A.x; m.ly=n.y-A.y; }
    draw(); };
  // the cinema has no numbered points: its facade stands on the map, over the building
  let ill=null;
  if(zone.id==='cinema'){ ill=document.createElement('div'); ill.className='pm-ill';
    ill.innerHTML=`<img src="${ROOT}img/cinema/facciata-800.webp" width="800" height="613" alt="La facciata del cinema Casoretto">`;
    layer.appendChild(ill); const F=zone.facade||[zone.anchor[0],zone.bb[1]]; ill.ll=toLL(F[0],F[1]); }
  function draw(){ if(ill){ const q=map.project(ill.ll); ill.style.transform=`translate(${q.x}px,${q.y}px)`; }
    let lines=''; for(const m of M){ m.d.hidden=!m.on; if(!m.on){ m.b.hidden=true; continue; } const p=map.project(m.ll);
      m.d.style.transform=`translate(${p.x}px,${p.y}px)`;
      if(m.chip){ m.b.style.transform=`translate(${p.x+m.ox}px,${p.y+m.oy}px)`; lines+=`<line x1="${p.x+m.lx}" y1="${p.y+m.ly}" x2="${p.x}" y2="${p.y}"/>`; } }
    svg.innerHTML=lines; }
  map.on('move',draw);
  let t=0; map.on('moveend',()=>{ clearTimeout(t); t=setTimeout(()=>requestAnimationFrame(relayout),40); }); map.on('resize',()=>relayout());
  if(document.fonts) document.fonts.ready.then(()=>relayout());
  pickOnMap=(k,from)=>{ if(el.dataset.s!=='domani') setS('domani'); selK=k; el.classList.add('has-sel');
    M.forEach(m=>{ const on=String(m.k)===k; m.b.classList.toggle('is-on',on); m.d.classList.toggle('is-on',on); }); relayout();
    if(from==='list'){ const ms=M.filter(m=>String(m.k)===k); if(!ms.length) return; const c=map.getContainer(), W=c.clientWidth, H=c.clientHeight;
      const inView=ms.some(m=>{ const p=map.project(m.ll); return p.x>40&&p.y>60&&p.x<W-60&&p.y<H-60; });
      if(!inView) map.easeTo({center:ms[0].ll,duration:reduce?0:500}); } };
  map.once('idle',relayout);
}

/* street names on the map */
if(VIE){ const cv=document.createElement('canvas'); cv.className='mp__v'; cv.setAttribute('aria-hidden','true'); map.getCanvas().after(cv);
  const c=map.getContainer(), own=zone?new Set([zone.name]):new Set(['Piazza Durante','Piazza San Materno','Largo Gemito','Via Predabissi']);
  // on the general map the interventions already have their name: the four streets are written only from close up
  const from=zone?[.18,.18,.8,.6]:[1.5,.28,.85,9]; let sel=[], raf=0, last=0;
  const scale=()=>{ const a=map.project(toLL(0,0)), b=map.project(toLL(100,0)); return (b.x-a.x)/100; };
  const paint=()=>{ const W=c.clientWidth, H=c.clientHeight, g=sizeCanvas(cv,W,H), now=performance.now(), dt=Math.min(60,now-last); last=now; let run=false;
    sel=sel.filter(m=>{ m.al=reduce?(m.out?0:1):Math.max(0,Math.min(1,m.al+(m.out?-1:1)*dt/180)); if(m.out&&m.al<=0) return false; if(m.al<1||m.out) run=true; return true; });
    for(const m of sel){ const q=map.project(m.ll); drawName(g,m,q.x,q.y,m.al); }
    if(run&&!raf) raf=requestAnimationFrame(()=>{ raf=0; paint(); }); };
  const choose=()=>{ const W=c.clientWidth, H=c.clientHeight, mr=c.getBoundingClientRect(), obs=[];
    for(const e of $$('.mbtns,.mp__seg,.mp__lgb,.mp__lg:not([hidden]),.gl:not(.is-off) .gl__t,.gl:not(.is-off) line,.gl:not(.is-off) circle,.pm:not([hidden]),.pmd:not([hidden]),.pm-layer line,.pm-ill img',el)){ const r=e.getBoundingClientRect(); if(r.width||r.height) obs.push({x:r.left-mr.left,y:r.top-mr.top,r:r.right-mr.left,b:r.bottom-mr.top}); }
    const keep=new Set(sel.filter(m=>!m.out).map(m=>m.id)), k=scale(), nw=pickNames({W,H,px:(x,y)=>map.project(toLL(x,y)),k,obs,from,skip:own,keep}), ids=new Map(nw.map(m=>[m.id,m]));
    sel.forEach(m=>{ m.out=!ids.has(m.id); ids.delete(m.id); }); ids.forEach(m=>{ m.ll=toLL(m.a[1],m.a[2]); m.al=0; sel.push(m); }); last=performance.now(); paint(); };
  map.on('render',paint); const base=relayout; relayout=()=>{ base(); choose(); };
  lgb.addEventListener('click',()=>setTimeout(choose,120)); let tz=0; map.on('move',()=>{ const n=performance.now(); if(n-tz>220){ tz=n; choose(); } });
  fontsIn.then(()=>map.once('idle',choose)); map.on('resize',()=>choose()); }
}
if(el){ if(window.maplibregl&&window.GC_DATA) boot(); else addEventListener('load',boot); }
})();
