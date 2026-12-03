import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
// 積木回家的純邏輯：關卡表不變簡單、每一題都有解、提示走得完、亂推以後還是走得完、滑動不會穿過別人
const ctx=vm.createContext({GAMES:{},Math});
vm.runInContext(readFileSync(new URL('../../js/games/jam.js',import.meta.url),'utf8'),ctx);
const {jamLevel,jamMake,jamReach,jamDoor,jamNext,jamSolve,jamSlide,jamTaken,jamFits,jamCorners,jamPath,GAMES}=ctx;
const [HUES,SHAPES]=['JAM_HUES','JAM_SHAPES'].map(n=>vm.runInContext(n,ctx));
assert.equal(typeof GAMES.jam,'function');assert.ok(Array.isArray(GAMES.jam.lines));
const rng=seed=>{let s=seed%2147483647||1;return ()=>((s=s*16807%2147483647)/2147483647)};
// 每種顏色的圖案都不一樣
assert.equal(new Set(HUES.map(h=>h.p)).size,HUES.length);assert.equal(new Set(HUES.map(h=>h.c)).size,HUES.length);
// 關卡表
let prev={short:0,long:0,n:0,hues:0,locked:0,moves:0};
for(let L=2;L<=20;L++){
  const v=jamLevel(L);
  for(const k of ['short','long','n','hues','locked','moves'])assert.ok(v[k]>=prev[k],`L${L} ${k} must not get easier`);
  assert.ok(v.hues<=HUES.length&&v.hues<=v.n);
  prev=v;
}
assert.equal(jamLevel(2).n,2);assert.equal(jamLevel(2).moves,2);assert.equal(jamLevel(2).locked,0);
// 外框：每個形狀都走得回起點，路徑沒有壞數字
for(const [k,cells] of Object.entries(SHAPES)){
  const n=jamCorners(cells).length;assert.equal(n,cells.length===3&&k[0]==='l'?6:4,k);
  assert.ok(!/NaN|undefined/.test(jamPath(cells,4,24)));
}
const exits=(m,pos,i)=>[...jamReach(m,pos,i).keys()].filter(p=>jamDoor(m,i,p%m.w,Math.floor(p/m.w)));
let puzzles=0,slow=0,worst=0,deepest=0;const extra={};
for(let L=2;L<=13;L++)for(let k=0;k<20;k++)for(const tall of [true,false]){
  const rand=rng(L*7919+k*131+(tall?1:2)),lv=jamLevel(L),t0=performance.now(),m=jamMake(lv,tall,rand);
  slow=Math.max(slow,performance.now()-t0);puzzles++;
  assert.equal(m.w,tall?lv.short:lv.long);assert.equal(m.blocks.length,lv.n);
  assert.equal(new Set(m.blocks.map(b=>b.hue)).size,lv.hues);assert.equal(m.doors.length,lv.hues,'one door per colour');
  // 沒有重疊、沒有一開始就在門口
  m.blocks.forEach((b,i)=>{assert.ok(jamFits(m,b,jamTaken(m,m.start,i),m.start[i]),'no overlap');assert.ok(!jamDoor(m,i,m.start[i]%m.w,Math.floor(m.start[i]/m.w)),'not home yet')});
  // 門之間不重疊、夠寬
  m.doors.forEach((d,i)=>{
    const flat=d.side==='t'||d.side==='b';assert.ok(d.at>=0&&d.at+d.len<=(flat?m.w:m.h));
    for(const b of m.blocks)if(b.hue===d.hue)assert.ok((flat?b.bw:b.bh)<=d.len,'door wide enough');
    m.doors.slice(0,i).forEach(o=>assert.ok(o.side!==d.side||o.at+o.len<=d.at||d.at+d.len<=o.at,'doors apart'));
  });
  // 提示照著走一定全部回家，而且每一步都走得到
  let pos=m.start.slice(),steps=0;const plan=jamSolve(m,1200);
  assert.ok(plan,'solvable');
  for(const v of plan){
    const from=jamReach(m,pos,v.i);assert.ok(from.has(v.path.at(-1)));
    for(let n=1;n<v.path.length;n++)assert.ok([1,m.w].includes(Math.abs(v.path[n]-v.path[n-1])),'one cell at a time');
    assert.equal(v.exit,!!jamDoor(m,v.i,v.path.at(-1)%m.w,Math.floor(v.path.at(-1)/m.w)));
    pos=pos.slice();pos[v.i]=v.exit?-1:v.path.at(-1);steps++;
  }
  assert.ok(pos.every(p=>p<0));
  (extra[L]??=[]).push(steps);
  if(L===2){assert.equal(steps,2);m.blocks.forEach((b,i)=>assert.ok(exits(m,m.start,i).length,'L2: everything can go straight home'))}
  assert.ok(steps>=lv.n);
  // 亂推 200 次（提示會跟著改），之後照提示還是走得完
  pos=m.start.slice();
  for(let n=0;n<200;n++){
    const alive=pos.map((p,i)=>i).filter(i=>pos[i]>=0);if(!alive.length)break;
    const i=alive[Math.floor(rand()*alive.length)],to=[...jamReach(m,pos,i).keys()].filter(p=>!jamDoor(m,i,p%m.w,Math.floor(p/m.w)));
    if(to.length)pos[i]=to[Math.floor(rand()*to.length)];
  }
  for(let n=0;pos.some(p=>p>=0);){
    const t1=performance.now(),moves=jamNext(m,pos,20000);worst=Math.max(worst,performance.now()-t1);
    assert.ok(moves,`L${L} still solvable after random moves`);deepest=Math.max(deepest,moves.length);
    for(const v of moves){pos[v.i]=v.exit?-1:v.path.at(-1);assert.ok(++n<80)}
  }
}
// 難度：平均步數越後面越多（每三關比一次）
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
for(const [a,b] of [[2,5],[5,8],[8,10],[10,12]])assert.ok(mean(extra[b])>=mean(extra[a]),`L${b} longer than L${a}`);
// 滑動：亂拖 400 次，每一次都不會跟別人重疊、不會跑出去，也不會跳超過直線能到的地方
for(let k=0;k<400;k++){
  const rand=rng(k+5),m=jamMake(jamLevel(5+k%8),true,rand),i=Math.floor(rand()*m.blocks.length),b=m.blocks[i],t=m.start;
  const hit=(x,y)=>{
    if(x<-.015||y<-.015||x+b.bw>m.w+.015||y+b.bh>m.h+.015)return -1;
    for(let j=0;j<m.blocks.length;j++)if(j!==i)for(const [ax,ay] of b.cells)for(const [cx,cy] of m.blocks[j].cells)if(Math.abs(x+ax-t[j]%m.w-cx)<.985&&Math.abs(y+ay-Math.floor(t[j]/m.w)-cy)<.985)return j;
    return -2;
  };
  const p={x:t[i]%m.w,y:Math.floor(t[i]/m.w)},reach=jamReach(m,t,i);
  for(let n=0;n<25;n++){
    jamSlide(hit,p,rand()*9-2,rand()*9-2);
    assert.equal(hit(p.x,p.y),-2,'never overlaps');
    assert.ok(reach.has(Math.round(p.y)*m.w+Math.round(p.x)),'never jumps through something');
  }
}
console.log(`Jam tests passed: ${puzzles} puzzles, average moves ${Object.entries(extra).map(([L,a])=>'L'+L+':'+mean(a).toFixed(1)).join(' ')}, slowest make ${slow.toFixed(0)}ms, slowest hint ${worst.toFixed(0)}ms, deepest hint ${deepest}.`);
