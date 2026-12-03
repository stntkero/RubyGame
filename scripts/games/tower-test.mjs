import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
// 疊蛋糕的純邏輯：關卡不變簡單、擺動連續而且一定會經過正中間、亂放也不會輸、照提示放一定全部完美
const ctx=vm.createContext({GAMES:{},Math});
vm.runInContext(readFileSync(new URL('../../js/games/tower.js',import.meta.url),'utf8'),ctx);
const {towerLevel,towerSwing,towerDrop,towerMix,GAMES}=ctx,CAKES=vm.runInContext('TOWER_CAKES',ctx);
assert.equal(typeof GAMES.tower,'function');
assert.ok(GAMES.tower.lines.length>0);
const rng=s=>()=>((s=s*16807%2147483647)/2147483647);

// 關卡表
assert.equal(towerLevel(2).n,6);assert.equal(towerLevel(12).n,12);assert.ok(towerLevel(2).guide);
let prev=null;
for(let L=2;L<=20;L++){
  const v=towerLevel(L);
  if(prev){
    assert.ok(v.n>=prev.n&&v.period<=prev.period&&v.snap<=prev.snap&&v.perfect<=prev.perfect&&v.floor<=prev.floor,`L${L} must not get easier`);
    assert.ok(!v.guide||prev.guide);
  }
  assert.ok(v.n<=12&&v.period>=2&&v.perfect>=.06-1e-9&&v.snap>v.perfect-1e-9&&v.floor>=.35-1e-9);
  prev=v;
}
assert.deepEqual({...towerLevel(12)},{...towerLevel(30)},'curve is capped');
assert.ok(CAKES.length>=8);
for(const k of CAKES)for(const c of [k.cap,k.sponge,k.fill,k.fruit])assert.match(c,/^#[0-9A-F]{6}$/i);
assert.equal(towerMix('#000000','#ffffff',.5),'#808080');

// 每一關的天空、桌布：顏色都寫對，連續四關不重複
{
  const S=vm.runInContext('TOWER_SCENES',ctx),N=vm.runInContext('TOWER_NIGHT',ctx);
  assert.equal(new Set(S.map(s=>s.cloth)).size,4);assert.equal(new Set(S.map(s=>s.top)).size,4);
  for(const s of [...S,N]){assert.equal(s.sky.length,2);assert.equal(s.hill.length,3);for(const c of [...s.sky.flat(),...s.hill])assert.match(c,/^#[0-9A-F]{6}$/i)}
}
// 擺動：-1～1、連續、每半趟都經過 0，而且停在完美範圍裡的時間夠小孩（和自動試玩）按得到
for(let L=2;L<=14;L++){
  const v=towerLevel(L);let cross=0,last=towerSwing(v,0),inside=0,best=0;
  for(let t=.01;t<v.period*3;t+=.01){
    const x=towerSwing(v,t);
    assert.ok(Math.abs(x)<=1+1e-9);assert.ok(Math.abs(x-last)<.05,'smooth');
    if(x*last<0)cross++;
    inside=Math.abs(x)*.85<v.perfect?inside+.01:0;best=Math.max(best,inside);
    last=x;
  }
  assert.ok(cross>=5,'passes the middle');assert.ok(best>=.06,`L${L} perfect window ${best}`);
}
// 一放下的結果
const v2=towerLevel(2);
assert.equal(towerDrop(0,1,v2).kind,'perfect');assert.equal(towerDrop(v2.snap,1,v2).kind,'good');
assert.equal(towerDrop(.5,1,v2).kind,'cut');assert.equal(towerDrop(.95,1,v2).kind,'miss');assert.equal(towerDrop(-.95,1,v2).kind,'miss');
{const a=towerDrop(.4,1,towerLevel(10)),b=towerDrop(-.4,1,towerLevel(10));assert.ok(Math.abs(a.w-.6)<1e-9&&Math.abs(a.x-.2)<1e-9&&Math.abs(b.x+.2)<1e-9)}

// 亂放 300 次：寬度永遠不會太窄、每層都壓在下面那層上、塔不會歪出第一層的範圍、一定疊得完
for(let seed=1;seed<=300;seed++){
  const rand=rng(seed*77+1),L=2+seed%13,v=towerLevel(L);let w=1,x=0,n=0,tries=0;
  while(n<v.n){
    assert.ok(++tries<4000,'must always finish');
    const r=towerDrop((rand()*2-1)*.85-x,w,v);
    if(r.kind==='miss')continue;
    assert.ok(r.w>=v.floor-.02-1e-9&&r.w<=1,`width ${r.w}`);
    assert.ok(Math.abs(r.x)+r.w/2<=w/2+.05,'stays on the layer below');
    x+=r.x;w=r.w;n++;
    assert.ok(Math.abs(x)+w/2<=.5+.04*v.n,'tower stays near the plate');
  }
}
// 照提示（完美範圍的 3/4 以內）放：全部完美，寬度不會變小
for(let seed=1;seed<=200;seed++){
  const rand=rng(seed*31+5),v=towerLevel(2+seed%12);let w=1;
  for(let i=0;i<v.n;i++){const r=towerDrop((rand()*2-1)*v.perfect*.75,w,v);assert.equal(r.kind,'perfect');assert.ok(r.w>=w);w=r.w}
}
console.log('Tower tests passed: levels, swing, drops, 300 random towers.');
