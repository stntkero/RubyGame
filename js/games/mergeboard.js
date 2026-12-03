// 合合屋：點魔法籃蹦出小東西，兩個一樣的拖在一起（或點一個再點另一個）就變成下一級，做出小動物想要的就送給牠
const MB_NAMES={
  a:['種子','小芽','花苞','小花','花束','花車'],
  b:['雞蛋','破殼小雞','小雞','母雞','母雞一家','雞舍'],
  c:['麵團','餅乾','杯子蛋糕','蛋糕','生日蛋糕','城堡蛋糕'],
  d:['毛線球','手套','圍巾','毛衣','毛線小熊','小熊籃子']
};
// 地墊的顏色跟著第一條鏈換：[外框亮, 外框暗, 格子一, 格子二]
const MB_RUGS={a:['#B9E7A6','#8CCB7B','#F4FFE9','#E2F6D3'],b:['#FFDF8C','#F2BC57','#FFFAE6','#FFEFC4'],c:['#FFC1D8','#F08DB4','#FFF5F9','#FFE3EE'],d:['#D9C6FF','#AE92EC','#F9F5FF','#EBE1FF']};
const MB_GUESTS=['dog','cat','rabbit','bear','panda','lion','frog','monkey','pig','unicorn','elephant','giraffe'];
const MB_TOP=6,MB_PAD=12,MB_GAP=8;
// [欄, 列, 幾條鏈, 同時幾位客人, 每張訂單的等級, 一開始就在地墊上的等級, 籃子直接給 2 級的機率]
const MB_LEVELS=[
  [4,4,1,1,[2,2,3],[1,1,1,1],0],
  [4,4,1,1,[2,3,3],[1,1,1,1,1,1],0],
  [4,4,1,1,[3,3,3],[2,2,1,1],0],
  [4,4,2,2,[3,3,3],[1,1,1,1,2],0],
  [4,5,2,2,[3,4,3],[2,2,2,1,1],0],
  [4,5,2,2,[4,3,3],[2,2,1,1,1],.1],
  [4,5,2,2,[4,3,4],[2,2,2,2,2],.2],
  [4,5,2,2,[4,4,3],[2,2,2,2,1],.3],
  [4,5,2,2,[4,4,4],[3,2,2,2,2],.3],
  [4,5,2,2,[5,3,4],[3,3,2,2,2],.5],
  [4,5,2,2,[5,3,4],[3,3,2,2,1],.5]
];
function mbLevel(L){
  const [cols,rows,chains,slots,orders,start,lucky]=MB_LEVELS[Math.max(0,Math.min(MB_LEVELS.length-1,L-2))];
  return {cols,rows,chains,slots,orders,start,lucky};
}
// 一個 l 級的東西值幾個 1 級
function mbUnits(list){return list.reduce((n,l)=>n+2**(l-1),0)}
function mbOrders(lv,keys){return lv.orders.map((l,i)=>({k:keys[i%keys.length],l}))}
function mbStart(lv,keys){return lv.start.map((l,i)=>({k:keys[(i>>1)%keys.length],l}))}
// 每一種可以合的東西挑最近的一對：[[i,j],…]（off 是正在飛或正被拿著的，不算）
function mbPairs(cells,cols){
  const same=new Map(),gap=(i,j)=>Math.hypot(i%cols-j%cols,Math.floor(i/cols)-Math.floor(j/cols));
  cells.forEach((t,i)=>{if(t&&!t.off&&t.l<MB_TOP)same.set(t.k+t.l,(same.get(t.k+t.l)||[]).concat(i))});
  const out=[];
  for(const list of same.values()){
    let best=null,d=Infinity;
    list.forEach((i,x)=>list.slice(x+1).forEach(j=>{if(gap(i,j)<d){d=gap(i,j);best=[i,j]}}));
    if(best)out.push(best);
  }
  return out;
}
// 下一步：送給客人 → 合有人要的（等級高的先）→ 再拿一個 → 沒位子了就合別的 → 真的沒得合就收走兩個最低級的
function mbPlan(cells,cols,orders){
  for(const [o,order] of orders.entries()){
    const i=cells.findIndex(t=>t&&!t.off&&t.k===order.k&&t.l===order.l);
    if(i>=0)return {give:i,o};
  }
  const pairs=mbPairs(cells,cols).sort((p,q)=>cells[q[0]].l-cells[p[0]].l);
  const useful=pairs.find(([i])=>orders.some(o=>o.k===cells[i].k&&o.l>cells[i].l));
  if(useful)return {merge:useful};
  if(cells.includes(null))return {tap:true};
  if(pairs.length)return {merge:pairs.at(-1)};
  const low=cells.map((t,i)=>i).filter(i=>!cells[i].off).sort((i,j)=>cells[i].l-cells[j].l).slice(0,2);
  return {clear:low};
}
// 籃子下一個給什麼：還缺越多的客人越優先
function mbNext(cells,orders,lucky,rand=Math.random){
  const want=orders.map(o=>.3+Math.max(0,mbUnits([o.l])-mbUnits(cells.filter(t=>t&&t.k===o.k&&t.l<o.l).map(t=>t.l))));
  let r=rand()*want.reduce((a,b)=>a+b,0),i=0;
  while(i<want.length-1&&r>=want[i])r-=want[i++];
  return {k:orders[i].k,l:orders[i].l>3&&rand()<lucky?2:1};
}
const MB_BAG_BACK='<svg class="mb-bag-back" viewBox="0 0 130 104" aria-hidden="true" fill="none" stroke="#2F3A68" stroke-linejoin="round" stroke-linecap="round"><path d="M26 54C20-4 110-4 104 54" stroke-width="15"/><path d="M26 54C20-4 110-4 104 54" stroke="#E9A858" stroke-width="8"/><path d="M28 46C28 2 102 2 102 46" stroke="#FFDCA0" stroke-width="2.5" stroke-dasharray="6 7"/><ellipse cx="65" cy="52" rx="53" ry="15" fill="#8A4B2A" stroke-width="4"/></svg>';
const MB_BAG_FRONT='<svg class="mb-bag-front" viewBox="0 0 130 104" aria-hidden="true" fill="none" stroke="#2F3A68" stroke-linejoin="round" stroke-linecap="round"><defs><linearGradient id="mbw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFD08A"/><stop offset="1" stop-color="#DE9444"/></linearGradient></defs><path d="M13 55c3 26 8 38 18 43 12 4 56 4 68 0 10-5 15-17 18-43-24 13-80 13-104 0z" fill="url(#mbw)" stroke-width="4"/><g stroke="#A8632A" stroke-width="2.6" opacity=".75"><path d="M20 72q7 5 14 2t14 3 14 2 14-1 14-3 14-1 8-3M24 86q7 4 13 2t14 3 14 1 14-1 14-3 12-2"/><path d="M34 66v8M56 69v8M78 69v7M98 66v7M44 80v8M66 81v9M88 80v8" stroke-width="3.4"/></g><path d="M10 50c5 17 105 17 110 0 5 14-12 22-55 22S5 64 10 50z" fill="#FFDCA0" stroke-width="4"/><path d="M16 60q10 6 24 7" stroke="#fff" stroke-width="3" opacity=".8"/><g stroke-width="3.4" fill="#FF8FB8"><path d="M65 74c-8-13-27-13-25 1 2 11 17 7 25-1zM65 74c8-13 27-13 25 1-2 11-17 7-25-1z"/><path d="M46 70q4-4 9-1M84 70q-4-4-9-1" stroke="#fff" stroke-width="2.4"/><circle cx="65" cy="74" r="7" fill="#FFD35C"/></g></svg>';
// 屋簷：n 個圓弧的條紋布
function mbAwning(n){
  const w=20,arc=i=>`M${i*w} 0v15a10 9 0 0 0 ${w} 0V0z`;
  return `<svg viewBox="-2 -2 ${n*w+4} 28" preserveAspectRatio="none" aria-hidden="true" stroke="#2F3A68" stroke-width="3.4" stroke-linejoin="round">${Array.from({length:n},(_,i)=>`<path vector-effect="non-scaling-stroke" d="${arc(i)}" fill="${i%2?'#FFFDF7':'#FF9EC0'}"/>`).join('')}</svg>`;
}

GAMES.mergeboard=function(stage,L,done){
  const lv=mbLevel(L),keys=pick(Object.keys(MB_NAMES),lv.chains),cells=Array(lv.cols*lv.rows).fill(null),born=gen;
  const root=div('g-mergeboard'),shop=div('mb-shop'),crowd=div('mb-crowd'),stars=div('mb-stars'),rug=div('mb-rug'),foot=div('mb-foot'),ruby=div('mb-ruby'),bag=document.createElement('button'),peek=div('mb-peek');
  MB_RUGS[keys[0]].forEach((c,i)=>root.style.setProperty('--r'+i,c));
  shop.innerHTML=`<div class="mb-wall"></div><div class="mb-awning">${mbAwning(9)}</div>`;
  const counter=div('mb-counter');counter.append(stars);shop.append(crowd,counter);
  bag.className='mb-bag';bag.setAttribute('aria-label','魔法籃');
  bag.innerHTML=MB_BAG_BACK;peek.innerHTML=art(`chain_${keys[0]}1`);bag.append(peek);bag.insertAdjacentHTML('beforeend',MB_BAG_FRONT);
  ruby.innerHTML=art('ruby')+art('ruby_cheer');foot.append(ruby,bag);
  const pads=cells.map(()=>{const c=div('mb-cell');rug.append(c);return c});
  const starSlots=lv.orders.map(()=>{const s=div('mb-star');s.innerHTML=art('star');stars.append(s);return s});
  root.append(shop,rug,foot);stage.append(root);
  ['heart',...keys.flatMap(k=>MB_NAMES[k].map((_,l)=>`chain_${k}${l+1}`))].forEach(id=>{const src=ASSETS[id].img;if(src)new Image().src=src});

  const queue=mbOrders(lv,keys),animals=pick(MB_GUESTS,queue.length),guests=[],items=[],named=new Set();
  let geo=null,ready=false,finished=false,served=0,came=0,upcoming=null,idle=0,leaning=[],chosen=null,nag=0;
  const anim=(el,frames,ms,easing='ease-out')=>el.animate(frames,{duration:reduceMotion?Math.min(ms,80):ms,easing});
  const local=o=>{const r=root.getBoundingClientRect(),p=FX.center(o);return [p.x-r.left,p.y-r.top]};
  const corner=i=>{const c=i%lv.cols,r=Math.floor(i/lv.cols),[x,y]=geo.flip?[r,c]:[c,r];return [geo.x+x*geo.cell,geo.y+y*geo.cell]};
  const open=()=>guests.filter(g=>g.open);
  const free=t=>!t.off&&t.drag===null;
  // 給純邏輯看的盤面：正被拿著的也算 off
  const view=()=>cells.map(t=>t&&{k:t.k,l:t.l,off:!free(t)});

  /* ---------- 物品 ---------- */
  const put=t=>{const [x,y]=corner(t.i);t.el.style.translate=`${x}px ${y}px`};
  function add(k,l,i){
    const t={k,l,i,off:false,drag:null,claim:null,el:div('mb-item'),pic:div('mb-pic')};
    t.el.append(t.pic);paint(t);cells[i]=t;items.push(t);root.append(t.el);
    if(geo)put(t);
    grab(t);return t;
  }
  // 圖要跟動畫同一格出現，不可以先空白一下
  const show=(el,id)=>{el.innerHTML=art(id);el.firstElementChild.decoding='sync'};
  const paint=t=>show(t.pic,`chain_${t.k}${t.l}`);
  function drop(t){if(cells[t.i]===t)cells[t.i]=null;items.splice(items.indexOf(t),1);t.el.remove()}
  // 從 (ax,ay) 拋物線飛到 (bx,by)（都是物品左上角）
  function arc(t,[ax,ay],[bx,by],ms,up,s0,s1,then){
    const f=[];
    for(let i=0;i<=12;i++){const k=i/12;f.push({translate:`${ax+(bx-ax)*k}px ${ay+(by-ay)*k-up*4*k*(1-k)}px`,scale:String(s0+(s1-s0)*k)})}
    t.el.classList.add('fly');
    anim(t.el,f,ms,'cubic-bezier(.4,.1,.6,1)').onfinish=()=>{if(born===gen){t.el.classList.remove('fly');then()}};
  }
  const hop=(t,k=.2)=>{if(!reduceMotion)anim(t.pic,[{translate:'0 0',scale:'1 1'},{translate:'0 0',scale:'1.1 .88',offset:.18},{translate:`0 ${-geo.cell*k}px`,scale:'.94 1.08',offset:.5},{translate:'0 0',scale:'1.1 .9',offset:.82},{translate:'0 0',scale:'1 1'}],420)};
  const twin=t=>items.find(o=>o!==t&&free(o)&&o.k===t.k&&o.l===t.l&&t.l<MB_TOP);

  /* ---------- 魔法籃 ---------- */
  function nextUp(){
    const list=open().length?open():queue.slice(0,1);
    if(list.length)upcoming=mbNext(view(),list,lv.lucky);
    show(peek,`chain_${upcoming.k}${upcoming.l}`);peek.classList.toggle('lucky',upcoming.l>1);
    anim(peek,[{translate:'0 60%',scale:.6},{translate:'0 -14%',scale:1.08,offset:.6},{translate:'0 0',scale:1}],320);
  }
  function dig(){
    buzz(15);calm();
    const spots=cells.map((t,i)=>i).filter(i=>!cells[i]);
    if(!spots.length){
      // 滿了：先叫一對好朋友跳一跳，再按就讓露比幫忙合
      FX.shake(bag,9,420);sfx.bonk();
      const plan=mbPlan(view(),lv.cols,open()),pair=plan.merge||mbPairs(view(),lv.cols)[0];
      if(pair&&++nag>(diff===1?1:2)){nag=0;cheer(700);slide(cells[pair[0]],cells[pair[1]]);return}
      lean(true);
      if(diff===1)hintNow();
      return;
    }
    throwIn(upcoming.k,upcoming.l,pick(spots,1)[0]);
    nextUp();
  }
  function throwIn(k,l,i){
    const t=add(k,l,i),[bx,by]=local(peek),s=geo.cell;
    t.off=true;
    sfx.bubble();FX.squash(bag,300);FX.burst(peek,{n:6,size:5,speed:150,life:.5});
    arc(t,[bx-s/2,by-s/2],corner(i),400,56,.5,1,()=>{t.off=false;land(t);check()});
  }
  function land(t){
    const p=pads[t.i];
    t.el.dataset.tap='1';
    FX.squash(t.pic,340);tone(240+t.l*60,.1,'sine',0,.16);
    FX.burst(p,{n:5,shape:'smoke',colors:['#FFFFFFCC'],speed:70,size:6,life:.4,up:10,g:60});
    if(t.l>1){FX.ring(p,{color:'#FFD35C',r:geo.cell*.6});sfx.sparkle()}
    if(ready)name(t);
  }

  /* ---------- 拖曳 ---------- */
  const ends=['pointerup','pointercancel','lostpointercapture'];
  function grab(t){
    t.el.addEventListener('pointerdown',e=>{
      e.preventDefault();
      if(finished||!free(t))return;
      const sx=e.clientX,sy=e.clientY,[x0,y0]=corner(t.i);
      let moved=false,hot=null,px=sx,tilt=0;
      t.drag=e.pointerId;try{t.el.setPointerCapture(e.pointerId)}catch(_){}
      t.el.classList.add('drag');sfx.pop();buzz(12);
      const friend=twin(t);if(friend)friend.el.classList.add('friend');
      const light=n=>{if(n===hot)return;hot?.classList.remove('hot');hot=n;hot?.classList.add('hot')};
      const move=ev=>{
        if(ev.pointerId!==t.drag)return;
        const dx=ev.clientX-sx,dy=ev.clientY-sy;
        if(!moved&&Math.hypot(dx,dy)>=TAP_SLOP){moved=true;choose(null)}
        tilt+=(Math.max(-16,Math.min(16,(ev.clientX-px)*1.6))-tilt)*.35;px=ev.clientX;
        t.el.style.translate=`${x0+dx}px ${y0+dy-DRAG_LIFT}px`;t.pic.style.rotate=tilt+'deg';
        if(moved)light(target(t,ev)?.el);
      };
      const up=ev=>{
        if(ev.pointerId!==t.drag)return;
        t.el.removeEventListener('pointermove',move);ends.forEach(n=>t.el.removeEventListener(n,up));
        const to=ev.type==='pointerup'&&moved?target(t,ev):null;
        t.drag=null;t.el.classList.remove('drag');t.pic.style.rotate='';light(null);
        items.forEach(o=>o.el.classList.remove('friend'));
        put(t);
        if(finished)return;
        if(to)to.act();
        else if(!moved&&ev.type==='pointerup')tap(t);
        if(t.claim)FX.after(500,()=>deliver(t.claim,t));
        check();
      };
      t.el.addEventListener('pointermove',move);ends.forEach(n=>t.el.addEventListener(n,up));
    });
  }
  // 放手會發生什麼：靠近一樣的就合、靠近客人就送、空格就搬過去、別的東西就交換
  function target(t,ev){
    const [fx,fy]=local([ev.clientX,ev.clientY]),s=geo.cell,at=[[fx,fy],[fx,fy-DRAG_LIFT]];
    const near=([x,y])=>Math.min(...at.map(p=>Math.hypot(p[0]-x,p[1]-y)));
    const mid=i=>corner(i).map(v=>v+s/2);
    let mate=null,d=s*.82;
    for(const o of items)if(o!==t&&free(o)&&o.k===t.k&&o.l===t.l&&t.l<MB_TOP){const k=near(mid(o.i));if(k<d){d=k;mate=o}}
    if(mate)return {el:mate.el,act:()=>merge(t,mate)};
    const g=guests.find(n=>n.open&&n.box(ev.clientX,ev.clientY));
    if(g)return {el:g.el,act:()=>g.k===t.k&&g.l===t.l?give(g,t):refuse(g)};
    let cell=-1;d=s*.72;
    cells.forEach((o,i)=>{const [x,y]=mid(i),k=Math.hypot(at[1][0]-x,at[1][1]-y+DRAG_LIFT/2);if(k<d){d=k;cell=i}});
    if(cell<0||cell===t.i)return null;
    const other=cells[cell];
    if(other&&!free(other))return null;
    return {el:pads[cell],act:()=>shift(t,cell,other)};
  }
  function shift(t,i,other){
    const from=t.i;
    cells[from]=other;cells[i]=t;t.i=i;put(t);
    if(other){other.i=from;put(other);hop(other,.14);sfx.slide()}
    tone(300,.09,'sine',0,.18);buzz(12);FX.squash(t.pic);FX.ring(pads[i],{color:'#FFFDF7',r:geo.cell*.55,w:5,life:.3});
  }
  // 不會拖也能玩：點一個、再點另一個一樣的就合；同一個點兩下，另一個自己滑過來
  function tap(t){
    const was=chosen,o=twin(t);
    choose(null);
    if(o&&was===t){slide(o,t);return}
    if(was&&was!==t&&items.includes(was)&&free(was)&&was.k===t.k&&was.l===t.l&&t.l<MB_TOP){slide(was,t);return}
    poke(t,o);
    if(o)choose(t);
  }
  function choose(t){chosen?.el.classList.remove('pick');chosen=t;t?.el.classList.add('pick')}
  function slide(a,b){
    const [p,q]=[corner(a.i),corner(b.i)];
    sfx.whoosh();merge(a,b,Math.min(340,120+Math.hypot(q[0]-p[0],q[1]-p[1])*.8));
  }
  function poke(t,o){
    hop(t,.26);sfx.note(t.l);
    FX.burst(t.el,{n:5,size:4,speed:110,life:.45});
    if(o)FX.after(110,()=>{hop(o,.2);sfx.note(t.l+2)});
    if(diff===1)hintNow(t.el);
  }
  function merge(a,b,ms=110){
    [a,b].forEach(t=>{t.off=true;unclaim(t)});choose(null);nag=0;
    cells[a.i]=null;a.i=b.i;a.el.classList.add('suck');a.el.style.transitionDuration=ms+'ms';put(a);
    anim(b.pic,[{scale:'1 1'},{scale:'1.16 .84'}],ms);
    sfx.slide();
    FX.after(ms,()=>{
      const l=b.l+1,c=FX.center(pads[b.i]);
      drop(a);cells[b.i]=b;b.l=l;paint(b);
      anim(b.pic,[{scale:.35,rotate:'-14deg'},{scale:1.34,rotate:'6deg',offset:.42},{scale:.92,rotate:'-2deg',offset:.7},{scale:1,rotate:'0deg'}],430);
      FX.ring(c,{color:'#FFD35C',r:geo.cell*.95,w:9});FX.ring(c,{color:'#FFFFFF',r:geo.cell*.6,w:5,life:.3});
      FX.burst(c,{n:8+l*3,size:5+l,speed:200+l*22});
      sfx.merge(l*2-1);if(l>3)sfx.sparkle();buzz(14+l*4);
      wave(b);
      name(b);
      FX.after(300,()=>{b.off=false;check()});
    });
  }
  // 第一次出現的東西念出名字
  function name(t){
    if(!named.has(t.k+t.l)){named.add(t.k+t.l);say(MB_NAMES[t.k][t.l-1])}
  }
  // 合體時旁邊的東西被推一下
  function wave(b){
    const [x,y]=corner(b.i);
    items.forEach(t=>{
      if(t===b||!free(t)||reduceMotion)return;
      const [u,v]=corner(t.i),d=Math.hypot(u-x,v-y);
      if(d<geo.cell*1.6)anim(t.pic,[{translate:'0 0'},{translate:`${(u-x)/d*geo.cell*.13}px ${(v-y)/d*geo.cell*.13}px`,offset:.3},{translate:'0 0'}],320);
    });
  }

  /* ---------- 客人和訂單 ---------- */
  function enter(slot){
    const o=queue.shift(),el=div('mb-guest'),pet=div('mb-pet'),bubble=div('mb-bubble');
    pet.innerHTML=art(animals[came++]);bubble.innerHTML=art(`chain_${o.k}${o.l}`);
    el.style.gridColumn=slot+1;el.append(pet,bubble);crowd.append(el);
    const g={...o,slot,el,pet,bubble,open:true,claim:null,box:(x,y)=>hitTarget([el],x,y,16)};
    guests.push(g);
    anim(pet,[{translate:'0 110%'},{translate:'0 -14%',offset:.6},{translate:'0 0'}],520);
    anim(bubble,[{scale:.5,opacity:0},{scale:.5,opacity:0,offset:.5},{scale:1.2,opacity:1,offset:.8},{scale:1,opacity:1}],720);
    FX.after(120,()=>sfx.whoosh());FX.after(420,()=>sfx.note(4));
    el.addEventListener('pointerdown',e=>{
      e.preventDefault();if(finished||!g.open)return;
      // 點客人：牠跳一下、泡泡裡的東西晃一晃
      FX.squash(pet);FX.wobble(bubble,14);sfx.note(3);buzz(12);
    });
  }
  function unclaim(t){if(t.claim){t.claim.claim=null;t.claim=null;t.el.classList.remove('done')}}
  function refuse(g){FX.shake(g.pet,7);FX.pop(g.bubble,1.25,360);sfx.bonk();buzz(15)}
  function deliver(g,t){if(g&&g.open&&g.claim===t&&t.drag===null&&!t.off)give(g,t)}
  function give(g,t){
    if(g.claim&&g.claim!==t)unclaim(g.claim);
    unclaim(t);if(chosen===t)choose(null);
    g.open=false;t.off=true;if(cells[t.i]===t)cells[t.i]=null;
    const s=geo.cell,[ax,ay]=local(t.el),[bx,by]=local(g.bubble);
    sfx.whoosh();
    arc(t,[ax-s/2,ay-s/2],[bx-s/2,by-s/2],460,50,1,.7,()=>{drop(t);thank(g)});
  }
  function thank(g){
    const n=served++;
    show(g.bubble,'heart');FX.pop(g.bubble,1.35,420);
    g.el.classList.add('yay');cheer(1100);
    FX.burst(g.pet,{n:16,shape:'heart',colors:['#FF7AA8','#FF5A5F','#FFB3CF'],speed:240,size:8});
    FX.ring(g.bubble,{color:'#FF7AA8',r:80});
    sfx.chime(n);buzz(30);say('謝謝你！');
    FX.after(420,()=>FX.fly(art('star'),g.bubble,starSlots[n],{size:54,ms:480,arc:40,spin:360,toScale:.6,then:()=>{
      starSlots[n].classList.add('on');FX.pop(starSlots[n],1.5,360);FX.burst(starSlots[n],{n:10,colors:['#FFD35C','#FFF3B0']});sfx.coin();
    }}));
    const last=served===lv.orders.length;
    if(last){FX.after(1000,finish);return}
    FX.after(950,()=>{
      g.el.classList.remove('yay');
      anim(g.pet,[{translate:'0 0'},{translate:'0 -10%',offset:.3},{translate:'0 115%'}],340,'ease-in');
      anim(g.bubble,[{scale:1,opacity:1},{scale:.4,opacity:0}],300);
      FX.after(320,()=>{g.el.remove();guests.splice(guests.indexOf(g),1);if(queue.length)enter(g.slot);nextUp();check()});
    });
  }
  function cheer(ms){
    ruby.classList.add('is-cheer');FX.pop(ruby,1.15,300);
    FX.after(ms,()=>{if(!finished)ruby.classList.remove('is-cheer')});
  }
  // 盤面有變化就看看：有人要的做好了嗎？滿了又沒得合嗎？
  function check(){
    if(finished||!ready)return;
    calm();
    for(const g of open()){
      if(g.claim)continue;
      const t=items.find(o=>free(o)&&!o.claim&&o.k===g.k&&o.l===g.l);
      if(!t)continue;
      g.claim=t;t.claim=g;t.el.classList.add('done');
      FX.pop(g.pet,1.12,300);
      FX.after(480,()=>deliver(g,t));
    }
    if(cells.includes(null)||!items.every(t=>free(t)&&!t.claim))return;
    const plan=mbPlan(view(),lv.cols,open());
    if(!plan.clear)return;
    // 露比幫忙把兩個最小的收回籃子
    cheer(700);sfx.whoosh();
    plan.clear.map(i=>cells[i]).forEach(t=>{
      const s=geo.cell,[bx,by]=local(peek);
      t.off=true;cells[t.i]=null;
      arc(t,corner(t.i),[bx-s/2,by-s/2],440,60,1,.3,()=>{drop(t);FX.squash(bag);sfx.bubble();check()});
    });
  }

  /* ---------- 閒置：一對好朋友互相靠近，沒得合就換籃子跳 ---------- */
  function calm(){
    leaning.forEach(t=>t.el.classList.remove('lean'));leaning=[];bag.classList.remove('call');
    clearTimeout(idle);idle=FX.after(2400,()=>lean(false));
  }
  function lean(now){
    if(finished||!ready)return;
    const plan=mbPlan(view(),lv.cols,open());
    if(plan.tap){bag.classList.add('call');return}
    const pair=plan.merge||mbPairs(view(),lv.cols)[0];
    if(!pair)return;
    const [p,q]=pair.map(corner),d=Math.hypot(q[0]-p[0],q[1]-p[1]);
    leaning=pair.map((i,n)=>{
      const t=cells[i],k=(n?-1:1)*geo.cell*.15/d;
      t.el.style.setProperty('--lx',(q[0]-p[0])*k+'px');t.el.style.setProperty('--ly',(q[1]-p[1])*k+'px');
      t.el.classList.add('lean');if(now)hop(t,.16);
      return t;
    });
  }
  function finish(){
    finished=true;choose(null);calm();clearTimeout(idle);
    cheer(0);
    items.forEach((t,n)=>FX.after(n*45,()=>hop(t,.3)));
    // 今天的客人全部回到櫃台一起跳
    crowd.innerHTML='';seats();
    animals.forEach((id,n)=>{
      const el=div('mb-guest yay'),pet=div('mb-pet');pet.innerHTML=art(id);el.append(pet);crowd.append(el);
      FX.after(n*150,()=>{
        anim(pet,[{translate:'0 110%'},{translate:'0 -14%',offset:.6},{translate:'0 0'}],420);sfx.note(4+n*2);
        FX.burst(el,{n:8,shape:'heart',colors:['#FF7AA8','#FFB3CF','#FFD35C'],speed:200,size:7});
        FX.pop(starSlots[n],1.6,380);FX.burst(starSlots[n],{n:8});
      });
      if(!reduceMotion)anim(pet,[{translate:'0 110%'},{translate:'0 110%'}],n*150+20);
    });
    pads.forEach((p,i)=>FX.after((i%lv.cols+Math.floor(i/lv.cols))*55,()=>FX.pop(p,1.14,300)));
    FX.after(120+animals.length*150,()=>sfx.sparkle());
    FX.after(1350,done);
  }
  // 客人站的位子：過關時全部客人排一排
  function seats(){
    const n=finished?animals.length:lv.slots;
    crowd.style.gridTemplateColumns=`repeat(${n},1fr)`;
    // 店夠高就把泡泡疊到右上角，客人才夠大
    const side=Math.min(geo.shopH*.68,geo.shopW/n*(finished?.86:.43)),tall=Math.min(geo.shopH*.58,geo.shopW/n*.56),stack=!finished&&tall>side*1.1;
    shop.classList.toggle('stack',stack);
    shop.style.setProperty('--pet',(stack?tall:side)+'px');
  }

  bag.addEventListener('pointerdown',e=>{e.preventDefault();if(finished)return;if(ready)dig();else{FX.squash(bag,300);sfx.bubble();buzz(12)}});
  ruby.addEventListener('pointerdown',e=>{e.preventDefault();FX.squash(ruby);tone(760,.09,'triangle');tone(1010,.14,'triangle',.08);buzz(12);FX.burst(ruby,{n:6,shape:'heart',colors:['#FF7AA8','#FFB3CF'],size:6})});
  pads.forEach((p,i)=>p.addEventListener('pointerdown',e=>{e.preventDefault();FX.pop(p,.88,220);tone(330+(i%5)*40,.07,'sine',0,.1);FX.ring(p,{color:'#FFFDF7',r:geo.cell*.5,w:4,life:.3})}));
  root.addEventListener('pointerdown',calm,true);

  idleHint(prefer=>{
    if(finished||!ready||!open().length||items.some(t=>!free(t)||t.claim))return;
    const t=items.find(o=>o.el===prefer),o=t&&twin(t);
    if(o)return {from:t.el,to:o.el};
    const plan=mbPlan(view(),lv.cols,open());
    if(plan.tap)return {tap:bag};
    if(plan.merge)return {from:cells[plan.merge[0]].el,to:cells[plan.merge[1]].el};
    if(plan.give!==undefined)return {from:cells[plan.give].el,to:open()[plan.o].el};
  });

  // 開場：客人先冒出來，籃子再把一開始的小東西丟到地墊上
  const first=mbStart(lv,keys),spots=pick(cells.map((_,i)=>i),first.length);
  for(let s=0;s<lv.slots;s++)FX.after(150+s*220,()=>enter(s));
  first.forEach((o,n)=>FX.after(500+n*110,()=>throwIn(o.k,o.l,spots[n])));
  FX.after(1000+first.length*110,()=>{ready=true;nextUp();check()});
  const fit=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  const at=(el,x,y,w,h)=>{el.style.left=x+'px';el.style.top=y+'px';el.style.width=w+'px';el.style.height=h+'px'};
  return ()=>{
    const W=root.clientWidth,H=root.clientHeight,wide=W>H*1.25,edge=MB_PAD*2;
    let shopH,footH,x,y,shopW=W,shopX=0,footY;
    // 地墊直的或橫的擺，哪一種格子大就用哪一種
    const better=size=>{const a=size(lv.cols,lv.rows),b=size(lv.rows,lv.cols);return b>a?[lv.rows,lv.cols,Math.floor(b),true]:[lv.cols,lv.rows,Math.floor(a),false]};
    let c,r,cell,flip;
    if(wide){
      [c,r,cell,flip]=better((c,r)=>Math.min((H-edge)/r,(W*.6-edge)/c,120));
      const rw=c*cell+edge;shopW=Math.min(W-rw-MB_GAP*2,420);
      shopX=(W-rw-shopW-MB_GAP*2)/2;x=shopX+shopW+MB_GAP*2;y=(H-r*cell-edge)/2;
      shopH=H*.56;footH=H*.4;footY=H-footH;
    }else{
      shopH=fit(H*.2,88,200);footH=fit(H*.155,62,150);
      [c,r,cell,flip]=better((c,r)=>Math.min((W-edge)/c,(H-shopH-footH-MB_GAP*2-edge)/r,150));
      const rugH=r*cell+edge,spare=H-shopH-footH-MB_GAP*2-rugH;
      shopH+=Math.min(spare*.48,70);footH+=Math.min(spare*.44,60);
      const gap=(H-shopH-footH-rugH)/2;
      x=(W-c*cell-edge)/2;y=shopH+gap;footY=H-footH;
    }
    geo={cell,x:x+MB_PAD,y:y+MB_PAD,flip,shopH,shopW};
    at(shop,shopX,0,shopW,shopH);at(foot,shopX,footY,shopW,footH);at(rug,x,y,c*cell+edge,r*cell+edge);
    root.style.setProperty('--cell',cell+'px');root.style.setProperty('--bag',footH+'px');
    shop.style.setProperty('--sh',shopH+'px');seats();
    pads.forEach((p,i)=>{
      const [px,py]=corner(i);at(p,px-x,py-y,cell,cell);
      p.classList.toggle('alt',(Math.round((px-geo.x)/cell)+Math.round((py-geo.y)/cell))%2>0);
    });
    items.forEach(t=>{if(t.drag===null)put(t)});
  };
};
GAMES.mergeboard.lines=['謝謝你！',...Object.values(MB_NAMES).flat()];
