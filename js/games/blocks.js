// 方塊拼拼：把寶石拖到盤子上，排滿一整排（橫的、直的都可以）就啵啵爆開，花盆裡就開一朵花
// 形狀由簡單到難排，關卡表的 pool＝可以用前面幾種
const BLOCKS_SHAPES=[
  [[0,0]],[[0,0],[1,0]],[[0,0],[0,1]],[[0,0],[1,0],[2,0]],[[0,0],[0,1],[0,2]],
  [[0,0],[1,0],[0,1],[1,1]],
  [[0,0],[0,1],[1,1]],[[1,0],[0,1],[1,1]],[[0,0],[1,0],[0,1]],[[0,0],[1,0],[1,1]],
  [[0,0],[1,0],[2,0],[3,0]],[[0,0],[0,1],[0,2],[0,3]],
  [[1,0],[0,1],[1,1],[2,1]],[[0,0],[1,0],[2,0],[1,1]],[[0,0],[0,1],[1,1],[2,1]],[[2,0],[0,1],[1,1],[2,1]]
];
/* ---------- 關卡表 ---------- */
// n：盤子幾格；goal：消幾排；tray：一次幾塊；pool：用幾種形狀；help：發到「能馬上消一排」的機會；ready：一開始差一點就滿的排數；gap：那些排缺幾格
function blocksLevel(L){
  if(L<3)return {n:4,goal:5,tray:1,pool:5,help:1,ready:2,gap:1};
  if(L<4)return {n:4,goal:5,tray:2,pool:5,help:.95,ready:2,gap:2};
  if(L<5)return {n:5,goal:6,tray:2,pool:5,help:.9,ready:3,gap:2};
  if(L<6)return {n:5,goal:6,tray:3,pool:5,help:.85,ready:3,gap:2};
  if(L<7)return {n:5,goal:6,tray:3,pool:6,help:.8,ready:3,gap:3};
  if(L<8)return {n:6,goal:6,tray:3,pool:10,help:.72,ready:3,gap:3};
  if(L<9)return {n:6,goal:6,tray:3,pool:10,help:.64,ready:3,gap:3};
  if(L<10)return {n:6,goal:7,tray:3,pool:12,help:.58,ready:3,gap:4};
  if(L<11)return {n:7,goal:7,tray:3,pool:12,help:.52,ready:4,gap:4};
  if(L<12)return {n:7,goal:8,tray:3,pool:14,help:.48,ready:4,gap:4};
  return {n:7,goal:8,tray:3,pool:16,help:.44,ready:4,gap:4};
}

/* ---------- 規則（純函式）：盤面 b 是 n×n 的陣列，0＝空格 ---------- */
function blocksFits(b,n,cells,x,y){return cells.every(([cx,cy])=>x+cx<n&&y+cy<n&&!b[x+cx+(y+cy)*n])}
function blocksSpots(b,n,cells){
  const out=[];
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(blocksFits(b,n,cells,x,y))out.push([x,y]);
  return out;
}
// 排滿的橫排、直排（每一排是格子編號）
function blocksFull(b,n){
  const out=[],at=Array.from({length:n},(_,k)=>k);
  for(let k=0;k<n;k++)for(const line of [at.map(j=>j+k*n),at.map(j=>k+j*n)])if(line.every(i=>b[i]))out.push(line);
  return out;
}
// 放下去，排滿的清掉
function blocksPut(b,n,cells,x,y,hue=1){
  b=b.slice();for(const [cx,cy] of cells)b[x+cx+(y+cy)*n]=hue;
  const lines=blocksFull(b,n);
  for(const line of lines)for(const i of line)b[i]=0;
  return {board:b,lines};
}
// 這樣放有多好：能消排最好，再來是快要滿、靠得緊、不要留下孤單的洞（先放上去算，算完拿起來）
function blocksRate(b,n,cells,x,y){
  for(const c of cells)b[x+c[0]+(y+c[1])*n]=1;
  const wall=(cx,cy)=>cx<0||cy<0||cx>=n||cy>=n||b[cx+cy*n]>0;
  const row=cy=>{let k=0;for(let i=0;i<n;i++)if(b[i+cy*n])k++;return k},col=cx=>{let k=0;for(let i=0;i<n;i++)if(b[cx+i*n])k++;return k};
  let v=0,lines=0,rows=0,cols=0;
  for(const c of cells){
    const cx=x+c[0],cy=y+c[1];
    v+=.4*(wall(cx+1,cy)+wall(cx-1,cy)+wall(cx,cy+1)+wall(cx,cy-1));
    if(!(rows>>cy&1)){rows|=1<<cy;const k=row(cy);if(k===n)lines++;else v+=8*(k/n)**3}
    if(!(cols>>cx&1)){cols|=1<<cx;const k=col(cx);if(k===n)lines++;else v+=8*(k/n)**3}
  }
  if(!lines)for(let i=0;i<n*n;i++){
    const cx=i%n,cy=(i-cx)/n;
    if(!b[i]&&wall(cx+1,cy)&&wall(cx-1,cy)&&wall(cx,cy+1)&&wall(cx,cy-1))v-=3;
  }
  for(const c of cells)b[x+c[0]+(y+c[1])*n]=0;
  return lines?100*lines:v;
}
// 一塊放在哪裡最好
function blocksSpot(b,n,cells){
  let best=null;
  for(const [x,y] of blocksSpots(b,n,cells)){const v=blocksRate(b,n,cells,x,y);if(!best||v>best.v)best={x,y,v}}
  return best;
}
// 手上幾塊（空的是 null），下一步放哪一塊、放哪裡：先挑出最好的幾種放法，再多想一步，盡量讓其他塊也放得下
function blocksBest(b,n,list,only=-1){
  const all=[];
  list.forEach((cells,i)=>{if(cells&&(only<0||i===only))for(const [x,y] of blocksSpots(b,n,cells))all.push({i,x,y,v:blocksRate(b,n,cells,x,y)})});
  all.sort((p,q)=>q.v-p.v);
  let best=null;
  for(const m of all.slice(0,10)){
    const s=blocksPut(b,n,list[m.i],m.x,m.y).board;
    list.forEach((o,j)=>{if(o&&j!==m.i){const t=blocksSpot(s,n,o);m.v+=t?t.v*.5:-60}});
    if(!best||m.v>best.v)best=m;
  }
  return best;
}
// 發新的形狀：一塊一塊試放，保證照順序每一塊都放得下，而且常常能消排
function blocksDeal(b,n,lv,rand=Math.random){
  const any=a=>a[Math.floor(rand()*a.length)],out=[];
  for(let k=0;k<lv.tray;k++){
    let all=BLOCKS_SHAPES.slice(0,lv.pool).map(cells=>({cells,s:blocksSpot(b,n,cells)})).filter(o=>o.s);
    const wins=all.filter(o=>o.s.v>=100);
    if(wins.length&&rand()<lv.help){
      // 能消的裡面，大一點的比較有成就感
      const top=Math.max(...wins.map(o=>o.s.v));
      all=wins.filter(o=>o.s.v===top);
    }else{
      const fresh=all.filter(o=>!out.includes(o.cells)&&o.cells.length>1);
      if(fresh.length)all=fresh;
      if(rand()<lv.help){const v=all.map(o=>o.s.v/o.cells.length**.3).sort((a,c)=>c-a)[Math.min(2,all.length-1)];all=all.filter(o=>o.s.v/o.cells.length**.3>=v)}
    }
    const o=any(all);out.push(o.cells);b=blocksPut(b,n,o.cells,o.s.x,o.s.y).board;
  }
  return out;
}
// 一開始的盤面：幾排快滿了，缺的格子連在一起
function blocksStart(lv,rand=Math.random){
  const {n}=lv,b=Array(n*n).fill(0),rows=Array.from({length:n},(_,i)=>i);
  for(let i=n-1;i>0;i--){const j=Math.floor(rand()*(i+1));[rows[i],rows[j]]=[rows[j],rows[i]]}
  for(const y of rows.slice(0,lv.ready)){
    const at=Math.floor(rand()*(n-lv.gap+1)),hue=()=>1+Math.floor(rand()*BLOCKS_HUES.length);
    for(let x=0;x<n;x++)if(x<at||x>=at+lv.gap)b[x+y*n]=hue();
  }
  // 直排剛好滿的話，拿掉一格
  for(const line of blocksFull(b,n))b[line[Math.floor(rand()*n)]]=0;
  return b;
}
// 都放不下時，小貓掃掉哪幾排：排數最少，而且掃完大家都放得下
function blocksSweep(b,n,list){
  const left=list.filter(Boolean);
  for(let h=2;h<n;h++){
    let best=null;
    for(let y=0;y+h<=n;y++){
      const s=b.map((v,i)=>{const r=Math.floor(i/n);return r>=y&&r<y+h?0:v}),v=left.filter(c=>blocksSpot(s,n,c)).length;
      if(v&&(!best||v>best.v))best={y,h,v};
    }
    if(best&&(best.v===left.length||h>2))return best;
  }
  return {y:0,h:n};
}

/* ---------- 美術 ---------- */
// 寶石顏色：c 正面、l 亮面、m 側面、d 暗面
const BLOCKS_HUES=[
  {c:'#FF8FBC',l:'#FFD3E4',m:'#F472A8',d:'#D9548C'},{c:'#FFCB45',l:'#FFF0B5',m:'#F5B62C',d:'#D8951C'},{c:'#72C0FF',l:'#D6EDFF',m:'#52A9F5',d:'#3688D8'},
  {c:'#74DDA0',l:'#D2F9E1',m:'#55C988',d:'#38AB6C'},{c:'#B08DFF',l:'#E5D9FF',m:'#9872F0',d:'#7853CE'},{c:'#FFA56B',l:'#FFE0C8',m:'#FB8F55',d:'#E37640'}
];
const BLOCKS_THEMES=[
  {f:'#D9C8FF',l:'#F1EAFF',d:'#A78BE0',a:'#FBF8FF',b:'#EFE8FF'},{f:'#FFC7DA',l:'#FFEAF2',d:'#E28BAE',a:'#FFFAFC',b:'#FFEAF2'},
  {f:'#BADFFF',l:'#E8F5FF',d:'#78B2E3',a:'#F9FDFF',b:'#E4F2FF'},{f:'#FFD6B3',l:'#FFF0E1',d:'#DFA26D',a:'#FFFDFA',b:'#FFF1E2'}
];
const BLOCKS_FACE='<svg class="bk-face" viewBox="-30 -22 60 44"><g class="bk-calm"><g class="bk-blink"><circle cx="-13" r="5.2"/><circle cx="13" r="5.2"/><circle cx="-14.4" cy="-1.8" r="1.8" fill="#fff"/><circle cx="11.6" cy="-1.8" r="1.8" fill="#fff"/></g><path d="M-6 7Q0 14 6 7" fill="none" stroke="#2F3A68" stroke-width="3.6" stroke-linecap="round"/></g>'+
  '<g class="bk-wow" fill="none" stroke="#2F3A68" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"><path d="M-19 1Q-13-7-7 1M7 1Q13-7 19 1"/><path d="M-7 7Q0 19 7 7Z" fill="#E5486F"/></g><ellipse cx="-23" cy="8" rx="5" ry="3.2" fill="#FF5E93" opacity=".5"/><ellipse cx="23" cy="8" rx="5" ry="3.2" fill="#FF5E93" opacity=".5"/></svg>';
const BLOCKS_SPROUT='<svg class="bk-bud" viewBox="0 0 60 64"><path d="M30 64V30" fill="none" stroke="#2F3A68" stroke-width="10"/><path d="M30 64V30" fill="none" stroke="#68C56E" stroke-width="5"/><path d="M30 50C18 52 9 46 8 36C20 35 28 40 30 50ZM30 50C42 52 51 46 52 36C40 35 32 40 30 50Z" fill="#8BDB84" stroke="#2F3A68" stroke-width="3.5" stroke-linejoin="round"/><path d="M30 10C38 16 40 24 37 32Q30 37 23 32C20 24 22 16 30 10Z" fill="#C5EEB0" stroke="#2F3A68" stroke-width="3.5" stroke-linejoin="round"/></svg>';
const BLOCKS_BROOM='<svg class="bk-broom" viewBox="0 0 60 120"><path d="M30 6V74" stroke="#2F3A68" stroke-width="13" stroke-linecap="round"/><path d="M30 6V74" stroke="#D9A066" stroke-width="7" stroke-linecap="round"/><path d="M20 72H40L54 114Q30 120 6 114Z" fill="#FFD36B" stroke="#2F3A68" stroke-width="4" stroke-linejoin="round"/><path d="M24 86L18 112M36 86L42 112M30 86V114" stroke="#C98E2E" stroke-width="3" stroke-linecap="round"/><path d="M17 72H43V82H17Z" fill="#FF8FBC" stroke="#2F3A68" stroke-width="4" stroke-linejoin="round"/></svg>';
let blocksTheme=Math.floor(Math.random()*BLOCKS_THEMES.length);
const BLOCKS_SAY={sweep:'小貓來掃一掃',bloom:'開花了！'};

GAMES.blocks=function(stage,L,done){
  const lv=blocksLevel(L),{n}=lv,theme=BLOCKS_THEMES[blocksTheme=(blocksTheme+1)%BLOCKS_THEMES.length];
  const root=div('g-blocks'),pot=div('bk-pot'),box=div('bk-board'),floor=div('bk-floor'),layer=div('bk-layer'),trayEl=div('bk-tray');
  root.style.cssText=`--f:${theme.f};--fl:${theme.l};--fd:${theme.d};--a:${theme.a};--b:${theme.b};--n:${n};--goal:${lv.goal}`;
  const kinds=shuffle(['flower_tulip','flower_daisy','flower_rose']);
  const flowers=Array.from({length:lv.goal},(_,i)=>{const s=div('bk-spot');s.innerHTML=BLOCKS_SPROUT+`<div class="bk-flower">${art(kinds[i%3])}</div>`;pot.append(s);return s});
  const front=div('bk-front');pot.append(front);
  const tiles=Array.from({length:n*n},(_,i)=>{const t=div('bk-tile');if((i%n+Math.floor(i/n))%2)t.classList.add('is-odd');floor.append(t);return t});
  const slots=Array.from({length:lv.tray},()=>{const s=div('bk-slot');trayEl.append(s);return s});
  box.append(floor,layer);root.append(pot,box,trayEl);
  const g=gen,valid=()=>g===gen&&root.isConnected;
  let board=blocksStart(lv),gems=Array(n*n).fill(null),tray=Array(lv.tray).fill(null);
  let cell=0,pad=0,bx=0,by=0,trayScale=.5,fitW=0,fitH=0,homes=[];
  let held=null,target=null,cleared=0,bloomed=0,streak=0,pending=0,flying=false,sweeping=false,finished=false,rubbed=-1;

  /* ---------- 寶石 ---------- */
  function gem(hue,face){
    const el=div('bk-gem'),h=BLOCKS_HUES[hue-1];
    el.style.cssText=`--c:${h.c};--l:${h.l};--m:${h.m};--d:${h.d}`;
    el.innerHTML='<b></b>'+(face?BLOCKS_FACE:'');
    if(face)el.style.setProperty('--dl',-Math.random()*5+'s');
    el.hue=hue;return el;
  }
  const seat=(el,i)=>{el.style.setProperty('--x',i%n);el.style.setProperty('--y',Math.floor(i/n))};
  function sit(i,hue,face){const el=gem(hue,face);seat(el,i);layer.append(el);gems[i]=el;return el}
  board.forEach((v,i)=>{
    if(!v)return;
    const el=sit(i,v,Math.random()<.22);
    if(!reduceMotion)el.animate([{scale:0},{scale:1.15,offset:.7},{scale:1}],{duration:340,delay:(i%n+Math.floor(i/n))*40,easing:'ease-out',fill:'backwards'});
  });
  const ghosts=Array.from({length:5},()=>{const e=div('bk-ghost');e.hidden=true;layer.append(e);return e});

  /* ---------- 版面 ---------- */
  const px=(el,x,y,w,h)=>{el.style.left=x+'px';el.style.top=y+'px';el.style.width=w+'px';el.style.height=h+'px'};
  function layout(){
    const W=root.clientWidth,H=root.clientHeight;if(!W||!H)return;
    let S,tx,ty,tw,th,ph;
    const bed=max=>Math.min(max,lv.goal*ph*.74+50);
    if(W>H*1.15){
      S=Math.min(H-34,W*.56);const gap=26,cw=Math.min(W-S-gap-28,420),ox=(W-S-gap-cw)/2;
      ph=Math.min(96,H*.34);th=H-ph-46;tw=lv.tray>1?cw:Math.min(cw,th*1.7);
      const mid=ox+S+gap+cw/2,pw=bed(cw);
      bx=ox;by=(H-S)/2-6;ty=ph+24;tx=mid-tw/2;px(pot,mid-pw/2,8,pw,ph);
    }else{
      ph=Math.max(66,Math.min(128,H*.155,(W-20)/lv.goal+36));th=Math.max(100,Math.min(230,H*(lv.tray>1?.235:.25),lv.tray>1?(W-20)/lv.tray*1.3:190));
      S=Math.min(W-20,H-ph-th-46,720);
      const spare=Math.max(0,H-ph-S-th-46),top=4+spare*.25,pw=bed(W-20);
      bx=(W-S)/2;by=top+ph+8;tw=Math.min(W-20,lv.tray>1?Math.max(S,360):th*1.7);tx=(W-tw)/2;ty=by+S+14+spare*.3;
      px(pot,(W-pw)/2,top,pw,ph);
    }
    pad=Math.max(9,S*.032);cell=(S-pad*2)/n;
    px(box,bx,by,S,S);px(layer,pad,pad,S-pad*2,S-pad*2);px(floor,pad,pad,S-pad*2,S-pad*2);px(trayEl,tx,ty,tw,th);
    root.style.setProperty('--u',cell+'px');
    const sw=tw/lv.tray,long=Math.max(...BLOCKS_SHAPES.slice(0,lv.pool).flat(2))+1;
    fitW=sw-24;fitH=th-47;trayScale=Math.min(.8,fitW/(long*cell),fitH/(long*cell));
    homes=slots.map((_,i)=>[tx+sw*(i+.5),ty+th/2-3]);
    tray.forEach(p=>{if(p){p.size();p.x=homes[p.i][0];p.y=homes[p.i][1];p.still=false}});
  }
  const client=(x,y)=>{const r=root.getBoundingClientRect();return [r.left+x,r.top+y]};
  const tileAt=i=>client(bx+pad+(i%n+.5)*cell,by+pad+(Math.floor(i/n)+.5)*cell);
  const local=e=>{const r=root.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};

  /* ---------- 手上的形狀 ---------- */
  function piece(i,cells,hue,wait){
    const el=div('bk-piece'),body=div('bk-body'),bw=Math.max(...cells.map(c=>c[0]))+1,bh=Math.max(...cells.map(c=>c[1]))+1;
    // 臉長在最靠近中間的那一格
    const face=cells.map((c,k)=>[Math.hypot(c[0]+.5-bw/2,c[1]+.5-bh/2),k]).sort((a,b)=>a[0]-b[0])[0][1];
    cells.forEach(([x,y],k)=>{const e=gem(hue,k===face);e.style.setProperty('--x',x);e.style.setProperty('--y',y);body.append(e)});
    body.style.setProperty('--dl',-i*.5+'s');el.append(body);root.append(el);
    const p={i,cells,hue,face,bw,bh,el,x:homes[i]?.[0]||0,y:homes[i]?.[1]||0,s:0,vs:0,rot:0,wait,state:'tray',
      size(){el.style.width=bw*cell+'px';el.style.height=bh*cell+'px';el.style.marginLeft=-bw*cell/2+'px';el.style.marginTop=-bh*cell/2+'px';p.rest=Math.min(.8,trayScale*1.4,fitW/(bw*cell),fitH/(bh*cell))}};
    p.size();draw(p);return p;
  }
  function deal(){
    const last=Math.floor(Math.random()*6);
    blocksDeal(board,n,lv).forEach((cells,i)=>{
      tray[i]=piece(i,cells,(last+i*2+Math.floor(Math.random()*2))%6+1,i*.11);
      FX.after(i*110,()=>{sfx.bubble();FX.ring(slots[i],{color:'#fff',r:44,w:5,life:.35})});
    });
    FX.after(lv.tray*110+150,settle);
  }
  const spring=(p,to,dt,k=300,c=19)=>{p.vs+=((to-p.s)*k-p.vs*c)*dt;p.s+=p.vs*dt};
  function frame(dt){
    for(const p of tray){
      if(!p||p.state==='drop')continue;
      if((p.wait-=dt)>0)continue;
      const up=p===held,[hx,hy]=up?held.at:homes[p.i],k=1-Math.exp(-dt*(up?26:13));
      const dx=hx-p.x,to=up&&held.moved?1.04:up?p.rest*1.18:p.rest;
      if(Math.abs(dx)+Math.abs(hy-p.y)<.2&&Math.abs(p.rot)<.05&&Math.abs(to-p.s)+Math.abs(p.vs)<.003){
        if(p.still)continue;
        p.still=true;p.x=hx;p.y=hy;p.rot=0;p.s=to;p.vs=0;draw(p);continue;
      }
      p.still=false;
      p.x+=dx*k;p.y+=(hy-p.y)*k;p.rot+=((up?Math.max(-9,Math.min(9,dx*.16)):0)-p.rot)*k;
      spring(p,to,dt);
      draw(p);
    }
  }
  const draw=p=>{p.el.style.transform=`translate(${p.x}px,${p.y}px) rotate(${p.rot}deg) scale(${Math.max(0,p.s)})`};
  const lift=p=>p.bh*cell/2+Math.max(18,cell*.34);

  /* ---------- 落點預覽 ---------- */
  // 手上的形狀（中心在 x,y）要放哪裡：找最近的空位，會消排的位置比較有吸力
  function aim(p,x,y){
    const fx=(x-bx-pad)/cell-p.bw/2,fy=(y-by-pad)/cell-p.bh/2;let best=null;
    for(const [sx,sy] of blocksSpots(board,n,p.cells)){
      const d=Math.hypot(sx-fx,sy-fy);if(d>1.25)continue;
      const lines=blocksPut(board,n,p.cells,sx,sy).lines,v=d-(lines.length?.4:0);
      if(!best||v<best.v)best={x:sx,y:sy,v,lines};
    }
    return best;
  }
  function show(p,t){
    const key=t?t.x+','+t.y:'',old=target?target.x+','+target.y:'';
    target=t;if(key===old)return;
    ghosts.forEach((e,k)=>{
      const c=t&&p.cells[k];e.hidden=!c;if(!c)return;
      const h=BLOCKS_HUES[p.hue-1];seat(e,t.x+c[0]+(t.y+c[1])*n);e.style.cssText+=`;--c:${h.c};--l:${h.l}`;
    });
    const glow=new Set(t?t.lines.flat():[]);
    tiles.forEach((e,i)=>e.classList.toggle('is-glow',glow.has(i)));
    gems.forEach((e,i)=>e&&e.classList.toggle('is-glow',glow.has(i)));
    if(t){sfx.click();buzz(t.lines.length?12:5);if(t.lines.length)sfx.sparkle()}
  }

  /* ---------- 放下 ---------- */
  function drop(p,t,far){
    p.state='drop';p.el.classList.remove('is-held');p.el.classList.add('is-drop');pending++;flying=true;
    tray[p.i]=null;
    const r=blocksPut(board,n,p.cells,t.x,t.y,p.hue),x0=p.x,y0=p.y,s0=p.s,r0=p.rot;
    const x1=bx+pad+(t.x+p.bw/2)*cell,y1=by+pad+(t.y+p.bh/2)*cell,arc=far?cell*1.1:0;
    board=r.board;cleared+=r.lines.length;
    if(far)sfx.whoosh();
    // 先滑到位，最後一下重重壓下去
    FX.tween(far?330:120,k=>{p.x=x0+(x1-x0)*k;p.y=y0+(y1-y0)*k-arc*4*k*(1-k);p.rot=r0*(1-k);p.s=s0+(1.08-s0)*k;draw(p)},{ease:far?'inOut':'out',then(){
      FX.tween(70,k=>{p.s=1.08-.08*k;draw(p)},{ease:'in',then:()=>land(p,t,r.lines)});
    }});
  }
  function land(p,t,lines){
    p.el.remove();flying=false;
    const spots=p.cells.map(([cx,cy])=>t.x+cx+(t.y+cy)*n);
    spots.forEach((i,k)=>{
      const el=sit(i,p.hue,k===p.face);FX.squash(el,360);
      FX.burst(tileAt(i),{n:3,shape:'dot',colors:['#FFFFFF','#FFE9C9'],speed:150,size:3.5,g:320,up:30,life:.35});
    });
    sfx.thud();buzz(20);
    const [cx,cy]=client(bx+pad+(t.x+p.bw/2)*cell,by+pad+(t.y+p.bh/2)*cell);
    FX.ring([cx,cy],{color:'#FFFFFF',r:cell*(.7+Math.max(p.bw,p.bh)*.5),w:7,life:.35});
    if(!reduceMotion)box.animate([{translate:'0 0'},{translate:'0 4px',offset:.3},{translate:'0 0'}],{duration:200,easing:'ease-out'});
    // 隔壁的寶石被震了一下
    const near=new Set(spots.flatMap(i=>[i%n?i-1:-1,i%n<n-1?i+1:-1,i-n,i+n]).filter(i=>gems[i]&&!spots.includes(i)));
    near.forEach(i=>FX.pop(gems[i],1.06,200));
    if(lines.length)FX.after(90,()=>burst(lines,spots));else streak=0;
    FX.after(lines.length?520:140,()=>{pending--;settle()});
  }
  // 消排：從放下的地方往兩邊一顆一顆啵開，音越來越高
  function burst(lines,spots){
    const mid=spots.map(i=>[i%n,Math.floor(i/n)]),far=i=>Math.min(...mid.map(([x,y])=>Math.abs(i%n-x)+Math.abs(Math.floor(i/n)-y)));
    const cells=[...new Set(lines.flat())].sort((a,b)=>far(a)-far(b)),base=Math.min(4,streak*2);
    streak++;
    lines.forEach(line=>{
      const flat=line[1]-line[0]===1,beam=div('bk-beam'+(flat?'':' is-tall'));
      seat(beam,line[0]);layer.append(beam);FX.after(520,()=>beam.remove());
    });
    cells.forEach((i,k)=>{
      const el=gems[i];gems[i]=null;tiles[i].classList.remove('is-glow');
      el.classList.add('is-bye');el.classList.remove('is-glow');
      FX.after(k*42,()=>{
        sfx.note(Math.min(11,base+k),.14);if(k%2===0)buzz(8);
        const at=tileAt(i),h=BLOCKS_HUES[el.hue-1];
        FX.burst(at,{n:5,shape:'rect',colors:[h.c,h.l,'#FFFFFF'],speed:230,size:6,g:520,life:.7});
        FX.burst(at,{n:2,shape:'star',colors:['#FFE38A','#FFFFFF'],speed:150,size:6,life:.6});
        FX.ring(at,{color:h.l,r:cell*.62,w:6,life:.3});
        if(reduceMotion){el.remove();return}
        el.animate([{scale:1},{scale:1.22,offset:.35},{scale:0,rotate:'50deg'}],{duration:230,easing:'ease-in',fill:'forwards'});
        FX.after(230,()=>el.remove());
      });
    });
    FX.after(cells.length*42+60,()=>{sfx.chime(Math.min(6,base+lines.length*2));buzz(25)});
    if(lines.length>1||streak>2)bigStar(Math.max(lines.length,Math.min(3,streak-1)));
    lines.forEach((line,k)=>FX.after(180+k*160,()=>bloom(line[Math.floor(n/2)])));
  }
  // 一朵花：花瓣飛上去，花苞打開
  function bloom(from){
    const k=bloomed++;if(k>=lv.goal)return;
    const s=flowers[k];
    FX.fly(art('blossom'),tileAt(from),s,{size:Math.max(30,cell*.6),arc:70,ms:520,spin:300,toScale:.7,then(){
      s.classList.add('is-on');sfx.sparkle();sfx.merge(Math.min(8,k));buzz(15);
      FX.burst(s,{n:12,shape:'heart',colors:['#FF8FBC','#FFD3E4','#FFF0B5'],speed:190,size:6});FX.ring(s,{color:'#FFE38A',r:44,w:6});
      if(k===0&&lv.goal>1)say(BLOCKS_SAY.bloom);
      if(flowers.every(f=>f.classList.contains('is-on')))finish();
    }});
  }
  // 一次消好幾排（或連續消）：大星星
  function bigStar(count){
    const el=div('bk-stars');for(let i=0;i<Math.min(3,count);i++)el.innerHTML+=art('star');
    box.append(el);FX.after(150,()=>sfx.coin());
    FX.burst(box,{n:26,shape:'rect',speed:420,size:8,up:160,g:620,life:1.1});FX.ring(box,{color:'#FFE38A',r:cell*n*.6,w:12,life:.6});
    FX.after(1100,()=>el.remove());
  }

  /* ---------- 換一批、救援 ---------- */
  const won=()=>cleared>=lv.goal;
  function settle(){
    if(won()||sweeping||pending||held)return;
    const left=tray.filter(Boolean);
    if(!left.length){deal();return}
    tray.forEach(p=>p&&p.el.classList.toggle('is-stuck',!blocksSpots(board,n,p.cells).length));
    if(!left.some(p=>blocksSpots(board,n,p.cells).length))sweep();
  }
  // 小貓拿掃把跑過去，把那幾排掃乾淨
  function sweep(){
    sweeping=true;
    const {y,h}=blocksSweep(board,n,tray.map(p=>p&&p.cells)),cat=div('bk-cat'),size=Math.min(cell*Math.max(2,h)*1.1,cell*n*.6),top=pad+(y+h/2)*cell-size/2;
    cat.innerHTML=art('kitten_full_orange')+BLOCKS_BROOM;cat.style.cssText=`width:${size}px;height:${size}px;top:${top}px`;
    box.append(cat);say(BLOCKS_SAY.sweep);sfx.whoosh();
    const hit=new Set(),from=-size*.4,to=n*cell+pad*2-size*.55;
    board=board.map((v,i)=>{const r=Math.floor(i/n);return r>=y&&r<y+h?0:v});
    FX.tween(reduceMotion?60:1500,k=>{
      const x=from+(to-from)*k;
      cat.style.transform=`translate(${x}px,${-Math.abs(Math.sin(k*18))*cell*.14}px) rotate(${Math.sin(k*18)*5}deg)`;
      for(let i=y*n;i<(y+h)*n;i++){
        if(hit.has(i)||pad+(i%n+.5)*cell>x+size*.85)continue;
        hit.add(i);const el=gems[i];gems[i]=null;
        if(!el)continue;
        sfx.note(i%n+2,.1);
        FX.burst(tileAt(i),{n:5,shape:'smoke',colors:['#FFFFFF','#F3E9FF'],speed:120,size:8,g:-60,life:.6});
        el.animate([{translate:'0 0'},{translate:`${cell*1.6}px ${-cell*(.6+Math.random())}px`,rotate:'200deg',scale:.2,opacity:0}],{duration:430,easing:'ease-out',fill:'forwards'});
        FX.after(430,()=>el.remove());
      }
    },{ease:'linear',then(){
      FX.burst(cat,{n:12,shape:'star',speed:220});sfx.sparkle();
      cat.animate([{opacity:1},{opacity:0}],{duration:250,fill:'forwards'});
      FX.after(260,()=>{cat.remove();sweeping=false;settle()});
    }});
  }
  function finish(){
    if(finished)return;finished=true;
    root.classList.add('is-won');sfx.fanfare();buzz(40);
    tiles.forEach((e,i)=>FX.after((i%n+Math.floor(i/n))*45,()=>{FX.pop(e,1.12,320);if(gems[i])FX.squash(gems[i],420)}));
    // 盤子裡長出三朵大花
    const bed=div('bk-finale');bed.innerHTML=[1,0,2].map(k=>art(kinds[k])).join('');box.append(bed);
    FX.after(320,()=>FX.burst(box,{n:18,shape:'heart',colors:['#FF8FBC','#FFD3E4','#FFF0B5'],speed:300,size:8}));
    flowers.forEach((f,i)=>FX.after(i*90,()=>FX.burst(f,{n:7,shape:'heart',colors:['#FF8FBC','#FFD3E4','#FFE38A'],speed:210,size:6})));
    FX.burst(box,{n:30,shape:'rect',speed:430,size:8,up:200,g:560,life:1.2});
    FX.after(1150,done);
  }

  /* ---------- 觸控 ---------- */
  const slotAt=(x,y)=>slots.findIndex((_,i)=>{const r=trayEl,w=r.offsetWidth/lv.tray,l=r.offsetLeft+w*i;return x>=l&&x<l+w&&y>r.offsetTop-12&&y<r.offsetTop+r.offsetHeight+18});
  // 摸摸盤子：寶石會縮一下唱歌，空格冒泡泡
  function rub(x,y){
    const cx=Math.floor((x-bx-pad)/cell),cy=Math.floor((y-by-pad)/cell),i=cx>=0&&cy>=0&&cx<n&&cy<n?cx+cy*n:-1;
    if(i===rubbed)return;rubbed=i;if(i<0)return;
    if(gems[i]){FX.squash(gems[i],300);sfx.note((cx+n-cy)%8+1,.12);buzz(8);FX.burst(tileAt(i),{n:4,speed:130,size:5,life:.5})}
    else{FX.pop(tiles[i],.86,220);sfx.drip();FX.ring(tileAt(i),{color:'#fff',r:cell*.5,w:4,life:.3})}
  }
  root.addEventListener('pointerdown',e=>{
    e.preventDefault();
    if(!valid()||!cell)return;
    const [x,y]=local(e),i=slotAt(x,y),p=i>=0&&tray[i];
    if(held){
      // 第一根手指其實已經不見了（系統吃掉放開事件），或只是握手機的拇指一直壓著：放回去，讓新的手指玩
      if(e.isPrimary||p&&p!==held&&!held.moved&&performance.now()-held.t0>350)up({type:'pointercancel',pointerId:held.id});
      else{sfx.drip();FX.ring([e.clientX,e.clientY],{color:'#fff',r:36,w:5,life:.35});return}
    }
    if(!p||finished||flying||sweeping||won()||p.state!=='tray'){
      rubbed=-1;rub(x,y);
      const f=e.target.closest?.('.bk-spot');if(f){FX.wobble(f,8);sfx.note(Math.random()*7|0);FX.burst(f,{n:4,shape:'dot',colors:['#8ADD8B','#C9F5C6'],speed:110,size:4})}
      return;
    }
    try{root.setPointerCapture(e.pointerId)}catch(_){}
    held=p;held.id=e.pointerId;held.x0=x;held.y0=y;held.t0=performance.now();held.moved=false;held.at=[homes[i][0],homes[i][1]-8];
    p.el.classList.add('is-held');sfx.pop();buzz(12);p.vs+=2.5;
    // 普通難度：拿起來就亮出放得最好的位置
    const m=diff===1&&blocksBest(board,n,tray.map(q=>q&&q.cells),i);
    if(m)p.cells.forEach(([cx,cy])=>tiles[m.x+cx+(m.y+cy)*n].classList.add('is-call'));
  });
  root.addEventListener('pointermove',e=>{
    const [x,y]=local(e);
    if(!held){if(e.pressure>0||e.buttons)rub(x,y);return}
    if(e.pointerId!==held.id)return;
    if(!held.moved){if(Math.hypot(x-held.x0,y-held.y0)<TAP_SLOP)return;held.moved=true;sfx.slide()}
    held.at=[x,y-lift(held)];
    show(held,aim(held,...held.at));
  });
  const up=e=>{
    if(!held||e.pointerId!==held.id)return;
    const p=held,t=target;held=null;show(p,null);p.el.classList.remove('is-held');tiles.forEach(e=>e.classList.remove('is-call'));
    const tap=e.type==='pointerup'&&Math.hypot(...local(e).map((v,k)=>v-(k?p.y0:p.x0)))<28;
    if(e.type==='pointerup'&&!tap&&t){drop(p,t,false);return}
    if(tap){
      // 點一下（手滑一點點也算）：自己跳到最好的位置
      const m=blocksBest(board,n,tray.map(q=>q&&q.cells),p.i);
      if(m){drop(p,m,true);return}
      FX.shake(p.el.firstChild,7);sfx.bonk();buzz(15);
    }else sfx.slide();
    settle();
  };
  root.addEventListener('pointerup',up);root.addEventListener('pointercancel',up);

  stage.append(root);
  FX.loop(frame);
  FX.after(420,deal);
  let cacheKey='',cache=null;
  idleHint(()=>{
    if(finished||won()||sweeping||pending||held||!valid()||!tray.some(p=>p&&p.s>p.rest*.8))return;
    const key=board.join('')+'|'+tray.map(p=>p?p.cells.join():'-').join('|');
    if(key!==cacheKey){cacheKey=key;cache=blocksBest(board,n,tray.map(p=>p&&p.cells))}
    const m=cache,p=m&&tray[m.i];if(!p)return;
    return {from:slots[m.i],to:pointTarget(()=>client(bx+pad+(m.x+p.bw/2)*cell,by+pad+(m.y+p.bh/2)*cell+lift(p)))};
  });
  return layout;
};
GAMES.blocks.lines=Object.values(BLOCKS_SAY);
