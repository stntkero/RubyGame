import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
// 太空露比的純邏輯：關卡表（不會變簡單）、每一波星星（都在畫面裡、一直有得撿、道具輪流來）
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
const ctx=vm.createContext({GAMES:{},Math});
vm.runInContext(read('js/assets.js')+read('js/data.js')+read('js/games/rocket.js'),ctx);
const {rocketLevel,rocketWave,GAMES}=ctx,get=s=>vm.runInContext(s,ctx);
assert.equal(typeof GAMES.rocket,'function');
const THEMES=get('ROCKET_THEMES'),FRIENDS=get('ROCKET_FRIENDS'),POWERS=get('ROCKET_POWERS'),SHAPES=get('ROCKET_SHAPES'),ASSETS=get('ASSETS'),THINGS=get('THINGS');
for(const t of THEMES)for(const id of [t.planet,...t.far])assert.ok(ASSETS[id],id);
for(const id of FRIENDS)assert.ok(THINGS.some(t=>t.id===id),id+' needs a spoken name');
assert.equal(new Set([2,3,4,5,6].map(L=>THEMES[L%THEMES.length].planet)).size,5,'different planet every round');

let p=null;
for(let L=2;L<=30;L++){
  const v=rocketLevel(L);
  assert.ok(v.goal>=8&&v.goal<=20&&v.rocks>=1&&v.drop>=1&&v.pull>.5);
  for(const s of v.shapes)assert.ok(SHAPES[s],s);
  if(p){
    const up=k=>assert.ok(v[k]>=p[k],`L${L} ${k} must not get easier`),down=k=>assert.ok(v[k]<=p[k],`L${L} ${k} must not get easier`);
    ['goal','speed','rocks','rockSize','rockSpeed','rockDrift'].forEach(up);['pull','assist','rockEvery','drop'].forEach(down);
  }
  p=v;
}
assert.equal(rocketLevel(2).goal,10);assert.equal(rocketLevel(12).goal,20);
assert.deepEqual(rocketLevel(12),rocketLevel(99),'capped');
assert.ok(rocketLevel(2).rocks===1&&rocketLevel(2).rockDrift===0&&rocketLevel(2).ufoEvery===0,'first level is gentle');

for(let L=2;L<=14;L++)for(let run=0;run<200;run++){
  const first=rocketWave(0,L);
  assert.equal(first.length,1);assert.equal(first[0].k,'star');assert.equal(first[0].cx,.5);
  let stars=0;const seen=new Set();
  for(let i=1;i<40;i++){
    const wave=rocketWave(i,L);
    assert.ok(wave.length>=1&&wave.length<=5);
    for(const it of wave){
      assert.ok(it.cx>=.2&&it.cx<=.8&&Math.abs(it.dx)<=.8&&it.dy>=0&&it.dy<=2,'inside the screen');
      if(it.k==='star')stars++;else{assert.ok(POWERS.includes(it.k),it.k);seen.add(it.k)}
    }
  }
  assert.ok(stars>=rocketLevel(L).goal*1.5,'always plenty of stars');
  assert.equal(seen.size,3,'every power-up shows up');
}
console.log('Rocket tests passed: level table, waves, power-ups.');
