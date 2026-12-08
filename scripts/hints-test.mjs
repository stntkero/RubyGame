import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
class Element{
  constructor(cls=''){
    this.className=cls;this.children=[];this.events={};this.dataset={};this.connected=true;
    this.style={setProperty:(k,v)=>{this.style[k]=v}};
    this.classList={contains:n=>this.className.split(' ').includes(n),
      add:n=>{if(!this.classList.contains(n))this.className+=' '+n},
      remove:n=>{this.className=this.className.split(' ').filter(c=>c!==n).join(' ')}};
  }
  get isConnected(){return this.connected&&(!this.parent||this.parent.isConnected)}
  get firstElementChild(){return this.children[0]}
  set innerHTML(s){this.markup=s;for(const c of this.children)c.connected=false;this.children=[]}
  get innerHTML(){return this.markup||''}
  append(...cs){for(const c of cs){c.parent=this;this.children.push(c)}}
  replaceChildren(...cs){this.innerHTML='';this.append(...cs)}
  remove(){this.connected=false;if(this.parent)this.parent.children=this.parent.children.filter(c=>c!==this)}
  setAttribute(){}
  addEventListener(n,f){(this.events[n]??=new Set()).add(f)}
  removeEventListener(n,f){this.events[n]?.delete(f)}
  fire(n){for(const f of this.events[n]||[])f()}
  click(){this.fire('click')}
  getBoundingClientRect(){return {left:20,top:40,width:200,height:200,right:220,bottom:240}}
  querySelectorAll(){return Array.from({length:10},()=>new Element())}
}
function clock(){
  let now=0,id=0;const timers=new Map();
  return {timers,setTimeout(fn,ms){timers.set(++id,{fn,at:now+ms});return id},clearTimeout(i){timers.delete(i)},
    advance(ms){const end=now+ms;while(true){const next=[...timers].sort((a,b)=>a[1].at-b[1].at)[0];if(!next||next[1].at>end)break;timers.delete(next[0]);now=next[1].at;next[1].fn()}now=end}};
}
const core=read('js/core.js'),hintCode=core.slice(core.indexOf('// Hints demonstrate'),core.indexOf('let comfortPeek='));
function setup(diff=1,reduceMotion=false){
  const time=clock(),stage=new Element(),body=new Element(),observers=[];
  stage.append(new Element());
  const ctx=vm.createContext({...time,stage,diff,reduceMotion,gen:1,document:{body},
    div:cls=>new Element(cls),art:id=>id,
    requestAnimationFrame:fn=>time.setTimeout(fn,16),cancelAnimationFrame:time.clearTimeout,
    MutationObserver:class{constructor(fn){this.fn=fn;observers.push(this)}observe(){}disconnect(){this.disconnected=true}}
  });
  vm.runInContext(hintCode,ctx);
  return {ctx,stage,body,observers,...time};
}
for(const diff of [1]){ // 普通：8 秒就示範（第一關 5 秒）
  const t=setup(diff);let calls=0;
  const from=t.stage.firstElementChild,to=new Element();
  const stop=t.ctx.idleHint(()=>{calls++;return {from,to}});
  t.advance(7999);assert.equal(calls,0);t.advance(1);assert.equal(calls,1);
  assert.equal(t.body.children.length,1);assert.equal(t.body.children[0].innerHTML,'hint_paw');
  assert.equal(t.body.children[0].style['--hx'],'120px');
  t.advance(7999);assert.equal(calls,1);t.advance(1);assert.equal(calls,2);
  t.stage.fire('pointerdown');assert.equal(t.body.children.length,0,'Input cancels a live demonstration');
  t.advance(3000);t.stage.fire('pointerdown');t.advance(7999);assert.equal(calls,2);
  t.advance(1);assert.equal(calls,3);stop();stop();t.advance(30000);assert.equal(calls,3);
  assert.equal(t.timers.size,0);assert.equal(t.stage.events.pointerdown.size,0);
}
{
  // 挑戰、超級挑戰：讓小孩先自己想，卡很久才示範
  for(const [d,wait] of [[2,20000],[3,30000]]){const t=setup(d);let calls=0;t.ctx.idleHint(()=>{calls++});t.advance(wait-1);assert.equal(calls,0);t.advance(1);assert.equal(calls,1);t.advance(wait);assert.equal(calls,2)}
}
for(const stale of ['generation','clear','stop']){
  const t=setup();let calls=0;t.ctx.idleHint(()=>{calls++;return {tap:t.stage.firstElementChild}});
  if(stale==='generation')t.ctx.gen++;
  if(stale==='clear'){t.stage.innerHTML='';t.observers[0].fn();assert.ok(t.observers[0].disconnected)}
  if(stale==='stop')t.ctx.stopHints();
  t.advance(30000);assert.equal(calls,0);assert.equal(t.timers.size,0);
}
for(const reduced of [false,true]){
  const t=setup(0,reduced),from=new Element(),to=new Element();
  t.ctx.hintDrag(from,to);assert.equal(t.body.children[0].classList.contains('hint-still'),reduced);
  to.connected=false;t.advance(16);assert.equal(t.body.children.length,0);assert.equal(t.timers.size,0);
  t.ctx.hintDrag(from,to);assert.equal(t.body.children.length,0,'Detached destination aborts before rendering');
  t.ctx.hintTap(from);assert.equal(t.body.children[0].style['--hx'],t.body.children[0].style['--tx']);
  t.advance(2200);assert.equal(t.body.children.length,0);assert.equal(t.timers.size,0);
}
// Use the actual lifecycle functions with the actual helper, including delayed round changes.
{
  const t=setup(),screens=Object.fromEntries(['home','game','house','progress','cheer','cheerEmoji','starCount'].map(k=>['#'+k,new Element()]));
  Object.assign(t.ctx,{$:s=>s==='#stage'?t.stage:screens[s],resetHomeRubyIdle(){},stopRoomRuby(){},paintHomeRuby(){},
    renderStaticArt(){},stars:0,store:{set(){}},say(){},hushVoice(){},sfx:{win(){}},pick:a=>a.slice(0,1),PRAISE:['yay'],
    gameInfo:()=>({cat:'brain'}),gameLevel:(r,d)=>r+d*2+2,remember(){},endParty(){},hideEnd(){},endLaunch(){},closeHomeShop(){},gachaReset(){},lobbyLeave(){},lobbyEnter(){},flyProgress(){},reduceMotion:true,comfortPeek:null,showEnd(){},partyNext(){},buildLobby(){},party:null,FX:{sweep(){}},document:{body:t.body,createElement:()=>new Element()},
    requestAnimationFrame:fn=>t.setTimeout(fn,16),art:()=>'',confetti(){}});
  const main=read('js/main.js');
  vm.runInContext(main.slice(main.indexOf('/* ---------- 流程'),main.indexOf("document.querySelectorAll('.home-btn")),t.ctx);
  vm.runInContext(`GAMES={test(stage,L,done){stage.append(new Element());idleHint(()=>{hintCalls++;return {tap:stage.firstElementChild}});return ()=>{}}}`,Object.assign(t.ctx,{Element,hintCalls:0}));
  t.ctx.startGame('test');t.advance(16);t.ctx.roundDone();t.advance(3000);assert.equal(t.ctx.hintCalls,0);
  t.advance(8000);assert.equal(t.ctx.hintCalls,1,'Next round gets a fresh timer');
  t.ctx.goHome();t.advance(30000);assert.equal(t.ctx.hintCalls,1);assert.equal(t.body.children.length,0);
  t.ctx.startGame('test');t.ctx.goHome();t.advance(30000);assert.equal(t.ctx.hintCalls,1,'Leaving before the first animation frame must cancel round creation');
}
// 真正的拖曳：沒移動算「點」、有移動才算放下；手指經過的目標會亮、放開就熄
{
  const code=core.slice(core.indexOf('const TAP_SLOP'),core.indexOf('function hitTarget'));
  const hinted=[];
  const ctx=vm.createContext({sfx:{pop(){}},diff:1,hintNow:el=>hinted.push(el)});
  vm.runInContext(code,ctx);
  const piece=()=>{const el=new Element('piece');el.setPointerCapture=()=>{};el.offsetWidth=1;
    el.send=(n,x=0,y=0)=>{for(const f of [...(el.events[n]||[])])f({type:n,clientX:x,clientY:y,pointerId:1,preventDefault(){}})};return el};
  let drops=0;const noDrop=()=>{drops++;return true};
  const a=piece();ctx.makeDraggable(a,noDrop);
  a.send('pointerdown',50,50);a.send('pointermove',53,52);a.send('pointerup',53,52);
  assert.equal(drops,0,'A small wobble is a tap, not a drop');assert.ok(a.classList.contains('hop'));assert.deepEqual(hinted,[a]);assert.ok(!a.classList.contains('placed'));
  const b=piece(),target=new Element('slot');ctx.makeDraggable(b,noDrop,{over:()=>target});
  b.send('pointerdown',50,50);b.send('pointermove',120,90);assert.ok(target.classList.contains('drop-over'));
  b.send('pointerup',120,90);assert.equal(drops,1);assert.ok(b.classList.contains('placed'));assert.ok(!target.classList.contains('drop-over'));
  const c=piece();let taps=0;ctx.makeDraggable(c,noDrop,{tap:()=>{taps++;return true}});
  c.send('pointerdown',50,50);c.send('pointerup',50,50);assert.equal(taps,1);assert.ok(c.classList.contains('placed'));
  const d=piece();ctx.makeDraggable(d,noDrop);
  d.send('pointerdown',50,50);d.send('pointermove',120,90);d.send('pointercancel',120,90);assert.equal(drops,1,'A cancelled gesture must not drop');assert.equal(d.style.transform,'');
}
const css=read('css/style.css');assert.match(css,/z-index:90/);assert.match(css,/animation-timing-function:ease-in-out/);
assert.match(css,/\.hint-paw\.hint-still\{animation:hint-blink 2\.2s steps\(1,end\) forwards!important\}/);
console.log('Hint tests passed: idle/reset/repeat, difficulty, lifecycle, reduced motion, and real drag/tap handling.');



