import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
// 插蠟燭的純邏輯：關卡不變簡單、轉動連續、亂射一定插得滿、照提示射全部插在奶油花上
const ctx=vm.createContext({GAMES:{},Math});
vm.runInContext(readFileSync(new URL('../../js/games/candle.js',import.meta.url),'utf8'),ctx);
const {candleLevel,candleAngle,candleDiff,candleNear,candleGap,candleSlots,candleHit,candleKinds,GAMES}=ctx,TAU=Math.PI*2;
assert.equal(typeof GAMES.candle,'function');
assert.ok(GAMES.candle.lines.length>0);
const rng=s=>()=>((s=s*16807%2147483647)/2147483647);

// 關卡表
{const v=candleLevel(2);assert.ok(v.n===5&&v.pre===0&&v.wave===0&&v.speed<=.5&&v.guide)}
assert.equal(candleLevel(12).n,10);
let prev=null;
for(let L=2;L<=20;L++){
  const v=candleLevel(L);
  if(prev)assert.ok(v.n>=prev.n&&v.pre>=prev.pre&&v.speed>=prev.speed-1e-9&&v.wave>=prev.wave&&v.snap<=prev.snap&&v.perfect<=prev.perfect+1e-9,`L${L} must not get easier`);
  assert.ok(v.n<=10&&v.pre<=4&&v.speed*(1+v.wave)<3.2,'never too fast to see');
  prev=v;
}
assert.deepEqual({...candleLevel(12)},{...candleLevel(40)},'curve is capped');
assert.ok(candleLevel(9).wave>1,'reverses later');

// 收尾要點亮的蠟燭：每一關至少三根，一定點得完
for(let L=2;L<=14;L++){const v=candleLevel(L),k=candleKinds(v.n,L);assert.equal(k.length,v.n);assert.ok(k.filter(x=>x==='candle').length>=3,`L${L} has candles to light`)}

// 角度工具
assert.ok(Math.abs(candleDiff(.1,TAU-.1)-.2)<1e-9);assert.ok(Math.abs(candleDiff(-50,-50+TAU*9))<1e-9);
assert.ok(Math.abs(candleDiff(0,Math.PI)-Math.PI)<1e-9);assert.equal(candleNear([],1),Infinity);
// 轉動：連續、整圈都會轉到面前（忽快忽慢、倒轉也一樣）
for(let L=2;L<=14;L++){
  const v=candleLevel(L),seen=new Set();let last=candleAngle(v,0);
  for(let t=.02;t<40;t+=.02){const a=candleAngle(v,t);assert.ok(Math.abs(a-last)<.08,'smooth');last=a;seen.add(Math.floor((((a%TAU)+TAU)%TAU)/TAU*36))}
  assert.equal(seen.size,36,`L${L} shows the whole cake`);
}
// 位置：不重疊、數量正確
for(let L=2;L<=14;L++){
  const v=candleLevel(L),{pre,roses}=candleSlots(v);
  assert.equal(pre.length,v.pre);assert.equal(roses.length,v.n);
  const all=[...pre,...roses];
  all.forEach((a,i)=>assert.ok(candleNear(all.filter((_,j)=>j!==i),a)>=.26,'slots have room'));
}
// 亂射 400 局：每次結果合法、不會卡死
for(let seed=1;seed<=400;seed++){
  const rand=rng(seed*53+3),v=candleLevel(2+seed%13),{pre,roses}=candleSlots(v),stuck=[...pre];let tries=0,placed=0;
  while(placed<v.n){
    assert.ok(++tries<3000,'always room for one more');
    const r=candleHit(stuck,roses,rand()*TAU,v);
    if(r.kind==='bump'){assert.ok(r.i>=0&&r.i<stuck.length);continue}
    assert.ok(candleNear(stuck,r.a)>=candleGap(stuck)-1e-9,'never overlaps');
    assert.ok(candleGap(stuck)>.1);
    if(r.kind!=='plain')assert.ok(roses.some(x=>candleDiff(x,r.a)<1e-9));
    stuck.push(r.a);placed++;
  }
}
// 故意射在奶油花中間（最浪費空間）：還是插得滿
for(let L=2;L<=14;L++){
  const v=candleLevel(L),{pre,roses}=candleSlots(v),stuck=[...pre];
  for(let i=0;i<v.n;i++){
    let best=0,at=0;for(let a=0;a<TAU;a+=.01){const d=candleNear(stuck,a);if(d<=candleGap(stuck)*1.02&&d>=candleGap(stuck)&&d>best){best=d;at=a}}
    const free=best?at:Array.from({length:629},(_,k)=>k*.01).find(a=>candleNear(stuck,a)>=candleGap(stuck));
    assert.ok(free!==undefined,'room left');stuck.push(free);
  }
}
// 普通第一關：隨便點都會吸到奶油花上
for(let a=0;a<TAU;a+=.05)assert.notEqual(candleHit([],candleSlots(candleLevel(2)).roses,a,candleLevel(2)).kind,'plain');
// 照提示（等奶油花轉到面前再射）：每一根都插在奶油花上，時間不會太久
for(let seed=1;seed<=200;seed++){
  const v=candleLevel(2+seed%13),{pre,roses}=candleSlots(v),stuck=[...pre],tol=Math.max(v.perfect,v.snap*.8),dir=seed%2?1:-1;
  let t=seed*.37,placed=0;const t0=t;
  while(placed<v.n){
    t+=.055;assert.ok(t-t0<60,`L${2+seed%13} took too long`);
    const a=Math.PI/2-dir*candleAngle(v,t+.2),r=candleHit(stuck,roses,a,v);
    if(r.kind==='bump'||!roses.some(x=>candleDiff(x,a)<=tol&&candleNear(stuck,x)>=candleGap(stuck)))continue;
    assert.notEqual(r.kind,'plain');stuck.push(r.a);placed++;t+=.6;
  }
}
console.log('Candle tests passed: levels, spin, 400 random cakes, hints finish on every rose.');
