import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
// 收玩具的純邏輯：關卡表不會變簡單、每題都收得完、提示不繞圈、亂玩也不會卡死、只靠「點一下」也收得完、排版夠大
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
const ctx=vm.createContext({GAMES:{},Math});
vm.runInContext(read('js/games/shelf.js'),ctx);
const {shelfLevel,shelfMake,shelfPlan,shelfJump,shelfGrid,shelfDone,shelfFree,GAMES}=ctx;
assert.equal(typeof GAMES.shelf,'function');
assert.ok(GAMES.shelf.lines.length>0&&new Set(GAMES.shelf.lines).size===GAMES.shelf.lines.length);
// 每個玩具都有圖、有名字可以念、同一組不重複
const data=vm.createContext({});vm.runInContext(read('js/assets.js')+read('js/data.js')+';this.T=THINGS;this.A=ASSETS',data);
const TOYS=vm.runInContext('SHELF_TOYS',ctx),NAMES=vm.runInContext('SHELF_NAMES',ctx);
for(const id of TOYS.flat())assert.ok(data.A[id].img&&(NAMES[id]||data.T.some(t=>t.id===id)),id);
assert.equal(new Set(TOYS.flat()).size,TOYS.flat().length);
assert.ok(TOYS.length>=shelfLevel(12).kinds);
const rng=seed=>{let s=seed;return ()=>((s=s*16807%2147483647)/2147483647)};
for(const deep of [false,true]){
  let prev={cells:0,kinds:0,back:0};
  for(let L=2;L<=16;L++){
    const v=shelfLevel(L,deep);
    assert.ok(v.cells>=prev.cells&&v.kinds>=prev.kinds&&v.back>=prev.back,`L${L} must not get easier`);
    assert.ok(v.cells*3>v.kinds*3,'more places than toys');
    if(!deep)assert.equal(v.back,0);
    prev=v;
  }
}
assert.deepEqual({...shelfLevel(2)},{cells:3,kinds:2,back:0});
assert.ok(shelfLevel(4,true).back>0&&shelfLevel(12,true).kinds<=10);
// 跟遊戲裡一樣的規則
const toys=cells=>cells.reduce((n,c)=>n+c.front.filter(Boolean).length+c.back.length,0);
function move(cells,{from,to}){
  const a=cells[from[0]],b=cells[to[0]];
  assert.ok(a.front[from[1]],'there is a toy to move');
  if(from[0]!==to[0]||from[1]!==to[1])assert.ok(!b.front[to[1]],'target is empty');
  const t=a.front[from[1]];a.front[from[1]]=null;b.front[to[1]]=t;
  const clean=c=>{
    for(;;){
      if(shelfDone(c))c.front=[null,null,null];
      else if(c.back.length&&!c.front.some(Boolean)){c.front=c.back;c.back=[]}
      else return;
    }
  };
  clean(a);clean(b);
}
const solve=(cells,limit)=>{let n=0;while(toys(cells)){const m=shelfPlan(cells);assert.ok(m,'always has a next move');move(cells,m);assert.ok(++n<limit,'hint must not loop')}return n};
const clone=cells=>cells.map(c=>({front:c.front.map(t=>t&&{...t}),back:c.back.map(t=>({...t}))}));
let games=0,longest=0;
for(const deep of [false,true])for(let L=2;L<=14;L++)for(let k=0;k<30;k++){
  const rand=rng(L*977+k*31+(deep?7:1)),lv=shelfLevel(L,deep),cells=shelfMake(L,rand,deep);
  games++;
  assert.equal(cells.length,lv.cells);assert.equal(toys(cells),lv.kinds*3);
  assert.equal(cells.filter(c=>c.back.length).length,lv.back);
  const tally={};
  for(const c of cells){
    assert.equal(c.front.length,3);assert.ok(!shelfDone(c));
    if(c.back.length){assert.equal(c.back.length,3);assert.ok(c.front.some(Boolean),'back row starts hidden')}
    c.front.concat(c.back).forEach(t=>{if(t)tally[t.k]=(tally[t.k]||0)+1});
  }
  assert.ok(Object.values(tally).length===lv.kinds&&Object.values(tally).every(n=>n===3));
  // 照提示走
  longest=Math.max(longest,solve(clone(cells),90));
  // 亂搬 30 次以後還是收得完
  const messy=clone(cells);
  for(let i=0;i<30&&toys(messy);i++){
    const from=[],to=[];
    messy.forEach((c,x)=>c.front.forEach((t,s)=>(t?from:to).push([x,s])));
    const any=a=>a[Math.floor(rand()*a.length)];
    move(messy,{from:any(from),to:any(to)});
  }
  solve(messy,90);
  // 只會「點一下」的小孩：亂點也會收完
  const taps=clone(cells);let n=0;
  while(toys(taps)&&n++<3000){
    const list=[];taps.forEach((c,x)=>c.front.forEach((t,s)=>t&&list.push([x,s])));
    const [x,s]=list[Math.floor(rand()*list.length)],j=shelfJump(taps,x,s);
    if(j)move(taps,j);
  }
  assert.equal(toys(taps),0,`tapping alone finishes L${L} deep=${deep}`);
}
assert.ok(games>=200);
// 慶祝中的格子不會被當成空位
const busy=[{front:[null,null,null],back:[],busy:true},{front:[{k:0},{k:1},null],back:[]}];
assert.equal(shelfFree(busy[0]),-1);assert.equal(shelfFree(busy[1]),2);
// 排版：每個玩具夠大、不會超出櫃子
for(const [W,H] of [[280,354],[327,430],[342,600],[596,740],[485,241]])for(let L=2;L<=12;L++){
  const n=shelfLevel(L).cells,g=shelfGrid(n,W,H);
  assert.ok(g.toy>=43,`${W}x${H} n${n} toy ${g.toy}`);
  assert.ok(g.cols*g.cw+(g.cols-1)*8<=W+.5&&g.rows*(g.ch+g.board)<=H+.5);
}
console.log(`Shelf tests passed: ${games} games, longest hint path ${longest} moves.`);
