// 倒果汁：點一杯拿起來，再點另一杯倒進去；同一種果汁裝滿一杯就送給等著喝的小動物
// 每種果汁有自己的水果形狀（色弱也分得出來）
const POUR_JUICES=[
  {k:'strawberry',c:'#FF7DA6',l:'#FFB8CF',d:'#E0507F',svg:'<path d="M20 37C9 31 3 20 7 13c3-5 9-5 13-2 4-3 10-3 13 2 4 7-2 18-13 24z" fill="#FF4F73"/><path d="M20 12c-5 1-9 0-11-4 4-2 8-1 10 1 0-3 1-5 3-6 1 2 1 4 0 6 3-2 6-3 10-1-2 4-7 5-12 4z" fill="#7FD36B"/><path d="M13 19v2M20 18v2M27 19v2M16 26v2M24 26v2M20 32v1" stroke="#FFE59A"/>'},
  {k:'banana',c:'#FFD64A',l:'#FFF0A8',d:'#DDA81E',svg:'<path d="M5 9c1-3 6-4 8-1 1 8 7 13 16 14 5 0 8 2 9 5s-1 7-5 8C18 39 4 27 5 9z" fill="#FFF39C"/><path d="M5 9c1-3 6-4 8-1l0 3-8 1z" fill="#B98243"/><path d="M38 27c1 4-1 7-5 8l-2-5c1-3 4-4 7-3z" fill="#B98243"/><path d="M11 19c3 8 9 12 17 13" stroke="#E5B93A"/>'},
  {k:'orange',c:'#FF9D45',l:'#FFCC97',d:'#DB7016',svg:'<circle cx="20" cy="20" r="16" fill="#FF8420"/><circle cx="20" cy="20" r="12" fill="#FFF1D8" stroke="none"/><g fill="#FFB04E" stroke="none"><path d="M20 18.500V10a10 10 0 0 1 7.400 4.200zM21.500 19l7-3.300a10 10 0 0 1-.2 9zM21 21l6 5.500a10 10 0 0 1-7 3.500zM19 21l-1 9a10 10 0 0 1-6.500-3.700zM18.500 19.500l-7.300 5a10 10 0 0 1 .5-9zM18.700 18.300l-6.200-4.200A10 10 0 0 1 18.700 10z"/></g>'},
  {k:'pear',c:'#7EDB6C',l:'#BFF2B0',d:'#409F3B',svg:'<path d="M20 9c5 0 5 5 6 8 1 4 8 6 8 13 0 5-6 8-14 8S6 35 6 30c0-7 7-9 8-13 1-3 1-8 6-8z" fill="#DDF78C"/><path d="M20 10c0-3 1-6 3-7" stroke="#8A5A33"/><path d="M22 7c3-4 8-4 11-2-2 4-7 5-11 2z" fill="#57B84A"/><path d="M11 29c0 3 2 5 5 5" stroke="#fff"/>'},
  {k:'blueberry',c:'#5FB8FF',l:'#B0DEFF',d:'#2F81CF',svg:'<circle cx="20" cy="21" r="15" fill="#4C7FE8"/><path d="M20 8l3 5 6-1-2 6 4 4-6 2-1 6-4-4-5 4-1-6-6-1 4-5-3-5 6 0z" fill="#2E4FA8" transform="translate(8 5) scale(.6)"/><path d="M9 25c1 4 4 7 8 8" stroke="#A9C8FF"/>'},
  {k:'grape',c:'#B685F5',l:'#DCC3FF',d:'#7D4CC7',svg:'<g fill="#9457E8"><circle cx="12" cy="15" r="6"/><circle cx="28" cy="15" r="6"/><circle cx="20" cy="14" r="6"/><circle cx="15" cy="24" r="6"/><circle cx="25" cy="24" r="6"/><circle cx="20" cy="32" r="6"/></g><path d="M20 9c0-3 1-5 3-6" stroke="#8A5A33"/><path d="M21 7c4-5 9-4 12-1-3 4-8 4-12 1z" fill="#6CC75A"/>'}
];
const POUR_PETS=['dog','cat','rabbit','bear','panda','lion','frog','monkey','pig','chick','unicorn','elephant','giraffe'];
// colors：幾種果汁；cap：一杯幾格；empty：空杯；min～max：最少要倒幾次
function pourLevel(L){
  if(L<3)return {colors:2,cap:3,empty:1,min:3,max:4};
  if(L<4)return {colors:3,cap:3,empty:2,min:4,max:6};
  if(L<5)return {colors:3,cap:4,empty:2,min:5,max:7};
  if(L<6)return {colors:3,cap:4,empty:2,min:6,max:8};
  if(L<7)return {colors:4,cap:4,empty:2,min:7,max:9};
  if(L<8)return {colors:4,cap:4,empty:2,min:8,max:10};
  if(L<9)return {colors:5,cap:4,empty:2,min:9,max:12};
  if(L<11)return {colors:5,cap:4,empty:2,min:10,max:13};
  if(L<12)return {colors:6,cap:4,empty:2,min:11,max:15};
  return {colors:6,cap:4,empty:2,min:12,max:16};
}
/* ---------- 規則（純函式）：tubes[i]＝由下往上的顏色；喝掉的杯子是 null ---------- */
function pourRun(t){let n=0;while(n<t.length&&t[t.length-1-n]===t[t.length-1])n++;return n}
// 從 a 倒到 b 可以倒幾格（0＝不能倒）
function pourCount(tubes,a,b,cap){
  const s=tubes[a],t=tubes[b];
  if(a===b||!s||!t||!s.length||t.length>=cap)return 0;
  if(t.length&&t[t.length-1]!==s[s.length-1])return 0;
  return Math.min(pourRun(s),cap-t.length);
}
function pourApply(tubes,a,b,cap){
  const n=pourCount(tubes,a,b,cap),out=tubes.slice();
  out[a]=tubes[a].slice(0,tubes[a].length-n);
  out[b]=tubes[b].concat(tubes[a].slice(tubes[a].length-n));
  return out;
}
function pourFull(t,cap){return !!t&&t.length===cap&&pourRun(t)===cap}
function pourDone(tubes,cap){return tubes.every(t=>!t||!t.length||pourFull(t,cap))}
// 還差幾次（每倒一次最多讓色塊少一塊）
function pourLeft(tubes){
  let blocks=0;const seen=new Set();
  for(const t of tubes)if(t)for(let i=0;i<t.length;i++){seen.add(t[i]);if(!i||t[i]!==t[i-1])blocks++}
  return blocks-seen.size;
}
// 解題搜尋（A*）：回傳 [[從,到],…]；沒有解或超過 limit 個盤面回傳 null
function pourSolve(tubes,cap,limit=20000){
  if(pourDone(tubes,cap))return [];
  const key=ts=>ts.map(t=>t?t.join(''):'').sort().join('|');
  const buckets=[],put=n=>{const f=n.g+n.h;(buckets[f]=buckets[f]||[]).push(n)};
  const seen=new Map([[key(tubes),0]]);
  put({ts:tubes,g:0,h:pourLeft(tubes),from:null,move:null});
  let used=0;
  for(let f=0;f<buckets.length;f++){
    while(buckets[f]&&buckets[f].length){
      const n=buckets[f].pop();
      if(pourDone(n.ts,cap)){const path=[];for(let k=n;k.move;k=k.from)path.unshift(k.move);return path}
      if(++used>limit)return null;
      for(let a=0;a<n.ts.length;a++){
        const s=n.ts[a];if(!s||!s.length||pourFull(s,cap))continue;
        const run=pourRun(s);let triedEmpty=false;
        for(let b=0;b<n.ts.length;b++){
          const c=pourCount(n.ts,a,b,cap);if(!c)continue;
          if(!n.ts[b].length){if(triedEmpty||run===s.length)continue;triedEmpty=true}
          const ts=pourApply(n.ts,a,b,cap),k=key(ts),g=n.g+1;
          if(seen.has(k)&&seen.get(k)<=g)continue;
          seen.set(k,g);
          put({ts,g,h:pourLeft(ts),from:n,move:[a,b]});
        }
      }
    }
  }
  return null;
}
// 出題：從完成的樣子反過來倒（所以一定有解），再用解題搜尋確認步數
function pourMake(L,rand=Math.random){
  const {colors,cap,empty,min,max}=pourLevel(L),total=colors+empty;
  const any=a=>a[Math.floor(rand()*a.length)];
  let best=null,bestOff=Infinity;
  for(let tries=0;tries<400;tries++){
    let ts=Array.from({length:total},(_,i)=>i<colors?Array(cap).fill(i):[]);
    for(let k=0;k<colors*14;k++){
      const moves=[];
      ts.forEach((b,i)=>{
        const run=pourRun(b);
        for(let n=1;n<=run;n++){
          if(n===run&&b.length!==n)continue;
          ts.forEach((a,j)=>{if(j!==i&&a.length+n<=cap&&!(n===b.length&&!a.length)&&a[a.length-1]!==b[b.length-1])moves.push([i,j,n])});
        }
      });
      if(!moves.length)break;
      const [i,j,n]=any(moves);
      ts=ts.slice();ts[j]=ts[j].concat(ts[i].slice(-n));ts[i]=ts[i].slice(0,-n);
    }
    if(ts.some(t=>pourFull(t,cap))||ts.filter(t=>!t.length).length<1)continue;
    const path=pourSolve(ts,cap);
    if(!path)continue;
    const off=path.length<min?min-path.length:path.length>max?path.length-max:0;
    if(off<bestOff){best={tubes:ts,moves:path.length};bestOff=off}
    if(!off)break;
  }
  // 杯子的位置打亂，每次看起來都不一樣
  const order=best.tubes.map((_,i)=>i);
  for(let i=order.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[order[i],order[j]]=[order[j],order[i]]}
  return {tubes:order.map(i=>best.tubes[i]),moves:best.moves};
}
/* ---------- 杯子的形狀和液面（座標以杯子中心為原點、y 往下） ---------- */
function pourShape(w,h){
  const rim=w*.1,taper=w*.1,wall=Math.max(3.5,w*.055),base=Math.max(7,w*.12);
  const half=y=>w/2-taper*(y+h/2)/h,y0=-h/2+rim,y1=h/2-base,i0=half(y0)-wall,i1=half(y1)-wall;
  return {w,h,rim,wall,base,half,y0,y1,poly:[[-i0,y0],[i0,y0],[i1,y1],[-i1,y1]]};
}
function pourTurn(poly,a){const c=Math.cos(a),s=Math.sin(a);return poly.map(([x,y])=>[x*c-y*s,x*s+y*c])}
// 水平線 y 以下的部分：[面積, 重心x, 重心y]
function pourBelow(pts,y){
  let area=0,cx=0,cy=0,first=null,prev=null;
  const edge=(p,q)=>{const k=p[0]*q[1]-q[0]*p[1];area+=k;cx+=(p[0]+q[0])*k;cy+=(p[1]+q[1])*k};
  const push=p=>{if(prev)edge(prev,p);else first=p;prev=p};
  for(let i=0;i<pts.length;i++){
    const p=pts[i],q=pts[(i+1)%pts.length],a=p[1]>=y,b=q[1]>=y;
    if(a)push(p);
    if(a!==b)push([p[0]+(q[0]-p[0])*(y-p[1])/(q[1]-p[1]),y]);
  }
  if(!first)return [0,0,y];
  edge(prev,first);
  return Math.abs(area)<1e-6?[0,first[0],y]:[Math.abs(area)/2,cx/(3*area),cy/(3*area)];
}
// 裝了 area 這麼多果汁時，水面在哪裡
function pourSurface(pts,area){
  let lo=Infinity,hi=-Infinity;for(const p of pts){lo=Math.min(lo,p[1]);hi=Math.max(hi,p[1])}
  for(let i=0;i<18;i++){const m=(lo+hi)/2;if(pourBelow(pts,m)[0]>area)lo=m;else hi=m}
  return (lo+hi)/2;
}
// 要傾斜到幾度，水面才會剛好碰到杯口（果汁越少要越斜）
function pourTilt(poly,area){
  let lo=0,hi=1.5;
  for(let i=0;i<14;i++){const m=(lo+hi)/2,p=pourTurn(poly,m);if(pourSurface(p,area)<=p[1][1])hi=m;else lo=m}
  return hi;
}
// n 個杯子在 W×H 裡怎麼排：排數、每排幾個、杯子多大
function pourGrid(n,W,H){
  let best=null;
  for(let rows=1;rows<=3;rows++){
    const cols=Math.ceil(n/rows),cell=Math.min(W/cols,270),rowH=H/rows;
    const lift=Math.max(14,Math.min(26,rowH*.11)),room=rowH-lift-20;
    let w=Math.min(cell*.86,220),h=Math.min(room,w*(W>H*1.3||cols>3?2.3:rows===1?2.1:1.95));
    if(h<w*1.45)w=h/1.45;
    if(!best||w*h>best.w*best.h*1.02)best={rows,cell,w,h,lift,rowH:Math.min(rowH,h+lift+20+h*.22)};
  }
  // 每排平均分（7 杯是 3、2、2，不會剩一杯孤零零）
  const spots=[];
  for(let r=0,left=n;r<best.rows;r++){const k=Math.ceil(left/(best.rows-r));left-=k;for(let i=0;i<k;i++)spots.push({r,x:(i-(k-1)/2)*best.cell,k})}
  return {...best,spots};
}
// 小圖（SVG）先畫到小畫布，之後每一格畫都很快
const pourUri=svg=>'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="-2 0 44 42" fill="none" stroke="#2F3A68" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${svg}</svg>`);
const pourFruits={};
function pourFruit(j){
  let s=pourFruits[j.k];if(s)return s;
  s=pourFruits[j.k]=document.createElement('canvas');s.width=s.height=96;
  const im=new Image();im.onload=()=>s.getContext('2d').drawImage(im,0,0,96,96);im.src=pourUri(j.svg);
  return s;
}
// 杯子的前後兩張圖：後面是玻璃和杯口，前面是描邊和反光，果汁夾在中間
function pourGlassArt(o){
  const pad=8,r=Math.min(3,(devicePixelRatio||1)),cw=o.w+pad*2,ch=o.h+pad*2,ink='#2F3A68',line=Math.max(2.6,o.w*.034);
  const sheet=draw=>{
    const c=document.createElement('canvas');c.width=Math.ceil(cw*r);c.height=Math.ceil(ch*r);
    const x=c.getContext('2d');x.setTransform(r,0,0,r,cw/2*r,ch/2*r);x.lineJoin=x.lineCap='round';draw(x);return c;
  };
  const body=(x,inset=0,yb=o.h/2)=>{
    const t=o.half(o.y0)-inset,b=o.half(yb)-inset,k=o.w*.15;
    x.moveTo(-t,o.y0);x.lineTo(-b-(t-b)*k/o.h,yb-k);x.quadraticCurveTo(-b,yb,-b+k,yb);
    x.lineTo(b-k,yb);x.quadraticCurveTo(b,yb,b+(t-b)*k/o.h,yb-k);x.lineTo(t,o.y0);
  };
  const mouth=o.half(o.y0);
  const back=sheet(x=>{
    const g=x.createLinearGradient(-o.w/2,0,o.w/2,0);
    g.addColorStop(0,'#CFE9FB');g.addColorStop(.3,'#F3FBFF');g.addColorStop(.7,'#EAF7FF');g.addColorStop(1,'#C3E1F7');
    x.beginPath();body(x);x.closePath();x.fillStyle=g;x.fill();
    x.beginPath();x.ellipse(0,o.y0,mouth,o.rim,0,0,7);x.fillStyle='#F6FCFF';x.fill();
    x.beginPath();x.ellipse(0,o.y0,mouth-o.wall,o.rim*.62,0,0,7);x.fillStyle='#D7ECFA';x.fill();
  });
  const front=sheet(x=>{
    // 兩側的玻璃陰影和厚厚的杯底
    x.save();x.beginPath();body(x);x.closePath();x.clip();
    const g=x.createLinearGradient(-o.w/2,0,o.w/2,0);
    g.addColorStop(0,'rgba(47,58,104,.2)');g.addColorStop(.14,'rgba(255,255,255,.18)');g.addColorStop(.4,'rgba(255,255,255,0)');g.addColorStop(.82,'rgba(47,58,104,.02)');g.addColorStop(1,'rgba(47,58,104,.24)');
    x.fillStyle=g;x.fillRect(-o.w,-o.h,o.w*2,o.h*2);
    const b=x.createLinearGradient(0,o.y1,0,o.h/2);b.addColorStop(0,'rgba(255,255,255,.85)');b.addColorStop(1,'rgba(188,220,246,.95)');
    x.fillStyle=b;x.fillRect(-o.w,o.y1,o.w*2,o.base+9);
    x.restore();
    // 反光
    const hx=-o.half(0)+o.wall+o.w*.12;
    x.strokeStyle='rgba(255,255,255,.82)';x.lineWidth=o.w*.085;
    x.beginPath();x.moveTo(hx-o.w*.035,-o.h*.24);x.lineTo(hx,o.h*.06);x.stroke();
    x.beginPath();x.moveTo(hx+o.w*.008,o.h*.16);x.lineTo(hx+o.w*.01,o.h*.175);x.stroke();
    x.strokeStyle='rgba(255,255,255,.4)';x.lineWidth=o.w*.05;
    x.beginPath();x.moveTo(-hx+o.w*.02,-o.h*.2);x.lineTo(-hx-o.w*.03,o.h*.26);x.stroke();
    // 描邊
    x.strokeStyle=ink;x.lineWidth=line;
    x.beginPath();body(x);x.stroke();
    x.beginPath();x.ellipse(0,o.y0,mouth,o.rim,0,0,7);x.stroke();
  });
  // 果汁只能畫在杯子裡面
  const clip=new Path2D(),[[ax,ay],[bx],[cx,cy]]=o.poly,k=o.w*.13;
  clip.moveTo(ax,ay);clip.lineTo(-cx-(bx-cx)*k/o.h,cy-k);clip.quadraticCurveTo(-cx,cy,-cx+k,cy);
  clip.lineTo(cx-k,cy);clip.quadraticCurveTo(cx,cy,cx+(bx-cx)*k/o.h,cy-k);clip.lineTo(bx,ay);clip.closePath();
  return {back,front,clip,cw,ch};
}
const POUR_SAY={yum:['好好喝！','咕嚕咕嚕！'],help:'小貓再送一個杯子給你！'};
GAMES.pour=function(stage,L,done){
  const lv=pourLevel(L),cap=lv.cap,g=gen;
  const root=div('g-pour'),stand=div('pour-stand'),guests=div('pour-guests'),shelves=div('pour-shelves'),view=div('pour-view');
  const juices=pick(POUR_JUICES,lv.colors),pets=pick(POUR_PETS,lv.colors);
  const valid=()=>g===gen&&root.isConnected;
  const tween=(ms,fn,ease='inOut')=>new Promise(ok=>FX.tween(ms,fn,{ease,then:ok}));
  const mix=(a,b,k)=>a+(b-a)*k,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  // 果汁攤：遮陽棚＋等著喝的小動物，每隻前面掛著想喝的水果
  const scallops=9;
  let awning='';
  for(let i=0;i<scallops;i++)awning+=`<path d="M${i*20} 0h20v16a10 10 0 0 1-20 0z" fill="${i%2?'#FFF8EF':'#FF9EC0'}"/>`;
  stand.innerHTML=`<svg class="pour-awning" viewBox="0 0 ${scallops*20} 28" preserveAspectRatio="none" aria-hidden="true">${awning}</svg>`;
  const guestEls=juices.map((j,i)=>{
    const el=div('pour-guest');el.style.setProperty('--c',j.l);el.style.setProperty('--i',i);
    el.innerHTML=`<div class="pour-pet">${art(pets[i])}</div><div class="pour-ticket"><img src="${pourUri(j.svg)}" alt="" draggable="false"></div>`;
    el.pet=el.firstChild;el.ticket=el.lastChild;guests.append(el);return el;
  });
  stand.append(guests);root.append(shelves,stand,view);stage.append(root);
  const cvs=FX.canvas(view,'pour-canvas'),ctx=cvs.ctx;
  const OX=12,OY=70; // 畫布比遊戲區大一圈，倒的時候杯子可以超出去
  let tubes=pourMake(L).tubes,geo=null,shape=null,grid=null;
  let sel=-1,hover=null,pouring=0,served=0,rescuing=false,finished=false;
  const glass=units=>({units,x:0,y:0,vx:0,vy:0,ang:0,va:0,phi:0,pv:0,pvx:0,amp:0,sc:0,hx:0,hy:0,glow:0,hint:0,straw:0,z:0,seed:Math.random()*9,
    busy:false,script:false,gone:false,drag:null,stream:null,dirty:true,tops:[],mids:[]});
  const views=tubes.map(t=>glass(t.map(c=>({c,v:1}))));
  const local=o=>{const r=root.getBoundingClientRect(),p=FX.center(o);return [p.x-r.left,p.y-r.top]};
  const client=(x,y)=>{const r=root.getBoundingClientRect();return [r.left+x,r.top+y]};
  // 解題：同一個盤面永遠給同一步，照著做一定會完成
  const memo=new Map(),keyOf=ts=>JSON.stringify(ts);
  function plan(){
    const k=keyOf(tubes);
    if(!memo.has(k)){
      const path=pourSolve(tubes,cap);
      if(!path)memo.set(k,null);
      else{let ts=tubes;for(const m of path){memo.set(keyOf(ts),m);ts=pourApply(ts,m[0],m[1],cap)}}
    }
    return memo.get(k);
  }
  /* ---------- 版面 ---------- */
  function layout(){
    const W=root.clientWidth,H=root.clientHeight;if(!W||!H)return;
    const land=W>H*1.25,m=lv.colors,cols=land&&m>3?2:land?1:m,rows=Math.ceil(m/cols);
    let sw,sh,pet,aw;
    if(land){sh=H-2;aw=clamp(sh*.1,20,40);pet=Math.min((sh-aw*.6)/rows-26,W*.26/cols-8,150);sw=Math.max(cols*(pet+14)+10,W*.15)}
    else{sw=Math.min(W,720);aw=clamp(H*.052,22,44);pet=Math.min((sw-12)/cols-6,H*(m<3?.3:m<4?.22:.165),200);sh=aw*.72+pet+clamp(pet*.3,24,44)+6}
    stand.style.cssText=`left:${land?0:(W-sw)/2}px;top:0;width:${sw}px;height:${sh}px;--pet:${pet}px;--aw:${aw}px;--cols:${cols}`;
    guests.classList.toggle('pair',cols===2&&m%2===1);
    const X=land?sw+12:0,Y=land?0:sh+6,gw=W-X,gh=H-Y;
    grid=pourGrid(views.length,gw,gh);
    if(!geo||geo.w!==grid.w||geo.h!==grid.h){
      geo=pourShape(grid.w,grid.h);shape=pourGlassArt(geo);
      const p=geo.poly;geo.unit=pourBelow(p,geo.y0+(geo.y1-geo.y0)*.15)[0]/cap;
      geo.tilts=Array.from({length:cap*8+1},(_,i)=>pourTilt(p,geo.unit*i/8));
      views.forEach(v=>v.dirty=true);
    }
    shelves.replaceChildren();
    const top=Y+(gh-grid.rows*grid.rowH)/2,shelf=r=>top+(r+1)*grid.rowH;
    views.forEach((v,i)=>{
      const p=grid.spots[i];
      v.hx=X+gw/2+p.x;v.hy=shelf(p.r)-18-grid.h/2;
      if(!v.placed){v.placed=true;v.x=v.hx;v.y=v.hy-40}
      if(grid.spots[i+1]?.r!==p.r){
        const s=div('pour-shelf'),w=Math.min(gw,p.k*grid.cell+16);
        s.style.cssText=`left:${X+(gw-w)/2}px;top:${shelf(p.r)-20}px;width:${w}px`;shelves.append(s);
      }
    });
    cvs.fit();
  }
  // 重新量液面（杯子轉動、果汁變多變少時才需要）
  function measure(v){
    const pts=pourTurn(geo.poly,v.ang-v.phi);let sum=0,[a0,x0,y0]=[0,0,0];
    v.tops.length=v.mids.length=0;
    for(const u of v.units){
      sum+=u.v*geo.unit;
      const y=pourSurface(pts,sum),[a1,x1,y1]=pourBelow(pts,y),d=a1-a0;
      v.tops.push(y);v.mids.push(d>1?[(a1*x1-a0*x0)/d,(a1*y1-a0*y0)/d]:[x1,y]);
      [a0,x0,y0]=[a1,x1,y1];
    }
    v.dirty=false;
  }
  const tiltFor=n=>{const i=clamp(n,0,cap)*8,k=Math.floor(i);return k>=cap*8?geo.tilts[cap*8]:mix(geo.tilts[k],geo.tilts[k+1],i-k)};
  /* ---------- 物理：杯子用彈簧回家，果汁會晃 ---------- */
  function move(v,dt){
    if(!v.script){
      const tx=v.drag?v.drag[0]:v.hx,ty=v.drag?v.drag[1]:v.hy-(views[sel]===v?grid.lift:0),k=v.drag?480:270,c=v.drag?36:19;
      v.vx+=(k*(tx-v.x)-c*v.vx)*dt;v.vy+=(k*(ty-v.y)-c*v.vy)*dt;v.x+=v.vx*dt;v.y+=v.vy*dt;
      const want=v.drag?clamp(v.vx*.0007,-.35,.35):0;
      v.va+=(190*(want-v.ang)-13*v.va)*dt;v.ang+=v.va*dt;
      v.pv+=(v.vx-v.pvx)*.0045;v.pvx=v.vx;
    }else v.pvx=v.vx=v.vy=v.va=0;
    v.pv+=(-130*v.phi-5.5*v.pv)*dt;v.phi=clamp(v.phi+v.pv*dt,-.4,.4);
    v.amp+=(1.3+Math.min(4,Math.abs(v.pv)*1.3)-v.amp)*Math.min(1,dt*4);
    v.hint+=((canTake(v)?1:0)-v.hint)*Math.min(1,dt*10);
    v.glow=Math.max(v.glow-dt*1.5,views[sel]===v?.9:0);
    if(Math.abs(v.phi)+Math.abs(v.ang)>.0015||v.script)v.dirty=true;
  }
  const canTake=v=>sel>=0&&(diff===1||v===hover)&&!v.busy&&views[sel]!==v&&pourCount(tubes,sel,views.indexOf(v),cap)>0;
  /* ---------- 畫 ---------- */
  // 一條會動的液面：從上面看杯子，所以中間往下彎一點
  function wave(y,R,amp,bow,t,seed){
    const q=60/geo.w,half=geo.w*.42;
    ctx.beginPath();ctx.moveTo(-R,R*2);
    for(let x=-R;x<=R;x+=4)ctx.lineTo(x,y+bow*Math.max(0,1-x*x/half/half)+Math.sin(x*.16*q+t*2.6+seed)*amp+Math.sin(x*.07*q-t*1.7)*amp*.6);
    ctx.lineTo(R,R*2);ctx.closePath();
  }
  // 最上面那層的水面（橢圓，和杯口一樣的角度）
  function surface(v,y,j,amp,bow,t){
    let a=Infinity,b=-Infinity;
    const pts=pourTurn(geo.poly,v.ang-v.phi);
    pts.forEach((p,i)=>{const q=pts[(i+1)%4];if((p[1]>=y)!==(q[1]>=y)){const x=p[0]+(q[0]-p[0])*(y-p[1])/(q[1]-p[1]);a=Math.min(a,x);b=Math.max(b,x)}});
    if(!(b>a))return;
    ctx.beginPath();ctx.ellipse((a+b)/2,y+Math.sin(t*2.6+v.seed)*amp*.5,(b-a)/2,bow*1.06,Math.sin(t*3+v.seed)*amp*.012,0,7);
    ctx.fillStyle=j.l;ctx.fill();ctx.lineWidth=1.6;ctx.strokeStyle=j.d;ctx.globalAlpha=.5;ctx.stroke();ctx.globalAlpha=1;
    ctx.beginPath();ctx.ellipse((a+b)/2-(b-a)*.14,y-bow*.1,(b-a)*.2,bow*.34,0,0,7);ctx.fillStyle='rgba(255,255,255,.55)';ctx.fill();
  }
  function liquid(v,t){
    if(!v.units.length)return;
    if(v.dirty)measure(v);
    ctx.save();ctx.clip(shape.clip);ctx.rotate(v.phi-v.ang);
    const R=Math.hypot(geo.w,geo.h)/2+4,amp=reduceMotion?.6:v.amp,last=v.units.length-1,bow=geo.rim*.62*Math.max(.25,Math.cos(v.ang-v.phi));
    let open=true;
    for(let i=last;i>=0;i--){
      const u=v.units[i],up=v.units[i+1];
      if(u.v<.02||up&&up.c===u.c&&up.v>.02)continue;
      const j=juices[u.c];
      wave(v.tops[i],R,amp,bow,t,v.seed+i);ctx.fillStyle=j.c;ctx.fill();
      if(open){open=false;surface(v,v.tops[i],j,amp,bow,t);continue}
      ctx.lineWidth=geo.w*.06;ctx.strokeStyle=j.l;ctx.stroke();
      ctx.lineWidth=1.6;ctx.strokeStyle=j.d;ctx.globalAlpha=.55;ctx.stroke();ctx.globalAlpha=1;
    }
    // 小泡泡慢慢往上
    const bottom=geo.h/2-geo.base,top=v.tops[last];
    if(Math.abs(v.ang)<.3)for(let b=0;b<4;b++){
      const k=(t*(.12+b*.03)+v.seed*(b+1)*.37)%1,y=mix(bottom,top,k);
      ctx.globalAlpha=.6*Math.min(1,(1-k)*4);ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(((v.seed*(b+3)*1.7)%1-.5)*geo.w*.5+Math.sin(t*2+b)*2,y,1.2+b%3*.7,0,7);ctx.fill();
    }
    ctx.globalAlpha=1;
    const size=Math.min((geo.y1-geo.y0)*.85/cap*.98,geo.w*.46);
    v.units.forEach((u,i)=>{
      if(u.v<.05)return;
      const [x,y]=v.mids[i],s=size*Math.min(1,u.v*1.15),side=(i%2?1:-1)*geo.w*.1*Math.cos(v.ang);
      ctx.save();ctx.translate(x+side,y+Math.sin(t*1.7+v.seed+i*2)*1.4);ctx.rotate(Math.sin(t*1.2+v.seed+i)*.16+v.phi);
      ctx.drawImage(pourFruit(juices[u.c]),-s/2,-s/2,s,s);ctx.restore();
    });
    ctx.restore();
  }
  function straw(v){
    const x=geo.w*.1,y=geo.h/2-geo.base-4,len=geo.h*1.02*clamp(v.straw,0,1.1);
    ctx.save();ctx.translate(-x*.9,y-(1-Math.min(1,v.straw))*geo.h*.5);ctx.rotate(.15);ctx.lineCap='round';
    for(const [lw,col] of [[geo.w*.14,'#2F3A68'],[geo.w*.09,'#FFF8EF']]){ctx.lineWidth=lw;ctx.strokeStyle=col;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-len);ctx.lineTo(geo.w*.22,-len-geo.w*.14);ctx.stroke()}
    ctx.lineWidth=geo.w*.09;ctx.strokeStyle='#FF7AA8';ctx.setLineDash([geo.w*.1,geo.w*.16]);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-len);ctx.lineTo(geo.w*.22,-len-geo.w*.14);ctx.stroke();ctx.setLineDash([]);
    ctx.restore();
  }
  // 從杯口流下來的果汁（拋物線，越下面越細）
  function stream(v,t){
    const s=v.stream,n=12,surf=v.y+(v.units.length?Math.min(v.tops.at(-1),geo.y1-2):geo.y1-3),pts=[];
    if(s.k1-s.k0<.02)return;
    for(let i=0;i<=n;i++){
      // 剛流出來的頭和快流完的尾巴是尖的
      const k=mix(s.k0,s.k1,i/n),tip=Math.min(1,s.k1<1?(n-i)/4+.15:1,s.k0>0?i/6+.1:1);
      pts.push([s.x+s.dir*s.dx*k+Math.sin(t*22+k*9)*.7,mix(s.y,surf,k*k),geo.w*(.085-.03*k)*tip]);
    }
    const j=juices[s.c];
    if(s.k1>=1&&s.k0<.5)for(let q=0;q<2;q++){const k=(t*2.2+q/2)%1;ctx.globalAlpha=.8*(1-k);ctx.lineWidth=2;ctx.strokeStyle='#fff';ctx.beginPath();ctx.ellipse(pts[n][0],surf,geo.w*(.08+.2*k),geo.rim*(.15+.4*k),0,0,7);ctx.stroke()}
    ctx.globalAlpha=1;
    ctx.beginPath();
    pts.forEach(([x,y,w],i)=>i?ctx.lineTo(x-w,y):ctx.moveTo(x-w,y));
    for(let i=n;i>=0;i--)ctx.lineTo(pts[i][0]+pts[i][2],pts[i][1]);
    ctx.closePath();ctx.lineJoin='round';
    ctx.lineWidth=2.4;ctx.strokeStyle=j.d;ctx.stroke();ctx.fillStyle=j.c;ctx.fill();
    ctx.beginPath();pts.forEach(([x,y,w],i)=>i?ctx.lineTo(x-w*.35,y):ctx.moveTo(x-w*.35,y));
    ctx.lineWidth=geo.w*.035;ctx.lineCap='round';ctx.strokeStyle=j.l;ctx.stroke();
  }
  function halo(v,k,col){
    const r=geo.h*.66,gr=ctx.createRadialGradient(0,0,geo.w*.2,0,0,r);
    gr.addColorStop(0,col+'D0');gr.addColorStop(.6,col+'60');gr.addColorStop(1,col+'00');
    ctx.globalAlpha=k;ctx.fillStyle=gr;ctx.save();ctx.scale(Math.min(1,geo.w/geo.h*1.7),1);ctx.fillRect(-r,-r,r*2,r*2);ctx.restore();ctx.globalAlpha=1;
  }
  function arrow(v,t){
    const w=Math.min(18,geo.w*.2),y=Math.max(12,v.hy-geo.h/2-w*.9)-Math.abs(Math.sin(t*5))*w*.6;
    ctx.globalAlpha=v.hint;ctx.beginPath();ctx.moveTo(v.hx-w,y-w*.7);ctx.lineTo(v.hx,y+w*.5);ctx.lineTo(v.hx+w,y-w*.7);ctx.lineJoin=ctx.lineCap='round';
    for(const [lw,c] of [[w*.95,'#2F3A68'],[w*.55,'#FFD35C']]){ctx.lineWidth=lw;ctx.strokeStyle=c;ctx.stroke()}
    ctx.globalAlpha=1;
  }
  function draw(t){
    ctx.clearRect(0,0,cvs.w,cvs.h);ctx.save();ctx.translate(OX,OY);
    for(const v of views){
      // 杯子的影子；喝掉的位置留下一顆小水果
      const lift=v.gone?0:clamp(Math.hypot(v.x-v.hx,v.y-v.hy)/geo.h,0,1);
      ctx.globalAlpha=.2*(1-lift);ctx.fillStyle='#2F3A68';
      ctx.beginPath();ctx.ellipse(v.hx,v.hy+geo.h/2,geo.w*(v.gone?.2:.4),geo.w*.07,0,0,7);ctx.fill();
      if(v.gone){const k=geo.w*.46;ctx.globalAlpha=1;ctx.drawImage(pourFruit(juices[v.was]),v.hx-k/2,v.hy+geo.h/2-k*.94-Math.abs(Math.sin(t*2+v.seed))*3,k,k)}
    }
    ctx.globalAlpha=1;
    for(const v of views.slice().sort((a,b)=>a.z-b.z)){
      if(v.gone||v.sc<=0)continue;
      ctx.save();ctx.translate(v.x,v.y);ctx.scale(v.sc,v.sc);
      if(v.hint>.02)halo(v,v.hint*(.55+.3*Math.sin(t*6)),'#FFE27A');
      if(v.glow>.02)halo(v,v.glow,v.busy?'#FFFFFF':'#FFD35C');
      ctx.rotate(v.ang);
      ctx.drawImage(shape.back,-shape.cw/2,-shape.ch/2,shape.cw,shape.ch);
      if(v.straw>0)straw(v);
      liquid(v,t);
      ctx.restore();
      if(v.stream)stream(v,t);
      ctx.save();ctx.translate(v.x,v.y);ctx.scale(v.sc,v.sc);ctx.rotate(v.ang);
      ctx.drawImage(shape.front,-shape.cw/2,-shape.ch/2,shape.cw,shape.ch);
      ctx.restore();
    }
    for(const v of views)if(v.hint>.05)arrow(v,t);
    ctx.restore();
  }
  /* ---------- 動作 ---------- */
  const clink=(hi=1)=>{tone(1750*hi,.12,'sine',0,.07);tone(2640*hi,.09,'sine',.01,.04)};
  function select(i){
    if(sel===i)return;
    sel=i;if(i<0)return;
    const v=views[i];v.pv+=1.6;v.vy-=160;sfx.pop();clink(1.1);buzz(15);FX.ring(client(v.x,v.y),{color:'#FFE9A8',r:geo.w*.9,w:5});
  }
  function putDown(){const v=views[sel];sel=-1;if(!v)return;v.pv-=1.2;sfx.slide();FX.after(130,()=>clink())}
  // 不能倒：輕輕晃一下就好
  function refuse(v){v.va+=(v.seed>4.5?1:-1)*5.5;v.vx+=170;sfx.bonk();buzz(12)}
  function rattle(v){v.va+=3.5;v.vy-=90;clink(1.15);buzz(10);FX.burst(client(v.x,v.y-geo.h*.3),{n:5,shape:'dot',colors:['#fff','#CFE9FB','#FFE9A8'],speed:120,size:4,life:.5})}
  async function pourInto(i,j){
    const a=views[i],b=views[j],n=pourCount(tubes,i,j,cap),from=tubes[i].length,to=tubes[j].length,c=tubes[i][from-1];
    tubes=pourApply(tubes,i,j,cap);pouring++;sel=-1;hover=null;
    a.busy=b.busy=a.script=true;a.drag=b.drag=null;a.z=3;b.z=2;a.phi=a.pv=0;
    // 從比較寬的那一邊倒
    const W=root.clientWidth,edge=b.hx/W,dir=edge<.42?-1:edge>.58?1:a.x<b.hx?1:-1;
    const lip=()=>[b.hx-dir*(geo.w/2-geo.wall*1.2),b.hy-geo.h/2+geo.rim-geo.h*.05];
    const pose=th=>{const x=dir*(geo.w/2-geo.wall*.6)*a.sc,y=geo.y0*a.sc,cs=Math.cos(th),sn=Math.sin(th),[lx,ly]=lip();return [lx-x*cs+y*sn,ly-x*sn-y*cs]};
    const s=[a.x,a.y,a.ang],first=tiltFor(from)*.94;
    sfx.whoosh();buzz(15);
    await tween(330,k=>{
      a.sc=mix(1,.9,k);const [px,py]=pose(dir*first);
      a.x=mix(s[0],px,k);a.y=mix(s[1],py,k)-Math.sin(k*Math.PI)*geo.h*.12;a.ang=mix(s[2],dir*first,k*k);
    });
    const ms=190*n+230,[lx,ly]=lip();
    b.stream={x:lx,y:ly,dir,dx:geo.w*.42,c,k0:0,k1:0};
    sfx.pour(ms);
    let splash=0,glug=0;
    await tween(ms,k=>{
      const t=k*ms,p=clamp((t-110)/(ms-110),0,1)*n;
      a.units=a.units.slice(0,from).map((u,q)=>({c:u.c,v:clamp(from-p-q,0,1)}));
      b.units=b.units.slice(0,to).concat(Array.from({length:n},(_,q)=>({c,v:clamp(p-q,0,1)})));
      a.ang=dir*Math.max(first,tiltFor(from-p));[a.x,a.y]=pose(a.ang);
      a.dirty=b.dirty=true;b.stream.k1=Math.min(1,t/130);b.amp=4.2;
      [b.stream.x,b.stream.y]=lip();
      if(t>130&&t-splash>75){splash=t;b.pv+=(Math.random()-.5)*1.2;FX.burst(client(b.hx+(Math.random()-.5)*8,b.hy+(b.tops.at(-1)??geo.y1)),{n:2,shape:'dot',colors:[juices[c].c,juices[c].l],speed:110,size:3.5,life:.4,g:700,up:90})}
      if(p>=glug+1){sfx.note(to+glug);glug++}
    },'linear');
    a.units=a.units.slice(0,from-n);b.units.forEach(u=>u.v=1);a.dirty=b.dirty=true;
    sfx.note(to+n+1);sfx.drip();buzz(20);
    a.script=false;a.va=-dir*2;pouring--;tween(260,k=>{a.sc=mix(.9,1,k)});
    tween(130,k=>{b.stream.k0=k},'linear').then(()=>{b.stream=null});
    b.vy+=70;b.busy=false;
    FX.after(230,()=>{a.busy=false;a.z=0;if(b.z===2)b.z=0;clink()});
    if(pourFull(tubes[j],cap))serve(j,c);
    FX.after(260,checkStuck);
  }
  // 裝滿了：插吸管、發光、飛去給小動物喝
  async function serve(j,c){
    const v=views[j],el=guestEls[c],juice=juices[c];
    tubes=tubes.slice();tubes[j]=null;v.was=c;v.busy=true;v.z=4;
    if(sel===j)sel=-1;
    v.glow=1.6;sfx.chime(Math.min(6,served*2));buzz(30);
    FX.ring(client(v.x,v.y),{color:juice.c,r:geo.h*.7,w:10});
    FX.burst(client(v.x,v.y-geo.h*.4),{n:16,shape:'star',colors:[juice.c,juice.l,'#FFE27A','#fff'],speed:260});
    await tween(360,k=>{v.straw=k},'back');
    sfx.snap();await FX.wait(140);
    v.script=true;v.drag=null;sfx.whoosh();
    const s=[v.x,v.y],pet=el.pet.getBoundingClientRect(),sc=Math.min(.6,pet.height*.62/geo.h);
    const goal=()=>{const r=el.pet.getBoundingClientRect(),o=root.getBoundingClientRect();return [r.left-o.left+r.width*.8,r.bottom-o.top-geo.h*sc/2-r.height*.02]};
    await tween(560,k=>{
      const [x,y]=goal();
      v.x=mix(s[0],x,k);v.y=mix(s[1],y,k)-Math.sin(k*Math.PI)*36;v.sc=mix(1,sc,k);v.ang=Math.sin(k*Math.PI)*.22;v.dirty=true;
    });
    clink(1.2);FX.squash(el.pet);FX.ring(client(v.x,v.y),{color:juice.l,r:40,w:5});
    el.classList.add('drinking');
    for(let q=1;q<=4;q++){
      const a=cap*(1-(q-1)/4),b=cap*(1-q/4);
      sfx.bubble();FX.squash(el.pet,220);
      await tween(210,k=>{const left=mix(a,b,k);v.units.forEach((u,i)=>{u.v=clamp(left-i,0,1)});v.dirty=true});
    }
    el.classList.remove('drinking');el.classList.add('happy');
    el.ticket.innerHTML=art('heart');FX.pop(el.ticket,1.5,360);
    sfx.sparkle();buzz(25);served++;
    FX.burst(el.pet,{n:12,shape:'heart',colors:['#FF7AA8','#FF9EC0','#FFD35C'],speed:190,size:8,g:120,life:1});
    if(served<lv.colors)say(POUR_SAY.yum[served%2]);
    await tween(220,k=>{v.sc=sc*(1-k)},'in');
    v.gone=true;
    if(served===lv.colors)finale();
  }
  function finale(){
    finished=true;sfx.chime(5);
    guestEls.forEach((el,i)=>FX.after(i*110,()=>{FX.pop(el.pet,1.25,360);sfx.note(4+i);FX.burst(el.pet,{n:8,shape:'star',speed:230})}));
    // 剩下的空杯也一起乾杯
    views.forEach((v,i)=>{if(!v.gone)FX.after(i*90,()=>{v.vy-=260;v.va+=i%2?4:-4;clink(1+i%3*.12);FX.burst(client(v.hx,v.hy-geo.h*.4),{n:7,shape:'dot',colors:['#fff','#CFE9FB','#FFE27A','#FFB8CF'],speed:200,size:5})})});
    FX.after(1050,done);
  }
  // 沒路走了：小貓端一個空杯子來
  function checkStuck(){
    if(finished||rescuing||pouring||tubes.every(t=>!t||!t.length)||plan())return;
    rescuing=true;sel=-1;
    const helper=div('pour-helper');helper.innerHTML=art('ruby_cheer');root.append(helper);
    sfx.chime(2);say(POUR_SAY.help);
    FX.after(620,()=>{
      const [x,y]=local(helper);
      tubes=tubes.concat([[]]);const v=glass([]);v.placed=true;v.x=x;v.y=y-30;v.z=5;views.push(v);layout();
      tween(380,k=>{v.sc=k},'back').then(()=>{v.z=0});
      sfx.sparkle();FX.burst([helper.getBoundingClientRect().left+40,helper.getBoundingClientRect().top+20],{n:12});
      rescuing=false;checkStuck();
    });
    FX.after(1900,()=>helper.remove());
  }
  /* ---------- 觸控：點一下拿起、再點一下倒；也可以直接拖過去 ---------- */
  const hit=(x,y)=>views.findIndex(v=>!v.gone&&Math.abs(x-v.hx)<grid.cell/2&&y>v.hy-geo.h/2-grid.lift-4&&y<v.hy+geo.h/2+18);
  const hold=new Map();
  function down(i,e){
    const v=views[i];
    if(v.busy){v.pv+=1;sfx.drip();return}
    if(sel>=0&&sel!==i){
      if(!views[sel].busy&&pourCount(tubes,sel,i,cap)){pourInto(sel,i);return}
      // 不能倒：改成拿起這一杯（小孩多半是想換一杯）
      refuse(v);
      if(!tubes[i].length||views[sel].drag)return;
      select(i);
      hold.set(e.pointerId,{i,fresh:true,x:e.clientX,y:e.clientY});return;
    }
    if(!tubes[i].length){rattle(v);return}
    const fresh=sel<0;
    if(fresh)select(i);
    hold.set(e.pointerId,{i,fresh,x:e.clientX,y:e.clientY});
  }
  root.addEventListener('pointerdown',e=>{
    e.preventDefault();
    if(finished||!valid())return;
    try{root.setPointerCapture(e.pointerId)}catch(_){}
    const guest=e.target.closest('.pour-guest');
    if(guest){FX.pop(guest.pet,1.2);sfx.note(Math.random()*6|0);buzz(12);FX.burst(guest.pet,{n:5,shape:'heart',colors:['#FF7AA8','#FFB3CF'],speed:130,g:80});return}
    const r=root.getBoundingClientRect(),i=hit(e.clientX-r.left,e.clientY-r.top);
    if(i>=0)down(i,e);
    else{sfx.drip();FX.ring([e.clientX,e.clientY],{color:'#FFB8CF',r:30,w:4});FX.burst([e.clientX,e.clientY],{n:4,shape:'dot',colors:['#FFB8CF','#B0DEFF','#FFF0A8'],speed:110,size:4,life:.5})}
  });
  root.addEventListener('pointermove',e=>{
    const p=hold.get(e.pointerId);if(!p)return;
    const v=views[p.i];
    if(!p.drag){
      if(Math.hypot(e.clientX-p.x,e.clientY-p.y)<14)return;
      if(v.busy||v.drag||finished){hold.delete(e.pointerId);return}
      if(sel!==p.i)select(p.i);
      p.drag=true;p.ox=v.x;p.oy=v.y;v.z=3;sfx.slide();
    }
    if(v.busy){hold.delete(e.pointerId);return}
    v.drag=[p.ox+e.clientX-p.x,p.oy+e.clientY-p.y-10];
    const r=root.getBoundingClientRect(),j=hit(e.clientX-r.left,e.clientY-r.top);
    hover=j>=0&&j!==p.i?views[j]:null;
  });
  const up=e=>{
    const p=hold.get(e.pointerId);if(!p)return;hold.delete(e.pointerId);
    const v=views[p.i];
    if(!p.drag){if(e.type==='pointerup'&&!p.fresh&&sel===p.i)putDown();return}
    hover=null;v.drag=null;v.z=0;
    if(v.busy||finished)return;
    const r=root.getBoundingClientRect(),j=e.type==='pointerup'?hit(e.clientX-r.left,e.clientY-r.top):-1;
    if(j>=0&&j!==p.i&&!views[j].busy&&pourCount(tubes,p.i,j,cap)){pourInto(p.i,j);return}
    if(j>=0&&j!==p.i)refuse(views[j]);
    sel=p.i;putDown();
  };
  root.addEventListener('pointerup',up);root.addEventListener('pointercancel',up);
  views.forEach((v,i)=>FX.after(80+i*70,()=>{tween(340,k=>{v.sc=k},'back');sfx.note(i)}));
  // 大家都靜靜的時候只有水波在動，兩格畫一次就夠順（省電）
  let odd=false;
  FX.loop((dt,t)=>{
    if(!geo)return;
    let lively=pouring>0;
    for(const v of views){move(v,dt);if(!v.gone&&(v.script||v.drag||v.stream||v.hint>.02||v.sc<1||Math.abs(v.vx)+Math.abs(v.vy)>2||Math.abs(v.va)>.03))lively=true}
    odd=!odd;if(lively||odd)draw(t);
  });
  const target=i=>pointTarget(()=>client(views[i].hx,views[i].hy));
  idleHint(()=>{
    if(finished||rescuing||pouring||!geo||!valid())return;
    const m=plan();if(!m)return;
    if(sel>=0&&sel!==m[0])return {tap:target(sel)};
    const i=sel<0?m[0]:m[1];
    return views[m[0]].busy||views[m[1]].busy?undefined:{tap:target(i)};
  });
  return layout;
};
GAMES.pour.lines=[...POUR_SAY.yum,POUR_SAY.help];
