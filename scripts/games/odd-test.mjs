import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
// 誰不一樣的純邏輯：關卡表不會變簡單、每題剛好一張不一樣、三題方式都不同、圖都存在、卡片夠大
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
const ctx=vm.createContext({GAMES:{},Math});
vm.runInContext(read('js/assets.js'),ctx);vm.runInContext(read('js/games/odd.js'),ctx);
const {oddLevel,oddRound,oddGrid,oddLook,GAMES}=ctx;
const WAYS=vm.runInContext('ODD_WAYS',ctx),HEADS=vm.runInContext('ODD_HEADS',ctx),ASSETS=vm.runInContext('ASSETS',ctx),FURS=vm.runInContext('ODD_FURS',ctx),GROUPS=vm.runInContext('ODD_ANIMALS',ctx),HUES=vm.runInContext('ODD_HUES',ctx);
assert.equal(typeof GAMES.odd,'function');assert.ok(GAMES.odd.lines.length>0);
const rng=seed=>{let s=seed;return ()=>((s=s*16807%2147483647)/2147483647)};
let prev={sum:0,lo:0,hi:0,n:[0,0,0]};
for(let L=2;L<=16;L++){
  const v=oddLevel(L),sum=v.n.reduce((a,b)=>a+b,0);
  assert.equal(v.n.length,3);
  assert.ok(sum>=prev.sum&&v.lo>=prev.lo&&v.hi>=prev.hi&&v.n.every((n,i)=>n>=prev.n[i]),`L${L} must not get easier`);
  assert.ok(v.n.every((n,i)=>!i||n>=v.n[i-1])&&v.n[2]<=20);
  assert.ok(Object.values(WAYS).filter(w=>w.d>=v.lo&&w.d<=v.hi).length>=3,'enough different ways');
  prev={...v,sum};
}
assert.equal(oddLevel(2).n[0],4);assert.equal(oddLevel(2).hi,1,'L2 is always totally different');
assert.equal(oddLevel(12).n[2],20);
const key=l=>JSON.stringify([l.id,l.hue||0,!!l.flip,l.turn||0,l.scale||1,l.wear||'']);
let rounds=0;const seen={};
for(let L=2;L<=14;L++)for(let s=0;s<60;s++){
  const rand=rng(L*733+s*29+5),lv=oddLevel(L),quiz=oddRound(L,rand);rounds++;
  assert.equal(quiz.length,3);assert.equal(new Set(quiz.map(q=>q.way)).size,3,'three different ways');
  quiz.forEach((q,i)=>{
    seen[q.way]=(seen[q.way]||0)+1;
    assert.equal(q.n,lv.n[i]);assert.ok(q.at>=0&&q.at<q.n);
    assert.ok(WAYS[q.way].d>=lv.lo&&WAYS[q.way].d<=lv.hi);
    assert.ok(!i||WAYS[q.way].d>=WAYS[quiz[i-1].way].d,'gets harder inside a round');
    assert.notEqual(key(q.base),key(q.odd),q.way+' must look different');
    for(const l of [q.base,q.odd]){
      assert.ok(ASSETS[l.id]?.img,l.id+' picture');
      if(l.wear)assert.ok(HEADS[l.id]&&ASSETS[l.wear],l.id+' can wear '+l.wear);
      const html=oddLook(l,true);assert.ok(html.includes(l.id)&&!/undefined|NaN/.test(html),html);
    }
    // 差異要看得出來
    if(q.way==='animal')assert.ok(!GROUPS.some(g=>g.includes(q.base.id)&&g.includes(q.odd.id)),'from two colour groups');
    if(q.way==='fur'){const g=FURS.find(f=>f.includes(q.base.id));assert.ok(g.includes(q.odd.id))}
    if(q.way==='hue'||q.way==='paint'){assert.ok(HUES[q.base.id]&&Math.abs(q.odd.hue)>=50)}
    if(['size','big','little'].includes(q.way)){const a=q.base.scale||1,b=q.odd.scale||1;assert.ok(Math.max(a,b)/Math.min(a,b)>=1.3)}
  });
}
assert.ok(rounds>=200);assert.equal(Object.keys(seen).length,Object.keys(WAYS).length,'every way is used');
// 排版：卡片夠大、不會超出去
for(const [W,H] of [[296,370],[351,470],[366,690],[620,850],[522,269]])for(const n of [4,6,9,12,16,20]){
  const g=oddGrid(n,W,H);
  assert.ok(Math.min(g.w,g.h)>=60,`${W}x${H} n${n} ${g.w}x${g.h}`);
  assert.ok(g.cols*g.w+(g.cols-1)*g.gap<=W+.5&&g.rows*(g.h+g.edge)+(g.rows-1)*g.gap<=H+.5,`${W}x${H} n${n} fits`);
}
console.log(`Odd tests passed: ${rounds} rounds, ways ${JSON.stringify(seen)}`);
