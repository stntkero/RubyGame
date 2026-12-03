import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
// 翻牌配對的純邏輯：關卡表不會變簡單、每張牌都有東西撐著、發的牌一定拿得完、照提示（必要時洗牌）一定會結束、牌夠大
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
const ctx=vm.createContext({GAMES:{},Math});
vm.runInContext(read('js/games/tiles.js'),ctx);
const {tilesLevel,tilesLayout,tilesCovers,tilesFree,tilesDeal,tilesPair,tilesFit,GAMES}=ctx;
const SHAPES=vm.runInContext('TILES_SHAPES',ctx),PICS=vm.runInContext('TILES_PICS',ctx),MAT=vm.runInContext('TILES_MAT',ctx);
assert.equal(typeof GAMES.tiles,'function');assert.ok(GAMES.tiles.lines.length>0);
// 圖案都有名字可以念
const data=vm.createContext({});vm.runInContext(read('js/data.js')+';this.T=THINGS',data);
for(const id of PICS.flat())assert.ok(data.T.some(t=>t.id===id),id+' has a spoken name');
assert.equal(new Set(PICS.flat()).size,PICS.flat().length);
const rng=seed=>{let s=seed;return ()=>((s=s*16807%2147483647)/2147483647)};
// 關卡表
const order='SMX';let prev={size:'S',tops:0,kinds:0,n:0};
for(let L=2;L<=16;L++){
  const v=tilesLevel(L),n=tilesLayout(L,()=>0).pos.length;
  assert.ok(order.indexOf(v.size)>=order.indexOf(prev.size)&&n>=prev.n&&v.kinds>=prev.kinds,`L${L} must not get easier`);
  prev={...v,n};
}
for(const name of Object.keys(SHAPES.S)){
  const rand=()=>(Object.keys(SHAPES.S).indexOf(name)+.5)/4;
  const n2=tilesLayout(2,rand).pos;
  assert.ok(n2.length>=6&&n2.length<=8&&n2.every(p=>p.z===0),'L2 is 6-8 tiles, one layer');
  for(const tall of [false,true])for(let L=7;L<=12;L++)assert.equal(tilesLayout(L,rand,'',tall).pos.length,16+2*Math.min(7,L-5),'portrait and landscape have the same number of tiles');assert.equal(tilesLayout(3,rand).pos.length,12);
  assert.ok(MAT[name],'mat colour for '+name);
}
assert.notEqual(tilesLayout(5,()=>0,'flower').name,'flower','does not repeat the same shape');
// 每個形狀：不重疊、上面的牌至少一半有東西撐著
for(const tall of [false,true])for(const L of [2,3,4,5,6,7,8,9,10,11,12])for(let i=0;i<4;i++){
  const {name,pos}=tilesLayout(L,()=>(i+.5)/4,'',tall);
  assert.equal(pos.length%2,0);assert.ok(Math.max(...pos.map(p=>p.z))<=2,'at most three layers');
  pos.forEach((a,k)=>pos.forEach((b,j)=>{if(j>k&&a.z===b.z)assert.ok(Math.abs(a.x-b.x)>=1||Math.abs(a.y-b.y)>=1,`${name} L${L} overlap`)}));
  for(const p of pos)if(p.z){
    const area=pos.filter(q=>q.z===p.z-1).reduce((s,q)=>s+Math.max(0,1-Math.abs(p.x-q.x))*Math.max(0,1-Math.abs(p.y-q.y)),0);
    assert.ok(area>=.5,`${name} L${L} tile at ${p.x},${p.y},${p.z} floats (${area})`);
  }
}
let games=0,shuffles=0;
for(let L=2;L<=14;L++)for(let s=0;s<40;s++){
  const rand=rng(L*311+s*17+3),lv=tilesLevel(L),{pos}=tilesLayout(L,rand,'',s%2>0),pairs=pos.length/2,kinds=Math.min(lv.kinds,pairs);
  const deal=tilesDeal(pos,Array.from({length:pairs},(_,i)=>i%kinds),rand);
  assert.ok(deal,'always dealable');games++;
  const tally={};deal.forEach(k=>tally[k]=(tally[k]||0)+1);
  assert.equal(Object.keys(tally).length,kinds);assert.ok(Object.values(tally).every(n=>n%2===0));
  const was=shuffles;
  // 照提示玩和亂拿都要能拿完；沒有配對就洗牌（疊太高就攤平）
  for(const careful of [true,false]){
    let tiles=pos.map((p,i)=>({...p,k:deal[i]})),guard=0;
    while(tiles.length){
      assert.ok(++guard<200);
      let pair=tilesPair(tiles);
      if(pair&&!careful){
        const free=tiles.filter(t=>tilesFree(tiles,t)),opts=[];
        free.forEach((a,i)=>free.forEach((b,j)=>{if(j>i&&a.k===b.k)opts.push([a,b])}));
        pair=opts[Math.floor(rand()*opts.length)];
      }
      if(pair){
        assert.ok(pair[0]!==pair[1]&&pair[0].k===pair[1].k&&pair.every(t=>tilesFree(tiles,t)));
        tiles=tiles.filter(t=>!pair.includes(t));continue;
      }
      shuffles++;
      const bag=[],rest=tiles.map(t=>t.k).sort((a,b)=>a-b);
      for(let i=0;i<rest.length;i+=2){assert.equal(rest[i],rest[i+1]);bag.push(rest[i])}
      let next=tilesDeal(tiles,bag,rand);
      if(!next){tiles.forEach((t,i)=>{t.x=i%5;t.y=Math.floor(i/5);t.z=0});next=tilesDeal(tiles,bag,rand)}
      assert.ok(next);tiles.forEach((t,i)=>t.k=next[i]);
      assert.ok(tilesPair(tiles),'after a shuffle there is always a pair');
    }
  }
  // 沒有四張一樣的關卡，怎麼拿都不用洗牌
  if(pairs<=lv.kinds)assert.equal(shuffles,was,'pairs are unique: no shuffle needed');
}
assert.ok(games>=200);
assert.ok(tilesCovers({x:.5,y:.5,z:1},{x:0,y:0,z:0})&&!tilesCovers({x:1,y:0,z:1},{x:0,y:0,z:0}));
// 排版
for(const [W,H] of [[272,442],[327,540],[342,663],[616,900],[619,259]])for(let L=2;L<=12;L++)for(let i=0;i<4;i++){
  const {pos}=tilesLayout(L,()=>(i+.5)/4,'',W<H),cols=Math.max(...pos.map(p=>p.x))+1,rows=Math.max(...pos.map(p=>p.y))+1,depth=Math.max(...pos.map(p=>p.z));
  const g=tilesFit(cols,rows,depth,W,H);
  assert.ok(Math.min(g.tw,g.th)>=(W<H?56:48),`${W}x${H} L${L} tile ${g.tw}x${g.th}`);
  assert.ok(cols*g.tw<=W+.5&&rows*g.th+depth*g.d<=H+2,'fits');
}
console.log(`Tiles tests passed: ${games} games, ${shuffles} rescue shuffles while playing each twice.`);
