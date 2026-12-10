const url=new URL('./model.js',import.meta.url);url.search=new URL(import.meta.url).search;
const {esc,mercator,distanceKm,chartValue,radioQuality,time}=await import(url.href);
const tones={green:'#83cfa1',amber:'#edbc63',red:'#f08488',muted:'#9aa9b5'};

// Small, self-contained geographic view. Tiles load only while this dialog is open.
export class NetworkMap {
 constructor(container,data){
  this.container=container;this.data=data;this.zoom=11;this.center={x:.5,y:.5};this.destroyed=false;
  container.innerHTML='<div class="network-map-tools"><button data-map="out" aria-label="Oddal mapę">−</button><button data-map="in" aria-label="Przybliż mapę">＋</button><button data-map="fit">Pokaż wszystkich sąsiadów</button><span class="map-status"></span></div><div class="network-map-viewport" tabindex="0" aria-label="Mapa RPT; strzałki przesuwają mapę, plus i minus zmieniają skalę"><div class="network-map-tiles" aria-hidden="true"></div><div class="map-layer-status" role="status" hidden></div><svg class="network-map-svg" role="img" aria-label="Lokalizacje RPT i zmierzone relacje sąsiedzkie"></svg><a class="map-attribution" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a></div><div class="map-node-info" role="status">Kliknij stację na mapie, aby zobaczyć pomiary jej połączeń.</div>';
  this.viewport=container.querySelector('.network-map-viewport');this.svg=container.querySelector('svg');this.tileLayer=container.querySelector('.network-map-tiles');this.tileNodes=new Map();
  container.querySelectorAll('[data-map]').forEach(b=>b.onclick=()=>b.dataset.map==='fit'?this.fit():this.changeZoom(b.dataset.map==='in'?1:-1));
  this.viewport.onkeydown=e=>{if(['+','=','-'].includes(e.key)){e.preventDefault();this.changeZoom(e.key==='-'?-1:1);}else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();const step=100/(256*2**this.zoom);this.center.x+=e.key==='ArrowRight'?step:e.key==='ArrowLeft'?-step:0;this.center.y+=e.key==='ArrowDown'?step:e.key==='ArrowUp'?-step:0;this.render();}};
  this.svg.onpointerdown=e=>{if(e.target.closest('[data-map-node]'))return;this.drag={x:e.clientX,y:e.clientY,id:e.pointerId};this.svg.setPointerCapture(e.pointerId);};
  this.svg.onpointermove=e=>{if(!this.drag)return;this.svg.querySelector('#map-world')?.setAttribute('transform',`translate(${e.clientX-this.drag.x} ${e.clientY-this.drag.y})`);this.tileLayer.style.transform=`translate(${e.clientX-this.drag.x}px,${e.clientY-this.drag.y}px)`;};
  this.svg.onpointerup=e=>{if(!this.drag)return;this.center.x-=(e.clientX-this.drag.x)/(256*2**this.zoom);this.center.y-=(e.clientY-this.drag.y)/(256*2**this.zoom);this.drag=null;this.render();};
  this.svg.onpointercancel=()=>{this.drag=null;this.render();};
  this.svg.onclick=e=>{const node=e.target.closest('[data-map-node]');if(node)this.select(node.dataset.mapNode);};
  this.svg.onkeydown=e=>{const node=e.target.closest('[data-map-node]');if(node&&['Enter',' '].includes(e.key)){e.preventDefault();this.select(node.dataset.mapNode);}};
  this.observer=new ResizeObserver(()=>{if(this.fitted)this.render();else this.fit();});this.observer.observe(this.viewport);this.fit();
 }
 points(){return [...this.data.nodes,...(this.data.origin?[this.data.origin]:[])];}
 projected(point){const p=mercator(point),anchor=mercator(this.data.origin||this.data.nodes[0]||{lat:0,lon:0});let x=p.x;while(x-anchor.x>.5)x--;while(x-anchor.x<-.5)x++;return{x,y:p.y};}
 fit(){const points=this.points().map(p=>this.projected(p));if(!points.length){this.render();return;}const w=this.viewport.clientWidth,h=this.viewport.clientHeight;if(!w||!h)return;
  const xs=points.map(p=>p.x),ys=points.map(p=>p.y),dx=Math.max(...xs)-Math.min(...xs),dy=Math.max(...ys)-Math.min(...ys);
  this.center={x:(Math.min(...xs)+Math.max(...xs))/2,y:(Math.min(...ys)+Math.max(...ys))/2};this.zoom=Math.max(1,Math.min(14,Math.floor(Math.log2(Math.min((w-120)/(256*Math.max(dx,1e-6)),(h-100)/(256*Math.max(dy,1e-6)))))));this.fitted=true;this.render();
 }
 changeZoom(delta){this.zoom=Math.min(18,Math.max(1,this.zoom+delta));this.render();}
 render(){
  if(this.destroyed)return;const w=this.viewport.clientWidth,h=this.viewport.clientHeight;if(!w||!h)return;this.svg.setAttribute('viewBox',`0 0 ${w} ${h}`);
  const all=this.points(),status=this.container.querySelector('.map-status');status.textContent=`${this.data.nodes.length} RPT na mapie · ${this.data.missing} bez GPS`;
  if(!all.length){this.svg.innerHTML=`<text x="${w/2}" y="${h/2}" text-anchor="middle">Brak współrzędnych stacji i punktu odniesienia</text>`;return;}
  this.center.y=Math.min(1,Math.max(0,this.center.y));const scale=256*2**this.zoom,left=this.center.x*scale-w/2,top=this.center.y*scale-h/2,tiles=[];
  this.tileLayer.style.transform='';const keep=new Set(),max=2**this.zoom;
  if(!this.tilesBlocked)for(let x=Math.floor(left/256);x<=Math.floor((left+w)/256);x++)for(let y=Math.floor(top/256);y<=Math.floor((top+h)/256);y++){
   if(y<0||y>=max)continue;const tx=((x%max)+max)%max,key=`${this.zoom}/${x}/${y}`;keep.add(key);let image=this.tileNodes.get(key);
   if(!image){image=document.createElement('img');image.alt='';image.draggable=false;image.width=256;image.height=256;image.referrerPolicy='strict-origin-when-cross-origin';image.onerror=()=>{if(this.destroyed||this.tilesBlocked)return;this.tilesBlocked=true;this.tileLayer.replaceChildren();this.tileNodes.clear();const note=this.container.querySelector('.map-layer-status');note.hidden=false;note.textContent='Podkład mapy niedostępny (błąd serwera lub sieci). Pozycje GPS i pomiary pozostają widoczne.';};image.src=`https://tile.openstreetmap.org/${this.zoom}/${tx}/${y}.png`;this.tileLayer.append(image);this.tileNodes.set(key,image);}
   image.style.left=`${x*256-left}px`;image.style.top=`${y*256-top}px`;
  }
  for(const [key,image] of this.tileNodes)if(!keep.has(key)){image.remove();this.tileNodes.delete(key);}

  const at=p=>{const n=this.projected(p);return{x:n.x*scale-left,y:n.y*scale-top};},byId=new Map(this.data.nodes.map(n=>[n.id,n]));
  const edges=this.data.edges.map(e=>{const a=byId.get(e.from),b=byId.get(e.to);if(!a||!b)return '';const start=at(a),end=at(b),q=radioQuality('last_snr',{state:e.snr}),color=tones[q?.tone||'muted'];return `<path class="map-measured-edge" d="M${start.x} ${start.y} L${end.x} ${end.y}" stroke="${color}" marker-end="url(#map-arrow-${q?.tone||'muted'})"><title>${esc(a.name)} → ${esc(b.name)} · SNR ${esc(chartValue(e.snr))} dB · ${esc(e.at==null?'czas nieznany':time(e.at/1000))}</title></path>`;}).join('');
  const markers=this.data.nodes.map(n=>{const p=at(n),links=this.data.edges.filter(e=>e.from===n.id||e.to===n.id),snr=links.length?links.reduce((a,e)=>e.at>a.at?e:a).snr:null,q=radioQuality('last_snr',{state:snr}),color=tones[q?.tone||'muted'];return `<g class="map-station" data-map-node="${esc(n.id)}" role="button" tabindex="0" aria-label="${esc(n.name)}" transform="translate(${p.x} ${p.y})"><circle r="15" fill="#182630" stroke="${color}" stroke-width="2.5"/><path d="M-5 7 L0-8 L5 7 M-3 2 H3 M-9-5 Q-14-10-8-15 M9-5 Q14-10 8-15" stroke="${color}" fill="none" stroke-width="2"/><text y="30" text-anchor="middle">${esc(n.name)}</text>${snr==null?'':`<text y="44" text-anchor="middle" class="map-reading">${esc(chartValue(snr))} dB · ostatni pomiar odcinka</text>`}</g>`;}).join('');
  const o=this.data.origin,p=o?at(o):null,origin=p?`<g class="map-origin" transform="translate(${p.x} ${p.y})"><circle r="23" fill="none" stroke="#65bfff" stroke-width="3" stroke-dasharray="4 3" pointer-events="none"/><text y="-29" text-anchor="middle">GPS wybranego RPT</text></g>`:'';
  this.svg.innerHTML=`<defs>${Object.entries(tones).map(([name,color])=>`<marker id="map-arrow-${name}" viewBox="0 0 10 10" refX="20" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10Z" fill="${color}"/></marker>`).join('')}</defs><g id="map-world">${edges}${markers}${origin}</g>`;
 }
 select(id){const n=this.data.nodes.find(n=>n.id===id);if(!n)return;const byId=new Map(this.data.nodes.map(n=>[n.id,n]));const links=this.data.edges.filter(e=>e.from===id||e.to===id);
  this.container.querySelector('.map-node-info').innerHTML=`<b>${esc(n.name)}</b> <code>${esc(n.id)}</code><p>${n.lat.toFixed(5)}, ${n.lon.toFixed(5)}${this.data.origin?' · '+esc(chartValue(distanceKm(this.data.origin,n)))+' km od wybranego RPT (w linii prostej)':''}</p>${links.length?links.map(e=>`<p>${esc(byId.get(e.from)?.name||e.from)} → ${esc(byId.get(e.to)?.name||e.to)} · SNR ${esc(chartValue(e.snr))} dB${e.rssi==null?'':' · RSSI '+esc(e.rssi)+' dBm'} · pomiar ${esc(e.at==null?'czas nieznany':time(e.at/1000))}</p>`).join(''):'<p>Brak zmierzonej jakości ścieżki dla tej stacji.</p>'}`;
 }
 destroy(){this.destroyed=true;this.observer.disconnect();this.container.replaceChildren();}
}
