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
$$('.fig__img').forEach(b=>b.addEventListener('click',()=>openZoom(b.dataset.full)));

/* ---------- list of points (works without the map too) ---------- */
const items=$$('.items li'), zi=$('.zi');
let pickOnMap=null;
function pick(k,from){ k=String(k);
  items.forEach(li=>li.classList.toggle('is-on',li.dataset.k===k));
  const li=items.find(x=>x.dataset.k===k);
  if(zi) zi.innerHTML=li?`<h3><span class="n">${+k+1}</span>${li.querySelector('h3').innerHTML}</h3><p>${li.querySelector('p').innerHTML}</p>`:'';
  if(pickOnMap) pickOnMap(k,from);
  if(from==='map'&&desk.matches&&li){ const b=li.getBoundingClientRect(); if(b.top<80||b.bottom>innerHeight) li.scrollIntoView({behavior:reduce?'auto':'smooth',block:'center'}); }
  if(from==='list'&&!desk.matches){ const m=$('.mp'); if(m){ const b=m.getBoundingClientRect(); if(b.top<0||b.bottom>innerHeight) m.scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'}); } } }
items.forEach(li=>{ if(li.dataset.loc!==undefined) li.addEventListener('click',e=>{ if(e.target.closest('a')) return; pick(li.dataset.k,'list'); }); });

/* ================= the map ================= */
const el=$('.mp');
function boot(){ if(!el||!window.maplibregl||!window.GC_DATA) return;
const ML=window.maplibregl, D=window.GC_DATA, VIEW=window.GC_VIEW||{}, ROOT=el.dataset.root||'';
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
  const pr=(async()=>{ if(has('oggi',z,x,y)){ const r=await fetch(`${ROOT}tiles/oggi/${z}/${x}/${y}.webp`,{signal}); if(!r.ok) return null; return await createImageBitmap(await r.blob()); }
    if(z<=0) return null; const par=await bitmap(z-1,x>>1,y>>1,signal); if(!par) return null;
    const h=par.width/2, cv=new OffscreenCanvas(256,256), c=cv.getContext('2d'); c.drawImage(par,(x&1)*h,(y&1)*h,h,h,0,0,256,256); return cv.transferToImageBitmap(); })();
  bmp.set(k,pr); if(bmp.size>400) bmp.delete(bmp.keys().next().value); pr.catch(()=>bmp.delete(k)); return pr; }
async function oggiTile(z,x,y,signal){
  if(z<=5){ if(!inExt(z,x,y)) return SOLID.slice(0); const r=await fetch(`${ROOT}tiles/oggi/${z}/${x}/${y}.webp`,{signal}); return r.ok?await r.arrayBuffer():SOLID.slice(0); }
  if(has('oggi',z,x,y)){ const r=await fetch(`${ROOT}tiles/oggi/${z}/${x}/${y}.webp`,{signal}); if(r.ok) return await r.arrayBuffer(); }
  if(typeof OffscreenCanvas==='undefined') return SOLID.slice(0);
  const b=await bitmap(z,x,y,signal); if(!b) return SOLID.slice(0);
  const cv=new OffscreenCanvas(256,256); cv.getContext('2d').drawImage(b,0,0,256,256); return await (await cv.convertToBlob({type:'image/jpeg',quality:0.92})).arrayBuffer(); }
ML.addProtocol('gcz',async(params,ab)=>{ const m=params.url.match(/^gcz:\/\/(\w+)\/(\d+)\/(\d+)\/(\d+)/); if(!m) return {data:SOLID.slice(0)};
  const s=m[1], z=+m[2]-K, n=2**z, x=+m[3]-OX*n, y=+m[4]-OY*n, signal=ab&&ab.signal; if(z<0||x<0||y<0||z>6||x>=n*2||y>=n*2) return {data:SOLID.slice(0)};
  try{ if(s==='domani'&&has('domani',z,x,y)){ const r=await fetch(`${ROOT}tiles/domani/${z}/${x}/${y}.webp`,{signal}); if(r.ok) return {data:await r.arrayBuffer()}; }
    return {data:await oggiTile(z,x,y,signal)}; }
  catch(e){ if(e&&e.name==='AbortError') throw e; return {data:SOLID.slice(0)}; } });

/* places; via Casoretto drawn whole, through piazza San Materno */
const P=D.places, byId={}; P.forEach(p=>{ byId[p.id]=p; p.parts=Array.isArray(p.dom[0][0])?p.dom:[p.dom]; if(p.id==='via-casoretto'&&VIEW.casFull) p.parts=VIEW.casFull;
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
const maxB=zone?(()=>{ const b=zone.bb, side=Math.max(b[2]-b[0],b[3]-b[1],400), cx=(b[0]+b[2])/2, cy=(b[1]+b[3])/2; return [Math.max(X0,cx-side),Math.max(Y0,cy-side),Math.min(X1,cx+side),Math.min(Y1,cy+side)]; })():grow([X0,Y0,X1,Y1],0.02);
const style={version:8,sources:{
    oggi:{type:'raster',tiles:['gcz://oggi/{z}/{x}/{y}'],tileSize:TS,minzoom:K,maxzoom:K+6},
    domani:{type:'raster',tiles:['gcz://domani/{z}/{x}/{y}'],tileSize:TS,minzoom:K,maxzoom:K+6}},
  layers:[{id:'bg',type:'background',paint:{'background-color':'#eef1ff'}},{id:'oggi',type:'raster',source:'oggi',paint:{'raster-fade-duration':100}},
    {id:'domani',type:'raster',source:'domani',paint:{'raster-fade-duration':100,'raster-opacity':1,'raster-opacity-transition':{duration:300}}}]};
const LOCALE={'CooperativeGesturesHandler.WindowsHelpText':'Usa Ctrl + rotellina per ingrandire la mappa','CooperativeGesturesHandler.MacHelpText':'Usa ⌘ + rotellina per ingrandire la mappa','CooperativeGesturesHandler.MobileHelpText':'Usa due dita per muovere la mappa'};
const map=new ML.Map({container:$('.mp__map',el),style,bounds:LLB(fitB),fitBoundsOptions:{padding:{top:56,bottom:56,left:24,right:24}},maxBounds:LLB(maxB),maxZoom:K+5.6,
  renderWorldCopies:false,attributionControl:false,dragRotate:false,pitchWithRotate:false,touchPitch:false,boxZoom:false,fadeDuration:100,locale:LOCALE,cooperativeGestures:false});
map.touchZoomRotate.disableRotation(); map.keyboard.disableRotation();
const fitZ=map.getZoom(); map.setMinZoom(fitZ-0.6);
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
const seg=$$('.mp__seg button',el);
const setS=s=>{ el.dataset.s=s; seg.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.s===s))); map.setPaintProperty('domani','raster-opacity',s==='domani'?1:0); gc('mappa/'+s); };
seg.forEach(b=>b.addEventListener('click',()=>setS(b.dataset.s)));
const lgb=$('.mp__lgb',el), lg=$('.mp__lg',el);
lgb.addEventListener('click',()=>{ const o=lg.hidden; lg.hidden=!o; lgb.setAttribute('aria-expanded',String(o)); });
const fsb=$('.mp__fs',el), fsIcon=fsb.innerHTML;
const setFs=on=>{ el.classList.toggle('is-fs',on); document.body.classList.toggle('has-fs',on); fsb.innerHTML=on?I.close:fsIcon; fsb.setAttribute('aria-label',on?'Chiudi lo schermo intero':'Mappa a schermo intero');
  applyMode();
  requestAnimationFrame(()=>{ map.resize(); relayout(); }); };
fsb.addEventListener('click',()=>{ if(el.classList.contains('is-fs')){ if(history.state&&history.state.fs) history.back(); else setFs(false); } else { setFs(true); history.pushState({fs:1},''); gc('mappa/schermo-intero'); } });
addEventListener('popstate',()=>{ if(el.classList.contains('is-fs')) setFs(false); });
addEventListener('keydown',e=>{ if(e.key==='Escape'&&el.classList.contains('is-fs')) fsb.click(); });
// on the phone the map inside the page is a still preview: one finger scrolls the page, a tap opens it full screen
function applyMode(){ const free=desk.matches||el.classList.contains('is-fs');
  [map.dragPan,map.scrollZoom,map.touchZoomRotate,map.doubleClickZoom,map.keyboard].forEach(h=>free?h.enable():h.disable());
  if(free){ map.touchZoomRotate.disableRotation(); map.keyboard.disableRotation(); } el.classList.toggle('is-preview',!free); }
desk.addEventListener('change',applyMode); applyMode();
const openFs=()=>{ if(!el.classList.contains('is-fs')){ setFs(true); history.pushState({fs:1},''); gc('mappa/schermo-intero'); } };
$('.mp__go',el).addEventListener('click',openFs);
map.on('click',e=>{ if(!el.classList.contains('is-preview')) return; const t=e.originalEvent&&e.originalEvent.target; if(t&&t.closest&&t.closest('.pm,.gl__t')) return;
  if(!zone&&map.getLayer('zones-fill')&&map.queryRenderedFeatures(e.point,{layers:['zones-fill']}).length) return; openFs(); });

/* zone outlines */
map.on('load',()=>{
  map.addSource('zones',{type:'geojson',data:{type:'FeatureCollection',features:(zone?[zone]:drawOrder).map((p,i)=>feat(p,P.indexOf(p)))}});
  map.addLayer({id:'zones-fill',type:'fill',source:'zones',paint:{'fill-color':'#1c44ff','fill-opacity':zone?0:['case',['boolean',['feature-state','hov'],false],0.34,0.18]}});
  map.addLayer({id:'zones-line',type:'line',source:'zones',paint:{'line-color':'#1c44ff','line-width':1.6,'line-opacity':zone?0.8:0.9,'line-dasharray':[1,0]}});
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
  const PREF={'piazza-durante':'nw','cinema':'n','san-materno':'s','via-casoretto':'n','largo-gemito':'ne','viale-lombardia':'w','via-teodosio':'e','via-porpora':'s'};
  const PRIO=['piazza-durante','cinema','san-materno','via-casoretto','largo-gemito','via-porpora','viale-lombardia','via-teodosio'];
  const AT=Object.assign({},VIEW.anchors||{});
  const DIRS=['n','ne','e','se','s','sw','w','nw'], VEC={n:[0,-1],ne:[.72,-.72],e:[1,0],se:[.72,.72],s:[0,1],sw:[-.72,.72],w:[-1,0],nw:[-.72,-.72]};
  const rectAt=(A,dir,w,h,g)=>{ const v=VEC[dir], cx=A.x+v[0]*(g+w/2), cy=A.y+v[1]*(g+h/2); return {x:cx-w/2,y:cy-h/2,r:cx+w/2,b:cy+h/2}; };
  const nearPt=(r,p)=>({x:Math.max(r.x,Math.min(p.x,r.r)),y:Math.max(r.y,Math.min(p.y,r.b))});
  const segHits=(a,b,r)=>{ for(let t=0;t<=1;t+=0.1){ const x=a.x+(b.x-a.x)*t, y=a.y+(b.y-a.y)*t; if(x>r.x&&x<r.r&&y>r.y&&y<r.b) return true; } return false; };
  relayout=()=>{ const c=map.getContainer(), W=c.clientWidth, H=c.clientHeight, M=8, AIR=12, mr=c.getBoundingClientRect(), taken=[], leads=[];
    for(const e of $$('.mbtns,.mp__seg,.mp__fs,.mp__lgb,.mp__lg:not([hidden])',el)){ const r=e.getBoundingClientRect(); if(r.width) taken.push({x:r.left-mr.left,y:r.top-mr.top,r:r.right-mr.left,b:r.bottom-mr.top}); }
    // the drawn zones, as points every few pixels along their outlines
    const zpts=[]; for(const p of P) for(const rg of p.parts){ let prev=null; for(const q of rg){ const P0=map.project(toLL(q[0],q[1]));
      if(prev){ const n=Math.ceil(Math.hypot(P0.x-prev.x,P0.y-prev.y)/6); for(let i=1;i<=n;i++) zpts.push({x:prev.x+(P0.x-prev.x)*i/n,y:prev.y+(P0.y-prev.y)*i/n,id:p.id}); } prev=P0; } }
    const KIN={'san-materno':'via-casoretto','via-casoretto':'san-materno'};
    const crossesOther=(a,b,id)=>{ const L2=Math.hypot(b.x-a.x,b.y-a.y), n=Math.max(2,Math.ceil(L2/4)); for(let i=1;i<n;i++){ if(L2*(1-i/n)<12) continue; const x=a.x+(b.x-a.x)*i/n, y=a.y+(b.y-a.y)*i/n; for(const z of zpts) if(z.id!==id&&z.id!==KIN[id]&&Math.abs(z.x-x)<3.5&&Math.abs(z.y-y)<3.5) return true; } return false; };
    const clear=(r,soft)=>{ if(r.x<M||r.y<M||r.r>W-M||r.b>H-M) return false;
      const air=soft?6:AIR; if(taken.some(q=>r.x<q.r+air&&r.r>q.x-air&&r.y<q.b+air&&r.b>q.y-air)) return false;
      if(anchorsPx.some(a=>a.x>r.x-10&&a.x<r.r+10&&a.y>r.y-10&&a.y<r.b+10)) return false;
      if(!soft) for(const z of zpts) if(z.x>r.x-4&&z.x<r.r+4&&z.y>r.y-4&&z.y<r.b+4) return false; return true; };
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
      search: for(const soft of [false,true]) for(const A0 of anchorSets[L.indexOf(g)]){
        if(A0.x<0||A0.y<0||A0.x>W2||A0.y>H2) continue;
        const cands=[]; order.forEach((dir,di)=>{ for(let gap=14;gap<=220;gap+=6){
          if(dir==='n'||dir==='s'){ let x=A0.x-g.w/2; const y=dir==='n'?A0.y-gap-g.h:A0.y+gap;
            if(soft){ const cx=Math.min(Math.max(x,8),W2-8-g.w); if(Math.abs(cx-x)<=g.w*0.3) x=cx; }
            cands.push({q:{x,y,r:x+g.w,b:y+g.h},cost:gap+di*60}); }
          else { const y=A0.y-g.h/2, x=dir==='e'?A0.x+gap:A0.x-gap-g.w; cands.push({q:{x,y,r:x+g.w,b:y+g.h},cost:gap+di*60}); } } });
        cands.sort((a,b)=>a.cost-b.cost);
        for(const cd of cands){ const q=cd.q; if(!clear(q,soft)) continue; const n=nearPt(q,A0);
          if(leads.some(l=>segHits(l[0],l[1],q))||taken.some(t=>segHits(n,A0,t))) continue; if(!soft&&crossesOther(n,A0,g.p.id)) continue; r=q; A=A0; break search; } }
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

/* ---------- intervention page: numbered points, pushed apart when they would overlap ---------- */
if(zone){
  const layer=document.createElement('div'); layer.className='pm-layer'; layer.innerHTML='<svg aria-hidden="true"></svg>'; map.getCanvasContainer().appendChild(layer);
  const svg=layer.firstElementChild;
  const M=[]; zone.items.forEach((it,k)=>(it.pts||[]).forEach(pt=>{ const T=(pt[2]&&pt[2].length)?pt[2][0]:pt; const b=document.createElement('button');
    b.type='button'; b.className='pm'; b.textContent=k+1; b.dataset.k=k; b.setAttribute('aria-label',`${k+1}. ${it.title}`); layer.appendChild(b);
    b.addEventListener('click',e=>{ e.stopPropagation(); pick(k,'map'); });
    M.push({k,ll:toLL(T[0],T[1]),b,dx:0,dy:0,on:true}); }));
  const SEP=27; let selK=null;
  relayout=()=>{ const c=map.getContainer(), W=c.clientWidth, H=c.clientHeight;
    const S=M.map(m=>{ const p=map.project(m.ll); return {m,ax:p.x,ay:p.y,x:p.x+m.dx,y:p.y+m.dy}; });
    S.forEach(s=>{ s.m.on=s.ax>-20&&s.ay>-20&&s.ax<W+20&&s.ay<H+20; });
    // seen whole, each point of the project has one number; zooming in, the repeated ones (stops, crossings…) appear too
    const detail=map.getZoom()>=fitZ+1.2, cx=W/2, cy=H/2, vis=[];
    if(!detail){ const best={}; for(const s of S){ if(!s.m.on) continue; const d=Math.hypot(s.ax-cx,s.ay-cy); if(!best[s.m.k]||d<best[s.m.k].d) best[s.m.k]={s,d}; }
      for(const s of S){ if(!s.m.on) continue; if(best[s.m.k].s!==s&&String(s.m.k)!==selK){ s.m.on=false; continue; } vis.push(s); } }
    else for(const s of S){ if(!s.m.on) continue; if(vis.some(v=>v.m.k===s.m.k&&Math.hypot(v.ax-s.ax,v.ay-s.ay)<60)){ s.m.on=false; continue; } vis.push(s); }
    vis.forEach(s=>{ s.x=s.ax; s.y=s.ay; });
    for(let it=0;it<80;it++){ let moved=false;
      for(let i=0;i<vis.length;i++) for(let j=i+1;j<vis.length;j++){ const a=vis[i], b=vis[j]; let dx=b.x-a.x, dy=b.y-a.y, d=Math.hypot(dx,dy); if(d>=SEP) continue;
        if(d<0.01){ dx=0.7; dy=0.5; d=0.86; } const f=(SEP-d)/2/d; a.x-=dx*f; a.y-=dy*f; b.x+=dx*f; b.y+=dy*f; moved=true; }
      for(const s of vis){ s.x+=(s.ax-s.x)*0.03; s.y+=(s.ay-s.y)*0.03; s.x=Math.max(16,Math.min(W-16,s.x)); s.y=Math.max(16,Math.min(H-16,s.y)); }
      if(!moved) break; }
    vis.forEach(s=>{ s.m.dx=s.x-s.ax; s.m.dy=s.y-s.ay; });
    draw(); };
  function draw(){ let lines=''; for(const m of M){ m.b.hidden=!m.on; if(!m.on) continue; const p=map.project(m.ll), x=p.x+m.dx, y=p.y+m.dy;
      m.b.style.transform=`translate(${x}px,${y}px)`; if(Math.hypot(m.dx,m.dy)>9) lines+=`<line x1="${p.x}" y1="${p.y}" x2="${x}" y2="${y}"/><circle cx="${p.x}" cy="${p.y}" r="3.5"/>`; }
    svg.innerHTML=lines; }
  map.on('move',draw);
  let t=0; map.on('moveend',()=>{ clearTimeout(t); t=setTimeout(()=>requestAnimationFrame(relayout),40); }); map.on('resize',()=>relayout());
  pickOnMap=(k,from)=>{ if(el.dataset.s!=='domani') setS('domani'); selK=k; relayout(); M.forEach(m=>m.b.classList.toggle('is-on',String(m.k)===k));
    if(from==='list'){ const ms=M.filter(m=>String(m.k)===k); if(!ms.length) return; const c=map.getContainer(), W=c.clientWidth, H=c.clientHeight;
      const inView=ms.some(m=>{ const p=map.project(m.ll); return p.x>40&&p.y>60&&p.x<W-60&&p.y<H-60; });
      if(!inView) map.easeTo({center:ms[0].ll,duration:reduce?0:500}); } };
  map.once('idle',relayout);
}
}
if(el){ if(window.maplibregl&&window.GC_DATA) boot(); else addEventListener('load',boot); }
})();
