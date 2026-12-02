/* Global Casoretto · overview with hotspots -> zoom into a place, map + full card side by side */
(()=>{
const D=window.GC_DATA, $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const [X0,Y0,X1,Y1]=D.extent, P=D.places, N=P.length;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches, desk=matchMedia('(min-width: 900px)');
const root=document.body, app=$('.app'), sheet=$('.sheet'), body=$('.sheet__body'), card=$('#card'), nav=$('#nav');
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const I={
  next:'<svg class="i" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11M11 5l5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  prev:'<svg class="i" viewBox="0 0 20 20" aria-hidden="true"><path d="M16 10H5M9 5l-5 5 5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  out:'<svg class="i" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 8V3h5M17 12v5h-5M12 3h5v5M8 17H3v-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  dl:'<svg class="i" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3v10M5.5 9l4.5 4.5L14.5 9M4 17h12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};
/* ---------- map ---------- */
const ll=(x,y)=>L.latLng(-(y-Y0),x-X0);
const BB=b=>L.latLngBounds(ll(b[0],b[3]),ll(b[2],b[1]));
const ul=l=>[l.lng+X0,Y0-l.lat];
const map=L.map('map',{crs:L.CRS.Simple,minZoom:-3,maxZoom:3,zoomSnap:0.25,zoomDelta:0.5,wheelPxPerZoomLevel:100,zoomControl:false,attributionControl:false,
  maxBounds:BB([X0,Y0,X1,Y1]),maxBoundsViscosity:0.9,bounceAtZoomLimits:false});
const retina=L.Browser.retina, off=retina?4:3, ts=retina?128:256; $('#map').style.setProperty('--ts',ts+'px');
const idx={}; for(const k of ['oggi','domani']){ idx[k]={}; for(const z in D.tiles[k]) idx[k][z]=new Set(D.tiles[k][z]); }
const Sparse=L.TileLayer.extend({
  initialize(url,set,o){ this._set=set; L.TileLayer.prototype.initialize.call(this,url,o); },
  createTile(c,done){ const s=this._set[c.z+this.options.zoomOffset];
    if(!s||!s.has(c.x+'_'+c.y)){ const el=document.createElement('div'); requestAnimationFrame(()=>done(null,el)); return el; }
    return L.TileLayer.prototype.createTile.call(this,c,done); } });
const base={tileSize:ts,zoomOffset:off,minZoom:-3,maxZoom:3,keepBuffer:3,updateWhenZooming:false};
L.tileLayer('tiles/oggi/{z}/{x}/{y}.webp',Object.assign({},base,{maxNativeZoom:5-off,minNativeZoom:Math.max(-3,-off)})).addTo(map);
new Sparse('tiles/oggi/{z}/{x}/{y}.webp',idx.oggi,Object.assign({},base,{minZoom:6-off-0.5,maxNativeZoom:6-off})).addTo(map);
new Sparse('tiles/domani/{z}/{x}/{y}.webp',idx.domani,Object.assign({},base,{maxNativeZoom:6-off,minNativeZoom:Math.max(-3,-off),className:'gc-domani'})).addTo(map);
for(const [n,z] of [['streets',440],['leads',450],['chips',610],['pins',620]]){ map.createPane(n).style.zIndex=z; }
map.getPane('streets').style.pointerEvents='none'; map.getPane('leads').style.pointerEvents='none';
const INTER=['dragging','touchZoom','scrollWheelZoom','doubleClickZoom','boxZoom','keyboard'];
function lock(v){ INTER.forEach(k=>map[k]&&map[k][v?'disable':'enable']()); root.dataset.lock=v?'1':'0'; }

const byId={}; P.forEach((p,i)=>{ p.i=i; byId[p.id]=p; });
const order=['via-porpora','viale-lombardia','via-teodosio','via-casoretto','piazza-durante','largo-gemito','san-materno','cinema'].filter(i=>byId[i]);
for(const id of order){ const p=byId[id];
  p.parts=Array.isArray(p.dom[0][0])?p.dom:[p.dom];
  p.poly=L.polygon(p.parts.map(r=>r.map(q=>ll(q[0],q[1]))),{color:'#1c44ff',weight:1.5,fillColor:'#1c44ff',fillOpacity:.2,className:'gc-dom',bubblingMouseEvents:false}).addTo(map);
  p.poly.on('click',()=>{ if(cur!==p) select(p.id,{fly:'auto'}); }); }
function clipPoly(pts,r){ const E=[[0,r[0],1],[0,r[2],-1],[1,r[1],1],[1,r[3],-1]]; let o=pts;
  for(const [ax,v,sg] of E){ const inp=o; o=[]; const ins=q=>sg*(q[ax]-v)>=0;
    for(let i=0;i<inp.length;i++){ const a=inp[i], c=inp[(i+1)%inp.length], ia=ins(a), ic=ins(c);
      if(ia) o.push(a); if(ia!==ic){ const t=(v-a[ax])/(c[ax]-a[ax]); o.push([a[0]+t*(c[0]-a[0]),a[1]+t*(c[1]-a[1])]); } }
    if(o.length<3) return null; }
  return o; }
function inPoly(q,P,edge){ let c=false; for(let i=0,j=P.length-1;i<P.length;j=i++){ const a=P[i],b=P[j]; if(((a[1]>q[1])!==(b[1]>q[1]))&&(q[0]<(b[0]-a[0])*(q[1]-a[1])/(b[1]-a[1])+a[0])) c=!c; } return c||!!edge; }
function centroid(o){ let A=0,cx=0,cy=0; for(let i=0;i<o.length;i++){ const a=o[i], c=o[(i+1)%o.length], k=a[0]*c[1]-c[0]*a[1]; A+=k; cx+=(a[0]+c[0])*k; cy+=(a[1]+c[1])*k; }
  return Math.abs(A)<1e-6?null:[cx/(3*A),cy/(3*A),Math.abs(A)/2]; }
/* ---------- labels ----------
   One engine for every label on the map. Each label names a real point (its anchor) and sits next to it,
   in the first free spot among a few candidates; a short leader appears only when the label had to move away.
   The spot used last time is tried first, so labels stay put while panning and zooming.
   Priority: the selected feature, the features of the open place, the names of the places, the streets. */
const LBL=[];
function mkLabel(kind,text,o={}){ const tag=o.click?'button':'span';
  const icon=L.divIcon({className:'gl gl--'+kind+(o.cls?' '+o.cls:''),iconSize:null,
    html:`<svg class="gl__ld" width="1" height="1" aria-hidden="true"></svg><${tag}${o.click?' type="button"':''} class="gl__t"${o.rot?` style="--rot:${o.rot}deg"`:''}>${esc(text)}</${tag}>`});
  const m=L.marker(o.at||ll(0,0),{pane:kind==='st'?'streets':(kind==='zone'?'pins':'chips'),keyboard:false,interactive:!!o.click,icon,bubblingMouseEvents:false}).addTo(map);
  if(o.click) m.on('click',o.click); m.g=Object.assign({k:kind,pos:-1,vis:false,w:0,h:0},o.data||{}); LBL.push(m); return m; }
for(const p of P){ p.rank={}; [...new Set(p.items.map((it,k)=>it.chip&&it.pts&&it.pts.length?k:-1).filter(k=>k>=0))].sort((a,b)=>p.items[a].pr-p.items[b].pr).forEach((k,i)=>{ p.rank[k]=i; }); p.rank[-9]=0; }
let hovK=-1;
function hoverItem(k,fromMap){ if(hovK===k) return; hovK=k; if(cur) $$('.c-items li',card).forEach(li=>li.classList.toggle('is-hov',li.id==='it-'+k)); cull(); }
for(const p of P) p.zl=mkLabel('zone',p.name,{click:()=>select(p.id,{fly:'auto'}),data:{p}});
for(const p of P) p.items.forEach((it,k)=>{ if(!it.chip) return; (it.pts||[]).forEach((pt,pi)=>{ const lab=it.chips?it.chips[pi]:it.chip; if(!lab) return;
  const tg=(pt[2]||[]).filter(t=>Math.hypot(t[0]-pt[0],t[1]-pt[1])>2);
  const m=mkLabel('chip',lab,{click:()=>{ if(cur!==p) select(p.id,{fly:false}); focusItem(p,k,pt,true); },data:{p,it:k,pr:it.pr,pt,tg}});
  m.on('mouseover',()=>{ if(cur===p) hoverItem(k,true); }); m.on('mouseout',()=>{ if(hovK===k) hoverItem(-1,true); }); }); });
LBL.forEach(m=>{ if(m.g.k==='chip') m.remove(); });
for(const p of P){ if(p.label) mkLabel('chip',p.label,{cls:'gl--tag',data:{p,it:-9,pr:-1,pt:[p.anchor[0],p.anchor[1]-16],tg:[]}}); }
for(const s of D.streets) mkLabel('st',s.t,{rot:s.a,at:ll(s.x,s.y),data:{len:s.len}});
const vis=(m,v)=>{ v=!!v; const e=m.getElement(); if(e) e.classList.toggle('is-off',!v); m.g.vis=v; };
function dims(m){ const t=m.getElement()&&m.getElement().querySelector('.gl__t'); if(!t) return [0,0]; if(!m.g.w){ m.g.w=t.offsetWidth; m.g.h=t.offsetHeight; } return [m.g.w,m.g.h]; }
function place(m,A,rect,lines,dot){ m.setLatLng(map.containerPointToLatLng(A)); const e=m.getElement(); if(!e) return;
  const t=e.querySelector('.gl__t'); t.style.left=(rect.x-A.x)+'px'; t.style.top=(rect.y-A.y)+'px';
  const sv=e.querySelector('.gl__ld'); sv.innerHTML=lines.map(([a,b])=>`<line x1="${a.x-A.x}" y1="${a.y-A.y}" x2="${b.x-A.x}" y2="${b.y-A.y}"/>`).join('')+(dot||[]).map(d=>`<circle cx="${d.x-A.x}" cy="${d.y-A.y}" r="3"/>`).join(''); }
const near=(r,p)=>L.point(Math.max(r.x,Math.min(p.x,r.r)),Math.max(r.y,Math.min(p.y,r.b)));
function rectAt(A,dx,dy,w,h){ return {x:A.x+dx,y:A.y+dy,r:A.x+dx+w,b:A.y+dy+h}; }
function ring(w,h,g){ return [[g,-h/2],[-g-w,-h/2],[-w/2,-g-h],[-w/2,g],[g*.7,-g*.7-h],[-g*.7-w,-g*.7-h],[g*.7,g*.7],[-g*.7-w,g*.7]]; }
function zoneVis(p,r,px){ let best=null; for(const part of p.parts){ const o=clipPoly(part,r), g=o&&centroid(o); if(g&&(!best||g[2]>best.g[2])) best={o,g}; }
  if(!best) return null; let q=[best.g[0],best.g[1]]; if(!inPoly(q,best.o)){ let bd=1e9; for(const v of best.o){ const d=(v[0]-q[0])**2+(v[1]-q[1])**2; if(d<bd){ bd=d; q=v; } } }
  let x0=1e9,x1=-1e9; for(const v of best.o){ x0=Math.min(x0,v[0]); x1=Math.max(x1,v[0]); }
  return {q,a:best.g[2]*px*px,wpx:(x1-x0)*px}; }
let laying=false;
function layout(){ if(laying) return; laying=true; try{
  const S=map.getSize(), W=S.x, H=S.y, M=6, mr=$('#map').getBoundingClientRect(), taken=[];
  for(const s of ['.sw','.x-btn','.tools','#lg','.sec-btn','.lg-btn']){ const e=$(s); if(!e||e.hidden||!e.offsetParent) continue; const r=e.getBoundingClientRect(); if(r.width&&r.height) taken.push({x:r.left-mr.left-6,y:r.top-mr.top-6,r:r.right-mr.left+6,b:r.bottom-mr.top+6}); }
  if(!desk.matches) taken.push({x:0,y:0,r:W,b:Math.max(0,($('.top').getBoundingClientRect().bottom-mr.top)+4)});
  const fits=r=>r.x>=M&&r.y>=M&&r.r<=W-M&&r.b<=H-M&&!taken.some(q=>r.x<q.r+3&&r.r>q.x-3&&r.y<q.b+2&&r.b>q.y-2);
  const tryPlace=(m,A,cands,lead,dots,force)=>{ const [w,h]=dims(m); if(!w){ vis(m,false); return false; }
    const order=m.g.pos>=0&&m.g.pos<cands.length?[m.g.pos,...cands.keys()]:[...cands.keys()];
    for(const i of order){ const c=cands[i]; if(!c) continue; const r=rectAt(A,c[0],c[1],w,h);
      if(fits(r)||force){ taken.push(r); m.g.pos=i; const ls=[]; if(lead){ for(const T of (dots&&dots.length?dots:[A])){ const n=near(r,T); if(n.distanceTo(T)>6) ls.push([n,T]); } }
        place(m,A,r,ls,lead?dots:null); vis(m,true); return true; } }
    m.g.pos=-1; vis(m,false); return false; };
  const a=map.containerPointToLatLng([0,0]), c=map.containerPointToLatLng([W,H]), pa=ul(a), pc=ul(c);
  const view=[Math.min(pa[0],pc[0]),Math.min(pa[1],pc[1]),Math.max(pa[0],pc[0]),Math.max(pa[1],pc[1])];
  const px=Math.abs(map.latLngToContainerPoint(ll(1,0)).x-map.latLngToContainerPoint(ll(0,0)).x);
  const P2=(x,y)=>map.latLngToContainerPoint(ll(x,y));
  // 1. features of the open place
  const chipsOn=state!=='oggi'&&cur; let curW=0, lim=0; if(cur){ const v=zoneVis(cur,view,px); curW=v?v.wpx:0;
    /* details appear with zoom: near the fit of the place the 4 main features, closer 8, then all */
    const rel=map.getZoom()-map.getBoundsZoom(BB(cur.view),false,L.point(24,24)); lim=rel<-0.6?2:rel<0.35?4:rel<1.1?8:99; }
  const hi=m=>m.g.p===cur&&(m.g.it===selK||m.g.it===hovK);
  const chips=LBL.filter(m=>m.g.k==='chip').sort((x,y)=>(hi(x)?-1:0)-(hi(y)?-1:0)||x.g.pr-y.g.pr);
  for(const m of chips){ const sel=hi(m); const e=m.getElement(); if(e){ e.classList.toggle('is-sel',m.g.p===cur&&m.g.it===selK); e.classList.toggle('is-hov',m.g.p===cur&&m.g.it===hovK); }
    if(!chipsOn||m.g.p!==cur){ if(map.hasLayer(m)) m.remove(); continue; } if(!map.hasLayer(m)){ m.addTo(map); m.g.vis=true; }
    if(curW<150||(!sel&&(m.g.p.rank[m.g.it]??0)>=lim)){ vis(m,false); continue; }
    const pt=P2(m.g.pt[0],m.g.pt[1]);
    if(m.g.tg.length){ const T=m.g.tg.map(t=>P2(t[0],t[1])); const A=T[0]; if(A.x<0||A.y<0||A.x>W||A.y>H){ vis(m,false); continue; }
      const [w,h]=dims(m); const d=pt.subtract(A); const cands=[]; if(Math.hypot(d.x,d.y)<110) cands.push([d.x-w/2,d.y-h/2]);
      cands.push(...ring(w,h,9),...ring(w,h,26)); tryPlace(m,A,cands,true,T,sel); }
    else { if(pt.x<0||pt.y<0||pt.x>W||pt.y>H){ vis(m,false); continue; } const [w,h]=dims(m);
      tryPlace(m,pt,[[-w/2,-h/2],[-w/2,-h/2-h-2],[-w/2,h/2+2],[-w-6,-h/2],[6,-h/2]],false,null,sel); } }
  // 2. names of the places
  for(const p of P){ const m=p.zl; if(cur===p){ vis(m,false); continue; } const v=zoneVis(p,view,px); if(!v){ vis(m,false); continue; }
    const [w,h]=dims(m); if(!w){ vis(m,false); continue; }
    if(v.a>=7000&&v.wpx>w+20){ const A=P2(v.q[0],v.q[1]); tryPlace(m,A,[[-w/2,-h/2],[-w/2,-h*1.6],[-w/2,h*.6],[-w-8,-h/2],[8,-h/2]],false,null,false); }
    else { const an=P2(p.anchor[0],p.anchor[1]); const A=(an.x>0&&an.y>0&&an.x<W&&an.y<H)?an:P2(v.q[0],v.q[1]);
      tryPlace(m,A,[...ring(w,h,12),...ring(w,h,34),...ring(w,h,60)],true,[A],false); } }
  // 3. streets
  const z=map.getZoom(); for(const m of LBL){ if(m.g.k!=='st') continue; const need=m.g.len>=900?-1.4:m.g.len>=350?-0.8:m.g.len>=160?0:0.6;
    const e=m.getElement(); if(!e||z<need){ vis(m,false); continue; } const A=map.latLngToContainerPoint(m.getLatLng());
    if(A.x<0||A.y<0||A.x>W||A.y>H){ vis(m,false); continue; } vis(m,true); const r0=e.querySelector('.gl__t').getBoundingClientRect();
    const r={x:r0.left-mr.left,y:r0.top-mr.top,r:r0.right-mr.left,b:r0.bottom-mr.top}; if(fits(r)) taken.push(r); else vis(m,false); }
 } finally { laying=false; } }
let cullT=0, zooming=false; map.on('zoomstart',()=>{ zooming=true; clearTimeout(cullT); }); map.on('zoomend',()=>{ zooming=false; });
const cull=()=>{ clearTimeout(cullT); cullT=setTimeout(()=>{ if(zooming) return cull(); requestAnimationFrame(layout); },160); };

/* ---------- state ---------- */
let state='domani', cur=null, selK=-1;
function setState(s){ state=s; root.dataset.state=s; const sw=$('.sw'); sw.setAttribute('aria-checked',s==='oggi'); cull(); }
$('.sw').addEventListener('click',()=>setState(state==='oggi'?'domani':'oggi'));
function refresh(){
  const z=map.getZoom(), home=!cur; root.dataset.tier=z<0.7?'mid':'near';
  const key=cur?cur.id:'_'; if(refresh.k!==key){ refresh.k=key; for(const p of P){ p.poly.setStyle(home?{opacity:.85,fillOpacity:.14,weight:1.5}:p!==cur?{opacity:.55,fillOpacity:.06,weight:1.2}:{opacity:0,fillOpacity:0,weight:1.5}); } }
  cull();
}
map.on('moveend',refresh); map.on('resize',()=>{ LBL.forEach(m=>{ m.g.w=0; }); cull(); });
let homeZ=-3;
function free(){ clearTimeout(limit.t); map.setMaxBounds(BB([X0,Y0,X1,Y1])); map.options.maxBoundsViscosity=0.9; map.setMinZoom(-3); }
function limit(p,wait){ clearTimeout(limit.t); limit.t=setTimeout(()=>{ if(cur!==p) return; const a=p.full||p.view, v=p.view; let b=[Math.min(a[0],v[0]),Math.min(a[1],v[1]),Math.max(a[2],v[2]),Math.max(a[3],v[3])]; const mx=(b[2]-b[0])*0.2+40, my=(b[3]-b[1])*0.2+40; b=[b[0]-mx,b[1]-my,b[2]+mx,b[3]+my];
  map.setMinZoom(Math.min(map.getZoom(),map.getBoundsZoom(BB(b),false))); map.options.maxBoundsViscosity=1; map.setMaxBounds(BB(b)); },wait); }
let flying=false; map.on('movestart',e=>{}); 
function pad(){ if(desk.matches) return {paddingTopLeft:[40,40],paddingBottomRight:[40,40]};
  return {paddingTopLeft:[12,96],paddingBottomRight:[12,12]}; }
function go(b,o={}){ const opt=Object.assign(pad(),{maxZoom:2.25},o);
  flying=true; clearTimeout(go.t); go.t=setTimeout(()=>{ flying=false; },1900);
  if(reduce||o.animate===false) map.fitBounds(BB(b),Object.assign(opt,{animate:false})); else map.flyToBounds(BB(b),Object.assign(opt,{duration:1.1,easeLinearity:.25})); }
const homeB=()=>D.home;

/* ---------- cards ---------- */
function openZoom(src){ const d=$('#zoom'), im=$('img',d); im.src=src; im.classList.remove('is-big'); d.showModal(); history.pushState({gcZoom:1},'',location.href); }
function home(o={}){ free(); sheetFull(false); if(!desk.matches&&state!=='domani') setState('domani'); $('.sec-btn').hidden=true; $('.x-btn').hidden=true; cur=null; selK=-1; hovK=-1; root.dataset.mode='home'; lock(false); document.title='Global Casoretto · come potrebbe cambiare il quartiere';
  card.innerHTML=`${D.intro.def?`<div class="c-def"><p class="c-def__t">${esc(D.intro.def).replace(/^Global Casoretto/,'<strong>Global Casoretto</strong>')}</p></div>`:''}<p class="micro c-kick">Quartiere Casoretto · Milano, Municipio 3</p><h1 class="c-h1">${esc(D.intro.t)}</h1><p class="c-lede c-cta">${esc(D.intro.p).replace('Esplora la mappa','<strong>Esplora la mappa</strong>')}</p>
<div class="c-key">
<section><h2 class="micro">Più alberi</h2><dl class="c-facts" style="--n:2"><div><dt>380</dt><dd>nuovi alberi, circa</dd></div><div><dt>600</dt><dd>alberi che ci sono già, tutti conservati</dd></div></dl>
<p>Nessun albero viene tolto. Via Porpora, oggi senza alberi lungo la strada, ne riceve circa 190; via Casoretto diventa un filare continuo da piazza Durante alla ferrovia.</p></section>
<section><h2 class="micro">Più sicurezza</h2><dl class="c-facts" style="--n:2"><div><dt>4 km</dt><dd>di strade a 30 km/h o meno</dd></div><div><dt>5</dt><dd>nuovi semafori pedonali</dd></div></dl>
<p>Ciclabili protette su ogni via ridisegnata, marciapiedi liberi dalle auto, incroci rialzati e nuove piazze per chi cammina.</p></section>
</div>
<ul class="c-list c-list--home">${P.map(p=>`<li><button class="c-row" data-go="${p.id}"><span><strong>${esc(p.title)}</strong><span class="t">${esc(p.tag)}</span></span>${I.next}</button></li>`).join('')}</ul>`;
  nav.innerHTML=`<p class="c-hint">Scegli una zona sulla mappa per vedere come cambia.</p>`;
  $$('[data-go]',card).forEach(b=>b.addEventListener('click',()=>select(b.dataset.go)));
  body.scrollTop=0; if(o.hash!==false) history.replaceState(null,'',location.pathname+location.search);
  requestAnimationFrame(()=>requestAnimationFrame(()=>{ map.invalidateSize(false); go(homeB(),{animate:o.animate,maxZoom:0}); homeZ=map.getBoundsZoom(BB(homeB()),false,L.point(24,24)); refresh(); })); }
function placeHTML(p){
  const facts=p.facts.map(f=>`<div><dt>${esc(f[0])}</dt><dd>${esc(f[1])}</dd></div>`).join('');
  const items=p.items.map((it,k)=>{ const has=it.pts&&it.pts.length; const inner=`<strong>${esc(it.chip||it.title)}</strong><span class="t">${esc(it.text)}</span>`;
    return `<li id="it-${k}">${has?`<button class="c-item" data-k="${k}" aria-label="${esc(it.chip||it.title)}: mostra sulla mappa">${inner}</button>`:`<div class="c-item">${inner}</div>`}</li>`; }).join('');
  const fig=p.sec?`<figure class="c-sketch"><img src="${p.sec.src}" width="${p.sec.w}" height="${p.sec.h}" alt="Sezione della strada, oggi e con il progetto" loading="lazy"><figcaption><span>La sezione della strada: oggi e con il progetto</span><button class="c-zoom" type="button" data-full="${p.sec.full}">${I.out}<span>Schermo intero</span></button></figcaption></figure>`
    :p.sketch?`<figure class="c-sketch"><img src="${p.sketch.src}" width="${p.sketch.w}" height="${p.sketch.h}" alt="Disegno: ${esc(p.sketch.cap)}" loading="lazy"><figcaption><span>${esc(p.sketch.cap)}</span><button class="c-zoom" type="button" data-full="${p.sketch.full}">${I.out}<span>Schermo intero</span></button></figcaption></figure>`:'';
  return `<button class="c-back" type="button" data-a="home2">${I.prev}Tutti gli interventi</button>
<p class="micro c-kick">${esc(p.cat)} · ${p.i+1} di ${N}</p>
<h2 class="c-title">${esc(p.title)}</h2><p class="c-tag">${esc(p.tag)}</p>
<p class="c-text c-intro">${esc(p.domani)}</p>
<dl class="c-facts" style="--n:${p.facts.length}">${facts}</dl>
${p.full?`<div class="c-links"><button class="c-link" data-a="full">Vedi tutta la via ${I.out}</button></div>`:''}
<h3 class="micro c-sub">Cosa trovi</h3><ul class="c-items">${items}</ul>
${fig}
${p.media?`<h3 class="micro c-sub">Materiali</h3>${p.media.map(m=>`<figure class="c-sketch c-media"><img src="${m.src}" width="${m.w}" height="${m.h}" alt="${esc(m.cap)}" loading="lazy"><figcaption><span>${esc(m.cap)}${m.credit?`<small class="c-credit">${esc(m.credit)}</small>`:''}</span><button class="c-zoom" type="button" data-full="${m.full}">${I.out}<span>Schermo intero</span></button></figcaption>${m.pdf?`<div class="c-links c-media__dl"><a class="c-link" href="${m.pdf}" download><span>Scarica la planimetria<small>PDF</small></span>${I.dl}</a></div>`:''}</figure>`).join('')}`:''}
${p.trees?`<details class="c-acc"><summary><span class="micro">Gli alberi</span><svg class="i c-acc__i" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 8l5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></summary><p class="c-text c-text--s">${esc(p.trees.intro)}</p><ul class="c-items">${p.trees.cards.map(t=>`<li><div class="c-item"><strong>${esc(t.title)}</strong><span class="t">${esc(t.text)}</span></div></li>`).join('')}</ul></details>`:''}
${p.pdf?`<h3 class="micro c-sub">Scarica</h3><div class="c-links"><a class="c-link" href="${p.pdf}" download><span>Scarica la tavola<small>PDF · ${p.pdfSize}</small></span>${I.dl}</a></div>`:''}`; }
/* phone: the card is a sheet that follows the finger. Drag it up and it covers the map, then the text scrolls;
   back at the top of the text, drag it down and the map comes back. */
let fullHold=0;
function sheetFull(v){ sheet.style.top=''; sheet.classList.remove('is-drag'); sheet.classList.toggle('is-full',!!v&&!desk.matches); }
(function(){ let y0=0,yl=0,drag=false,v=0,decided=false;
  const on=()=>!desk.matches&&root.dataset.mode==='place';
  const rest=()=>$('.mapwrap').getBoundingClientRect().bottom, top=()=>sheet.getBoundingClientRect().top;
  sheet.addEventListener('touchstart',ev=>{ if(!on()||ev.touches.length>1) return; y0=yl=ev.touches[0].clientY; drag=false; decided=false; v=0; },{passive:true});
  sheet.addEventListener('touchmove',ev=>{ if(!on()) return; const y=ev.touches[0].clientY, dy=y-yl; yl=y; v=dy;
    if(!decided){ if(Math.abs(y-y0)<6) return; decided=true; const up=y<y0, full=sheet.classList.contains('is-full');
      drag = full ? (!up && body.scrollTop<=0) : (up || body.scrollTop<=0);
      if(drag) sheet.classList.add('is-drag'); }
    if(!drag) return;
    ev.preventDefault(); sheet.style.top=Math.min(rest(),Math.max(0,top()+dy))+'px'; },{passive:false});
  const end=()=>{ if(!drag) return; drag=false; const r=rest(), t=top();
    const full = v<-2 ? true : v>2 ? false : t<r/2;
    sheet.classList.remove('is-drag'); sheet.style.top=''; sheet.classList.toggle('is-full',full); if(!full) body.scrollTop=0; };
  sheet.addEventListener('touchend',end); sheet.addEventListener('touchcancel',end);
})();
/* visits: GoatCounter (no cookies). Each card opened counts as an event named after the place. */
function track(id,title){ try{ const go=()=>window.goatcounter.count({path:'scheda/'+id,title:title,event:true});
  if(window.goatcounter&&window.goatcounter.count) go(); else setTimeout(()=>{ if(window.goatcounter&&window.goatcounter.count) go(); },2500); }catch(e){} }
function select(id,o={}){ const p=byId[id]; if(!p) return; if(cur!==p) track(id,p.title); free(); cur=p; selK=-1; hovK=-1; root.dataset.mode='place'; lock(false); sheetFull(false); body.scrollTop=0;
  card.innerHTML=placeHTML(p); const nx=P[(p.i+1)%N];
  nav.innerHTML=`<button class="btn btn--grow" data-a="next"><span class="nx"><small>Prossimo</small>${esc(nx.name)}</span>${I.next}</button>`;
  $('[data-a="home2"]',card).onclick=()=>home();
  $$('.c-zoom',card).forEach(z=>{ z.addEventListener('click',()=>openZoom(z.dataset.full)); const im=z.closest('figure').querySelector('img'); im.style.cursor='zoom-in'; im.addEventListener('click',()=>openZoom(z.dataset.full)); });
  $('.x-btn').hidden=false;
  const sb=$('.sec-btn'); sb.hidden=!p.sec||p.id==='largo-gemito'; if(p.sec) sb.onclick=()=>openZoom(p.sec.full);
  $$('button.c-item',card).forEach(b=>{ b.addEventListener('click',()=>focusItem(p,+b.dataset.k)); b.addEventListener('mouseenter',()=>hoverItem(+b.dataset.k)); b.addEventListener('mouseleave',()=>hoverItem(-1)); b.addEventListener('focus',()=>hoverItem(+b.dataset.k)); b.addEventListener('blur',()=>hoverItem(-1)); });
  const fb=$('[data-a="full"]',card); if(fb) fb.onclick=()=>go(p.full,{maxZoom:1});
  $('[data-a="next"]',nav).onclick=()=>select(nx.id);
  body.scrollTop=0; history.replaceState(null,'','#'+id); document.title=p.title+' · Global Casoretto';
  requestAnimationFrame(()=>requestAnimationFrame(()=>{ map.invalidateSize(false); move(p,o.fly===undefined?true:o.fly,o.animate); refresh(); })); }
/* map stays free. From a list, the menu or "Prossimo" the map flies to the place (the guided tour).
   From a click on the map it moves only if needed: it zooms in when the place is too small to read,
   or pans when the place is off screen; otherwise it stays where the person left it. */
function move(p,how,animate){ if(how===false) return; if(how===true){ go(p.view,{animate}); return; }
  const fz=map.getBoundsZoom(BB(p.view),false,L.point(24,24));
  if(map.getZoom()<Math.min(fz,1.5)-1.25){ go(p.view,{animate}); return; }
  const A=ll(p.anchor[0],p.anchor[1]); if(!map.getBounds().pad(-0.12).contains(A)) map.panTo(A,{animate:!reduce,duration:.6}); }
function focusItem(p,k,pt,fromMap){ sheetFull(false); fullHold=Date.now()+1200; const it=p.items[k]; selK=k; setState('domani');
  $$('.c-items li',card).forEach(li=>li.classList.toggle('is-on',li.id==='it-'+k));
  const li=$('#it-'+k,card); if(li&&fromMap) li.scrollIntoView({block:'center',behavior:reduce?'auto':'smooth'});
  if(!fromMap){ pt=pt||it.pts[0]; const r=38; go([pt[0]-r,pt[1]-r,pt[0]+r,pt[1]+r],{maxZoom:2.5}); }
  requestAnimationFrame(cull); }

/* ---------- menu ---------- */
$('.zoom__x').addEventListener('click',()=>$('#zoom').close());
$('#zoom').addEventListener('close',()=>{ if(history.state&&history.state.gcZoom) history.back(); });
addEventListener('popstate',()=>{ const d=$('#zoom'); if(d.open) d.close(); }); $('#zoom img').addEventListener('click',e=>e.currentTarget.classList.toggle('is-big'));
$('.x-btn').addEventListener('click',()=>home());
const lgb=$('.lg-btn'); lgb.addEventListener('click',()=>{ const on=root.dataset.lg!=='1'; root.dataset.lg=on?'1':'0'; lgb.setAttribute('aria-expanded',on); cull(); });
const menu=$('#menu');

$('.menu-btn').addEventListener('click',()=>{ $('#menu-list').innerHTML=`<ul class="c-list">${P.map(p=>`<li><button class="c-row" data-go="${p.id}"><span><strong>${esc(p.title)}</strong><span class="t">${esc(p.tag)}</span></span>${I.next}</button></li>`).join('')}</ul>`;
  $$('[data-go]',menu).forEach(b=>b.addEventListener('click',()=>{ menu.close(); select(b.dataset.go); })); menu.showModal(); });
$('.menu__close').addEventListener('click',()=>menu.close());
$('.zb-in')?.addEventListener('click',()=>map.zoomIn()); $('.zb-out')?.addEventListener('click',()=>map.zoomOut());
$('.brand').addEventListener('click',e=>{ e.preventDefault(); home(); });
function fitMin(){}
map.fitBounds(BB(homeB()),{animate:false}); fitMin(); homeZ=map.getBoundsZoom(BB(homeB()),false,L.point(24,24)); setState('domani');
const alias=h=>h==='via-accademia'?'san-materno':h; const h0=alias(location.hash.slice(1)); if(byId[h0]) select(h0,{animate:false}); else home({animate:false});
addEventListener('resize',()=>{ map.invalidateSize(); fitMin(); if(!cur) go(homeB(),{animate:false,maxZoom:0}); });
addEventListener('hashchange',()=>{ const h=alias(location.hash.slice(1)); if(byId[h]&&byId[h]!==cur) select(h); });
if(document.fonts&&document.fonts.ready) document.fonts.ready.then(()=>{ LBL.forEach(m=>{ m.g.w=0; }); cull(); });
})();
