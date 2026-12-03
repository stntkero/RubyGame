import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
// 方塊拼拼的純邏輯：關卡表不變簡單、發的形狀一定放得下、照提示走得完、亂放也不會卡死
const ctx=vm.createContext({GAMES:{},Math});
vm.runInContext(readFileSync(new URL('../../js/games/blocks.js',import.meta.url),'utf8'),ctx);
const {blocksLevel,blocksFits,blocksSpots,blocksFull,blocksPut,blocksBest,blocksDeal,blocksStart,blocksSweep,GAMES}=ctx;
const SHAPES=vm.runInContext('BLOCKS_SHAPES',ctx);
assert.equal(typeof GAMES.blocks,'function');assert.ok(GAMES.blocks.lines.every(t=>typeof t==='string'));
const rng=seed=>{let s=seed%2147483647||1;return ()=>((s=s*16807%2147483647)/2147483647)};
// 關卡表
let prev=null;
for(let L=2;L<=20;L++){
  const v=blocksLevel(L);
  if(prev){
    for(const k of ['n','goal','tray','pool','gap'])assert.ok(v[k]>=prev[k],`L${L} ${k} must not get easier`);
    assert.ok(v.help<=prev.help,`L${L} help`);
  }
  assert.ok(v.pool<=SHAPES.length&&v.tray<=3&&v.n<=7&&v.gap<v.n);
  prev=v;
}
assert.equal(blocksLevel(2).n,4);assert.ok(blocksLevel(5).n<=5);
// 普通難度（L2～5）的形狀只有 1～3 格的直線
for(const c of SHAPES.slice(0,blocksLevel(5).pool))assert.ok(c.length<=3&&(c.every(k=>k[0]===0)||c.every(k=>k[1]===0)));
// 形狀都靠著左上角、沒有重複
assert.equal(new Set(SHAPES.map(c=>c.map(k=>k.join()).sort().join('|'))).size,SHAPES.length);
for(const c of SHAPES){assert.equal(Math.min(...c.map(k=>k[0])),0);assert.equal(Math.min(...c.map(k=>k[1])),0)}
// 消排：橫直一起消，格子不會少算
{const n=4,b=Array(16).fill(0);for(let i=0;i<4;i++){if(i!==1)b[i]=1;if(i)b[1+i*4]=1}
const r=blocksPut(b,n,[[0,0]],1,0);assert.equal(r.lines.length,2);assert.ok(r.board.every(v=>!v))}
// 照提示玩到過關
const moves={};let rescues=0,slow=0;
for(let L=2;L<=14;L++)for(let k=0;k<40;k++){
  const rand=rng(L*977+k*13+7),lv=blocksLevel(L),{n}=lv;let b=blocksStart(lv,rand),tray=[],cleared=0,count=0;
  assert.equal(blocksFull(b,n).length,0,'nothing is full at the start');
  while(cleared<lv.goal){
    if(!tray.some(Boolean)){
      tray=blocksDeal(b,n,lv,rand);assert.equal(tray.length,lv.tray);
      assert.ok(blocksSpots(b,n,tray[0]).length,'the first piece always fits');
      if(L===2&&count===0)assert.ok(blocksBest(b,n,tray).v>=100,'L2: the very first piece can clear a line');
    }
    const t0=performance.now(),m=blocksBest(b,n,tray);slow=Math.max(slow,performance.now()-t0);
    if(!m){
      const s=blocksSweep(b,n,tray);b=b.map((v,i)=>{const r=Math.floor(i/n);return r>=s.y&&r<s.y+s.h?0:v});rescues++;
      assert.ok(tray.some(c=>c&&blocksSpots(b,n,c).length),'sweep makes room');continue;
    }
    assert.ok(blocksFits(b,n,tray[m.i],m.x,m.y));
    const r=blocksPut(b,n,tray[m.i],m.x,m.y);b=r.board;cleared+=r.lines.length;tray[m.i]=null;
    assert.ok(++count<150,`L${L} finishes`);
  }
  (moves[L]??=[]).push(count);
}
// 亂放：永遠有路可走，而且只要繼續亂放也會消到排
let wild=0;
for(let k=0;k<260;k++){
  const rand=rng(k*31+5),lv=blocksLevel(2+k%12),{n}=lv;let b=blocksStart(lv,rand),tray=[],cleared=0;
  for(let t=0;t<120;t++){
    if(!tray.some(Boolean)){tray=blocksDeal(b,n,lv,rand);assert.ok(blocksSpots(b,n,tray[0]).length)}
    const can=tray.map((c,i)=>i).filter(i=>tray[i]&&blocksSpots(b,n,tray[i]).length);
    if(!can.length){
      const s=blocksSweep(b,n,tray);b=b.map((v,i)=>{const r=Math.floor(i/n);return r>=s.y&&r<s.y+s.h?0:v});
      assert.ok(tray.some(c=>c&&blocksSpots(b,n,c).length));continue;
    }
    const i=can[Math.floor(rand()*can.length)],spots=blocksSpots(b,n,tray[i]),[x,y]=spots[Math.floor(rand()*spots.length)];
    const r=blocksPut(b,n,tray[i],x,y);b=r.board;cleared+=r.lines.length;tray[i]=null;
    assert.equal(blocksFull(b,n).length,0);
  }
  if(cleared>=lv.goal)wild++;
}
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
for(const [a,c] of [[2,4],[4,7],[7,10],[10,12]])assert.ok(mean(moves[c])>mean(moves[a]),`L${c} is longer than L${a}`);
console.log(`Blocks tests passed: average moves ${Object.entries(moves).map(([L,a])=>'L'+L+':'+mean(a).toFixed(1)).join(' ')}, rescues ${rescues}, slowest hint ${slow.toFixed(0)}ms, random play also wins ${wild}/260.`);
