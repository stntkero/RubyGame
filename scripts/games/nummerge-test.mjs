import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
// 數字合合的純邏輯：關卡表、掉落補滿、好朋友靠過來、洗牌一定有得連、照著提示一定長得出毛毛蟲
const ctx=vm.createContext({GAMES:{},Math});
vm.runInContext(readFileSync(new URL('../../js/games/nummerge.js',import.meta.url),'utf8'),ctx);
const {nmLevel,nmRoll,nmTouch,nmAround,nmPairs,nmPlan,nmMerge,nmFall,nmFriend,nmShuffle,nmStart,nmFaceOf,GAMES}=ctx;
const rng=seed=>()=>((seed=seed*16807%2147483647)/2147483647);
assert.equal(typeof GAMES.nummerge,'function');
assert.equal(GAMES.nummerge.lines.length,10);
assert.equal(nmFaceOf(7).match(/<i>/g).length,7,'dots match the number');
// 相鄰（八方向、不會跨列）
assert.deepEqual([...nmAround(5,0)],[1,5,6]);
assert.equal(nmTouch(5,4,5),false);assert.equal(nmAround(5,12).length,8);
// 掉落：欄內順序不變、補滿、沒有重疊
for(let k=0;k<300;k++){
  const rand=rng(k+1),size=k%2?4:5,cells=Array.from({length:size*size},(_,id)=>rand()<.35?null:{n:1+(rand()*3|0),id});
  const before=cells.slice(),moves=nmFall(cells,size,()=>({n:1,fresh:true}));
  assert.ok(cells.every(Boolean),'board is full again');
  assert.equal(new Set(cells).size,size*size,'no tile twice');
  for(let c=0;c<size;c++){
    const col=a=>Array.from({length:size},(_,r)=>a[r*size+c]).filter(t=>t&&!t.fresh);
    assert.deepEqual(col(cells).map(t=>t.id),col(before).map(t=>t.id),'order in a column is kept');
  }
  for(const m of moves){assert.equal(cells[m.to*size+m.c],m.t);assert.ok(m.from<m.to)}
}
// 洗牌：一定有得連，數字總數不變（除非每個都不一樣）
for(let k=0;k<300;k++){
  const rand=rng(k+7),cells=Array.from({length:25},(_,i)=>({n:k%3?1+(rand()*8|0):1+i}));
  const sum=cells.map(t=>t.n).sort().join(),unique=new Set(cells.map(t=>t.n)).size===25;
  nmShuffle(cells,5,rand);
  assert.ok(nmPairs(cells,5).length,'shuffle leaves a pair');
  if(!unique)assert.equal(cells.map(t=>t.n).sort().join(),sum);
}
// 好朋友：跳過來之後真的相鄰
for(let k=0;k<400;k++){
  const rand=rng(k+3),cells=Array.from({length:25},()=>({n:1+(rand()*6|0)})),i=rand()*25|0,n=cells[i].n;
  const had=nmAround(5,i).some(j=>cells[j].n===n),pair=nmFriend(cells,5,i,0);
  assert.equal(cells[i].n,n,'the new tile stays');
  if(pair){assert.ok(!had);assert.ok(nmTouch(5,pair[0],i));assert.equal(cells[pair[0]].n,n)}
}
// 照著提示玩：每一關都長得完，而且步數不會爆炸
const average=[];
for(let L=2;L<=14;L++){
  const lv=nmLevel(L),N=220;let total=0,worst=0,shuffles=0;
  assert.ok(lv.goal>=3&&lv.goal<=8&&lv.size<=5);
  assert.ok(Object.values(lv.spawn).reduce((a,b)=>a+b,0)>.999);
  assert.ok(Math.max(...Object.keys(lv.spawn))<=lv.goal-2,'the goal has to be built');
  for(let k=0;k<N;k++){
    const rand=rng(L*1000+k+1),cells=nmStart(lv,rand);let moves=0,done=0;
    assert.ok(nmPairs(cells,lv.size).length);
    const make=()=>({n:nmRoll(lv.spawn,rand)});
    while(done<lv.worms){
      if(!nmPairs(cells,lv.size).length){nmShuffle(cells,lv.size,rand);shuffles++}
      const path=nmPlan(cells,lv.size),n=cells[path[0]].n;
      assert.ok(nmTouch(lv.size,...path)&&cells[path[1]].n===n);
      const tile=cells[path.at(-1)],end=nmMerge(cells,path);moves++;
      assert.equal(cells[end].n,n+1);
      if(tile.n===lv.goal){done++;cells[end]=null;nmFall(cells,lv.size,make)}
      else{nmFall(cells,lv.size,make);nmFriend(cells,lv.size,cells.indexOf(tile),lv.friend)}
      assert.ok(cells.every(t=>t&&t.n<lv.goal));
      assert.ok(moves<120,`L${L} must finish`);
    }
    total+=moves;worst=Math.max(worst,moves);
  }
  average.push(total/N);
  if(process.argv.includes('-v'))console.log('L'+L,(total/N).toFixed(1),'worst',worst,'shuffles',shuffles);
}
for(let i=1;i<average.length;i++)assert.ok(average[i]>=average[i-1]*.97,`L${i+2} must not get easier: ${average[i-1].toFixed(1)} -> ${average[i].toFixed(1)}`);
console.log('nummerge tests passed: falling, friends, shuffles, hints reach the goal.',average.map(v=>v.toFixed(0)).join(' '));
