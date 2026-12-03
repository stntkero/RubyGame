import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
// 消防車滅火的純邏輯：關卡不變簡單、著火的位置、點附近也算、水柱弧線、房子和地點的資料
const ctx=vm.createContext({GAMES:{},Math,ASSETS:{cupcake:{img:'x.webp'}}});
vm.runInContext(readFileSync(new URL('../../js/games/fire.js',import.meta.url),'utf8'),ctx);
const {fireLevel,fireSpots,fireNear,fireArc,GAMES}=ctx,{FIRE_HOUSES,FIRE_PLACES,FIRE_PETS}=vm.runInContext('({FIRE_HOUSES,FIRE_PLACES,FIRE_PETS})',ctx);
assert.equal(typeof GAMES.fire,'function');
const rng=s=>()=>((s=s*16807%2147483647)/2147483647);

// 關卡：第一關很簡單，越後面越難、12 以後封頂；第一次就會的 L2 沒有復燃、沒有多出來的火、不用沖牆
{const v=fireLevel(2);assert.ok(v.flames===3&&v.hits<=4&&!v.late&&!v.relight&&!v.mud)}
let prev={flames:0,hits:0,late:0,relight:0,mud:0},total=0;
for(let L=2;L<=20;L++){
  const v=fireLevel(L);
  for(const k of Object.keys(prev))assert.ok(v[k]>=prev[k],`L${L} ${k} must not get easier`);
  const hits=(v.flames+v.late+v.relight)*(v.hits+v.mud);
  assert.ok(hits>=total);total=hits;
  assert.ok(v.flames+v.late<=10&&hits<=120,'not endless');
  prev=v;
}
assert.deepEqual({...fireLevel(12)},{...fireLevel(40)});
assert.equal(fireLevel(6).relight,0);assert.ok(fireLevel(8).relight>=1,'super challenge rounds relight');
// 念得出來的數字夠用
for(let L=2;L<=20;L++){const v=fireLevel(L);assert.ok(GAMES.fire.lines.includes('還有'+['一','兩','三','四','五','六','七','八','九','十'][v.flames+v.late-2]+'個'))}
for(const s of ['房子失火了！快噴水！','又燒起來了！快噴水！','火都滅了！謝謝消防車！'])assert.ok(GAMES.fire.lines.includes(s));

// 房子：每間都有至少三扇窗、夠多著火點，而且都在圖裡面、彼此不太擠；不會躲在消防車和雲梯後面（左下角）
for(const [id,h] of Object.entries(FIRE_HOUSES)){
  assert.ok(h.win.length>=3&&h.win.length<=FIRE_PETS.length,id);
  for(const [x,y,w,hh] of h.win)assert.ok(x>=0&&y>=0&&x+w<=400&&y+hh<=440&&w>=50&&hh>=50,id+' window');
  assert.ok(h.spots.length>=10,id+' spots');
  for(const [x,y] of h.spots){assert.ok(x>=40&&x<=360&&y>=80&&y<=420,id+' spot inside');assert.ok(!(x<150&&y>290),id+' spot hidden behind the ladder '+x+','+y)}
  h.spots.forEach((a,i)=>h.spots.forEach((b,j)=>{if(i<j)assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])>=48,id+' spots too close '+a+' / '+b)}));
  const svg=h.svg();assert.ok(svg.length>500&&!/undefined|NaN/.test(svg),id+' art');
}
assert.ok(FIRE_PLACES.length>=6);
assert.equal(new Set(FIRE_PLACES.map(p=>p.house)).size,FIRE_PLACES.length,'every place has its own house');
for(const p of FIRE_PLACES)assert.ok(FIRE_HOUSES[p.house]);

// 選位置：不重複、避開已經在燒的、火團之間有距離
for(let seed=1;seed<=200;seed++){
  const r=rng(seed*91),h=Object.values(FIRE_HOUSES)[seed%6],n=3+seed%5,got=fireSpots(h.spots,n,[],r);
  assert.equal(got.length,n);assert.equal(new Set(got).size,n);
  const more=fireSpots(h.spots,2,got,r);assert.equal(more.length,2);for(const s of more)assert.ok(!got.includes(s));
  if(n===3)got.forEach((a,i)=>got.forEach((b,j)=>{if(i<j)assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])>70,'first level flames are spread out')}));
}
assert.equal(fireSpots([[1,1]],3).length,1,'never loops forever');
assert.equal(fireSpots([],2).length,0);

// 點火焰附近也算，太遠不算，選最近的
{
  const a={x:100,y:100,r:30},b={x:170,y:100,r:30};
  assert.equal(fireNear([a,b],100,100),a);assert.equal(fireNear([a,b],145,100),b);assert.equal(fireNear([a,b],100,152),a,'near counts');
  assert.equal(fireNear([a,b],100,260),null);assert.equal(fireNear([],1,1),null);
}
// 水柱一定往上拱
for(let seed=1;seed<=200;seed++){
  const r=rng(seed*37),n={x:r()*300,y:200+r()*300},t={x:r()*400,y:r()*600},c=fireArc(n,t);
  assert.ok(c.y<Math.min(n.y,t.y),'arc goes up');assert.ok(c.x>=Math.min(n.x,t.x)-1&&c.x<=Math.max(n.x,t.x)+1);
}
console.log('fire tests passed');
