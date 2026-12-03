import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
// 魔法洞洞的純邏輯：關卡表（不會變簡單、一定吃得完）、題材輪替、擺放（在框裡、不擠在一起、不壓到洞的起點）
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const ctx=vm.createContext({GAMES:{},Math,shuffle});
vm.runInContext(read('js/assets.js')+read('js/games/hole.js'),ctx);
const {holeLevel,holeItems,holeLayout,GAMES}=ctx,get=s=>vm.runInContext(s,ctx),holeTheme=get('holeTheme');
assert.equal(typeof GAMES.hole,'function');
const THEMES=get('HOLE_THEMES'),SIZE=get('HOLE_SIZE'),R=get('HOLE_R'),ASSETS=get('ASSETS'),FLOOR=get('HOLE_FLOOR');
for(const t of THEMES){
  assert.equal(typeof FLOOR[t.floor],'function',t.floor);
  assert.equal(t.tiers.length,4);
  for(const id of t.tiers.flat())assert.ok(ASSETS[id]?.img,id+' has a picture');
  assert.equal(new Set(t.tiers.flat()).size,t.tiers.flat().length,t.floor+' ids are unique');
}
for(const id of [...get('[...HOLE_ANIMALS]'),...get('[...HOLE_CARS]')])assert.ok(ASSETS[id],id);
// 到了那一級的洞，一定比那種大小的東西寬
SIZE.forEach((s,i)=>assert.ok(R[i]*2>s*1.2,'hole fits size '+i));
const sum=a=>a.reduce((x,y)=>x+y,0);
let p=null;
for(let L=2;L<=30;L++){
  const v=holeLevel(L),n=sum(v.tiers);
  assert.equal(v.need.length,v.tiers.length-1);
  if(p){
    assert.ok(n>=sum(p.tiers)&&v.tiers.length>=p.tiers.length&&v.movers>=p.movers&&v.speed>=p.speed&&v.scale<=p.scale,`L${L} must not get easier`);
  }
  // 只吃吃得下的，一定會一路變大、全部吃完
  let level=0,eaten=0;const left=v.tiers.slice();
  while(eaten<n){
    const t=left.findIndex((k,i)=>k>0&&i<=level);
    assert.ok(t>=0,`L${L} stuck at level ${level} with ${left}`);
    left[t]--;eaten++;
    if(level<v.need.length&&eaten>=v.need[level])level++;
  }
  assert.equal(level,v.tiers.length-1,'hole reaches full size');
  p=v;
}
for(let L=2;L<=6;L++){const n=sum(holeLevel(L).tiers);assert.ok(n>=10&&n<=14,'normal: 10 to 14 things')}
assert.ok(holeLevel(2).tiers[0]/10>=.6,'the first hole already eats most things');
assert.equal(holeLevel(2).movers,0);
assert.deepEqual(holeLevel(12),holeLevel(99),'capped');
assert.equal(new Set([2,3,4,5,6].map(L=>holeTheme(L).floor)).size,5,'new place every round');

let tight=0,total=0;
for(const [w,h] of [[351,545],[296,445],[366,720],[744,900],[643,253]])for(let L=2;L<=13;L++)for(let run=0;run<20;run++){
  const u=Math.sqrt(w*h)/10,W=w/u,H=h/u,top=78/u*(h<300?.75:1),v=holeLevel(L),list=holeItems(L),{start,spots}=holeLayout(list,W,H,top,v.scale);
  assert.equal(list.length,sum(v.tiers));
  const count={};for(const it of list)count[it.id]=(count[it.id]||0)+1;
  assert.ok(Math.max(...Object.values(count))<=v.each+(v.each>3?0:1)&&Object.keys(count).length<=8,'short list');
  for(const it of list)assert.ok(holeTheme(L).tiers[it.tier].includes(it.id));
  assert.ok(start.x>0&&start.x<W&&start.y>top&&start.y<H);
  spots.forEach((a,i)=>{
    assert.equal(a.i,i);
    assert.ok(a.x-a.s*.5>=0&&a.x+a.s*.5<=W+1e-9&&a.y-a.s>=top-.3&&a.y<=H,`inside the frame ${JSON.stringify(a)} ${W} ${H}`);
    for(let j=0;j<i;j++){const b=spots[j];total++;if(Math.hypot(a.x-b.x,a.y-a.s/2-b.y+b.s/2)<(a.s+b.s)*.5*.62)tight++}
  });
}
assert.ok(tight/total<.01,'things rarely overlap: '+(tight/total).toFixed(4));
console.log('Hole tests passed: level table, themes, layouts. overlap',(tight/total*100).toFixed(2)+'%');
