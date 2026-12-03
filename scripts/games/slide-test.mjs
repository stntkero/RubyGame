import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
// 動物滑滑的純邏輯：關卡表不變簡單、開場一定有得消、照提示走得完、亂推也不會卡死
const ctx=vm.createContext({GAMES:{},Math});
vm.runInContext(readFileSync(new URL('../../js/games/slide.js',import.meta.url),'utf8'),ctx);
const {slideLevel,slideTurn,slideSettle,slideFull,slideRun,slideReach,slideMoves,slideBest,slideRise,slideStart,slideRescue,GAMES}=ctx;
const slideMove=vm.runInContext('slideMove',ctx);
assert.equal(typeof GAMES.slide,'function');assert.ok(GAMES.slide.lines.every(t=>typeof t==='string'));
const rng=seed=>{let s=seed%2147483647||1;return ()=>((s=s*16807%2147483647)/2147483647)};
// 關卡表：每種難度都不變簡單；難度高的補得更快
for(const hard of [1,2,3]){
  let prev=null;
  for(let L=2;L<=20;L++){
    const v=slideLevel(L,hard);
    if(prev){
      for(const k of ['cols','rows','start','goal','long','gap'])assert.ok(v[k]>=prev[k],`L${L} ${k} must not get easier`);
      assert.ok(v.tries<=prev.tries);if(prev.rise)assert.ok(v.rise&&v.rise<=prev.rise);
    }
    assert.ok(v.start<v.rows&&v.cols<=6&&v.long<=4);if(hard===1)assert.equal(v.rise,0);
    prev=v;
  }
}
// 盤面合法：不重疊、不超出、站得穩
function check(list,cols,settled=true){
  const taken=new Set();
  for(const b of list){
    assert.ok(b.x>=0&&b.x+b.len<=cols&&b.y>=0);
    for(let x=b.x;x<b.x+b.len;x++){const k=x+','+b.y;assert.ok(!taken.has(k),'no overlap');taken.add(k)}
  }
  if(settled)for(const b of list)if(b.y>0)assert.ok(Array.from({length:b.len},(_,k)=>taken.has(b.x+k+','+(b.y-1))).some(Boolean),'nobody floats');
}
const top=list=>Math.max(-1,...list.map(b=>b.y))+1;
// 跟遊戲裡一樣的一回合
function turn(s,lv,m,rand){
  const b=s.list.find(k=>k.id===m.id),r=slideReach(s.list,lv.cols,b);assert.ok(m.x>=r.min&&m.x<=r.max&&m.x!==b.x,'legal move');
  const step=x=>{const r=slideRun(x,lv.cols);s.cleared+=r.cleared;s.list=r.list;check(s.list,lv.cols)};
  const grow=sure=>{
    while(top(s.list)>=lv.rows){const y=slideRescue(s.list);s.rescues++;step(s.list.filter(b=>b.y!==y))}
    const next=slideRise(s.list,lv,rand,sure);check(next,lv.cols,false);s.grown++;step(next);
  };
  step(slideMove(s.list,m));s.moves++;
  if(lv.rise&&s.moves%lv.rise===0&&s.cleared<lv.goal)grow();
  for(let k=0;k<4&&s.cleared<lv.goal&&!(slideBest(s.list,lv.cols)?.step<3);k++)grow(true);
  assert.ok(top(s.list)<=lv.rows,'never above the top');
  assert.ok(s.cleared>=lv.goal||slideMoves(s.list,lv.cols).length,'there is always a move');
}
const stats={},wild={};let slow=0,rescues=0;
for(const hard of [1,2,3])for(let L=hard*2;L<=13;L++)for(const wide of [false,true])for(let k=0;k<8;k++){
  const rand=rng(L*911+k*37+hard*5+(wide?3:0)),lv=wide?slideTurn(slideLevel(L,hard)):slideLevel(L,hard),list=slideStart(lv,rand);
  check(list,lv.cols);assert.equal(slideFull(list,lv.cols).length,0);assert.ok(slideBest(list,lv.cols).step<=2,'a clear is close at the start');
  if(L===2)assert.equal(slideBest(list,lv.cols).step,1,'L2: one push clears a row');
  // 照提示走
  let s={list,cleared:0,moves:0,grown:0,rescues:0};
  while(s.cleared<lv.goal){
    const t0=performance.now(),m=slideBest(s.list,lv.cols);slow=Math.max(slow,performance.now()-t0);
    assert.ok(m);turn(s,lv,m,rand);assert.ok(s.moves<90,`L${L} d${hard} finishes`);
  }
  rescues+=s.rescues;if(!wide)(stats['d'+hard+'L'+L]??=[]).push(s.moves);
  // 亂推
  s={list,cleared:0,moves:0,grown:0,rescues:0};
  while(s.cleared<lv.goal&&s.moves<160){const all=slideMoves(s.list,lv.cols);turn(s,lv,all[Math.floor(rand()*all.length)],rand)}
  (wild[hard]??=[]).push(s.cleared>=lv.goal?1:0);
}
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
for(const [d,a,b] of [[1,2,4],[1,4,7],[1,7,10],[2,4,7],[2,7,10],[3,6,9],[3,9,12]])assert.ok(mean(stats[`d${d}L${b}`])>mean(stats[`d${d}L${a}`])-.6,`d${d} L${b} not shorter than L${a}`);
// 一次掉好幾格、長條只要有一格被撐住就停住
{const s=slideSettle([{id:1,x:0,y:0,len:1},{id:2,x:0,y:5,len:3},{id:3,x:3,y:4,len:1}],4);assert.equal(s.find(b=>b.id===2).y,1);assert.equal(s.find(b=>b.id===3).y,0)}
console.log(`Slide tests passed: pushes ${Object.entries(stats).map(([k,a])=>k+':'+mean(a).toFixed(1)).join(' ')}; rescues ${rescues}; slowest hint ${slow.toFixed(0)}ms; random pushing also wins ${Object.entries(wild).map(([h,a])=>'d'+h+' '+(mean(a)*100).toFixed(0)+'%').join(', ')} within 160 pushes.`);
