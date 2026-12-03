import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
// 餵露比：關卡表、規則、提示走得完、排版不重疊、整關流程（點、拖、按鈴鐺、拿回去、離開遊戲就停）
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');

/* ---------- 假的畫面和時鐘（小小商店的測試也用） ---------- */
export class Element{
  constructor(cls=''){
    this.className=cls;this.children=[];this.events={};this.dataset={};this.markup='';this.parent=null;this.rect=null;this.connected=false;
    this.style=new Proxy({cssText:'',setProperty(k,v){this[k]=v}},{});
    const list=()=>this.className.split(' ').filter(Boolean);
    this.classList={contains:n=>list().includes(n),add:(...ns)=>ns.forEach(n=>{if(!list().includes(n))this.className+=' '+n}),
      remove:(...ns)=>{this.className=list().filter(c=>!ns.includes(c)).join(' ')},
      toggle:(n,on)=>{on=on===undefined?!list().includes(n):!!on;on?this.classList.add(n):this.classList.remove(n);return on},
      replace:(a,b)=>{if(!list().includes(a))return false;this.classList.remove(a);this.classList.add(b);return true}};
  }
  get isConnected(){return this.parent?this.parent.isConnected:this.connected}
  get innerHTML(){return this.markup}
  set innerHTML(s){this.markup=String(s);this.children=[];this.tags=null}
  get firstElementChild(){return this.children[0]}
  get offsetWidth(){return 1}
  put(list,where){for(const c of list){if(c.parent)c.parent.children=c.parent.children.filter(x=>x!==c);c.parent=this}this.children=where(list)}
  append(...l){this.put(l,x=>[...this.children,...x])}
  prepend(...l){this.put(l,x=>[...x,...this.children])}
  remove(){if(this.parent)this.parent.children=this.parent.children.filter(c=>c!==this);this.parent=null}
  insertAdjacentHTML(){}
  setAttribute(k,v){this[k]=v}
  setPointerCapture(){}
  closest(){return null}
  querySelector(){return null}
  // 只認得字串裡的 <i>
  querySelectorAll(sel){if(sel!=='i')return [];return this.tags||(this.tags=(this.markup.match(/<i>/g)||[]).map(()=>new Element('')))}
  getBoundingClientRect(){const s=this.style,n=v=>parseFloat(v)||0,w=this.clientWidth||n(s.width),h=this.clientHeight||n(s.height);return {left:n(s.left),top:n(s.top),width:w,height:h,right:n(s.left)+w,bottom:n(s.top)+h}}
  addEventListener(n,f){(this.events[n]??=new Set()).add(f)}
  removeEventListener(n,f){this.events[n]?.delete(f)}
  send(type,x=0,y=0,id=1){for(const f of [...(this.events[type]||[])])f({type,clientX:x,clientY:y,pointerId:id,target:this,preventDefault(){},stopPropagation(){}})}
}
export function world(files,{W=375,H=667,random=Math.random}={}){
  let now=0,n=0;const timers=new Map();
  const later=(fn,ms)=>{timers.set(++n,{fn,at:now+ms});return n};
  const spoken=[],stage=new Element('stage'),noop=()=>{};
  stage.connected=true;stage.offsetTop=80;
  const real=Object.fromEntries(Object.getOwnPropertyNames(Math).map(k=>[k,Math[k]]));
  const ctx=vm.createContext({GAMES:{},gen:1,diff:1,reduceMotion:false,TAP_SLOP:10,DRAG_LIFT:22,devicePixelRatio:1,stage,
    Math:{...real,random},Map,Set,parseFloat,String,Object,
    div:cls=>{const e=new Element(cls);if(/^g-/.test(cls)){e.clientWidth=W;e.clientHeight=H}return e},
    document:{createElement:()=>new Element(''),documentElement:{dataset:{}}},
    art:id=>`<img data-art="${id}">`,say:t=>spoken.push(t),buzz:noop,tone:noop,noise:noop,
    sfx:new Proxy({},{get:()=>noop}),pointTarget:fn=>({point:fn,isConnected:true}),
    idleHint(fn){ctx.hint=fn},
    FX:{center:o=>o,burst:noop,ring:noop,text:noop,pop:noop,squash:noop,shake:noop,wobble:noop,fly:noop,sprite:()=>({ready:true,img:{}}),loop:()=>noop,
      after(ms,fn){const g=ctx.gen;return later(()=>{if(g===ctx.gen)fn()},ms)},
      tween(ms,fn,{then}={}){const g=ctx.gen,id=later(()=>{if(g!==ctx.gen)return;fn(1);then&&then()},ms);return ()=>timers.delete(id)}}});
  vm.runInContext(read('js/data.js')+';this.NUMS=NUMS;this.SHOP=SHOP;',ctx);
  for(const f of files)vm.runInContext(read(f),ctx);
  const advance=ms=>{const end=now+ms;for(;;){const next=[...timers].sort((a,b)=>a[1].at-b[1].at)[0];if(!next||next[1].at>end)break;timers.delete(next[0]);now=next[1].at;next[1].fn()}now=end};
  return {ctx,stage,spoken,advance,timers,get:names=>vm.runInContext(`({${names}})`,ctx),
    start(id,L){
      const t={done:0};t.relayout=ctx.GAMES[id](stage,L,()=>t.done++);t.relayout();
      t.root=stage.children.at(-1);t.all=cls=>t.root.children.filter(e=>e.classList.contains(cls));t.one=cls=>t.all(cls)[0];
      return t;
    },
    // 東西現在的中心點（feedToken 用 transform 放）
    at(el){const m=/translate\(([-\d.e]+)px,([-\d.e]+)px\)/.exec(el.style.transform);return [+m[1]+parseFloat(el.style.width)/2,+m[2]+parseFloat(el.style.height)/2]},
    tap(el,id=1){el.send('pointerdown',100,100,id);el.send('pointerup',100,100,id)},
    drag(el,x,y,{end='pointerup',id=1}={}){const [a,b]=this.at(el);el.send('pointerdown',a,b,id);el.send('pointermove',(a+x)/2,(b+y)/2,id);el.send('pointermove',x,y+22,id);el.send(end,x,y+22,id)}};
}
const rng=seed=>{let s=seed;return ()=>((s=s*16807%2147483647)/2147483647)};
const WORDS=['一','二','三','四','五','六','七','八','九','十','十一','十二','十三'];

/* ---------- 關卡與規則 ---------- */
{
  const {get}=world(['js/games/feed.js']),{feedLevel,feedRound,feedModel,feedSlots,feedPerRow,feedLayout,feedMiss,feedCount,GAMES}=get('feedLevel,feedRound,feedModel,feedSlots,feedPerRow,feedLayout,feedMiss,feedCount,GAMES');
  assert.equal(new Set(GAMES.feed.lines).size,GAMES.feed.lines.length);
  let prev={min:0,max:0,pre:0,guides:true,auto:true};
  for(let L=2;L<=20;L++){
    const v=feedLevel(L);
    assert.ok(v.min>=prev.min&&v.max>=prev.max&&v.pre>=prev.pre,`L${L} must not get easier`);
    assert.ok(!(v.guides&&!prev.guides)&&!(v.auto&&!prev.auto));
    assert.ok(v.min>=1&&v.max<=10&&v.min<=v.max);
    prev=v;
  }
  assert.deepEqual({...feedLevel(2)},{min:1,max:3,guides:true,auto:true,pre:0});
  assert.equal(feedLevel(3).guides,false,'bowl rings only in the very first level');
  assert.equal(feedLevel(5).auto,false);assert.equal(feedLevel(12).max,10);
  assert.deepEqual({...feedLevel(12)},{...feedLevel(40)});
  // 碗上怎麼說
  for(let n=1;n<=13;n++)assert.equal(feedCount(n),WORDS[n-1]);
  assert.equal(feedMiss(2),'還要再兩條');assert.equal(feedMiss(-2),'太多了，拿回去兩條');
  let games=0,seen=new Set();
  for(let L=2;L<=16;L++)for(let k=0;k<60;k++){
    const rand=rng(L*733+k*17+1),r=feedRound(L,rand,k%11),lv=feedLevel(L);games++;
    assert.ok(r.needed>=lv.min&&r.needed<=lv.max);assert.notEqual(r.needed,k%11===r.needed&&lv.min!==lv.max?r.needed:-1);
    assert.ok(r.total>r.needed&&r.total<=13&&r.start<r.total);
    if(!lv.pre)assert.equal(r.start,0);if(lv.pre<2)assert.ok(r.start<r.needed);
    if(r.start)seen.add(r.start>r.needed?'over':'some');
    // 照提示走，一定走得完，而且不會繞圈
    const m=feedModel(r);let steps=0;
    for(;;){
      const h=m.hint();if(!h)break;
      assert.ok(++steps<=r.total+2,'hint must not loop');
      if(h.ring)assert.equal(m.ring(),0);else if(h.take!==undefined)assert.ok(m.take(h.take));else assert.ok(m.put(h.put));
    }
    assert.ok(m.over);assert.equal(m.bowl.length,r.needed);assert.equal(m.put(0),false);assert.equal(m.ring(),0);
    // 亂玩 40 步之後還是走得完
    const w=feedModel(r);
    for(let i=0;i<40&&!w.over;i++){const q=rand(),f=Math.floor(rand()*r.total);q<.5?w.put(f):q<.85?w.take(f):w.ring()}
    for(let i=0;i<60&&!w.over;i++){const h=w.hint();h.ring?w.ring():h.take!==undefined?w.take(h.take):w.put(h.put)}
    assert.ok(w.over);assert.equal(w.bowl.length,r.needed);assert.equal(new Set(w.bowl).size,r.needed);
  }
  assert.ok(games>=200&&seen.has('over')&&seen.has('some'));
  // 碗裡的魚：排得下、不重疊在同一個位置
  for(let needed=1;needed<=10;needed++)for(let cap=needed;cap<=needed+3;cap++)for(let n=0;n<=cap;n++){
    const per=feedPerRow(needed),list=feedSlots(n,per,cap,220,110);assert.equal(list.length,n);
    for(const p of list)assert.ok(Math.abs(p.x)<=110&&Math.abs(p.y)<=60&&p.w>=28);
    for(let i=0;i<n;i++)for(let j=0;j<i;j++)assert.ok(Math.abs(list[i].x-list[j].x)>20||Math.abs(list[i].y-list[j].y)>15);
  }
  // 排版：五種尺寸都不重疊、不超出、魚夠大、碗在鈴鐺左邊
  for(const [W,H,top] of [[320,568,76],[375,667,80],[390,844,80],[768,1024,80],[667,375,80],[1024,768,80]])for(let total=2;total<=13;total++)for(const bell of [false,true]){
    const l=feedLayout(W,H,top,total,bell),tag=`${W}x${H} n${total} ${bell}`;
    const inside=(r,x1=W)=>r.x>=-1&&r.x+r.w<=x1+1&&r.y+r.h<=H-5;
    assert.ok(inside(l.tray)&&l.tray.y>=top,tag+' tray');assert.ok(inside(l.bowl,l.lw)&&l.bowl.y>top,tag+' bowl');
    assert.ok(l.wide?l.bowl.x+l.bowl.w<=l.tray.x+1:l.bowl.y+l.bowl.h<=l.tray.y,tag+' bowl above tray');
    assert.ok(l.cell*.95>=43,tag+' fish '+l.cell);
    if(bell){assert.ok(l.bell.s>=56&&l.bell.x>=l.bowl.x+l.bowl.w-1&&l.bell.x+l.bell.s<=l.lw+1,tag+' bell right of the bowl');assert.ok(l.bell.y+l.bell.s<=(l.wide?H:l.tray.y)+1)}
    assert.ok(l.ruby.R>=110&&l.ruby.x>=0&&l.ruby.y>=top-2,tag+' ruby '+JSON.stringify(l.ruby));
    for(let i=0;i<total;i++){const p=l.home(i);assert.ok(p.x>l.tray.x+l.cell*.4&&p.x<l.tray.x+l.tray.w-l.cell*.4&&p.y>l.tray.y+10&&p.y<l.tray.y+l.tray.h-34,tag+' fish on ice');
      for(let j=0;j<i;j++){const q=l.home(j);assert.ok(Math.abs(p.x-q.x)>l.cell*.9||Math.abs(p.y-q.y)>l.cell*.7)}}
  }
}

/* ---------- 整關流程 ---------- */
const open=(L,random)=>{const w=world(['js/games/feed.js'],{random}),t=w.start('feed',L);t.fish=t.all('fd-fish');t.bell=t.one('fd-bell');t.bowl=t.one('fd-back');t.ruby=t.one('fd-ruby');t.bubble=t.one('fd-bubble');t.needed=+/<b>(\d+)/.exec(t.bubble.innerHTML)[1];t.in=()=>t.fish.filter(f=>f.classList.contains('in-bowl'));return {w,t}};
for(const L of [2,3,4,5,6,9,12])for(const v of [0,.25,.5,.8,.999999]){
  const {w,t}=open(L,()=>v),lv=w.ctx.feedLevel(L),auto=lv.auto;
  assert.ok(t.needed>=lv.min&&t.needed<=lv.max&&t.fish.length>t.needed&&t.fish.length<=13);
  assert.equal((t.bubble.innerHTML.match(/data-art="fish"/g)||[]).length,t.needed,'the bubble shows every wanted fish');
  assert.equal(!!t.bell,!auto);
  assert.equal(t.one('fd-rings').children.length,lv.guides?t.needed:0,'rings only in the first level');
  w.advance(1000);assert.equal(w.spoken.at(-1),'露比想吃'+w.ctx.NUMS[t.needed-1]+'條魚');
  w.tap(t.bubble);assert.match(w.spoken.at(-1),/^露比想吃/);
  // 一開始就在碗裡的先拿出來，從零開始測
  while(t.in().length&&!auto){w.tap(t.in()[0]);w.advance(700)}
  // 沒拖到碗裡：回盤子，不算
  const b=t.bowl.getBoundingClientRect(),cx=b.left+b.width/2,cy=b.top+b.height*.4;
  w.drag(t.fish[0],300,640);w.advance(700);assert.equal(t.in().length,0,'Missed bowl must not consume fish');
  w.drag(t.fish[0],cx,cy,{end:'pointercancel'});w.advance(700);assert.equal(t.in().length,0,'A cancelled gesture must not feed');
  if(!auto){w.tap(t.bell);assert.equal(w.spoken.at(-1),'還要再'+w.ctx.NUMS[t.needed-1]+'條');w.tap(t.ruby);assert.match(w.spoken.at(-1),/^還要再/)}
  else{w.tap(t.ruby);assert.match(w.spoken.at(-1),/^露比想吃/)}
  // 一半用拖、一半用點
  for(let i=0;i<t.needed;i++){
    i%2?w.drag(t.fish[i],cx,cy):w.tap(t.fish[i]);
    w.tap(t.fish[i],2);                       // 還在飛的時候再點沒有用
    w.advance(460);assert.equal(t.in().length,i+1);assert.equal(w.spoken.at(-1),WORDS[i]);
  }
  if(auto){
    w.tap(t.fish[t.needed]);w.advance(400);assert.equal(t.in().length<=t.needed,true,'Auto-complete must lock immediately');
  }else{
    w.advance(2500);assert.equal(t.done,0,'Advanced rounds require confirmation');
    w.tap(t.fish[t.needed]);w.advance(800);
    w.tap(t.bell);assert.equal(w.spoken.at(-1),'太多了，拿回去一條');
    const back=t.in()[0];w.tap(back);w.advance(700);assert.ok(!back.classList.contains('in-bowl'));
    const two=t.in()[0];w.drag(two,30,650);w.advance(700);assert.ok(!two.classList.contains('in-bowl'),'fish can be dragged out of the bowl');
    w.tap(t.ruby);assert.equal(w.spoken.at(-1),'還要再一條');
    w.tap(two);w.advance(700);assert.equal(t.in().length,t.needed,'Removed fish can be fed again');
    w.tap(t.bell);w.tap(t.ruby);w.tap(t.bell);
  }
  w.advance(6000);
  assert.ok(w.spoken.includes('好好吃！謝謝你！'));assert.equal(t.done,1,'A round awards exactly once');
  assert.equal(w.ctx.hint(),undefined,'no hint after the round');
}
// 超級挑戰：全部的魚都可以放進去數（十以上也念得出來）
for(let k=0;k<30;k++){
  const {w,t}=open(12,rng(k+5));
  t.fish.forEach(f=>{if(!f.classList.contains('in-bowl')){w.tap(f);w.advance(800)}});
  assert.equal(t.in().length,t.fish.length);assert.equal(w.spoken.at(-1),WORDS[t.fish.length-1]);
  w.tap(t.bell);assert.equal(w.spoken.at(-1),'太多了，拿回去'+w.ctx.NUMS[t.fish.length-t.needed-1]+'條');
}
// 照提示玩到過關；中途轉螢幕也不會卡住
for(let L=2;L<=13;L++)for(let k=0;k<6;k++){
  const {w,t}=open(L,rng(L*50+k+1));let n=0;
  for(let i=0;i<400&&!t.done;i++){
    const h=w.ctx.hint();
    if(h){if(h.tap)w.tap(h.tap);else w.drag(h.from,...h.to.point());n++}
    if(i%9===4){t.root.clientWidth=i%2?375:667;t.root.clientHeight=i%2?667:375;t.relayout()}
    w.advance(120);
  }
  assert.equal(t.done,1,`hint finishes L${L}`);assert.ok(n<40);
}
// 離開遊戲：不再說話、不會過關
{
  const {w,t}=open(2,()=>0);
  w.tap(t.fish[0]);w.ctx.gen++;t.root.remove();w.advance(9000);
  assert.equal(t.done,0,'Leaving the game cancels pending completion');assert.deepEqual(w.spoken,[],'Leaving the game cancels pending speech');
}
console.log('Feed tests passed: levels, rules, layout, counting, tap/drag, corrections, hints, completion, and leaving.');
