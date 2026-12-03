import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
// 警車走迷宮的純邏輯：關卡、迷宮（每格走得到、只有一條路）、骨頭在路上、牆只畫一次、手指快滑不穿牆
const ctx=vm.createContext({GAMES:{},Math});
vm.runInContext(readFileSync(new URL('../../js/games/maze.js',import.meta.url),'utf8'),ctx);
const {mazeLevel,mazeWide,makeMaze,mazePick,mazeCanMove,mazePath,mazeBones,mazeWalls,mazeBoard,mazeDeco,GAMES}=ctx,THEMES=vm.runInContext('MAZE_THEMES',ctx);
assert.equal(typeof GAMES.maze,'function');
const rng=s=>()=>((s=s*16807%2147483647)/2147483647);

// 關卡越後面越難，L12 封頂
{const v=mazeLevel(2);assert.ok(v.w===3&&v.h===4&&v.bones===1)}
let prev={w:0,h:0,len:0,bones:0};
for(let L=2;L<=20;L++){
  const v=mazeLevel(L);
  for(const k of Object.keys(prev))assert.ok(v[k]>=prev[k],`L${L} ${k} must not get easier`);
  assert.ok(v.w<=6&&v.h<=8,'cells stay big enough for small fingers');
  const t=mazeWide(v);assert.ok(t.h<=5&&t.w>=t.h&&t.w*t.h>=v.w*v.h*.9,'landscape keeps the size');
  prev=v;
}
assert.deepEqual({...mazeLevel(12)},{...mazeLevel(40)});

// 迷宮：每一格都連得到起點；牆兩側一致；邊數 = 格數-1（樹狀，只有一條路）
for(const [w,h] of [[3,4],[4,5],[5,6],[5,7],[6,8],[4,3],[10,5],[7,7]])for(let seed=1;seed<=25;seed++){
  const m=makeMaze(w,h,rng(seed*61)),n=w*h;let edges=0;
  for(let i=0;i<n;i++){
    if(i%w<w-1){assert.equal(m[i].r,m[i+1].l);if(!m[i].r)edges++}
    if(i<n-w){assert.equal(m[i].b,m[i+w].t);if(!m[i].b)edges++}
    if(i%w===0)assert.ok(m[i].l);if(i%w===w-1)assert.ok(m[i].r);if(i<w)assert.ok(m[i].t);if(i>=n-w)assert.ok(m[i].b);
    assert.equal(mazePath(m,w,0,i)[0],0);assert.equal(mazePath(m,w,0,i).at(-1),i);
  }
  assert.equal(edges,n-1,'perfect maze');
  const p=mazePath(m,w,0,n-1);assert.equal(p[0],0);assert.equal(p.at(-1),n-1);
  for(let i=1;i<p.length;i++)assert.ok(mazeCanMove(m,w,p[i-1],p[i]));
  // 出界、斜的、隔著牆都不能走
  assert.ok(!mazeCanMove(m,w,0,-1)&&!mazeCanMove(m,w,0,-w)&&!mazeCanMove(m,w,n-1,n)&&!mazeCanMove(m,w,n-1,n-1+w)&&!mazeCanMove(m,w,0,w+1));
  // 快滑的規則是「兩步以內就走」：被牆隔開的隔壁格至少繞三步，所以不會穿牆
  for(let i=0;i<n;i++){
    if(i%w<w-1&&m[i].r)assert.ok(mazePath(m,w,i,i+1).length>=4,'wall neighbours are 3+ steps apart');
    if(i<n-w&&m[i].b)assert.ok(mazePath(m,w,i,i+w).length>=4);
  }
  // 牆：只列內牆、每一條線只有一次，不跟外框重複
  const walls=mazeWalls(m,w),key=walls.map(String);
  assert.equal(new Set(key).size,key.length,'each wall is drawn once');
  for(const [x,y,d] of walls)assert.ok(d==='V'?x>0&&x<w&&y>=0&&y<h:y>0&&y<h&&x>=0&&x<w,'interior only');
  assert.equal(walls.length,w*(h-1)+h*(w-1)-(n-1),'one line per closed interior edge');
}
// 每一關：骨頭都在往狗屋的路上、不在起點和狗屋、不重複、數量對；路線長度差不多是想要的；照提示走得到
const avg=[];
for(let L=2;L<=14;L++){
  let sum=0;
  for(let k=1;k<=40;k++)for(const lv of [mazeLevel(L),mazeWide(mazeLevel(L))]){
    const m=mazePick(lv,rng(L*1000+k)),{w,h}=lv,route=mazePath(m,w,0,w*h-1),got=mazeBones(m,w,lv.bones);
    assert.equal(m.length,w*h);
    assert.equal(got.length,lv.bones,'L'+L+' bone count');assert.equal(new Set(got).size,lv.bones);
    for(const c of got){assert.ok(route.includes(c),'Bone must be on the way home');assert.ok(c!==0&&c!==w*h-1)}
    let at=0,steps=0;
    while(at!==w*h-1){const next=mazePath(m,w,at,w*h-1)[1];assert.ok(mazeCanMove(m,w,at,next));at=next;assert.ok(++steps<w*h,'hint never loops')}
    sum+=route.length;
  }
  avg.push(sum/80);
}
avg.forEach((v,i)=>{if(i)assert.ok(v>=avg[i-1]-1.2,`L${i+2} route must not get shorter (${avg[i-1].toFixed(1)} → ${v.toFixed(1)})`)});
assert.ok(avg[0]<=9,'first maze is short');
// 美術：每個主題都畫得出來
assert.ok(THEMES.length>=4);for(const id of ['park','snow','beach','night'])assert.ok(THEMES.some(t=>t.id===id),id);
for(const t of THEMES)for(const gate of ['t','l']){
  const svg=mazeBoard(makeMaze(5,6,rng(9)),5,{cell:60,th:12,m:12},t,gate);
  assert.ok(svg.includes('<svg')&&!/undefined|NaN/.test(svg),t.id);
  for(let k=0;k<4;k++)assert.ok(!/undefined|NaN/.test(mazeDeco(t.deco,1,2,9,k)));
}
for(const s of ['小狗迷路了，帶牠回家吧！','回到家了！謝謝警車！','骨頭！'])assert.ok(GAMES.maze.lines.includes(s));
console.log('maze tests passed');
