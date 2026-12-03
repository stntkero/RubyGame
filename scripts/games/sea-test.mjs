import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
// 海底尋寶的純邏輯：關卡表、藏東西、線索、提示一路走到全部找到
const ctx=vm.createContext({GAMES:{},Math});
vm.runInContext(readFileSync(new URL('../../js/games/sea.js',import.meta.url),'utf8'),ctx);
const {seaLevel,seaWide,seaHide,seaNear,seaNext,GAMES}=ctx,KINDS=vm.runInContext('SEA_KINDS',ctx);
const plain=v=>JSON.parse(JSON.stringify(v));
assert.equal(typeof GAMES.sea,'function');
assert.equal(GAMES.sea.lines.length,KINDS.length+1,'every animal and the chest can be named');
let seed=11;const rand=()=>((seed=seed*16807%2147483647)/2147483647);

// 關卡：格盤和要找的格數都不會變少；L=2 是 3×4；格盤最多 6×6；橫的最多五列
let prev={cells:0,find:0,items:0};
for(let L=2;L<=30;L++){
  const v=seaLevel(L),now={cells:v.w*v.h,find:v.sizes.reduce((a,b)=>a+b),items:v.sizes.length};
  assert.ok(now.cells>=prev.cells&&now.find>=prev.find&&now.items>=prev.items,`L${L} must not get easier`);
  assert.ok(v.w<=6&&v.h<=6&&now.find<now.cells*.7);
  const wide=seaWide(v);assert.ok(wide.h<=5&&Math.abs(wide.w*wide.h-now.cells)<=2);
  prev=now;
}
assert.deepEqual(plain(seaLevel(2)),{w:3,h:4,sizes:[2,1,1]});

for(let t=0;t<400;t++){
  let lv=seaLevel(2+t%13);if(t%3===2)lv=seaWide(lv);
  const items=seaHide(lv,rand),used=new Set();
  assert.deepEqual(plain(items.slice(0,-1).map(i=>i.cells.length)),plain(lv.sizes));
  assert.equal(items.at(-1).id,'sea_chest','the chest is always there');
  assert.equal(new Set(items.map(i=>i.id)).size,items.length,'no animal twice');
  for(const it of items){
    assert.equal(it.cells.length,it.w*it.h);assert.ok(it.x+it.w<=lv.w&&it.y+it.h<=lv.h);
    it.cells.forEach((c,k)=>{assert.equal(c,it.x+k%it.w+(it.y+Math.floor(k/it.w))*lv.w);assert.ok(!used.has(c),'no overlap');used.add(c)});
  }
  // 線索：真的是最近的、方向對、冷熱對
  const hidden=[...used];
  for(let i=0;i<lv.w*lv.h;i++){
    const near=seaNear(lv.w,hidden,i),dist=c=>Math.hypot(c%lv.w-i%lv.w,Math.floor(c/lv.w)-Math.floor(i/lv.w));
    assert.equal(near.far,Math.min(...hidden.map(dist)));
    assert.ok(hidden.includes(i+near.dx+near.dy*lv.w),'arrow points at something hidden');
    assert.equal(near.d,near.far<=1?1:near.far<2?2:3);
  }
  assert.equal(seaNear(lv.w,[],0),null);
  // 先亂開幾格，再只照提示走：每一步都有收穫、一隻找完才換下一隻
  const open=new Set();for(let k=0;k<5;k++)open.add(Math.floor(rand()*lv.w*lv.h));
  for(let n=0;;n++){
    const c=seaNext(items,open);
    if(c<0)break;
    assert.ok(!open.has(c)&&used.has(c));
    const half=items.filter(it=>it.cells.some(q=>open.has(q))&&it.cells.some(q=>!open.has(q)));
    if(half.length)assert.ok(half.some(it=>it.cells.includes(c)),'finish the half-found one first');
    open.add(c);assert.ok(n<40);
  }
  assert.ok([...used].every(c=>open.has(c)));
}
console.log('Sea tests passed: levels, hiding places, clues, hints.');
