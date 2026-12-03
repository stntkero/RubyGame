// 收玩具：把玩具拖到（或點一下讓它自己跳到）別的格子，同一格三個一樣就裝進禮盒送給露比
// 每一組是同一個色系，每關從不同色系各挑一個，小孩才好認
const SHELF_TOYS=[['teddy','cookie'],['car','donut','balloon'],['star','banana','crown'],['frog','clover'],['whale','police_car'],
  ['fire_truck','strawberry','mushroom'],['soccer','panda'],['helicopter','lion'],['castle','cupcake'],['rainbow','unicorn']];
const SHELF_NAMES={cookie:'餅乾',donut:'甜甜圈',crown:'皇冠',clover:'幸運草',mushroom:'香菇',soccer:'足球',castle:'城堡',cupcake:'杯子蛋糕',rainbow:'彩虹',teddy:'玩具熊'};
// 圖下面留白的比例（車子在圖的正中間），讓每個玩具都真的站在層板上
const SHELF_FOOT={car:.2,police_car:.19,fire_truck:.13,helicopter:.2,rainbow:.16,crown:.11,frog:.1,whale:.08,banana:.07,donut:.04};
const SHELF_GIFTS=['#FF8FB8','#FFC93C','#6FC8F5','#8ED97F','#B795F5','#FF9F5A'];
// [幾格, 幾種玩具（每種三個）, 幾格有第二層]：位置一定比玩具多，所以怎麼放都不會卡死
const SHELF_LEVELS=[[3,2,0],[4,3,0],[6,4,1],[6,5,1],[8,6,2],[8,7,2],[8,7,3],[10,8,3],[10,8,4],[10,9,4],[10,9,5]];
function shelfLevel(L,deep=true){
  const [cells,kinds,back]=SHELF_LEVELS[Math.max(0,Math.min(SHELF_LEVELS.length-1,L-2))];
  return {cells,kinds,back:deep?back:0};
}
// 出題：平均分散到每一格，沒有一格一開始就三個一樣。格子＝{front:[{k}|null ×3], back:[{k}×3] 或 []}
function shelfMake(L,rand=Math.random,deep=true){
  const lv=shelfLevel(L,deep);
  const mix=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
  const three=ks=>ks.flatMap(k=>[k,k,k]),kinds=mix(Array.from({length:lv.kinds},(_,k)=>k));
  // 藏到第二層的只從少數幾種裡挑，前面永遠有整組可以收
  const deepKinds=lv.back?Math.min(lv.kinds-2,lv.back+1):0;
  let best=null,bestPairs=Infinity;
  for(let tries=0;tries<60&&bestPairs>0;tries++){
    const some=mix(three(kinds.slice(0,deepKinds))),hidden=some.slice(0,lv.back*3);
    const front=mix(some.slice(lv.back*3).concat(three(kinds.slice(deepKinds))));
    const order=mix(Array.from({length:lv.cells},(_,i)=>i)),cells=Array.from({length:lv.cells},()=>({front:[],back:[]}));
    front.forEach((k,i)=>cells[order[i%lv.cells]].front.push({k}));
    mix(order).slice(0,lv.back).forEach((c,i)=>cells[c].back=hidden.slice(i*3,i*3+3).map(k=>({k})));
    cells.forEach(c=>{while(c.front.length<3)c.front.push(null);c.front=mix(c.front)});
    const triple=a=>a.length&&a.every(t=>t&&t.k===a[0]?.k);
    if(cells.some(c=>triple(c.front)||triple(c.back)))continue;
    const pairs=cells.reduce((n,c)=>n+shelfKinds(c).some(k=>shelfCount(c,k)>1),0);
    if(pairs<bestPairs){best=cells;bestPairs=pairs}
  }
  return best;
}
function shelfKinds(c){return c.front.filter(Boolean).map(t=>t.k)}
function shelfCount(c,k){return c.front.reduce((n,t)=>n+(t&&t.k===k?1:0),0)}
function shelfFree(c){return c.busy?-1:c.front.findIndex(t=>!t)}
function shelfDone(c){return c.front.every(t=>t&&t.k===c.front[0].k)}
// 幫一個玩具找別的格子：先找同伴多的，再找空的
function shelfRoom(cells,k,not){
  let best=-1,score=-1;
  cells.forEach((c,x)=>{
    if(x===not||shelfFree(c)<0)return;
    const s=shelfCount(c,k)*10+c.front.filter(t=>!t).length;
    if(s>score){best=x;score=s}
  });
  return best<0?null:[best,shelfFree(cells[best])];
}
// 下一步（貪婪）：挑最快湊滿的「玩具＋格子」，每一步都讓剩下的步數少一步，所以一定走得完
function shelfPlan(cells){
  const where=new Map();
  cells.forEach((c,x)=>{if(!c.busy)c.front.forEach((t,s)=>{if(t)where.set(t.k,(where.get(t.k)||[]).concat([[x,s]]))})});
  let best=null;
  for(const [k,list] of where){
    if(list.length<3)continue;
    cells.forEach((c,x)=>{
      if(c.busy)return;
      const same=shelfCount(c,k),cost=3-same+shelfKinds(c).length-same;
      if(!best||cost<best.cost)best={k,x,cost,list};
    });
  }
  if(best){
    const {k,x,list}=best,c=cells[x],s=shelfFree(c);
    if(s>=0)return {from:list.find(p=>p[0]!==x),to:[x,s]};
    const b=c.front.findIndex(t=>t.k!==k),to=shelfRoom(cells,c.front[b].k,x);
    return to&&{from:[x,b],to};
  }
  // 湊不滿三個：把一格搬空，讓第二層走出來
  let x=-1,n=9;
  cells.forEach((c,i)=>{const m=shelfKinds(c).length;if(!c.busy&&c.back.length&&m<n){x=i;n=m}});
  if(x<0)return null;
  const s=cells[x].front.findIndex(Boolean),to=shelfRoom(cells,cells[x].front[s].k,x);
  return to&&{from:[x,s],to};
}
// 點一下：自己跳去找同伴 → 同伴跳過來 → 擋路的讓位 → 換到比較空的格子
function shelfJump(cells,x,s){
  const c=cells[x],{k}=c.front[s],own=shelfCount(c,k);
  let best=-1,most=0;
  cells.forEach((d,i)=>{const n=shelfCount(d,k);if(i!==x&&shelfFree(d)>=0&&n>=own&&n>most){best=i;most=n}});
  if(best>=0)return {from:[x,s],to:[best,shelfFree(cells[best])]};
  const room=shelfFree(c);
  if(room>=0)for(let i=0;i<cells.length;i++){
    const j=i===x||cells[i].busy?-1:cells[i].front.findIndex(t=>t&&t.k===k&&!t.drag);
    if(j>=0)return {from:[i,j],to:[x,room]};
  }
  const b=own>1&&room<0?c.front.findIndex(t=>t.k!==k&&!t.drag):s;
  if(b<0||own>1&&room>=0&&!c.back.length)return null;
  const to=shelfRoom(cells,c.front[b].k,x);
  return to&&{from:[x,b],to};
}
// n 格在 W×H 的櫃子裡怎麼排，玩具才會最大
const SHELF_GAP=8,SHELF_EDGE=5;
function shelfGrid(n,W,H){
  let best=null;
  for(let cols=1;cols<=4;cols++){
    const rows=Math.ceil(n/cols),board=H/rows<70?12:16,cw=(W-(cols-1)*SHELF_GAP)/cols,ch=H/rows-board,slot=(cw-SHELF_EDGE*2)/3,toy=Math.min(slot*(slot<70?1.14:1.05),ch*.92,170);
    if(!best||toy>best.toy*1.02)best={cols,rows,cw,ch,toy,board,slot};
  }
  best.ch=Math.min(best.ch,best.toy*1.9);
  return best;
}
function shelfGift(c){
  return `<svg viewBox="0 0 60 60" aria-hidden="true" fill="none" stroke="#2F3A68" stroke-width="3" stroke-linejoin="round"><g class="shelf-box"><rect x="8" y="25" width="44" height="31" rx="5" fill="${c}"/><path d="M10 47h40" stroke="#2F3A68" stroke-opacity=".14" stroke-width="10"/><rect x="25" y="25" width="10" height="31" fill="#FFFDF7"/></g><g class="shelf-lid"><rect x="4" y="16" width="52" height="13" rx="5" fill="${c}"/><path d="M9 20h42" stroke="#fff" stroke-opacity=".6" stroke-linecap="round"/><rect x="25" y="16" width="10" height="13" fill="#FFFDF7"/><path d="M30 15c-5-12-19-12-17-4 1 5 10 5 17 4zm0 0c5-12 19-12 17-4-1 5-10 5-17 4z" fill="#FFFDF7"/><circle cx="30" cy="14" r="4" fill="#FFFDF7"/></g></svg>`;
}
const SHELF_PAINT=['','is-mint','is-lilac','is-sky'];
let shelfPaint=Math.floor(Math.random()*SHELF_PAINT.length);
GAMES.shelf=function(stage,L,done){
  shelfPaint=(shelfPaint+1)%SHELF_PAINT.length;
  const root=div('g-shelf '+SHELF_PAINT[shelfPaint]),head=div('shelf-head'),ruby=div('shelf-ruby'),pile=div('shelf-pile'),cab=div('shelf-cab');
  const cells=shelfMake(L,Math.random,diff>1),kinds=Math.max(...cells.flatMap(c=>c.front.concat(c.back).map(t=>t?t.k:0)))+1;
  const ids=pick(SHELF_TOYS,kinds).map(a=>pick(a,1)[0]);
  const nameOf=id=>SHELF_NAMES[id]||THINGS.find(t=>t.id===id).n;
  ruby.innerHTML=art('ruby');
  const gifts=ids.map((_,i)=>{const g=div('shelf-gift wait');g.innerHTML=shelfGift(SHELF_GIFTS[i%SHELF_GIFTS.length]);pile.append(g);return g});
  head.append(ruby,pile);root.append(head,cab);stage.append(root);
  let geo=null,ready=false,finished=false,packed=0,boxed=0;
  const toys=[],mix=(a,b,k)=>a+(b-a)*k;
  const local=o=>{const r=root.getBoundingClientRect(),p=FX.center(o);return [p.x-r.left,p.y-r.top]};
  const client=(x,y)=>{const r=root.getBoundingClientRect();return [r.left+x,r.top+y]};
  // 格子和每個位置
  cells.forEach((c,x)=>{
    c.el=div('shelf-cell');c.el.style.setProperty('--tint',['#FFE1EC','#DDF1FF','#FFF0C4','#DFF5DA','#ECE2FF'][x%5]);
    c.slots=[0,1,2].map(()=>{const s=div('shelf-slot');c.el.append(s);return s});
    cab.append(c.el);
    c.el.addEventListener('pointerdown',e=>{
      e.preventDefault();if(finished)return;
      // 敲敲木板：同一格的玩具跟著跳一下
      tone(170+x*14,.09,'sine',0,.16);buzz(10);FX.pop(c.el,1.02,200);
      c.front.forEach((t,i)=>{if(t&&!t.drag)FX.after(i*50,()=>hop(t,.12))});
    });
  });
  const addToy=(t,x,s,back)=>{
    Object.assign(t,{id:ids[t.k],x:0,y:0,rot:0,scale:1,c:x,s,back});
    t.el=div('shelf-toy');t.el.dataset.tap='1';t.pic=div('shelf-pic');t.pic.innerHTML=art(t.id);t.pic.style.setProperty('--d',-(Math.random()*4).toFixed(2)+'s');t.pic.style.setProperty('--foot',SHELF_FOOT[t.id]||0);
    t.el.append(div('shelf-shade'),t.pic);t.el.classList.toggle('back',back);
    root.append(t.el);toys.push(t);grab(t);
  };
  cells.forEach((c,x)=>{c.back.forEach((t,s)=>addToy(t,x,s,true));c.front.forEach((t,s)=>t&&addToy(t,x,s,false))});
  // 三個位置的中心：左右留一點，圓圓的玩具才不會壓到櫃子邊
  const slotX=(r,s)=>r.x+SHELF_EDGE+(r.w-SHELF_EDGE*2)*(s+.5)/3;
  // 玩具站的地方（底部中心）；第二層站後面、比較高比較小
  const home=t=>{
    const r=cells[t.c].box,x=slotX(r,t.s);
    return t.back?[x,r.y+r.h-Math.min(geo.toy*.3,r.h-geo.toy*.8),.82]:[x,r.y+r.h+3,1];
  };
  const put=t=>{
    t.el.style.transform=`translate(${t.x-geo.tw/2}px,${t.y-geo.th}px)`;
    t.pic.style.transform=`rotate(${t.rot.toFixed(2)}deg) scale(${t.scale.toFixed(3)})`;
  };
  const settle=t=>{if(!t.drag&&!t.stop){[t.x,t.y,t.scale]=home(t);t.rot=0;put(t)}};
  function moveHome(t,ms,arc,{ease='inOut',then}={}){
    t.stop?.();
    const x0=t.x,y0=t.y,r0=t.rot,s0=t.scale;
    t.el.classList.add('fly');
    t.stop=FX.tween(ms,k=>{
      const [x,y,s]=home(t);
      t.x=mix(x0,x,k);t.y=mix(y0,y,k)-arc*4*k*(1-k);t.rot=mix(r0,0,k);t.scale=mix(s0,s,k);put(t);
    },{ease,then(){t.stop=null;t.el.classList.remove('fly');then&&then()}});
  }
  function hop(t,h=.3){
    if(t.drag||t.stop||t.gone||t.back)return;
    if(t.pic.animate&&!reduceMotion)t.pic.animate([{translate:'0 0',scale:'1.08 .9'},{translate:`0 ${-h*100}%`,scale:'.95 1.06',offset:.45},{translate:'0 0',scale:'1.1 .88',offset:.8},{translate:'0 0',scale:'1 1'}],{duration:380,easing:'ease-out'});
  }
  function land(t){
    FX.squash(t.pic,300);sfx.snap();tone(150,.1,'sine',0,.2);buzz(15);
    FX.burst(client(t.x,t.y-4),{n:6,shape:'smoke',colors:['#FFF6E0','#FFE3B8'],speed:90,size:5,g:0,up:14,life:.35});
  }
  /* ---------- 拖和點 ---------- */
  function grab(t){
    t.el.addEventListener('pointerdown',e=>{
      if(finished||t.back||t.gone||t.drag||cells[t.c].busy)return;
      e.preventDefault();
      try{t.el.setPointerCapture(e.pointerId)}catch(_){}
      t.stop?.();t.stop=null;
      const id=e.pointerId,sx=e.clientX,sy=e.clientY,ox=t.x,oy=t.y;
      let moved=false,hot=null,tx=ox,ty=oy-6;
      t.el.classList.add('drag');sfx.pop();buzz(12);
      const [,,s0]=home(t);t.scale=s0*1.12;put(t);
      const heat=c=>{if(c===hot)return;hot?.el.classList.remove('hot','full');hot=c;hot?.el.classList.add(shelfFree(hot)<0?'full':'hot')};
      const aim=()=>{const c=cellAt(tx,ty-geo.toy/2+DRAG_LIFT/2);return c&&!c.busy?c:null};
      const unloop=FX.loop(dt=>{
        const k=Math.min(1,dt*30);
        t.rot=mix(t.rot,Math.max(-20,Math.min(20,(tx-t.x)*.7)),Math.min(1,dt*14));
        t.x=mix(t.x,tx,k);t.y=mix(t.y,ty,k);put(t);
      });
      const move=ev=>{
        if(ev.pointerId!==id)return;
        const dx=ev.clientX-sx,dy=ev.clientY-sy;
        if(Math.hypot(dx,dy)>=TAP_SLOP)moved=true;
        if(!moved)return;
        tx=ox+dx;ty=oy+dy-DRAG_LIFT;
        const c=aim();heat(c&&c!==cells[t.c]?c:null);
      };
      const end=ev=>{
        if(ev&&ev.pointerId!==id)return;
        t.el.removeEventListener('pointermove',move);['pointerup','pointercancel','lostpointercapture'].forEach(n=>t.el.removeEventListener(n,end));
        unloop();heat(null);t.drag=null;t.el.classList.remove('drag');
        if(!ev||ev.type!=='pointerup')moveHome(t,220,0);
        else if(moved)drop(t,aim(),tx);
        else tapToy(t);
      };
      t.drag=end;
      t.el.addEventListener('pointermove',move);['pointerup','pointercancel','lostpointercapture'].forEach(n=>t.el.addEventListener(n,end));
    });
  }
  // 最靠近的格子（放在木板上、稍微超出去都算）
  function cellAt(x,y){
    const out=r=>Math.max(r.x-x,x-r.x-r.w,0)+Math.max(r.y-y,y-r.y-r.h,0);
    const c=cells.slice().sort((a,b)=>out(a.box)-out(b.box))[0];
    return out(c.box)<26?c:null;
  }
  function drop(t,c,x){
    const free=c?[0,1,2].filter(s=>!c.front[s]):[];
    if(!free.length){
      // 滿了：輕輕彈回去
      if(c&&c!==cells[t.c]){sfx.bonk();FX.shake(c.el,5)}
      moveHome(t,260,18,{then:()=>land(t)});return;
    }
    const near=s=>Math.abs(slotX(c.box,s)-x);
    commit(t,cells.indexOf(c),free.sort((a,b)=>near(a)-near(b))[0],200,0);
  }
  function tapToy(t){
    const j=shelfJump(cells,t.c,t.s);
    if(!j){
      // 已經在最好的地方：跳一下，叫同伴也動一動
      moveHome(t,160,0,{then:()=>hop(t)});sfx.bubble();
      toys.forEach(o=>{if(o!==t&&o.k===t.k&&!o.gone&&!o.back)FX.wobble(o.pic,12)});return;
    }
    const m=cells[j.from[0]].front[j.from[1]];
    if(m!==t){moveHome(t,160,0,{then:()=>hop(t,.18)})}
    const a=home({...m,c:j.to[0],s:j.to[1]}),far=Math.hypot(a[0]-m.x,a[1]-m.y);
    sfx.whoosh();commit(m,...j.to,Math.min(520,300+far*.5),Math.min(110,40+far*.18));
  }
  // 放到新位置：狀態馬上改，動畫落地後才慶祝
  function commit(t,c,s,ms,arc){
    const from=cells[t.c],to=cells[c];
    from.front[t.s]=null;to.front[s]=t;t.c=c;t.s=s;
    const win=shelfDone(to);
    if(win){to.busy=true;to.front.forEach(o=>o!==t&&o.drag?.())}
    moveHome(t,ms,arc,{then(){land(t);if(win)FX.after(90,()=>wrap(to));else if(from!==to&&shelfCount(to,t.k)===2)friends(to,t.k)}});
    if(from!==to)reveal(from);
  }
  // 湊到兩個：開心地一起跳，再一個就好了
  function friends(c,k){
    sfx.sparkle();
    c.front.forEach(t=>{if(t&&t.k===k){hop(t,.2);FX.burst(client(t.x,t.y-geo.toy*.8),{n:4,shape:'heart',colors:['#FF7AA8','#FFB3CF'],speed:90,size:5,g:-60,life:.7})}});
  }
  // 前面空了，第二層走出來
  function reveal(c){
    if(c.busy||!c.back.length||c.front.some(Boolean))return;
    c.front=c.back;c.back=[];c.busy=true;
    c.front.forEach((t,i)=>FX.after(160+i*90,()=>{
      t.back=false;t.el.classList.remove('back');sfx.slide();
      moveHome(t,360,geo.toy*.12,{ease:'out',then(){land(t);if(i<2)return;if(shelfDone(c))wrap(c);else c.busy=false}});
    }));
  }
  /* ---------- 三個一樣：跳起來→進禮盒→飛到露比旁邊 ---------- */
  async function wrap(c){
    const three=c.front,r=c.box,mid=[r.x+r.w/2,r.y+r.h],no=packed++;
    c.el.classList.add('win');buzz(30);
    FX.burst(client(mid[0],r.y+r.h*.5),{n:20,speed:300});FX.ring(client(mid[0],r.y+r.h*.5),{r:r.w*.42,color:'#FFD35C'});
    say(nameOf(three[0].id));
    three.forEach((t,i)=>FX.after(i*80,()=>{sfx.note(Math.min(9,no)+i*2);hop(t,.42)}));
    await FX.wait(480);
    const box=div('shelf-gift open');box.innerHTML=gifts[no].innerHTML;box.style.cssText=`left:${mid[0]}px;top:${mid[1]}px`;
    root.append(box);FX.pop(box,1.2,260);
    three.forEach((t,i)=>FX.after(i*90,()=>{
      t.gone=true;t.stop?.();t.el.classList.add('fly');
      const x0=t.x,y0=t.y;
      FX.tween(270,k=>{t.x=mix(x0,mid[0],k);t.y=mix(y0,mid[1]-geo.gift*.3,k)-geo.toy*1.6*k*(1-k);t.scale=1-k*.72;t.rot=k*30*(1-i);put(t)},{ease:'inOut',then(){t.el.remove();sfx.bubble();FX.squash(box,200)}});
    }));
    await FX.wait(520);
    c.front=[null,null,null];c.busy=false;c.el.classList.remove('win');
    box.classList.remove('open');sfx.merge(Math.min(9,no));FX.squash(box);FX.ring(client(mid[0],mid[1]-geo.gift/2),{r:geo.gift*.9,color:'#fff'});
    reveal(c);
    await FX.wait(260);
    sfx.whoosh();box.classList.add('fly');
    const goal=gifts[no],[gx,gy]=local(goal),gs=goal.getBoundingClientRect().width/geo.gift,by=mid[1]-geo.gift/2;
    FX.tween(520,k=>{
      box.style.transform=`translate(-50%,-100%) translate(${mix(0,gx-mid[0],k)}px,${mix(0,gy-by,k)-70*4*k*(1-k)}px) rotate(${k*360}deg) scale(${mix(1,gs,k)})`;
    },{ease:'inOut',then(){
      box.remove();goal.classList.remove('wait');FX.squash(goal);sfx.coin();buzz(15);FX.burst(goal,{n:8,speed:140,size:5});
      FX.squash(ruby.firstChild);boxed++;
      if(boxed===gifts.length)finale();
    }});
  }
  function finale(){
    finished=true;ruby.innerHTML=art('ruby_cheer');ruby.classList.add('yay');sfx.chime(3);say('全部收好了！');
    gifts.forEach((g,i)=>FX.after(120+i*70,()=>{FX.pop(g,1.3,360);sfx.note(Math.min(11,i+2));FX.burst(g,{n:5,speed:150,size:5,shape:'heart',colors:['#FF7AA8','#FFB3CF']})}));
    // 空空的格子一格一格亮起來，禮盒跟著跳舞
    pile.classList.add('dance');
    cells.forEach((c,i)=>FX.after(80+i*Math.min(80,600/cells.length),()=>{
      c.el.classList.add('win');FX.after(420,()=>c.el.classList.remove('win'));FX.pop(c.el,1.04,300);
      FX.burst(client(c.box.x+c.box.w/2,c.box.y+c.box.h*.6),{n:6,speed:190,size:6});
    }));
    FX.after(200,()=>FX.burst(ruby,{n:20,speed:340}));
    FX.after(1150,done);
  }
  // 點哪裡都有小光圈
  root.addEventListener('pointerdown',e=>FX.ring([e.clientX,e.clientY],{r:32,color:'#fff',w:5}));
  ruby.addEventListener('pointerdown',e=>{e.preventDefault();FX.squash(ruby.firstChild);tone(880,.1,'triangle');tone(1175,.14,'triangle',.08);FX.burst(ruby,{n:6,shape:'heart',colors:['#FF7AA8','#FFB3CF'],speed:150})});
  // 進場：玩具一個一個跳上架子
  function enter(){
    toys.forEach((t,i)=>{
      const [x,y,s]=home(t);t.x=x;t.y=y-40;t.scale=.01;put(t);
      FX.after(i*(toys.length>15?22:45),()=>{if(t.drag||t.stop)return;t.scale=s*.5;if(i%3===0)sfx.bubble();moveHome(t,340,14,{ease:'back'})});
    });
    FX.after(420+toys.length*30,()=>{ready=true});
  }
  // 閒著的時候，偶爾有一個玩具動一動
  (function fidget(){FX.after(2400,()=>{const t=pick(toys.filter(o=>!o.gone&&!o.back&&!o.drag&&!o.stop&&!cells[o.c].busy),1)[0];if(t&&!finished)hop(t,.16);if(!finished)fidget()})})();
  idleHint(()=>{
    if(!ready||finished||cells.some(c=>c.busy)||toys.some(t=>!t.gone&&(t.stop||t.drag)))return;
    const m=shelfPlan(cells);
    return m?{from:cells[m.from[0]].front[m.from[1]].el,to:cells[m.to[0]].slots[m.to[1]]}:undefined;
  });
  return ()=>{
    const W=root.clientWidth,H=root.clientHeight;if(!W||!H)return;
    const land=W>H*1.2,frame=W<340?8:12,n=cells.length;
    // 直向：露比和禮盒坐在櫃子上面；橫向：在左邊
    const hw=land?Math.min(W*.2,200):Math.min(W,620),small=Math.max(70,Math.min(H*.17,150)),foot=land?22:34;
    const cw=land?W-hw-10:Math.min(W,620),grid=shelfGrid(n,cw-frame*2,H-(land?0:small)-frame-foot),ch=grid.rows*(grid.ch+grid.board)+frame+foot;
    // 櫃子用不完的高度，分一些讓露比變大
    const hh=land?H:Math.min(H-ch,small*1.5),top=land?(H-ch)/2:hh+(H-ch-hh)/2,left=land?hw+10:(W-cw)/2;
    const old=geo;
    geo={toy:grid.toy,tw:grid.slot,th:Math.min(grid.ch,grid.toy*1.3),gift:Math.min(grid.toy*1.15,96)};
    root.style.setProperty('--toy',geo.toy+'px');root.style.setProperty('--tw',geo.tw+'px');root.style.setProperty('--th',geo.th+'px');root.style.setProperty('--gift',geo.gift+'px');
    root.classList.toggle('side',land);root.style.setProperty('--board',grid.board+'px');
    const k=gifts.length,rb=Math.min(hh*1.05,hw*(k<5?.5:.36)),pw=land?hw:hw-rb-20,gs=land?Math.min(64,hw/3-6):k<5?Math.min(hh*.6,pw/k-4):Math.min(hh*.46,pw/Math.ceil(k/2)-4);
    head.style.cssText=land?`left:0;top:0;width:${hw}px;height:${H}px;--ruby:${Math.min(hw,H*.5)}px;--g:${gs}px`:`left:${(W-hw)/2}px;top:${top-hh}px;width:${hw}px;height:${hh+4}px;--ruby:${rb}px;--g:${gs}px`;
    cab.style.cssText=`left:${left}px;top:${top}px;width:${cw}px;height:${ch}px`;
    cells.forEach((c,i)=>{
      const r=Math.floor(i/grid.cols),cols=Math.min(grid.cols,n-r*grid.cols),w=(cw-frame*2-(cols-1)*SHELF_GAP)/cols;
      const b=c.box={x:left+frame+(i-r*grid.cols)*(w+SHELF_GAP),y:top+frame+r*(grid.ch+grid.board),w,h:grid.ch};
      c.el.style.cssText+=`;left:${b.x-left}px;top:${b.y-top}px;width:${w}px;height:${b.h}px`;
    });
    if(old)toys.forEach(t=>!t.gone&&settle(t));else enter();
  };
};
GAMES.shelf.lines=[...Object.values(SHELF_NAMES),'全部收好了！'];
