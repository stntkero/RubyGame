import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
// 泡泡連線的純邏輯：關卡表、連線規則、特殊泡泡、補泡泡、洗牌、提示一路玩到過關
const ctx=vm.createContext({GAMES:{},Math});
vm.runInContext(readFileSync(new URL('../../js/games/link.js',import.meta.url),'utf8'),ctx);
const {linkLevel,linkWide,linkNear,linkCan,linkReach,linkClear,linkPath,linkAny,linkFill,linkMake,linkShuffle,linkBest,GAMES}=ctx;
const plain=v=>JSON.parse(JSON.stringify(v));
assert.equal(typeof GAMES.link,'function');assert.ok(GAMES.link.lines.length);
let seed=7;const rand=()=>((seed=seed*16807%2147483647)/2147483647);
const mix=a=>a.map(v=>[rand(),v]).sort((x,y)=>x[0]-y[0]).map(v=>v[1]);

// 關卡：不會變簡單；L=2 是 4×5、三色；直的最多 6 欄（320 寬也有 44px），橫的最多 5 列
let prev={cells:0,kinds:0,total:0};
for(let L=2;L<=30;L++){
  const v=linkLevel(L),now={cells:v.w*v.h,kinds:v.kinds,total:v.goals*v.each};
  for(const k in now)assert.ok(now[k]>=prev[k],`L${L} ${k} must not get easier`);
  assert.ok(v.goals<=v.kinds&&v.kinds<=6&&v.w<=6&&v.h<=7);
  const wide=linkWide(v);assert.ok(wide.h<=5&&Math.abs(wide.w*wide.h-v.w*v.h)<=2);
  prev=now;
}
assert.deepEqual(plain(linkLevel(2)),{w:4,h:5,kinds:3,goals:2,each:8});

// 八個方向的鄰居
assert.equal(linkNear(4,5,0).length,3);assert.equal(linkNear(4,5,5).length,8);
for(let i=0;i<20;i++)for(const q of linkNear(4,5,i))assert.ok(linkNear(4,5,q).includes(i));

// 接線：同色、相鄰（含斜的）、不重複；特殊泡泡可以混；不同色不行
const G=[0,1,0, 1,0,10, 2,2,0];
assert.ok(linkCan(G,3,3,[0],4));assert.ok(!linkCan(G,3,3,[0],2),'not adjacent');assert.ok(!linkCan(G,3,3,[0],1),'other color');
assert.ok(!linkCan(G,3,3,[0,4],0),'no reuse');assert.ok(linkCan(G,3,3,[4],5),'special joins');assert.ok(linkCan(G,3,3,[4,5],8),'same color after special');
assert.ok(!linkCan(G,3,3,[7,5],2)||G[7]===G[2],'keeps the line color');
assert.ok(!linkCan([-2,0],2,1,[1],0)&&!linkCan([-1,0],2,1,[1],0),'empty cells cannot join');
assert.deepEqual(plain(linkReach(G,3,3,[0],2)),[4,2],'skips over one when the finger is fast');
assert.deepEqual(plain(linkReach(G,3,3,[0],6)),[]);

// 爆爆：炸八格；彩虹：吃掉同一色；連鎖
const want=[0,0,0,0,0,0];
const b=linkClear(G,3,3,[5],want).map(v=>v[0]).sort((x,y)=>x-y);
assert.deepEqual(plain(b),[1,2,4,5,7,8]);
const R=[11,1,0, 1,0,2, 2,2,0];
assert.deepEqual(plain(linkClear(R,3,3,[4,0],want).map(v=>v[0]).sort((x,y)=>x-y)),[0,2,4,8],'rainbow takes the line color');
assert.deepEqual(plain(linkClear(R,3,3,[0],[0,3,0,0,0,0]).map(v=>v[0]).sort((x,y)=>x-y)),[0,1,3],'rainbow alone takes what is still wanted');
const C=[10,0,0, 0,10,0, 0,0,11];
assert.equal(linkClear(C,3,3,[0],want).length,9,'chain reaction clears the board');

// 路：同色、相鄰、不重複
for(let t=0;t<200;t++){
  const w=4+t%3,h=5+t%3,g=Array.from({length:w*h},()=>Math.floor(rand()*4));
  for(let i=0;i<w*h;i+=3){
    const p=linkPath(g,w,h,i,6);assert.equal(new Set(p).size,p.length);assert.ok(p.length<=6);
    for(let k=1;k<p.length;k++){assert.ok(linkNear(w,h,p[k-1]).includes(p[k]));assert.equal(g[p[k]],g[i])}
  }
}

// 補滿：不動原本的、只用這關的顏色、補完一定有得連
for(let t=0;t<300;t++){
  const lv=linkLevel(2+t%12),min=t%2?3:2,colors=mix([0,1,2,3,4,5]).slice(0,lv.kinds),need=Array(6).fill(0);colors.slice(0,lv.goals).forEach(c=>{need[c]=lv.each});
  const g=linkMake(lv,colors,need,min,rand);
  assert.equal(g.length,lv.w*lv.h);assert.ok(linkAny(g,lv.w,lv.h,min)&&g.every(v=>colors.includes(v)));
  const hole=g.map(v=>rand()<.3?-1:v),out=linkFill(hole,lv.w,lv.h,colors,need,min,rand);
  assert.ok(out);hole.forEach((v,i)=>v===-1?assert.ok(colors.includes(out[i])):assert.equal(out[i],v));
}

// 洗牌：是排列；只要有一種顏色夠多，換完一定有得連
for(let t=0;t<300;t++){
  const w=4+t%3,h=5,min=2+t%2,g=Array.from({length:w*h},()=>Math.floor(rand()*6)),at=linkShuffle(g,w,h,min,rand);
  assert.deepEqual(plain([...at].sort((x,y)=>x-y)),g.map((_,i)=>i));
  assert.ok(linkAny(at.map(i=>g[i]),w,h,min));
}

// 只照提示玩：每個難度、每一關都會過，步數不多
const moves={};
for(const min of [2,3])for(let L=2;L<=14;L++)for(let k=0;k<12;k++){
  let lv=linkLevel(L);if(k%4===3)lv=linkWide(lv);
  const {w,h}=lv,colors=mix([0,1,2,3,4,5]).slice(0,lv.kinds),need=Array(6).fill(0);colors.slice(0,lv.goals).forEach(c=>{need[c]=lv.each});
  let g=linkMake(lv,colors,need,min,rand),n=0;
  while(need.some(v=>v>0)){
    assert.ok(++n<90,`L${L} min${min} too many moves`);
    if(!linkAny(g,w,h,min)){const at=linkShuffle(g,w,h,min,rand);g=at.map(i=>g[i])}
    const p=linkBest(g,w,h,need,min);
    assert.ok(p.length>=min||(p.length===1&&g[p[0]]>5),'hint must be a legal line');
    for(let j=1;j<p.length;j++)assert.ok(linkCan(g,w,h,p.slice(0,j),p[j]),'hint line must connect');
    const all=linkClear(g,w,h,p,need),count=p.filter(i=>g[i]<6).length;
    const next=g.slice();all.forEach(([i])=>{if(g[i]<6&&need[g[i]]>0)need[g[i]]--;next[i]=-1});
    if(count>=7)next[p.at(-1)]=11;else if(count>=5)next[p.at(-1)]=10;
    for(let x=0;x<w;x++){const col=[];for(let y=0;y<h;y++)if(next[x+y*w]!==-1)col.push(next[x+y*w]);for(let y=h-1;y>=0;y--)next[x+y*w]=col.length?col.pop():-1}
    g=linkFill(next,w,h,colors,need,min,rand)||next.map(v=>v===-1?colors[Math.floor(rand()*colors.length)]:v);
  }
  (moves[L]=moves[L]||[]).push(n);
}
const avg=L=>(moves[L].reduce((a,b2)=>a+b2)/moves[L].length).toFixed(1);
console.log('Link tests passed. Average hint moves:',Object.keys(moves).map(L=>`L${L} ${avg(L)}`).join(', '));
