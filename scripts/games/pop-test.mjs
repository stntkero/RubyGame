import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
// 糖果爆爆的純邏輯：關卡表不變簡單、永遠有得點、照提示走得完、亂點也走得完
const ctx=vm.createContext({GAMES:{},Math});
vm.runInContext(readFileSync(new URL('../../js/games/pop.js',import.meta.url),'utf8'),ctx);
const {popLevel,popNear,popGroup,popBlast,popMain,popAny,popFill,popMake,popShuffle,popBest,GAMES}=ctx;
const [BOMB,RAINBOW]=['POP_BOMB','POP_RAINBOW'].map(n=>vm.runInContext(n,ctx));
assert.equal(typeof GAMES.pop,'function');assert.ok(GAMES.pop.lines.every(t=>typeof t==='string'));
const rng=seed=>{let s=seed%2147483647||1;return ()=>((s=s*16807%2147483647)/2147483647)};
// 關卡表
let prev=null;
for(let L=2;L<=20;L++){
  const v=popLevel(L);
  if(prev){for(const k of ['w','h','kinds','jars'])assert.ok(v[k]>=prev[k],`L${L} ${k} must not get easier`);assert.ok(v.jars*v.each>=prev.jars*prev.each,`L${L} total`);assert.ok(v.help<=prev.help)}
  assert.ok(v.w<=6&&v.kinds<=6&&v.jars<v.kinds);prev=v;
}
assert.deepEqual([popLevel(2).w,popLevel(2).h,popLevel(2).kinds],[4,5,3]);
// 一群：距離由點的地方往外算
{const g=[0,0,1, 1,0,1, 0,0,0],r=popGroup(g,3,3,0);assert.equal(r.length,6);assert.equal(r[0][0],0);assert.equal(Math.max(...r.map(p=>p[1])),4);assert.equal(popGroup(g,3,3,3).length,1);
assert.equal(popNear(3,3,4).length,4);assert.equal(popNear(3,3,0).length,2);
// 炸彈炸九宮格、碰到另一顆特殊的接著爆
const b=[0,1,2,0, 1,BOMB,2,0, 2,1,0,RAINBOW, 0,1,2,0];
assert.equal(popBlast(b,4,4,5).length,9);
b[6]=BOMB;assert.equal(new Set(popBlast(b,4,4,5).map(p=>p[0])).size,popBlast(b,4,4,5).length);assert.ok(popBlast(b,4,4,5).length>12);
assert.equal(popMain([0,0,0,1,2],[0,5,0,0,0,0]),1);assert.equal(popMain([0,0,0,1,2],[0,0,0,9,0,0]),0)}
// 跟遊戲裡一樣：點、掉、補
function play(s,lv,i,rand){
  const {w,h}=lv,v=s.g[i],list=v>5?popBlast(s.g,w,h,i,s.want):popGroup(s.g,w,h,i);
  if(v<6&&list.length<2)return false;
  for(const [q] of list){const c=s.g[q];if(c<6&&s.want[c]>0)s.want[c]--;s.g[q]=-1}
  if(v<6&&list.length>=5)s.g[i]=list.length>=8?RAINBOW:BOMB;
  for(let x=0;x<w;x++){
    const col=[];for(let y=h-1;y>=0;y--)if(s.g[x+y*w]>=0)col.push(s.g[x+y*w]);
    for(let y=h-1,k=0;y>=0;y--,k++)s.g[x+y*w]=k<col.length?col[k]:-1;
  }
  const next=popFill(s.g,w,h,lv,s.colors,s.want,rand);
  if(next)s.g=next;
  else{
    s.mix++;s.g=s.g.map(c=>c===-1?s.colors[Math.floor(rand()*s.colors.length)]:c);
    const at=popShuffle(s.g,w,h,rand);assert.equal(new Set(at).size,w*h);s.g=at.map(k=>s.g[k]);
  }
  assert.ok(s.g.every(c=>c>=0));assert.ok(popAny(s.g,w,h),'there is always something to tap');
  return true;
}
const fresh=(L,rand,wide)=>{
  const b=popLevel(L),lv=wide?{...b,w:b.h,h:b.w}:b,colors=[0,1,2,3,4,5].sort(()=>rand()-.5).slice(0,lv.kinds),want=Array(6).fill(0);
  colors.slice(0,lv.jars).forEach(c=>{want[c]=lv.each});
  const g=popMake(lv,colors,want,rand);assert.equal(g.length,lv.w*lv.h);assert.ok(g.every(c=>colors.includes(c)));
  return [lv,{g,want,colors,mix:0}];
};
const taps={},wild={};let mixes=0,special=0;
for(let L=2;L<=14;L++)for(let k=0;k<30;k++){
  const rand=rng(L*733+k*17+3);
  let [lv,s]=fresh(L,rand,k%3===2),n=0;
  assert.ok(popGroup(s.g,lv.w,lv.h,popBest(s.g,lv.w,lv.h,s.want)).length>2,'starts with a good group');
  while(s.want.some(v=>v>0)){const i=popBest(s.g,lv.w,lv.h,s.want);assert.ok(i>=0);if(s.g[i]>5)special++;assert.ok(play(s,lv,i,rand));assert.ok(++n<80,`L${L} finishes`)}
  (taps[L]??=[]).push(n);mixes+=s.mix;
  // 亂點
  [lv,s]=fresh(L,rand,false);n=0;
  while(s.want.some(v=>v>0)&&n<400){play(s,lv,Math.floor(rand()*lv.w*lv.h),rand);n++}
  (wild[L]??=[]).push(n);assert.ok(n<400,`L${L} random tapping wins`);
}
// 洗牌：完全沒有得點的盤面，洗完一定有
for(let k=0;k<200;k++){const g=Array.from({length:20},(_,i)=>(i+Math.floor(i/4))%2),r=popShuffle(g.map((v,i)=>i<6?v:(i%4+Math.floor(i/4)*2)%3),4,5,rng(k+1));assert.equal(new Set(r).size,20)}
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
for(const [a,b] of [[2,4],[4,7],[7,9],[9,12]])assert.ok(mean(taps[b])>mean(taps[a]),`L${b} longer than L${a}`);
console.log(`Pop tests passed: taps ${Object.entries(taps).map(([L,a])=>'L'+L+':'+mean(a).toFixed(1)).join(' ')}; shuffles ${mixes}; specials used ${special}; random taps needed L2 ${mean(wild[2]).toFixed(0)}, L12 ${mean(wild[12]).toFixed(0)}.`);
