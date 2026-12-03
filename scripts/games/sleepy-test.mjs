import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
// 小貓找床的純邏輯：關卡表、每題唯一解（用另外寫的暴力法驗證）、推理提示每一步都對
const ctx=vm.createContext({GAMES:{},Math,encodeURIComponent});
vm.runInContext(readFileSync(new URL('../../js/games/sleepy.js',import.meta.url),'utf8'),ctx);
const {sleepyLevel,sleepyMake,sleepyClash,sleepyBlocked,sleepyStep,sleepyOther,GAMES}=ctx;
assert.equal(typeof GAMES.sleepy,'function');assert.ok(GAMES.sleepy.lines.length);
let seed=5;const rand=()=>((seed=seed*16807%2147483647)/2147483647);

// 關卡：每關兩題；要找的貓、格盤、推理都不會變簡單；L=2 第一題只剩一隻要找
for(const apart of [false,true]){
  let prev={find:0,size:0,skill:0};
  for(let L=apart?4:2;L<=30;L++){
    const {skill,boards}=sleepyLevel(L,apart);
    const now={find:boards.reduce((a,b)=>a+b.n-b.given,0),size:Math.max(...boards.map(b=>b.n)),skill};
    for(const k in now)assert.ok(now[k]>=prev[k],`L${L} ${k} must not get easier`);
    assert.equal(boards.length,2);
    for(const b of boards)assert.ok(b.n>=(apart?5:3)&&b.n<=6&&b.given>=1&&b.given<=2&&b.apart===apart);
    prev=now;
  }
}
const first=sleepyLevel(2).boards[0];assert.equal(first.n-first.given,1);

// 規則
const p3={n:3,apart:false,reg:[0,0,1,0,1,1,2,2,2],home:[0,2,1]};
assert.ok(sleepyClash(p3,0,2)&&sleepyClash(p3,0,6)&&sleepyClash(p3,0,1)&&!sleepyClash(p3,0,5));
assert.ok(!sleepyClash({...p3,reg:[0,1,2,3,4,5,6,7,8]},0,4)&&sleepyClash({...p3,apart:true,reg:[0,1,2,3,4,5,6,7,8]},0,4),'apart: no diagonal neighbours');
assert.deepEqual([...sleepyBlocked(p3,new Set([0]))].sort(),[1,2,3,6]);

// 暴力：列出所有合規則而且包含 start 的睡法
function brute(p){
  const {n}=p,out=[],go=cats=>{
    const y=cats.length;
    if(y===n){if(p.start.every(s=>cats.includes(s)))out.push(cats);return}
    for(let x=0;x<n;x++){
      const i=y*n+x,ok=cats.every(c=>{
        const dx=Math.abs(c%n-x),dy=y-Math.floor(c/n);
        return dx&&p.reg[c]!==p.reg[i]&&!(p.apart&&dx<2&&dy<2);
      });
      if(ok)go([...cats,i]);
    }
  };
  go([]);return out;
}
const connected=p=>{
  for(let r=0;r<p.n;r++){
    const all=p.reg.map((v,i)=>v===r?i:-1).filter(i=>i>=0),seen=new Set([all[0]]);
    for(const i of seen)for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=i%p.n+dx,y=Math.floor(i/p.n)+dy;if(x>=0&&y>=0&&x<p.n&&y<p.n&&p.reg[y*p.n+x]===r)seen.add(y*p.n+x)}
    assert.ok(all.length&&seen.size===all.length,'each sheet is one piece');
  }
};
let made=0,slowest=0;
for(const apart of [false,true])for(let L=apart?4:2;L<=13;L++){
  const {skill,boards}=sleepyLevel(L,apart);
  for(const b of boards)for(let k=0;k<14;k++){
    const t=performance.now(),p=sleepyMake(b,skill,rand);slowest=Math.max(slowest,performance.now()-t);made++;
    const all=p.home.map((x,y)=>y*p.n+x);
    assert.equal(p.start.length,b.given);assert.ok(p.start.every(i=>all.includes(i)));
    connected(p);
    const sols=brute(p);
    assert.equal(sols.length,1,'exactly one answer');assert.deepEqual([...sols[0]],[...all]);
    assert.equal(sleepyOther(p,p.start),null);
    // 亂點錯幾次（記成不行），再照提示走：每一步都是對的、不用猜、一定走得完
    const cats=new Set(p.start),no=new Set();
    while(cats.size<p.n){
      if(rand()<.5){const i=Math.floor(rand()*p.n*p.n);if(!all.includes(i))no.add(i)}
      if(rand()<.15){const i=all.find(c=>!cats.has(c));cats.add(i);continue}
      const i=sleepyStep(p,cats,no);
      assert.ok(all.includes(i)&&!cats.has(i),'hint is always right');
      cats.add(i);
    }
  }
}
assert.ok(slowest<1500,'puzzles are made quickly');
console.log(`Sleepy tests passed: ${made} puzzles, slowest ${slowest.toFixed(0)}ms.`);
