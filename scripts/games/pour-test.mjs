import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
// 倒果汁的純邏輯：關卡表不會變簡單、每一關都有解、提示走得完、亂玩以後加杯子一定救得回來、液面計算正確
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
const ctx=vm.createContext({GAMES:{},Math});
vm.runInContext(read('js/games/pour.js'),ctx);
const {pourLevel,pourMake,pourCount,pourApply,pourDone,pourFull,pourSolve,pourGrid,pourShape,pourTurn,pourBelow,pourSurface,pourTilt,GAMES}=ctx;
assert.equal(typeof GAMES.pour,'function');
assert.ok(GAMES.pour.lines.length>0);
const rng=seed=>{let s=seed;return ()=>((s=s*16807%2147483647)/2147483647)};
const tally=ts=>{const m={};ts.flat().forEach(c=>m[c]=(m[c]||0)+1);return m};
// 關卡表
assert.deepEqual({...pourLevel(2),min:0,max:0},{colors:2,cap:3,empty:1,min:0,max:0});
let prev={colors:0,cap:0,min:0};
for(let L=2;L<=16;L++){
  const v=pourLevel(L);
  assert.ok(v.colors>=prev.colors&&v.cap>=prev.cap&&v.min>=prev.min,`L${L} must not get easier`);
  assert.ok(v.colors<=6&&v.cap<=4&&v.empty>=1&&v.min<=v.max);
  prev=v;
}
assert.equal(pourLevel(14).colors,6);
// 倒的規則
assert.equal(pourCount([[0,1,1],[1],[]],0,1,3),2);
assert.equal(pourCount([[0,1,1],[1,1],[]],0,1,3),1);
assert.equal(pourCount([[0,1],[0],[]],0,1,3),0);
assert.equal(pourCount([[0,1],[0],[]],0,2,3),1);
assert.equal(pourCount([[0,1],[0],[]],2,0,3),0);
assert.equal(pourCount([null,[0]],1,0,3),0);
assert.equal(pourSolve([[0,0],[0],[1,1],[1]].map(t=>t.slice()),3).length,2);
assert.equal(pourSolve([[0,1,0],[1,0,1]],3),null,'no empty glass: unsolvable');
let games=0,rescued=0;
for(let L=2;L<=14;L++)for(let k=0;k<40;k++){
  const lv=pourLevel(L),rand=rng(L*1000+k+1),m=pourMake(L,rand);
  games++;
  assert.equal(m.tubes.length,lv.colors+lv.empty);
  for(let c=0;c<lv.colors;c++)assert.equal(tally(m.tubes)[c],lv.cap,'one full glass of every juice');
  assert.ok(m.tubes.every(t=>t.length<=lv.cap&&!pourFull(t,lv.cap)),'nothing is finished at the start');
  assert.ok(m.tubes.some(t=>!t.length),'starts with an empty glass');
  assert.ok(m.moves>=lv.min&&m.moves<=lv.max,`L${L} takes ${m.moves} pours`);
  // 照提示走：每一步都合法、走完就完成
  let ts=m.tubes;const path=pourSolve(ts,lv.cap);
  assert.equal(path.length,m.moves);
  for(const [a,b] of path){assert.ok(pourCount(ts,a,b,lv.cap)>0);ts=pourApply(ts,a,b,lv.cap)}
  assert.ok(pourDone(ts,lv.cap));
  // 亂玩：果汁不會變多變少；走到死路就加空杯（最多兩個），一定又有解
  ts=m.tubes;
  for(let s=0;s<25&&!pourDone(ts,lv.cap);s++){
    const moves=[];
    ts.forEach((_,a)=>ts.forEach((_,b)=>{if(!pourFull(ts[a],lv.cap)&&pourCount(ts,a,b,lv.cap))moves.push([a,b])}));
    let extra=0;
    while(!pourSolve(ts,lv.cap)){assert.ok(++extra<=2,'two extra glasses must be enough');ts=ts.concat([[]]);rescued++}
    if(!moves.length)continue;
    ts=pourApply(ts,...moves[Math.floor(rand()*moves.length)],lv.cap);
    assert.deepEqual(tally(ts),tally(m.tubes));
  }
}
assert.ok(games>=200);
// 排版：杯子不會超出去、每一格都夠大
for(const [W,H] of [[296,360],[351,360],[366,600],[744,700],[744,560],[470,273]])for(let n=3;n<=10;n++){
  const g=pourGrid(n,W,H);
  assert.equal(g.spots.length,n);
  assert.ok(g.rows*g.rowH<=H+.01&&g.cell>=44,`${W}x${H} n=${n}`);
  for(const p of g.spots)assert.ok(Math.abs(p.x)+g.w/2<=W/2+.01,'glass inside');
  assert.ok(g.w>=38&&g.h>=60,`${W}x${H} n=${n}: ${g.w}x${g.h}`);
}
// 液面：轉到哪個角度果汁量都一樣；果汁越少要越斜才倒得出來
const s=pourShape(80,160),full=pourBelow(s.poly,-1e4)[0];
for(const f of [.1,.3,.5,.8])for(let a=-1.4;a<=1.4;a+=.2){
  const pts=pourTurn(s.poly,a),y=pourSurface(pts,full*f);
  assert.ok(Math.abs(pourBelow(pts,y)[0]/full-f)<.01,'volume kept while tilting');
}
let tilt=9;
for(let f=0;f<=.85;f+=.05){const t=pourTilt(s.poly,full*f);assert.ok(t<=tilt+.001&&t>=0&&t<=1.5);tilt=t}
console.log(`Pour tests passed: ${games} levels solvable, ${rescued} dead ends rescued with an extra glass.`);
