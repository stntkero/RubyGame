import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
// 找影子：關卡表不變簡單、每關的影子不重複又認得出來、判定、排版、實際拖曳流程（放錯／取消／過關一次／離開後不動）
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
const source=read('js/games/shadow.js');
const ctx=vm.createContext({GAMES:{},Math});
vm.runInContext(source,ctx);
const {shadowLevel,shadowDeal,shadowGrid,shadowSpots,shadowLayout,shadowAim,GAMES}=ctx;
const THINGS=vm.runInContext('SHADOW_THINGS',ctx),SCENES=vm.runInContext('SHADOW_SCENES',ctx),ALIKE=vm.runInContext('SHADOW_ALIKE',ctx),ART=vm.runInContext('SHADOW_ART',ctx);
const rng=seed=>{let s=seed;return ()=>((s=s*16807%2147483647)/2147483647)};

/* ---------- 題庫 ---------- */
const data=vm.createContext({});vm.runInContext(read('js/assets.js')+read('js/data.js')+';this.A=ASSETS;this.T=THINGS',data);
assert.equal(new Set(THINGS.map(t=>t.id)).size,THINGS.length);
for(const t of THINGS){assert.ok(data.A[t.id]?.img,t.id+' needs a picture');assert.ok(t.n&&GAMES.shadow.lines.includes(t.n));assert.ok(t.foot>=0&&t.foot<.3)}
for(const t of data.T)assert.ok(THINGS.some(x=>x.id===t.id&&x.n===t.n),'the original 28 things stay: '+t.id);
// 每個小動作都有人做、程式裡都有
for(const kind of new Set(THINGS.map(t=>t.kind)))assert.ok(source.includes(`'${kind}'`));
for(const s of SCENES){assert.ok(ART[s.id]);for(const f of s.fam)assert.ok(THINGS.some(t=>t.fam===f))}
assert.ok(SCENES.length>=4);

/* ---------- 關卡 ---------- */
assert.deepEqual({...shadowLevel(2)},{n:3,decoys:0,cousins:0,flips:0,turns:0,deg:0},'L2 stays the gentle first level');
for(let L=1;L<=16;L++){
  const a=shadowLevel(L-1),b=shadowLevel(L);
  for(const k of Object.keys(b))assert.ok(b[k]>=a[k],`L${L} ${k} must not get easier`);
  assert.equal(shadowLevel(L+20).n,8);
}
let deals=0;const kinds=new Set();
for(let L=0;L<=14;L++)for(const s of SCENES)for(let k=0;k<12;k++){
  const rand=rng(L*971+k*53+s.id.length*7+1),lv=shadowLevel(L),cards=shadowDeal(L,s.fam,rand);deals++;
  assert.equal(cards.length,lv.n+lv.decoys);
  assert.equal(cards.filter(c=>c.decoy).length,lv.decoys);
  assert.equal(new Set(cards.map(c=>c.id)).size,cards.length,'no shadow appears twice');
  for(const [a,b] of ALIKE)assert.ok(!(cards.some(c=>c.id===a)&&cards.some(c=>c.id===b)),`${a} and ${b} look the same`);
  const fams=new Set(cards.map(c=>c.fam)).size;
  assert.equal(cards.length-fams,lv.cousins,`L${L} similar shadows`);
  assert.equal(cards.filter(c=>c.flip).length,Math.min(lv.flips,lv.n));
  assert.equal(cards.filter(c=>c.rot).length,Math.min(lv.turns,lv.n));
  for(const c of cards){assert.ok(Math.abs(c.rot)<=lv.deg);if(c.decoy)assert.ok(!c.rot&&!c.flip);kinds.add(c.kind)}
}
assert.ok(deals>=200);assert.ok(kinds.size>=15,'lots of different tricks');

/* ---------- 判定 ---------- */
{
  const spots=[[50,50],[150,50],[250,50],[50,150]];
  spots.forEach(([x,y],i)=>{assert.equal(shadowAim(spots,x,y,i,72),i);assert.equal(shadowAim(spots,x,y-22,i,72),i)});
  assert.equal(shadowAim(spots,50,50,1,72),0,'clearly on a wrong shadow is wrong');
  assert.equal(shadowAim(spots,96,50,1,72),1,'in between two shadows goes to the right one');
  assert.equal(shadowAim(spots,400,400,0,72),-1);
  assert.equal(shadowAim([null,[150,50]],50,50,0,72),-1,'a filled shadow is not a target');
  const rand=rng(5);for(let i=0;i<300;i++){const x=rand()*300,y=rand()*200,r=Math.floor(rand()*4),k=shadowAim(spots,x,y,r,72);assert.ok(k>=-1&&k<4);if(k>=0)assert.ok(Math.hypot(spots[k][0]-x,spots[k][1]-y)<72)}
}

/* ---------- 排版：規格書五種尺寸的 stage ---------- */
for(const [W,H] of [[296,466],[351,565],[366,742],[744,922],[643,273]])for(let L=0;L<=14;L++){
  const lv=shadowLevel(L),total=lv.n+lv.decoys,g=shadowLayout(W,H,total,lv.n),tag=`${W}x${H} L${L}`;
  for(const b of [g.house,g.floor])assert.ok(b.x>=-.5&&b.y>=-.5&&b.x+b.w<=W+.5&&b.y+b.h<=H+.5,tag+' fits');
  if(g.land)assert.ok(g.floor.x>=g.house.x+g.house.w);else assert.ok(g.floor.y>=g.house.y+g.house.h,tag+' floor never covers the stage');
  assert.ok(g.cs>=56&&g.is>=56,`${tag} shadow ${Math.round(g.cs)} item ${Math.round(g.is)}`);
  assert.ok((g.house.w*g.house.h+g.floor.w*g.floor.h)/(W*H)>.8,tag+' fills the screen');
  for(const [n,grid,s] of [[total,g.g,g.cs],[lv.n,g.t,g.is]]){
    const box=n===total&&grid===g.g?[0,0,g.sw-g.drape*2-12,g.sh-18]:[0,0,g.fw-16,g.fh-26],spots=shadowSpots(n,grid,...box);
    assert.equal(spots.length,n);
    for(let a=0;a<n;a++){
      assert.ok(spots[a][0]-s/2>=-1&&spots[a][0]+s/2<=box[2]+1&&spots[a][1]-s/2>=-1&&spots[a][1]+s/2<=box[3]+1,tag+' inside');
      for(let b=0;b<a;b++)assert.ok(Math.hypot(spots[a][0]-spots[b][0],spots[a][1]-spots[b][1])>=s*.99,tag+' no overlap');
    }
  }
}
for(let n=1;n<=12;n++){const g=shadowGrid(n,300,200);assert.ok(g.cols*g.rows>=n&&g.cols*(g.rows-1)<n)}

/* ---------- 真的玩一次（假的 DOM、假的時鐘） ---------- */
let tall=565;
class El{
  constructor(cls=''){
    this.className=cls;this.children=[];this.events={};this.dataset={};
    this.style={setProperty:(k,v)=>{this.style[k]=v}};
    const list=()=>this.className.split(' ').filter(Boolean);
    this.classList={contains:n=>list().includes(n),add:(...ns)=>ns.forEach(n=>{if(!list().includes(n))this.className+=' '+n}),remove:n=>{this.className=list().filter(c=>c!==n).join(' ')}};
  }
  get parentNode(){return this.parent}
  get firstChild(){return this.children[0]}
  append(...cs){for(const c of cs){c.parent=this;this.children.push(c)}}
  prepend(...cs){for(const c of cs)c.parent=this;this.children.unshift(...cs)}
  remove(){if(this.parent)this.parent.children=this.parent.children.filter(c=>c!==this);this.removed=true}
  addEventListener(n,f){(this.events[n]??=new Set()).add(f)}
  removeEventListener(n,f){this.events[n]?.delete(f)}
  send(type,x=0,y=0,pointerId=1){for(const f of [...(this.events[type]||[])])f({type,clientX:x,clientY:y,pointerId,preventDefault(){}})}
  setPointerCapture(){}
  getBoundingClientRect(){return {left:0,top:0,right:351,bottom:565,width:351,height:565}}
  get clientWidth(){return 351}
  get clientHeight(){return tall}
}
const find=(el,cls)=>el.children.flatMap(c=>[...(c.classList?.contains(cls)?[c]:[]),...find(c,cls)]);
function play(L,reduceMotion=false){
  let now=0,id=0,hint=null,completed=0;const timers=[],log={bonk:0,snap:0,buzz:0,comfort:0,say:[],nudge:0},env={gen:1};
  const after=(ms,fn)=>{const t={at:now+ms,id:++id,fn,g:env.gen};timers.push(t);return t};
  const FX=new Proxy({after,center:()=>({}),loop:()=>()=>{},
    tween(ms,fn,{then}={}){const t=after(ms,()=>{fn(1);then&&then()});return ()=>{t.off=true}}},{get:(o,k)=>o[k]||(()=>{})});
  const sfx=new Proxy({bonk:()=>log.bonk++,snap:()=>log.snap++},{get:(o,k)=>o[k]||(()=>{})});
  const c=vm.createContext({GAMES:{},Math,FX,sfx,FX_COLORS:[],reduceMotion,round:0,diff:1,TAP_SLOP:10,DRAG_LIFT:22,
    div:cls=>new El(cls),art:x=>x,tone(){},noise(){},buzz:()=>log.buzz++,say:s=>log.say.push(s),nudge:()=>log.nudge++,peekRubyComfort:()=>log.comfort++,
    shuffle:a=>a.slice().reverse(),pick:(a,n)=>a.slice(0,n),idleHint:f=>{hint=f}});
  vm.runInContext(source,c);
  const stage=new El('stage'),relayout=c.GAMES.shadow(stage,L,()=>completed++);relayout();
  const advance=ms=>{const end=now+ms;for(;;){const t=timers.filter(x=>!x.done&&x.at<=end).sort((a,b)=>a.at-b.at||a.id-b.id)[0];if(!t)break;t.done=true;now=t.at;if(!t.off&&t.g===env.gen)t.fn()}now=end};
  const root=stage.children[0],lv=shadowLevel(L),g=shadowLayout(351,565,lv.n+lv.decoys,lv.n);
  const num=v=>parseFloat(v);
  return {root,relayout,advance,log,env,lv,g,hint:p=>hint(p),completed:()=>completed,
    cells:()=>find(root,'shadow-cell'),items:()=>find(root,'shadow-item'),
    spot:c=>[g.house.x+8+g.screen.x+num(c.style.left)+g.cs/2,g.house.y+8+g.screen.y+num(c.style.top)+g.cs/2]};
}
for(const L of [0,2,4,6,8,10,12])for(const reduced of [false,true]){
  const t=play(L,reduced);
  assert.equal(t.cells().length,t.lv.n+t.lv.decoys);assert.equal(t.items().length,t.lv.n);
  assert.equal(t.hint(),undefined,'no hint during the curtain');
  t.items()[0].send('pointerdown',1,1);t.items()[0].send('pointerup',90,90);
  t.advance(3000);assert.ok(t.root.classList.contains('open'));
  const pos=el=>{const m=el.style.transform.match(/translate\(([-\d.]+)px,([-\d.]+)px\)/);return [+m[1]+t.g.is/2,+m[2]+t.g.is/2]};
  const drag=(el,x,y,end='pointerup')=>{const [ox,oy]=pos(el);el.send('pointerdown',ox,oy);el.send('pointermove',x,y+22);el.send(end,x,y+22)};
  const {from,to}=t.hint(),home=pos(from),other=t.cells().find(c=>c!==to);
  from.send('pointerdown',...home);from.send('pointerup',home[0]+2,home[1]+2);t.advance(700);
  assert.equal(t.log.nudge,1,'a tap hops and shows how');assert.equal(t.log.snap,0);
  drag(from,...t.spot(other));t.advance(900);
  assert.equal(t.log.bonk,1);assert.ok(Math.hypot(pos(from)[0]-home[0],pos(from)[1]-home[1])<1,'wrong shadow: back to the floor');
  drag(from,t.g.floor.x+20,t.g.floor.y+t.g.floor.h-10);t.advance(900);
  drag(from,...t.spot(to),'pointercancel');t.advance(900);
  assert.equal(t.log.bonk,1);assert.equal(t.log.snap,0,'a cancelled gesture never counts');
  drag(from,...t.spot(other));t.advance(900);assert.equal(t.log.comfort,1);
  {const [ox,oy]=pos(from);from.send('pointerdown',ox,oy);from.send('pointermove',ox+50,oy-50);t.relayout();tall=600;t.relayout();tall=565;t.relayout();from.send('pointerup',...t.spot(to));t.advance(900);assert.equal(t.log.snap,0,'rotating the phone cancels the drag')}
  // 亂點影子、地板、布簾都不會壞
  t.cells().forEach(c=>c.send('pointerdown',5,5));for(const k of ['shadow-floor','shadow-pelmet','shadow-sill','shadow-ear'])find(t.root,k).forEach(e=>e.send('pointerdown',5,5));t.advance(800);
  let steps=0;
  while(t.hint()){
    const m=t.hint(),p=t.spot(m.to);assert.ok(!m.to.classList.contains('lit'));
    drag(m.from,...p);drag(m.from,...p);
    t.advance(260);
    steps++;assert.equal(t.log.snap,steps);assert.ok(m.to.classList.contains('lit'));assert.ok(m.from.removed);
    assert.equal(find(t.root,'shadow-bulb').filter(b=>b.classList.contains('on')).length,steps,'one bulb per match');
    m.to.send('pointerdown',5,5); // 點彩色的：再表演一次
  }
  assert.equal(steps,t.lv.n);assert.equal(t.log.say.length,steps);
  assert.equal(t.completed(),0,'everyone dances first');
  t.advance(6000);assert.equal(t.completed(),1);
  assert.ok(t.cells().every(c=>c.classList.contains('lit')),'shadows without an owner join the dance');
  t.advance(9000);assert.equal(t.completed(),1);
}
{
  const t=play(2);t.advance(3000);let m;
  while(m=t.hint()){const q=m.from.style.transform.match(/translate\(([-\d.]+)px,([-\d.]+)px\)/),p=t.spot(m.to);m.from.send('pointerdown',+q[1]+t.g.is/2,+q[2]+t.g.is/2);m.from.send('pointermove',p[0],p[1]+22);m.from.send('pointerup',p[0],p[1]+22);t.advance(250)}
  t.env.gen++;t.advance(9000);assert.equal(t.completed(),0,'Leaving cancels the finale');
}
console.log(`Shadow tests passed: ${THINGS.length} things, ${deals} deals, aiming, 75 layouts, drag/drop rounds, reduced motion, leaving.`);
