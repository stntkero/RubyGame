import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
// 動物泡泡：關卡表、物理（不穿牆、不抖、不重疊）、合成、救援、落點搜尋、亂玩也一定過關
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
const GAMES={};
// 物理要跑很多步，包成函式執行（vm 的獨立環境慢很多）
const names='bubbleLevel,bubbleRadii,bubbleSize,bubbleWorld,bubbleSearch,bubbleBest,bubblePick,bubbleStart,bubbleNanny,bubbleLine,mergeLevel,MERGE_ORBS,MERGE_CALLS';
const {bubbleLevel,bubbleRadii,bubbleSize,bubbleWorld,bubbleSearch,bubbleBest,bubblePick,bubbleStart,bubbleNanny,bubbleLine,mergeLevel,MERGE_ORBS:ORBS,MERGE_CALLS:CALLS}
  =new Function('GAMES',read('js/games/merge-core.js')+read('js/games/merge.js')+`;return {${names}}`)(GAMES);
const rng=s=>()=>((s=s*16807%2147483647)/2147483647);
const worth=w=>w.bodies.reduce((a,b)=>a+2**(b.l-1),0);
const make=(L,seed,box=[327,340])=>{
  const lv=bubbleLevel(L),rand=rng(seed),size=bubbleSize(...box),radii=bubbleRadii(lv.base,lv.n);
  return {lv,rand,w:bubbleWorld({...size,radii,top:lv.n,line:bubbleLine(size.H,radii[lv.spawn.length],1.75),rand})};
};
const inside=w=>{for(const b of w.bodies)if(!b.fly)assert.ok(Number.isFinite(b.x+b.y)&&b.x-b.r>-3&&b.x+b.r<w.W+3&&b.y+b.r<w.H+3,'ball escaped '+JSON.stringify(b))};

assert.equal(typeof GAMES.merge,'function');
assert.equal(ORBS.length,11);assert.equal(CALLS.length,11);
// 關卡：越後面要合的越多、需要的顆數不會變少
let prev={n:0,work:0};
for(let L=2;L<=16;L++){
  const lv=mergeLevel(L),avg=lv.spawn.reduce((a,p,i)=>a+p*2**i,0),start=lv.start.reduce((a,l)=>a+2**(l-1),0),work=(2**(lv.n-1)-start)/avg;
  assert.ok(Math.abs(lv.spawn.reduce((a,b)=>a+b)-1)<1e-9,'spawn adds up');
  assert.ok(lv.n>=prev.n&&work>=prev.work-1e-9,`L${L} must not get easier (${work} < ${prev.work})`);
  assert.ok(lv.spawn.length<lv.n&&Math.max(0,...lv.start)<lv.n&&lv.n<=8&&work<30);
  assert.ok(lv.from>=1&&lv.from+lv.n-1<=11,'animals exist');
  prev={n:lv.n,work};
}
assert.deepEqual([mergeLevel(2).from,mergeLevel(2).n],[1,4],'first round: ladybug to mouse');
assert.equal(mergeLevel(9).n,8);
assert.ok(new Set([2,3,4,5,6].map(L=>mergeLevel(L).from)).size>=3,'different animals every round');

// 疊一堆不會合的球：全部停住、不抖、幾乎不重疊、不穿牆
for(let seed=1;seed<=8;seed++){
  const rand=rng(seed*13),w=bubbleWorld({...bubbleSize(327,340),radii:bubbleRadii(22,8),top:1,rand});
  for(let i=0;i<24;i++){w.drop(1+Math.floor(rand()*6),rand()*w.W,-30);for(let k=0;k<55;k++){w.step();inside(w)}}
  for(let k=0;k<600;k++)w.step();
  const at=w.bodies.map(b=>[b.x,b.y]);
  for(let k=0;k<240;k++)w.step();
  w.bodies.forEach((b,i)=>{
    assert.ok(Math.hypot(b.x-at[i][0],b.y-at[i][1])<.5,'pile must rest');
    for(const o of w.bodies)if(o.id>b.id)assert.ok(b.r+o.r-Math.hypot(o.x-b.x,o.y-b.y)<2,'overlap');
  });
}
// 手機轉方向：直的變橫的再變回來，球不會跑出去、不會疊在一起，一樣停得住
for(let seed=1;seed<=6;seed++){
  const rand=rng(seed*29),radii=bubbleRadii(22,8),w=bubbleWorld({...bubbleSize(327,340),radii,top:1,rand});
  for(let i=0;i<20;i++){w.drop(1+Math.floor(rand()*6),rand()*w.W,-30);for(let k=0;k<55;k++)w.step()}
  for(const box of [[480,160],[327,340],[300,480]]){
    const z=bubbleSize(...box);w.resize(z.W,z.H,bubbleLine(z.H,radii[4],1.75));
    assert.ok(Math.abs(w.W-z.W)<1e-9&&Math.abs(w.H-z.H)<1e-9);
    for(let k=0;k<700;k++){w.step();inside(w)}
    assert.equal(w.bodies.length,20);
    for(const b of w.bodies)for(const o of w.bodies)if(o.id>b.id)assert.ok(b.r+o.r-Math.hypot(o.x-b.x,o.y-b.y)<2.5,'overlap after turning the phone');
  }
}
// 一樣的碰到就合成一顆大一級的；不一樣的不會；最高級不再合
{
  const {w}=make(2,5);let merged=0;w.on.merge=()=>merged++;
  w.add(1,w.W/2,w.H-40);w.drop(1,w.W/2,0);
  for(let k=0;k<200;k++)w.step();
  assert.equal(merged,1);assert.deepEqual(w.bodies.map(b=>b.l),[2]);
  w.drop(1,w.W/2,0);for(let k=0;k<240;k++)w.step();
  assert.equal(w.bodies.length,2);
  const {w:top}=make(2,5);top.add(4,70,top.H-70);top.add(4,200,top.H-70);top.drop(4,135,0);
  for(let k=0;k<300;k++)top.step();
  assert.equal(top.bodies.length,3,'goal balls never merge');
}
// 一樣的靠得很近：自己滾過去合起來；中間被大的壓住、合不起來的也要安靜
{
  const {w}=make(6,4),r=w.radii[2];
  w.add(2,100,w.H-r);w.add(2,100+2*r+20,w.H-r);
  for(let k=0;k<240;k++)w.step();
  assert.deepEqual(w.bodies.map(b=>b.l),[3],'near ones roll together');
  const {w:q}=make(6,4);
  q.add(2,150-r-10,q.H-r);q.add(2,150+r+10,q.H-r);q.add(5,150,q.H-r*2-q.radii[5]);
  for(let k=0;k<600;k++)q.step();
  const at=q.bodies.map(b=>[b.x,b.y]);
  for(let k=0;k<240;k++)q.step();
  q.bodies.forEach((b,i)=>assert.ok(Math.hypot(b.x-at[i][0],b.y-at[i][1])<1.5,'no jitter'));
}
// 點一下會跳起來再落回去
{
  const {w}=make(4,9),b=w.add(2,w.W/2,w.H-w.radii[2]);
  for(let k=0;k<60;k++)w.step();
  const y=b.y;let high=y;w.poke(b);
  for(let k=0;k<200;k++){w.step();high=Math.min(high,b.y)}
  assert.ok(y-high>12,'hop');assert.ok(Math.abs(b.y-y)<1,'lands again');
}
// 太滿：泡泡救援，總價值不變，最後一定騰出空間
for(let seed=1;seed<=6;seed++){
  const {w,rand}=make(12,seed);
  w.closed=true;
  for(let i=0;i<60&&!w.full();i++){w.drop(1+Math.floor(rand()*6),rand()*w.W,-20);for(let k=0;k<100;k++)w.step()}
  assert.ok(w.full(),'test pile is full');
  const before=worth(w);let n=0;
  w.closed=false;
  while((w.full()||w.flying)&&n++<40){if(!w.flying)w.rescue();for(let k=0;k<120;k++)w.step()}
  assert.ok(!w.full(),'rescue makes room');assert.equal(worth(w),before,'nothing is lost');inside(w);
}
// 每一級只有一顆（沒得合）的時候，各種形狀的罐子都一定放得下，所以滿了一定有一對可以合
for(const box of [[327,340],[272,290],[334,480],[700,600],[480,160]])for(const L of [2,5,7,12]){
  const {w,lv}=make(L,3,box);
  for(let l=lv.n-1;l>=1;l--)w.add(l,w.clampX(l,w.W*((l*.37)%1)),-200*(lv.n-l));
  for(let k=0;k<900;k++)w.step();
  assert.ok(!w.full(),`L${L} one of each must fit in ${box}`);
}
// 沒有一樣的可以合：帶走最小的三顆
{
  const {w}=make(9,4);
  for(let l=1;l<=6;l++)w.add(l,w.W*l/7,60);
  w.rescue();for(let k=0;k<150;k++)w.step();
  assert.deepEqual(w.bodies.map(b=>b.l).sort(),[4,5,6]);
}
// 落點搜尋：有現成的一對就掉在牠上面；搜尋不會改到真的世界
{
  const {w}=make(6,8);
  w.add(2,60,w.H-w.radii[2]);w.add(4,200,w.H-w.radii[4]);
  const x=bubbleBest(w,2);
  assert.ok(Math.abs(x-60)<w.radii[2]*.3,'drop right on the matching one, got '+x);
  assert.equal(w.bodies.length,2);assert.equal(bubbleSearch(w,1).done,false);
}
// 下一顆只會是允許的等級
for(let L=2;L<=12;L++){
  const {lv,rand}=make(L,L);
  for(let i=0;i<200;i++){const l=bubblePick(lv,[{l:1},{l:3}],rand);assert.ok(l>=1&&l<=lv.spawn.length)}
}

// 整關：跟著提示、隨便亂丟、一直丟中間，全部都要過關
function play(L,mode,seed){
  const {lv,w,rand}=make(L,seed*77+5);
  bubbleStart(w,lv,rand);
  const nanny=bubbleNanny(w,lv);
  let drops=0,next=bubblePick(lv,w.bodies,rand);
  const spawn=()=>w.radii[next]-w.radii[lv.spawn.length]*1.75;
  const run=s=>{for(let i=0;i<s*120;i++){w.step();nanny.tick(1/120)}};
  run(.4);
  for(;drops<150&&!w.bodies.some(b=>b.l===lv.n);drops++){
    const x=w.clampX(next,mode==='hint'?bubbleBest(w,next):mode==='random'?rand()*w.W:w.W/2);
    let wait=0;for(;w.flying||w.land(next,x).y<spawn();run(.2))assert.ok(++wait<60,`L${L} ${mode} seed ${seed} blocked`);
    w.drop(next,x,spawn());nanny.dropped();next=bubblePick(lv,w.bodies,rand);run(mode==='hint'?1:.75);
  }
  inside(w);
  assert.ok(w.bodies.some(b=>b.l===lv.n),`L${L} ${mode} seed ${seed} not solved in ${drops}`);
  return drops;
}
let games=0;const most={};
for(let L=2;L<=12;L++){
  const hint=[1,2].map(s=>play(L,'hint',s)),other=[...Array.from({length:18},(_,s)=>play(L,'random',s+1)),...[1,2].map(s=>play(L,'middle',s))];
  games+=22;most[L]=[Math.max(...hint),Math.max(...other)];
  assert.ok(most[L][0]<=70,`L${L} hints need ${most[L][0]}`);assert.ok(most[L][1]<=110,`L${L} random needs ${most[L][1]}`);
}
assert.ok(GAMES.merge.lines.every(s=>ORBS.some(o=>o.n===s)));
console.log(`Merge tests passed: ${games} full games, most drops [hint, random]: ${JSON.stringify(most)}`);
