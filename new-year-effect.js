/*! NewYearEffects 1.0 — universal, zero-dependency, budget-safe */
(()=>{
"use strict";
if(window.NewYear)return;
const S=document.currentScript||document.querySelector('script[src*="new-year-effects"]'),D=(S&&S.dataset)||{};
const N=(v,d)=>{const n=parseFloat(v);return isFinite(n)?n:d},B=(v,d)=>v==null?d:v!=="0"&&v!=="false";
const CFG={snow:N(D.snow,0),garland:B(D.garland,1),tinsel:B(D.tinsel,1),quality:D.quality||"auto",z:N(D.z,9990),opacity:N(D.opacity,.9),offset:N(D.offset,0),toggle:B(D.toggle,0),toggleStyle:D.toggleStyle||"left:14px;bottom:14px",autostart:B(D.autostart,1),months:D.months?D.months.split(",").map(Number):null,colors:D.colors?D.colors.split(","):["#ffd27a","#ff6b6b","#7ee0a8","#8ecbff","#fff3d6"],snowColor:D.snowColor||"255,255,255",key:D.key||"ny-fx"};
const root=document.documentElement,clamp=(v,a,b)=>v<a?a:v>b?b:v,rnd=(a,b)=>a+Math.random()*(b-a);
const reduce=matchMedia("(prefers-reduced-motion:reduce)").matches,coarse=matchMedia("(pointer:coarse)").matches;
const save=(navigator.connection||{}).saveData===true,cores=navigator.hardwareConcurrency||4,mem=navigator.deviceMemory;
let force=null;try{force=localStorage.getItem("motion")}catch{}
const cheap=root.classList.contains("yengil")&&force!=="on";
let tier=CFG.quality!=="auto"?CFG.quality:force==="on"?(coarse?"low":"mid"):reduce||save?"min":cores<=2||(mem!==undefined&&mem<=1)?"min":cheap||coarse&&(cores<=4||(mem!==undefined&&mem<=3))?"low":coarse||cores<=4?"mid":"high";
const PRESET={high:{n:150,fps:60,dpr:1.5,thr:5},mid:{n:90,fps:60,dpr:1.25,thr:8},low:{n:44,fps:30,dpr:1,thr:14},min:{n:26,fps:0,dpr:1,thr:16}};
const MINN=18;let P=PRESET[tier]||PRESET.mid,target=CFG.snow||P.n,count=target,fps=P.fps,dpr=1,W=0,H=0,GH=0,spans=1,spanW=1;
const TOP=CFG.offset+5,SAG=16;
const hex=(h,a)=>{const c=h.trim().replace("#",""),n=parseInt(c.length===3?c.split("").map(x=>x+x).join(""):c,16);return`rgba(${n>>16&255},${n>>8&255},${n&255},${a})`};
const st=document.createElement("style");
st.textContent=`[data-ny]{position:fixed;left:0;top:0;pointer-events:none;user-select:none;-webkit-user-select:none}[data-ny-s]{animation:nyBreath 6s ease-in-out infinite alternate}@keyframes nyBreath{from{opacity:.78}to{opacity:1}}@media print{[data-ny],#ny-toggle{display:none!important}}@media(prefers-reduced-motion:reduce){[data-ny-s]{animation:none!important}}`;
document.head.appendChild(st);
const mk=z=>{const c=document.createElement("canvas");c.setAttribute("data-ny","");c.setAttribute("aria-hidden","true");c.style.cssText=`width:100%;z-index:${z};opacity:${CFG.opacity}`;document.body.appendChild(c);return c};
const cs=mk(CFG.z),cl=mk(CFG.z+1),xs=cs.getContext("2d"),xl=cl.getContext("2d",{alpha:true,desynchronized:true});
let flakes=[],bulbs=[],sprSnow=[],sprBulb=[],raf=0,prev=0,acc=0,t=0,wind=0,mouse=0,running=0,dead=0;
let mAcc=0,mFrames=0,mCost=0,downs=0,ups=0;
const sprite=(s,fn)=>{const c=document.createElement("canvas");c.width=c.height=Math.max(1,Math.ceil(s*dpr));const x=c.getContext("2d");x.scale(dpr,dpr);fn(x,s);return c};
function build(){
sprSnow=[];
[.85,.6,.34].forEach(a=>{
sprSnow.push(sprite(24,(x,s)=>{const g=x.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);g.addColorStop(0,`rgba(${CFG.snowColor},${a})`);g.addColorStop(.4,`rgba(${CFG.snowColor},${a*.5})`);g.addColorStop(1,`rgba(${CFG.snowColor},0)`);x.fillStyle=g;x.fillRect(0,0,s,s)}));
sprSnow.push(sprite(28,(x,s)=>{const g=x.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);g.addColorStop(0,`rgba(${CFG.snowColor},${a*.35})`);g.addColorStop(1,`rgba(${CFG.snowColor},0)`);x.fillStyle=g;x.fillRect(0,0,s,s);x.translate(s/2,s/2);x.strokeStyle=`rgba(${CFG.snowColor},${a})`;x.lineWidth=1.1;x.lineCap="round";for(let i=0;i<6;i++){x.rotate(Math.PI/3);x.beginPath();x.moveTo(0,0);x.lineTo(0,-s*.4);x.moveTo(0,-s*.24);x.lineTo(s*.09,-s*.32);x.moveTo(0,-s*.24);x.lineTo(-s*.09,-s*.32);x.stroke()}}));
});
sprBulb=CFG.colors.map(c=>sprite(18,(x,s)=>{const g=x.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);g.addColorStop(0,"rgba(255,255,255,.95)");g.addColorStop(.16,hex(c,.95));g.addColorStop(.42,hex(c,.32));g.addColorStop(1,hex(c,0));x.fillStyle=g;x.fillRect(0,0,s,s)}));
}
const wireY=x=>{const i=clamp(Math.floor(x/spanW),0,spans-1),u=(x-i*spanW)/spanW;return TOP+4*SAG*u*(1-u)};
function seed(){
flakes=[];const n=Math.round(count);
for(let i=0;i<n;i++){const d=Math.random(),r=d<.5?rnd(1,1.9):d<.85?rnd(1.9,3.1):rnd(3.1,4.6);
flakes.push({x:rnd(0,W),y:rnd(-H,H),r,vy:12+d*46,ph:rnd(0,6.28),sp:rnd(.4,1.1),am:rnd(4,16),si:(d<.5?0:d<.85?2:4)+(Math.random()<.22?1:0)})}
bulbs=[];if(!CFG.garland)return;
const per=Math.max(2,Math.round(spanW/(tier==="low"||tier==="min"?78:52)));
for(let s=0;s<spans;s++)for(let j=0;j<per;j++){const u=(j+.5)/per,x=s*spanW+u*spanW;
bulbs.push({x,y:wireY(x)+5,ci:(s*per+j)%CFG.colors.length,ph:rnd(0,6.28),sp:rnd(.7,2.1)})}
}
function drawStatic(){
xs.clearRect(0,0,W,GH);if(!CFG.garland)return;
xs.strokeStyle="rgba(180,196,190,.34)";xs.lineWidth=1.1;xs.beginPath();
for(let i=0;i<spans;i++){const x0=i*spanW;xs.moveTo(x0,TOP);xs.quadraticCurveTo(x0+spanW/2,TOP+2*SAG,x0+spanW,TOP)}
xs.stroke();
if(CFG.tinsel){const th=Math.round(W/(tier==="low"||tier==="min"?13:6));
for(let i=0;i<th;i++){const x=rnd(0,W),y=wireY(x),len=rnd(10,34),col=i%2?"232,238,245":"233,201,124";
const g=xs.createLinearGradient(x,y,x,y+len);g.addColorStop(0,`rgba(${col},.5)`);g.addColorStop(.5,`rgba(${col},.24)`);g.addColorStop(1,`rgba(${col},0)`);
xs.strokeStyle=g;xs.lineWidth=.9;xs.beginPath();xs.moveTo(x,y);
for(let k=1;k<=3;k++){const u=k/3;xs.lineTo(x+Math.sin(u*6+i)*2.2,y+len*u)}
xs.stroke();xs.fillStyle=`rgba(${col},.75)`;xs.fillRect(x+Math.sin(i)*1.4,y+len*rnd(.3,.8),1,1)}}
xs.fillStyle="rgba(200,214,208,.5)";bulbs.forEach(b=>xs.fillRect(b.x-.8,b.y-5,1.6,3));
if(tier==="min")bulbs.forEach(b=>xl.drawImage(sprBulb[b.ci],b.x-9,b.y-9,18,18));
}
function resize(){
W=innerWidth;H=innerHeight;GH=CFG.offset+74;
dpr=Math.min(devicePixelRatio||1,P.dpr);
if(W*H*dpr*dpr>36e5)dpr=Math.max(1,Math.sqrt(36e5/(W*H)));
spans=Math.max(2,Math.round(W/260));spanW=W/spans;
cl.width=Math.round(W*dpr);cl.height=Math.round(H*dpr);cl.style.height=H+"px";
cs.width=Math.round(W*dpr);cs.height=Math.round(GH*dpr);cs.style.height=GH+"px";
xl.setTransform(dpr,0,0,dpr,0,0);xs.setTransform(dpr,0,0,dpr,0,0);
build();seed();drawStatic();
if(tier==="min"){xl.clearRect(0,0,W,H);flakes.forEach(f=>xl.drawImage(sprSnow[f.si],f.x-f.r,f.y-f.r,f.r*2,f.r*2))}
}
function render(dt){
t+=dt;wind=Math.sin(t*.23)*10+Math.sin(t*.07)*6+mouse;mouse*=.94;
xl.clearRect(0,0,W,H);
for(let i=0;i<flakes.length;i++){const f=flakes[i];
f.y+=f.vy*dt;f.ph+=f.sp*dt;f.x+=(wind+Math.sin(f.ph)*f.am)*dt;
if(f.y>H+6){f.y=-6;f.x=rnd(0,W)}
if(f.x<-8)f.x=W+8;else if(f.x>W+8)f.x=-8;
xl.drawImage(sprSnow[f.si],f.x-f.r,f.y-f.r,f.r*2,f.r*2)}
if(bulbs.length){for(let i=0;i<bulbs.length;i++){const b=bulbs[i];xl.globalAlpha=.5+.5*Math.sin(t*b.sp+b.ph);xl.drawImage(sprBulb[b.ci],b.x-9,b.y-9,18,18)}xl.globalAlpha=1}
}
function tune(cost){
mAcc+=cost;mFrames++;
if(mFrames<45)return;
const avg=mAcc/mFrames;mAcc=0;mFrames=0;
if(avg>6&&count>MINN){count=Math.max(MINN,Math.round(count*.72));downs++;seed();if(downs>=3&&fps>30)fps=30}
else if(avg<2.4&&downs>0&&ups<2&&count<target){count=Math.min(target,Math.round(count*1.2));ups++;seed()}
}
function loop(now){
raf=requestAnimationFrame(loop);
const dt=Math.min((now-prev)/1000,.05);prev=now;acc+=dt;
if(fps&&acc<1/fps)return;
const step=acc;acc=0;
const t0=performance.now();render(step);tune(performance.now()-t0);
}
function start(){if(running||dead||tier==="min")return;running=1;prev=performance.now();acc=0;raf=requestAnimationFrame(loop)}
function stop(){running=0;cancelAnimationFrame(raf);raf=0}
let btn=null;
if(CFG.toggle){
btn=document.createElement("button");btn.id="ny-toggle";btn.type="button";
btn.style.cssText=`position:fixed;${CFG.toggleStyle};z-index:${CFG.z+2};width:38px;height:38px;display:grid;place-items:center;border:1px solid rgba(150,165,160,.35);border-radius:50%;background:rgba(14,20,18,.72);color:#e8eef5;cursor:pointer;padding:0;-webkit-tap-highlight-color:transparent`;
btn.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M12 2v20M4.2 6.5l15.6 11M19.8 6.5l-15.6 11"/><path d="M12 6l-2.4-2.4M12 6l2.4-2.4M12 18l-2.4 2.4M12 18l2.4 2.4"/></svg>';
const paint=()=>{btn.style.opacity=running||tier==="min"?".95":".4";btn.setAttribute("aria-pressed",String(running||tier==="min"));btn.setAttribute("aria-label",running?"Bayram effektini o‘chirish":"Bayram effektini yoqish")};
btn.addEventListener("click",()=>{const on=running||tier==="min";if(on){stop();cl.style.display=cs.style.display="none"}else{cl.style.display=cs.style.display="";start()}try{localStorage.setItem(CFG.key,on?"0":"1")}catch{}paint()});
document.body.appendChild(btn);paint();
}
let off=0;try{off=localStorage.getItem(CFG.key)==="0"}catch{}
let rt=0;
const onResize=()=>{clearTimeout(rt);rt=setTimeout(resize,150)};
const onVis=()=>{document.hidden?stop():!off&&start()};
const onMove=e=>{if(!coarse)mouse=clamp(mouse+(e.movementX||0)*.35,-70,70)};
addEventListener("resize",onResize,{passive:true});
addEventListener("orientationchange",onResize,{passive:true});
document.addEventListener("visibilitychange",onVis);
addEventListener("focus",onVis);
if(!coarse)addEventListener("pointermove",onMove,{passive:true});
const allowed=!CFG.months||CFG.months.includes(new Date().getMonth()+1);
resize();
if(!allowed||off){cl.style.display=cs.style.display="none"}else start();
window.NewYear={
start(){off=0;cl.style.display=cs.style.display="";resize();start();try{localStorage.setItem(CFG.key,"1")}catch{}},
stop(){off=1;stop();cl.style.display=cs.style.display="none";try{localStorage.setItem(CFG.key,"0")}catch{}},
toggle(){(running||tier==="min")&&!off?this.stop():this.start()},
quality(q){if(!PRESET[q])return;tier=q;P=PRESET[q];target=CFG.snow||P.n;count=target;fps=P.fps;downs=ups=0;stop();resize();start()},
destroy(){dead=1;stop();removeEventListener("resize",onResize);removeEventListener("orientationchange",onResize);document.removeEventListener("visibilitychange",onVis);removeEventListener("blur",stop);removeEventListener("focus",onVis);removeEventListener("pointermove",onMove);cl.remove();cs.remove();st.remove();btn&&btn.remove();flakes=bulbs=sprSnow=sprBulb=[];delete window.NewYear},
get state(){return{tier,count,fps,dpr,running:!!running,particles:flakes.length,bulbs:bulbs.length}}
};
})();