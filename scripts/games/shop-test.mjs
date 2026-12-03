import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {world} from './feed-test.mjs';
// 小小商店：關卡表、規則、提示走得完、排版不重疊，以及整關流程（先選→總價→一次付清、跑腿／自由、鈴鐺、金幣暗亮、找錢、離開就停）
const FILES=['js/games/shop.js','js/games/feed.js'];
const rng=seed=>{let s=seed;return ()=>((s=s*16807%2147483647)/2147483647)};
const sumOf=(r,list)=>list.reduce((s,i)=>s+r.items[i].p,0);

/* ---------- 關卡與規則 ---------- */
{
  const {get}=world(FILES),{shopLevel,shopRound,shopModel,shopLayout,shopDish,SHOP_MORE,SHOP,GAMES}=get('shopLevel,shopRound,shopModel,shopLayout,shopDish,SHOP_MORE,SHOP,GAMES');
  assert.equal(new Set(GAMES.shop.lines).size,GAMES.shop.lines.length);
  for(const it of SHOP_MORE)assert.ok(GAMES.shop.lines.some(s=>s.startsWith(it.n+'要')),it.n);
  const assets=vm.createContext({});vm.runInContext(readFileSync(new URL('../../js/assets.js',import.meta.url),'utf8')+';this.A=ASSETS',assets);
  for(const it of [...SHOP,...SHOP_MORE])assert.ok(assets.A[it.id].img,it.id);
  assert.equal(new Set([...SHOP,...SHOP_MORE].map(x=>x.id)).size,SHOP.length+SHOP_MORE.length);
  let prev={targets:0,items:0,maxP:0,money:[0,0],errand:true,slots:true,confirm:false};
  for(let L=2;L<=20;L++){
    const v=shopLevel(L);
    if(v.errand){assert.ok(v.targets>=prev.targets);assert.ok(prev.errand,'errands come first')}
    else{assert.ok(v.money[0]>=prev.money[0]&&v.money[1]>=prev.money[1]&&v.money[1]<=10);prev.money=v.money}
    assert.ok(v.items>=prev.items&&v.maxP>=prev.maxP&&!(v.slots&&!prev.slots)&&!(prev.confirm&&!v.confirm),`L${L} must not get easier`);
    prev={...v,money:v.money||prev.money};
  }
  assert.equal(shopLevel(2).targets,1);assert.equal(shopLevel(3).targets,2);assert.equal(shopLevel(4).errand,false);
  assert.equal(shopLevel(5).slots,true);assert.equal(shopLevel(6).slots,false);assert.equal(shopLevel(7).confirm,false);for(let L=2;L<=14;L++)assert.equal(shopLevel(L).confirm,false,'Pay once, no change');
  assert.deepEqual(JSON.stringify(shopLevel(12)),JSON.stringify(shopLevel(40)));
  let games=0;
  for(let L=2;L<=14;L++)for(let k=0;k<60;k++){
    const rand=rng(L*911+k*13+1),r=shopRound(L,rand);games++;
    assert.equal(r.items.length,shopLevel(L).items);assert.equal(new Set(r.items.map(x=>x.id)).size,r.items.length,'no duplicates on the shelf');
    assert.ok(r.money>=1&&r.money<=10);
    if(r.errand){assert.equal(r.targets.length,shopLevel(L).targets);assert.equal(new Set(r.targets).size,r.targets.length);assert.ok(sumOf(r,r.targets)<=r.money&&r.items.every(x=>x.p<=r.maxP))}
    else{const p=r.items.map(x=>x.p).sort((a,b)=>a-b);assert.ok(p[0]+p[1]<=r.money,'can always afford two things')}
    // 照提示走完
    const m=shopModel(r);let steps=0;
    for(;;){
      assert.ok(++steps<40,'hint must not loop');
      const h=m.hint();
      if(!h){if(m.ready()){assert.ok(m.checkout());continue}break}
      if(h.item!==undefined)assert.equal(m.toggle(h.item),'in');
      else if(h.coin)assert.ok(m.pay());
      else if(m.phase==='pick')assert.ok(m.checkout());
      else assert.equal(m.ring(),0);
    }
    assert.equal(m.phase,'done');assert.equal(m.paid,m.sum());assert.ok(m.sum()<=r.money);
    assert.equal(m.pay(),false);assert.equal(m.unpay(),false);assert.equal(m.toggle(0),null);
    // 亂玩以後還是走得完
    const w=shopModel(r);
    for(let i=0;i<60&&w.phase!=='done';i++){
      const q=rand(),n=Math.floor(rand()*r.items.length);
      if(q<.45)w.toggle(n);else if(q<.55)w.checkout();else if(q<.8)w.pay();else if(q<.9)w.unpay();else w.ring();
      assert.ok(w.sum()<=r.money&&w.paid<=r.money);
      if(w.phase==='pick')assert.equal(w.paid,0,'choose first, pay later');
    }
    for(let i=0;i<60&&w.phase!=='done';i++){const h=w.hint();if(!h){w.checkout();continue}h.item!==undefined?w.toggle(h.item):h.coin?w.pay():w.phase==='pick'?w.checkout():w.ring()}
    assert.equal(w.phase,'done');assert.ok(w.paid>=w.sum());
  }
  assert.ok(games>=200);
  // 盤子裡的格子：不重疊、不超出
  for(const w of [200,260,340,600])for(const h of [50,64,110])for(let cap=1;cap<=10;cap++){
    const d={x:10,y:400,w,h},list=shopDish(cap,cap,d);
    list.forEach((p,i)=>{assert.ok(p.x-p.s/2>=d.x&&p.x+p.s/2<=d.x+w&&p.y-p.s/2>=d.y-1&&p.y+p.s/2<=d.y+h+1&&p.s>=15,JSON.stringify([w,h,cap,p]));
      for(let j=0;j<i;j++)assert.ok(Math.hypot(p.x-list[j].x,p.y-list[j].y)>=p.s*.99)});
  }
  // 排版：五種尺寸都不超出、不重疊、夠大
  for(const [W,H,top] of [[320,568,76],[375,667,80],[390,844,80],[768,1024,80],[667,375,80],[1024,768,80]])for(let n=3;n<=5;n++)for(let money=2;money<=10;money++)for(const bell of [false,true]){
    const l=shopLayout(W,H,top,n,money,bell),tag=`${W}x${H} n${n} m${money} ${bell}`;
    const inside=r=>r.x>=0&&r.x+r.w<=W+1&&r.y>=top&&r.y+r.h<=H-5;
    for(const k of ['shelf','purse','dish','cart','reg'])assert.ok(inside(l[k]),tag+' '+k+JSON.stringify(l[k]));
    assert.ok(l.shelf.it>=44,tag+' item '+l.shelf.it);assert.ok(l.coin>=40,tag+' coin '+l.coin);
    assert.ok(l.shelf.y>=l.awn,tag+' shelf under the awning');
    if(l.wide){assert.ok(l.shelf.y+l.shelf.h<=l.purse.y,tag);assert.ok(l.shelf.x+l.shelf.w<=l.counter.x+1&&l.purse.x+l.purse.w<=l.counter.x+6,tag)}
    else{assert.ok(l.shelf.y+l.shelf.h<=l.cy-70,tag+' counter below shelf');assert.ok(l.dish.y+l.dish.h<l.purse.y-4,tag+' dish above purse')}
    assert.ok(l.ruby.R>=100&&l.ruby.x>=0&&l.ruby.y>=l.awn-12,tag+' ruby '+JSON.stringify([l.ruby,l.awn]));
    assert.ok(l.cart.x>l.ruby.x+l.ruby.R*.45&&l.cart.x+l.cart.w<=l.reg.x+l.reg.w*.3&&l.cart.w>=62,tag+' cart '+JSON.stringify(l.cart));
    if(bell)assert.ok(l.bell.s>=56&&l.bell.x>=l.dish.x+l.dish.w&&l.bell.x+l.bell.s<=W&&l.bell.y+l.bell.s<=H&&(l.wide||l.bell.y+l.bell.s<=l.purse.y+8),tag+' bell');
    else assert.ok(l.note.h>=44&&l.note.x+l.note.w<=l.reg.x+l.reg.w*.5,tag+' note '+JSON.stringify(l.note));
    for(let i=0;i<money;i++){const p=l.home(i);assert.ok(p.x-l.coin/2>=l.purse.x+4&&p.x+l.coin/2<=l.purse.x+l.purse.w-4&&p.y-l.coin/2>=l.purse.y+18&&p.y+l.coin/2<=l.purse.y+l.purse.h,tag+' coin in purse');
      for(let j=0;j<i;j++)assert.ok(Math.hypot(p.x-l.home(j).x,p.y-l.home(j).y)>=l.coin*.98,tag+' coins apart')}
    for(let i=0;i<n;i++){const p=l.spot(i);assert.ok(p.x-l.shelf.it/2>=l.shelf.x&&p.x+l.shelf.it/2<=l.shelf.x+l.shelf.w&&p.y-l.shelf.it/2>=l.shelf.y-1&&p.base+l.shelf.plank*.5+l.shelf.tag<=l.shelf.y+l.shelf.h+4,tag+' item on shelf');
      for(let j=0;j<i;j++){const q=l.spot(j);assert.ok(Math.abs(p.x-q.x)>=l.shelf.it*.98||Math.abs(p.y-q.y)>=l.shelf.it)}}
  }
}

/* ---------- 整關流程 ---------- */
const open=(L,random)=>{
  const w=world(FILES,{random}),keep=w.get('shopModel');
  // 偷看這一關的題目和規則
  let round,model;
  w.ctx.peek=(r,m)=>{round=r;model=m};
  vm.runInContext('{const f=shopModel;shopModel=r=>{const m=f(r);peek(r,m);return m}}',w.ctx);
  assert.ok(keep);
  const t=w.start('shop',L);
  Object.assign(t,{round,model,items:t.all('sp-item'),coins:t.all('sp-coin'),bell:t.one('sp-bell'),note:t.one('sp-note'),screen:t.one('sp-reg').children[0],plate:t.one('sp-plate'),
    tags:t.all('sp-tag'),paid:()=>t.coins.filter(c=>c.classList.contains('in-dish')).length,
    dish:()=>{const r=t.plate.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}});
  return {w,t};
};
const N=['一','兩','三','四','五','六','七','八','九','十'];
for(const L of [2,3])for(let k=0;k<8;k++){
  // 跑腿：要買的放齊就自動結帳
  const {w,t}=open(L,rng(L*97+k+1)),r=t.round,names=r.targets.map(i=>r.items[i].n).join('和');
  assert.equal(t.bell,undefined);assert.equal((t.note.innerHTML.match(/<i>/g)||[]).length,r.targets.length);
  w.advance(600);assert.equal(w.spoken.at(-1),'幫我買'+names);
  assert.ok(t.root.classList.contains('is-pick'));assert.ok(t.coins.every(c=>!c.classList.contains('is-on')),'coins stay dark until paying');
  w.tap(t.coins[0]);assert.equal(w.spoken.at(-1),'先選要買的東西');w.advance(500);assert.equal(t.paid(),0);
  const other=r.items.findIndex((_,i)=>!r.targets.includes(i));
  w.tap(t.items[other]);assert.equal(w.spoken.at(-1),'要買'+names+'喔');w.advance(800);assert.equal(t.model.cart.length,0);
  // 放進去、拿出來、再放進去
  const first=r.targets[0];
  w.tap(t.items[first]);w.advance(440);assert.ok(t.items[first].classList.contains('in-cart'));assert.equal(w.spoken.at(-1),r.items[first].n+'要'+N[r.items[first].p-1]+'個金幣');
  assert.match(t.screen.innerHTML,new RegExp(`<b>${r.items[first].p}</b>`),'total on the register');
  w.tap(t.coins[0]);assert.equal(w.spoken.at(-1),'先結帳喔');
  w.advance(350);w.tap(t.items[first]);w.advance(500);assert.ok(!t.items[first].classList.contains('in-cart'));assert.equal(t.screen.innerHTML,'');
  w.advance(2500);assert.equal(t.model.phase,'pick','taking it out cancels checkout');
  for(const i of r.targets){
    const c=t.one('sp-cart-f').getBoundingClientRect();
    w.drag(t.items[i],c.left+c.width/2,c.top+c.height/2);w.advance(900);
  }
  w.advance(1500);assert.equal(t.model.phase,'pay');assert.ok(t.root.classList.contains('is-pay'));
  const sum=sumOf(r,r.targets);
  assert.equal(w.spoken.at(-1),'一共'+N[sum-1]+'個金幣');assert.ok(t.coins.every(c=>c.classList.contains('is-on')));
  assert.equal(t.one('sp-holes').children.length,sum,'one slot for every coin');
  // 點或拖都可以；拖錯地方回錢包；放進去的可以拿回來
  w.drag(t.coins[0],100,660);w.advance(600);assert.equal(t.model.paid,0);
  w.drag(t.coins[0],...t.dish(),{end:'pointercancel'});w.advance(600);assert.equal(t.model.paid,0);
  w.drag(t.coins[0],...t.dish());w.advance(600);assert.equal(t.model.paid,1);
  if(sum>1){assert.equal(w.spoken.at(-1),'一');w.tap(t.coins[0]);w.advance(800);assert.equal(t.model.paid,0);w.tap(t.coins[0]);w.advance(600)}
  for(let i=1;i<sum;i++){w.tap(t.coins[i]);w.tap(t.coins[i],2);w.advance(600);assert.equal(w.spoken.at(-1),i+1===2?'二':N[i])}
  assert.equal(t.model.phase,'done');
  w.tap(t.coins.at(-1));w.tap(t.items[other]);w.advance(8000);
  assert.ok(w.spoken.includes('謝謝光臨！'));assert.equal(t.done,1,'A round awards exactly once');assert.equal(w.ctx.hint(),undefined);
}
for(const L of [4,5,6,7,8,9,12])for(let k=0;k<8;k++){
  // 自由：不能超過錢包、鈴鐺結帳；L≥8 付好要按鈴鐺，給太多會找錢
  const {w,t}=open(L,rng(L*131+k+3)),r=t.round;
  assert.ok(t.bell&&!t.note);assert.equal(t.coins.length,r.money);assert.ok(r.money<=10);
  w.advance(600);assert.equal(w.spoken.at(-1),'你有'+N[r.money-1]+'個金幣，想買什麼呢？');
  assert.ok(t.bell.classList.contains('is-off'),'no checkout before choosing');
  w.tap(t.bell);assert.equal(w.spoken.at(-1),'先選要買的東西');assert.equal(t.model.phase,'pick');
  const cheap=r.items.map((x,i)=>i).sort((a,b)=>r.items[a].p-r.items[b].p)[0];
  w.tap(t.items[cheap]);w.advance(600);assert.ok(!t.bell.classList.contains('is-off'));
  const dear=r.items.findIndex((x,i)=>i!==cheap&&r.items[cheap].p+x.p>r.money);
  if(dear>=0){assert.ok(t.tags[dear].classList.contains('is-dear'));w.tap(t.items[dear]);assert.equal(w.spoken.at(-1),'錢不夠喔');w.advance(900)}
  if(t.model.phase==='pick'){w.tap(t.bell)}
  assert.equal(t.model.phase,'pay');
  const sum=t.model.sum();assert.equal(w.spoken.at(-1),'一共'+N[sum-1]+'個金幣');
  assert.equal(t.one('sp-holes').children.length,r.slots?sum:0);
  w.advance(600);
  if(!r.confirm){
    for(let i=0;i<sum;i++){w.tap(t.coins[i]);w.advance(600)}
  }else{
    if(sum>1){w.tap(t.bell);assert.equal(w.spoken.at(-1),'還差'+N[sum-1]+'個金幣');w.advance(400)}
    const extra=Math.min(2,r.money-sum);
    for(let i=0;i<sum+extra;i++){w.tap(t.coins[i]);w.advance(600)}
    assert.equal(t.done,0);w.advance(3000);assert.equal(t.done,0,'waits for the bell');
    w.tap(t.bell);
    w.advance(7000);
    if(extra)assert.ok(w.spoken.includes('找你'+N[extra-1]+'個金幣'));
    assert.equal(t.coins.filter(c=>c.classList.contains('is-gone')).length,sum,'change goes back to the purse');
  }
  w.advance(8000);assert.ok(w.spoken.includes('謝謝光臨！'));assert.equal(t.done,1);
}
// 買到買不起別的：自動結帳
{
  let auto=0;
  for(let k=0;k<20;k++){
    const {w,t}=open(6,rng(k+77));
    for(let i=0;i<t.items.length;i++)if(t.model.fits(i)){w.tap(t.items[i]);w.advance(700)}
    w.advance(1800);if(t.model.phase==='pay')auto++;
  }
  assert.equal(auto,20);
}
// 照提示玩到過關，中途轉螢幕也不會卡住
for(let L=2;L<=13;L++)for(let k=0;k<6;k++){
  const {w,t}=open(L,rng(L*71+k+9));let n=0;
  for(let i=0;i<500&&!t.done;i++){
    const h=w.ctx.hint();
    if(h){if(h.tap)w.tap(h.tap);else w.drag(h.from,...h.to.point());n++}
    if(i%9===4){t.root.clientWidth=i%2?375:667;t.root.clientHeight=i%2?667:375;t.relayout()}
    w.advance(120);
  }
  assert.equal(t.done,1,`hint finishes L${L} seed ${k}`);assert.ok(n<40);
}
// 離開遊戲：不再說話、不會過關
{
  const {w,t}=open(2,rng(5));
  w.tap(t.items[t.round.targets[0]]);w.ctx.gen++;t.root.remove();const n=w.spoken.length;w.advance(9000);
  assert.equal(t.done,0);assert.equal(w.spoken.length,n);assert.equal(t.model.phase,'pick');
}
console.log('Shop tests passed: levels, rules, layout, errand/free flow, dark coins, checkout bell, paying, change, hints, and leaving.');
