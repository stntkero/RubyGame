import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
// 轉螺絲的純邏輯：關卡表不會變簡單、板子和螺絲的位置合理、每一題都拆得完、提示走得完、亂拆也不會卡死
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
const ctx=vm.createContext({GAMES:{},Math});
vm.runInContext(read('js/games/screw.js'),ctx);
const {screwLevel,screwMake,screwPlate,screwInside,screwEdge,screwCover,screwLids,screwRoute,screwNextBox,screwBest,screwFaceSpot,GAMES}=ctx;
const [SHAPES,RADII,W,H,SIZES,GIFTS]=['SCREW_SHAPES','SCREW_RADII','SCREW_W','SCREW_H','SCREW_SIZES','SCREW_GIFTS'].map(n=>vm.runInContext(n,ctx));
assert.equal(typeof GAMES.screw,'function');assert.ok(Array.isArray(GAMES.screw.lines));
const rng=seed=>{let s=seed%2147483647||1;return ()=>((s=s*16807%2147483647)/2147483647)};
// 驚喜都有名字可以念（THINGS 裡的）
const data=vm.createContext({});vm.runInContext(read('js/data.js'),data);
const names=vm.runInContext('THINGS.map(t=>t.id)',data);
for(const id of GIFTS)assert.ok(names.includes(id),id+' needs a name');
// 關卡表：同一個難度越後面越難（不變簡單）
for(const d of [1,2,3]){
  let prev={plates:0,screws:0,colors:0,cover:0};
  for(let L=d*2;L<=d*2+16;L++){
    const v=screwLevel(L,d);
    for(const k of Object.keys(prev))assert.ok(v[k]>=prev[k],`d${d} L${L} ${k} must not get easier`);
    assert.ok(v.screws>=v.plates*2&&v.screws<=v.plates*3,'two or three screws per plate');
    if(v.colors>1)assert.equal(v.screws%3,0,'boxes hold three');
    prev=v;
  }
}
assert.deepEqual({...screwLevel(2,1)},{plates:2,screws:4,colors:1,cover:0});
assert.ok(screwLevel(4,2).colors>=2);
// 形狀：螺絲都在板子裡面、離邊邊有距離、彼此隔開
const pairs=new Set();for(const d of [1,2,3])for(let L=d*2;L<=d*2+16;L++){const v=screwLevel(L,d);pairs.add(v.plates+':'+v.screws)}
for(const kind of Object.keys(SHAPES))for(const pair of pairs){
  const [plates,screws]=pair.split(':').map(Number),size=SIZES[plates]*.95,r=RADII[screws],p=screwPlate(kind,size,.2,screws>plates*2?3:2);
  assert.ok(r&&size,'every level has a plate size and a screw size');
  p.at.forEach(([x,y],i)=>{
    assert.ok(screwInside(p.poly,x,y),`${kind} screw ${i} inside`);
    assert.ok(screwEdge(p.poly,x,y)>r*.75,`${kind}@${pair} screw ${i} too close to the edge ${screwEdge(p.poly,x,y)/r}`);
    p.at.slice(0,i).forEach(([a,b])=>assert.ok(Math.hypot(a-x,b-y)>r*2,`${kind}@${pair} screws apart ${Math.hypot(a-x,b-y)/r}`));
  });
  assert.ok(screwFaceSpot(screwPlate(kind,size,.1,2),r),`${kind}@${pair} has room for a face`);
}
// 模擬：照 choose 的順序拆（板子不會晃的模型），盒子和暫存都照規則走
function play(m,choose){
  const left=m.screws.slice(),rest=m.boxes.slice(),boxes=[],slots=[];let most=0,moves=0,boxed=0;
  const many=m.boxes.length>1,off=p=>!left.some(s=>m.plates[s.plate]===p);
  const open=i=>{boxes[i]={hue:rest.shift(),used:0,n:m.per}};
  open(0);if(many)open(1);
  const put=s=>{
    const i=screwRoute(boxes,s.hue);
    if(i<0){slots.push(s);most=Math.max(most,slots.length);return}
    const b=boxes[i];b.used++;boxed++;
    if(b.used===b.n&&rest.length){
      const hue=rest.splice(screwNextBox(rest,slots.map(x=>x.hue)),1)[0];
      boxes[i]={hue,used:0,n:m.per};
      for(let again=true;again;){again=false;const k=slots.findIndex(x=>screwRoute(boxes,x.hue)>=0);if(k>=0){again=true;put(slots.splice(k,1)[0])}}
    }
  };
  while(left.length){
    const s=choose(m,left,boxes,off);
    assert.ok(s&&!screwLids(m.plates,s,off).length,'picked screw must be reachable');
    left.splice(left.indexOf(s),1);put(s);moves++;
  }
  assert.equal(boxed,m.screws.length,'every screw ends in a box');assert.equal(slots.length,0);
  return {most,moves};
}
const hint=(m,left,boxes,off)=>screwBest(m.plates,left,boxes,off)?.s;
let worst=0,t0=Date.now(),cards=0,slow=0;
for(const d of [1,2,3])for(let L=d*2;L<=14;L++)for(let k=0;k<12;k++){
  const rand=rng(L*1009+k*77+d),lv=screwLevel(L,d),t1=Date.now(),m=screwMake(lv,rand);
  slow=Math.max(slow,Date.now()-t1);cards++;
  assert.equal(m.plates.length,lv.plates);assert.equal(m.screws.length,lv.screws);
  assert.equal(new Set(m.screws.map(s=>s.hue)).size,lv.colors);
  // 每種顏色的螺絲剛好裝滿自己的盒子
  for(const hue of new Set(m.boxes))assert.equal(m.screws.filter(s=>s.hue===hue).length,m.boxes.filter(b=>b===hue).length*m.per);
  m.plates.forEach((p,i)=>{
    assert.ok(p.x+p.box[0]>=2&&p.x+p.box[2]<=W-2&&p.y+p.box[1]>=2&&p.y+p.box[3]<=H-2,`${p.kind} inside the wall`);
    assert.ok(m.screws.filter(s=>s.plate===i).length>=2);
  });
  m.screws.forEach((s,i)=>{
    m.screws.slice(0,i).forEach(b=>assert.ok(Math.hypot(s.x-b.x,s.y-b.y)>m.r*1.69,'screws must not touch'));
    m.plates.forEach((p,j)=>{if(j>s.plate){const c=screwCover(p,s.x,s.y,m.r*1.1);assert.ok(c<.12||c>.7,'no half hidden screws '+c)}});
  });
  const covered=m.screws.filter(s=>screwLids(m.plates,s).length).length;
  assert.ok(covered>=Math.min(1,lv.cover),`L${L} must have something on top`);
  assert.equal(play(m,hint).moves,lv.screws);
  worst=Math.max(worst,play(m,hint).most);
  for(let n=0;n<4;n++)play(m,(q,left,boxes,off)=>{const free=left.filter(s=>!screwLids(q.plates,s,off).length);return free[Math.floor(rand()*free.length)]});
}
console.log(`Screw tests passed: ${cards} puzzles, hint used at most ${worst} spare slots, slowest puzzle ${slow}ms, total ${Date.now()-t0}ms.`);
