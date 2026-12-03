import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
// 拍拍軟糖怪的純邏輯：關卡不變簡單、每一關的名單剛好、花不會種在一起也不會種到外面
const ctx=vm.createContext({GAMES:{},Math});
vm.runInContext(readFileSync(new URL('../../js/games/garden.js',import.meta.url),'utf8'),ctx);
const {gardenLevel,gardenPlan,gardenSpot,GAMES}=ctx;
assert.equal(typeof GAMES.garden,'function');
assert.ok(GAMES.garden.lines.length>0);
const rng=s=>()=>((s=s*16807%2147483647)/2147483647);

// 關卡表
let prev=null;
for(let L=2;L<=20;L++){
  const v=gardenLevel(L);
  if(prev){
    assert.ok(v.n>=prev.n&&v.max>=prev.max&&v.cross<=prev.cross&&v.gap<=prev.gap+1e-9&&v.big>=prev.big&&v.hole>=prev.hole&&v.brolly>=prev.brolly&&v.peek<=prev.peek&&v.grow<=prev.grow,`L${L} must not get easier`);
  }
  assert.ok(v.n<=16&&v.max<=5&&v.cross>=6&&v.gap>.4&&v.peek>=.45);
  assert.ok(v.hole+v.brolly<=v.n-1&&v.big<=v.n-1);
  prev=v;
}
assert.deepEqual({...gardenLevel(12)},{...gardenLevel(40)},'curve is capped');
// 普通第一關：全部走路、拍一下就好，只有最後一隻是大隻的
{
  const v=gardenLevel(2),p=gardenPlan(v,rng(5));
  assert.ok(v.max<=2&&v.cross>=12);
  assert.ok(p.every(g=>g.way==='walk')&&p.slice(0,-1).every(g=>g.hp===1)&&p.at(-1).hp===3);
}
// 季節：顏色都寫對（連夜晚）
{
  const S=vm.runInContext('GARDEN_SCENES',ctx),N=vm.runInContext('GARDEN_NIGHT',ctx);
  assert.ok(S.length>=4&&N.every(s=>s.night)&&S.every(s=>!s.night));
  for(const s of [...S,...N]){assert.equal(s.sky.length+s.grass.length+s.bloom.length+s.sun.length,12);for(const c of [...s.sky,...s.hill,...s.grass,...s.road,...s.bloom,...s.sun,s.blade,...s.hedge])assert.match(c,/^#[0-9A-F]{6}([0-9A-F]{2})?$/i)}
}
// 名單：數量對、相鄰顏色不同、大隻／洞／傘的數量對
for(let seed=1;seed<=300;seed++){
  const v=gardenLevel(2+seed%13),p=gardenPlan(v,rng(seed*91+7));
  assert.equal(p.length,v.n);
  assert.equal(p.filter(g=>g.way==='hole').length,v.hole);assert.equal(p.filter(g=>g.way==='brolly').length,v.brolly);
  assert.equal(p.slice(0,-1).filter(g=>g.hp>1).length,v.big);
  p.forEach((g,i)=>{assert.ok(g.c>=0&&g.c<4&&g.hp>=1&&g.hp<=3);if(i)assert.notEqual(g.c,p[i-1].c)});
  // 總共要拍的次數不會太多（超級挑戰 90 秒內玩得完）
  assert.ok(p.reduce((a,g)=>a+g.hp+(g.way==='brolly'?1:0),0)<=45);
}
// 種花：都在草地裡；各種畫面比例都不會擠在一起
for(const ratio of [.35,.9,1.1,1.4])for(let seed=1;seed<=100;seed++){
  const rand=rng(seed*13+1),v=gardenLevel(2+seed%13),flowers=[];
  for(let i=0;i<v.n;i++){
    // 故意都打在差不多的地方
    const min=Math.min(.17,ratio<.5?.07:.15),at=gardenSpot(flowers,.5+rand()*.1,.3+rand()*.1,ratio,min);
    assert.ok(at.u>=.09&&at.u<=.91&&at.d>=.12&&at.d<=.9,'on the lawn');
    if(ratio>=.9)for(const f of flowers)assert.ok(Math.hypot(f.u-at.u,(f.d-at.d)*ratio)>=min-1e-9,'flowers do not overlap');
    flowers.push(at);
  }
}
console.log('Garden tests passed: levels, 300 casts, flower spots.');
