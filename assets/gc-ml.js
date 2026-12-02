/* Global Casoretto · the map behaves like Google Maps.
   Zoom and pan are always free; the map moves on its own only when the person asks
   (a place chosen from a list, "Inquadra", the overview button). Tapping on the map never moves it,
   except the little needed to uncover a place hidden under the card. */
(()=>{
const D=window.GC_DATA, ML=window.maplibregl, $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const [X0,Y0,X1,Y1]=D.extent, P=D.places, N=P.length;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches, desk=matchMedia('(min-width: 900px)');
const root=document.body, sheet=$('.sheet'), body=$('.sheet__body'), card=$('#card'), nav=$('#nav'), wrap=$('.mapwrap');
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const I={
  next:'<svg class="i" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11M11 5l5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  prev:'<svg class="i" viewBox="0 0 20 20" aria-hidden="true"><path d="M16 10H5M9 5l-5 5 5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  out:'<svg class="i" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 8V3h5M17 12v5h-5M12 3h5v5M8 17H3v-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  dl:'<svg class="i" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3v10M5.5 9l4.5 4.5L14.5 9M4 17h12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  frame:'<svg class="i" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 7V3h4M13 3h4v4M17 13v4h-4M7 17H3v-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="10" cy="10" r="2.2" fill="currentColor"/></svg>',
};

/* ---------- geometry: map units <-> a small patch of web mercator ---------- */
const K=12, OX=2048, OY=2048, Q=2**K;
const toLL=(x,y)=>new ML.MercatorCoordinate((OX+(x-X0)/2048)/Q,(OY+(y-Y0)/2048)/Q).toLngLat();
const toU=ll=>{ const m=ML.MercatorCoordinate.fromLngLat(ll); return [X0+(m.x*Q-OX)*2048,Y0+(m.y*Q-OY)*2048]; };
const LLB=b=>{ const a=toLL(b[0],b[3]), c=toLL(b[2],b[1]); return [[a.lng,a.lat],[c.lng,c.lat]]; };
const ZL=z=>z+K+2, LZ=Z=>Z-K-2;      // same zoom scale the data was written for

/* ---------- tiles: the existing pyramid, served through a tiny protocol ---------- */
const TS=devicePixelRatio>=1.5?128:256;
const idx={}; for(const k of ['oggi','domani']){ idx[k]={}; for(const z in D.tiles[k]) idx[k][z]=new Set(D.tiles[k][z]); }
const SOLID=Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAQAAAAEACAIAAADTED8xAAAB/0lEQVR42u3TMREAMAgAsVL/RhnQADMaSCT83UdWP7jqS4ABwABgADAAGAAMAAYAA4ABwABgADAAGAAMAAYAA4ABwABgADAAGAAMAAYAA4ABwABgADAAGAAMAAYAA4ABwABgADAAGAAMAAYAA4ABwABgADAAGAAMAAYAA4ABwABgAAwABgADgAHAAGAAMAAYAAwABgADgAHAAGAAMAAYAAwABgADgAHAAGAAMAAYAAwABgADgAHAAGAAMAAYAAwABgADgAHAAGAAMAAYAAwABgADgAHAAGAAMAAYAAwABgADgAEwABgADAAGAAOAAcAAYAAwABgADAAGAAOAAcAAYAAwABgADAAGAAOAAcAAYAAwABgADAAGAAOAAcAAYAAwABgADAAGAAOAAcAAYAAwABgADAAGAAOAAcAAYAAwABgADIABwABgADAAGAAMAAYAA4ABwABgADAAGAAMAAYAA4ABwABgADAAGAAMAAYAA4ABwABgADAAGAAMAAYAA4ABwABgADAAGAAMAAYAA4ABwABgADAAGAAMAAYAA4ABwABgADAABgADgAHAAGAAMAAYAAwABgADgAHAAGAAMAAYAAwABgADgAHAAGAAMAAYAAwABgADgAHAAGAAMAAYAAwABgADgAHAAGAAMAAYAAwABgADgAHAAGAAMAAYAAwA2wB9GgTVKRQHJQAAAABJRU5ErkJggg=='),c=>c.charCodeAt(0)).buffer;
/* every tile is opaque: a missing project tile falls back to the 'today' tile, a missing detail tile is cut from its parent.
   Transparent tiles caused dark squares on some graphics cards while zooming fast. */
/* the index lists the sparse levels only: 'today' is complete up to level 5, so those tiles are always there */
const has=(f,z,x,y)=>{ if(f==='oggi'&&z<=5) return true; const s=idx[f][z]; return !!(s&&s.has(x+'_'+y)); };
const bmp=new Map();
async function bitmap(z,x,y,signal){ const k=z+'/'+x+'/'+y; if(bmp.has(k)) return bmp.get(k);
  const pr=(async()=>{ if(has('oggi',z,x,y)){ const r=await fetch(`tiles/oggi/${z}/${x}/${y}.webp`,{signal}); if(!r.ok) return null; return await createImageBitmap(await r.blob()); }
    if(z<=0) return null; const par=await bitmap(z-1,x>>1,y>>1,signal); if(!par) return null;
    const h=par.width/2, cv=new OffscreenCanvas(256,256), c=cv.getContext('2d'); c.imageSmoothingQuality='high';
    c.drawImage(par,(x&1)*h,(y&1)*h,h,h,0,0,256,256); return cv.transferToImageBitmap(); })();
  bmp.set(k,pr); if(bmp.size>400) bmp.delete(bmp.keys().next().value); pr.catch(()=>bmp.delete(k)); return pr; }
async function oggiTile(z,x,y,signal){
  if(has('oggi',z,x,y)){ const r=await fetch(`tiles/oggi/${z}/${x}/${y}.webp`,{signal}); return r.ok?await r.arrayBuffer():SOLID.slice(0); }
  if(typeof OffscreenCanvas==='undefined') return SOLID.slice(0);
  const b=await bitmap(z,x,y,signal); if(!b) return SOLID.slice(0);
  const cv=new OffscreenCanvas(256,256); cv.getContext('2d').drawImage(b,0,0,256,256); return await (await cv.convertToBlob({type:'image/png'})).arrayBuffer(); }
ML.addProtocol('gcz',async(params,ab)=>{ const m=params.url.match(/^gcz:\/\/(\w+)\/(\d+)\/(\d+)\/(\d+)/); if(!m) return {data:SOLID.slice(0)};
  const s=m[1], z=+m[2]-K, n=2**z, x=+m[3]-OX*n, y=+m[4]-OY*n, signal=ab&&ab.signal; if(z<0||x<0||y<0||z>6) return {data:SOLID.slice(0)};
  try{ if(s==='domani'&&has('domani',z,x,y)){ const r=await fetch(`tiles/domani/${z}/${x}/${y}.webp`,{signal}); if(r.ok) return {data:await r.arrayBuffer()}; }
    return {data:await oggiTile(z,x,y,signal)}; }
  catch(e){ if(e&&e.name==='AbortError') throw e; return {data:SOLID.slice(0)}; } });

/* ---------- zones ---------- */
const byId={}; P.forEach((p,i)=>{ p.i=i; byId[p.id]=p; p.parts=Array.isArray(p.dom[0][0])?p.dom:[p.dom];
  p.area=p.parts.reduce((a,r)=>{ let s=0; for(let k=0;k<r.length;k++){ const u=r[k], v=r[(k+1)%r.length]; s+=u[0]*v[1]-v[0]*u[1]; } return a+Math.abs(s/2); },0); });
const ring=r=>{ const o=r.map(q=>{ const l=toLL(q[0],q[1]); return [l.lng,l.lat]; }); const a=o[0], b=o[o.length-1]; if(a[0]!==b[0]||a[1]!==b[1]) o.push(a); return o; };
const zonesGJ={type:'FeatureCollection',features:P.map((p,i)=>({type:'Feature',id:i,properties:{id:p.id},geometry:p.parts.length>1?{type:'MultiPolygon',coordinates:p.parts.map(r=>[ring(r)])}:{type:'Polygon',coordinates:[ring(p.parts[0])]}}))};

const raster=(id,src,mn,mx)=>({id,type:'raster',source:src,minzoom:mn,paint:{'raster-fade-duration':120}});
const style={version:8,sources:{
    oggi:{type:'raster',tiles:['gcz://oggi/{z}/{x}/{y}'],tileSize:TS,minzoom:K,maxzoom:K+6},
    domani:{type:'raster',tiles:['gcz://domani/{z}/{x}/{y}'],tileSize:TS,minzoom:K,maxzoom:K+6},
    zones:{type:'geojson',data:zonesGJ}},
  layers:[{id:'bg',type:'background',paint:{'background-color':'#e9edff'}},
    raster('oggi','oggi'),
    {id:'domani',type:'raster',source:'domani',paint:{'raster-fade-duration':120,'raster-opacity':1,'raster-opacity-transition':{duration:450}}},
    {id:'zones-fill',type:'fill',source:'zones',paint:{'fill-color':'#1c44ff','fill-opacity':0.14}},
    {id:'zones-line',type:'line',source:'zones',paint:{'line-color':'#1c44ff','line-width':1.5,'line-opacity':0.85}}]};
const map=new ML.Map({container:'map',style,bounds:LLB(D.home),fitBoundsOptions:{padding:24},minZoom:ZL(-3),maxZoom:ZL(3.4),
  maxBounds:LLB([X0-300,Y0-300,X1+300,Y1+300]),renderWorldCopies:false,attributionControl:false,dragRotate:false,pitchWithRotate:false,touchPitch:false,boxZoom:false,fadeDuration:120});
map.touchZoomRotate.disableRotation(); map.keyboard.disableRotation(); if(window.__dbg) window.__map=map;

/* ---------- labels: one engine for every label ----------
   Each label names a real point (its anchor) and sits next to it in the first free spot among a few candidates;
   a short leader appears only when it had to move away. The spot used last time is tried first, so labels stay put.
   Positions follow the map at every frame; the choice of spots is made again when the map stops. */
const layer=document.createElement('div'); layer.className='gl-layer'; map.getCanvasContainer().appendChild(layer);
let dragT=0; map.on('dragstart',()=>{ dragT=Date.now(); }); map.on('dragend',()=>{ dragT=Date.now(); }); map.on('zoomstart',()=>{ dragT=Date.now(); });
const LBL=[];
function mkLabel(kind,text,o={}){ const el=document.createElement('div'); el.className='gl gl--'+kind+(o.cls?' '+o.cls:'')+' is-off';
  const tag=o.click?'button':'span'; el.innerHTML=`<svg class="gl__ld" width="1" height="1" aria-hidden="true"></svg><${tag}${o.click?' type="button"':''} class="gl__t"${o.rot?` style="--rot:${o.rot}deg"`:''}>${esc(text)}</${tag}>`;
  layer.appendChild(el); const t=el.lastElementChild; const g=Object.assign({k:kind,el,t,sv:el.firstElementChild,pos:-1,vis:false,w:0,h:0,ll:null},o.data||{});
  if(o.click) t.addEventListener('click',e=>{ e.stopPropagation(); if(Date.now()-dragT<250) return; o.click(); });
  if(o.at) g.ll=toLL(o.at[0],o.at[1]); LBL.push(g); return g; }
for(const p of P){ p.rank={}; [...new Set(p.items.map((it,k)=>it.chip&&it.pts&&it.pts.length?k:-1).filter(k=>k>=0))].sort((a,b)=>p.items[a].pr-p.items[b].pr).forEach((k,i)=>{ p.rank[k]=i; }); p.rank[-9]=0; }
for(const p of P) p.zl=mkLabel('zone',p.name,{click:()=>select(p.id,{move:'reveal'}),data:{p}});
for(const p of P) p.items.forEach((it,k)=>{ if(!it.chip) return; (it.pts||[]).forEach((pt,pi)=>{ const lab=it.chips?it.chips[pi]:it.chip; if(!lab) return;
  const tg=(pt[2]||[]).filter(t=>Math.hypot(t[0]-pt[0],t[1]-pt[1])>2);
  const g=mkLabel('chip',lab,{click:()=>{ if(cur!==p) select(p.id,{move:false}); focusItem(p,k,true); },data:{p,it:k,pr:it.pr,pt,tg}});
  g.t.addEventListener('mouseenter',()=>{ if(cur===p) hoverItem(k); }); g.t.addEventListener('mouseleave',()=>{ if(hovK===k) hoverItem(-1); }); }); });
for(const p of P){ if(p.label) mkLabel('chip',p.label,{cls:'gl--tag',data:{p,it:-9,pr:-1,pt:[p.anchor[0],p.anchor[1]-16],tg:[]}}); }
for(const s of D.streets) mkLabel('st',s.t,{rot:s.a,at:[s.x,s.y],data:{len:s.len}});

function vis(g,v){ v=!!v; if(g.vis===v) return; g.vis=v; g.el.classList.toggle('is-off',!v); }
function dims(g){ if(!g.w){ g.w=g.t.offsetWidth; g.h=g.t.offsetHeight; } return [g.w,g.h]; }
function follow(){ for(const g of LBL){ if(!g.vis||!g.ll) continue; const p=map.project(g.ll); g.el.style.transform=`translate(${p.x}px,${p.y}px)`; } }
map.on('move',follow);
function put(g,A,r,lines,dots){ g.ll=map.unproject([A.x,A.y]); g.el.style.transform=`translate(${A.x}px,${A.y}px)`;
  g.t.style.left=(r.x-A.x)+'px'; g.t.style.top=(r.y-A.y)+'px';
  g.sv.innerHTML=lines.map(([a,b])=>`<line x1="${a.x-A.x}" y1="${a.y-A.y}" x2="${b.x-A.x}" y2="${b.y-A.y}"/>`).join('')+(dots||[]).map(d=>`<circle cx="${d.x-A.x}" cy="${d.y-A.y}" r="3"/>`).join(''); }
const rectAt=(A,dx,dy,w,h)=>({x:A.x+dx,y:A.y+dy,r:A.x+dx+w,b:A.y+dy+h});
const nearPt=(r,p)=>({x:Math.max(r.x,Math.min(p.x,r.r)),y:Math.max(r.y,Math.min(p.y,r.b))});
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const ring8=(w,h,g)=>[[g,-h/2],[-g-w,-h/2],[-w/2,-g-h],[-w/2,g],[g*.7,-g*.7-h],[-g*.7-w,-g*.7-h],[g*.7,g*.7],[-g*.7-w,g*.7]];
function clipPoly(pts,r){ const E=[[0,r[0],1],[0,r[2],-1],[1,r[1],1],[1,r[3],-1]]; let o=pts;
  for(const [ax,v,sg] of E){ const inp=o; o=[]; const ins=q=>sg*(q[ax]-v)>=0;
    for(let i=0;i<inp.length;i++){ const a=inp[i], c=inp[(i+1)%inp.length], ia=ins(a), ic=ins(c);
      if(ia) o.push(a); if(ia!==ic){ const t=(v-a[ax])/(c[ax]-a[ax]); o.push([a[0]+t*(c[0]-a[0]),a[1]+t*(c[1]-a[1])]); } }
    if(o.length<3) return null; }
  return o; }
function inPoly(q,Pp){ let c=false; for(let i=0,j=Pp.length-1;i<Pp.length;j=i++){ const a=Pp[i],b=Pp[j]; if(((a[1]>q[1])!==(b[1]>q[1]))&&(q[0]<(b[0]-a[0])*(q[1]-a[1])/(b[1]-a[1])+a[0])) c=!c; } return c; }
function centroid(o){ let A=0,cx=0,cy=0; for(let i=0;i<o.length;i++){ const a=o[i], c=o[(i+1)%o.length], k=a[0]*c[1]-c[0]*a[1]; A+=k; cx+=(a[0]+c[0])*k; cy+=(a[1]+c[1])*k; }
  return Math.abs(A)<1e-6?null:[cx/(3*A),cy/(3*A),Math.abs(A)/2]; }
function zoneVis(p,r,px){ let best=null; for(const part of p.parts){ const o=clipPoly(part,r), g=o&&centroid(o); if(g&&(!best||g[2]>best.g[2])) best={o,g}; }
  if(!best) return null; let q=[best.g[0],best.g[1]]; if(!inPoly(q,best.o)){ let bd=1e9; for(const v of best.o){ const d=(v[0]-q[0])**2+(v[1]-q[1])**2; if(d<bd){ bd=d; q=v; } } }
  let x0=1e9,x1=-1e9; for(const v of best.o){ x0=Math.min(x0,v[0]); x1=Math.max(x1,v[0]); } return {q,a:best.g[2]*px*px,wpx:(x1-x0)*px}; }
/* the part of the map the person actually sees (not under the card on the phone, not under the header) */
function seen(){ const c=map.getContainer().getBoundingClientRect(); let top=0, bot=c.height;
  if(!desk.matches){ top=Math.max(0,$('.top').getBoundingClientRect().bottom-c.top); const s=sheet.getBoundingClientRect(); bot=Math.min(bot,s.top-c.top); }
  return {x:0,y:top,r:c.width,b:Math.max(top+60,bot),W:c.width,H:c.height,c}; }
const fitZoom=b=>{ const v=seen(); const cam=map.cameraForBounds(LLB(b),{padding:{top:v.y+20,bottom:v.H-v.b+20,left:20,right:20}}); return cam?cam.zoom:map.getZoom(); };
let laying=false;
function layout(){ if(laying) return; laying=true; try{
  const V=seen(), W=V.W, H=V.H, M=6, mr=V.c, taken=[];
  for(const s of ['.sw','.x-btn','.tools','#lg','.lg-btn','.sec-btn']){ const e=$(s); if(!e||e.hidden||!e.offsetParent) continue; const r=e.getBoundingClientRect(); if(r.width&&r.height) taken.push({x:r.left-mr.left-6,y:r.top-mr.top-6,r:r.right-mr.left+6,b:r.bottom-mr.top+6}); }
  if(V.y>0) taken.push({x:0,y:0,r:W,b:V.y}); if(V.b<H) taken.push({x:0,y:V.b,r:W,b:H});
  const fits=r=>r.x>=M&&r.y>=M&&r.r<=W-M&&r.b<=H-M&&!taken.some(q=>r.x<q.r+3&&r.r>q.x-3&&r.y<q.b+2&&r.b>q.y-2);
  const inV=A=>A.x>=0&&A.y>=V.y&&A.x<=W&&A.y<=V.b;
  const tryPut=(g,A,cands,lead,dots,force)=>{ const [w,h]=dims(g); if(!w){ vis(g,false); return false; }
    const order=g.pos>=0&&g.pos<cands.length?[g.pos,...cands.keys()]:[...cands.keys()];
    for(const i of order){ const c=cands[i]; if(!c) continue; const r=rectAt(A,c[0],c[1],w,h);
      if(fits(r)||force){ taken.push(r); g.pos=i; const ls=[]; if(lead) for(const T of (dots&&dots.length?dots:[A])){ const n=nearPt(r,T); if(dist(n,T)>6) ls.push([n,T]); }
        put(g,A,r,ls,lead?dots:null); vis(g,true); return true; } }
    g.pos=-1; vis(g,false); return false; };
  const ua=toU(map.unproject([0,0])), uc=toU(map.unproject([W,H]));
  const view=[Math.min(ua[0],uc[0]),Math.min(ua[1],uc[1]),Math.max(ua[0],uc[0]),Math.max(ua[1],uc[1])];
  const P2=(x,y)=>map.project(toLL(x,y)), px=Math.abs(P2(1,0).x-P2(0,0).x);
  // 1. features of the open place, more of them as you get closer
  const on=state!=='oggi'&&cur; let curW=0, lim=0;
  if(cur){ const v=zoneVis(cur,view,px); curW=v?v.wpx:0; const rel=map.getZoom()-fitZoom(cur.view); lim=rel<-0.6?2:rel<0.35?4:rel<1.1?8:99; }
  const hi=g=>g.p===cur&&(g.it===selK||g.it===hovK);
  const chips=LBL.filter(g=>g.k==='chip').sort((a,b)=>(hi(a)?-1:0)-(hi(b)?-1:0)||a.pr-b.pr);
  for(const g of chips){ g.el.classList.toggle('is-sel',g.p===cur&&g.it===selK); g.el.classList.toggle('is-hov',g.p===cur&&g.it===hovK);
    const sel=hi(g); if(!on||g.p!==cur||curW<150||(!sel&&(g.p.rank[g.it]??0)>=lim)){ vis(g,false); continue; }
    const pt=P2(g.pt[0],g.pt[1]); const [w,h]=dims(g);
    if(g.tg.length){ const T=g.tg.map(t=>P2(t[0],t[1])), A=T[0]; if(!inV(A)){ vis(g,false); continue; }
      const d={x:pt.x-A.x,y:pt.y-A.y}, cands=[]; if(Math.hypot(d.x,d.y)<110) cands.push([d.x-w/2,d.y-h/2]);
      cands.push(...ring8(w,h,9),...ring8(w,h,26)); tryPut(g,A,cands,true,T,sel); }
    else { if(!inV(pt)){ vis(g,false); continue; } tryPut(g,pt,[[-w/2,-h/2],[-w/2,-h*1.5-2],[-w/2,h/2+2],[-w-6,-h/2],[6,-h/2]],false,null,sel); } }
  // 2. names of the places
  const vr=[view[0],toU(map.unproject([0,V.y]))[1],view[2],toU(map.unproject([0,V.b]))[1]];
  for(const p of P){ const g=p.zl; if(cur===p){ vis(g,false); continue; } const v=zoneVis(p,vr,px); if(!v){ vis(g,false); continue; }
    const [w,h]=dims(g); if(!w){ vis(g,false); continue; }
    if(v.a>=7000&&v.wpx>w+20){ const A=P2(v.q[0],v.q[1]); tryPut(g,A,[[-w/2,-h/2],[-w/2,-h*1.6],[-w/2,h*.6],[-w-8,-h/2],[8,-h/2]],false,null,false); }
    else { const an=P2(p.anchor[0],p.anchor[1]), A=inV(an)?an:P2(v.q[0],v.q[1]); tryPut(g,A,[...ring8(w,h,12),...ring8(w,h,34),...ring8(w,h,60)],true,[A],false); } }
  // 3. streets
  const z=LZ(map.getZoom()); for(const g of LBL){ if(g.k!=='st') continue; const need=g.len>=900?-1.4:g.len>=350?-0.8:g.len>=160?0:0.6;
    if(z<need){ vis(g,false); continue; } const A=map.project(g.ll); if(!inV(A)){ vis(g,false); continue; }
    g.el.style.transform=`translate(${A.x}px,${A.y}px)`; vis(g,true); const r0=g.t.getBoundingClientRect();
    const r={x:r0.left-mr.left,y:r0.top-mr.top,r:r0.right-mr.left,b:r0.bottom-mr.top}; if(fits(r)) taken.push(r); else vis(g,false); }
  root.dataset.tier=z<0.7?'mid':'near';
 } finally { laying=false; } }
let cullT=0; const cull=(ms=60)=>{ clearTimeout(cullT); cullT=setTimeout(()=>requestAnimationFrame(layout),ms); };
map.on('moveend',()=>cull()); map.on('resize',()=>{ LBL.forEach(g=>{ g.w=0; }); cull(); });

/* ---------- zones on the map ---------- */
let hovZ=null;
function paintZones(){ if(!map.getLayer('zones-fill')) return; const home=!cur;
  map.setPaintProperty('zones-fill','fill-opacity',home?['case',['boolean',['feature-state','hov'],false],0.26,0.14]:['case',['boolean',['feature-state','sel'],false],0,['boolean',['feature-state','hov'],false],0.16,0.06]);
  map.setPaintProperty('zones-line','line-opacity',home?0.85:['case',['boolean',['feature-state','sel'],false],0,0.55]);
  P.forEach((p,i)=>map.setFeatureState({source:'zones',id:i},{sel:p===cur})); }
function zoneAt(pt){ const fs=map.queryRenderedFeatures(pt,{layers:['zones-fill']}); if(!fs.length) return null;
  return fs.map(f=>byId[f.properties.id]).filter(Boolean).sort((a,b)=>a.area-b.area)[0]||null; }
map.on('mousemove',e=>{ const p=zoneAt(e.point); const i=p&&p!==cur?p.i:null; if(i!==hovZ){ if(hovZ!==null) map.setFeatureState({source:'zones',id:hovZ},{hov:false}); hovZ=i; if(i!==null) map.setFeatureState({source:'zones',id:i},{hov:true}); }
  map.getCanvas().style.cursor=i!==null?'pointer':''; });
map.on('click',e=>{ const p=zoneAt(e.point); if(p&&p!==cur) select(p.id,{move:'reveal'}); });

/* ---------- camera: moves only when asked ---------- */
function pads(){ const v=seen(); return desk.matches?{top:40,bottom:40,left:40,right:40}:{top:v.y+16,bottom:v.H-v.b+16,left:16,right:16}; }
function frame(b,o={}){ map.fitBounds(LLB(b),{padding:pads(),maxZoom:ZL(o.maxZoom??2.25),linear:true,duration:reduce||o.animate===false?0:850,essential:true}); }
function reveal(x,y){ const v=seen(), A=map.project(toLL(x,y)); const m=40;
  if(A.x>=m&&A.x<=v.W-m&&A.y>=v.y+m&&A.y<=v.b-m) return false;
  const tx=Math.max(m,Math.min(v.W-m,A.x)), ty=Math.max(v.y+m,Math.min(v.b-m,A.y));
  map.panBy([A.x-tx,A.y-ty],{duration:reduce?0:450}); return true; }

/* a place tapped on the map: if any part of it is in sight the map does not move at all;
   only if it is completely hidden (under the card) the map slides just enough to show its nearest edge */
function revealZone(p){ const v=seen(); const ua=toU(map.unproject([0,v.y])), uc=toU(map.unproject([v.W,v.b]));
  const r=[Math.min(ua[0],uc[0]),Math.min(ua[1],uc[1]),Math.max(ua[0],uc[0]),Math.max(ua[1],uc[1])];
  const px=Math.abs(map.project(toLL(1,0)).x-map.project(toLL(0,0)).x), z=zoneVis(p,r,px); if(z&&z.a>600) return false;
  let bx0=1e9,by0=1e9,bx1=-1e9,by1=-1e9; for(const part of p.parts) for(const q of part){ bx0=Math.min(bx0,q[0]); by0=Math.min(by0,q[1]); bx1=Math.max(bx1,q[0]); by1=Math.max(by1,q[1]); }
  const cx=Math.max(bx0,Math.min((r[0]+r[2])/2,bx1)), cy=Math.max(by0,Math.min((r[1]+r[3])/2,by1)); return reveal(cx,cy); }

/* ---------- state ---------- */
let state='domani', cur=null, selK=-1, hovK=-1;
function setState(s){ state=s; root.dataset.state=s; $('.sw').setAttribute('aria-checked',s==='oggi'); if(map.getLayer('domani')) map.setPaintProperty('domani','raster-opacity',s==='oggi'?0:1); cull(0); }
$('.sw').addEventListener('click',()=>setState(state==='oggi'?'domani':'oggi'));
function hoverItem(k){ if(hovK===k) return; hovK=k; if(cur) $$('.c-items li',card).forEach(li=>li.classList.toggle('is-hov',li.id==='it-'+k)); cull(0); }

/* ---------- the card: a side panel on the computer, a sheet with three heights on the phone ---------- */
const DET=['peek','half','full'];
function sheetAt(d){ if(desk.matches) return; sheet.style.top=''; sheet.classList.remove('is-drag'); DET.forEach(x=>sheet.classList.toggle('is-'+x,x===d)); root.dataset.sheet=d; if(d==='peek') body.scrollTop=0; setTimeout(()=>cull(0),320); }
(function(){ let y0=0,yl=0,t0=0,drag=false,v=0,decided=false;
  const on=()=>!desk.matches;
  const H=()=>innerHeight, top=()=>sheet.getBoundingClientRect().top;
  const tops=()=>({peek:H()-(root.dataset.mode==='home'?Math.round(H()*0.44):176),half:Math.round(H()*0.5),full:0});
  sheet.addEventListener('touchstart',ev=>{ if(!on()||ev.touches.length>1) return; y0=yl=ev.touches[0].clientY; t0=top(); drag=false; decided=false; v=0; },{passive:true});
  sheet.addEventListener('touchmove',ev=>{ if(!on()) return; const y=ev.touches[0].clientY, dy=y-yl; yl=y; v=dy;
    if(!decided){ if(Math.abs(y-y0)<6) return; decided=true; const up=y<y0, full=sheet.classList.contains('is-full');
      drag=full?(!up&&body.scrollTop<=0):true; if(drag) sheet.classList.add('is-drag'); }
    if(!drag) return; ev.preventDefault(); sheet.style.top=Math.min(H()-90,Math.max(0,top()+dy))+'px'; },{passive:false});
  const end=()=>{ if(!drag) return; drag=false; const T=tops(), t=top(); let best='half';
    const list=root.dataset.mode==='home'?['peek','full']:DET;
    if(v<-6) best=list.find(d=>T[d]<t-10)||list[list.length-1]; else if(v>6){ best=[...list].reverse().find(d=>T[d]>t+10)||list[0]; }
    else best=list.reduce((a,d)=>Math.abs(T[d]-t)<Math.abs(T[a]-t)?d:a,list[0]);
    sheetAt(best); };
  sheet.addEventListener('touchend',end); sheet.addEventListener('touchcancel',end);
  $('.sheet__handle')?.addEventListener('click',()=>{ const d=root.dataset.sheet; sheetAt(d==='peek'?'half':d==='half'?'full':'peek'); });
})();
function openZoom(src){ const d=$('#zoom'), im=$('img',d); im.src=src; im.classList.remove('is-big'); d.showModal(); history.pushState({gcZoom:1},'',location.href); }
function track(id,title){ try{ const go=()=>window.goatcounter.count({path:'scheda/'+id,title:title,event:true});
  if(window.goatcounter&&window.goatcounter.count) go(); else setTimeout(()=>{ if(window.goatcounter&&window.goatcounter.count) go(); },2500); }catch(e){} }

function home(o={}){ cur=null; selK=-1; hovK=-1; root.dataset.mode='home'; paintZones(); $('.sec-btn').hidden=true; $('.x-btn').hidden=true; document.title='Global Casoretto · come potrebbe cambiare il quartiere';
  card.innerHTML=`${D.intro.def?`<div class="c-def"><p class="c-def__t">${esc(D.intro.def).replace(/^Global Casoretto/,'<strong>Global Casoretto</strong>')}</p></div>`:''}<p class="micro c-kick">Quartiere Casoretto · Milano, Municipio 3</p><h1 class="c-h1">${esc(D.intro.t)}</h1><p class="c-lede c-cta">${esc(D.intro.p).replace('Esplora la mappa','<strong>Esplora la mappa</strong>')}</p>
<div class="c-key">
<section><h2 class="micro">Più alberi</h2><dl class="c-facts" style="--n:2"><div><dt>380</dt><dd>nuovi alberi, circa</dd></div><div><dt>600</dt><dd>alberi che ci sono già, tutti conservati</dd></div></dl>
<p>Nessun albero viene tolto. Via Porpora, oggi senza alberi lungo la strada, ne riceve circa 190; via Casoretto diventa un filare continuo da piazza Durante alla ferrovia.</p></section>
<section><h2 class="micro">Più sicurezza</h2><dl class="c-facts" style="--n:2"><div><dt>4 km</dt><dd>di strade a 30 km/h o meno</dd></div><div><dt>5</dt><dd>nuovi semafori pedonali</dd></div></dl>
<p>Ciclabili protette su ogni via ridisegnata, marciapiedi liberi dalle auto, incroci rialzati e nuove piazze per chi cammina.</p></section>
</div>
<ul class="c-list c-list--home">${P.map(p=>`<li><button class="c-row" data-go="${p.id}"><span><strong>${esc(p.title)}</strong><span class="t">${esc(p.tag)}</span></span>${I.next}</button></li>`).join('')}</ul>`;
  nav.innerHTML=`<p class="c-hint">Tocca una zona sulla mappa per vedere come cambia.</p>`;
  $$('[data-go]',card).forEach(b=>b.addEventListener('click',()=>select(b.dataset.go,{move:'frame'})));
  body.scrollTop=0; sheetAt('peek');
  if(o.push!==false&&location.hash) history.pushState(null,'',location.pathname+location.search);
  if(o.frame) frame(D.home,{maxZoom:0,animate:o.animate}); cull(0); }
function placeHTML(p){
  const facts=p.facts.map(f=>`<div><dt>${esc(f[0])}</dt><dd>${esc(f[1])}</dd></div>`).join('');
  const items=p.items.map((it,k)=>{ const has=it.pts&&it.pts.length; const inner=`<strong>${esc(it.chip||it.title)}</strong><span class="t">${esc(it.text)}</span>`;
    return `<li id="it-${k}">${has?`<button class="c-item" data-k="${k}" aria-label="${esc(it.chip||it.title)}: mostra sulla mappa">${inner}</button>`:`<div class="c-item">${inner}</div>`}</li>`; }).join('');
  const fig=p.sec?`<figure class="c-sketch"><img src="${p.sec.src}" width="${p.sec.w}" height="${p.sec.h}" alt="Sezione della strada, oggi e con il progetto" loading="lazy"><figcaption><span>La sezione della strada: oggi e con il progetto</span><button class="c-zoom" type="button" data-full="${p.sec.full}">${I.out}<span>Schermo intero</span></button></figcaption></figure>`
    :p.sketch?`<figure class="c-sketch"><img src="${p.sketch.src}" width="${p.sketch.w}" height="${p.sketch.h}" alt="Disegno: ${esc(p.sketch.cap)}" loading="lazy"><figcaption><span>${esc(p.sketch.cap)}</span><button class="c-zoom" type="button" data-full="${p.sketch.full}">${I.out}<span>Schermo intero</span></button></figcaption></figure>`:'';
  return `<button class="c-back" type="button" data-a="home2">${I.prev}Tutti gli interventi</button>
<p class="micro c-kick">${esc(p.cat)} · ${p.i+1} di ${N}</p>
<div class="c-head"><h2 class="c-title">${esc(p.title)}</h2><button class="c-frame" type="button" data-a="frame" aria-label="Inquadra ${esc(p.title)} sulla mappa">${I.frame}<span>Inquadra</span></button></div><p class="c-tag">${esc(p.tag)}</p>
<p class="c-text c-intro">${esc(p.domani)}</p>
<dl class="c-facts" style="--n:${p.facts.length}">${facts}</dl>
${p.full?`<div class="c-links"><button class="c-link" data-a="full">Vedi tutta la via ${I.out}</button></div>`:''}
<h3 class="micro c-sub">Cosa trovi</h3><ul class="c-items">${items}</ul>
${fig}
${p.media?`<h3 class="micro c-sub">Materiali</h3>${p.media.map(m=>`<figure class="c-sketch c-media"><img src="${m.src}" width="${m.w}" height="${m.h}" alt="${esc(m.cap)}" loading="lazy"><figcaption><span>${esc(m.cap)}${m.credit?`<small class="c-credit">${esc(m.credit)}</small>`:''}</span><button class="c-zoom" type="button" data-full="${m.full}">${I.out}<span>Schermo intero</span></button></figcaption>${m.pdf?`<div class="c-links c-media__dl"><a class="c-link" href="${m.pdf}" download><span>Scarica la planimetria<small>PDF</small></span>${I.dl}</a></div>`:''}</figure>`).join('')}`:''}
${p.trees?`<details class="c-acc"><summary><span class="micro">Gli alberi</span><svg class="i c-acc__i" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 8l5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></summary><p class="c-text c-text--s">${esc(p.trees.intro)}</p><ul class="c-items">${p.trees.cards.map(t=>`<li><div class="c-item"><strong>${esc(t.title)}</strong><span class="t">${esc(t.text)}</span></div></li>`).join('')}</ul></details>`:''}
${p.pdf?`<h3 class="micro c-sub">Scarica</h3><div class="c-links"><a class="c-link" href="${p.pdf}" download><span>Scarica la tavola<small>PDF · ${p.pdfSize}</small></span>${I.dl}</a></div>`:''}`; }
/* move: 'frame' = the person chose the place from a list, the map shows it whole;
         'reveal' = tapped on the map, the map moves only if the place is hidden; false = never */
function select(id,o={}){ const p=byId[id]; if(!p) return; const changed=cur!==p; if(changed) track(id,p.title);
  cur=p; selK=-1; hovK=-1; root.dataset.mode='place'; paintZones();
  card.innerHTML=placeHTML(p); const nx=P[(p.i+1)%N];
  nav.innerHTML=`<button class="btn btn--grow" data-a="next"><span class="nx"><small>Prossimo</small>${esc(nx.name)}</span>${I.next}</button>`;
  $('[data-a="home2"]',card).onclick=()=>home();
  $('[data-a="frame"]',card).onclick=()=>{ if(!desk.matches) sheetAt('peek'); setTimeout(()=>frame(p.view),desk.matches?0:330); };
  $$('.c-zoom',card).forEach(z=>{ z.addEventListener('click',()=>openZoom(z.dataset.full)); const im=z.closest('figure').querySelector('img'); im.style.cursor='zoom-in'; im.addEventListener('click',()=>openZoom(z.dataset.full)); });
  $('.x-btn').hidden=false;
  const sb=$('.sec-btn'); sb.hidden=!p.sec||p.id==='largo-gemito'; if(p.sec) sb.onclick=()=>openZoom(p.sec.full);
  $$('button.c-item',card).forEach(b=>{ const k=+b.dataset.k; b.addEventListener('click',()=>focusItem(p,k,false)); b.addEventListener('mouseenter',()=>hoverItem(k)); b.addEventListener('mouseleave',()=>hoverItem(-1)); b.addEventListener('focus',()=>hoverItem(k)); b.addEventListener('blur',()=>hoverItem(-1)); });
  const fb=$('[data-a="full"]',card); if(fb) fb.onclick=()=>frame(p.full,{maxZoom:1});
  $('[data-a="next"]',nav).onclick=()=>select(nx.id,{move:'frame'});
  body.scrollTop=0; document.title=p.title+' · Global Casoretto';
  if(window.__dbg) console.log('select',id,JSON.stringify(o),map.getZoom());
  if(o.push!==false&&location.hash!=='#'+id) history.pushState(null,'','#'+id);
  const mv=o.move===undefined?'frame':o.move;
  if(!desk.matches) sheetAt(mv==='frame'?'half':'peek');
  setTimeout(()=>{ if(mv==='frame') frame(p.view,{animate:o.animate}); else if(mv==='reveal') revealZone(p); cull(0); },desk.matches||o.animate===false?0:330); }
/* an item chosen in the card lights up on the map; the map scrolls only if the item is out of sight,
   and zooms in only as much as needed for its label to appear */
function focusItem(p,k,fromMap){ const it=p.items[k]; selK=k; setState('domani');
  $$('.c-items li',card).forEach(li=>li.classList.toggle('is-on',li.id==='it-'+k));
  if(fromMap){ const li=$('#it-'+k,card); if(li) li.scrollIntoView({block:'nearest',behavior:reduce?'auto':'smooth'}); cull(0); return; }
  const pt=it.pts[0], T=(pt[2]&&pt[2].length)?pt[2][0]:pt;
  const go=()=>{ const fz=fitZoom(p.view); if(map.getZoom()<fz-0.6){ const v=seen(); map.easeTo({center:toLL(T[0],T[1]),zoom:fz,offset:[0,(v.y-(v.H-v.b))/2],duration:reduce?0:600}); }
    else reveal(T[0],T[1]); cull(0); };
  if(!desk.matches&&root.dataset.sheet!=='peek'){ sheetAt('peek'); setTimeout(go,330); } else go(); }

/* ---------- menu, buttons, history ---------- */
$('.zoom__x').addEventListener('click',()=>$('#zoom').close());
$('#zoom').addEventListener('close',()=>{ if(history.state&&history.state.gcZoom) history.back(); });
$('#zoom img').addEventListener('click',e=>e.currentTarget.classList.toggle('is-big'));
$('.x-btn').addEventListener('click',()=>home());
const lgb=$('.lg-btn'); lgb.addEventListener('click',()=>{ const on=root.dataset.lg!=='1'; root.dataset.lg=on?'1':'0'; lgb.setAttribute('aria-expanded',on); cull(0); });
const menu=$('#menu');
$('.menu-btn').addEventListener('click',()=>{ $('#menu-list').innerHTML=`<ul class="c-list">${P.map(p=>`<li><button class="c-row" data-go="${p.id}"><span><strong>${esc(p.title)}</strong><span class="t">${esc(p.tag)}</span></span>${I.next}</button></li>`).join('')}</ul>`;
  $$('[data-go]',menu).forEach(b=>b.addEventListener('click',()=>{ menu.close(); select(b.dataset.go,{move:'frame'}); })); menu.showModal(); });
$('.menu__close').addEventListener('click',()=>menu.close());
$('.zb-in').addEventListener('click',()=>map.zoomIn({duration:250})); $('.zb-out').addEventListener('click',()=>map.zoomOut({duration:250}));
$('.home-btn').addEventListener('click',()=>{ if(!desk.matches) sheetAt('peek'); frame(D.home,{maxZoom:0}); });
$('.brand').addEventListener('click',e=>{ e.preventDefault(); home(); });
const alias=h=>h==='via-accademia'?'san-materno':h;
addEventListener('popstate',()=>{ const d=$('#zoom'); if(d.open){ d.close(); return; } const h=alias(location.hash.slice(1)); if(byId[h]) select(h,{move:'reveal',push:false}); else home({push:false}); });
addEventListener('resize',()=>{ LBL.forEach(g=>{ g.w=0; }); cull(); });
if(document.fonts&&document.fonts.ready) document.fonts.ready.then(()=>{ LBL.forEach(g=>{ g.w=0; }); cull(0); });
map.on('load',()=>{ setState('domani'); const h0=alias(location.hash.slice(1)); if(byId[h0]) select(h0,{move:'frame',animate:false,push:false}); else home({push:false}); cull(0); });
})();
