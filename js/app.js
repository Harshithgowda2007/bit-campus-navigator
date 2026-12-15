/* ===== APP ===== */
const $=id=>document.getElementById(id), NS="http://www.w3.org/2000/svg";
const el=(tag,attrs={},parent,text)=>{const e=document.createElement(tag);for(const k in attrs)e.setAttribute(k,attrs[k]);if(text!=null)e.textContent=text;if(parent)parent.appendChild(e);return e};
const sv=(tag,attrs={},parent,text)=>{const e=document.createElementNS(NS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);if(text!=null)e.textContent=text;if(parent)parent.appendChild(e);return e};
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}}};
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const place=id=>PLACES.find(p=>p.id===id);

let custom=null;            // {pt, snap, a, b, way, check, label}
let floor="G", mode=null, rooms=[], destRoom=null, cardId=null, openRoom=null;

const EDGES=[];
WAYS.forEach(([name,list,check])=>{for(let i=1;i<list.length;i++)EDGES.push({a:list[i-1],b:list[i],name,check:!!check})});

function shortest(fromId,targets){
  const pos={...NODES}, edges=EDGES.slice();
  if(fromId==="me"){
    if(!custom)return null;
    pos.me=custom.pt; pos.snap=custom.snap;
    edges.push({a:"me",b:"snap",name:"the way to the nearest walkway",check:true},
      {a:"snap",b:custom.a,name:custom.way,check:custom.check},{a:"snap",b:custom.b,name:custom.way,check:custom.check});
  }
  const start=fromId==="me"?["me"]:place(fromId).nodes;
  const D={},prev={},open=new Set(Object.keys(pos));
  for(const k of open)D[k]=Infinity;
  start.forEach(s=>D[s]=0);
  while(open.size){
    let u=null;for(const k of open)if(u===null||D[k]<D[u])u=k;
    if(D[u]===Infinity)break;
    open.delete(u);
    if(targets.includes(u)){
      const path=[u],used=[];let c=u;
      while(prev[c]){used.unshift(prev[c].e);c=prev[c].n;path.unshift(c)}
      return {path,used,pts:path.map(n=>pos[n]),metres:D[u]*GEO.mpu};
    }
    for(const e of edges){
      const v=e.a===u?e.b:e.b===u?e.a:null;
      if(v&&open.has(v)){const d=D[u]+dist(pos[u],pos[v]);if(d<D[v]){D[v]=d;prev[v]={n:u,e}}}
    }
  }
  return null;
}

const compass=(a,b)=>["north","north-east","east","south-east","south","south-west","west","north-west"][Math.round(((Math.atan2(b[0]-a[0],a[1]-b[1])*180/Math.PI+360)%360)/45)%8];
function directions(r){
  const legs=[];
  for(let i=0;i<r.used.length;i++){
    const a=r.pts[i],b=r.pts[i+1],len=dist(a,b)*GEO.mpu;
    if(len<0.5)continue;
    const h=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI, name=r.used[i].name, last=legs[legs.length-1];
    const turn=last?((h-last.h+540)%360)-180:0;
    if(last&&last.name===name&&Math.abs(turn)<50){last.len+=len;last.h=h}
    else legs.push({name,len,h,turn,dir:compass(a,b),start:a});
  }
  return legs.map((l,i)=>{
    const m=Math.max(5,Math.round(l.len/5)*5);
    const verb=i===0?`Head ${l.dir} along`:Math.abs(l.turn)<35?"Continue onto":l.turn>0?"Turn right onto":"Turn left onto";
    return {text:`${verb} ${l.name} for about ${m} m.`,start:l.start};
  });
}

let current=null;
function update(refit){
  const from=$("from").value,to=$("to").value,t=place(to);
  const r=current=shortest(from,t.nodes);
  const ol=$("steps");ol.textContent="";
  $("routewarn").hidden=true;
  if(!r){$("summary").textContent="Choose a starting point";drawRoute();return}
  const arrived=r.metres<1;
  $("summary").textContent=arrived?"You are already there":`About ${Math.round(r.metres/5)*5} m, ${Math.max(1,Math.round(r.metres/72))} min walk`;
  r.legs=directions(r);r.legs.forEach(s=>el("li",{},ol,s.text));
  const end=r.path[r.path.length-1];
  const door={e1:"Entrance 1",e2:"Entrance 2",e3:"Entrance 3"}[end];
  el("li",{},ol,to==="main"&&door?`Arrive at the Main Building, ${door}.`:`Arrive at ${t.name}.`);
  if(destRoom&&to==="main")el("li",{},ol,`Inside, go to ${destRoom.floor==="G"?"the ground floor":"floor "+destRoom.floor} for ${destRoom.room} ${destRoom.name}. Stairs and lifts are not mapped yet.`);
  if(r.used.some(e=>e.check)){$("routewarn").hidden=false;$("routewarn").textContent="Part of this route is unconfirmed (dashed on the map). Walk it once to check."}
  drawRoute();
  if(refit){
    fitPoints(r.pts,70);spokenKeys.clear();
    /* while walking with live voice on, liveGuide() speaks instead */
    if(canSpeak&&!($("livevoice").checked&&from==="me")){if($("autospeak").checked)speakLines(routeLines());else stopSpeech()}
  }
}

/* ---- map drawing ---- */
const map=$("map");
let layerRoute;
function drawMap(){
  sv("rect",{x:-600,y:-600,width:1800,height:2000,fill:"var(--ground)"},map);
  [[24,32],[80,28],[428,14]].forEach(([x,w])=>sv("rect",{x,y:-600,width:w,height:2000,fill:"var(--road)"},map));
  sv("line",{x1:68,y1:-600,x2:68,y2:1400,stroke:"var(--metro)","stroke-width":8},map);
  [["K.R. Road",98,300],["K.R. Road",40,560],["Lalbagh Fort Road",438,330],["Green Line metro",70,230]].forEach(([s,x,y])=>sv("text",{class:"small",transform:`translate(${x} ${y}) rotate(-90)`,"stroke":"var(--ground)","stroke-width":2.5},map,s));
  const shapes=sv("g",{},map);
  SHAPES.forEach(s=>{
    const d="M"+s.pts.replace(/ /g," L")+"Z"+(s.hole?" M"+s.hole.replace(/ /g," L")+"Z":"");
    const p=sv("path",{d,class:"bld "+(s.c==="park"?"park":s.c),"fill-rule":"evenodd"},shapes);
    if(s.id)p.dataset.place=s.id;
  });
  const walk=sv("g",{fill:"none","stroke-linecap":"round","stroke-linejoin":"round"},map);
  EDGES.forEach(e=>{const A=NODES[e.a],B=NODES[e.b],base={x1:A[0],y1:A[1],x2:B[0],y2:B[1]};
    if(e.check)sv("line",{...base,stroke:"var(--path-edge)","stroke-width":2.2,"stroke-dasharray":"3 5"},walk);
    else{sv("line",{...base,stroke:"var(--path-edge)","stroke-width":5.5},walk)}});
  EDGES.filter(e=>!e.check).forEach(e=>{const A=NODES[e.a],B=NODES[e.b];sv("line",{x1:A[0],y1:A[1],x2:B[0],y2:B[1],stroke:"var(--path)","stroke-width":3.5},walk)});
  sv("circle",{cx:285,cy:414,r:6,fill:"var(--metro)"},map);
  sv("text",{class:"small",x:285,y:406,stroke:"var(--ground)","stroke-width":2},map,"Tree");
  layerRoute=sv("g",{},map);
  SHAPES.forEach(s=>{(s.t||[]).forEach((line,i)=>sv("text",{class:s.small?"small":"lbl",x:s.at[0],y:s.at[1]+i*(s.small?8:10.5),stroke:s.c==="food"&&!s.small?"var(--food)":"var(--panel)","stroke-width":2.5},map,line))});
  [["e1","1","entrance-1"],["e2","2","entrance-2"],["e3","3","entrance-3"],["mg","M","main-gate"],["rvs","R","sangha-gate"]].forEach(([n,t,id])=>{
    const g=sv("g",{class:"pin"},map);g.dataset.place=id;
    sv("circle",{cx:NODES[n][0],cy:NODES[n][1],r:7},g);sv("text",{x:NODES[n][0],y:NODES[n][1]+2.7},g,t)});
  sv("text",{class:"lbl",x:122,y:420,stroke:"var(--panel)","stroke-width":2.5},map,"Main Gate");
  map.appendChild(layerMe);
}
const layerMe=document.createElementNS(NS,"g");
layerMe.style.pointerEvents="none";
function drawRoute(){
  layerRoute.textContent="";
  if(!current)return;
  const points=current.pts.map(p=>p.join(",")).join(" ");
  const base={points,fill:"none","stroke-linecap":"round","stroke-linejoin":"round"};
  sv("polyline",{...base,stroke:"var(--panel)","stroke-width":8},layerRoute);
  sv("polyline",{...base,stroke:"var(--route)","stroke-width":4.5},layerRoute);
  const a=current.pts[0],b=current.pts[current.pts.length-1];
  sv("circle",{cx:a[0],cy:a[1],r:9,fill:"none",stroke:"var(--route)","stroke-width":3},layerRoute);
  sv("circle",{cx:b[0],cy:b[1],r:10,fill:"none",stroke:"var(--route)","stroke-width":4},layerRoute);
}

/* ---- pan and zoom ---- */
const HOME=[[92,10],[432,705]];
let vb={x:55,y:0,w:400,h:720};
const size=()=>{const r=map.getBoundingClientRect();return{w:r.width||400,h:r.height||600,r}};
const apply=()=>map.setAttribute("viewBox",`${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
function fitPoints(pts,pad){
  const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),s=size();
  let x0=Math.min(...xs)-pad,x1=Math.max(...xs)+pad,y0=Math.min(...ys)-pad,y1=Math.max(...ys)+pad;
  const k=Math.max((x1-x0)/s.w,(y1-y0)/s.h,0.45);
  vb={w:s.w*k,h:s.h*k,x:(x0+x1-s.w*k)/2,y:(y0+y1-s.h*k)/2};apply();
}
const home=()=>fitPoints(HOME,0);
const toMap=(cx,cy)=>{const m=map.getScreenCTM().inverse();return[m.a*cx+m.c*cy+m.e,m.b*cx+m.d*cy+m.f]};
function zoomAt(f,cx,cy){
  const w=Math.min(1100,Math.max(110,vb.w*f));f=w/vb.w;
  const p=toMap(cx,cy);
  vb={x:p[0]-(p[0]-vb.x)*f,y:p[1]-(p[1]-vb.y)*f,w,h:vb.h*f};apply();
}
const mid=()=>{const r=size().r;return[r.left+r.width/2,r.top+r.height/2]};
$("zin").onclick=()=>zoomAt(.75,...mid());$("zout").onclick=()=>zoomAt(1.33,...mid());$("fit").onclick=home;
map.addEventListener("wheel",e=>{e.preventDefault();zoomAt(e.deltaY>0?1.15:.87,e.clientX,e.clientY)},{passive:false});
const ptr=new Map();let moved=0;
map.addEventListener("pointerdown",e=>{if(!ptr.size)moved=0;else moved=99;ptr.set(e.pointerId,[e.clientX,e.clientY]);try{map.setPointerCapture(e.pointerId)}catch(_){}});
map.addEventListener("pointermove",e=>{
  const old=ptr.get(e.pointerId);if(!old)return;
  const now=[e.clientX,e.clientY];
  if(ptr.size===1){
    moved+=dist(old,now);const a=toMap(...old),b=toMap(...now);vb.x-=b[0]-a[0];vb.y-=b[1]-a[1];apply();
  }else if(ptr.size===2){
    const other=[...ptr].find(([id])=>id!==e.pointerId)[1];
    const d0=dist(old,other),d1=dist(now,other);
    if(d0>0&&d1>0)zoomAt(d0/d1,(now[0]+other[0])/2,(now[1]+other[1])/2);
  }
  ptr.set(e.pointerId,now);
});
map.addEventListener("pointercancel",e=>ptr.delete(e.pointerId));
map.addEventListener("pointerup",e=>{
  ptr.delete(e.pointerId);if(moved>8||ptr.size)return;
  const p=toMap(e.clientX,e.clientY);
  if(mode==="pick"){setCustom(p,"Point picked on map");setMode(null);$("status").textContent="Start set from your tap.";update(true);return}
  if(mode==="cal"){calibrate(p);setMode(null);return}
  const hit=document.elementFromPoint(e.clientX,e.clientY),t=hit&&hit.closest("[data-place]");
  if(t)showCard(t.dataset.place);else $("card").hidden=true;
});
function showCard(id){const p=place(id);if(!p)return;cardId=id;$("cardname").textContent=p.name;$("cardnote").textContent=p.note;$("card").hidden=false}
$("cardx").onclick=()=>$("card").hidden=true;
$("cardto").onclick=()=>{$("to").value=cardId;destRoom=null;$("card").hidden=true;update(true)};
$("cardfrom").onclick=()=>{$("from").value=cardId;$("card").hidden=true;update(true)};

/* ---- start point, location ---- */
function setCustom(pt,label){
  let best=null;
  EDGES.forEach(e=>{const a=NODES[e.a],b=NODES[e.b],dx=b[0]-a[0],dy=b[1]-a[1];
    const t=Math.max(0,Math.min(1,((pt[0]-a[0])*dx+(pt[1]-a[1])*dy)/(dx*dx+dy*dy||1)));
    const s=[a[0]+t*dx,a[1]+t*dy],d=dist(pt,s);
    if(!best||d<best.d)best={d,snap:s,a:e.a,b:e.b,way:e.name,check:e.check}});
  custom={pt,...best,label};
  let o=$("from").querySelector('option[value="me"]');
  if(!o){o=document.createElement("option");o.value="me";$("from").prepend(o)}
  o.textContent=label;$("from").value="me";
}
function setMode(m){
  mode=m;$("pick").setAttribute("aria-pressed",m==="pick");$("cal").setAttribute("aria-pressed",m==="cal");
  $("banner").hidden=!m;$("banner").textContent=m==="pick"?"Tap the map where you are standing":m==="cal"?"Tap your true position to correct GPS":"";
  if(m){$("card").hidden=true;$("mapbox").scrollIntoView({block:"nearest"})}
}
$("pick").onclick=()=>setMode(mode==="pick"?null:"pick");
$("cal").onclick=()=>setMode(mode==="cal"?null:"cal");
let watch=null,raw=null,accuracy=0,offset=store.get("bit-offset")||[0,0],routedOnce=false;
const project=(lat,lng)=>[GEO.x+(lng-GEO.lng)*111320*Math.cos(GEO.lat*Math.PI/180)/GEO.mpu, GEO.y-(lat-GEO.lat)*110600/GEO.mpu];
function stopGps(){if(watch!==null)navigator.geolocation.clearWatch(watch);watch=null;raw=null;layerMe.textContent="";$("gps").setAttribute("aria-pressed","false");$("gps").textContent="Use my location";$("calrow").hidden=true;if(mode==="cal")setMode(null)}
function showGps(){
  const p=[raw[0]+offset[0],raw[1]+offset[1]];
  layerMe.textContent="";
  if(p[0]<-20||p[0]>500||p[1]<-60||p[1]>800){$("status").textContent="Your phone places you outside the mapped campus. Set your start on the map, or correct the position if you are on campus.";return}
  sv("circle",{cx:p[0],cy:p[1],r:Math.min(accuracy/GEO.mpu,250),fill:"var(--accent)","fill-opacity":.15},layerMe);
  sv("circle",{cx:p[0],cy:p[1],r:6,fill:"var(--accent)",stroke:"var(--panel)","stroke-width":2},layerMe);
  $("status").textContent=`Location found, accurate to about ${Math.round(accuracy)} m.`+(accuracy>30?" That is too rough to tell nearby buildings apart.":"");
  if($("from").value==="me"||!routedOnce){setCustom(p,"My location");update(!routedOnce);routedOnce=true}
  liveGuide();
}
function calibrate(p){if(!raw)return;offset=[p[0]-raw[0],p[1]-raw[1]];store.set("bit-offset",offset);showGps();$("status").textContent="Position corrected on this device."}
$("gps").onclick=()=>{
  if(watch!==null){stopGps();$("status").textContent="Location turned off.";return}
  const blocked="Location is not available here. Use “Set start on map” instead. GPS needs this page opened from a regular https website with location allowed.";
  if(!navigator.geolocation){$("status").textContent=blocked;return}
  $("status").textContent="Finding your location…";routedOnce=false;
  $("gps").setAttribute("aria-pressed","true");$("gps").textContent="Stop location";
  watch=navigator.geolocation.watchPosition(g=>{raw=project(g.coords.latitude,g.coords.longitude);accuracy=g.coords.accuracy;$("calrow").hidden=false;showGps()},
    err=>{if(err.code===1){stopGps();$("status").textContent=blocked}else $("status").textContent="No location signal yet. Try outdoors, or set your start on the map."},
    {enableHighAccuracy:true,maximumAge:5000,timeout:15000});
};

/* ---- search, selects ---- */
function fillSelects(){
  ["from","to"].forEach(id=>{const s=$(id);["Gates","BIT","Food","Parking","Nearby"].forEach(g=>{
    const og=el("optgroup",{label:g},s);PLACES.filter(p=>p.group===g&&!(id==="from"&&p.id==="main")).forEach(p=>el("option",{value:p.id},og,p.name))})});
}
$("from").onchange=()=>update(true);
$("to").onchange=()=>{destRoom=null;update(true)};
$("swap").onclick=()=>{const f=$("from").value,t=$("to").value;
  if(f==="me"){$("status").textContent="A map point can only be a start. Choose a named place to swap.";return}
  $("from").value=t==="main"?"entrance-1":t;$("to").value=f;destRoom=null;update(true)};
$("q").addEventListener("input",()=>{
  const words=$("q").value.toLowerCase().split(/\s+/).filter(Boolean),ul=$("results");ul.textContent="";ul.hidden=!words.length;
  if(!words.length)return;
  const has=s=>words.every(w=>s.toLowerCase().includes(w));
  const hits=[...rooms.filter(r=>has(r.room+" "+r.name+" "+(r.details||""))).map(r=>({title:`${r.room} ${r.name}`,sub:`Main Building, floor ${r.floor}`,room:r})),
    ...PLACES.filter(p=>has(p.name+" "+p.words+" "+p.group)).map(p=>({title:p.name,sub:p.group,id:p.id}))].slice(0,30);
  if(!hits.length){el("li",{class:"note"},ul,"No match. If it is a classroom or department, add it under “Add classrooms and departments”.");return}
  hits.forEach(h=>{const b=el("button",{type:"button"},el("li",{},ul));el("span",{},b,h.title);el("small",{},b,h.sub);
    b.onclick=()=>{destRoom=h.room||null;$("to").value=h.room?"main":h.id;openRoom=h.room||null;if(h.room){floor=h.room.floor;drawFloor()}ul.hidden=true;$("q").value="";update(true)}});
});

/* ---- floors and rooms ---- */
function parseRooms(text){
  const good=[],bad=[];
  text.split("\n").forEach((line,i)=>{if(!line.trim())return;
    const c=line.split(",").map(s=>s.trim()),f=(c[c.length-1]||"").toUpperCase().replace(/^0$/,"G");
    if(c.length>=3&&c[0]&&FLOORS.includes(f))good.push({room:c[0],name:c.slice(1,-1).join(", "),floor:f});else bad.push(i+1)});
  return{good,bad};
}
function drawFloor(){
  const bar=$("floorbtns");bar.textContent="";
  FLOORS.forEach(f=>{const b=el("button",{type:"button","aria-pressed":f===floor},bar,f);b.onclick=()=>{floor=f;drawFloor()}});
  const s=$("floorsvg");s.textContent="";
  sv("path",{d:"M30,15 H150 V90 H180 V200 H30 Z M62,62 H148 V160 H62 Z","fill-rule":"evenodd",fill:"var(--bit)",stroke:"var(--bit-edge)","stroke-width":1.5},s);
  sv("text",{x:105,y:108,"font-size":22},s,floor==="G"?"Ground":"Floor "+floor);
  sv("text",{x:105,y:126,"font-size":11,style:"fill:var(--muted)"},s,"courtyard");
  if(floor==="G")[["1",105,200],["2",105,15],["3",180,145]].forEach(([n,x,y])=>{const g=sv("g",{class:"pin"},s);sv("circle",{cx:x,cy:y,r:11},g);sv("text",{x,y:y+4.5,style:"font-size:13px"},g,n);g.onclick=()=>{$("to").value="entrance-"+n;destRoom=null;update(true)}});
  const ul=$("roomlist");ul.textContent="";
  const here=rooms.filter(r=>r.floor===floor);
  here.forEach(r=>{
    const li=el("li",{},ul),open=openRoom===r;
    const b=el("button",{type:"button","aria-expanded":open},li,`${r.room} ${r.name}`);
    const d=el("div",{class:"roomdetail"},li);d.hidden=!open;
    if(r.details)el("p",{class:"note"},d,r.details);
    if(r.photo){const im=el("img",{src:r.photo,alt:`${r.room} ${r.name}`,loading:"lazy"},d);im.onerror=()=>{im.hidden=true}}
    const go=el("button",{type:"button",class:"primary"},d,"Take me here");
    go.onclick=()=>{destRoom=r;$("to").value="main";openRoom=r;update(true)};
    b.onclick=()=>{openRoom=open?null:r;drawFloor()};
  });
  $("floornote").textContent=(here.length?"":"No rooms added for this floor yet. ")+"This outline is a schematic. Rooms, stairs and lifts will be placed once floor plans are available."+(floor==="G"?" Tap a numbered entrance to route there.":"");
}
$("saverooms").onclick=()=>{
  const{good,bad}=parseRooms($("roomtext").value);rooms=BASE_ROOMS.concat(good);destRoom=null;
  const saved=store.set("bit-rooms",$("roomtext").value);
  $("roomstatus").textContent=`${good.length} room${good.length===1?"":"s"} added.`+(bad.length?` Check line${bad.length===1?"":"s"} ${bad.join(", ")}: each needs room, name and a floor from G to 6.`:"")+(saved?"":" This browser could not save them for next time.");
  drawFloor();update();
};

/* ---- voice: read aloud, walking prompts, voice search (browser speech, no key needed) ---- */
const canSpeak="speechSynthesis" in window&&"SpeechSynthesisUtterance" in window;
let speaking=false,speechRun=0,listening=null;
const spokenKeys=new Set();
const spoken=s=>s.replace(/(\d+) m\b/g,"$1 metres").replace(/(\d+) min\b/g,"$1 minute").replace(/K\.R\./g,"K R").replace(/V\.V\./g,"V V");
function routeLines(){
  const out=[$("summary").textContent,...[...$("steps").children].map(li=>li.textContent)];
  if(!$("routewarn").hidden)out.push("Part of this route is unconfirmed. Walk it once to check.");
  return out.filter(Boolean).map(spoken);
}
function setSpeakUI(on){speaking=on;$("speak").setAttribute("aria-pressed",on);$("speak").textContent=on?"Stop":"Read aloud"}
function stopSpeech(){if(!canSpeak)return;speechRun++;speechSynthesis.cancel();setSpeakUI(false)}
function speakLines(lines){
  if(!canSpeak||!lines.length)return;
  speechSynthesis.cancel();const run=++speechRun;
  const vs=speechSynthesis.getVoices(),voice=vs.find(v=>v.lang==="en-IN")||vs.find(v=>v.lang.startsWith("en"))||null;
  lines.forEach((t,i)=>{
    const u=new SpeechSynthesisUtterance(t);u.lang=voice?voice.lang:"en-IN";if(voice)u.voice=voice;u.rate=.95;
    if(i===lines.length-1)u.onend=()=>{if(run===speechRun)setSpeakUI(false)};
    u.onerror=()=>{if(run===speechRun)setSpeakUI(false)};
    speechSynthesis.speak(u);
  });
  setSpeakUI(true);
}
/* Walking prompts. The route is rebuilt from the phone's position on every GPS fix,
   so legs[0] is where you are now and legs[1].start is the next turn. */
function liveGuide(){
  if(!canSpeak||!$("livevoice").checked||!current||$("from").value!=="me")return;
  const say=(key,lines)=>{if(spokenKeys.has(key))return;spokenKeys.add(key);speakLines(lines)};
  const to=$("to").value,legs=current.legs||[];
  if(current.metres<15){
    const lines=[`You have arrived at ${place(to).name}.`];
    if(destRoom&&to==="main")lines.push(spoken($("steps").lastElementChild.textContent));
    say("arrive-"+to,lines);return;
  }
  say("start-"+to,routeLines().slice(0,2));
  if(legs.length>1){
    const d=dist(current.pts[0],legs[1].start)*GEO.mpu,t=legs[1].text;
    if(d<20)say(t+legs[1].start,[`In ${Math.max(5,Math.round(d/5)*5)} metres, ${spoken(t.charAt(0).toLowerCase()+t.slice(1))}`]);
  }
}
/* Voice search: "take me to the canteen", "MBA block", "room 101" */
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
function heard(text){
  const words=text.toLowerCase().replace(/[.,!?]/g," ")
    .replace(/\b(take me to|take me|go to|navigate to|directions to|show me|where is|find|the|a|room|number|no)\b/g," ")
    .split(/\s+/).filter(Boolean);
  if(!words.length)return false;
  const has=s=>words.every(w=>s.toLowerCase().includes(w));
  const room=rooms.find(r=>has(r.room+" "+r.name+" "+(r.details||"")));
  const p=room?null:PLACES.find(x=>has(x.name+" "+x.words+" "+x.group));
  if(!room&&!p)return false;
  destRoom=room||null;$("to").value=room?"main":p.id;
  if(room){floor=room.floor;openRoom=room;drawFloor()}
  update(true);
  speakLines([`Taking you to ${room?room.room+" "+room.name:p.name}.`,...routeLines()]);
  return true;
}
function micDone(){listening=null;$("mic").setAttribute("aria-pressed","false");$("mic").textContent="Speak"}
$("mic").onclick=()=>{
  if(listening){listening.stop();return}
  stopSpeech();
  const r=new SR();listening=r;r.lang="en-IN";r.interimResults=false;r.maxAlternatives=1;
  $("mic").setAttribute("aria-pressed","true");$("mic").textContent="Listening…";
  $("status").textContent="Say a place, for example “take me to the canteen”.";
  r.onresult=e=>{
    const t=e.results[0][0].transcript;
    if(heard(t))$("status").textContent=`Heard “${t}”.`;
    else{$("status").textContent=`Heard “${t}”, but no matching place was found.`;speakLines(["Sorry, I could not find that place."])}
  };
  r.onerror=e=>{$("status").textContent=e.error==="not-allowed"||e.error==="service-not-allowed"?"The microphone is blocked. Allow it in your browser settings to use voice search.":e.error==="no-speech"?"I did not hear anything. Try again.":"Voice search is not available right now."};
  r.onend=micDone;
  try{r.start()}catch(_){micDone()}
};
$("speak").onclick=()=>{if(speaking)stopSpeech();else if(current)speakLines(routeLines())};
$("autospeak").checked=store.get("bit-autospeak")===true;
$("livevoice").checked=store.get("bit-livevoice")===true;
$("autospeak").onchange=()=>{store.set("bit-autospeak",$("autospeak").checked);if($("autospeak").checked&&current)speakLines(routeLines())};
$("livevoice").onchange=()=>{
  store.set("bit-livevoice",$("livevoice").checked);spokenKeys.clear();
  if(!$("livevoice").checked)return;
  if($("from").value==="me")liveGuide();else $("status").textContent="Tap “Use my location” so you can be guided as you walk."
};
if(!canSpeak)$("voicebox").hidden=true;
if(!SR)$("mic").hidden=true;
addEventListener("pagehide",()=>{if(canSpeak)speechSynthesis.cancel()});

/* ---- start ---- */
fillSelects();drawMap();
const savedText=store.get("bit-rooms");
if(typeof savedText==="string"){$("roomtext").value=savedText;rooms=BASE_ROOMS.concat(parseRooms(savedText).good)}else rooms=BASE_ROOMS.slice();
$("from").value="main-gate";$("to").value="nmb";
/* QR / share links: #at-<place> sets the start, #to-<place> sets the destination, e.g. #at-main-gate&to-nmb */
function fromHash(){
  let ok=false;
  location.hash.replace(/^#/,"").split("&").forEach(tok=>{
    const m=tok.match(/^(at|to)-([a-z0-9-]+)$/);
    if(!m||!place(m[2]))return;
    if(m[1]==="at"&&m[2]!=="main"){$("from").value=m[2];$("status").textContent=`Starting from ${place(m[2]).name}.`;ok=true}
    if(m[1]==="to"){$("to").value=m[2];destRoom=null;ok=true}
  });
  return ok;
}
fromHash();addEventListener("hashchange",()=>{if(fromHash())update(true)});
drawFloor();home();update();
let lastW=0;new ResizeObserver(()=>{const w=Math.round(size().w);if(w!==lastW){lastW=w;home()}}).observe(map);
