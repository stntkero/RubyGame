import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
// 數字接龍的純邏輯：關卡表、遮蓋關係、出題一定接得到底、牌堆一定會翻到能接的、排版不超出
const ctx=vm.createContext({GAMES:{},Math});
vm.runInContext(readFileSync(new URL('../../js/games/cards.js',import.meta.url),'utf8'),ctx);
const {cdLevel,cdSlots,cdOpen,cdChain,cdMake,cdDraw,cdFit,GAMES}=ctx,LEVELS=vm.runInContext('CD_LEVELS',ctx),RATIO=vm.runInContext('CD_RATIO',ctx);
// vm 裡的陣列是另一個 realm，用 JSON 比較
const same=(a,b,msg)=>assert.equal(JSON.stringify(a),JSON.stringify(b),msg);
const rng=seed=>()=>((seed=seed*16807%2147483647)/2147483647);
assert.equal(typeof GAMES.cards,'function');
assert.equal(GAMES.cards.lines.length,10);
// 關卡不會變簡單；同一關的每種排法張數一樣
const count=shape=>shape.flat().reduce((a,b)=>a+b,0);
let prev={n:0,max:0,useful:1,run:99};
for(let L=2;L<=14;L++){
  const lv=cdLevel(L),n=count(lv.shapes[0]),run=lv.run||99;
  for(const s of lv.shapes)assert.equal(count(s),n,`L${L} every layout has the same number of cards`);
  assert.ok(n>=prev.n&&lv.max>=prev.max&&lv.useful<=prev.useful&&run<=prev.run,`L${L} must not get easier`);
  assert.ok(n<=18&&lv.max<=10);
  prev={n,max:lv.max,useful:lv.useful,run};
}
assert.equal(count(cdLevel(2).shapes[0]),6);assert.equal(count(cdLevel(12).shapes[0]),18);
// 遮蓋：金字塔的後排被前面兩張蓋住；前排都是開的；每組最前面一定可以點
for(const [,shapes] of LEVELS)for(const shape of shapes){
  const cards=cdSlots(shape),gone=cards.map(()=>false);
  cards.forEach(c=>c.by.forEach(j=>assert.ok(cards[j].g===c.g&&cards[j].r===c.r+1)));
  shape.forEach((rows,g)=>rows.forEach((n,r)=>{
    const row=cards.filter(c=>c.g===g&&c.r===r);
    if(r===rows.length-1)assert.ok(row.every(c=>!c.by.length));
    else assert.ok(row.some(c=>c.by.length),'front row covers something');
  }));
  let left=cards.length;
  while(left){const o=cdOpen(cards,gone);assert.ok(o.length);gone[o[0]]=true;left--}
}
same(cdSlots([[2,3]]).slice(0,2).map(c=>c.by.length),[2,2]);
// 出題＋照提示玩完
const draws=[];
for(let L=2;L<=14;L++){
  let total=0;const N=220;
  for(let k=0;k<N;k++){
    const rand=rng(L*977+k+1),{cards,first,max,run,useful}=cdMake(L,rand),gone=cards.map(()=>false);
    assert.ok(cards.every(c=>c.n>=1&&c.n<=max)&&first>=1&&first<=max);
    if(L===2)same(cards.map(c=>c.n).sort((a,b)=>a-b),[2,3,4,5,6,7],"first level just counts up");
    if(!run&&L<5)assert.equal(cdChain(cards,gone,first,{n:20000}).length,cards.length,`L${L} can be cleared without the pile`);
    let base=first,left=cards.length,moves=0,missed=false,dry=0;
    while(left){
      const [i]=cdChain(cards,gone,base);moves++;
      if(i!==undefined){
        assert.equal(Math.abs(cards[i].n-base),1);assert.ok(!gone[i]&&cards[i].by.every(j=>gone[j]));
        gone[i]=true;base=cards[i].n;left--;missed=false;dry=0;
      }else{
        base=cdDraw(cards,gone,base,max,missed?1:useful,rand);total++;dry++;
        assert.ok(base>=1&&base<=max,'draw is a real card');
        missed=!cdOpen(cards,gone).some(j=>Math.abs(cards[j].n-base)===1);
        assert.ok(dry<=2,'never more than one useless card in a row');
      }
      assert.ok(moves<80,`L${L} must finish`);
    }
  }
  draws.push(total/N);
}
// 隨便翻牌堆也翻得到東西（就算現在已經有能接的牌）
for(let k=0;k<300;k++){
  const rand=rng(k+5),{cards,max}=cdMake(2+k%12,rand),gone=cards.map(()=>false),base=1+(rand()*max|0);
  const n=cdDraw(cards,gone,base,max,rand(),rand);assert.ok(n>=1&&n<=max);
}
// 排版：每張牌都在桌面裡，前後排有重疊但露得出來
for(const [W,H] of [[323,390],[268,300],[338,520],[390,245],[700,700]])for(const [,shapes] of LEVELS)for(const shape of shapes){
  const cards=cdSlots(shape),{w,h,pos}=cdFit(shape,cards,W,H,190);
  assert.ok(w>=40,'cards stay tappable '+[W,H,w]);assert.ok(Math.abs(h/w-RATIO)<1e-9);
  for(const [x,y] of pos)assert.ok(x>=-.01&&y>=-.01&&x+w<=W+.01&&y+h<=H+.01,'inside the table');
  cards.forEach((c,i)=>c.by.forEach(j=>assert.ok(pos[j][1]-pos[i][1]>=h*.49&&pos[j][1]-pos[i][1]<h)));
}
console.log('cards tests passed: layouts, deals, hints clear the table. draws per level',draws.map(v=>v.toFixed(1)).join(' '));
