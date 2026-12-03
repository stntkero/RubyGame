import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
// 拼圖：關卡表、格子判定、凹凸形狀剛好合在一起、排版、題目、實際拖曳流程（放錯／重複放／過關一次／離開後不動）
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
const source=read('js/games/puzzle.js');
const ctx=vm.createContext({GAMES:{},Math});
vm.runInContext(source,ctx);
const {puzzleLayout,puzzleAspect,puzzleCell,puzzleNear,puzzleEdges,puzzleOutline,puzzlePath,puzzleGeo,puzzleActors,puzzleNext,GAMES}=ctx;
const SCENES=vm.runInContext('PUZZLE_SCENES',ctx);
const rng=seed=>{let s=seed;return ()=>((s=s*16807%2147483647)/2147483647)};

/* ---------- 關卡表、格子 ---------- */
const rect={left:40,top:80,right:340,bottom:380,width:300,height:300};
for(const [level,cols,rows,ghost] of [
  [0,2,1,true],[1,2,1,true],[2,3,1,true],[3,3,1,true],
  [4,2,2,true],[5,2,2,true],[6,2,3,false],[7,2,3,false],[8,3,3,false],[9,3,3,false],[10,3,4,false],[50,3,4,false]
]){
  const layout=puzzleLayout(level);
  assert.deepEqual({...layout},{cols,rows,count:cols*rows,ghost});
  for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
    const x=rect.left+(col+.5)*rect.width/cols,y=rect.top+(row+.5)*rect.height/rows,i=row*cols+col;
    assert.equal(puzzleCell(layout,rect,x,y),i);
    assert.ok(puzzleNear(layout,rect,x,y,i));
    assert.ok(puzzleNear(layout,rect,x,y-22,i),'a piece held above the finger still counts');
    for(let k=0;k<layout.count;k++)if(k!==i)assert.ok(!puzzleNear(layout,rect,x,y,k),'a neighbour centre never counts');
  }
  assert.equal(puzzleCell(layout,rect,rect.left-23,rect.top-23),0,'Generous top-left target');
  assert.equal(puzzleCell(layout,rect,rect.right+23,rect.bottom+23),layout.count-1);
  for(const [x,y] of [[15,100],[365,100],[100,55],[100,405]])
    assert.equal(puzzleCell(layout,rect,x,y),-1,'Outside board must not consume a piece');
  assert.equal(puzzleCell(layout,rect,rect.left+rect.width/cols-1,100),0);
  assert.equal(puzzleCell(layout,rect,rect.left+rect.width/cols+1,100),1,'Adjacent cells stay distinct');
}
for(let L=0,prev=0;L<=16;L++){const n=puzzleLayout(L);assert.ok(n.count>=prev,`L${L} must not get easier`);prev=n.count;if(L)assert.ok(!(n.ghost&&!puzzleLayout(L-1).ghost),'ghost never comes back')}

/* ---------- 凹凸形狀 ---------- */
const at=(p,c,k)=>{const m=1-k,f=i=>m*m*m*p[i]+3*m*m*k*c[i]+3*m*k*k*c[i+2]+k*k*k*c[i+4];return [f(0),f(1)]};
const area=o=>{let a=0,p=o.start;for(const c of o.curves){let q=p;for(let k=1;k<=24;k++){const n=at(p,c,k/24);a+=q[0]*n[1]-n[0]*q[1];q=n}p=[c[4],c[5]]}return a/2};
let shapes=0;
for(let seed=1;seed<=60;seed++)for(const L of [0,2,4,6,8,10]){
  const layout=puzzleLayout(L),{cols,rows,count}=layout,edges=puzzleEdges(layout,rng(seed*37+L)),cw=90,ch=110,t=18;
  const outlines=Array.from({length:count},(_,i)=>puzzleOutline(layout,edges,i,cw,ch,t));
  let sum=0;
  outlines.forEach((o,i)=>{
    shapes++;
    const end=o.curves.at(-1);
    assert.ok(Math.abs(end[4])<1e-6&&Math.abs(end[5])<1e-6,'outline closes');
    const a=area(o);sum+=a;
    assert.ok(a>cw*ch*.7&&a<cw*ch*1.3);
    for(const c of o.curves)assert.ok(c[4]>-t*1.1&&c[4]<cw+t*1.1&&c[5]>-t*1.1&&c[5]<ch+t*1.1,'a tab stays inside the padding');
    assert.match(puzzlePath(o,5,5),/^M[-\d. ]+(C[-\d. ]+)+Z$/);
  });
  assert.ok(Math.abs(sum-cw*ch*count)<count*2,'pieces cover the picture exactly, no gap and no overlap');
  // 同一條線：左片的右邊＝右片的左邊，反過來走
  const side=(o,i,which)=>{const c=i%cols,r=Math.floor(i/cols),n=[r>0?6:1,c<cols-1?6:1,r<rows-1?6:1,c>0?6:1],s=n.slice(0,which).reduce((a,b)=>a+b,0);
    return [s?o.curves[s-1].slice(4):o.start,...o.curves.slice(s,s+n[which]).map(k=>k.slice(4))]};
  for(let i=0;i<count;i++){
    const same=(a,b,dx,dy)=>b.reverse().forEach((p,k)=>assert.ok(Math.hypot(a[k][0]-p[0]-dx,a[k][1]-p[1]-dy)<1e-6,'shared seam'));
    if(i%cols<cols-1)same(side(outlines[i],i,1),side(outlines[i+1],i+1,3),cw,0);
    if(i+cols<count)same(side(outlines[i],i,2),side(outlines[i+cols],i+cols,0),0,ch);
  }
}

/* ---------- 排版：規格書五種尺寸的 stage ---------- */
for(const [W,H] of [[296,466],[351,565],[366,742],[744,922],[643,273]])for(let L=0;L<=14;L++){
  const layout=puzzleLayout(L),aspect=puzzleAspect(layout,W,H),g=puzzleGeo(W,H,layout,aspect),tag=`${W}x${H} L${L}`;
  assert.ok(Math.abs(g.bw/g.bh-aspect)<.01,tag);
  assert.ok(g.x-g.edge>=-.5&&g.y-g.edge>=-.5&&g.x+g.bw+g.edge<=W+.5&&g.y+g.bh+g.edge<=H+.5,tag+' frame fits');
  assert.ok(g.tray.x>=-.5&&g.tray.y>=-.5&&g.tray.x+g.tray.w<=W+.5&&g.tray.y+g.tray.h<=H+.5,tag+' tray fits');
  if(g.land)assert.ok(g.tray.x>=g.x+g.bw+g.edge);else assert.ok(g.tray.y>=g.y+g.bh+g.edge,tag+' tray never covers the picture');
  assert.ok(Math.min(g.cw,g.ch)*g.k>=44,`${tag} piece ${Math.round(Math.min(g.cw,g.ch)*g.k)}`);
  assert.ok((g.bw*g.bh+g.tray.w*g.tray.h)/(W*H)>.68,tag+' fills the screen');
  assert.equal(g.slots.length,layout.count);
  // 盤子裡的拼片不互相擋住（中心距離比拼片大）
  for(let a=0;a<g.slots.length;a++)for(let b=0;b<a;b++){
    const dx=Math.abs(g.slots[a][0]-g.slots[b][0]),dy=Math.abs(g.slots[a][1]-g.slots[b][1]);
    assert.ok(dx>=g.cw*g.k-.5||dy>=g.ch*g.k-.5,tag+' pieces do not cover each other');
  }
}

/* ---------- 題目 ---------- */
const data=vm.createContext({});vm.runInContext(read('js/assets.js')+read('js/data.js')+';this.A=ASSETS;this.P=PUZZLES;this.T=THINGS',data);
for(const id of data.P)assert.ok(SCENES.some(s=>s.main===id),'the original 12 pictures stay: '+id);
assert.ok(SCENES.length>=20);assert.equal(new Set(SCENES.map(s=>s.main)).size,SCENES.length);
for(const s of SCENES){
  assert.equal(s.side.length,4);assert.equal(s.more.length,3);
  for(const id of [s.main,...s.side,...s.more])assert.ok(data.A[id]?.img,`${s.main}: ${id} needs a picture`);
  assert.equal(new Set([s.main,...s.side,...s.more]).size,8,s.main+' has no repeated actors');
  assert.ok(GAMES.puzzle.lines.includes(s.n));
  for(const [aspect,many] of [[1.45,false],[1.22,false],[1,false],[1,true],[.86,false],[.86,true]]){
    const list=puzzleActors(s,aspect,many),w=aspect>1?aspect:1,h=aspect>1?1:1/aspect;
    assert.ok(list.some(a=>a.main));assert.equal(list.length,5+(many?3:0)+(s.bed?1:0));
    for(const a of list)assert.ok(a.x*w-a.s/2>-.09&&a.x*w+a.s/2<w+.09&&a.y*h-a.s/2>-.09&&a.y*h+a.s/2<h+.09,`${s.main} ${aspect} ${a.id} stays in the picture`);
  }
}
{const seen=[];for(let i=0;i<200;i++){const k=puzzleNext();assert.ok(k>=0&&k<SCENES.length);assert.ok(!seen.slice(-11).includes(k),'recent pictures do not come back');seen.push(k)}assert.ok(new Set(seen).size>=SCENES.length*.8)}

/* ---------- 真的玩一次（假的 DOM、假的時鐘） ---------- */
let tall=565;
class El{
  constructor(tag='',cls=''){
    this.className=cls;this.children=[];this.events={};this.dataset={};this.tag=tag;this.style={setProperty:(k,v)=>{this.style[k]=v}};
    const list=()=>this.className.split(' ').filter(Boolean);
    this.classList={contains:n=>list().includes(n),add:n=>{if(!list().includes(n))this.className+=' '+n},remove:n=>{this.className=list().filter(c=>c!==n).join(' ')}};
  }
  append(...cs){for(const c of cs){c.parent=this;this.children.push(c)}}
  remove(){if(this.parent)this.parent.children=this.parent.children.filter(c=>c!==this);this.removed=true}
  setAttribute(k,v){if(k==='class')this.className=v;this['@'+k]=v}
  addEventListener(n,f){(this.events[n]??=new Set()).add(f)}
  removeEventListener(n,f){this.events[n]?.delete(f)}
  send(type,x=0,y=0,pointerId=1){for(const f of [...(this.events[type]||[])])f({type,clientX:x,clientY:y,pointerId,preventDefault(){}})}
  setPointerCapture(){}
  getBoundingClientRect(){return {left:0,top:0,right:351,bottom:565,width:351,height:565}}
  getContext(){return new Proxy({},{get:(o,k)=>k in o?o[k]:k==='createLinearGradient'?()=>({addColorStop(){}}):()=>{},set:(o,k,v)=>{o[k]=v;return true}})}
  get clientWidth(){return 351}
  get clientHeight(){return tall}
}
function play(L,{reduceMotion=false,artReady=true}={}){
  let now=0,id=0,hint=null,completed=0;const timers=[],log={bonk:0,snap:0,buzz:0,comfort:0,say:[],nudge:0};
  const env={gen:1};
  const at2=(ms,fn)=>{const t={at:now+ms,id:++id,fn,g:env.gen};timers.push(t);return t};
  const FX=new Proxy({after:at2,center:()=>({}),sprite:()=>({ready:artReady}),draw(){},round(){},
    loop:()=>()=>{},
    tween(ms,fn,{then}={}){const t=at2(ms,()=>{fn(1);then&&then()});return ()=>{t.off=true}}},{get:(o,k)=>o[k]||(()=>{})});
  const sfx=new Proxy({bonk:()=>log.bonk++,snap:()=>log.snap++},{get:(o,k)=>o[k]||(()=>{})});
  const c=vm.createContext({GAMES:{},Math,FX,sfx,FX_COLORS:[],reduceMotion,round:0,diff:1,TAP_SLOP:10,DRAG_LIFT:22,devicePixelRatio:2,
    div:cls=>new El('div',cls),art:x=>x,tone(){},noise(){},buzz:()=>log.buzz++,say:s=>log.say.push(s),nudge:()=>log.nudge++,peekRubyComfort:()=>log.comfort++,
    shuffle:a=>a.slice().reverse(),pick:(a,n)=>a.slice(0,n),idleHint:f=>{hint=f},
    document:{createElement:t=>new El(t),createElementNS:(n,t)=>new El(t)}});
  vm.runInContext(source,c);
  const stage=new El('div','stage'),relayout=c.GAMES.puzzle(stage,L,()=>completed++);
  relayout();
  const advance=ms=>{const end=now+ms;for(;;){const t=timers.filter(x=>!x.done&&x.at<=end).sort((a,b)=>a.at-b.at||a.id-b.id)[0];if(!t)break;t.done=true;now=t.at;if(!t.off&&t.g===env.gen)t.fn()}now=end};
  const root=stage.children[0],geo=()=>c.puzzleGeo(351,565,c.puzzleLayout(L),c.puzzleAspect(c.puzzleLayout(L),351,565));
  return {c,root,relayout,advance,log,env,hint:p=>hint(p),completed:()=>completed,geo,pieces:()=>root.children.filter(e=>e.classList.contains('puzzle-piece'))};
}
for(const L of [0,2,4,6,8,10])for(const reduceMotion of [false,true]){
  const t=play(L,{reduceMotion}),layout=puzzleLayout(L);
  assert.equal(t.pieces().length,layout.count);
  assert.equal(t.hint(),undefined,'no hint while the picture is being shown');
  t.pieces()[0].send('pointerdown',10,10);t.pieces()[0].send('pointerup',200,200);
  assert.equal(t.log.bonk,0,'pieces cannot be grabbed during the intro');
  t.advance(4000);
  assert.ok(t.root.classList.contains('open'));
  const g=t.geo(),seat=i=>[g.x+(i%layout.cols+.5)*g.cw,g.y+(Math.floor(i/layout.cols)+.5)*g.ch];
  const indexOf=el=>{const p=t.hint(el);const cells=t.root.children.find(e=>e.classList.contains('puzzle-frame')).children.at(-1).children.filter(e=>e.classList.contains('puzzle-cell'));return cells.indexOf(p.to)};
  const pos=el=>el.style.transform.match(/translate\(([-\d.]+)px,([-\d.]+)px\)/).slice(1).map(Number);
  const drag=(el,x,y,end='pointerup')=>{const [ox,oy]=pos(el);el.send('pointerdown',ox,oy);el.send('pointermove',x,y+22);el.send(end,x,y+22)};
  const first=t.hint().from,i0=indexOf(first),home=pos(first);
  // 只點一下：示範，不會放進去
  first.send('pointerdown',home[0],home[1]);first.send('pointerup',home[0]+3,home[1]);t.advance(600);
  assert.equal(t.log.nudge,1);assert.equal(t.log.snap,0);
  // 放錯格：彈回盤子
  const wrong=(i0+1)%layout.count;
  drag(first,...seat(wrong));t.advance(900);
  assert.equal(t.log.bonk,1);assert.ok(Math.hypot(pos(first)[0]-home[0],pos(first)[1]-home[1])<1,'a wrong piece goes back to the tray');
  // 放在外面、手勢被取消：安靜地回去
  drag(first,g.tray.x+30,g.tray.y+g.tray.h-10);t.advance(900);drag(first,...seat(i0),'pointercancel');t.advance(900);
  assert.equal(t.log.bonk,1);assert.equal(t.log.snap,0);
  drag(first,...seat(wrong));t.advance(900);assert.equal(t.log.comfort,1,'Ruby comforts after the second wrong drop');
  // 轉手機時正在拖：取消、回到新位置
  {const [ox,oy]=pos(first);first.send('pointerdown',ox,oy);first.send('pointermove',ox+60,oy-60);t.relayout();tall=600;t.relayout();tall=565;t.relayout();first.send('pointerup',...seat(i0));t.advance(900);assert.equal(t.log.snap,0)}
  // 照提示玩完
  let steps=0;
  while(t.hint()){
    const m=t.hint(),i=indexOf(m.from);assert.equal(m.to.classList.contains('filled'),false);
    drag(m.from,...seat(i));
    drag(m.from,...seat(i)); // 重複放不會算兩次
    t.advance(320);
    assert.equal(t.log.snap,++steps);assert.ok(m.from.removed);
    if(steps<layout.count)assert.ok(t.hint());
  }
  assert.equal(steps,layout.count);
  assert.equal(t.completed(),0,'wait for the picture to come alive');
  assert.equal(t.hint(),undefined);
  t.advance(400);assert.ok(t.root.classList.contains('done'));assert.equal(t.log.say.length,1);
  t.advance(4000);assert.equal(t.completed(),1);t.advance(9000);assert.equal(t.completed(),1);
}
// 離開遊戲：不會再過關
{
  const t=play(0);t.advance(4000);
  const g=t.geo();let m;
  while(m=t.hint()){const p=m.from.style.transform.match(/translate\(([-\d.]+)px,([-\d.]+)px\)/).slice(1).map(Number),cells=t.root.children.find(e=>e.classList.contains('puzzle-frame')).children.at(-1).children.filter(e=>e.classList.contains('puzzle-cell')),i=cells.indexOf(m.to);
    m.from.send('pointerdown',...p);m.from.send('pointermove',g.x+(i+.5)*g.cw,g.y+g.ch/2+22);m.from.send('pointerup',g.x+(i+.5)*g.cw,g.y+g.ch/2+22);t.advance(200)}
  t.env.gen++;t.advance(9000);assert.equal(t.completed(),0,'Leaving cancels delayed completion');
}
// 圖一直載不到也能玩
{const t=play(4,{artReady:false});t.advance(6000);assert.ok(t.hint(),'starts with emoji when pictures never load')}

/* ---------- 使用者回饋：不要拖動陰影、不要底部條紋、拼片不傾斜 ---------- */
const css=read('css/games/puzzle.css');
const rules=css.match(/[^{}]+\{[^{}]*\}/g);
for(const r of rules.filter(r=>/puzzle-piece|puzzle-face/.test(r.split('{')[0])))assert.ok(!/box-shadow|drop-shadow|rotate/.test(r),'no shadow or tilt on pieces: '+r);
assert.ok(!/rotate/.test(source.match(/const put=p=>[^;]*;/)[0]),'pieces never tilt');
console.log(`Puzzle tests passed: levels, ${shapes} jigsaw shapes, 75 layouts, ${SCENES.length} pictures, drag/drop rounds, reduced motion, leaving.`);
