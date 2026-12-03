// 積木回家：手指推著積木在盤子上滑，碰到同色（同圖案）的門就被吸進去，回到小房子的窗戶裡
// 每種顏色都有自己的圖案（色弱也分得出來）；圖案畫在 -50～50 的方框裡，臉會畫在圖案中間
const JAM_HUES=[
  {k:'flower',c:'#FF93BE',l:'#FFCFE2',d:'#CF5389',p:'M0-46C13-46 21-36 20-25 31-31 44-24 47-12 50 0 43 10 32 13 40 22 39 35 29 42 18 48 6 44 0 34-6 44-18 48-29 42-39 35-40 22-32 13-43 10-50 0-47-12-44-24-31-31-20-25-21-36-13-46 0-46Z'},
  {k:'star',c:'#FFCF4A',l:'#FFEFB0',d:'#CB922B',p:'M0-46Q6-46 9-38L17-19 38-16Q47-14 46-8 45-5 41-1L27 14 30 35Q31 45 24 46 20 46 16 44L0 34-16 44Q-25 48-29 42-31 39-30 35L-27 14-41-1Q-48-8-44-13-42-16-38-16L-17-19-9-38Q-6-46 0-46Z'},
  {k:'drop',c:'#6BBCFF',l:'#C6E6FF',d:'#2F80C8',p:'M0-48Q5-48 9-41C19-25 38-6 38 13A38 35 0 0 1-38 13C-38-6-19-25-9-41Q-5-48 0-48Z'},
  {k:'heart',c:'#FF8578',l:'#FFCBC2',d:'#CE4B45',p:'M0 44C-18 34-47 13-47-14-47-31-35-42-22-42-11-42-4-36 0-28 4-36 11-42 22-42 35-42 47-31 47-14 47 13 18 34 0 44Z'},
  {k:'leaf',c:'#72D99C',l:'#C9F6DA',d:'#2F9A66',p:'M34-43Q43-44 42-35C46 2 36 40-8 42-34 43-46 24-44 4-41-34-4-40 34-43Z'},
  {k:'cat',c:'#B698FF',l:'#E3D6FF',d:'#7E5BD0',p:'M-40-44Q-36-46-32-43L-15-30Q0-34 15-30L32-43Q36-46 40-44 43-42 43-37L44 6C44 30 26 44 0 44S-44 30-44 6L-43-37Q-43-42-40-44Z'},
  {k:'gem',c:'#FFAE62',l:'#FFDDB8',d:'#D0742A',p:'M-7-43Q0-50 7-43L43-7Q50 0 43 7L7 43Q0 50-7 43L-43 7Q-50 0-43-7Z'}
];
// 可以用的形狀（格子座標）
const JAM_SHAPES={
  one:[[0,0]],h2:[[0,0],[1,0]],v2:[[0,0],[0,1]],h3:[[0,0],[1,0],[2,0]],v3:[[0,0],[0,1],[0,2]],sq:[[0,0],[1,0],[0,1],[1,1]],
  h6:[[0,0],[1,0],[2,0],[0,1],[1,1],[2,1]],v6:[[0,0],[1,0],[0,1],[1,1],[0,2],[1,2]],
  la:[[0,0],[0,1],[1,1]],lb:[[0,0],[1,0],[0,1]],lc:[[0,0],[1,0],[1,1]],ld:[[1,0],[0,1],[1,1]]
};
const JAM_SMALL=['h2','v2','h2','v2','one'],JAM_MID=['h2','v2','h2','v2','sq','la','lc','one'],JAM_BIG=['h2','v2','h3','v3','sq','sq','h6','v6','la','lb','lc','ld','one'];

/* ---------- 關卡表 ---------- */
// short×long：盤子大小（直的手機直放、橫的橫放）；n：幾塊；hues：幾種顏色；locked：一開始至少幾塊出不去；moves：最少要推幾次
function jamLevel(L){
  if(L<3)return {short:4,long:4,n:3,hues:3,locked:0,moves:3,pool:JAM_SMALL,straight:true};
  if(L<4)return {short:4,long:5,n:4,hues:3,locked:0,moves:4,pool:JAM_SMALL,straight:true};
  if(L<5)return {short:4,long:5,n:4,hues:4,locked:1,moves:4,pool:JAM_MID};
  if(L<6)return {short:4,long:5,n:5,hues:4,locked:1,moves:5,pool:JAM_MID};
  if(L<7)return {short:5,long:5,n:5,hues:4,locked:2,moves:5,pool:JAM_MID};
  if(L<8)return {short:5,long:6,n:6,hues:5,locked:2,moves:6,pool:JAM_BIG};
  if(L<9)return {short:5,long:6,n:6,hues:5,locked:2,moves:7,pool:JAM_BIG};
  if(L<10)return {short:5,long:6,n:6,hues:5,locked:3,moves:7,pool:JAM_BIG};
  if(L<11)return {short:5,long:7,n:7,hues:6,locked:3,moves:8,pool:JAM_BIG};
  if(L<12)return {short:5,long:7,n:7,hues:6,locked:3,moves:9,pool:JAM_BIG};
  return {short:5,long:7,n:8,hues:7,locked:4,moves:10,pool:JAM_BIG};
}

/* ---------- 規則（純函式） ---------- */
// 盤面 m={w,h,blocks:[{hue,cells,bw,bh}],doors:[{hue,side,at,len}]}；pos[i]＝左上角那格的編號，-1＝已經回家
function jamBlock(hue,shape){
  const cells=JAM_SHAPES[shape];
  return {hue,cells,bw:Math.max(...cells.map(c=>c[0]))+1,bh:Math.max(...cells.map(c=>c[1]))+1};
}
function jamTaken(m,pos,skip){
  const t=new Uint8Array(m.w*m.h);
  m.blocks.forEach((b,i)=>{if(i!==skip&&pos[i]>=0)for(const [x,y] of b.cells)t[pos[i]+x+y*m.w]=1});
  return t;
}
function jamFits(m,b,t,p){
  const x=p%m.w,y=Math.floor(p/m.w);
  return x+b.bw<=m.w&&y+b.bh<=m.h&&b.cells.every(c=>!t[p+c[0]+c[1]*m.w]);
}
// 第 i 塊從目前的位置，一路滑得到哪些格子（值＝從哪一格來的）
function jamReach(m,pos,i){
  const b=m.blocks[i],t=jamTaken(m,pos,i),from=new Map([[pos[i],-1]]),q=[pos[i]];
  for(const p of q){
    const x=p%m.w;
    for(const [o,ok] of [[-1,x>0],[1,x+b.bw<m.w],[-m.w,p>=m.w],[m.w,p+b.bh*m.w<m.w*m.h]])if(ok&&!from.has(p+o)&&jamFits(m,b,t,p+o)){from.set(p+o,p);q.push(p+o)}
  }
  return from;
}
// 貼著自己的門、而且整塊都在門的範圍裡：回傳那扇門
function jamDoor(m,i,x,y){
  const b=m.blocks[i];
  return m.doors.find(d=>{
    if(d.hue!==b.hue)return false;
    const flat=d.side==='t'||d.side==='b',a=flat?x:y,len=flat?b.bw:b.bh;
    if(a<d.at||a+len>d.at+d.len)return false;
    return d.side==='t'?y===0:d.side==='b'?y+b.bh===m.h:d.side==='l'?x===0:x+b.bw===m.w;
  });
}
const jamTrail=(from,p)=>{const out=[];for(;p!==-1;p=from.get(p))out.unshift(p);return out};
// 最少要推幾次，才能再有一塊回家：一層一層找（推過的都推得回來，所以先讓誰回家都不會走進死路）
function jamNext(m,pos,cap=6000){
  const seen=new Map([[pos.join(),null]]);let layer=[pos],count=1;
  while(layer.length){
    const next=[];let best=null;
    for(const s of layer)m.blocks.forEach((b,i)=>{
      if(s[i]<0)return;
      const from=jamReach(m,s,i);
      for(const p of from.keys()){
        if(jamDoor(m,i,p%m.w,Math.floor(p/m.w))){
          const path=jamTrail(from,p);
          if(!best||path.length<best.move.path.length)best={s,move:{i,path,exit:true}};
          continue;
        }
        if(p===s[i]||best||count>=cap)continue;
        const t=s.slice();t[i]=p;const key=t.join();
        if(!seen.has(key)){seen.set(key,{s,move:{i,path:jamTrail(from,p),exit:false}});next.push(t);count++}
      }
    });
    if(best){
      const moves=[best.move];
      for(let s=best.s,e;(e=seen.get(s.join()));s=e.s)moves.unshift(e.move);
      return moves;
    }
    layer=next;
  }
  return null;
}
// 整題解完的步驟；解不完（找太久）回傳 null
function jamSolve(m,cap){
  let pos=m.start.slice();const out=[];
  while(pos.some(p=>p>=0)){
    const moves=jamNext(m,pos,cap);if(!moves)return null;
    for(const v of moves){pos=pos.slice();pos[v.i]=v.exit?-1:v.path.at(-1);out.push(v)}
  }
  return out;
}

/* ---------- 出題（純函式） ---------- */
function jamTry(lv,tall,rand){
  const mix=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
  const w=tall?lv.short:lv.long,h=tall?lv.long:lv.short,hues=mix(JAM_HUES.map((_,i)=>i)).slice(0,lv.hues),pool=mix(lv.pool);
  const blocks=Array.from({length:lv.n},(_,i)=>jamBlock(hues[i%hues.length],pool[i%pool.length])),m={w,h,blocks,doors:[],start:blocks.map(()=>-1)};
  // 門：一種顏色一扇，夠那個顏色最寬的積木過去；前面的關卡把四邊先分掉，門也寬一格
  const sides=mix(['t','b','l','r']);
  for(const [k,hue] of hues.entries()){
    let door=null;
    for(let t=0;t<20&&!door;t++){
      const side=lv.straight?sides[k]:sides[Math.floor(rand()*4)],flat=side==='t'||side==='b',edge=flat?w:h;
      const len=Math.min(edge,Math.max(...blocks.filter(b=>b.hue===hue).map(b=>flat?b.bw:b.bh))+(lv.straight?1:0)),at=Math.floor(rand()*(edge-len+1));
      if(m.doors.every(d=>d.side!==side||at+len<=d.at||d.at+d.len<=at))door={hue,side,at,len};
    }
    if(!door)return null;
    m.doors.push(door);
  }
  for(const i of mix(blocks.map((_,i)=>i))){
    const t=jamTaken(m,m.start,-1),spots=[];
    for(let p=0;p<w*h;p++)if(jamFits(m,blocks[i],t,p)&&!jamDoor(m,i,p%w,Math.floor(p/w)))spots.push(p);
    if(!spots.length)return null;
    m.start[i]=spots[Math.floor(rand()*spots.length)];
  }
  return m;
}
const jamStraight=(m,path)=>path.every((p,k)=>k<2||p-path[k-1]===path[1]-path[0]);
function jamMake(lv,tall=true,rand=Math.random){
  let best=null,top=-1;
  // 找越久標準越低：慢的手機也不會等太久
  for(let t=0;top<(t<40?3:t<120?2.75:2.4)&&(t<400||!best);t++){
    const m=jamTry(lv,tall,rand);if(!m)continue;
    const locked=m.blocks.filter((b,i)=>![...jamReach(m,m.start,i).keys()].some(p=>jamDoor(m,i,p%m.w,Math.floor(p/m.w)))).length;
    if(locked<lv.locked&&best||lv.straight&&locked)continue;
    const plan=jamSolve(m,400);if(!plan)continue;
    if(lv.straight&&!plan.every(v=>jamStraight(m,v.path)&&v.path.length>1))continue;
    const v=(lv.locked?Math.min(1,locked/lv.locked):1)+Math.min(1,plan.length/lv.moves)+(plan.length<=lv.moves+2?1:.5);
    if(v>top){top=v;best=m}
  }
  return best;
}

/* ---------- 滑動（純函式） ---------- */
// 把 p 往 (tx,ty) 推；hit(x,y)＝放在那裡會撞到誰（-1 撞牆、-2 沒事）。一次走一小步，所以滑再快都不會穿過去；
// 卡在轉角差一點點時，自動對齊格線滑進去。回傳撞到誰
function jamSlide(hit,p,tx,ty){
  let bump=-2;
  const toward=(v,t,step)=>{const s=Math.max(-step,Math.min(step,t-v)),edge=s>0?Math.floor(v+1e-6)+1:Math.ceil(v-1e-6)-1,n=s>0?Math.min(v+s,edge):Math.max(v+s,edge);return Math.abs(n-Math.round(n))<1e-4?Math.round(n):n};
  const go=(ax,main)=>{
    const t=ax?tx:ty,v=ax?p.x:p.y;
    if(Math.abs(t-v)<.002)return false;
    const n=toward(v,t,.12),o=ax?p.y:p.x,r=Math.round(o),h=hit(ax?n:o,ax?o:n);
    if(h===-2){if(ax)p.x=n;else p.y=n;return true}
    if(main)bump=h;
    if(Math.abs(o-r)>.002&&Math.abs((ax?ty:tx)-r)<.75&&hit(ax?n:r,ax?r:n)===-2){
      const k=toward(o,r,.12);
      if(ax){p.y=k;ty=r}else{p.x=k;tx=r}
      return true;
    }
    return false;
  };
  for(let k=0;k<300;k++){const ax=Math.abs(tx-p.x)>=Math.abs(ty-p.y);if(!go(ax,true)&&!go(!ax,false))break}
  return bump;
}

/* ---------- 美術（SVG） ---------- */
// 一堆格子合起來的外框（順時針轉角）
function jamCorners(cells){
  const has=new Set(cells.map(c=>c.join())),next=new Map();
  for(const [x,y] of cells){
    if(!has.has([x,y-1].join()))next.set([x,y].join(),[x+1,y]);
    if(!has.has([x+1,y].join()))next.set([x+1,y].join(),[x+1,y+1]);
    if(!has.has([x,y+1].join()))next.set([x+1,y+1].join(),[x,y+1]);
    if(!has.has([x-1,y].join()))next.set([x,y+1].join(),[x,y]);
  }
  const first=[...next.keys()][0],pts=[first.split(',').map(Number)];
  for(let p=next.get(first);p.join()!==first;p=next.get(p.join()))pts.push(p);
  const same=(a,b,c)=>(a[0]===b[0]&&b[0]===c[0])||(a[1]===b[1]&&b[1]===c[1]);
  return pts.filter((p,i)=>!same(pts.at(i-1),p,pts[(i+1)%pts.length]));
}
// 外框往內縮 g、轉角圓 r 的路徑（一格＝100）
function jamPath(cells,g,r){
  const v=jamCorners(cells).map(p=>p.map(n=>n*100)),dir=(a,b)=>[Math.sign(b[0]-a[0]),Math.sign(b[1]-a[1])];
  return v.map((p,i)=>{
    const a=dir(v.at(i-1),p),b=dir(p,v[(i+1)%v.length]),x=p[0]+g*(-a[1]-b[1]),y=p[1]+g*(a[0]+b[0]);
    return `${i?'L':'M'}${x-a[0]*r} ${y-a[1]*r}Q${x} ${y} ${x+b[0]*r} ${y+b[1]*r}`;
  }).join('')+'Z';
}
const jamFace='<g class="jm-calm"><g class="jm-blink"><circle cx="-13" cy="0" r="5.4"/><circle cx="13" cy="0" r="5.4"/><circle cx="-14.6" cy="-2" r="1.9" fill="#fff"/><circle cx="11.4" cy="-2" r="1.9" fill="#fff"/></g><path d="M-7 8Q0 17 7 8" fill="none" stroke="#2F3A68" stroke-width="3.6" stroke-linecap="round"/></g>'+
  '<g class="jm-wow"><circle cx="-13" cy="-1" r="7.4" fill="#fff" stroke="#2F3A68" stroke-width="3"/><circle cx="13" cy="-1" r="7.4" fill="#fff" stroke="#2F3A68" stroke-width="3"/><circle cx="-12" cy="-1" r="3.8"/><circle cx="14" cy="-1" r="3.8"/><ellipse cy="13" rx="4.6" ry="5.6"/></g>'+
  '<ellipse cx="-24" cy="9" rx="6" ry="3.8" fill="#FF7AA8" opacity=".55"/><ellipse cx="24" cy="9" rx="6" ry="3.8" fill="#FF7AA8" opacity=".55"/>';
const jamMark=(h,s=1)=>`<path transform="scale(${s})" d="${h.p}" fill="#fff" stroke="${h.d}" stroke-width="5" stroke-linejoin="round"/>`;
function jamSvg(b,id){
  const h=JAM_HUES[b.hue],d=jamPath(b.cells,4,24),full=b.cells.length===b.bw*b.bh,ell=b.cells.find(([x,y])=>b.cells.filter(([a,c])=>Math.abs(a-x)+Math.abs(c-y)===1).length===2);
  const [cx,cy]=full?[b.bw*50,b.bh*50]:[ell[0]*100+50,ell[1]*100+50],k=full&&b.bw>1&&b.bh>1?1.3:.74;
  const studs=b.cells.filter(([x,y])=>Math.hypot(x*100+50-cx,y*100+50-cy)>(k>1?95:70)).map(([x,y])=>`<g transform="translate(${x*100+50} ${y*100+47})"><circle cy="6" r="22" fill="${h.d}" opacity=".7"/><circle r="22" fill="${h.l}" stroke="${h.d}" stroke-width="3.5"/><path d="M-13-5A14 14 0 0 1 0-14" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/></g>`).join('');
  return `<svg viewBox="0 0 ${b.bw*100} ${b.bh*100}"><defs><linearGradient id="${id}g" x1="0" y1="0" x2=".2" y2="1"><stop stop-color="${h.l}"/><stop offset=".5" stop-color="${h.c}"/><stop offset="1" stop-color="${h.c}"/></linearGradient><clipPath id="${id}"><path d="${d}"/></clipPath></defs>`+
    `<path d="${d}" fill="#2F3A68" opacity=".2" transform="translate(0 16)"/><path d="${d}" fill="${h.d}" stroke="#2F3A68" stroke-width="6" stroke-linejoin="round" transform="translate(0 7)"/>`+
    `<g transform="translate(0 -4)"><path d="${d}" fill="url(#${id}g)"/><g clip-path="url(#${id})"><path d="${d}" fill="none" stroke="#fff" stroke-width="17" opacity=".7" transform="translate(2 5)"/><path d="${d}" fill="none" stroke="${h.d}" stroke-width="12" opacity=".3" transform="translate(-1 -4)"/></g>`+
    `<path d="${d}" fill="none" stroke="#2F3A68" stroke-width="6" stroke-linejoin="round"/>${studs}<g transform="translate(${cx} ${cy}) scale(${k})"><g class="jm-emblem">${jamMark(h)}<g transform="translate(0 2)" fill="#2F3A68">${jamFace}</g></g></g></g></svg>`;
}
// 還沒回家的窗戶：窗裡淡淡的圖案，一看就知道是誰的房間
const jamGhost=hue=>`<svg class="jm-ghost" viewBox="-54 -54 108 108"><path d="${JAM_HUES[hue].p}" fill="${JAM_HUES[hue].c}" stroke="#fff" stroke-width="5" stroke-dasharray="1 13" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
// 回到家的小臉
const jamMini=hue=>`<svg viewBox="-54 -54 108 108"><path d="${JAM_HUES[hue].p}" fill="${JAM_HUES[hue].c}" stroke="#2F3A68" stroke-width="7" stroke-linejoin="round"/><g transform="scale(1.1) translate(0 3)" fill="#2F3A68">${jamFace}</g></svg>`;
// 盤子的顏色；no：跟這些積木顏色太像，有這些積木時就不用這個盤子
const JAM_THEMES=[
  {f:'#C8B6FF',l:'#E9E0FF',d:'#9079D6',a:'#FBF8FF',b:'#F0EAFF',no:['cat']},{f:'#A9E3C4',l:'#DDF7E8',d:'#69B48D',a:'#F8FFFB',b:'#E6F7EE',no:['leaf']},
  {f:'#EBD6B0',l:'#FFF3DC',d:'#C29D68',a:'#FFFDF7',b:'#FAF1E0',no:[]},{f:'#A9D6FA',l:'#DFF0FF',d:'#6AA6DB',a:'#F9FDFF',b:'#E6F3FF',no:['drop']},
  {f:'#FFC3A6',l:'#FFE5D8',d:'#DB8E69',a:'#FFFCF9',b:'#FFF0E6',no:['gem','heart']},{f:'#FFB9D3',l:'#FFE1EC',d:'#D97DA3',a:'#FFFAFC',b:'#FFECF3',no:['flower']}
];
let jamTheme=Math.floor(Math.random()*JAM_THEMES.length);
function jamPickTheme(m){
  const used=m.doors.map(d=>JAM_HUES[d.hue].k);
  do jamTheme=(jamTheme+1)%JAM_THEMES.length;while(JAM_THEMES[jamTheme].no.some(k=>used.includes(k)));
  return JAM_THEMES[jamTheme];
}

GAMES.jam=function(stage,L,done){
  const lv=jamLevel(L),m=jamMake(lv,stage.clientHeight>=stage.clientWidth),theme=jamPickTheme(m);
  const root=div('g-jam'),house=div('jm-house'),board=div('jm-board'),floor=div('jm-floor');
  root.style.cssText=`--f:${theme.f};--fl:${theme.l};--fd:${theme.d};--a:${theme.a};--b:${theme.b}`;
  house.innerHTML=`<svg class="jm-roof" viewBox="0 0 300 70" preserveAspectRatio="none"><path d="M46 8Q48 3 54 3H246Q252 3 254 8L292 60Q296 67 288 67H12Q4 67 8 60Z" fill="${theme.f}" stroke="#2F3A68" stroke-width="4" vector-effect="non-scaling-stroke"/><path d="M36 26H264M24 46H276" fill="none" stroke="${theme.d}" stroke-width="3" vector-effect="non-scaling-stroke" opacity=".7"/></svg><svg class="jm-heart" viewBox="-54 -54 108 108"><path d="${JAM_HUES[3].p}" fill="#FFF6F0" stroke="#2F3A68" stroke-width="9" stroke-linejoin="round"/></svg><i class="jm-chimney"></i><div class="jm-wall"><div class="jm-rooms"></div></div>`;
  const rooms=house.querySelector('.jm-rooms'),windows=m.blocks.map(b=>{const w=div('jm-window');w.innerHTML=jamGhost(b.hue);rooms.append(w);return w});
  for(let i=0;i<m.w*m.h;i++){const c=div('jm-cell');if((i%m.w+Math.floor(i/m.w))%2)c.classList.add('is-odd');floor.append(c)}
  floor.style.gridTemplateColumns=`repeat(${m.w},1fr)`;
  board.append(floor);root.append(house,board);
  let cell=0,frame=0,home=0,finished=false,held=null,bumpAt=0,plan=new Map();

  /* ---------- 門與積木 ---------- */
  const doors=m.doors.map(d=>{
    const h=JAM_HUES[d.hue],el=div('jm-door jm-'+d.side);
    el.style.cssText=`--c:${h.c};--l:${h.l};--d:${h.d}`;
    el.innerHTML=`<i class="jm-flap"></i><i class="jm-flap"></i><svg viewBox="-54 -54 108 108">${jamMark(h)}</svg>`;
    board.append(el);
    const mat=div('jm-mat jm-'+d.side);mat.style.cssText=`--c:${h.c}`;floor.append(mat);
    return {...d,el,mat,mark:el.lastChild,left:m.blocks.filter(b=>b.hue===d.hue).length};
  });
  const blocks=m.blocks.map((b,i)=>{
    const o={...b,i,x:m.start[i]%m.w,y:Math.floor(m.start[i]/m.w),vx:0,vy:0,state:'rest',el:div('jm-block')};
    o.sx=o.x;o.sy=o.y;
    o.el.innerHTML=jamSvg(b,'jm'+gen+'_'+i);o.in=o.el.firstChild;o.el.style.setProperty('--dl',-Math.random()*4+'s');board.append(o.el);
    return o;
  });
  const doorOf=hue=>doors.find(d=>d.hue===hue);
  // 這一塊放在 (x,y) 的話，會進哪一扇門
  const doorAt=(b,x,y)=>{const d=jamDoor(m,b.i,x,y);return d&&doors.find(o=>o.hue===d.hue&&o.side===d.side&&o.at===d.at)};

  /* ---------- 版面 ---------- */
  const px=(el,x,y,w,h)=>{el.style.left=x+'px';el.style.top=y+'px';el.style.width=w+'px';el.style.height=h+'px'};
  function layout(){
    const W=root.clientWidth,H=root.clientHeight;if(!W||!H)return;
    drop();
    // 外框厚度跟著格子走，門會比外框再凸出來一點（out）
    const thick=c=>Math.max(21,Math.min(46,c*.44)),lip=.36,wide=W>H*1.15;
    const fit=(w,h)=>{let c=40;for(let t=0;t<6;t++){const f=thick(c)*(2+lip*2);c=Math.min((w-f)/m.w,(h-f)/m.h)}return Math.min(150,c)};
    let hw=wide?Math.min(200,W*.27):Math.min(W-24,460);
    const low=Math.max(84,Math.min(130,H*.18)),sky=14;
    cell=wide?fit(W-hw-52,H-28):fit(W-10,H-low-28-sky);frame=thick(cell);
    const out=frame*lip,bw=m.w*cell+frame*2,bh=m.h*cell+frame*2,gap=(wide?18:6)+out,hh=wide?H-34-sky:Math.max(low,Math.min(H*.28,H-bh-gap-out-28-sky));
    const ox=wide?(W-hw-gap-bw)/2+hw+gap:(W-bw)/2,oy=wide?(H-bh)/2-4:(H-16-out-sky-hh-gap-bh)/2+sky+hh+gap;
    if(!wide)hw=Math.min(W-24,Math.max(hw,bw*.9));
    root.classList.toggle('is-wide',wide);
    px(board,ox,oy,bw,bh);px(floor,frame,frame,m.w*cell,m.h*cell);
    px(house,wide?ox-gap-hw:(W-hw)/2,wide?sky+4:oy-gap-hh,hw,hh);
    // 窗戶排成一排或兩三排，挑窗戶最大的那一種
    let win=0,per=1;
    for(let rows=1,n=windows.length;rows<=3;rows++){const c=Math.ceil(n/rows),v=Math.min((hh*(wide?.74:.62)-20-(rows-1)*6)/rows-2,(hw*.9-24)/c-6,110);if(v>win){win=v;per=c}}
    house.style.setProperty('--win',win+'px');rooms.style.width=per*(win+6)+'px';
    board.style.setProperty('--cell',cell+'px');board.style.setProperty('--frame',frame+'px');
    for(const d of doors){
      const long=d.len*cell,deep=frame+out-3,at=d.at*cell,flat=d.side==='t'||d.side==='b';
      if(flat)px(d.el,frame+at+3,d.side==='t'?-out:bh-frame+3,long-6,deep);
      else px(d.el,d.side==='l'?-out:bw-frame+3,frame+at+3,deep,long-6);
      if(flat)px(d.mat,at,d.side==='t'?0:(m.h-.55)*cell,long,cell*.55);
      else px(d.mat,d.side==='l'?0:(m.w-.55)*cell,at,cell*.55,long);
    }
    for(const b of blocks){px(b.el,0,0,b.bw*cell,b.bh*cell);paint(b)}
  }
  function paint(b,dx=0,dy=0){
    if(b.state!=='out')b.el.style.zIndex=10+Math.round((b.sy+b.bh)*10)+(b===held?.5:0);
    b.el.style.transform=`translate(${frame+(b.sx+dx)*cell}px,${frame+(b.sy+dy)*cell}px)`;
  }
  const client=(x,y)=>{const r=board.getBoundingClientRect();return [r.left+frame+x*cell,r.top+frame+y*cell]};
  const local=e=>{const r=board.getBoundingClientRect();return {x:(e.clientX-r.left-frame)/cell,y:(e.clientY-r.top-frame)/cell}};
  const cellOf=b=>Math.round(b.y)*m.w+Math.round(b.x);
  const state=()=>blocks.map(b=>b.state==='out'?-1:cellOf(b));

  /* ---------- 下一步（提示、自動試玩） ---------- */
  function nextMove(){
    const pos=state(),key=pos.join();
    if(!plan.has(key)){
      let s=pos;
      for(const v of jamNext(m,pos,20000)||[]){plan.set(s.join(),v);s=s.slice();s[v.i]=v.exit?-1:v.path.at(-1)}
    }
    return plan.get(key);
  }
  // 這一塊現在就能回家的話，走哪裡
  function wayHome(b){
    const from=jamReach(m,state(),b.i),p=[...from.keys()].find(p=>jamDoor(m,b.i,p%m.w,Math.floor(p/m.w)));
    return p===undefined?null:{i:b.i,path:jamTrail(from,p),exit:true};
  }
  // 提示：從積木的第一格出發，沿著轉角走；要進門就再往外推一點
  function pathOf(v){
    const b=blocks[v.i],[cx,cy]=b.cells[0],at=p=>[p%m.w+cx+.5,Math.floor(p/m.w)+cy+.5],turns=v.path.filter((p,k)=>k===0||k===v.path.length-1||p-v.path[k-1]!==v.path[k+1]-p).map(at);
    if(v.exit){
      const p=v.path.at(-1),s=jamDoor(m,v.i,p%m.w,Math.floor(p/m.w)).side,[x,y]=at(p);
      turns.push([x+(s==='l'?-.4:s==='r'?.4:0),y+(s==='t'?-.4:s==='b'?.4:0)]);
    }
    return turns.map(([x,y])=>pointTarget(()=>client(x,y)));
  }
  function refresh(){
    const v=diff===1&&!finished&&!held?nextMove():null;
    blocks.forEach(b=>b.el.classList.toggle('is-next',!!v&&v.i===b.i));
  }

  /* ---------- 推積木 ---------- */
  function hitFor(b){
    return (x,y)=>{
      if(x<-.015||y<-.015||x+b.bw>m.w+.015||y+b.bh>m.h+.015)return -1;
      for(const o of blocks){
        if(o===b||o.state==='out')continue;
        const ox=Math.round(o.x),oy=Math.round(o.y);
        for(const [ax,ay] of b.cells)for(const [cx,cy] of o.cells)if(Math.abs(x+ax-ox-cx)<.985&&Math.abs(y+ay-oy-cy)<.985)return o.i;
      }
      return -2;
    };
  }
  function grab(b,e){
    drop();
    const p=local(e);
    held=b;b.state='held';b.walk=null;b.id=e.pointerId;b.gx=p.x-b.x;b.gy=p.y-b.y;b.tx=b.x;b.ty=b.y;b.moved=false;b.at=cellOf(b);b.stuck=0;b.detour=null;b.hit=hitFor(b);
    b.el.classList.add('is-held');sfx.pop();buzz(12);FX.pop(b.in,1.08,200);
    doorOf(b.hue).el.classList.add('is-call');
    refresh();
  }
  // 放手：停在最近的格子
  function drop(){
    const b=held;if(!b)return;
    held=null;b.el.classList.remove('is-held');doorOf(b.hue).el.classList.remove('is-call');
    b.x=Math.round(b.x);b.y=Math.round(b.y);b.state='rest';
    if(b.moved)tone(300,.06,'triangle',0,.12);
    refresh();
  }
  // 手指到不了的地方，如果有路可以繞過去，積木自己找路（走路，不會穿過別人）
  function detour(b){
    const pos=state(),from=jamReach(m,pos,b.i),far=p=>Math.hypot(p%m.w-b.tx,Math.floor(p/m.w)-b.ty);let best=-1;
    for(const p of from.keys())if(best<0||far(p)<far(best))best=p;
    if(far(best)>Math.hypot(b.x-b.tx,b.y-b.ty)-.6)return;
    b.detour={path:jamTrail(from,best),tx:b.tx,ty:b.ty};
  }
  function chase(b,dt){
    const bx=b.x,by=b.y;let bump=-2;
    if(b.detour&&Math.hypot(b.tx-b.detour.tx,b.ty-b.detour.ty)>.9)b.detour=null;
    if(b.detour){
      let go=dt*17;
      for(const path=b.detour.path;path.length&&go>0;){
        const x=path[0]%m.w,y=Math.floor(path[0]/m.w),d=Math.hypot(x-b.x,y-b.y);
        if(d<=go){b.x=x;b.y=y;go-=d;path.shift()}
        else{b.x+=(x-b.x)/d*go;b.y+=(y-b.y)/d*go;go=0}
      }
      if(!b.detour.path.length)b.detour=null;
    }else bump=jamSlide(b.hit,b,b.tx,b.ty);
    const went=Math.hypot(b.x-bx,b.y-by),gap=Math.hypot(b.tx-b.x,b.ty-b.y);
    b.stuck=went<.02&&gap>.8?b.stuck+dt:0;
    if(b.stuck>.09&&!b.detour){b.stuck=0;detour(b)}
    if(bump!==-2&&went>.05&&performance.now()-bumpAt>160)knock(b,bump);
    const at=cellOf(b);
    if(at!==b.at){b.at=at;tone(420+Math.random()*60,.035,'triangle',0,.07);buzz(5)}
    const rx=Math.round(b.x),ry=Math.round(b.y),d=doorAt(b,rx,ry);
    if(d&&Math.abs(b.x-rx)<.3&&Math.abs(b.y-ry)<.3&&b.hit(rx,ry)===-2)enter(b,d);
  }
  // 撞到別的積木或牆：被撞的人縮一下
  function knock(b,who){
    bumpAt=performance.now();tone(180,.07,'triangle',0,.16);buzz(8);
    if(who>=0){const o=blocks[who],dx=Math.sign(o.x+o.bw/2-b.x-b.bw/2)*4,dy=Math.sign(o.y+o.bh/2-b.y-b.bh/2)*4;if(!reduceMotion)o.in.animate([{translate:'0 0'},{translate:`${dx}px ${dy}px`,offset:.3},{translate:'0 0'}],{duration:180})}
    else FX.pop(floor,1.006,160);
  }

  // 只點一下：自己一格一格走過去（新位置先佔好，畫面慢慢跟上；途中被抓住就停）
  function walk(b,v){
    const pts=v.path.map(p=>[p%m.w,Math.floor(p/m.w)]),[x,y]=pts.at(-1),d=v.exit&&doorAt(b,x,y),from=[b.sx,b.sy],long=pts.length-1;
    b.x=x;b.y=y;
    if(d){b.state='out';b.el.classList.add('is-home');b.el.style.zIndex=80;d.el.classList.add('is-call')}
    const me=b.walk={};let t=0,at=0;
    sfx.slide();FX.pop(b.in,1.1,240);refresh();
    FX.loop(dt=>{
      if(b.walk!==me)return false;
      t=Math.min(1,t+dt*1000/(reduceMotion?60:140+long*95));
      const k=FX.ease.inOut(t)*long,i=Math.min(Math.floor(k),Math.max(0,long-1)),p=i?pts[i]:from,q=pts[i+1]||pts[i];
      b.sx=p[0]+(q[0]-p[0])*(k-i);b.sy=p[1]+(q[1]-p[1])*(k-i);paint(b);
      if(Math.round(k)!==at){at=Math.round(k);tone(420+at*25,.04,'triangle',0,.08);buzz(5)}
      if(t<1)return;
      b.walk=null;b.sx=x;b.sy=y;
      if(d)enter(b,d);else{tone(300,.06,'triangle',0,.12);FX.squash(b.in,220)}
      return false;
    });
  }
  /* ---------- 回家 ---------- */
  function enter(b,d){
    if(held===b)held=null;
    b.state='out';b.el.classList.remove('is-held','is-next');b.el.classList.add('is-home');b.el.style.zIndex=90;
    b.x=Math.round(b.x);b.y=Math.round(b.y);
    d.el.classList.add('is-open');d.el.classList.remove('is-call');
    sfx.whoosh();buzz(25);
    // 先對齊門口，再被吸進去
    const fx=b.sx,fy=b.sy;
    FX.tween(60+Math.min(140,Math.hypot(b.x-fx,b.y-fy)*70),k=>{b.sx=fx+(b.x-fx)*k;b.sy=fy+(b.y-fy)*k;paint(b)},{then:()=>swallow(b,d,home++)});
    refresh();
  }
  // 一口一口吃進門裡（超過門口的部分用 clip-path 藏起來）
  function swallow(b,d,n){
    const flat=d.side==='t'||d.side==='b',sign=d.side==='t'||d.side==='l'?-1:1,deep=flat?b.bh:b.bw,hue=JAM_HUES[b.hue],lip=frame*.45;
    const mouth=()=>client(flat?b.x+b.bw*Math.random():sign<0?0:m.w,flat?(sign<0?0:m.h):b.y+b.bh*Math.random());
    let chew=0;
    FX.tween(200+deep*130,k=>{
      const go=k*(deep*cell+lip),cut=Math.max(0,go-lip);
      paint(b,flat?0:sign*go/cell,flat?sign*go/cell:0);
      b.el.style.clipPath=`inset(${{t:`${cut}px -30px -30px -30px`,b:`-30px -30px ${cut}px -30px`,l:`-30px -30px -30px ${cut}px`,r:`-30px ${cut}px -30px -30px`}[d.side]})`;
      if(k*(deep*2+1)>chew){chew++;FX.burst(mouth(),{n:7,shape:'rect',colors:[hue.c,hue.l,hue.d],speed:230,size:6,life:.6});tone(320+chew*70,.06,'triangle',0,.14);sfx.slide();buzz(10)}
    },{ease:'inOut',then(){
      b.el.remove();d.left--;
      FX.squash(d.el);FX.ring(d.el,{color:hue.c,r:cell*.9,w:9});FX.burst(d.el,{n:14,shape:'star',colors:[hue.c,hue.l,'#FFF3B0'],speed:280});
      sfx.merge(Math.min(9,n*2));
      FX.after(160,()=>{
        sfx.snap();d.el.classList.remove('is-open');
        if(!d.left){d.el.classList.add('is-done');d.mark.innerHTML=jamMark(hue)+`<g transform="translate(0 2)" fill="#2F3A68">${jamFace}</g>`}
      });
      const w=windows[b.i];
      FX.fly(jamMini(b.hue),d.el,w,{size:Math.max(34,cell*.6),arc:60,ms:560,spin:360,toScale:.9,then(){
        w.innerHTML=jamMini(b.hue);w.classList.add('is-lit');FX.squash(w);FX.burst(w,{n:10,colors:['#FFE38A','#FFF6D0',hue.c],speed:170,size:5});sfx.sparkle();
        if(windows.every(x=>x.classList.contains('is-lit')))finish();
      }});
    }});
  }
  function finish(){
    finished=true;root.classList.add('is-won');
    sfx.fanfare();buzz(40);
    // 盤子像水波一樣跳一圈
    if(!reduceMotion)[...floor.querySelectorAll('.jm-cell')].forEach((c,i)=>c.animate([{scale:1},{scale:.55,background:theme.f,offset:.45},{scale:1.08,offset:.8},{scale:1}],{duration:420,delay:(i%m.w+Math.floor(i/m.w))*55,easing:'ease-in-out'}));
    windows.forEach((w,i)=>FX.after(i*90,()=>{FX.squash(w);FX.burst(w,{n:8,shape:'heart',colors:['#FF8FB8','#FFD0E1'],speed:200,size:6})}));
    doors.forEach((d,i)=>FX.after(120+i*80,()=>{FX.pop(d.el,1.2);FX.burst(d.el,{n:8,colors:[JAM_HUES[d.hue].c,JAM_HUES[d.hue].l],speed:230})}));
    FX.after(150,()=>{FX.pop(house,1.05,420);const c=FX.center(house);FX.ring([c.x,c.y],{r:c.w*.5,w:12})});
    FX.after(1100,done);
  }

  /* ---------- 手指 ---------- */
  // 點到哪一塊：先看格子，沒有的話找旁邊最近的
  function blockAt(p){
    let best=null,near=.62;
    for(const b of blocks){
      if(b.state==='out')continue;
      for(const [x,y] of b.cells){const d=Math.hypot(Math.max(0,b.x+x-p.x,p.x-b.x-x-1),Math.max(0,b.y+y-p.y,p.y-b.y-y-1));if(d<near){near=d;best=b}}
    }
    return best;
  }
  board.addEventListener('pointerdown',e=>{
    e.preventDefault();
    const p=local(e),d=doors.find(d=>d.el.contains(e.target));
    if(finished){FX.burst([e.clientX,e.clientY],{n:6});return}
    if(d){callHome(d);return}
    const b=blockAt(p);
    if(b){try{board.setPointerCapture(e.pointerId)}catch(_){}grab(b,e);return}
    sfx.drip();FX.ring([e.clientX,e.clientY],{color:theme.d,r:cell*.6,w:5});
  });
  // 點門：門叫一聲，同色的積木跳一下
  function callHome(d){
    FX.squash(d.el);sfx.bubble();buzz(10);FX.ring(d.el,{color:JAM_HUES[d.hue].c,r:cell*.7,w:6});
    blocks.forEach(b=>{if(b.hue===d.hue&&b.state!=='out'){FX.squash(b.in);FX.burst(b.el,{n:5,colors:[JAM_HUES[b.hue].c,'#FFF'],speed:140,size:5,life:.5})}});
  }
  board.addEventListener('pointermove',e=>{
    const b=held;if(!b||e.pointerId!==b.id)return;
    const p=local(e),now=performance.now();
    const tx=p.x-b.gx,ty=p.y-b.gy;
    if(!b.moved&&Math.hypot(tx-b.x,ty-b.y)*cell<6)return;
    const dt=Math.max(8,now-(b.when||now-16));b.when=now;
    b.vx=b.vx*.5+(tx-b.tx)/dt*.5;b.vy=b.vy*.5+(ty-b.ty)/dt*.5;
    b.moved=true;b.tx=tx;b.ty=ty;
  });
  const release=e=>{
    const b=held;if(!b||e.pointerId!==b.id)return;
    if(b.moved){
      // 快速一甩：順著方向再滑一點點
      if(e.type==='pointerup'){const f=110,c=v=>Math.max(-1.4,Math.min(1.4,v*f));chaseNow(b,c(b.vx),c(b.vy))}
      if(b===held)drop();
      return;
    }
    // 只點一下：有路就自己走回家；普通難度連「先讓開」也會自己走
    drop();
    const next=diff===1?nextMove():null,v=wayHome(b)||(next?.i===b.i?next:null);
    if(v){walk(b,v);return}
    // 走不了：積木跳一下，它的門也跳一下
    FX.squash(b.in);sfx.bubble();
    const d=doorOf(b.hue);FX.squash(d.el);FX.ring(d.el,{color:JAM_HUES[b.hue].c,r:cell*.7,w:6});
    if(diff===1)hintNow(b.el);
  };
  function chaseNow(b,dx,dy){
    if(Math.hypot(dx,dy)<.25||b.detour)return;
    b.tx=b.x+dx;b.ty=b.y+dy;chase(b,.016);
  }
  board.addEventListener('pointerup',release);board.addEventListener('pointercancel',release);
  root.addEventListener('pointerdown',e=>{if(e.target!==root)return;sfx.drip();FX.ring([e.clientX,e.clientY],{color:theme.d,r:36,w:5})});
  house.addEventListener('pointerdown',()=>{sfx.pop();FX.pop(house,1.04,300);const c=house.querySelector('.jm-chimney');FX.burst(c,{n:5,shape:'heart',colors:['#FF8FB8','#FFD0E1'],speed:110,size:7,g:-120,up:60})});

  stage.append(root);
  if(!reduceMotion)blocks.forEach((b,i)=>b.in.animate([{scale:0,rotate:'-12deg'},{scale:1.12,rotate:'4deg',offset:.7},{scale:1,rotate:'0deg'}],{duration:380,delay:80+i*70,fill:'backwards',easing:'ease-out'}));
  FX.loop(dt=>{
    if(!cell)return;
    if(held&&held.moved)chase(held,dt);
    // 畫面位置追著真正的位置，對齊格線時才會滑順
    for(const b of blocks){
      if(b.state==='out'||b.walk||(b.sx===b.x&&b.sy===b.y))continue;
      const k=1-Math.exp(-dt*(b===held?38:20));
      b.sx+=(b.x-b.sx)*k;b.sy+=(b.y-b.sy)*k;
      if(Math.abs(b.sx-b.x)+Math.abs(b.sy-b.y)<.002){b.sx=b.x;b.sy=b.y}
      paint(b);
    }
  });
  refresh();
  idleHint(el=>{
    if(finished||held)return;
    const b=blocks.find(b=>b.el===el&&b.state!=='out'),v=(b&&wayHome(b))||nextMove();if(!v)return;
    const path=pathOf(v);
    return path.length===2?{from:path[0],to:path[1]}:{path};
  });
  return layout;
};
GAMES.jam.lines=[];
