// 轉螺絲：點螺絲，螺絲轉起來飛進工具盒；板子剩一顆螺絲會像鐘擺一樣晃，拆光就掉下去，最後露出藏在後面的驚喜
// 板子的座標單位：整塊牆寬 100、高 116（畫面上再乘上 u 變成像素）
const SCREW_W=100,SCREW_H=116;
// 每種顏色的螺絲頭形狀不一樣（色弱也分得出來），工具盒的洞是同一個形狀
const SCREW_HUES=[
  {k:'round',c:'#FF86B2',l:'#FFD0E1',d:'#CB4C83'},{k:'hex',c:'#62B8FF',l:'#C6E6FF',d:'#2F7FCB'},
  {k:'flower',c:'#FFCB45',l:'#FFF0B8',d:'#CF922A'},{k:'square',c:'#5FD49A',l:'#C6F5DA',d:'#2E9A66'}
];
const SCREW_PLATES=[
  {c:'#FFBFD6',l:'#FFE3EE',d:'#DE87AC'},{c:'#B4EBCB',l:'#E1FAEA',d:'#73BF95'},{c:'#B3DCFF',l:'#E2F2FF',d:'#74ABDD'},
  {c:'#D5C2FF',l:'#EEE5FF',d:'#9F86D6'},{c:'#FFDF95',l:'#FFF4D2',d:'#DDAE54'},{c:'#FFC6A3',l:'#FFE6D5',d:'#DE9468'}
];
// 藏在後面的驚喜（動物、救援車）
const SCREW_GIFTS=['cat','fire_truck','rabbit','ambulance','unicorn','police_car','panda','helicopter','dog','lion','bear','pig','chick','monkey','frog','elephant','turtle','car'];

/* ---------- 關卡表 ---------- */
// plates：幾塊板；screws：幾顆螺絲；colors：幾種顏色；cover：一開始至少幾顆被蓋住
// 普通前面只有一種顏色、一個大工具盒；挑戰以上每盒三洞、一次開兩盒
function screwLevel(L,d=2){
  if(d===1){
    if(L<3)return {plates:3,screws:6,colors:1,cover:0};
    if(L<4)return {plates:3,screws:7,colors:1,cover:1};
    if(L<6)return {plates:4,screws:8,colors:1,cover:2};
    if(L<9)return {plates:4,screws:9,colors:2,cover:2};
    return {plates:5,screws:12,colors:2,cover:3};
  }
  if(L<5)return {plates:4,screws:9,colors:2,cover:1};
  if(L<6)return {plates:4,screws:9,colors:2,cover:2};
  if(L<7)return {plates:4,screws:12,colors:3,cover:2};
  if(L<8)return {plates:4,screws:12,colors:3,cover:3};
  if(L<9)return {plates:5,screws:12,colors:4,cover:3};
  if(L<11)return {plates:5,screws:15,colors:4,cover:4};
  return {plates:6,screws:15,colors:4,cover:5};
}

/* ---------- 形狀（純函式） ---------- */
// 把折線磨圓
function screwSmooth(pts,times=3){
  for(let k=0;k<times;k++)pts=pts.flatMap(([x,y],i)=>{const [a,b]=pts[(i+1)%pts.length];return [[x*.75+a*.25,y*.75+b*.25],[x*.25+a*.75,y*.25+b*.75]]});
  return pts;
}
// 好幾個圓合起來的外框（從中心看得到的最遠處）
function screwBlob(circles,n=96){
  return Array.from({length:n},(_,i)=>{
    const a=i/n*Math.PI*2,dx=Math.cos(a),dy=Math.sin(a);let far=0;
    for(const [x,y,r] of circles){const b=x*dx+y*dy,h=r*r-(x*x+y*y-b*b);if(h>0)far=Math.max(far,b+Math.sqrt(h))}
    return [dx*far,dy*far];
  });
}
const screwRay=(n,fn)=>Array.from({length:n},(_,i)=>{const a=i/n*Math.PI*2,r=fn(a);return [Math.cos(a)*r,Math.sin(a)*r]});
// at：可以鎖螺絲的位置（前兩個一定用，第三個是三顆螺絲時用）；deco：耳朵、窗戶這些花紋
const SCREW_SHAPES={
  heart:{pts:screwSmooth(Array.from({length:40},(_,i)=>{const t=i/40*Math.PI*2;return [Math.sin(t)**3*1.02,-(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))/16]}),2),at:[[-.5,-.3],[.5,-.3],[0,.5]]},
  star:{pts:screwSmooth(Array.from({length:10},(_,i)=>{const a=-Math.PI/2+i*Math.PI/5,r=i%2?.68:1.2;return [Math.cos(a)*r,Math.sin(a)*r]}),3),at:[[-.56,-.2],[.56,-.2],[0,.46]]},
  cat:{pts:screwSmooth([[-.92,-1.1],[-.36,-.66],[.36,-.66],[.92,-1.1],[1.06,-.1],[.94,.55],[.45,.92],[-.45,.92],[-.94,.55],[-1.06,-.1]]),at:[[-.56,-.4],[.56,-.4],[0,.52]],deco:'<path d="M-.88-.86Q-.9-.56-.86-.46L-.52-.62ZM.88-.86Q.9-.56.86-.46L.52-.62Z" fill="#FF7AA8" opacity=".45"/>'},
  rabbit:{pts:screwSmooth([[-.62,-1.22],[-.1,-1.16],[-.14,-.3],[.14,-.3],[.1,-1.16],[.62,-1.22],[.64,-.25],[.94,.35],[.6,1],[-.6,1],[-.94,.35],[-.64,-.25]]),at:[[-.46,.22],[.46,.22],[0,.62]],deco:'<g fill="#FF7AA8" opacity=".4"><ellipse cx="-.37" cy="-.74" rx=".13" ry=".33"/><ellipse cx=".37" cy="-.74" rx=".13" ry=".33"/></g>'},
  fish:{pts:screwSmooth([[-1.12,0],[-.82,-.66],[-.2,-.86],[.34,-.56],[.62,-.2],[1.06,-.84],[1.06,.84],[.62,.2],[.34,.56],[-.2,.86],[-.82,.66]]),at:[[-.56,0],[.78,0],[.1,.0]],deco:'<path d="M-.2-.62Q.06 0-.2.62M.74-.28L.94-.48M.74.28L.94.48" fill="none" stroke="#2F3A68" stroke-width=".05" stroke-linecap="round" opacity=".16"/>'},
  cloud:{pts:screwBlob([[-.62,.14,.4],[.62,.14,.4],[-.22,-.18,.5],[.3,-.12,.46],[0,.16,.44]]),at:[[-.6,.12],[.6,.12],[0,-.2]]},
  bear:{pts:screwBlob([[0,.12,.82],[-.62,-.56,.36],[.62,-.56,.36]]),at:[[-.6,-.52],[.6,-.52],[0,.52]]},
  flower:{pts:screwBlob([0,1,2,3,4,5].map(i=>[Math.cos(i*Math.PI/3)*.56,Math.sin(i*Math.PI/3)*.56,.42])),at:[[-.54,0],[.54,0],[0,-.52]],deco:'<circle r=".36" fill="#fff" opacity=".5"/>'},
  plank:{pts:screwSmooth([[-1.06,-.4],[-.6,-.44],[.6,-.44],[1.06,-.4],[1.06,.4],[.6,.44],[-.6,.44],[-1.06,.4]]),at:[[-.68,0],[.68,0],[0,0]]},
  car:{pts:screwSmooth([[-1.06,.0],[-.62,-.24],[-.46,-.8],[.4,-.8],[.66,-.24],[1.08,-.06],[1.06,.66],[.5,.62],[-.5,.62],[-1.06,.66]]),at:[[-.62,.2],[.62,.2],[0,-.34]],deco:'<path d="M-.36-.6H-.06V-.24H-.48ZM.1-.6H.32L.48-.24H.1Z" fill="#fff" opacity=".6"/><g fill="#2F3A68" opacity=".3"><circle cx="-.52" cy=".66" r=".24"/><circle cx=".52" cy=".66" r=".24"/></g>'}
};
const screwPath=pts=>'M'+pts.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join('L')+'Z';
function screwInside(poly,x,y){
  let odd=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const [ax,ay]=poly[i],[bx,by]=poly[j];
    if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)odd=!odd;
  }
  return odd;
}
// 點到外框的最近距離
function screwEdge(poly,x,y){
  let best=Infinity;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const [ax,ay]=poly[j],[bx,by]=poly[i],dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1)));
    best=Math.min(best,Math.hypot(x-ax-dx*t,y-ay-dy*t));
  }
  return best;
}
// 形狀先整理好：縮成半徑 1、以重心為原點（鐘擺才會準）；rough 是點比較少的外框，碰撞和遮擋用這個算就夠了
for(const s of Object.values(SCREW_SHAPES)){
  const reach=Math.max(...s.pts.map(p=>Math.max(Math.abs(p[0]),Math.abs(p[1])))),fine=s.pts.map(p=>p.map(v=>v/reach));
  let area=0,cx=0,cy=0;
  fine.forEach(([x,y],i)=>{const [a,b]=fine[(i+1)%fine.length],w=x*b-a*y;area+=w;cx+=(x+a)*w;cy+=(y+b)*w});
  cx/=3*area;cy/=3*area;
  const move=([x,y])=>[x-cx,y-cy],jump=Math.ceil(fine.length/44);
  s.fine=fine.map(move);s.rough=s.fine.filter((_,i)=>i%jump===0);s.at=s.at.map(move);s.far=Math.max(...s.fine.map(p=>Math.hypot(...p)));s.fit=`scale(${1/reach}) translate(${-cx*reach} ${-cy*reach})`;
}
// 做一塊板：一開始的傾斜直接算進外框裡；poly（細的外框）要畫的時候才算
function screwPlate(kind,size,tilt,count){
  const s=SCREW_SHAPES[kind],c=Math.cos(tilt)*size,n=Math.sin(tilt)*size,turn=([x,y])=>[x*c-y*n,x*n+y*c],rough=s.rough.map(turn);
  let x0=0,y0=0,x1=0,y1=0;
  for(const [x,y] of rough){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)}
  return {kind,size,tilt,rough,at:s.at.slice(0,count).map(turn),far:s.far*size,box:[x0,y0,x1,y1],x:0,y:0,a:0,
    get poly(){const poly=s.fine.map(turn);Object.defineProperty(this,'poly',{value:poly});return poly}};
}
// 螺絲被板子蓋住多少（0～1）：看圓心和旁邊一圈
function screwCover(p,x,y,r){
  const dx=x-p.x,dy=y-p.y;
  if(dx*dx+dy*dy>(p.far+r)**2)return 0;
  const c=Math.cos(p.a),n=Math.sin(p.a);let hit=0;
  for(let i=0;i<9;i++){
    const a=i*Math.PI/4,k=i<8?r:0,px=dx+Math.cos(a)*k,py=dy+Math.sin(a)*k;
    if(screwInside(p.rough,px*c+py*n,py*c-px*n))hit++;
  }
  return hit/9;
}
const SCREW_HIDDEN=.4;
// 蓋住這顆螺絲的板子（編號大的在上面）；off(板子)＝已經掉下去了
function screwLids(plates,s,off=()=>false){
  return plates.filter((p,i)=>i>s.plate&&!off(p)&&screwCover(p,s.x,s.y,s.r*.7)>=SCREW_HIDDEN);
}

/* ---------- 出題（純函式） ---------- */
// 板子越多，板子和螺絲越小（但手指還是好點）
const SCREW_SPOTS={3:[[35,35],[65,58],[38,86]],4:[[33,34],[67,38],[34,80],[66,82]],5:[[31,32],[69,32],[50,60],[31,86],[69,86]],6:[[31,27],[69,29],[31,59],[69,61],[32,90],[68,90]]};
const SCREW_SIZES={3:34,4:31,5:29,6:28},SCREW_RADII={6:7.8,7:7.2,8:7,9:7,12:6.4,15:6};
// 從最下面的板子開始往上疊；放不下就把前一塊拿起來重放，退太多次就回傳 null 重來
function screwTry(lv,rand){
  const mix=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
  const r=SCREW_RADII[lv.screws],flip=rand()<.5,spots=mix(SCREW_SPOTS[lv.plates]).map(([x,y])=>[flip?SCREW_W-x:x,y]),kinds=mix(Object.keys(SCREW_SHAPES));
  const extra=mix(spots.map((_,i)=>i)).slice(0,lv.screws-lv.plates*2),plates=[],screws=[],keep=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  const fit=i=>{
    const free=mix(kinds.filter(k=>!plates.some(p=>p.kind===k)));
    for(let t=0;t<30;t++){
      const kind=free[t%free.length],p=screwPlate(kind,SCREW_SIZES[lv.plates]*(.95+rand()*.12),(rand()-.5)*(kind==='plank'?1.4:.5),extra.includes(i)?3:2);
      const [x0,y0,x1,y1]=p.box;
      p.x=keep(spots[i][0]+(rand()-.5)*16,4-x0,SCREW_W-4-x1);p.y=keep(spots[i][1]+(rand()-.5)*18,5-y0,SCREW_H-6-y1);
      const mine=p.at.map(([x,y])=>({plate:i,r,x:p.x+x,y:p.y+y}));
      // 螺絲之間要隔開；下面的螺絲不是「完全看得到」就是「幾乎全蓋住」，不要半遮半掩
      const near=(s,k)=>mine.some(a=>Math.hypot(a.x-s.x,a.y-s.y)<r*k);
      if(screws.every(s=>{if(near(s,1.7))return false;const c=screwCover(p,s.x,s.y,r*1.1);return c<.12?!near(s,2.1):c>.7})){plates.push(p);screws.push(...mine);return true}
    }
    return false;
  };
  for(let back=0;plates.length<lv.plates;){
    if(fit(plates.length))continue;
    if(back++>6)return null;
    plates.pop();while(screws.length&&screws.at(-1).plate===plates.length)screws.pop();
  }
  return {plates,screws,r,spare:Math.floor(rand()*SCREW_HUES.length)};
}
// 沿著一條「一定拆得完」的順序上色：同時開兩盒，每拆一顆就放進其中一盒，所以照順序拆完全不用暫存
function screwPaint(m,lv,rand){
  const per=lv.colors===1?lv.screws:3,total=lv.screws/per,hues=SCREW_HUES.map((_,i)=>(i+m.spare)%SCREW_HUES.length).slice(0,lv.colors);
  m.boxes=Array.from({length:total},(_,i)=>hues[i%hues.length]);m.per=per;
  const left=m.screws.slice(),open=[],queue=m.boxes.slice();
  const fill=()=>{while(open.length<(lv.colors===1?1:2)&&queue.length)open.push({hue:queue.shift(),n:per})};
  const gone=p=>!left.some(s=>m.plates[s.plate]===p);
  fill();
  while(left.length){
    const free=left.filter(s=>!screwLids(m.plates,s,gone).length),s=free[Math.floor(rand()*free.length)],b=open[Math.floor(rand()*open.length)];
    s.hue=b.hue;left.splice(left.indexOf(s),1);
    if(!--b.n){open.splice(open.indexOf(b),1);fill()}
  }
  return m;
}
// 中間的驚喜還露出多少（0～1）
function screwPeek(plates){
  let seen=0,all=0;
  for(let x=30;x<=70;x+=8)for(let y=38;y<=78;y+=8){all++;if(!plates.some(p=>screwCover(p,x,y,0)))seen++}
  return seen/all;
}
// 蓋住的數量夠、又把中間的驚喜遮住大半的題目最好；找到夠好的就停，找太久就用目前最好的
function screwMake(lv,rand=Math.random){
  let best=null,top=-1;
  const t0=Date.now();
  // 慢的手機：已經有夠好的題目，找超過 0.1 秒就不找了，開場才不會卡住
  for(let t=0;!best||(top<2&&t<100/lv.screws&&!(top>=1&&Date.now()-t0>100));t++){
    const m=screwTry(lv,rand);
    if(!m)continue;
    const covered=m.screws.filter(s=>screwLids(m.plates,s).length).length,seen=screwPeek(m.plates);
    const v=(covered<lv.cover?covered/(lv.cover+1)*.8:covered>(lv.cover&&lv.cover+2)?.9:1)+(seen<=.34?1:.5-seen/2);
    if(v>top){top=v;best=m}
  }
  return screwPaint(best,lv,rand);
}

/* ---------- 工具盒規則（純函式） ---------- */
// 這個顏色可以放進哪一盒（-1＝先放暫存）
function screwRoute(boxes,hue){return boxes.findIndex(b=>b.hue===hue&&b.used<b.n)}
// 一盒裝滿後換哪一盒：暫存最多的顏色優先，小孩亂拆也不會塞住
function screwNextBox(rest,kept){
  let best=0,most=-1;
  rest.forEach((h,i)=>{const n=kept.filter(k=>k===h).length;if(n>most){most=n;best=i}});
  return best;
}
// 下一顆該拆哪一顆：有盒子可以放的優先（上層先拆）；沒有的話，拆擋住「有盒子的螺絲」的那塊板
function screwBest(plates,screws,boxes,off){
  const list=screws.map(s=>({s,lids:screwLids(plates,s,off),home:screwRoute(boxes,s.hue)>=0})),byTop=(a,b)=>b.s.plate-a.s.plate;
  const free=list.filter(o=>!o.lids.length).sort(byTop),good=free.find(o=>o.home);
  if(good)return {s:good.s,home:true};
  const lids=new Set(list.filter(o=>o.home).flatMap(o=>o.lids)),next=free.find(o=>lids.has(plates[o.s.plate]))||free[0];
  return next?{s:next.s,home:false}:null;
}

/* ---------- 美術（SVG） ---------- */
// 圓角多邊形；q：圓角佔邊長多少
function screwRound(pts,q){
  const mix=(a,b)=>[a[0]+(b[0]-a[0])*q,a[1]+(b[1]-a[1])*q].map(v=>v.toFixed(1)).join(' '),at=i=>pts[(i+pts.length)%pts.length];
  return pts.map((p,i)=>`${i?'L':'M'}${mix(p,at(i-1))}Q${p.map(v=>v.toFixed(1)).join(' ')} ${mix(p,at(i+1))}`).join('')+'Z';
}
const SCREW_HEADS={
  round:screwPath(screwRay(64,()=>42)),hex:screwRound(screwRay(6,()=>47),.22),
  flower:screwPath(screwRay(96,a=>40.5+3.6*Math.cos(8*a))),square:screwRound([[-39,-39],[39,-39],[39,39],[-39,39]],.24)
};
function screwSvg(hue){
  const h=SCREW_HUES[hue],d=SCREW_HEADS[h.k];
  return `<svg viewBox="-50 -50 100 100"><g transform="translate(0 7)"><path class="sc-turn" d="${d}" fill="${h.d}" stroke="#2F3A68" stroke-width="6" stroke-linejoin="round"/></g>`+
    `<g class="sc-turn"><path d="${d}" fill="${h.c}" stroke="#2F3A68" stroke-width="6" stroke-linejoin="round"/><circle r="30" fill="${h.l}"/><circle r="30" fill="none" stroke="${h.d}" stroke-width="3" opacity=".55"/>`+
    `<path d="M-7-22h14v15h15v14H7v15H-7V7h-15V-7h15z" fill="${h.d}" stroke="#2F3A68" stroke-width="4" stroke-linejoin="round"/><path d="M-5-20h10v6H-5zM-20-5h15v5h-15zM5-5h15v5H5z" fill="#2F3A68" opacity=".4"/></g>`+
    `<path d="M-35-6A36 36 0 0 1-8-34" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".9"/><circle cx="4" cy="-35" r="3.4" fill="#fff" opacity=".9"/></svg>`;
}
// 表情放在板子上最空的地方；太擠就不放
function screwFaceSpot(p,r){
  let best=null,room=0;
  for(let x=-p.size*.6;x<=p.size*.6;x+=2)for(let y=-p.size*.6;y<=p.size*.6;y+=2){
    if(!screwInside(p.poly,x,y))continue;
    const free=Math.min(screwEdge(p.poly,x,y),...p.at.map(([a,b])=>Math.hypot(x-a,y-b)-r*1.05))-Math.hypot(x,y)*.06;
    if(free>room){room=free;best=[x,y]}
  }
  return room>4.2?{x:best[0],y:best[1],k:Math.min(1.15,room/9)}:null;
}
function screwPlateSvg(p,tint,id,r){
  const d=screwPath(p.poly),[x0,y0,x1,y1]=p.box,f=screwFaceSpot(p,r),deg=(p.tilt*180/Math.PI).toFixed(1);
  let grain='';
  for(let y=-p.size*1.3,i=0;y<p.size*1.3;y+=p.size*.27,i++)grain+=`<path d="M-60 ${y.toFixed(1)}q30 ${i%2?6:-5} 60 0t60 0"/>`;
  grain+=`<ellipse cx="${(p.size*.34).toFixed(1)}" cy="${(p.size*.2).toFixed(1)}" rx="5.4" ry="2.6"/><ellipse cx="${(p.size*.34).toFixed(1)}" cy="${(p.size*.2).toFixed(1)}" rx="2.4" ry="1"/>`;
  const eye=x=>`<circle cx="${x}" cy="-1" r="1.5"/><circle cx="${x-.5}" cy="-1.6" r=".5" fill="#fff"/>`,wide=x=>`<circle cx="${x}" cy="-1.2" r="2.1" fill="#fff" stroke="#2F3A68" stroke-width=".8"/><circle cx="${x}" cy="-.9" r="1"/>`;
  const face=f?`<g transform="translate(${f.x.toFixed(1)} ${f.y.toFixed(1)}) rotate(${deg}) scale(${f.k.toFixed(2)})" fill="#2F3A68"><ellipse cx="-6.4" cy="2" rx="1.9" ry="1.2" fill="#FF7AA8" opacity=".55"/><ellipse cx="6.4" cy="2" rx="1.9" ry="1.2" fill="#FF7AA8" opacity=".55"/>`+
    `<g class="sc-calm">${eye(-4)}${eye(4)}<path d="M-2.4 1.6Q0 4.6 2.4 1.6" fill="none" stroke="#2F3A68" stroke-width="1" stroke-linecap="round"/></g><g class="sc-wow">${wide(-4)}${wide(4)}<ellipse cy="3.4" rx="1.5" ry="1.9"/></g></g>`:'';
  const hole=([x,y])=>`<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${r/7})"><circle r="4.4" fill="#2F3A68"/><circle cy=".9" r="3.6" fill="${tint.d}"/><path d="M-3.4 2.4a4 4 0 0 0 6.8 0" fill="none" stroke="#fff" stroke-width=".9" stroke-linecap="round" opacity=".7"/></g>`;
  return `<svg viewBox="${x0} ${y0} ${x1-x0} ${y1-y0}"><defs><clipPath id="${id}"><path d="${d}"/></clipPath><linearGradient id="${id}g" x1="0" y1="0" x2=".25" y2="1"><stop stop-color="${tint.l}"/><stop offset=".55" stop-color="${tint.c}"/><stop offset="1" stop-color="${tint.c}"/></linearGradient></defs>`+
    `<path class="sc-cast" d="${d}" fill="#2F3A68" opacity=".2"/><path class="sc-side" d="${d}" fill="${tint.d}" stroke="#2F3A68" stroke-width="1.1" stroke-linejoin="round"/>`+
    `<path class="sc-top" d="${d}" fill="url(#${id}g)"/><g clip-path="url(#${id})"><g transform="rotate(${deg})" fill="none" stroke="${tint.d}" stroke-width=".8" stroke-linecap="round" opacity=".42">${grain}</g><g transform="rotate(${deg}) scale(${p.size}) ${SCREW_SHAPES[p.kind].fit}">${SCREW_SHAPES[p.kind].deco||''}</g>`+
    `<path d="${d}" fill="none" stroke="#fff" stroke-width="3.4" opacity=".75" transform="translate(.5 1.1)"/><path d="${d}" fill="none" stroke="${tint.d}" stroke-width="2.4" opacity=".4" transform="translate(-.3 -.9)"/></g>`+
    `<path d="${d}" fill="none" stroke="#2F3A68" stroke-width="1.1" stroke-linejoin="round"/>${p.at.map(hole).join('')}${face}</svg>`;
}

let screwLastGift='';
GAMES.screw=function(stage,L,done){
  const lv=screwLevel(L,diff),puzzle=screwMake(lv),many=lv.colors>1,{plates,screws,r:R}=puzzle;
  const gift=pick(SCREW_GIFTS.filter(id=>id!==screwLastGift),1)[0];screwLastGift=gift;
  const root=div('g-screw'),wall=div('sc-wall'),prize=div('sc-prize'),tray=div('sc-tray');
  wall.innerHTML='<i class="sc-rays"></i><i class="sc-glow"></i><i class="sc-pegs"></i>';prize.innerHTML=art(gift);
  root.append(wall,prize);
  let W=0,H=0,u=1,ox=0,oy=0,tools={},finished=false,boxed=0,dropped=0,streak=0,swaps=0,miss=0;
  const boxes=[],slots=[],rest=puzzle.boxes.slice();
  const off=p=>p.state==='fall';

  /* ---------- 板子與螺絲 ---------- */
  const tints=shuffle(SCREW_PLATES);
  plates.forEach((p,i)=>{
    Object.assign(p,{state:'fixed',w:0,vx:0,vy:0,left:p.at.length,el:div('sc-plate')});
    p.el.style.zIndex=10+i*2;p.el.innerHTML=screwPlateSvg(p,tints[i%tints.length],'scp'+gen+'_'+i,R);
    p.svg=p.el.firstChild;p.side=p.svg.querySelector('.sc-side');p.cast=p.svg.querySelector('.sc-cast');
    root.append(p.el);
  });
  screws.forEach(s=>{
    Object.assign(s,{where:'wall',turn:0,lift:0,el:div('sc-screw')});
    s.el.innerHTML='<i class="sc-drop"></i><div class="sc-in">'+screwSvg(s.hue)+'</div>';s.el.style.zIndex=11+s.plate*2;
    s.drop=s.el.firstChild;s.in=s.el.lastChild;s.rot=s.el.querySelectorAll('.sc-turn');s.el.style.setProperty('--dl',-Math.random()*3+'s');
    root.append(s.el);
  });
  if(many){for(let i=0;i<5;i++)addSlot();root.append(tray)}
  for(let i=0;i<(many?2:1);i++)openBox(i,rest.shift());

  /* ---------- 版面 ---------- */
  const client=(x,y)=>{const r=root.getBoundingClientRect();return [r.left+x,r.top+y]};
  const onWall=(x,y)=>({x:ox+x*u,y:oy+y*u,k:1});
  function layout(){
    W=root.clientWidth;H=root.clientHeight;if(!W||!H)return;
    const wide=W>H*1.15,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
    const toolH=many?clamp(H*.27,132,240):clamp(H*.2,96,170);
    u=wide?Math.min((H-26)/SCREW_H,W*.48/SCREW_W):Math.min((W-20)/SCREW_W,(H-toolH-30)/SCREW_H);
    const spare=wide?H-SCREW_H*u-10:H-16-toolH-8-SCREW_H*u;
    ox=wide?14:(W-SCREW_W*u)/2;oy=wide?spare/2:Math.max(2,spare*.4);
    const tx=wide?ox+SCREW_W*u+18:12,tw=wide?W-tx-14:Math.min(W-24,SCREW_W*u*1.06),ty=wide?16:oy+SCREW_H*u+8;
    tools={x:wide?tx:(W-tw)/2,y:ty,w:tw,h:H-16-ty,wide};
    const px=(el,x,y,w,h)=>{el.style.left=x+'px';el.style.top=y+'px';el.style.width=w+'px';el.style.height=h+'px'};
    px(wall,ox,oy,SCREW_W*u,SCREW_H*u);
    const size=66*u;px(prize,ox+50*u-size/2,oy+58*u-size/2,size,size);prize.style.fontSize=size*.94+'px';
    root.style.setProperty('--d',R*2*u+'px');
    for(const p of plates){const [x0,y0,x1,y1]=p.box;px(p.svg,x0*u,y0*u,(x1-x0)*u,(y1-y0)*u);paintPlate(p)}
    layTools();screws.forEach(s=>s.flying||paint(s));
  }
  // 暫存槽在上面一排、工具盒在下面一排
  function layTools(){
    const d=R*2*u,n=puzzle.per,gap=10;let bw,bh,hole=0,rows=1;
    // 單色的大盒子：一排或兩排，挑洞比較大的
    for(let q=1;q<=(many||n<5?1:2);q++){
      const c=Math.ceil(n/q),w=many?(tools.w-gap)/2:tools.wide?tools.w:Math.min(tools.w,c*(d*1.3+14)+40);
      const h=many?Math.min((tools.h-10)*.63,w*.72):Math.min(tools.h*(tools.wide?.75:1),Math.max(d*2.1,w*.4)*(q>1?1.5:1));
      const v=Math.min(d*(tools.wide&&!many?1.8:1.3),(w-28)/c*.9,q>1?(h-28)/q*.9:h*.56);
      if(v>hole)[hole,bw,bh,rows]=[v,w,h,q];
    }
    const th=many?Math.min((tools.h-10)*.37,tools.w*.2):0,tall=many?th+10+bh:bh,top=tools.y+(tools.h-tall)/2,shelf=many?top+th+10:top;
    boxes.forEach((b,i)=>{
      Object.assign(b,{x:tools.x+(tools.w-(many?bw*2+gap:bw))/2+i*(bw+gap),y:shelf,w:bw,h:bh,hole,rows});
      b.el.style.width=bw+'px';b.el.style.height=bh+'px';b.el.style.setProperty('--hole',hole+'px');
      b.holes.forEach((el,k)=>{const q=holeAt(b,k);el.style.left=q.x-4-hole/2+'px';el.style.top=q.y-14-hole/2+'px'});paintBox(b);
    });
    if(!many)return;
    const cell=Math.min(th*.98,(tools.w-20)/slots.length),w=cell*slots.length+16;
    Object.assign(tray,{x:tools.x+(tools.w-w)/2,y:top,cell,h:th});
    tray.style.cssText=`left:${tray.x}px;top:${tray.y}px;width:${w}px;height:${th}px;--cell:${cell}px`;
  }
  function holeAt(b,i){
    const c=Math.ceil(b.n/b.rows),r=Math.floor(i/c),n=Math.min(c,b.n-r*c);
    return {x:b.w/2+(i%c-(n-1)/2)*(b.w-28)/c,y:b.h/2+2+(r-(b.rows-1)/2)*(b.h-28)/b.rows,k:b.hole/(R*2*u)};
  }
  const slotAt=i=>({x:tray.x+8+(i+.5)*tray.cell,y:tray.y+tray.h/2,k:Math.min(1.1,tray.cell*.78/(R*2*u))});
  function spot(s){
    if(s.where==='box')return holeAt(s.box,s.hole);
    if(s.where==='slot')return slotAt(s.slot);
    return onWall(s.x,s.y);
  }
  // 螺絲：at 是飛行中的位置；lift 是離板子多高
  function paint(s,at=spot(s)){
    s.el.style.transform=`translate(${at.x}px,${at.y}px)`;
    s.in.style.transform=`translateY(${-s.lift*16}px) scale(${at.k*(1+s.lift*.28)})`;
    s.drop.style.transform=`translate(${s.lift*9}px,${3+s.lift*14}px) scale(${at.k})`;s.drop.style.opacity=s.where==='wall'||s.lift?.3-s.lift*.1:0;
    s.rot.forEach(g=>g.setAttribute('transform',`rotate(${s.turn})`));
  }
  // 厚度和影子永遠朝下，板子轉的時候才像真的
  function paintPlate(p){
    p.el.style.transform=`translate(${ox+p.x*u}px,${oy+p.y*u}px) rotate(${p.a}rad)`;
    const c=Math.cos(p.a),n=Math.sin(p.a),deep=2.4,far=p.state==='fixed'?4.6:8;
    p.side.setAttribute('transform',`translate(${n*deep} ${c*deep})`);p.cast.setAttribute('transform',`translate(${n*far} ${c*far})`);
  }
  function paintBox(b){b.el.style.transform=`translate(${b.x+b.dx}px,${b.y+b.dy}px)`}

  /* ---------- 工具盒 ---------- */
  function openBox(i,hue){
    const h=SCREW_HUES[hue],b={hue,n:puzzle.per,used:0,landed:0,dx:0,dy:0,el:div('sc-box')};
    b.el.style.cssText=`--c:${h.c};--l:${h.l};--dk:${h.d}`;
    b.el.innerHTML='<div class="sc-case"><i class="sc-grip"></i><div class="sc-body">'+Array.from({length:b.n},()=>`<svg class="sc-hole" viewBox="-50 -50 100 100"><path d="${SCREW_HEADS[h.k]}" fill="${h.d}" stroke="#2F3A68" stroke-width="5"/><path d="${SCREW_HEADS[h.k]}" fill="#2F3A68" opacity=".34" transform="translate(0 5) scale(.82)"/></svg>`).join('')+'</div>'+
      '<div class="sc-lid"><svg viewBox="-30 -9 60 18"><circle cx="-11" cy="-2" r="3"/><circle cx="11" cy="-2" r="3"/><circle cx="-12" cy="-3" r="1" fill="#fff"/><circle cx="10" cy="-3" r="1" fill="#fff"/><path d="M-6 3Q0 10 6 3" fill="none" stroke="#2F3A68" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="-18" cy="4" rx="4" ry="2.4" fill="#FF7AA8" opacity=".6"/><ellipse cx="18" cy="4" rx="4" ry="2.4" fill="#FF7AA8" opacity=".6"/></svg></div></div>';
    b.box=b.el.firstChild;b.body=b.box.querySelector('.sc-body');b.holes=[...b.el.querySelectorAll('.sc-hole')];
    boxes[i]=b;root.append(b.el);
    return b;
  }
  // 整個盒子（連裡面的螺絲）一起蹲一下
  function bounce(b){if(!reduceMotion)b.box.animate([{scale:'1 1'},{scale:'1.035 .9',offset:.3},{scale:'.985 1.05',offset:.65},{scale:'1 1'}],{duration:280,easing:'ease-out'})}
  function addSlot(){
    const el=div('sc-slot');slots.push(null);tray.append(el);
    return el;
  }
  // 幫螺絲留位子：有同色的盒子就放盒子，不然放暫存；暫存快滿了自動多一格
  function reserve(s){
    const i=screwRoute(boxes,s.hue);
    if(i>=0){s.box=boxes[i];s.hole=s.box.used++;return 'box'}
    s.slot=slots.indexOf(null);slots[s.slot]=s;
    if(!slots.includes(null)){const el=addSlot();layTools();screws.forEach(x=>{if(x.where==='slot'&&!x.flying)paint(x)});FX.pop(el,1.5);sfx.bubble()}
    return 'slot';
  }
  function closeBox(b){
    const i=boxes.indexOf(b),side=i?1:-1,hue=rest.length?rest.splice(screwNextBox(rest,slots.filter(Boolean).map(s=>s.hue)),1)[0]:-1;
    if(hue>=0)swaps++;
    b.el.classList.add('is-shut');sfx.snap();buzz(25);
    FX.after(240,()=>{
      bounce(b);
      FX.burst(client(b.x+b.w/2,b.y+b.h*.4),{n:16,colors:[SCREW_HUES[b.hue].c,SCREW_HUES[b.hue].l,'#FFF3B0'],speed:280});
      sfx.chime(streak%5);
      if(hue<0)finish();
    });
    // 裝滿的盒子跳走，換下一盒進來
    if(hue>=0)FX.after(560,()=>{
      const far=tools.w*.6+80;
      sfx.whoosh();
      FX.tween(320,k=>{b.dx=side*far*k;b.dy=-Math.sin(k*Math.PI)*30;paintBox(b)},{ease:'in',then(){
        b.el.remove();
        const n=openBox(i,hue);n.dx=side*far;layTools();
        FX.tween(380,k=>{n.dx=side*far*(1-k);paintBox(n)},{ease:'back',then(){swaps--;sfx.thud();pull()}});
      }});
    });
  }
  // 新的盒子來了，暫存裡同色的自己跳進去
  function pull(){
    let n=0;
    screws.forEach(s=>{
      if(s.where!=='slot'||s.flying||screwRoute(boxes,s.hue)<0)return;
      const from=spot(s);slots[s.slot]=null;s.flying=true;
      FX.after(n++*120,()=>{sfx.pop();fly(s,from,reserve(s))});
    });
  }

  /* ---------- 轉螺絲 ---------- */
  const free=s=>s.where==='wall'&&!s.flying&&!screwLids(plates,s,off).length;
  function refresh(){screws.forEach(s=>{if(s.where==='wall'&&!s.flying)s.el.classList.toggle('is-free',free(s))})}
  function unscrew(s){
    const p=plates[s.plate],at=onWall(s.x,s.y),hue=SCREW_HUES[s.hue];
    s.flying=true;s.el.classList.remove('is-free');s.el.style.zIndex=60;
    sfx.screw();buzz(20);
    FX.ring(client(at.x,at.y),{color:hue.c,r:R*2.6*u,w:7});
    FX.burst(client(at.x,at.y),{n:6,shape:'dot',colors:[hue.l,'#FFFFFF'],speed:150,size:4,life:.45,g:300});
    const to=reserve(s);
    FX.tween(380,k=>{s.turn=-k*900;s.lift=k;paint(s,at)},{ease:'inOut',then(){
      tone(1760,.12,'triangle',0,.16);tone(2637,.16,'sine',.05,.1);
      p.left--;loosen(p,s);
      fly(s,at,to);
    }});
  }
  // 飛到盒子或暫存：拋物線，邊飛邊轉，落下去扣進洞裡
  function fly(s,from,to){
    const lift=s.lift,turn=s.turn;s.where='air';
    const goal=()=>{const a=to==='box'?holeAt(s.box,s.hole):slotAt(s.slot);return to==='box'?{x:s.box.x+s.box.dx+a.x,y:s.box.y+a.y,k:a.k}:a};
    FX.tween(420,k=>{
      const b=goal(),arc=Math.sin(k*Math.PI)*Math.min(90,Math.abs(b.y-from.y)*.25+30);
      s.lift=lift*(1-k)+(1-lift)*Math.sin(k*Math.PI);s.turn=turn+k*540;
      paint(s,{x:from.x+(b.x-from.x)*k,y:from.y+(b.y-from.y)*k-arc,k:from.k+(b.k-from.k)*k});
    },{ease:'inOut',then:()=>land(s,to,goal())});
  }
  function land(s,to,at){
    s.flying=false;s.where=to;s.lift=0;
    const c=client(at.x,at.y);
    if(to==='box'){
      const b=s.box;b.body.after(s.el);s.el.style.zIndex=2;
      sfx.note(Math.min(11,streak++));sfx.click();buzz(15);
      FX.ring(c,{color:SCREW_HUES[s.hue].c,r:b.hole,w:6,life:.35});FX.burst(c,{n:8,colors:[SCREW_HUES[s.hue].c,'#FFF3B0'],speed:170,size:5,life:.5});
      bounce(b);
      boxed++;b.landed++;paint(s);
      if(b.landed===b.n)closeBox(b);
    }else{
      s.el.style.zIndex=45;paint(s);sfx.bubble();FX.pop(tray.children[s.slot]);
      // 剛好有新盒子來了就直接進去
      pull();
    }
    FX.pop(s.in.firstChild,1.22);
  }

  /* ---------- 板子的物理 ---------- */
  function loosen(p,s){
    p.svg.classList.add('is-loose');
    if(p.left===1){
      const last=screws.find(x=>plates[x.plate]===p&&x!==s&&x.where==='wall'&&!x.off);
      p.state='hang';p.pin=last;p.q=p.at[screws.filter(x=>plates[x.plate]===p).indexOf(last)];p.rest=false;
      sfx.slide();FX.after(120,()=>sfx.bonk());
    }else if(p.left===0){
      p.state='fall';sfx.whoosh();
      const dx=p.x-s.x,dy=p.y-s.y;p.vx=-p.w*dy+(Math.random()-.5)*24;p.vy=p.w*dx-18;p.w+=(Math.random()<.5?-1:1)*(.8+Math.random());
      FX.pop(prize,1.08);
    }else FX.wobble(p.svg,2.5);
    s.off=true;refresh();
  }
  // 掛在剩下的那顆螺絲上：由角度算出重心在哪
  function hang(p){
    const c=Math.cos(p.a),n=Math.sin(p.a);
    p.x=p.pin.x-(p.q[0]*c-p.q[1]*n);p.y=p.pin.y-(p.q[0]*n+p.q[1]*c);
  }
  const side=(p,q)=>p.x+q[0]*Math.cos(p.a)-q[1]*Math.sin(p.a);
  let tickN=0;
  function step(dt){
    if(!u||!W)return;
    let moved=false;
    for(const p of plates){
      if(p.state==='hang'&&!p.rest){
        const dx=p.x-p.pin.x,dy=p.y-p.pin.y,r=Math.hypot(dx,dy),spin=p.size*.45,was=p.w;
        p.w+=(r>.6?300*dx/(spin*spin+r*r):0)*dt;p.w*=Math.exp(-1.5*dt);p.a+=p.w*dt;
        hang(p);
        // 盪到牆邊會撞到木框彈回來；靠在上面就停住
        const hitL=p.rough.reduce((v,q)=>Math.min(v,side(p,q)),1e9)<1,hitR=p.rough.reduce((v,q)=>Math.max(v,side(p,q)),-1e9)>SCREW_W-1;
        if(hitL||hitR){
          p.a-=p.w*dt;hang(p);
          if(Math.abs(p.w)<.35){p.w=0;p.rest=true}
          else{tone(140,.08,'triangle',0,.12);p.w*=-.4}
        }
        // 盪到最高點輕輕嘎一聲
        if(was*p.w<0&&Math.abs(dx)>3)tone(150+Math.abs(dx)*3,.08,'triangle',0,.05);
        if(Math.abs(p.w)<.012&&Math.abs(dx)<.25)p.rest=true;
        paintPlate(p);moved=true;
      }else if(p.state==='fall'&&!p.gone){
        p.vy+=430*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.a+=p.w*dt;
        const c=Math.cos(p.a),n=Math.sin(p.a);let low=-1e9;
        for(const [x,y] of p.rough)low=Math.max(low,x*n+y*c);
        if(!p.bounced&&p.vy>0&&p.y+low>SCREW_H+1){
          p.bounced=true;p.vy*=-.3;p.w=-p.w*.6+(Math.random()-.5)*2;p.vx+=(Math.random()-.5)*30;
          sfx.thud();buzz(30);FX.burst(client(ox+p.x*u,oy+SCREW_H*u),{n:12,shape:'smoke',colors:['#FFFFFFCC','#FFE9D2CC'],speed:190,size:9,life:.6,g:-60,up:20});
          boxes.forEach(b=>FX.shake(b.box,5,260));
        }
        paintPlate(p);
        if(oy+(p.y-p.size*1.3)*u>H){p.gone=true;p.el.remove();dropped++;finish()}
      }
    }
    if(moved&&++tickN%8===0)refresh();
  }

  /* ---------- 點哪裡都有反應 ---------- */
  const near=(list,x,y,r)=>list.map(s=>({s,d:Math.hypot(ox+s.x*u-x,oy+s.y*u-y)})).filter(o=>o.d<r).sort((a,b)=>a.d-b.d)[0]?.s;
  function plateAt(x,y){
    const bx=(x-ox)/u,by=(y-oy)/u;
    for(let i=plates.length-1;i>=0;i--)if(!off(plates[i])&&screwCover(plates[i],bx,by,0))return plates[i];
    return null;
  }
  function knock(p,x,y){
    const bx=(x-ox)/u;
    tone(190,.09,'triangle',0,.2);tone(140,.1,'sine',.03,.16);buzz(12);
    if(p.state==='hang'){p.w+=(bx<p.x?1:-1)*(p.y>p.pin.y?-1:1)*1.6;p.rest=false}
    else FX.wobble(p.svg,2.5);
    FX.burst(client(x,y),{n:5,shape:'dot',colors:['#FFFFFF','#FFE9D2'],speed:120,size:4,life:.4});
  }
  // 這塊板子上拆得到的螺絲一起跳：「點我、點我」
  function call(p){screws.forEach(q=>{if(plates[q.plate]===p&&free(q)){FX.pop(q.in.firstChild,1.35,340);FX.ring(client(ox+q.x*u,oy+q.y*u),{color:SCREW_HUES[q.hue].c,r:R*2*u,w:5,life:.4})}})}
  // 手指掃過去，晃著的板子就跟著盪
  const fingers=new Map();
  root.addEventListener('pointermove',e=>{
    const f=fingers.get(e.pointerId);if(!f||finished)return;
    const r=root.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,dx=(x-f.x)/u,dy=(y-f.y)/u,p=plateAt(x,y);
    f.x=x;f.y=y;
    if(p?.state!=='hang')return;
    const ax=(x-ox)/u-p.pin.x,ay=(y-oy)/u-p.pin.y;
    p.w=Math.max(-9,Math.min(9,p.w+(ax*dy-ay*dx)/(ax*ax+ay*ay+160)*9));p.rest=false;
  });
  for(const t of ['pointerup','pointercancel'])root.addEventListener(t,e=>fingers.delete(e.pointerId));
  root.addEventListener('pointerdown',e=>{
    if(!W)return;
    e.preventDefault();
    const r=root.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,reach=Math.max(diff===1?42:30,R*(diff===1?1.8:1.25)*u); // 普通難度點在螺絲旁邊也算
    fingers.set(e.pointerId,{x,y});try{root.setPointerCapture(e.pointerId)}catch(_){}
    if(finished){FX.burst([e.clientX,e.clientY],{n:6});return}
    const onBoard=screws.filter(s=>s.where==='wall'&&!s.flying),s=near(onBoard.filter(free),x,y,reach);
    if(s){miss=0;unscrew(s);return}
    // 普通難度連續三下都沒點到螺絲：離手指最近的那顆自己轉下來
    if(diff===1&&x>ox&&x<ox+SCREW_W*u&&y>oy&&y<oy+SCREW_H*u&&++miss>=3){const q=near(onBoard.filter(free),x,y,1e9);if(q){miss=0;unscrew(q);return}}
    const top=plateAt(x,y),hid=near(onBoard,x,y,R*u);
    // 被蓋住的螺絲：輕輕晃，上面的板子亮一下
    if(hid){
      sfx.bonk();buzz(15);FX.shake(hid.in.firstChild,4);
      screwLids(plates,hid,off).forEach(p=>{p.svg.classList.remove('is-glow');void p.svg.getBoundingClientRect();p.svg.classList.add('is-glow');FX.wobble(p.svg,3);call(p)});
      return;
    }
    if(top){knock(top,x,y);call(top);return}
    if(x>ox&&x<ox+SCREW_W*u&&y>oy&&y<oy+SCREW_H*u){sfx.pop();FX.pop(prize,1.06);FX.burst([e.clientX,e.clientY],{n:4,size:5,speed:130,life:.5});return}
    const b=boxes.find(b=>x>b.x&&x<b.x+b.w&&y>b.y-14&&y<b.y+b.h);
    if(b){sfx.click();bounce(b);return}
    sfx.drip();FX.ring([e.clientX,e.clientY],{r:34,w:5});
  });

  /* ---------- 過關：驚喜跳出來 ---------- */
  function finish(){
    if(finished||boxed<screws.length||dropped<plates.length)return;
    finished=true;root.classList.add('is-won');
    [0,300,600].forEach((ms,k)=>FX.after(ms,()=>boxes.forEach((b,i)=>FX.after(i*90,()=>{bounce(b);sfx.note(3+k*2+i,.1)}))));
    sfx.fanfare();say(THINGS.find(t=>t.id===gift).n);buzz(40);
    FX.tween(520,k=>{prize.style.transform=`scale(${1+.3*k}) rotate(${Math.sin(k*9)*7*(1-k)}deg)`},{ease:'back'});
    [0,200,420].forEach((ms,i)=>FX.after(ms,()=>{const c=FX.center(prize);FX.ring([c.x,c.y],{r:c.w*(.55+i*.12),w:12});FX.burst([c.x+(i-1)*c.w*.3,c.y-c.h*.1],{n:18,shape:i===1?'heart':'star',speed:360,size:9,life:1})}));
    FX.after(1150,done);
  }
  stage.append(root);
  refresh();
  // 開場：板子一塊一塊跳上來，螺絲再鎖上去
  if(!reduceMotion){
    plates.forEach((p,i)=>p.svg.animate([{scale:.5,opacity:0},{scale:1.06,opacity:1,offset:.7},{scale:1,opacity:1}],{duration:320,delay:i*60,fill:'backwards',easing:'ease-out'}));
    screws.forEach((s,i)=>s.in.animate([{scale:0,rotate:'-220deg'},{scale:1.2,offset:.7},{scale:1,rotate:'0deg'}],{duration:340,delay:150+s.plate*60+i%3*50,fill:'backwards',easing:'ease-out'}));
    screws.forEach(s=>s.drop.animate([{scale:0},{scale:1}],{duration:200,delay:300+s.plate*60,fill:'backwards'}));
  }
  FX.loop(step);
  const getPair=()=>{
    if(finished)return;
    const left=screws.filter(s=>s.where==='wall'&&!s.flying),m=left.length&&screwBest(plates,left,boxes,off);
    // 正在換盒子時，等新盒子來再決定
    if(!m||(!m.home&&(swaps||boxes.some(b=>b.used===b.n&&b.landed<b.n))))return;
    return {tap:m.s.el};
  };
  idleHint(getPair);
  return layout;
};
GAMES.screw.lines=[];
