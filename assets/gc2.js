/* Global Casoretto · bozza "mappa-indice + pagina per intervento", pensata per il telefono.
   1. La pagina iniziale è una mappa con le otto zone e la lista: si sceglie dove andare.
   2. Ogni intervento ha la sua pagina: confronto oggi/domani a cursore, la pianta da esplorare
      (resta dentro la zona, non porta altrove), cosa trovi, sezione, materiali.
   Le mappe si muovono solo con le dita della persona; nessuna animazione decide al suo posto. */
(()=>{
const D=window.GC_DATA, ML=window.maplibregl, $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const [X0,Y0,X1,Y1]=D.extent, P=D.places, N=P.length;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches, desk=matchMedia('(min-width: 900px)');
const root=document.body, vIndex=$('#v-index'), vPage=$('#v-page');
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const I={
  next:'<svg class="i" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11M11 5l5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  prev:'<svg class="i" viewBox="0 0 20 20" aria-hidden="true"><path d="M16 10H5M9 5l-5 5 5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  out:'<svg class="i" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 8V3h5M17 12v5h-5M12 3h5v5M8 17H3v-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  dl:'<svg class="i" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3v10M5.5 9l4.5 4.5L14.5 9M4 17h12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  share:'<svg class="i" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 13V3M6 7l4-4 4 4M4 11v6h12v-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  plus:'<svg class="i" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 4v12M4 10h12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  minus:'<svg class="i" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  frame:'<svg class="i" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 7V3h4M13 3h4v4M17 13v4h-4M7 17H3v-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};
const HERO={"piazza-durante":[382.9,104.0,812.1,426.0],"via-casoretto":[650.2,245.8,994.8,504.2],"san-materno":[866.4,175.1,1348.7,536.9],"cinema":[958.1,118.5,1261.9,346.4],"viale-lombardia":[456.2,644.0,738.8,856.0],"via-teodosio":[1472.0,538.4,1783.0,771.6],"via-porpora":[896.9,897.7,1183.1,1112.3],"largo-gemito":[1984.3,214.4,2245.7,410.6]};

/* ---------- geometry: map units <-> a small patch of web mercator ---------- */
const K=12, OX=2048, OY=2048, Q=2**K;
const toLL=(x,y)=>new ML.MercatorCoordinate((OX+(x-X0)/2048)/Q,(OY+(y-Y0)/2048)/Q).toLngLat();
const toU=ll=>{ const m=ML.MercatorCoordinate.fromLngLat(ll); return [X0+(m.x*Q-OX)*2048,Y0+(m.y*Q-OY)*2048]; };
const LLB=b=>{ const a=toLL(b[0],b[3]), c=toLL(b[2],b[1]); return [[a.lng,a.lat],[c.lng,c.lat]]; };
const LZ=Z=>Z-K-2;
const grow=(b,f,m=0)=>{ const w=b[2]-b[0], h=b[3]-b[1]; return [b[0]-w*f-m,b[1]-h*f-m,b[2]+w*f+m,b[3]+h*f+m]; };

/* ---------- tiles: the existing pyramid, every tile opaque ---------- */
const TS=devicePixelRatio>=1.5?128:256;
const idx={}; for(const k of ['oggi','domani']){ idx[k]={}; for(const z in D.tiles[k]) idx[k][z]=new Set(D.tiles[k][z]); }
const SOLID=(()=>{ const c=document.createElement('canvas'); c.width=c.height=256; const g=c.getContext('2d'); g.fillStyle='#e9edff'; g.fillRect(0,0,256,256);
  const b=atob(c.toDataURL('image/png').split(',')[1]); const u=new Uint8Array(b.length); for(let i=0;i<b.length;i++) u[i]=b.charCodeAt(i); return u.buffer; })();
const has=(f,z,x,y)=>{ if(f==='oggi'&&z<=5) return true; const s=idx[f][z]; return !!(s&&s.has(x+'_'+y)); };
const bmp=new Map();
async function bitmap(z,x,y,signal){ const k=z+'/'+x+'/'+y; if(bmp.has(k)) return bmp.get(k);
  const pr=(async()=>{ if(has('oggi',z,x,y)){ const r=await fetch(`tiles/oggi/${z}/${x}/${y}.webp`,{signal}); if(!r.ok) return null; return await createImageBitmap(await r.blob()); }
    if(z<=0) return null; const par=await bitmap(z-1,x>>1,y>>1,signal); if(!par) return null;
    const h=par.width/2, cv=new OffscreenCanvas(256,256), c=cv.getContext('2d'); c.drawImage(par,(x&1)*h,(y&1)*h,h,h,0,0,256,256); return cv.transferToImageBitmap(); })();
  bmp.set(k,pr); if(bmp.size>400) bmp.delete(bmp.keys().next().value); pr.catch(()=>bmp.delete(k)); return pr; }
async function oggiTile(z,x,y,signal){
  if(z<=5){ const r=await fetch(`tiles/oggi/${z}/${x}/${y}.webp`,{signal}); return r.ok?await r.arrayBuffer():SOLID.slice(0); }
  if(has('oggi',z,x,y)){ const r=await fetch(`tiles/oggi/${z}/${x}/${y}.webp`,{signal}); if(r.ok) return await r.arrayBuffer(); }
  if(typeof OffscreenCanvas==='undefined') return SOLID.slice(0);
  const b=await bitmap(z,x,y,signal); if(!b) return SOLID.slice(0);
  const cv=new OffscreenCanvas(256,256); cv.getContext('2d').drawImage(b,0,0,256,256); return await (await cv.convertToBlob({type:'image/png'})).arrayBuffer(); }
ML.addProtocol('gcz',async(params,ab)=>{ const m=params.url.match(/^gcz:\/\/(\w+)\/(\d+)\/(\d+)\/(\d+)/); if(!m) return {data:SOLID.slice(0)};
  const s=m[1], z=+m[2]-K, n=2**z, x=+m[3]-OX*n, y=+m[4]-OY*n, signal=ab&&ab.signal; if(z<0||x<0||y<0||z>6||x>=n*2||y>=n*2) return {data:SOLID.slice(0)};
  try{ if(s==='domani'&&has('domani',z,x,y)){ const r=await fetch(`tiles/domani/${z}/${x}/${y}.webp`,{signal}); if(r.ok) return {data:await r.arrayBuffer()}; }
    return {data:await oggiTile(z,x,y,signal)}; }
  catch(e){ if(e&&e.name==='AbortError') throw e; return {data:SOLID.slice(0)}; } });

/* ---------- places ---------- */
const byId={}; P.forEach((p,i)=>{ p.i=i; byId[p.id]=p; p.parts=Array.isArray(p.dom[0][0])?p.dom:[p.dom];
  p.area=p.parts.reduce((a,r)=>{ let s=0; for(let k=0;k<r.length;k++){ const u=r[k], v=r[(k+1)%r.length]; s+=u[0]*v[1]-v[0]*u[1]; } return a+Math.abs(s/2); },0);
  p.rank={}; [...new Set(p.items.map((it,k)=>it.chip&&it.pts&&it.pts.length?k:-1).filter(k=>k>=0))].sort((a,b)=>p.items[a].pr-p.items[b].pr).forEach((k,i)=>{ p.rank[k]=i; }); });
const ring=r=>{ const o=r.map(q=>{ const l=toLL(q[0],q[1]); return [l.lng,l.lat]; }); const a=o[0], b=o[o.length-1]; if(a[0]!==b[0]||a[1]!==b[1]) o.push(a); return o; };
const zonesGJ={type:'FeatureCollection',features:P.map((p,i)=>({type:'Feature',id:i,properties:{id:p.id},geometry:p.parts.length>1?{type:'MultiPolygon',coordinates:p.parts.map(r=>[ring(r)])}:{type:'Polygon',coordinates:[ring(p.parts[0])]}}))};
const LOCALE={'CooperativeGesturesHandler.WindowsHelpText':'Usa Ctrl + rotellina per ingrandire la mappa','CooperativeGesturesHandler.MacHelpText':'Usa ⌘ + rotellina per ingrandire la mappa','CooperativeGesturesHandler.MobileHelpText':'Usa due dita per muovere la mappa'};
function mkMap(el,o){ const style={version:8,sources:{
    oggi:{type:'raster',tiles:['gcz://oggi/{z}/{x}/{y}'],tileSize:TS,minzoom:K,maxzoom:K+6},
    domani:{type:'raster',tiles:['gcz://domani/{z}/{x}/{y}'],tileSize:TS,minzoom:K,maxzoom:K+6}},
  layers:[{id:'bg',type:'background',paint:{'background-color':'#e9edff'}},{id:'oggi',type:'raster',source:'oggi',paint:{'raster-fade-duration':100}},
    {id:'domani',type:'raster',source:'domani',paint:{'raster-fade-duration':100,'raster-opacity':1,'raster-opacity-transition':{duration:400}}}]};
  const m=new ML.Map(Object.assign({container:el,style,renderWorldCopies:false,attributionControl:false,dragRotate:false,pitchWithRotate:false,touchPitch:false,boxZoom:false,fadeDuration:100,locale:LOCALE,
    cooperativeGestures:!desk.matches},o));
  m.touchZoomRotate.disableRotation(); m.keyboard.disableRotation(); return m; }

/* ---------- labels: placed next to what they name, in the first free spot, never overlapping ---------- */
function Labels(map){ const layer=document.createElement('div'); layer.className='gl-layer'; map.getCanvasContainer().appendChild(layer);
  const L=[]; let dragT=0; map.on('dragstart',()=>{ dragT=Date.now(); }); map.on('zoomstart',()=>{ dragT=Date.now(); });
  const api={L,layer,
    add(kind,text,o={}){ const el=document.createElement('div'); el.className='gl gl--'+kind+(o.cls?' '+o.cls:'')+' is-off';
      const tag=o.click?'button':'span'; el.innerHTML=`<svg class="gl__ld" width="1" height="1" aria-hidden="true"></svg><${tag}${o.click?' type="button"':''} class="gl__t"${o.rot?` style="--rot:${o.rot}deg"`:''}>${esc(text)}</${tag}>`;
      layer.appendChild(el); const t=el.lastElementChild; const g=Object.assign({k:kind,el,t,sv:el.firstElementChild,pos:-1,vis:false,w:0,h:0,ll:o.at?toLL(o.at[0],o.at[1]):null},o.data||{});
      if(o.click) t.addEventListener('click',e=>{ e.stopPropagation(); if(Date.now()-dragT<250) return; o.click(); });
      L.push(g); return g; },
    vis(g,v){ v=!!v; if(g.vis===v) return; g.vis=v; g.el.classList.toggle('is-off',!v); },
    dims(g){ if(!g.w){ g.w=g.t.offsetWidth; g.h=g.t.offsetHeight; } return [g.w,g.h]; },
    reset(){ L.forEach(g=>{ g.w=0; }); } };
  map.on('move',()=>{ for(const g of L){ if(!g.vis||!g.ll) continue; const p=map.project(g.ll); g.el.style.transform=`translate(${p.x}px,${p.y}px)`; } });
  return api; }
const rectAt=(A,dx,dy,w,h)=>({x:A.x+dx,y:A.y+dy,r:A.x+dx+w,b:A.y+dy+h});
const nearPt=(r,p)=>({x:Math.max(r.x,Math.min(p.x,r.r)),y:Math.max(r.y,Math.min(p.y,r.b))});
const ring8=(w,h,g)=>[[g,-h/2],[-g-w,-h/2],[-w/2,-g-h],[-w/2,g],[g*.7,-g*.7-h],[-g*.7-w,-g*.7-h],[g*.7,g*.7],[-g*.7-w,g*.7]];
function clipPoly(pts,r){ const E=[[0,r[0],1],[0,r[2],-1],[1,r[1],1],[1,r[3],-1]]; let o=pts;
  for(const [ax,v,sg] of E){ const inp=o; o=[]; const ins=q=>sg*(q[ax]-v)>=0;
    for(let i=0;i<inp.length;i++){ const a=inp[i], c=inp[(i+1)%inp.length], ia=ins(a), ic=ins(c);
      if(ia) o.push(a); if(ia!==ic){ const t=(v-a[ax])/(c[ax]-a[ax]); o.push([a[0]+t*(c[0]-a[0]),a[1]+t*(c[1]-a[1])]); } }
    if(o.length<3) return null; } return o; }
function inPoly(q,Pp){ let c=false; for(let i=0,j=Pp.length-1;i<Pp.length;j=i++){ const a=Pp[i],b=Pp[j]; if(((a[1]>q[1])!==(b[1]>q[1]))&&(q[0]<(b[0]-a[0])*(q[1]-a[1])/(b[1]-a[1])+a[0])) c=!c; } return c; }
function centroid(o){ let A=0,cx=0,cy=0; for(let i=0;i<o.length;i++){ const a=o[i], c=o[(i+1)%o.length], k=a[0]*c[1]-c[0]*a[1]; A+=k; cx+=(a[0]+c[0])*k; cy+=(a[1]+c[1])*k; }
  return Math.abs(A)<1e-6?null:[cx/(3*A),cy/(3*A),Math.abs(A)/2]; }
function zoneVis(p,r,px){ let best=null; for(const part of p.parts){ const o=clipPoly(part,r), g=o&&centroid(o); if(g&&(!best||g[2]>best.g[2])) best={o,g}; }
  if(!best) return null; let q=[best.g[0],best.g[1]]; if(!inPoly(q,best.o)){ let bd=1e9; for(const v of best.o){ const d=(v[0]-q[0])**2+(v[1]-q[1])**2; if(d<bd){ bd=d; q=v; } } }
  let x0=1e9,x1=-1e9; for(const v of best.o){ x0=Math.min(x0,v[0]); x1=Math.max(x1,v[0]); } return {q,a:best.g[2]*px*px,wpx:(x1-x0)*px}; }
function layoutFor(map,lab,o){ const c=map.getContainer(), W=c.clientWidth, H=c.clientHeight, M=6, mr=c.getBoundingClientRect(), taken=[];
  for(const e of $$(o.obst||'.mbtn,.m-lg,.m-lgb',c.parentElement)){ if(!e.offsetParent) continue; const r=e.getBoundingClientRect(); if(r.width&&r.height) taken.push({x:r.left-mr.left-6,y:r.top-mr.top-6,r:r.right-mr.left+6,b:r.bottom-mr.top+6}); }
  const fits=r=>r.x>=M&&r.y>=M&&r.r<=W-M&&r.b<=H-M&&!taken.some(q=>r.x<q.r+3&&r.r>q.x-3&&r.y<q.b+2&&r.b>q.y-2);
  const inV=A=>A.x>=0&&A.y>=0&&A.x<=W&&A.y<=H;
  const put=(g,A,r,lines,dots)=>{ g.ll=map.unproject([A.x,A.y]); g.el.style.transform=`translate(${A.x}px,${A.y}px)`; g.t.style.left=(r.x-A.x)+'px'; g.t.style.top=(r.y-A.y)+'px';
    g.sv.innerHTML=lines.map(([a,b])=>`<line x1="${a.x-A.x}" y1="${a.y-A.y}" x2="${b.x-A.x}" y2="${b.y-A.y}"/>`).join('')+(dots||[]).map(d=>`<circle cx="${d.x-A.x}" cy="${d.y-A.y}" r="3"/>`).join(''); };
  const tryPut=(g,A,cands,lead,dots,force)=>{ const [w,h]=lab.dims(g); if(!w){ lab.vis(g,false); return; }
    const order=g.pos>=0&&g.pos<cands.length?[g.pos,...cands.keys()]:[...cands.keys()];
    for(const i of order){ const cd=cands[i]; if(!cd) continue; const r=rectAt(A,cd[0],cd[1],w,h);
      if(fits(r)||force){ taken.push(r); g.pos=i; const ls=[]; if(lead) for(const T of (dots&&dots.length?dots:[A])){ const n=nearPt(r,T); if(Math.hypot(n.x-T.x,n.y-T.y)>6) ls.push([n,T]); }
        put(g,A,r,ls,lead?dots:null); lab.vis(g,true); return; } }
    g.pos=-1; lab.vis(g,false); };
  const ua=toU(map.unproject([0,0])), uc=toU(map.unproject([W,H])), view=[Math.min(ua[0],uc[0]),Math.min(ua[1],uc[1]),Math.max(ua[0],uc[0]),Math.max(ua[1],uc[1])];
  const P2=(x,y)=>map.project(toLL(x,y)), px=Math.abs(P2(1,0).x-P2(0,0).x);
  if(o.place){ const p=o.place; const rel=map.getZoom()-o.fitZ, lim=rel<-0.6?3:rel<0.4?5:rel<1.1?9:99;
    const hi=g=>g.it===o.sel;
    const chips=lab.L.filter(g=>g.k==='chip').sort((a,b)=>(hi(a)?-1:0)-(hi(b)?-1:0)||a.pr-b.pr);
    for(const g of chips){ g.el.classList.toggle('is-sel',hi(g)); if(g.p!==p||(!hi(g)&&(p.rank[g.it]??0)>=lim)){ lab.vis(g,false); continue; }
      const pt=P2(g.pt[0],g.pt[1]); const [w,h]=lab.dims(g);
      if(g.tg.length){ const T=g.tg.map(t=>P2(t[0],t[1])), A=T[0]; if(!inV(A)){ lab.vis(g,false); continue; }
        const d={x:pt.x-A.x,y:pt.y-A.y}, cands=[]; if(Math.hypot(d.x,d.y)<110) cands.push([d.x-w/2,d.y-h/2]); cands.push(...ring8(w,h,9),...ring8(w,h,26)); tryPut(g,A,cands,true,T,hi(g)); }
      else { if(!inV(pt)){ lab.vis(g,false); continue; } tryPut(g,pt,[[-w/2,-h/2],[-w/2,-h*1.5-2],[-w/2,h/2+2],[-w-6,-h/2],[6,-h/2]],false,null,hi(g)); } } }
  if(o.zones){ for(const g of lab.L.filter(g=>g.k==='zone')){ const p=g.p, v=zoneVis(p,view,px); if(!v){ lab.vis(g,false); continue; } const [w,h]=lab.dims(g); if(!w){ lab.vis(g,false); continue; }
      if(v.a>=7000&&v.wpx>w+20){ tryPut(g,P2(v.q[0],v.q[1]),[[-w/2,-h/2],[-w/2,-h*1.6],[-w/2,h*.6],[-w-8,-h/2],[8,-h/2]],false,null,false); }
      else { const an=P2(p.anchor[0],p.anchor[1]), A=inV(an)?an:P2(v.q[0],v.q[1]); tryPut(g,A,[...ring8(w,h,12),...ring8(w,h,34),...ring8(w,h,60)],true,[A],false); } } }
  const z=LZ(map.getZoom()); for(const g of lab.L){ if(g.k!=='st') continue; const need=g.len>=900?-1.4:g.len>=350?-0.8:g.len>=160?0:0.6;
    if(z<need){ lab.vis(g,false); continue; } const A=map.project(g.ll); if(!inV(A)){ lab.vis(g,false); continue; }
    g.el.style.transform=`translate(${A.x}px,${A.y}px)`; lab.vis(g,true); const r0=g.t.getBoundingClientRect();
    const r={x:r0.left-mr.left,y:r0.top-mr.top,r:r0.right-mr.left,b:r0.bottom-mr.top}; if(fits(r)) taken.push(r); else lab.vis(g,false); } }
const debounce=(f,ms)=>{ let t=0; return (d=ms)=>{ clearTimeout(t); t=setTimeout(()=>requestAnimationFrame(f),d); }; };

/* ---------- 1. index: the map of the eight places and the list ---------- */
let ixMap=null, ixLab=null;
function initIndex(){
  $('#ix-body').innerHTML=`<p class="micro c-kick">Quartiere Casoretto · Milano, Municipio 3</p><h1 class="c-h1">${esc(D.intro.t)}</h1>
<p class="c-lede">Otto proposte di concept con piazze senza auto, strade più sicure e più alberi. Scegli un intervento, sulla mappa o qui sotto, per vedere com'è oggi e come potrebbe diventare.</p>
<ul class="ix-list">${P.map(p=>`<li><a class="ix-card" href="prova/#${p.id}"><img src="img/z/${p.id}/thumb.webp" width="120" height="90" alt="" loading="lazy"><span class="ix-card__t"><small class="micro">${p.i+1} · ${esc(p.cat)}</small><strong>${esc(p.title)}</strong><span>${esc(p.tag)}</span></span>${I.next}</a></li>`).join('')}</ul>
${D.intro.def?`<div class="c-def ix-def"><p class="c-def__t">${esc(D.intro.def).replace(/^Global Casoretto/,'<strong>Global Casoretto</strong>')}</p></div>`:''}
<div class="c-key">
<section><h2 class="micro">Più alberi</h2><dl class="c-facts" style="--n:2"><div><dt>380</dt><dd>nuovi alberi, circa</dd></div><div><dt>600</dt><dd>alberi che ci sono già, tutti conservati</dd></div></dl></section>
<section><h2 class="micro">Più sicurezza</h2><dl class="c-facts" style="--n:2"><div><dt>4 km</dt><dd>di strade a 30 km/h o meno</dd></div><div><dt>5</dt><dd>nuovi semafori pedonali</dd></div></dl></section>
</div>`;
  $$('.ix-card').forEach(a=>a.addEventListener('click',e=>{ e.preventDefault(); go(a.getAttribute('href').split('#')[1]); }));
  ixMap=mkMap('map-ix',{bounds:LLB(D.home),fitBoundsOptions:{padding:16},minZoom:K-1,maxZoom:K+5.4,maxBounds:LLB(grow([X0,Y0,X1,Y1],0.05))});
  ixLab=Labels(ixMap);
  for(const p of P) ixLab.add('zone',p.name,{click:()=>go(p.id),data:{p}});
  for(const s of D.streets) ixLab.add('st',s.t,{rot:s.a,at:[s.x,s.y],data:{len:s.len}});
  const lay=debounce(()=>layoutFor(ixMap,ixLab,{zones:true}),60);
  ixMap.on('load',()=>{ ixMap.addSource('zones',{type:'geojson',data:zonesGJ});
    ixMap.addLayer({id:'zones-fill',type:'fill',source:'zones',paint:{'fill-color':'#1c44ff','fill-opacity':['case',['boolean',['feature-state','hov'],false],0.28,0.16]}});
    ixMap.addLayer({id:'zones-line',type:'line',source:'zones',paint:{'line-color':'#1c44ff','line-width':1.6,'line-opacity':0.9}}); lay(0); });
  let hov=null;
  ixMap.on('mousemove',e=>{ const p=zoneAt(ixMap,e.point), i=p?p.i:null; if(i!==hov){ if(hov!==null) ixMap.setFeatureState({source:'zones',id:hov},{hov:false}); hov=i; if(i!==null) ixMap.setFeatureState({source:'zones',id:i},{hov:true}); } ixMap.getCanvas().style.cursor=i!==null?'pointer':''; });
  ixMap.on('click',e=>{ const p=zoneAt(ixMap,e.point); if(p) go(p.id); });
  ixMap.on('moveend',()=>lay()); ixMap.on('resize',()=>{ ixLab.reset(); lay(); });
  addMapButtons(ixMap,{home:()=>ixMap.fitBounds(LLB(D.home),{padding:16,duration:reduce?0:600})});
  if(document.fonts) document.fonts.ready.then(()=>{ ixLab.reset(); lay(0); }); }
function zoneAt(map,pt){ if(!map.getLayer('zones-fill')) return null; const fs=map.queryRenderedFeatures(pt,{layers:['zones-fill']}); if(!fs.length) return null;
  return fs.map(f=>byId[f.properties.id]).filter(Boolean).sort((a,b)=>a.area-b.area)[0]||null; }
function addMapButtons(map,o){ const c=map.getContainer(), b=document.createElement('div'); b.className='mbtns';
  b.innerHTML=`${o.home?`<button class="rbtn mbtn" type="button" data-b="home" aria-label="${o.homeLabel||'Vista d’insieme'}">${I.frame}</button>`:''}<button class="rbtn mbtn" type="button" data-b="in" aria-label="Ingrandisci">${I.plus}</button><button class="rbtn mbtn" type="button" data-b="out" aria-label="Riduci">${I.minus}</button>`;
  c.appendChild(b); $('[data-b="in"]',b).onclick=()=>map.zoomIn({duration:250}); $('[data-b="out"]',b).onclick=()=>map.zoomOut({duration:250}); if(o.home) $('[data-b="home"]',b).onclick=o.home; }

/* ---------- 2. page of one intervention ---------- */
let zMap=null, zLab=null, cur=null, sel=-1, zFit=0, zLay=null;
function ensureZoneMap(){ if(zMap) return;
  const el=$('#map-z'); zMap=mkMap(el,{bounds:LLB(HERO[cur.id]),minZoom:K-1,maxZoom:K+5.4}); zLab=Labels(zMap);
  for(const p of P) p.items.forEach((it,k)=>{ if(!it.chip) return; (it.pts||[]).forEach((pt,pi)=>{ const lab=it.chips?it.chips[pi]:it.chip; if(!lab) return;
    const tg=(pt[2]||[]).filter(t=>Math.hypot(t[0]-pt[0],t[1]-pt[1])>2);
    zLab.add('chip',lab,{click:()=>pick(k,'map'),data:{p,it:k,pr:it.pr,pt,tg}}); }); });
  for(const s of D.streets) zLab.add('st',s.t,{rot:s.a,at:[s.x,s.y],data:{len:s.len}});
  zLay=debounce(()=>{ if(cur) layoutFor(zMap,zLab,{place:cur,fitZ:zFit,sel}); },60);
  addMapButtons(zMap,{homeLabel:'Inquadra la zona',home:()=>{ if(cur) zMap.fitBounds(LLB(HERO[cur.id]),{padding:8,duration:reduce?0:500}); }});
  zMap.on('moveend',()=>zLay()); zMap.on('resize',()=>{ zLab.reset(); zLay(); });
  if(document.fonts) document.fonts.ready.then(()=>{ zLab.reset(); zLay(0); }); }
function pageHTML(p){
  const facts=p.facts.map(f=>`<div><dt>${esc(f[0])}</dt><dd>${esc(f[1])}</dd></div>`).join('');
  const items=p.items.map((it,k)=>{ const has=it.chip&&it.pts&&it.pts.length; const inner=`<strong>${esc(it.chip||it.title)}</strong><span class="t">${esc(it.text)}</span>`;
    return `<li id="it-${k}">${has?`<button class="c-item" data-k="${k}" aria-label="${esc(it.chip||it.title)}: mostra sulla pianta">${inner}</button>`:`<div class="c-item">${inner}</div>`}</li>`; }).join('');
  const fig=p.sec?{src:p.sec.src,w:p.sec.w,h:p.sec.h,full:p.sec.full,cap:'La sezione della strada: oggi e con il progetto'}:p.sketch?{src:p.sketch.src,w:p.sketch.w,h:p.sketch.h,full:p.sketch.full,cap:p.sketch.cap}:null;
  const figure=f=>`<figure class="c-sketch"><img src="${f.src}" width="${f.w}" height="${f.h}" alt="${esc(f.cap)}" loading="lazy" data-full="${f.full}"><figcaption><span>${esc(f.cap)}${f.credit?`<small class="c-credit">${esc(f.credit)}</small>`:''}</span><button class="c-zoom" type="button" data-full="${f.full}">${I.out}<span>Schermo intero</span></button></figcaption>${f.pdf?`<div class="c-links c-media__dl"><a class="c-link" href="${f.pdf}" download><span>Scarica la planimetria<small>PDF</small></span>${I.dl}</a></div>`:''}</figure>`;
  const nx=P[(p.i+1)%N];
  return `<div class="pg-bar"><button class="pg-back" type="button" data-a="back">${I.prev}<span>Tutti gli interventi</span></button><button class="rbtn pg-share" type="button" data-a="share" aria-label="Condividi questo intervento">${I.share}</button></div>
<div class="pg">
<header class="pg-head"><p class="micro c-kick">${esc(p.cat)} · ${p.i+1} di ${N}</p><h1 class="c-title">${esc(p.title)}</h1><p class="c-tag">${esc(p.tag)}</p></header>
<section class="pg-cmp" aria-label="Confronto: com'è oggi e come potrebbe diventare">
<div class="cmp" style="--x:50%"><img class="cmp__a" src="img/z/${p.id}/oggi-1600.webp" srcset="img/z/${p.id}/oggi-800.webp 800w, img/z/${p.id}/oggi-1600.webp 1600w" sizes="(min-width:900px) 560px, 100vw" width="1600" height="1200" alt="La zona com'è oggi">
<img class="cmp__b" src="img/z/${p.id}/domani-1600.webp" srcset="img/z/${p.id}/domani-800.webp 800w, img/z/${p.id}/domani-1600.webp 1600w" sizes="(min-width:900px) 560px, 100vw" width="1600" height="1200" alt="La zona con il progetto">
<span class="cmp__l cmp__l--a">Oggi</span><span class="cmp__l cmp__l--b">Con il progetto</span>
<span class="cmp__h" aria-hidden="true"><span class="cmp__k">${I.prev}${I.next}</span></span>
<input class="cmp__r" type="range" min="0" max="100" value="50" aria-label="Sposta il confronto tra oggi e il progetto"></div>
<p class="cmp__hint">Trascina per confrontare</p></section>
<div class="pg-text"><p class="c-text c-intro">${esc(p.domani)}</p><dl class="c-facts" style="--n:${p.facts.length}">${facts}</dl></div>
<section class="pg-map" aria-label="La pianta da esplorare"><h2 class="micro c-sub">La pianta</h2>
<div class="zwrap"><div id="map-z" class="g2-map" role="application" aria-label="Pianta di ${esc(p.title)}"></div>
<button class="m-lgb" type="button" aria-expanded="false">Legenda</button><div class="m-lg" hidden></div></div>
<div class="zinfo" id="zinfo" aria-live="polite"><p class="zinfo__hint">Tocca un'etichetta sulla pianta, o una voce qui sotto, per leggere di più.</p></div></section>
<section class="pg-items"><h2 class="micro c-sub">Cosa trovi</h2><ul class="c-items">${items}</ul></section>
${fig?`<section class="pg-fig">${figure(fig)}</section>`:''}
${p.media?`<section class="pg-media"><h2 class="micro c-sub">Materiali</h2>${p.media.map(m=>figure({src:m.src,w:m.w,h:m.h,full:m.full,cap:m.cap,credit:m.credit,pdf:m.pdf})).join('')}</section>`:''}
${p.pdf?`<section class="pg-dl"><h2 class="micro c-sub">Scarica</h2><div class="c-links"><a class="c-link" href="${p.pdf}" download><span>Scarica la tavola<small>PDF · ${esc(p.pdfSize)}</small></span>${I.dl}</a></div></section>`:''}
<nav class="pg-next"><a class="btn btn--grow" href="prova/#${nx.id}" data-go="${nx.id}"><span class="nx"><small>Prossimo intervento</small>${esc(nx.title)}</span>${I.next}</a></nav>
</div>`; }
function compare(el){ const r=$('.cmp__r',el); const setX=v=>{ el.style.setProperty('--x',v+'%'); r.value=v; };
  r.addEventListener('input',()=>setX(+r.value));
  let on=false; const at=e=>{ const b=el.getBoundingClientRect(); return Math.max(0,Math.min(100,(e.clientX-b.left)/b.width*100)); };
  el.addEventListener('pointerdown',e=>{ if(e.target===r) return; on=true; el.setPointerCapture(e.pointerId); setX(at(e)); });
  el.addEventListener('pointermove',e=>{ if(on) setX(at(e)); });
  ['pointerup','pointercancel'].forEach(t=>el.addEventListener(t,()=>{ on=false; })); }
function openPage(id){ const p=byId[id]; if(!p) return; const first=cur!==p; cur=p; sel=-1;
  vPage.innerHTML=pageHTML(p); vPage.hidden=false; vIndex.hidden=true; root.dataset.view='page'; document.title=p.title+' · Global Casoretto';
  scrollTo(0,0); if(first) track(p.id,p.title);
  compare($('.cmp',vPage));
  $('[data-a="back"]',vPage).onclick=()=>{ if(history.state&&history.state.g2) history.back(); else go(null); };
  $('[data-a="share"]',vPage).onclick=()=>share(p);
  $('[data-go]',vPage).onclick=e=>{ e.preventDefault(); go(e.currentTarget.dataset.go); };
  $$('.c-zoom,.c-sketch img',vPage).forEach(z=>z.addEventListener('click',()=>openZoom(z.dataset.full)));
  $$('button.c-item',vPage).forEach(b=>b.addEventListener('click',()=>pick(+b.dataset.k,'list')));
  const lgb=$('.m-lgb',vPage), lg=$('.m-lg',vPage); lg.innerHTML=$('#lg-tpl').innerHTML; lgb.onclick=()=>{ lg.hidden=!lg.hidden; lgb.setAttribute('aria-expanded',!lg.hidden); zLay&&zLay(0); };
  // the plan stays inside its place: you can't wander off and get lost
  const map=$('#map-z'); if(zMap){ map.replaceWith(zMap.getContainer()); } ensureZoneMap();
  const hero=HERO[p.id], bounds=grow(p.full?[Math.min(p.full[0],hero[0]),Math.min(p.full[1],hero[1]),Math.max(p.full[2],hero[2]),Math.max(p.full[3],hero[3])]:hero,0.15,40);
  zMap.setMaxBounds(null); zMap.resize(); zMap.fitBounds(LLB(hero),{padding:8,duration:0});
  zFit=zMap.getZoom(); zMap.setMinZoom(zFit-0.6); zMap.setMaxBounds(LLB(bounds));
  zLab.L.forEach(g=>{ g.pos=-1; }); zLay(0); }
function pick(k,from){ const p=cur, it=p.items[k]; sel=k;
  $$('.c-items li',vPage).forEach(li=>li.classList.toggle('is-on',li.id==='it-'+k));
  $('#zinfo').innerHTML=`<p class="micro">${esc(it.chip||it.title)}</p><p>${esc(it.text)}</p>`;
  if(from==='list'){ const pm=$('.pg-map',vPage); const top=pm.getBoundingClientRect().top+scrollY-($('.g2-top').offsetHeight+8); if(!desk.matches) scrollTo({top,behavior:reduce?'auto':'smooth'});
    const pt=it.pts[0], T=(pt[2]&&pt[2].length)?pt[2][0]:pt, A=zMap.project(toLL(T[0],T[1])), c=zMap.getContainer();
    if(A.x<40||A.y<40||A.x>c.clientWidth-40||A.y>c.clientHeight-40) zMap.easeTo({center:toLL(T[0],T[1]),duration:reduce?0:500}); }
  zLay(0); }
function share(p){ const url=location.href.split('#')[0]+'#'+p.id, data={title:p.title+' · Global Casoretto',text:p.tag,url};
  if(navigator.share) navigator.share(data).catch(()=>{}); else navigator.clipboard.writeText(url).then(()=>toast('Link copiato'),()=>toast(url)); }
function toast(t){ const e=$('.g2-toast'); e.textContent=t; e.classList.add('is-on'); clearTimeout(toast.t); toast.t=setTimeout(()=>e.classList.remove('is-on'),2200); }
function track(id,title){ try{ if(window.goatcounter&&window.goatcounter.count) window.goatcounter.count({path:'scheda/'+id,title,event:true}); }catch(e){} }
function openZoom(src){ const d=$('#zoom'), im=$('img',d); im.src=src; im.classList.remove('is-big'); d.showModal(); }
$('.zoom__x').addEventListener('click',()=>$('#zoom').close());
$('#zoom img').addEventListener('click',e=>e.currentTarget.classList.toggle('is-big'));

/* ---------- navigation: two levels, the browser's back button works ---------- */
let ixScroll=0;
function showIndex(){ cur=null; vPage.hidden=true; vIndex.hidden=false; root.dataset.view='index'; document.title='Global Casoretto · come potrebbe cambiare il quartiere';
  requestAnimationFrame(()=>{ ixMap.resize(); scrollTo(0,ixScroll); }); }
function go(id){ if(id){ if(!cur) ixScroll=scrollY; history.pushState({g2:1},'','prova/#'+id); openPage(id); } else { history.pushState(null,'','prova/'); showIndex(); } }
const alias=h=>h==='via-accademia'?'san-materno':h;
addEventListener('popstate',()=>{ const d=$('#zoom'); if(d.open) d.close(); const h=alias(location.hash.slice(1)); if(byId[h]) openPage(h); else showIndex(); });
const menu=$('#menu');
$('.menu-btn').addEventListener('click',()=>{ $('#menu-list').innerHTML=`<ul class="c-list">${P.map(p=>`<li><button class="c-row" data-go="${p.id}"><span><strong>${esc(p.title)}</strong><span class="t">${esc(p.tag)}</span></span>${I.next}</button></li>`).join('')}</ul>`;
  $$('[data-go]',menu).forEach(b=>b.addEventListener('click',()=>{ menu.close(); go(b.dataset.go); })); menu.showModal(); });
$('.menu__close').addEventListener('click',()=>menu.close());
$('.brand').addEventListener('click',e=>{ e.preventDefault(); if(cur) go(null); else scrollTo({top:0,behavior:reduce?'auto':'smooth'}); });
initIndex();
const h0=alias(location.hash.slice(1)); if(byId[h0]) openPage(h0);
})();
