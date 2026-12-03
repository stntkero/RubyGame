import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
// 合合屋的純邏輯：關卡表、訂單、配對、滿了一定有救、照著提示一定做得完所有訂單
const ctx=vm.createContext({GAMES:{},Math});
vm.runInContext(readFileSync(new URL('../../js/games/mergeboard.js',import.meta.url),'utf8'),ctx);
const {mbLevel,mbUnits,mbOrders,mbStart,mbPairs,mbPlan,mbNext,GAMES}=ctx,TOP=vm.runInContext('MB_TOP',ctx),NAMES=vm.runInContext('MB_NAMES',ctx);
// vm 裡的陣列是另一個 realm，用 JSON 比較
const same=(a,b,msg)=>assert.equal(JSON.stringify(a),JSON.stringify(b),msg);
const rng=seed=>()=>((seed=seed*16807%2147483647)/2147483647);
assert.equal(typeof GAMES.mergeboard,'function');
for(const k in NAMES){assert.equal(NAMES[k].length,TOP);NAMES[k].forEach(n=>assert.ok(GAMES.mergeboard.lines.includes(n)))}
assert.equal(mbUnits([1,2,3,4]),15);
// 關卡不會變簡單：要自己拿的量、鏈數、客人數、盤面都不會變少
let prev={net:0,chains:0,slots:0,cells:0,total:0};
for(let L=2;L<=14;L++){
  const lv=mbLevel(L),keys=['a','b'].slice(0,lv.chains),orders=mbOrders(lv,keys),start=mbStart(lv,keys);
  const net=(mbUnits(lv.orders)-mbUnits(lv.start))/(1+lv.lucky*.9),cells=lv.cols*lv.rows,total=mbUnits(lv.orders);
  assert.ok(net>=prev.net*.97&&lv.chains>=prev.chains&&lv.slots>=prev.slots&&cells>=prev.cells&&total>=prev.total,`L${L} must not get easier (${net.toFixed(1)} vs ${prev.net.toFixed(1)})`);
  assert.ok(lv.cols<=5&&lv.rows<=6&&lv.slots<=lv.orders.length&&Math.max(...lv.orders)<=5);
  // 一開始的東西不可以剛好就是訂單要的
  for(const s of start)assert.ok(!orders.some(o=>o.k===s.k&&o.l<=s.l),`L${L} start must not solve an order`);
  // 同時出現的兩張訂單不會一樣
  for(let i=0;i+1<orders.length;i++)if(lv.slots>1)assert.notEqual(orders[i].k,orders[i+1].k);
  prev={net,chains:lv.chains,slots:lv.slots,cells,total};
}
same([...mbLevel(2).orders].sort(),[2,2,3]);
// 配對：挑最近的一對、不配最高級、不配正在飛的
const T=(k,l,off)=>({k,l,off:!!off});
same(mbPairs([T('a',1),null,T('a',1),T('a',1)],4).map(p=>[...p]),[[2,3]]);
assert.equal(mbPairs([T('a',TOP),T('a',TOP)],4).length,0);
assert.equal(mbPairs([T('a',1),T('a',1,true),T('b',1)],4).length,0);
// 計畫的優先順序：送 → 合有用的 → 拿 → 滿了才合別的 → 沒得合就收走兩個最低級的
assert.equal(mbPlan([T('a',3),null],2,[{k:'a',l:3}]).give,0);
same([...mbPlan([T('a',1),T('a',1),T('a',2),T('a',2),null],5,[{k:'a',l:4}]).merge],[2,3]);
assert.equal(mbPlan([T('a',3),T('a',3),null],3,[{k:'b',l:3}]).tap,true,'never over-merge while there is room');
same([...mbPlan([T('a',3),T('a',3)],2,[{k:'b',l:3}]).merge],[0,1]);
same([...mbPlan([T('a',4),T('b',1),T('c',2),T('d',5)],2,[{k:'b',l:3}]).clear],[1,2]);
// 籃子：只給客人要的鏈，2 級只在訂單夠高時出現
for(let k=0;k<300;k++){
  const rand=rng(k+1),n=mbNext([T('a',1),null],[{k:'a',l:3},{k:'b',l:4}],.5,rand);
  assert.ok('ab'.includes(n.k)&&(n.l===1||n.l===2&&n.k==='b'));
}
// 照提示玩：每一關 220 次都做完；亂拿亂合也不會卡死
const play=(L,seed,wild)=>{
  const rand=rng(seed),lv=mbLevel(L),keys=['a','b','c','d'].sort(()=>rand()-.5).slice(0,lv.chains);
  const cells=Array(lv.cols*lv.rows).fill(null),queue=mbOrders(lv,keys),open=queue.splice(0,lv.slots);
  mbStart(lv,keys).forEach((s,i)=>{cells[i*3%cells.length]={...s}});
  let taps=0,merges=0,cleared=0,steps=0;
  const join=([i,j])=>{cells[j]={k:cells[j].k,l:cells[j].l+1};cells[i]=null;merges++};
  const dig=()=>{const free=cells.map((t,i)=>i).filter(i=>!cells[i]);cells[free[rand()*free.length|0]]=mbNext(cells,open,lv.lucky,rand);taps++};
  while(open.length){
    assert.ok(++steps<600,`L${L} must finish`);
    const plan=mbPlan(cells,lv.cols,open),pairs=mbPairs(cells,lv.cols);
    if(plan.give!==undefined){cells[plan.give]=null;open.splice(plan.o,1);if(queue.length)open.splice(plan.o,0,queue.shift());continue}
    if(wild&&steps<200){
      if(pairs.length&&rand()<.5)join(pairs[rand()*pairs.length|0]);
      else if(cells.includes(null))dig();
      else if(pairs.length)join(pairs[0]);
      else{assert.equal(plan.clear.length,2);plan.clear.forEach(i=>{cells[i]=null});cleared++}
      continue;
    }
    if(plan.merge)join(plan.merge);
    else if(plan.tap)dig();
    else{plan.clear.forEach(i=>{cells[i]=null});cleared++}
  }
  return {taps,merges,cleared};
};
const average=[];
for(let L=2;L<=14;L++){
  let n=0;
  for(let k=0;k<220;k++){const r=play(L,L*991+k+1,false);n+=r.taps+r.merges;assert.equal(r.cleared,0,'following the hints never needs a rescue')}
  for(let k=0;k<60;k++)play(L,L*313+k+1,true);
  average.push(n/220);
}
for(let i=1;i<average.length;i++)assert.ok(average[i]>=average[i-1]*.95,`L${i+2} must not get shorter: ${average[i-1].toFixed(1)} -> ${average[i].toFixed(1)}`);
// 塞滿又沒得合：一定挑得出兩個收走
for(let k=0;k<200;k++){
  const cells=Array.from({length:16},(_,i)=>T('abcd'[i%4],i<4?6:1+(i>>2)));
  const plan=mbPlan(cells,4,[{k:'a',l:5}]);
  if(!mbPairs(cells,4).length&&plan.give===undefined){assert.equal(plan.clear.length,2);assert.ok(plan.clear.every(i=>cells[i].l<=2))}
}
console.log('mergeboard tests passed: levels, orders, plans, rescue. actions per level',average.map(v=>v.toFixed(0)).join(' '));
