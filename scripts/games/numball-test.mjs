import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
// 數字泡泡：關卡表、數字念法、點點數量、水裡的物理，亂玩也一定過關
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
const GAMES={},nums=/const NUMS=\[.*?\];/.exec(read('js/data.js'))[0];
// 物理要跑很多步，包成函式執行（vm 的獨立環境慢很多）
const names='numballLevel,numDots,numWord,NUM_PHYSICS,NUM_JELLY,NUM_STROKES,bubbleRadii,bubbleSize,bubbleWorld,bubbleBest,bubblePick,bubbleStart,bubbleNanny,bubbleLine';
const {numballLevel,numDots,numWord,NUM_PHYSICS:physics,NUM_JELLY,NUM_STROKES,bubbleRadii,bubbleSize,bubbleWorld,bubbleBest,bubblePick,bubbleStart,bubbleNanny,bubbleLine}
  =new Function('GAMES',nums+read('js/games/merge-core.js')+read('js/games/numball.js')+`;return {${names}}`)(GAMES);
const rng=s=>()=>((s=s*16807%2147483647)/2147483647);

assert.equal(typeof GAMES.numball,'function');
assert.deepEqual([1,2,3,10].map(numWord),['一','二','三','十'],'2 is 二');
assert.equal(NUM_JELLY.length,10);assert.equal(NUM_STROKES.length,10);
for(let n=1;n<=10;n++){
  const dots=numDots(n);
  assert.equal(dots.length,n,'one dot per count');
  for(const [x,y] of dots)assert.ok(Math.hypot(x,y)<.86,'dot inside bubble '+n);
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)assert.ok(Math.hypot(dots[i][0]-dots[j][0],dots[i][1]-dots[j][1])>.2,'dots apart');
}
let prev={n:0,work:0};
for(let L=2;L<=16;L++){
  const lv=numballLevel(L),avg=lv.spawn.reduce((a,p,i)=>a+p*2**i,0),start=lv.start.reduce((a,l)=>a+2**(l-1),0),work=(2**(lv.n-1)-start)/avg;
  assert.ok(lv.n>=prev.n&&work>=prev.work-1e-9,`L${L} must not get easier`);
  assert.ok(lv.n>=4&&lv.n<=8&&lv.spawn.length<=4&&lv.water>=0&&lv.water<4);
  assert.ok(GAMES.numball.lines.includes(`做出${numWord(lv.n)}！`));
  prev={n:lv.n,work};
}
assert.equal(numballLevel(2).n,4);
assert.equal(new Set([2,3,4,5].map(L=>numballLevel(L).water)).size,4,'water changes every round');

const make=(L,seed,box=[331,330])=>{
  const lv=numballLevel(L),rand=rng(seed),size=bubbleSize(...box),radii=bubbleRadii(lv.base,lv.n);
  return {lv,rand,w:bubbleWorld({...size,radii,top:lv.n,line:bubbleLine(size.H,radii[lv.spawn.length],1.35),rand,...physics})};
};
// 水裡也要停得住、數字會轉正
for(let seed=1;seed<=6;seed++){
  const rand=rng(seed*31),w=bubbleWorld({...bubbleSize(331,330),radii:bubbleRadii(22,8),top:1,rand,...physics});
  for(let i=0;i<24;i++){w.drop(1+Math.floor(rand()*6),rand()*w.W,-30);for(let k=0;k<70;k++)w.step()}
  for(let k=0;k<700;k++)w.step();
  const at=w.bodies.map(b=>[b.x,b.y]);
  for(let k=0;k<240;k++)w.step();
  w.bodies.forEach((b,i)=>{
    assert.ok(Math.hypot(b.x-at[i][0],b.y-at[i][1])<.5,'pile must rest');
    assert.ok(b.x-b.r>-2&&b.x+b.r<w.W+2&&b.y+b.r<w.H+2,'inside');
    assert.ok(Math.abs(b.angle)<.05,'numbers end up upright');
  });
}
function play(L,mode,seed){
  const {lv,w,rand}=make(L,seed*91+7);
  bubbleStart(w,lv,rand);
  const nanny=bubbleNanny(w,lv);
  let drops=0,next=bubblePick(lv,w.bodies,rand);
  const spawn=()=>w.radii[next]-w.radii[lv.spawn.length]*1.35;
  const run=s=>{for(let i=0;i<s*120;i++){w.step();nanny.tick(1/120)}};
  run(.4);
  for(;drops<150&&!w.bodies.some(b=>b.l===lv.n);drops++){
    const x=w.clampX(next,mode==='hint'?bubbleBest(w,next):mode==='random'?rand()*w.W:w.W/2);
    let wait=0;for(;w.flying||w.land(next,x).y<spawn();run(.2))assert.ok(++wait<60,`L${L} ${mode} seed ${seed} blocked`);
    w.drop(next,x,spawn());nanny.dropped();next=bubblePick(lv,w.bodies,rand);run(mode==='hint'?1:.8);
  }
  assert.ok(w.bodies.some(b=>b.l===lv.n),`L${L} ${mode} seed ${seed} not solved`);
  return drops;
}
let games=0;const most={};
for(let L=2;L<=12;L++){
  const hint=[1,2].map(s=>play(L,'hint',s)),other=[...Array.from({length:18},(_,s)=>play(L,'random',s+1)),...[1,2].map(s=>play(L,'middle',s))];
  games+=22;most[L]=[Math.max(...hint),Math.max(...other)];
  assert.ok(most[L][0]<=75,`L${L} hints need ${most[L][0]}`);assert.ok(most[L][1]<=115,`L${L} random needs ${most[L][1]}`);
}
console.log(`Number bubble tests passed: ${games} full games, most drops [hint, random]: ${JSON.stringify(most)}`);
