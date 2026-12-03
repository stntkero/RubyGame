// 疊疊六角：把一疊六角片拖到蜂巢的空格，旁邊顏色一樣的會自己翻過去疊在一起；疊得夠高就開出一朵花
// 每種顏色有自己的圖案（色弱也分得出來）
const HEX_TINTS=[
  {k:'heart',c:'#FF8FB5',l:'#FFC9DC',d:'#D65C8B'},{k:'star',c:'#FFD75E',l:'#FFF1B8',d:'#D6A128'},
  {k:'leaf',c:'#8ADD8B',l:'#C9F5C6',d:'#48A257'},{k:'drop',c:'#73C2FF',l:'#C4E6FF',d:'#3B87CC'},
  {k:'moon',c:'#BB93F7',l:'#E0CCFF',d:'#8158C9'},{k:'paw',c:'#FFAC66',l:'#FFD8B2',d:'#D97A31'}
];
// boards：可以用的蜂巢，每一直排有幾格（隔壁排差一格才會剛好嵌在一起）；直的手機會挑瘦高的；need：疊幾片就開花；goal：要開幾朵；
// tall：一疊幾片；mix：一疊最多幾種顏色
function hexLevel(L){
  if(L<3)return {boards:[[2,3,2]],colors:2,need:5,goal:3,tall:[2,3],mix:1};
  if(L<4)return {boards:[[2,3,2],[3,2,3]],colors:2,need:5,goal:3,tall:[2,4],mix:1};
  if(L<5)return {boards:[[3,4,3],[4,3,4]],colors:3,need:5,goal:3,tall:[2,4],mix:2};
  if(L<6)return {boards:[[3,4,3],[4,3,4],[2,3,2,3,2]],colors:3,need:6,goal:4,tall:[2,4],mix:2};
  if(L<7)return {boards:[[4,5,4],[3,4,3,4],[2,3,4,3,2],[3,2,3,2,3]],colors:3,need:7,goal:4,tall:[3,4],mix:2};
  if(L<8)return {boards:[[4,5,4],[4,3,4,3],[2,3,4,3,2],[3,4,3,4,3]],colors:4,need:7,goal:4,tall:[3,4],mix:2};
  if(L<9)return {boards:[[4,5,4,5],[5,4,5,4],[3,4,3,4,3],[3,4,5,4,3]],colors:4,need:8,goal:4,tall:[3,5],mix:2};
  if(L<10)return {boards:[[4,5,4,5],[5,4,5,4],[3,4,5,4,3],[4,3,4,3,4]],colors:4,need:8,goal:5,tall:[3,5],mix:3};
  if(L<12)return {boards:[[4,5,4,5],[5,4,5,4],[3,4,5,4,3],[4,3,4,3,4]],colors:4,need:9,goal:5,tall:[3,5],mix:3};
  return {boards:[[4,5,4,5],[5,4,5,4],[3,4,5,4,3],[4,3,4,3,4]],colors:5,need:10,goal:5,tall:[3,5],mix:3};
}
const HEX_FLAT=.82; // 從斜上方看，六角形壓扁一點
// 每一格的位置（單位：六角形的半徑）和相鄰的格子
function hexCells(cols){
  const cells=[],w=Math.sqrt(3);
  cols.forEach((n,x)=>{for(let y=0;y<n;y++)cells.push({x:(x-(cols.length-1)/2)*1.5,y:(y-(n-1)/2)*w,near:[]})});
  cells.forEach((a,i)=>cells.forEach((b,j)=>{if(i!==j&&Math.hypot(a.x-b.x,a.y-b.y)<w+.01)a.near.push(j)}));
  return cells;
}
// 這個蜂巢在 W×H 裡可以畫多大：R（格子半徑）從大往小試，第一個放得下的就是；ts：在托盤上縮小多少
function hexFit(cols,goal,W,H){
  const land=W>H*1.2,bw=(cols.length-1)*1.5+2.4,half=Math.max(...hexCells(cols).map(c=>c.y))*HEX_FLAT+.83;
  let R=96,ts=1;
  if(land){
    const pc=goal>3?2:1,pot=Math.min((H-20)/Math.ceil(goal/pc)-12,130)/1.8,pw=(pot*1.16+6)*pc+14;
    for(;R>18;R--){ts=Math.min(1,(H-34)/3/1.95/R);if(R*(half*2+.75)+8<=H&&pw+R*bw+R*ts*2+60<=W)break}
    return {land,bw,half,pot,pw,R,ts};
  }
  // 上面多留一點給疊高的片
  const ph=Math.min(H*.2,(W-30)/goal/1.1*1.8+18,210),top=ph+10;let th=0;
  for(;R>18;R--){ts=Math.min(1,(W-52)/3/(R*1.96));th=R*ts*2.1+24;if(R*bw<=W&&top+R*(half*2+.65)+12+th+6<=H)break}
  return {land,bw,half,pot:(ph-18)/1.8,ph,top,th,R,ts};
}
/* ---------- 規則（純函式）：board[i]＝由下往上的顏色，空格是 [] ---------- */
const hexTop=p=>p[p.length-1];
function hexRun(p){let n=0;while(n<p.length&&p[p.length-1-n]===hexTop(p))n++;return n}
const hexPure=p=>p.length>0&&hexRun(p)===p.length;
function hexRuns(p){let n=0;for(let i=0;i<p.length;i++)if(!i||p[i]!==p[i-1])n++;return n}
// 下一次翻飛：從 from 把最上面同色的 n 片翻到 to；沒有可以翻的回傳 null
// 盡量翻到「整疊都同色」的那一邊：下面別的顏色會露出來，常常可以再接著翻
function hexNext(board,cells){
  let best=null,bestScore=-1;
  board.forEach((p,i)=>{
    if(!p.length)return;
    for(const j of cells[i].near){
      const q=board[j];
      if(!q.length||hexTop(q)!==hexTop(p))continue;
      const around=cells[j].near.filter(k=>board[k].length&&hexTop(board[k])===hexTop(q)).length;
      const score=(hexPure(q)?100:0)+(hexPure(p)?0:40)+around*8+hexRun(q);
      if(score>bestScore){bestScore=score;best={from:i,to:j,n:hexRun(p),c:hexTop(p)}}
    }
  });
  return best;
}
function hexFlip(board,m){
  const out=board.slice();
  out[m.from]=board[m.from].slice(0,board[m.from].length-m.n);
  out[m.to]=board[m.to].concat(Array(m.n).fill(m.c));
  return out;
}
// 疊得夠高的那一格（沒有是 -1）
function hexRipe(board,need){return board.findIndex(p=>p.length&&hexRun(p)>=need)}
// 放一疊下去，一直翻到停：回傳最後的盤面和開了幾朵花
function hexPlay(board,cells,need,cell,pile){
  let b=board.slice(),cleared=0;b[cell]=pile.slice();
  for(;;){
    const m=hexNext(b,cells);
    if(m){b=hexFlip(b,m);continue}
    const k=hexRipe(b,need);
    if(k<0)return {board:b,cleared};
    b=b.slice();b[k]=b[k].slice(0,b[k].length-hexRun(b[k]));cleared++;
  }
}
// 盤面好不好：空格多、每疊顏色少、同色的疊得高
function hexWorth(board){
  let v=0,empty=0;
  for(const p of board){
    if(!p.length){empty++;continue}
    v+=hexRun(p)**1.6-14*(hexRuns(p)-1);
  }
  return v+empty*12-(empty<2?120:0);
}
// 最好的放法（想兩步）：{pile,cell}；only 指定只能用哪一疊
function hexBest(board,cells,need,tray,only=-1){
  const tries=(b,list)=>{
    const out=[];
    list.forEach((p,i)=>{if(p)b.forEach((q,cell)=>{
      if(q.length)return;
      const r=hexPlay(b,cells,need,cell,p);
      // 沒有開花時，放在空曠的旁邊比較好（留著以後接）
      out.push({pile:i,cell,board:r.board,v:r.cleared*400+hexWorth(r.board)+cells[cell].near.length*.5});
    })});
    return out.sort((a,b)=>b.v-a.v);
  };
  const first=tries(board,tray.map((p,i)=>only<0||i===only?p:null));
  if(!first.length)return null;
  let best=first[0],bestV=-Infinity;
  for(const m of first.slice(0,8)){
    const rest=tray.map((p,i)=>i===m.pile?null:p),next=tries(m.board,rest)[0];
    const v=m.v+(next?next.v:hexWorth(m.board));
    if(v>bestV){bestV=v;best=m}
  }
  return {pile:best.pile,cell:best.cell};
}
// 只點空格的小孩：托盤上哪一疊放這一格最好（-1＝托盤是空的）
function hexFor(board,cells,need,tray,cell){
  let best=-1,top=-Infinity;
  tray.forEach((p,i)=>{
    if(!p)return;
    const r=hexPlay(board,cells,need,cell,p),v=r.cleared*400+hexWorth(r.board);
    if(v>top){top=v;best=i}
  });
  return best;
}
// 發三疊：一半以上的機會用盤面上看得到的顏色，才容易配成
function hexDeal(board,lv,rand=Math.random){
  const tops=board.filter(p=>p.length).map(hexTop),any=n=>Math.floor(rand()*n);
  return [0,1,2].map(()=>{
    const size=lv.tall[0]+any(lv.tall[1]-lv.tall[0]+1),runs=Math.min(size,1+any(lv.mix)),pile=[];
    for(let r=0;r<runs;r++){
      const n=r===runs-1?size-pile.length:Math.max(1,Math.floor((size-pile.length)/(runs-r)));
      let c;
      do{c=r===runs-1&&tops.length&&rand()<.6?tops[any(tops.length)]:any(lv.colors)}while(pile.length&&c===hexTop(pile)&&lv.colors>1);
      for(let i=0;i<n;i++)pile.push(c);
    }
    return pile;
  });
}
// 魔法棒要變走哪一疊：顏色最雜的、最高的
function hexWand(board){
  let best=-1,score=-1;
  board.forEach((p,i)=>{const s=p.length?hexRuns(p)*100+p.length:-1;if(s>score){score=s;best=i}});
  return best;
}
/* ---------- 美術 ---------- */
const HEX_MARKS={
  heart:'M0 7C-9 1-10-5-6-8c3-2 5 0 6 2 1-2 3-4 6-2 4 3 3 9-6 15z',
  star:'M0-10l3 6.500 7 .8-5.200 4.700 1.500 7L0 5.500-6.300 9l1.500-7L-10-2.700l7-.8z',
  leaf:'M-8 8C-10-3-2-9 9-9c1 11-5 18-15 16zM-8 8L3-3',
  drop:'M0-10C5-3 8 0 8 3.500A8 8 0 0 1-8 3.500C-8 0-5-3 0-10z',
  moon:'M4-9.500A9.500 9.500 0 1 0 9 4.500 8 8 0 0 1 4-9.500z',
  paw:'M0 0c4 0 7 4 6 7-1 2-4 1-6 1s-5 1-6-1c-1-3 2-7 6-7zM-9-3a2.400 3 0 1 0 4.800 0a2.400 3 0 1 0-4.800 0zM4.200-3a2.400 3 0 1 0 4.800 0a2.400 3 0 1 0-4.800 0zM-5-7.500a2.300 3 0 1 0 4.600 0a2.300 3 0 1 0-4.600 0zM.4-7.500a2.300 3 0 1 0 4.600 0a2.300 3 0 1 0-4.600 0z'
};
// 圓角六角形（平的邊在上下）
function hexOutline(x,cx,cy,r,round=r*.2){
  const p=[];for(let i=0;i<6;i++){const a=Math.PI/3*i;p.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r*HEX_FLAT])}
  x.beginPath();
  x.moveTo((p[5][0]+p[0][0])/2,(p[5][1]+p[0][1])/2);
  for(let i=0;i<6;i++){const q=p[(i+1)%6];x.arcTo(p[i][0],p[i][1],(p[i][0]+q[0])/2,(p[i][1]+q[1])/2,round);x.lineTo((p[i][0]+q[0])/2,(p[i][1]+q[1])/2)}
  x.closePath();
}
// 一片六角片：上面亮、側面深，中間一個圖案
function hexTile(t,R){
  const r=R*.9,T=R*.17,pad=4,w=r*2+pad*2,h=r*2*Math.sin(Math.PI/3)*HEX_FLAT+T+pad*2,k=Math.min(3,devicePixelRatio||1);
  const cv=document.createElement('canvas');cv.width=Math.ceil(w*k);cv.height=Math.ceil(h*k);
  const x=cv.getContext('2d'),cx=w/2,cy=(h-T)/2,line=Math.max(2,R*.05);
  x.setTransform(k,0,0,k,0,0);x.lineJoin='round';x.lineWidth=line;x.strokeStyle='#2F3A68';
  for(let i=Math.ceil(T);i>=0;i--){hexOutline(x,cx,cy+i,r);x.stroke()}
  x.fillStyle=t.d;for(let i=Math.ceil(T);i>=1;i--){hexOutline(x,cx,cy+i,r);x.fill()}
  const g=x.createLinearGradient(0,cy-r,0,cy+r);g.addColorStop(.1,t.l);g.addColorStop(.5,t.c);g.addColorStop(1,t.c);
  hexOutline(x,cx,cy,r);x.fillStyle=g;x.fill();
  hexOutline(x,cx,cy+line*.2,r*.86);x.strokeStyle='rgba(255,255,255,.6)';x.lineWidth=line*.9;x.stroke();
  x.save();x.translate(cx,cy);x.scale(R*.031,R*.031*(HEX_FLAT+.08));
  const m=new Path2D(HEX_MARKS[t.k]);
  x.translate(0,1.4);x.fillStyle=t.d;x.globalAlpha=.55;x.fill(m);x.translate(0,-1.4);x.globalAlpha=1;x.fillStyle='#FFFDF7';x.fill(m);
  if(t.k==='leaf'){x.strokeStyle=t.d;x.lineWidth=1.6;x.lineCap='round';x.stroke(new Path2D('M-8 8L2-2'))}
  x.restore();
  return {cv,w,h,cx,cy,T};
}
// 花盆：先是小芽，開花時花朵彈出來（顏色跟疊好的那一疊一樣）
function hexPot(){
  let petals='';for(let i=0;i<6;i++)petals+=`<circle cx="${(50+Math.sin(i*Math.PI/3)*15).toFixed(1)}" cy="${(34-Math.cos(i*Math.PI/3)*15).toFixed(1)}" r="11.500"/>`;
  return `<svg viewBox="16 2 68 122" aria-hidden="true"><g stroke="#2F3A68" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
<path d="M50 88V48" stroke="#2F3A68" stroke-width="11"/><path d="M50 88V48" stroke="#6CC96B" stroke-width="5"/><path d="M50 72c-14 2-22-5-23-14 12-2 21 3 23 14zM50 76c13 1 20-6 21-14-11-2-19 4-21 14z" fill="#8ADD8B"/>
<g class="hex-bud"><path d="M50 30c9 6 11 14 8 21-4 5-12 5-16 0-3-7-1-15 8-21z" fill="#FFF1F6"/><path d="M42 51c-1-8 3-9 8-3 5-6 9-5 8 3-4 5-12 5-16 0z" fill="#8ADD8B"/></g>
<g class="hex-bloom"><g fill="var(--c)">${petals}</g><circle cx="50" cy="34" r="13" fill="#FFE9A0"/><g stroke-width="3.400"><path d="M45.500 32v1M54.500 32v1"/><path d="M46 38c2 3 6 3 8 0" fill="none"/></g></g>
<path d="M27 92h46l-5 28c0 2-2 4-4 4H36c-2 0-4-2-4-4z" fill="#FF9EC0"/><path d="M22 82h56v13H22z" fill="#FFC1D7"/></g></svg>`;
}
const HEX_STICK='<svg viewBox="0 0 80 80" width="100%" height="100%"><g stroke="#2F3A68" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M34 46L14 72" stroke-width="13"/><path d="M34 46L14 72" stroke="#FF9EC0" stroke-width="6"/><path d="M46 6l8 15 17 2-12 12 3 17-16-8-15 8 3-17-13-12 17-2z" fill="#FFD75E"/></g><path d="M42 18l-4 7" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>';
const HEX_SAY={bloom:'開花了！',wand:'小貓幫你變魔法！'};
GAMES.hex=function(stage,L,done){
  const lv=hexLevel(L),g=gen,sizes=lv.boards.map(b=>hexFit(b,lv.goal,stage.clientWidth-24,stage.clientHeight-22).R);
  // 這支手機上格子夠大的蜂巢裡挑一個
  const cols=pick(lv.boards.filter((_,i)=>sizes[i]>=Math.max(...sizes)*.92),1)[0],cells=hexCells(cols);
  const root=div('g-hex'),pots=div('hex-pots'),trayBox=div('hex-tray'),view=div('hex-view'),plate=document.createElement('canvas');
  plate.className='hex-plate';
  const tints=pick(HEX_TINTS,lv.colors),valid=()=>g===gen&&root.isConnected;
  const tween=(ms,fn,ease='out')=>new Promise(ok=>FX.tween(ms,fn,{ease,then:ok}));
  const mix=(a,b,k)=>a+(b-a)*k;
  const potEls=Array.from({length:lv.goal},()=>{const p=div('hex-pot');p.innerHTML=hexPot();pots.append(p);return p});
  const slots=[0,1,2].map(()=>{const s=div('hex-slot');s.dataset.tap='';trayBox.append(s);return s});
  root.append(pots,trayBox,plate,view);stage.append(root);
  const cvs=FX.canvas(view,'hex-canvas'),ctx=cvs.ctx,OX=12,OY=70;
  // board 是規則用的盤面；vis 是畫面上看到的（動畫進行中會不一樣）
  let board=cells.map(()=>[]),R=0,ts=1,tiles=null,homes=[]; // R：格子半徑；ts：在托盤上縮小多少；homes：三疊在托盤上的位置
  const vis=cells.map(()=>[]),claimed=new Set(),flying=[],pops=[];
  const pos=cells.map(()=>[0,0]),bump=cells.map(()=>({s:0,v:0,x:0,vx:0}));
  let tray=[null,null,null],held=null,picked=-1,hot=-1,cleared=0,combo=0,running=false,finished=false,ready=false,dealing=false;
  const client=(x,y)=>{const r=root.getBoundingClientRect();return [r.left+x,r.top+y]};
  /* ---------- 版面 ---------- */
  function layout(){
    const W=root.clientWidth,H=root.clientHeight;if(!W||!H)return;
    const f=hexFit(cols,lv.goal,W,H),{land,bw,half,pot}=f;let x,y;({R,ts}=f);
    if(land){
      const {pw}=f;
      const tw=R*ts*2+28,th=Math.min(H-4,R*ts*6+40),sp=(W-pw-tw-R*bw)/4;
      pots.style.cssText=`left:${sp}px;top:2px;width:${pw}px;height:${H-7}px;--pot:${pot}px`;
      trayBox.style.cssText=`left:${W-tw-sp}px;top:${(H-th)/2}px;width:${tw}px;height:${th}px;grid-template-rows:repeat(3,1fr)`;
      x=(pw+W-tw)/2;y=(H+R*.35)/2;
    }else{
      const {ph,top,th}=f;
      const tw=Math.min(W,Math.max(R*ts*6.2+48,lv.goal*pot*1.15+24)),free=H-top-th-6-R*(half*2+.65)-12;
      pots.style.cssText=`left:${(W-tw)/2}px;top:${free*.15}px;width:${tw}px;height:${ph}px;--pot:${pot}px`;
      trayBox.style.cssText=`left:${(W-tw)/2}px;top:${H-th-5-free*.15}px;width:${tw}px;height:${th}px;grid-template-columns:repeat(3,1fr)`;
      x=W/2;y=top+free*.5+R*(half+.45);
    }
    cells.forEach((c,i)=>{pos[i]=[x+c.x*R,y+c.y*R*HEX_FLAT]});
    tiles=tints.map(t=>hexTile(t,R));paintPlate(W,H+12);
    const o=root.getBoundingClientRect();
    homes=slots.map(s=>{const r=s.getBoundingClientRect();return [r.left-o.left+r.width/2,r.bottom-o.top-R*ts*.86-Math.max(5,(r.height-R*ts*2.2)*.4)]});
    tray.forEach((p,i)=>{if(p&&p!==held?.p)[p.x,p.y]=homes[i]});
    cvs.fit();stale=2;
  }
  // 蜂巢底板：換大小才重畫，平常完全不用動
  function paintPlate(W,H){
    const k=Math.min(3,devicePixelRatio||1);plate.width=Math.ceil(W*k);plate.height=Math.ceil(H*k);plate.style.width=W+'px';plate.style.height=H+'px';
    const x=plate.getContext('2d'),T=R*.2;x.setTransform(k,0,0,k,0,0);x.lineJoin='round';
    const all=(r,dy,fill)=>{x.fillStyle=fill;pos.forEach(([a,b])=>{hexOutline(x,a,b+dy,r,r*.24);x.fill()})};
    x.globalAlpha=.16;all(R*1.2,T+8,'#2F3A68');x.globalAlpha=1;
    for(let i=0;i<=T;i+=1)all(R*1.17+3,i,'#2F3A68');
    for(let i=0;i<=T;i+=1)all(R*1.17,i,'#D9933F');
    all(R*1.17,0,'#FFCF7D');all(R*1.11,-1,'#FFDB98');
    pos.forEach(([a,b])=>{
      hexOutline(x,a,b,R*.94);x.fillStyle='#D99A4B';x.fill();
      hexOutline(x,a,b+R*.07,R*.9);x.fillStyle='#FFF3D6';x.fill();
      x.save();hexOutline(x,a,b,R*.94);x.clip();hexOutline(x,a,b-R*.02,R*.96);x.lineWidth=R*.09;x.strokeStyle='rgba(176,106,32,.45)';x.stroke();x.restore();
    });
  }
  /* ---------- 畫 ---------- */
  const stepOf=n=>tiles[0].T*Math.min(1,7/Math.max(1,n));
  function tile(c,x,y,sx=1,sy=1,a=1){
    const t=tiles[c];
    if(sx===1&&sy===1&&a===1){ctx.drawImage(t.cv,x-t.cx,y-t.cy,t.w,t.h);return}
    ctx.save();ctx.globalAlpha=a;ctx.translate(x,y);ctx.scale(sx,sy);ctx.drawImage(t.cv,-t.cx,-t.cy,t.w,t.h);ctx.restore();
  }
  function shade(x,y,k=.18,s=1){ctx.globalAlpha=k;ctx.fillStyle='#7A4A12';hexOutline(ctx,x,y+tiles[0].T*1.2*s,R*.9*s);ctx.fill();ctx.globalAlpha=1}
  function pileAt(list,x,y,b){
    const st=stepOf(list.length),sx=1+b.s*.5,sy=1-b.s;
    list.forEach((c,i)=>tile(c,x+b.x*(i+1)*.35,y-i*st*sy,sx,sy));
  }
  function glowHex(x,y,k,col,s=1){hexOutline(ctx,x,y,R*.9*s);ctx.globalAlpha=k;ctx.lineWidth=R*.12;ctx.strokeStyle=col;ctx.stroke();ctx.globalAlpha=1}
  function draw(t){
    ctx.clearRect(0,0,cvs.w,cvs.h);ctx.save();ctx.translate(OX,OY);
    // 可以放的格子輕輕亮；手指上的那一格大大地亮
    const active=held?.moved?held.p:picked>=0?tray[picked]:null;
    if(active)cells.forEach((_,i)=>{
      if(!free(i))return;
      hexOutline(ctx,pos[i][0],pos[i][1]+R*.07,R*.86);ctx.globalAlpha=i===hot?.95:.35+.2*Math.sin(t*5+i);ctx.fillStyle=i===hot?tints[hexTop(active.list)].l:'#FFFFFF';ctx.fill();ctx.globalAlpha=1;
      if(i===hot)glowHex(pos[i][0],pos[i][1]+R*.05,1,tints[hexTop(active.list)].c);
    });
    const order=cells.map((_,i)=>i).sort((a,b)=>pos[a][1]-pos[b][1]);
    for(const i of order){
      const [x,y]=pos[i],list=vis[i];if(!list.length)continue;
      shade(x,y);pileAt(list,x,y,bump[i]);
      // 放下去會一起翻的鄰居也亮起來
      if(active&&hot>=0&&cells[hot].near.includes(i)&&hexTop(list)===hexTop(active.list))glowHex(x,y-(list.length-1)*stepOf(list.length),.75+.25*Math.sin(t*9),'#FFFFFF');
    }
    for(const p of pops)tile(p.c,p.x,p.y,p.s,p.s,p.a);
    flying.slice().sort((a,b)=>a.lift-b.lift).forEach(f=>{
      ctx.save();ctx.translate(f.x,f.y);ctx.rotate(f.ang);ctx.scale(Math.max(.14,Math.abs(Math.cos(Math.PI*f.k))),1);ctx.rotate(-f.ang);tile(f.c,0,0);ctx.restore();
    });
    tray.forEach((p,i)=>{if(p&&p!==held?.p&&!p.drop)drawPile(p,i,t)});
    tray.forEach((p,i)=>{if(p&&(p===held?.p||p.drop))drawPile(p,i,t)});
    ctx.restore();
  }
  function drawPile(p,i,t){
    const up=p===held?.p,hop=picked===i?R*.16+Math.sin(t*7)*R*.04:0,st=stepOf(p.list.length)*p.sc;
    if(!p.drop)shade(p.x,p.y+(up?R*.55:R*.03),up?.14:.2,p.sc*(up?.9:1));
    p.list.forEach((c,q)=>tile(c,p.x+(p.lag[q]||0),p.y-q*st-hop,p.sc,p.sc));
    if(picked===i)glowHex(p.x,p.y-(p.list.length-1)*st-hop,.6+.3*Math.sin(t*7),'#FFFFFF',p.sc);
  }
  /* ---------- 物理 ---------- */
  // 回傳還有沒有東西在動（都停了就不用重畫，省電）
  function move(dt){
    let busy=!!held||picked>=0||flying.length>0||pops.length>0;
    tray.forEach((p,i)=>{
      if(!p)return;
      if(p.drop){busy=true;return}
      const up=p===held?.p,[tx,ty]=up?held.at:homes[i],k=up?620:300,c=up?42:20;
      p.vx+=(k*(tx-p.x)-c*p.vx)*dt;p.vy+=(k*(ty-p.y)-c*p.vy)*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;
      p.vs+=(340*((up?1:ts)-p.sc)-20*p.vs)*dt;p.sc+=p.vs*dt;
      // 越上面的片越慢跟上，像果凍一樣晃
      p.list.forEach((_,q)=>{p.lag[q]=mix(p.lag[q]||0,Math.max(-.13*R,Math.min(.13*R,-p.vx*.0075))*q,Math.min(1,dt*(16-q)))});
      if(Math.abs(p.vx)+Math.abs(p.vy)+Math.abs(p.vs)*50>1.5||Math.hypot(tx-p.x,ty-p.y)>.3)busy=true;
    });
    for(const b of bump){
      b.v+=(-420*b.s-17*b.v)*dt;b.s+=b.v*dt;b.vx+=(-260*b.x-9*b.vx)*dt;b.x+=b.vx*dt;
      if(Math.abs(b.v)>.01||Math.abs(b.vx)>1)busy=true;
    }
    return busy;
  }
  // 沒人碰的時候，托盤上的片輪流跳一下：「拿我、拿我」
  let wake=0,nextHop=2,hopper=0,stale=2;
  function frame(dt,t){
    if(!R)return;
    wake+=dt;
    if(held||running)nextHop=wake+2;
    else if(wake>nextHop){nextHop=wake+1.1;const p=tray[hopper++%3];if(p&&!p.drop){p.vy-=R*4.5;p.vs-=.9}}
    if(move(dt))stale=2;
    if(stale-->0)draw(t);
  }
  const free=i=>!board[i].length&&!vis[i].length&&!claimed.has(i);
  /* ---------- 規則動畫 ---------- */
  // 一片一片翻過去
  async function flip(m){
    const a=pos[m.from],b=pos[m.to],ang=Math.atan2(b[1]-a[1],b[0]-a[0]);
    board=hexFlip(board,m);
    const jobs=[];
    for(let q=0;q<m.n;q++){
      const c=m.c;
      jobs.push(FX.wait(q*62).then(()=>{
        const src=vis[m.from],y0=pos[m.from][1]-(src.length-1)*stepOf(src.length);src.pop();
        const f={c,x:a[0],y:y0,k:0,ang,lift:q};flying.push(f);
        sfx.note(Math.min(11,combo+q),.13);sfx.slide();if(q%2===0)buzz(8);
        const y1=b[1]-(vis[m.to].length+flying.filter(o=>o.to===m.to).length)*stepOf(vis[m.to].length+1);
        f.to=m.to;
        return tween(230,k=>{f.k=k;f.x=mix(a[0],b[0],k);f.y=mix(y0,y1,k)-Math.sin(Math.PI*k)*R*.85},'inOut').then(()=>{
          flying.splice(flying.indexOf(f),1);vis[m.to].push(c);bump[m.to].v+=1.5;
        });
      }));
    }
    await Promise.all(jobs);
    combo++;sfx.thud();bump[m.to].v+=2;
    FX.ring(client(b[0],b[1]-vis[m.to].length*stepOf(vis[m.to].length)),{color:tints[m.c].l,r:R*1.1,w:6,life:.35});
    await FX.wait(70);
  }
  // 整疊由上往下啵啵啵
  async function popPile(k,n){
    const [x,y]=pos[k];
    for(let q=0;q<n&&vis[k].length;q++){
      const list=vis[k],st=stepOf(list.length),c=list.pop(),p={c,x,y:y-list.length*st,s:1,a:1};
      pops.push(p);sfx.bubble();sfx.note(Math.min(11,q+2),.12);buzz(10);
      FX.burst(client(x,p.y),{n:5,shape:'dot',colors:[tints[c].c,tints[c].l,'#fff'],speed:190,size:5,life:.5});
      tween(190,v=>{p.s=1+v*.45;p.a=1-v;p.y-=R*.02}).then(()=>pops.splice(pops.indexOf(p),1));
      bump[k].v+=.8;
      await FX.wait(Math.max(38,74-q*4));
    }
  }
  // 疊夠高了：開一朵同色的花，蜜蜂把花粉送過去
  async function ripe(k){
    const n=hexRun(board[k]),c=hexTop(board[k]),[x,y]=pos[k],top=client(x,y-vis[k].length*stepOf(vis[k].length));
    board=board.slice();board[k]=board[k].slice(0,board[k].length-n);
    FX.ring(top,{color:'#fff',r:R*1.6,w:10});FX.ring(top,{color:tints[c].c,r:R*2.1,w:8,life:.6});
    sfx.chime(Math.min(5,combo));buzz(30);bump[k].v-=3;
    await FX.wait(150);
    await popPile(k,n);
    FX.burst(client(x,y),{n:14,shape:'star',colors:[tints[c].c,tints[c].l,'#FFE27A'],speed:280});
    const pot=potEls[cleared];cleared++;combo++;
    if(pot)FX.fly(art('bee'),client(x,y),pot,{size:Math.max(34,R*.9),ms:720,arc:70,then:()=>bloom(pot,c)});
    await FX.wait(120);
  }
  function bloom(pot,c){
    pot.style.setProperty('--c',tints[c].c);pot.classList.add('bloomed');
    FX.squash(pot);sfx.sparkle();buzz(20);
    FX.burst(pot,{n:12,shape:'heart',colors:[tints[c].c,tints[c].l,'#FFE27A'],speed:190,size:6,g:200});
    if(potEls.some(p=>!p.classList.contains('bloomed')))say(HEX_SAY.bloom);
    else finale();
  }
  async function wand(){
    const k=hexWand(board);if(k<0)return;
    const helper=div('hex-helper');helper.innerHTML=art('ruby_cheer');root.append(helper);
    say(HEX_SAY.wand);sfx.chime(3);
    await FX.wait(560);
    await new Promise(ok=>FX.fly(HEX_STICK,helper,client(pos[k][0]+R*.3,pos[k][1]-R*.7),{size:R*1.5,ms:560,arc:60,spin:-20,then:ok}));
    sfx.sparkle();FX.burst(client(...pos[k]),{n:18,shape:'star',speed:300});
    const n=board[k].length;board=board.slice();board[k]=[];
    await popPile(k,n);
    FX.after(500,()=>helper.remove());
  }
  // 一步一步翻到停；中間小孩又放了一疊也會自動接著算
  async function run(){
    if(running)return;running=true;
    while(cleared<lv.goal){
      const m=hexNext(board,cells);
      if(m){await flip(m);continue}
      const k=hexRipe(board,lv.need);
      if(k>=0){await ripe(k);continue}
      if(!claimed.size&&board.filter(p=>!p.length).length<=1){await wand();continue}
      break;
    }
    running=false;combo=0;
    if(cleared<lv.goal&&!dealing&&tray.every(p=>!p))deal();
  }
  function finale(){
    if(finished)return;finished=true;held=null;picked=-1;
    sfx.chime(5);
    potEls.forEach((p,i)=>FX.after(i*120,()=>{p.classList.add('dance');sfx.note(4+i);FX.burst(p,{n:8,shape:'star',speed:220})}));
    // 剩下的片也一起啵掉
    const left=cells.map((_,i)=>i).filter(i=>vis[i].length).sort((a,b)=>pos[b][1]-pos[a][1]);
    left.forEach((i,q)=>FX.after(150+q*90,()=>popPile(i,vis[i].length)));
    tray.forEach((p,i)=>{if(p)FX.after(200+i*90,()=>{FX.burst(slots[i],{n:8,shape:'dot',colors:p.list.map(c=>tints[c].c)});tray[i]=null;stale=2;sfx.bubble()})});
    FX.after(1250,done);
  }
  /* ---------- 發牌、放下 ---------- */
  function deal(){
    const list=hexDeal(board,lv);
    ready=false;dealing=true;
    list.forEach((l,i)=>FX.after(i*110,()=>{
      const [x,y]=homes[i];tray[i]={list:l,x,y:y+R*.9,vx:0,vy:-R*7,lag:[],sc:.2,vs:0,drop:false};
      sfx.note(i*2);if(i===2){ready=true;dealing=false}
    }));
  }
  function target(x,y){
    let best=-1,d=R*1.05;
    cells.forEach((_,i)=>{if(!free(i))return;const q=Math.hypot(pos[i][0]-x,(pos[i][1]-y)/HEX_FLAT);if(q<d){d=q;best=i}});
    return best;
  }
  async function drop(i,cell){
    const p=tray[i],[x,y]=pos[cell],s=[p.x,p.y,p.sc];
    claimed.add(cell);p.drop=true;picked=-1;hot=-1;
    const far=Math.hypot(x-s[0],y-s[1])>R*1.6;
    if(far)sfx.whoosh();
    await tween(far?300:130,k=>{p.x=mix(s[0],x,k);p.y=mix(s[1],y,k)-(far?Math.sin(Math.PI*k)*R:0);p.sc=mix(s[2],1,k);p.list.forEach((_,q)=>{p.lag[q]*=1-k})},far?'inOut':'in');
    tray[i]=null;
    // 剛好過關了：跟大家一起啵掉
    if(finished){FX.burst(client(x,y),{n:8,shape:'dot',colors:p.list.map(c=>tints[c].c)});sfx.bubble();return}
    vis[cell].push(...p.list);
    board=board.slice();board[cell]=p.list.slice();claimed.delete(cell);
    bump[cell].v+=5;cells[cell].near.forEach(n=>{bump[n].v+=1.2});
    sfx.thud();buzz(22);
    FX.ring(client(x,y),{color:'#fff',r:R*1.3,w:7,life:.35});
    FX.burst(client(x,y+R*.3),{n:7,shape:'dot',colors:['#FFFFFF','#FFE3B0'],speed:210,size:3,g:300,up:40,life:.4});
    await FX.wait(110);
    run();
  }
  /* ---------- 觸控 ---------- */
  const at=e=>{const r=root.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
  const slotAt=(x,y)=>{const o=root.getBoundingClientRect();return slots.findIndex(s=>{const r=s.getBoundingClientRect();return x>r.left-o.left-4&&x<r.right-o.left+4&&y>r.top-o.top-14&&y<r.bottom-o.top+20})};
  const cellAt=(x,y)=>{let best=-1,d=R;pos.forEach((p,i)=>{const q=Math.hypot(p[0]-x,(p[1]-y)/HEX_FLAT);if(q<d){d=q;best=i}});return best};
  root.addEventListener('pointerdown',e=>{
    e.preventDefault();
    if(finished||!valid()||!R)return;
    const [x,y]=at(e),i=slotAt(x,y);
    if(i>=0&&tray[i]&&!tray[i].drop){
      if(held)return;
      try{root.setPointerCapture(e.pointerId)}catch(_){}
      held={id:e.pointerId,i,p:tray[i],x0:x,y0:y,moved:false,at:[tray[i].x,tray[i].y-R*.22],was:picked===i};
      picked=-1;sfx.pop();buzz(12);tray[i].vy-=R*4;
      return;
    }
    const c=cellAt(x,y);
    if(c>=0&&picked>=0&&free(c)){drop(picked,c);return}
    // 還沒拿就點空格（普通難度）：最適合的那一疊自己跳過去
    if(c>=0&&diff===1&&!held&&free(c)&&ready&&!running&&!claimed.size){
      const i=hexFor(board,cells,lv.need,tray.map(p=>p&&!p.drop?p.list:null),c);
      if(i>=0){sfx.pop();buzz(12);drop(i,c);return}
    }
    if(c>=0){
      // 摸摸盤面也有反應：片片抖一抖
      bump[c].v+=3;bump[c].vx+=R*(Math.random()<.5?-3:3);
      const l=vis[c];if(l.length)sfx.note(hexTop(l)+3,.12);else sfx.drip();
      FX.ring([e.clientX,e.clientY],{color:l.length?tints[hexTop(l)].l:'#FFE3B0',r:R*.9,w:5,life:.35});buzz(8);return;
    }
    const pot=e.target.closest?.('.hex-pot');
    if(pot){FX.wobble(pot,9);sfx.note(Math.random()*6|0);FX.burst(pot,{n:4,shape:'dot',colors:['#8ADD8B','#C9F5C6'],speed:110,size:4});return}
    sfx.drip();FX.burst([e.clientX,e.clientY],{n:4,shape:'star',colors:['#FFD75E','#FFC9DC','#C4E6FF'],speed:110,size:5,life:.5});
  });
  root.addEventListener('pointermove',e=>{
    if(!held||e.pointerId!==held.id)return;
    const [x,y]=at(e);
    if(!held.moved){if(Math.hypot(x-held.x0,y-held.y0)<TAP_SLOP)return;held.moved=true;sfx.slide()}
    held.at=[x,y-R*.6];
    const h=target(x,y-R*.24);
    if(h!==hot){hot=h;if(h>=0){sfx.click();buzz(6)}}
  });
  const up=e=>{
    if(!held||e.pointerId!==held.id)return;
    const h=held,[x,y]=at(e);held=null;hot=-1;
    if(finished||!h.p||tray[h.i]!==h.p)return;
    if(e.type==='pointerup'&&h.moved){
      const c=target(x,y-R*.24);
      if(c>=0){drop(h.i,c);return}
      sfx.slide();return;
    }
    if(e.type==='pointerup'&&!h.was){picked=h.i;if(diff===1)hintNow(slots[h.i])}
  };
  root.addEventListener('pointerup',up);root.addEventListener('pointercancel',up);
  FX.loop(frame);
  FX.after(250,deal);
  // 提示：同一個盤面算一次就好
  let cacheKey='',cache=null;
  idleHint(prefer=>{
    if(finished||running||claimed.size||held?.moved||!ready||cleared>=lv.goal||!valid())return;
    const only=prefer?slots.indexOf(prefer):-1,list=tray.map(p=>p&&p.list),key=JSON.stringify([board,list,only]);
    if(key!==cacheKey){cacheKey=key;cache=hexBest(board,cells,lv.need,list,only)}
    if(!cache||!tray[cache.pile])return;
    const m=cache;return {from:slots[m.pile],to:pointTarget(()=>client(pos[m.cell][0],pos[m.cell][1]))};
  });
  return layout;
};
GAMES.hex.lines=Object.values(HEX_SAY);
