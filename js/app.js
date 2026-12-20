"use strict";
/* Saudi Sky — سماء السعودية
   Static, no build step. Data: Open-Meteo (client fetch, cached).
   Boundaries: geoBoundaries/OSM. Cities: GeoNames. */
const $=s=>document.querySelector(s);
const CITIES=window.CITIES.map((c,i)=>({id:i,en:c[0],ar:c[1],lat:c[2],lon:c[3],imp:c[4]}));
const state={lang:localStorage.getItem("sl-lang")||"ar",theme:localStorage.getItem("sl-theme")||"dark",
  unit:localStorage.getItem("sl-unit")||"C",layer:"heat",labels:true,selected:null,data:null,updated:null,stale:false};
const I18N={
 ar:{skip:"تخطَّ إلى الملخص",heat:"الحرارة",wind:"الرياح",labels:"الأسماء",light:"فاتح",dark:"داكن",
  kicker:"سماء السعودية — حرارة الآن",search:"بحث عن مدينة",searchPh:"ابحث عن مدينة…",
  warmest:"الأدفأ الآن",coldest:"الأبرد الآن",avg:"متوسط المملكة",loading:"جارٍ تحميل البيانات المباشرة…",
  failed:"تعذّر تحميل البيانات — أعد المحاولة بعد قليل",stale:"بيانات محفوظة من",updated:"آخر تحديث",
  cities:"مدينة",feels:"المحسوسة",hum:"الرطوبة",windL:"الرياح",sunrise:"الشروق",sunset:"الغروب",
  next24:"الـ٢٤ ساعة القادمة",next7:"الأيام السبعة القادمة",detailFail:"تفاصيل التوقعات غير متاحة حاليًا",
  source:'المصدر: <a href="https://open-meteo.com">Open-Meteo</a> · الحدود: geoBoundaries/OpenStreetMap · المدن: GeoNames. الحرارة بين المدن تقديرية بالاستيفاء من ٢٥٠ نقطة.',
  coldN:"الشمال بارد، والجنوب دافئ",coldNW:"الشمال بارد، والساحل دافئ",hot:"حرّ في كل المملكة",
  mild:"أجواء معتدلة في معظم المملكة",cold:"برد يعمّ المملكة",spread:"فارق",between:"بين",and:"و",
  kmh:"كم/س",ast:"بتوقيت السعودية",avgNote:"متوسط ٢٥٠ نقطة قياس",dirs:["شمالية","شمالية شرقية","شرقية","جنوبية شرقية","جنوبية","جنوبية غربية","غربية","شمالية غربية"],
  geo:{JOR:"الأردن",IRQ:"العراق",KWT:"الكويت",QAT:"قطر",ARE:"الإمارات",OMN:"عُمان",YEM:"اليمن",EGY:"مصر",RED:"البحر الأحمر",GULF:"الخليج العربي"}},
 en:{skip:"Skip to summary",heat:"Temperature",wind:"Wind",labels:"Labels",light:"Light",dark:"Dark",
  kicker:"SAUDI SKY — TEMPERATURE NOW",search:"Search cities",searchPh:"Search a city…",
  warmest:"Warmest now",coldest:"Coldest now",avg:"Kingdom average",loading:"Loading live data…",
  failed:"Could not load data — try again shortly",stale:"Cached data from",updated:"Updated",
  cities:"cities",feels:"Feels like",hum:"Humidity",windL:"Wind",sunrise:"Sunrise",sunset:"Sunset",
  next24:"Next 24 hours",next7:"Next 7 days",detailFail:"Forecast detail unavailable right now",
  source:'Source: <a href="https://open-meteo.com">Open-Meteo</a> · Boundaries: geoBoundaries/OpenStreetMap · Cities: GeoNames. Temperatures between cities are interpolated from 250 points.',
  coldN:"Cold north, warm south",coldNW:"Cold north, warm coast",hot:"Hot across the Kingdom",
  mild:"Mild across most of the Kingdom",cold:"Cold across the Kingdom",spread:"Spread",between:"between",and:"and",
  kmh:"km/h",ast:"AST",avgNote:"Mean of 250 station points",dirs:["N","NE","E","SE","S","SW","W","NW"],
  geo:{JOR:"Jordan",IRQ:"Iraq",KWT:"Kuwait",QAT:"Qatar",ARE:"UAE",OMN:"Oman",YEM:"Yemen",EGY:"Egypt",RED:"Red Sea",GULF:"Arabian Gulf"}}};
const t=()=>I18N[state.lang];
const name=c=>state.lang==="ar"?c.ar:c.en;
const altName=c=>state.lang==="ar"?c.en:c.ar;
const conv=v=>state.unit==="C"?v:v*9/5+32;
const fmt=v=>v==null||isNaN(v)?"—":Math.round(conv(v))+"°";
const bdi=v=>'<bdi dir="ltr">'+v+"</bdi>";
const dirName=d=>t().dirs[Math.round(((d%360)+360)%360/45)%8];
const timeFmt=ts=>new Date(ts).toLocaleTimeString(state.lang==="ar"?"ar-SA-u-nu-latn":"en-GB",
  {hour:"2-digit",minute:"2-digit",timeZone:"Asia/Riyadh"});

/* ---------- data ---------- */
const CACHE_KEY="sl-weather-v1",CACHE_MS=45*60*1000;
async function fetchWeather(){
  try{const c=JSON.parse(localStorage.getItem(CACHE_KEY)||"null");
    if(c&&Date.now()-c.at<CACHE_MS){state.data=c.data;state.updated=c.at;state.stale=false;return;}
  }catch(e){}
  const vars="temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m,is_day";
  const out=new Array(CITIES.length).fill(null);
  for(let i=0;i<CITIES.length;i+=50){
    const chunk=CITIES.slice(i,i+50);
    const url="https://api.open-meteo.com/v1/forecast?latitude="+chunk.map(c=>c.lat).join(",")+
      "&longitude="+chunk.map(c=>c.lon).join(",")+"&current="+vars+
      "&daily=sunrise,sunset&forecast_days=1&timezone=Asia%2FRiyadh";
    const r=await fetch(url); if(!r.ok) throw new Error("HTTP "+r.status);
    const j=await r.json(); const arr=Array.isArray(j)?j:[j];
    arr.forEach((d,k)=>{const cu=d.current||{};
      out[i+k]={temp:cu.temperature_2m,hum:cu.relative_humidity_2m,feels:cu.apparent_temperature,
        code:cu.weather_code,wind:cu.wind_speed_10m,wdir:cu.wind_direction_10m,
        sunrise:d.daily&&d.daily.sunrise?d.daily.sunrise[0]:null,
        sunset:d.daily&&d.daily.sunset?d.daily.sunset[0]:null};});
  }
  state.data=out;state.updated=Date.now();state.stale=false;
  try{localStorage.setItem(CACHE_KEY,JSON.stringify({at:state.updated,data:out}));}catch(e){}
}
async function fetchDetail(city){
  const key="sl-detail-"+city.id;
  try{const c=JSON.parse(localStorage.getItem(key)||"null");
    if(c&&Date.now()-c.at<3*3600*1000) return c.data;}catch(e){}
  const url="https://api.open-meteo.com/v1/forecast?latitude="+city.lat+"&longitude="+city.lon+
    "&hourly=temperature_2m&daily=temperature_2m_max,temperature_2m_min&forecast_days=7&timezone=Asia%2FRiyadh";
  const r=await fetch(url); if(!r.ok) throw new Error("HTTP "+r.status);
  const d=await r.json();
  try{localStorage.setItem(key,JSON.stringify({at:Date.now(),data:d}));}catch(e){}
  return d;
}

/* ---------- map projection (Web Mercator) ---------- */
const VIEW={lon0:31.5,lon1:59.5,lat0:13.5,lat1:34};
const merc=lat=>Math.log(Math.tan(Math.PI/4+lat*Math.PI/360));
let cam={scale:1,ox:0,oy:0};
const mapEl=$("#map"),windEl=$("#wind"),ctx=mapEl.getContext("2d"),wctx=windEl.getContext("2d");
let W=0,H=0,DPR=1;
function baseProject(lon,lat){
  const x=(lon-VIEW.lon0)/(VIEW.lon1-VIEW.lon0)*W;
  const y=(merc(VIEW.lat1)-merc(lat))/(merc(VIEW.lat1)-merc(VIEW.lat0))*H;
  return[x,y];
}
function project(lon,lat){const[x,y]=baseProject(lon,lat);
  return[(x-W/2)*cam.scale+W/2+cam.ox,(y-H/2)*cam.scale+H/2+cam.oy];}
function unproject(px,py){
  const x=(px-W/2-cam.ox)/cam.scale+W/2, y=(py-H/2-cam.oy)/cam.scale+H/2;
  const lon=VIEW.lon0+x/W*(VIEW.lon1-VIEW.lon0);
  const m=merc(VIEW.lat1)-y/H*(merc(VIEW.lat1)-merc(VIEW.lat0));
  const lat=(2*Math.atan(Math.exp(m))-Math.PI/2)*180/Math.PI;
  return[lon,lat];
}
function pathRings(c,rings){c.beginPath();
  for(const ring of rings){ring.forEach((p,i)=>{const[x,y]=project(p[0],p[1]);
    i?c.lineTo(x,y):c.moveTo(x,y);});c.closePath();}}

/* temperature ramp: slate -> teal -> sand -> amber -> rust -> deep red */
const RAMP=[[0,[58,84,120]],[10,[74,110,140]],[16,[63,138,140]],[21,[140,168,128]],
  [25,[216,196,138]],[29,[222,158,84]],[33,[208,106,58]],[37,[196,80,46]],[42,[160,48,38]],[48,[120,30,34]]];
function rampColor(v){
  if(v<=RAMP[0][0])return RAMP[0][1];
  for(let i=1;i<RAMP.length;i++){if(v<=RAMP[i][0]){
    const[a,ca]=RAMP[i-1],[b,cb]=RAMP[i],f=(v-a)/(b-a);
    return ca.map((c,k)=>Math.round(c+(cb[k]-c)*f));}}
  return RAMP[RAMP.length-1][1];
}
/* IDW field on an offscreen grid, smooth gradient (no band edges) */
const field=document.createElement("canvas");
function drawField(){
  if(!state.data)return;
  const gw=200,gh=150;field.width=gw;field.height=gh;
  const fc=field.getContext("2d"),img=fc.createImageData(gw,gh);
  const pts=CITIES.map((c,i)=>({lon:c.lon,lat:c.lat,v:state.data[i]?state.data[i].temp:null}))
    .filter(p=>p.v!=null);
  for(let gy=0;gy<gh;gy++)for(let gx=0;gx<gw;gx++){
    const lon=VIEW.lon0+(gx+0.5)/gw*(VIEW.lon1-VIEW.lon0);const my=merc(VIEW.lat1)-(gy+0.5)/gh*(merc(VIEW.lat1)-merc(VIEW.lat0));const lat=(2*Math.atan(Math.exp(my))-Math.PI/2)*180/Math.PI;
    let sw=0,sv=0;
    for(const p of pts){const dx=(lon-p.lon)*0.92,dy=lat-p.lat;
      const d2=dx*dx+dy*dy+0.02,w=1/(d2*d2);sw+=w;sv+=w*p.v;}
    const[r,g,b]=rampColor(sv/sw),o=(gy*gw+gx)*4;
    img.data[o]=r;img.data[o+1]=g;img.data[o+2]=b;img.data[o+3]=255;
  }
  fc.putImageData(img,0,0);
}
function cssVar(n){return getComputedStyle(document.documentElement).getPropertyValue(n).trim();}
function drawMap(){
  ctx.setTransform(DPR,0,0,DPR,0,0);
  ctx.fillStyle=cssVar("--sea");ctx.fillRect(0,0,W,H);
  /* neighbours muted */
  ctx.fillStyle=cssVar("--land");ctx.strokeStyle=cssVar("--line");ctx.lineWidth=1;
  for(const iso in window.NEIGHBORS){pathRings(ctx,window.NEIGHBORS[iso]);ctx.fill();ctx.stroke();}
  /* heat field clipped to Kingdom */
  if(state.layer==="heat"&&state.data){
    ctx.save();pathRings(ctx,window.SAU_BOUNDARY);ctx.clip();
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
    const[x0,y0]=project(VIEW.lon0,VIEW.lat1),[x1,y1]=project(VIEW.lon1,VIEW.lat0);ctx.drawImage(field,x0,y0,x1-x0,y1-y0);ctx.restore();
  }else{ctx.fillStyle=cssVar("--land");pathRings(ctx,window.SAU_BOUNDARY);ctx.fill();}
  /* subtle borders only — no isolines */
  ctx.strokeStyle=cssVar("--muted");ctx.globalAlpha=.55;ctx.lineWidth=1;
  pathRings(ctx,window.SAU_BOUNDARY);ctx.stroke();ctx.globalAlpha=1;
  drawLabels();
}
const GEO=[["JOR",36.6,31.6,0],["IRQ",43.8,33.2,0],["KWT",47.6,29.4,0],["QAT",51.2,25.3,0],
  ["ARE",54.4,24.2,0],["OMN",57.6,21.6,0],["YEM",47.6,15.4,0],["EGY",32.6,27.4,0],
  ["RED",37.6,22.6,-58],["GULF",51.6,27.3,-38]];
function drawLabels(){
  const box=$("#labels");box.innerHTML="";
  if(!state.labels)return;
  for(const[key,lon,lat,rot]of GEO){const[x,y]=project(lon,lat);
    if(x<-60||y<-30||x>W+60||y>H+30)continue;
    const el=document.createElement("span");el.className="geo"+(rot?" sea":"");
    el.textContent=t().geo[key];el.style.left=x+"px";el.style.top=y+"px";
    if(rot)el.style.transform=`translate(-50%,-50%) rotate(${rot}deg)`;
    box.appendChild(el);}
  if(!state.data)return;
  const PRIORITY=["Riyadh","Jeddah","Makkah","Madinah","Dammam","Tabuk","Taif","Ha'il","Buraydah","Najran","Khamis Mushait","Al Hufuf","Turaif","Arar","Sakakah","Qurayyat","Al Jubayl","Abha","Yanbu","Jizan","Bishah","Al Kharj","Hafar Al Batin","Rafha","Al-Ula","Wadi ad-Dawasir","Sharurah","Tayma","Duba","Qaisumah"];
  const prio=c=>{const i=PRIORITY.indexOf(c.en);return i<0?100+c.imp*10:i;};
  const maxImp=cam.scale>2.2?3:cam.scale>1.3?2:2;
  const placed=[];
  const order=CITIES.map((c,i)=>i).filter(i=>CITIES[i].imp<=maxImp||PRIORITY.includes(CITIES[i].en))
    .sort((a,b)=>prio(CITIES[a])-prio(CITIES[b]));
  const OFFS=[[0,0],[-46,0],[46,0],[0,26],[0,-30],[-46,24],[46,24],[-46,-28],[46,-28]];
  for(const i of order){const c=CITIES[i];
    const d=state.data[i];if(!d)continue;
    const[x,y]=project(c.lon,c.lat);
    if(x<24||y<16||x>W-24||y>H-16)continue;
    const label=name(c), w=Math.max(52,label.length*8+26), h=32;
    let spot=null;
    for(const[dx,dy]of OFFS){const cx=x+dx,cy=y+dy;
      if(cx-w/2<4||cx+w/2>W-4||cy<8||cy+h>H-4)continue;
      if(placed.some(r=>Math.abs(r[0]-cx)<(r[2]+w)/2&&Math.abs(r[1]-cy)<(r[3]+h)/2))continue;
      spot=[cx,cy];break;}
    if(!spot)continue;
    placed.push([spot[0],spot[1],w,h]);
    const b=document.createElement("button");
    b.className="lbl"+(c.imp===1?" major":"");b.type="button";
    b.style.left=spot[0]+"px";b.style.top=(spot[1]-4)+"px";
    b.setAttribute("aria-label",name(c)+" "+fmt(d.temp));
    b.innerHTML='<span class="dot"></span><bdi dir="ltr"><b>'+fmt(d.temp)+'</b></bdi> '+name(c);
    b.addEventListener("click",()=>selectCity(i,true));
    box.appendChild(b);}
}

/* ---------- wind particles ---------- */
let particles=[],raf=null;
function windAt(lon,lat){
  let sw=0,u=0,v=0;
  CITIES.forEach((c,i)=>{const d=state.data&&state.data[i];if(!d||d.wind==null)return;
    const dx=(lon-c.lon)*0.92,dy=lat-c.lat,d2=dx*dx+dy*dy+0.05,w=1/d2;
    const rad=(d.wdir+180)*Math.PI/180; /* direction wind blows toward */
    sw+=w;u+=w*d.wind*Math.sin(rad);v+=w*d.wind*Math.cos(rad);});
  return sw?[u/sw,v/sw]:[0,0];
}
function inSaudi(lon,lat){
  let inside=false;
  for(const ring of window.SAU_BOUNDARY)for(let i=0;i<ring.length-1;i++){
    const[x1,y1]=ring[i],[x2,y2]=ring[i+1];
    if((y1>lat)!==(y2>lat)&&lon<(x2-x1)*(lat-y1)/(y2-y1)+x1)inside=!inside;}
  return inside;
}
function spawn(){for(let k=0;k<40;k++){const lon=34.5+Math.random()*21,lat=16+Math.random()*16;
  if(inSaudi(lon,lat))return{lon,lat,age:0};}return{lon:45,lat:24,age:0};}
function windLoop(){
  if(state.layer!=="wind"){raf=null;wctx.clearRect(0,0,W,H);return;}
  wctx.setTransform(DPR,0,0,DPR,0,0);
  wctx.globalCompositeOperation="destination-out";
  wctx.fillStyle="rgba(0,0,0,0.08)";wctx.fillRect(0,0,W,H);
  wctx.globalCompositeOperation="source-over";
  wctx.strokeStyle=state.theme==="dark"?"rgba(237,230,218,.75)":"rgba(26,23,18,.65)";
  wctx.lineWidth=1;wctx.beginPath();
  for(const p of particles){
    const[u,v]=windAt(p.lon,p.lat);
    const[x1,y1]=project(p.lon,p.lat);
    p.lon+=u*0.0016;p.lat+=v*0.0016;p.age++;
    const[x2,y2]=project(p.lon,p.lat);
    wctx.moveTo(x1,y1);wctx.lineTo(x2,y2);
    if(p.age>140||!inSaudi(p.lon,p.lat))Object.assign(p,spawn());
  }
  wctx.stroke();
  raf=requestAnimationFrame(windLoop);
}
function setLayer(layer){
  state.layer=layer;
  document.querySelectorAll("[data-layer]").forEach(b=>{
    if(b.dataset.layer==="labels")b.classList.toggle("on",state.labels);
    else b.classList.toggle("on",b.dataset.layer===layer);});
  if(layer==="wind"&&state.data){
    if(!particles.length)particles=Array.from({length:420},spawn);
    if(!raf)windLoop();
  }
  drawMap();
}

/* ---------- rail / headline ---------- */
function stats(){
  const vals=CITIES.map((c,i)=>({c,d:state.data[i]})).filter(x=>x.d&&x.d.temp!=null);
  const avg=vals.reduce((s,x)=>s+x.d.temp,0)/vals.length;
  const sorted=[...vals].sort((a,b)=>b.d.temp-a.d.temp);
  const north=vals.filter(x=>x.c.lat>27),coast=vals.filter(x=>x.c.lon<40&&x.c.lat<24);
  const mean=a=>a.reduce((s,x)=>s+x.d.temp,0)/Math.max(1,a.length);
  return{vals,avg,hot:sorted[0],cold:sorted[sorted.length-1],warm:sorted.slice(0,5),
    coldList:sorted.slice(-5).reverse(),north:mean(north),coast:mean(coast)};
}
function headline(s){
  if(s.avg>=36)return t().hot;
  if(s.avg<=13)return t().cold;
  if(s.north<s.avg-4&&s.coast>s.avg+3)return t().coldNW;
  if(s.north<s.avg-4)return t().coldN;
  return t().mild;
}
function rankList(el,items){
  el.innerHTML="";
  items.forEach((x,i)=>{const li=document.createElement("li");
    const b=document.createElement("button");b.type="button";
    b.innerHTML='<span class="rank">'+(i+1)+'</span><span class="rname">'+name(x.c)+
      ' <span class="alt">'+altName(x.c)+'</span></span><span class="temp">'+bdi(fmt(x.d.temp))+'</span>';
    b.addEventListener("click",()=>selectCity(x.c.id,true));
    li.appendChild(b);el.appendChild(li);});
}
function renderRail(){
  if(!state.data)return;
  const s=stats();
  $("#headline").textContent=headline(s);
  $("#sub").innerHTML=bdi(s.vals.length)+" "+t().cities+" · "+t().updated+" "+bdi(timeFmt(state.updated))+" "+t().ast+
    " · "+t().spread+" "+bdi(fmt(s.cold.d.temp)+"–"+fmt(s.hot.d.temp));
  const sel=state.selected!=null?{c:CITIES[state.selected],d:state.data[state.selected]}:null;
  if(sel&&sel.d){
    $("#heroCity").textContent=name(sel.c)+" · "+altName(sel.c);
    $("#heroTemp").textContent=fmt(sel.d.temp);
    $("#heroSentence").innerHTML=t().feels+" "+bdi(fmt(sel.d.feels));
    $("#heroMetrics").innerHTML=t().hum+" "+bdi(Math.round(sel.d.hum)+"%")+" · "+t().windL+" "+
      dirName(sel.d.wdir)+" "+bdi(Math.round(sel.d.wind))+" "+t().kmh;
  }else{
    $("#heroCity").textContent=t().avg;
    $("#heroTemp").textContent=fmt(s.avg);
    $("#heroSentence").innerHTML=t().warmest+": "+name(s.hot.c)+" "+bdi(fmt(s.hot.d.temp))+
      " · "+t().coldest+": "+name(s.cold.c)+" "+bdi(fmt(s.cold.d.temp));
    $("#heroMetrics").textContent=t().avgNote;
  }
  rankList($("#ranked"),s.warm);rankList($("#rankedCold"),s.coldList);
  $("#source").innerHTML=t().source;
  $("#status").textContent=state.stale?t().stale+" "+timeFmt(state.updated):"";
}
function renderLegend(){
  const el=$("#legend");el.setAttribute("dir","ltr");
  let bar='<div class="bar">';
  for(let v=5;v<45;v+=2){const[r,g,b]=rampColor(v);
    bar+='<i style="background:rgb('+r+","+g+","+b+')"></i>';}
  bar+="</div>";
  const ticks=[5,15,25,35,45].map(v=>"<span>"+fmt(v)+(v===45?"+":"")+"</span>").join("");
  el.innerHTML=bar+'<div class="ticks">'+ticks+"</div>";
}

/* ---------- city detail ---------- */
let lastFocus=null;
async function selectCity(id,open){
  state.selected=id;renderRail();drawMap();
  if(!open)return;
  const c=CITIES[id],d=state.data[id],box=$("#detail"),body=$("#detailBody");
  lastFocus=document.activeElement;box.hidden=false;$("#detailClose").focus();
  const hhmm=s=>s?s.slice(11,16):"—";
  body.innerHTML="<h2>"+name(c)+"</h2><p class='muted'>"+altName(c)+"</p>"+
    "<p class='big' dir='ltr'>"+fmt(d.temp)+"</p>"+
    "<dl class='dgrid'>"+
    "<div><dt>"+t().feels+"</dt><dd>"+bdi(fmt(d.feels))+"</dd></div>"+
    "<div><dt>"+t().hum+"</dt><dd>"+bdi(Math.round(d.hum)+"%")+"</dd></div>"+
    "<div><dt>"+t().windL+"</dt><dd>"+dirName(d.wdir)+" "+bdi(Math.round(d.wind))+" "+t().kmh+"</dd></div>"+
    "<div><dt>"+t().sunrise+" / "+t().sunset+"</dt><dd dir='ltr'>"+hhmm(d.sunrise)+" / "+hhmm(d.sunset)+"</dd></div></dl>"+
    "<h2 style='font-size:16px;font-family:var(--sans);font-weight:700'>"+t().next24+"</h2>"+
    "<canvas class='chart' id='chart'></canvas>"+
    "<h2 style='font-size:16px;font-family:var(--sans);font-weight:700'>"+t().next7+"</h2><div id='days'></div>";
  try{
    const det=await fetchDetail(c);
    drawChart(det);drawDays(det);
  }catch(e){$("#days").innerHTML="<p class='muted'>"+t().detailFail+"</p>";}
}
function drawChart(det){
  const cv=$("#chart");if(!cv)return;
  const now=new Date(),times=det.hourly.time,temps=det.hourly.temperature_2m;
  let start=times.findIndex(x=>new Date(x)>=now);if(start<0)start=0;
  const slice=temps.slice(start,start+24);
  const dpr=window.devicePixelRatio||1,w=cv.clientWidth,h=110;
  cv.width=w*dpr;cv.height=h*dpr;const c=cv.getContext("2d");c.scale(dpr,dpr);
  const mn=Math.min(...slice)-1,mx=Math.max(...slice)+1;
  c.strokeStyle=cssVar("--ink");c.lineWidth=1.6;c.beginPath();
  slice.forEach((v,i)=>{const x=i/(slice.length-1)*(w-8)+4,y=h-14-(v-mn)/(mx-mn)*(h-34);
    i?c.lineTo(x,y):c.moveTo(x,y);});
  c.stroke();
  c.fillStyle=cssVar("--rust");const y0=h-14-(slice[0]-mn)/(mx-mn)*(h-34);
  c.beginPath();c.arc(4,y0,3.5,0,7);c.fill();
  c.fillStyle=cssVar("--muted");c.font="11px sans-serif";
  c.fillText(fmt(mx-1),4,12);c.fillText(fmt(mn+1),4,h-16);
  c.textAlign="center";
  for(let i=0;i<slice.length;i+=6){const x=i/(slice.length-1)*(w-8)+4;
    c.fillText(times[start+i].slice(11,16),Math.min(Math.max(x,16),w-16),h-2);}
  c.textAlign="start";
}
function drawDays(det){
  const el=$("#days");if(!el)return;
  const mx=det.daily.temperature_2m_max,mn=det.daily.temperature_2m_min;
  const lo=Math.min(...mn),hi=Math.max(...mx);
  el.innerHTML=det.daily.time.map((day,i)=>{
    const label=new Date(day+"T12:00:00").toLocaleDateString(
      state.lang==="ar"?"ar-SA-u-nu-latn":"en-GB",{weekday:"short",day:"numeric",month:"short"});
    const left=(mn[i]-lo)/(hi-lo)*100,width=(mx[i]-mn[i])/(hi-lo)*100;
    return "<div class='day'><span>"+label+"</span><span class='range'><i style='inset-inline-start:"+
      left+"%;width:"+width+"%'></i></span><span>"+fmt(mn[i])+" – "+fmt(mx[i])+"</span></div>";
  }).join("");
}
function closeDetail(){$("#detail").hidden=true;state.selected=null;
  cam={scale:1,ox:0,oy:0};renderRail();drawMap();
  if(lastFocus&&lastFocus.focus)lastFocus.focus();}
$("#detailClose").addEventListener("click",closeDetail);
document.addEventListener("keydown",e=>{
  if(e.key==="Escape"){closeDetail();$("#results").hidden=true;}
  if(e.key==="/"&&document.activeElement.tagName!=="INPUT"){e.preventDefault();$("#search").focus();}
});

/* ---------- search ---------- */
$("#search").addEventListener("input",e=>{
  const q=e.target.value.trim().toLowerCase(),box=$("#results");
  if(!q||!state.data){box.hidden=true;return;}
  const hits=CITIES.filter(c=>c.en.toLowerCase().includes(q)||c.ar.includes(q)).slice(0,8);
  box.innerHTML="";box.hidden=!hits.length;
  hits.forEach(c=>{const li=document.createElement("li"),b=document.createElement("button");
    b.type="button";b.innerHTML="<span>"+name(c)+" <span class='alt'>"+altName(c)+"</span></span><span>"+
      bdi(fmt(state.data[c.id].temp))+"</span>";
    b.addEventListener("click",()=>{box.hidden=true;selectCity(c.id,true);});
    li.appendChild(b);box.appendChild(li);});
});

/* ---------- controls / i18n / theme ---------- */
function applyLang(){
  document.documentElement.lang=state.lang;
  document.documentElement.dir=state.lang==="ar"?"rtl":"ltr";
  document.title=state.lang==="ar"?"سماء السعودية — Saudi Sky":"Saudi Sky — سماء السعودية";
  document.querySelectorAll("[data-i18n]").forEach(el=>{el.textContent=t()[el.dataset.i18n]||el.textContent;});
  document.querySelectorAll("[data-i18n-ph]").forEach(el=>{el.placeholder=t()[el.dataset.i18nPh];});
  $("#langBtn").textContent=state.lang==="ar"?"EN":"عربي";
  $("#themeBtn").textContent=state.theme==="dark"?t().light:t().dark;
  $("#unitBtn").textContent="°"+state.unit;
  localStorage.setItem("sl-lang",state.lang);
  renderRail();renderLegend();drawMap();
  if(state.selected!=null&&!$("#detail").hidden)selectCity(state.selected,true);
}
$("#langBtn").addEventListener("click",()=>{state.lang=state.lang==="ar"?"en":"ar";applyLang();});
$("#themeBtn").addEventListener("click",()=>{
  state.theme=state.theme==="dark"?"light":"dark";
  document.documentElement.dataset.theme=state.theme;
  localStorage.setItem("sl-theme",state.theme);applyLang();});
$("#unitBtn").addEventListener("click",()=>{
  state.unit=state.unit==="C"?"F":"C";localStorage.setItem("sl-unit",state.unit);applyLang();});
document.querySelectorAll("[data-layer]").forEach(b=>b.addEventListener("click",()=>{
  if(b.dataset.layer==="labels"){state.labels=!state.labels;setLayer(state.layer);}
  else setLayer(b.dataset.layer);}));

/* ---------- pan / zoom ---------- */
const wrap=$("#mapwrap");let drag=null;
wrap.addEventListener("pointerdown",e=>{
  if(e.target.closest("button,input,a,#controls,#zoomctl,#legend"))return;
  drag={x:e.clientX,y:e.clientY,ox:cam.ox,oy:cam.oy,moved:false};
  wrap.setPointerCapture(e.pointerId);});
wrap.addEventListener("pointermove",e=>{if(!drag)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(Math.abs(dx)+Math.abs(dy)>4)drag.moved=true;
  cam.ox=drag.ox+dx;cam.oy=drag.oy+dy;drawMap();});
wrap.addEventListener("pointerup",()=>{drag=null;});
wrap.addEventListener("wheel",e=>{e.preventDefault();
  cam.scale=Math.min(6,Math.max(1,cam.scale*(e.deltaY<0?1.15:0.87)));drawMap();},{passive:false});
$("#zin").addEventListener("click",()=>{cam.scale=Math.min(6,cam.scale*1.3);drawMap();});
$("#zout").addEventListener("click",()=>{cam.scale=Math.max(1,cam.scale/1.3);drawMap();});
$("#zreset").addEventListener("click",()=>{cam={scale:1,ox:0,oy:0};drawMap();});

/* ---------- boot ---------- */
function resize(){
  DPR=Math.min(2,window.devicePixelRatio||1);
  W=wrap.clientWidth;H=wrap.clientHeight;
  for(const el of[mapEl,windEl]){el.width=W*DPR;el.height=H*DPR;}
  if(state.data)drawField();
  drawMap();
}
window.addEventListener("resize",resize);
(async()=>{
  document.documentElement.dataset.theme=state.theme;
  resize();applyLang();
  $("#status").textContent=t().loading;
  try{await fetchWeather();}
  catch(e){
    try{const c=JSON.parse(localStorage.getItem(CACHE_KEY)||"null");
      if(c){state.data=c.data;state.updated=c.at;state.stale=true;}
    }catch(_){}
    if(!state.data){$("#status").textContent=t().failed;$("#headline").textContent=t().failed;return;}
  }
  $("#status").textContent="";
  drawField();renderRail();renderLegend();drawMap();
  $("#live").textContent=$("#headline").textContent;
})();
