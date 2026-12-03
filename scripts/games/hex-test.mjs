import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
// 疊疊六角的純邏輯：關卡表不會變簡單、蜂巢相鄰正確、翻飛一定會停而且片數不變、提示走得完、亂放也不會卡死
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
const ctx=vm.createContext({GAMES:{},Math});
vm.runInContext(read('js/games/hex.js'),ctx);
const {hexLevel,hexCells,hexRun,hexNext,hexFlip,hexRipe,hexPlay,hexBest,hexDeal,hexWand,hexFit,hexFor,GAMES}=ctx;
assert.equal(typeof GAMES.hex,'function');
assert.ok(GAMES.hex.lines.length>0);
const rng=seed=>{let s=seed;return ()=>((s=s*16807%2147483647)/2147483647)};
const count=b=>{const m={};b.flat().forEach(c=>m[c]=(m[c]||0)+1);return m};
// 關卡表
let prev={colors:0,need:0,goal:0,mix:0,tall:[0,0]};
for(let L=2;L<=16;L++){
  const v=hexLevel(L);
  for(const k of ['colors','need','goal','mix'])assert.ok(v[k]>=prev[k],`L${L} ${k} must not get easier`);
  assert.ok(v.tall[0]>=prev.tall[0]&&v.tall[1]>=prev.tall[1]&&v.colors<=6);
  for(const cols of v.boards)cols.forEach((n,i)=>i&&assert.equal((n+cols[i-1])%2,1,'neighbouring columns interlock'));
  prev=v;
}
assert.equal(hexLevel(2).colors,2);assert.equal(hexLevel(2).need,5);assert.equal(hexLevel(2).mix,1);
// 蜂巢：相鄰互相對稱、中間有六個鄰居
for(let L=2;L<=12;L++)for(const cols of hexLevel(L).boards){
  const cells=hexCells(cols);
  assert.equal(cells.length,cols.reduce((a,b)=>a+b));
  cells.forEach((c,i)=>{
    assert.ok(c.near.length>=2&&c.near.length<=6);
    for(const j of c.near){assert.ok(cells[j].near.includes(i));assert.ok(Math.abs(Math.hypot(c.x-cells[j].x,c.y-cells[j].y)-Math.sqrt(3))<.01)}
  });
}
// 每種螢幕都有一個格子夠大的蜂巢（手指好點），而且放得下
for(const [W,H] of [[296,466],[351,565],[366,742],[744,922],[643,273]])for(let L=2;L<=14;L++){
  const lv=hexLevel(L),fits=lv.boards.map(b=>hexFit(b,lv.goal,W,H)),R=Math.max(...fits.map(f=>f.R));
  assert.ok(R*1.56*.82>=34&&R*1.8>=44,`${W}x${H} L${L}: cell radius ${R}`);
  for(const f of fits)assert.ok(f.R>18&&f.R*f.bw<=W,`${W}x${H} L${L} fits`);
}
const seven=hexCells([2,3,2]);
assert.equal(seven.filter(c=>c.near.length===6).length,1);
// 基本規則：同色翻過去、翻到整疊同色的那邊、疊夠高就開花
const mid=seven.findIndex(c=>c.near.length===6),side=seven[mid].near[0];
const b0=seven.map(()=>[]);b0[mid]=[0,1,1];b0[side]=[1];
const m0=hexNext(b0,seven);
assert.deepEqual([m0.from,m0.to,m0.n,m0.c],[mid,side,2,1]);
assert.equal(hexNext(seven.map((_,i)=>i===mid?[0]:i===side?[1]:[]),seven),null);
assert.equal(hexPlay(b0.map((p,i)=>i===mid?[]:p),seven,3,mid,[0,1,1]).cleared,1);
// 只點空格：挑得到最適合那一格的一疊；托盤空了就沒有
assert.equal(hexFor(seven.map((_,i)=>i===mid?[0,0,0]:[]),seven,5,[[1,1],[0,0],null],side),1);
assert.equal(hexFor(seven.map(()=>[]),seven,5,[null,null,null],side),-1);
assert.equal(hexWand([[0],[0,1,0],[],[1,1,1,1]]),1);
// 亂放：翻飛一定會停、片數不變；滿了魔法棒一定救得回來
let placed=0,wands=0;
for(let L=2;L<=14;L++)for(let k=0;k<25;k++){
  const rand=rng(L*777+k+1),lv=hexLevel(L),cells=hexCells(lv.boards[k%lv.boards.length]);
  let board=cells.map(()=>[]),cleared=0,tray=[null,null,null];
  for(let n=0;n<150&&cleared<lv.goal;n++){
    if(tray.every(p=>!p)){
      tray=hexDeal(board,lv,rand);
      for(const p of tray){assert.ok(p.length>=lv.tall[0]&&p.length<=lv.tall[1]);assert.ok(p.every(c=>c>=0&&c<lv.colors))}
    }
    const ps=tray.map((p,i)=>p?i:-1).filter(i=>i>=0),es=board.map((p,i)=>p.length?-1:i).filter(i=>i>=0);
    assert.ok(es.length>0,'there is always room');
    const pile=ps[Math.floor(rand()*ps.length)],cell=es[Math.floor(rand()*es.length)];
    let b=board.slice();b[cell]=tray[pile].slice();
    const all=count(b);let steps=0,m;
    while((m=hexNext(b,cells))){b=hexFlip(b,m);assert.ok(++steps<60,'flips must stop');assert.deepEqual(count(b),all,'no tile lost')}
    const r=hexPlay(board,cells,lv.need,cell,tray[pile]);
    assert.equal(hexRipe(r.board,lv.need),-1);
    board=r.board;cleared+=r.cleared;tray[pile]=null;placed++;
    while(board.filter(p=>!p.length).length<=1){board=board.slice();board[hexWand(board)]=[];wands++}
  }
  assert.ok(cleared>=lv.goal,`L${L}: random play still finishes`);
}
// 照提示玩：不會拖太久，而且提示一定放在空格
let games=0;
for(let L=2;L<=14;L++)for(let k=0;k<20;k++){
  const rand=rng(L*991+k+1),lv=hexLevel(L),cells=hexCells(lv.boards[k%lv.boards.length]);
  let board=cells.map(()=>[]),cleared=0,tray=[null,null,null],n=0;
  while(cleared<lv.goal){
    if(tray.every(p=>!p))tray=hexDeal(board,lv,rand);
    const m=hexBest(board,cells,lv.need,tray);
    assert.ok(m&&tray[m.pile]&&!board[m.cell].length);
    const only=tray.findIndex(p=>p),o=hexBest(board,cells,lv.need,tray,only);
    assert.equal(o.pile,only);
    const r=hexPlay(board,cells,lv.need,m.cell,tray[m.pile]);
    board=r.board;cleared+=r.cleared;tray[m.pile]=null;
    assert.ok(++n<=(L<6?18:36),`L${L} takes ${n} placements`);
    while(board.filter(p=>!p.length).length<=1){board=board.slice();board[hexWand(board)]=[]}
  }
  games++;
}
assert.ok(games>=200);
console.log(`Hex tests passed: ${games} hinted games finished, ${placed} random placements, ${wands} wand rescues.`);
