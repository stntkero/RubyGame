// 數字接龍：點「比底牌大 1 或小 1」的牌，牌就飛過去變成新的底牌；沒有能接的就翻牌堆，翻不完也不會輸
const CD_SAY=['一','二','三','四','五','六','七','八','九','十'];
// 花色只是裝飾：[圖, 數字顏色, 牌面底色]
const CD_SUITS=[['strawberry','#FF6B8B','#FFF0F3'],['fish','#4DAEFF','#ECF7FF'],['clover','#4CC46F','#EEFBEF'],['star','#FFB224','#FFF8E1']];
// 每一關換一塊桌布：[亮, 暗]
const CD_MATS=[['#C5EFC9','#8FD3A2'],['#CFEAFF','#8FC6F2'],['#FFDCE9','#F5A6C6'],['#E6DCFF','#B8A6F0']];
let cdRound=Math.floor(Math.random()*4);
const CD_RATIO=1.32,CD_SPREAD=1.07;
// [最大的數字, 牌的排法（每一組由後往前的每排張數，前排蓋住後排，隨機挑一種）, 接幾張就斷一次（0＝一路接到底）, 翻牌堆翻到能接的機率]
const CD_LEVELS=[
  [7,[[[3],[3]]],0,1],
  [8,[[[2],[3],[2]],[[3],[2],[2]]],0,1],
  [9,[[[3],[3],[2]],[[2],[3],[3]]],0,1],
  [10,[[[2,3],[1,3]],[[2,3],[3,1]]],0,1],
  [10,[[[2,3],[2,3]],[[1,2,3],[1,3]]],6,1],
  [10,[[[3,4],[3,2]],[[2,4],[2,4]],[[1,2,3],[1,2,3]]],6,1],
  [10,[[[2,3,4],[1,3]],[[3,4],[2,4]]],6,.8],
  [10,[[[3,4],[3,4]],[[2,3,4],[2,3]]],5,.8],
  [10,[[[2,3,4],[2,4]],[[1,2,3,4],[2,3]]],5,.7],
  [10,[[[2,3,4],[3,4]],[[3,4],[2,3,4]]],5,.7],
  [10,[[[2,3,4],[2,3,4]],[[3,4,3],[4,4]]],4,.6]
];
function cdLevel(L){
  const [max,shapes,run,useful]=CD_LEVELS[Math.max(0,Math.min(CD_LEVELS.length-1,L-2))];
  return {max,shapes,run,useful};
}
// 排法 → 每張牌的位置和「被哪幾張蓋住」
function cdSlots(shape){
  const out=[];
  shape.forEach((rows,g)=>rows.forEach((n,r)=>{for(let i=0;i<n;i++)out.push({g,r,x:(i-(n-1)/2)*CD_SPREAD,by:[]})}));
  out.forEach(a=>out.forEach((b,j)=>{if(b.g===a.g&&b.r===a.r+1&&Math.abs(a.x-b.x)<.9)a.by.push(j)}));
  return out;
}
// 現在翻開、可以點的牌
function cdOpen(cards,gone){return cards.map((c,i)=>i).filter(i=>!gone[i]&&cards[i].by.every(j=>gone[j]))}
// 從底牌開始最多能接幾張（回傳順序；budget 是最多試幾次）
function cdChain(cards,gone,base,budget={n:400}){
  let best=[];
  for(const i of cdOpen(cards,gone)){
    if(Math.abs(cards[i].n-base)!==1||budget.n--<=0)continue;
    gone[i]=true;const rest=cdChain(cards,gone,cards[i].n,budget);gone[i]=false;
    if(rest.length>=best.length)best=[i,...rest];
  }
  return best;
}
// 出題：先決定拿走的順序，再沿著 ±1 的路把數字填上去（常常同一個方向，像在數數），所以一定接得順
function cdMake(L,rand=Math.random){
  const lv=cdLevel(L),shape=lv.shapes[Math.floor(rand()*lv.shapes.length)],cards=cdSlots(shape),gone=cards.map(()=>false);
  const first=L<3?1:1+Math.floor(rand()*lv.max);
  let n=first,dir=n===1||n<lv.max&&rand()<.5?1:-1,run=0;
  for(let k=0;k<cards.length;k++){
    const list=cdOpen(cards,gone),i=list[Math.floor(rand()*list.length)];
    if(lv.run&&run===lv.run){n=1+Math.floor(rand()*lv.max);run=0}
    else{
      if(n+dir<1||n+dir>lv.max||L>2&&k&&rand()<.28)dir=-dir;
      if(n+dir<1||n+dir>lv.max)dir=-dir;
      n+=dir;run++;
    }
    cards[i].n=n;gone[i]=true;
  }
  return {...lv,shape,cards,first};
}
// 牌堆翻出來的數字：useful 是翻到「能接」的機率；能接的裡面挑能接最長的
function cdDraw(cards,gone,base,max,useful,rand=Math.random){
  const open=cdOpen(cards,gone).map(i=>cards[i].n);
  if(rand()>=useful){const n=1+Math.floor(rand()*(max-1));return n<base?n:n+1}
  let best=[],most=0;
  for(let n=1;n<=max;n++){
    if(!open.some(o=>Math.abs(o-n)===1))continue;
    const len=cdChain(cards,gone,n,{n:120}).length-(n===base?.5:0);
    if(len>most){best=[];most=len}
    if(len===most)best.push(n);
  }
  return best[Math.floor(rand()*best.length)];
}
// 在 W×H 裡怎麼擺牌最大：各組直著疊或橫著排都試試看；有空位就讓後排多露一點。回傳牌的大小和每張牌的左上角
function cdFit(shape,cards,W,H,most){
  const wide=shape.map(rows=>(Math.max(...rows)-1)*CD_SPREAD+1),layers=shape.map(rows=>rows.length-1),G=shape.length;
  const sum=a=>a.reduce((x,y)=>x+y,0);
  let best=null;
  for(const across of [false,true]){
    const tw=across?sum(wide)+(G-1)*.2:Math.max(...wide),flat=across?1:G+(G-1)*.1,deep=across?Math.max(...layers):sum(layers);
    const w=Math.min(W/tw,H/(flat+deep*.5)/CD_RATIO,most);
    if(best&&w<=best.w+.5)continue;
    const room=H/(w*CD_RATIO),step=deep?Math.max(.5,Math.min(.8,(room-flat)/deep)):0,used=flat+deep*step;
    const gap=across||G<2?.1:.1+Math.max(0,Math.min(.2,(room-used)/(G-1)));
    best={w,h:w*CD_RATIO,across,tw,step,gap,th:used+(gap-.1)*(G-1)};
  }
  const {w,h,across,tw,th,step,gap}=best,x0=(W-tw*w)/2,y0=(H-th*h)/2;
  let off=0;
  const mid=shape.map((_,g)=>{
    const tall=1+layers[g]*step,o=off;off+=across?wide[g]+.2:tall+gap;
    return across?[o+wide[g]/2,(th-tall)/2]:[tw/2,o];
  });
  return {w,h,pos:cards.map(c=>[x0+(mid[c.g][0]+c.x-.5)*w,y0+(mid[c.g][1]+c.r*step)*h])};
}
// 牌面：大數字＋一樣多的小圖案（排成兩排，好數）
function cdFace(n,suit){
  const [id,ink,tint]=CD_SUITS[suit];
  return `<div class="cd-face" style="--ink:${ink};--tint:${tint}"><b>${n}</b><div class="cd-pips" style="--n:${n<4?n:Math.ceil(n/2)}">${art(id).repeat(n)}</div></div><div class="cd-back"></div>`;
}

GAMES.cards=function(stage,L,done){
  const game=cdMake(L),{cards,max}=game,gone=cards.map(()=>false),g=gen;
  const root=div('g-cards'),mat=div('cd-mat'),tray=div('cd-tray'),stock=div('cd-stock'),spot=div('cd-spot'),prev=div('cd-side'),next=div('cd-side');
  stock.innerHTML='<i></i><i></i><i></i>';
  tray.append(stock,spot,prev,next);root.append(mat,tray);stage.append(root);
  root.classList.toggle('guide',L<6||diff===1);
  CD_MATS[cdRound++%CD_MATS.length].forEach((c,i)=>root.style.setProperty('--m'+i,c));
  let geo=null,ready=false,base=game.first,left=cards.length,run=0,missed=false,top=100,idle=0;
  const pile=[],story=[];
  const ms=v=>reduceMotion?Math.min(v,80):v;
  const anim=(el,frames,t,easing='ease-out')=>el.animate(frames,{duration:ms(t),easing,fill:'backwards'});
  const can=i=>Math.abs(cards[i].n-base)===1;
  const open=()=>cdOpen(cards,gone);
  const suits=shuffle([0,1,2,3]);

  function makeCard(n,suit,up){
    const c={n,suit,el:div('cd-card'),body:div('cd-in')};
    c.body.innerHTML=cdFace(n,suit);c.el.append(c.body);c.el.classList.toggle('up',up);root.append(c.el);
    return c;
  }
  const put=(c,[x,y],s=1)=>{c.el.style.translate=`${x}px ${y}px`;c.el.style.scale=s};
  // 拋物線飛過去（x,y 是左上角；牌一直照牌桌的大小，用 scale 變成底牌的大小）
  function fly(c,[x0,y0,s0],[x1,y1,s1],time,up,spin,then){
    const f=[];
    for(let i=0;i<=12;i++){const k=i/12,e=FX.ease.inOut(k);f.push({translate:`${x0+(x1-x0)*e}px ${y0+(y1-y0)*e-up*4*k*(1-k)}px`,scale:String(s0+(s1-s0)*k),rotate:spin*(k-1)+'deg'})}
    put(c,[x1,y1],s1);
    anim(c.el,f,time,'linear').onfinish=()=>{if(g===gen)then()};
  }
  const hop=(c,h=.14)=>{if(!reduceMotion)anim(c.body,[{translate:'0 0',scale:'1 1'},{translate:'0 0',scale:'1.05 .93',offset:.2},{translate:`0 ${-geo.h*h}px`,scale:'.97 1.04',offset:.5},{translate:'0 0',scale:'1.04 .95',offset:.82},{translate:'0 0',scale:'1 1'}],400)};

  /* ---------- 底牌和提示 ---------- */
  function sides(){
    [[prev,base-1],[next,base+1]].forEach(([el,n])=>{
      el.classList.toggle('none',n<1||n>max);
      el.innerHTML=n<1||n>max?'':`<b>${n}</b><span>${'<i></i>'.repeat(n)}</span>`;
    });
  }
  // 示範前後的數字：兩個小格子跳一跳
  function call(){
    [prev,next].forEach(el=>{el.classList.remove('call');void el.offsetWidth;el.classList.add('call')});
    const c=pile.at(-1);if(c)hop(c,.08);
  }
  // 落在底牌的位子：換成底牌的真正大小（線條才不會被 scale 拉粗）
  function settle(c){
    pile.push(c);c.el.classList.add('down');put(c,geo.rest(pile.length));
    if(pile.length>4)pile.shift().el.remove();
    sides();
    FX.squash(c.body,320);sfx.thud();
  }
  // 能接的牌和牌堆的動靜
  function look(){
    clearTimeout(idle);
    const now=open(),some=now.some(can);
    stock.classList.toggle('call',ready&&left>0&&!some);
    now.forEach(i=>cards[i].el.classList.toggle('can',ready&&L<4&&can(i)));
    cards.forEach(c=>c.el.classList.remove('lean'));
    if(ready&&left)idle=FX.after(4000,()=>open().filter(can).forEach(i=>cards[i].el.classList.add('lean')));
  }

  /* ---------- 出牌 ---------- */
  function play(i){
    const c=cards[i],[x,y]=geo.pos[i];
    gone[i]=true;left--;base=c.n;run++;story.push(c);missed=false;
    c.el.classList.remove('can','lean');c.el.classList.add('up');c.el.style.zIndex=++top;
    sfx.whoosh();sfx.note(run-1,.12);buzz(18);
    FX.burst(c.el,{n:6,size:5,speed:140,life:.4,colors:[CD_SUITS[c.suit][1],'#fff']});
    fly(c,[x,y,1],geo.base,380,geo.h*.35,-16+Math.random()*32,()=>{
      settle(c);
      sfx.note(Math.min(11,run+2));
      FX.ring(c.el,{color:CD_SUITS[c.suit][1],r:geo.bw*.95,w:9});
      FX.burst(c.el,{n:8+Math.min(run,8)*2,size:6+Math.min(run,6)*.5,speed:220+Math.min(run,8)*14,colors:[CD_SUITS[c.suit][1],'#FFD35C','#FFFFFF']});
      if(run>2)sfx.sparkle();
      buzz(22);say(CD_SAY[c.n-1]);
      if(!left&&c===story.at(-1))finish();
    });
    // 蓋在下面的牌翻開
    FX.after(170,()=>{
      open().filter(j=>!cards[j].el.classList.contains('up')).forEach((j,k)=>FX.after(k*90,()=>flip(cards[j])));
      look();
    });
    look();
  }
  function flip(c){
    c.el.classList.add('up');sfx.slide();
    if(!reduceMotion)anim(c.el,[{scale:1},{scale:1.12,offset:.5},{scale:1}],320);
    FX.after(ms(180),()=>FX.burst(c.el,{n:5,size:4,speed:110,life:.4,colors:['#FFFFFF','#FFD35C']}));
  }
  function draw(){
    const n=cdDraw(cards,gone,base,max,missed?1:game.useful);
    base=n;run=0;
    missed=!open().some(can);
    const c=makeCard(n,suits[top%4],false),[x,y,s]=geo.stock;
    c.el.style.zIndex=++top;
    sfx.slide();buzz(15);FX.squash(stock,260);
    FX.after(ms(110),()=>{c.el.classList.add('up');sfx.snap()});
    fly(c,[x,y,s],geo.base,400,geo.h*.22,10,()=>{
      settle(c);FX.ring(c.el,{color:'#FFFDF7',r:geo.bw*.8,w:6});FX.burst(c.el,{n:8});say(CD_SAY[n-1]);
    });
    look();
  }
  function wrongCard(i){
    const c=cards[i];
    FX.shake(c.body,geo.w*.07,340);sfx.bonk();buzz(15);call();
  }
  root.addEventListener('pointerdown',e=>{
    e.preventDefault();
    if(!ready||!left)return;
    const el=e.target.closest('.cd-card'),i=el?cards.findIndex((c,j)=>c.el===el&&!gone[j]):-1;
    if(e.target.closest('.cd-stock'))draw();
    else if(i>=0&&cards[i].by.some(j=>!gone[j])){
      // 被蓋住了：自己晃一下，蓋住它的牌跳一跳
      FX.shake(cards[i].body,5,260);sfx.bonk();
      cards[i].by.filter(j=>!gone[j]).forEach((j,k)=>FX.after(80+k*60,()=>hop(cards[j],.1)));
    }else if(i>=0)can(i)?play(i):wrongCard(i);
    else if(el||e.target.closest('.cd-spot,.cd-side')){
      const c=pile.at(-1);if(c)FX.squash(c.body);
      sfx.note(base);buzz(12);call();say(CD_SAY[base-1]);
    }else FX.ring([e.clientX,e.clientY],{color:'#FFFFFF',r:34,w:5,life:.3});
  });

  // 過關：剛剛接的牌排成一把扇子，一張一張往上彈
  function finish(){
    look();
    const last=story.slice(-7),n=last.length,s=Math.min(1,geo.W*.8/(geo.w*(1+(n-1)*.5)));
    last.forEach((o,k)=>FX.after(260+k*80,()=>{
      const c=makeCard(o.n,o.suit,true),m=k-(n-1)/2;
      c.el.style.zIndex=500+k;c.body.style.rotate=m*7+'deg';
      const x=geo.cx+m*geo.w*s*.5-geo.w/2,y=geo.cy+m*m*geo.w*s*.045-geo.h/2;
      const [bx,by,bs]=geo.base;
      fly(c,[bx,by,bs],[x,y,s],360,30,20,()=>{hop(c,.16);FX.burst(c.el,{n:8,colors:[CD_SUITS[o.suit][1],'#FFD35C']})});
      sfx.note(k+3);
    }));
    FX.after(420+n*80,()=>sfx.chime(5));
    FX.after(900+n*80,done);
  }

  idleHint(()=>{
    if(!ready||!left)return;
    const [i]=cdChain(cards,gone,base);
    return {tap:i===undefined?stock:cards[i].el};
  });

  // 發牌：從牌堆一張一張飛出來，翻開沒被蓋住的，最後翻底牌
  cards.forEach((c,i)=>{
    Object.assign(c,makeCard(c.n,suits[i%4],false));
    c.el.style.zIndex=10+c.r*20+i%20;c.el.style.visibility='hidden';
  });
  function deal(){
    const gap=Math.min(90,900/cards.length);
    let flying=cards.length;
    cards.forEach((c,i)=>FX.after(i*gap,()=>{
      c.el.style.visibility='';
      fly(c,geo.stock,[...geo.pos[i],1],320,geo.h*.12,-12,()=>{FX.squash(c.body,240);if(!--flying)reveal()});
      if(i%2===0)sfx.slide();
    }));
  }
  function reveal(){
    open().forEach((i,k)=>FX.after(k*70,()=>{flip(cards[i]);sfx.note(k)}));
    FX.after(320,()=>{
      const c=makeCard(base,suits[2],false);c.el.style.zIndex=++top;
      FX.after(ms(110),()=>c.el.classList.add('up'));
      fly(c,geo.stock,geo.base,400,geo.h*.2,10,()=>{settle(c);FX.burst(c.el,{n:10});say(CD_SAY[base-1]);ready=true;look()});
    });
  }
  FX.after(60,deal);

  const at=(el,x,y,w,h)=>{el.style.left=x+'px';el.style.top=y+'px';el.style.width=w+'px';el.style.height=h+'px'};
  return ()=>{
    const W=root.clientWidth,H=root.clientHeight,wide=W>H*1.25,gap=10,pad=12;
    let bw,bh,tw,th,tx,ty,mw,mh,sx,sy,bx,by;
    if(wide){
      bh=Math.min((H-pad*2-gap-12)/1.85,190);bw=bh/CD_RATIO;
      tw=bw*2.45+pad;th=H;tx=W-tw;ty=0;mw=W-tw-gap;mh=H;
      bx=tx+(tw-bw)/2;by=pad;sx=tx+(tw-bw*.85)/2;sy=H-pad-12-bh*.85;
    }else{
      bw=Math.min(Math.max(92,Math.min(H*.24,230))/CD_RATIO,(W-pad*2)/3.7);bh=bw*CD_RATIO;
      tw=W;th=bh+pad*2;tx=0;ty=H-th;mw=W;mh=H-th-gap;
      const x0=(W-bw*3.55)/2;
      sx=x0;sy=ty+pad+bh*.075;bx=x0+bw*1.75;by=ty+pad;
    }
    at(mat,0,0,mw,mh);at(tray,tx,ty,tw,th);
    const edge=11,fit=cdFit(game.shape,cards,mw-edge*2,mh-edge*2,190),s=bw/fit.w;
    // 用 scale 放大是從中心放大的，所以左上角要補回來
    const spotAt=(x,y,z)=>[x-fit.w*(1-z)/2,y-fit.h*(1-z)/2,z];
    geo={w:fit.w,h:fit.h,bw,W:mw,cx:mw/2,cy:mh/2,pos:fit.pos.map(([x,y])=>[x+edge,y+edge]),
      stock:spotAt(sx,sy,s*.85),base:spotAt(bx,by,s),rest:n=>[bx+(n%2?1.5:-1.5),by+(n%4>1?1.5:-1)]};
    root.style.setProperty('--w',fit.w+'px');root.style.setProperty('--h',fit.h+'px');root.style.setProperty('--bw',bw+'px');
    at(stock,sx-tx,sy-ty,bw*.85,bh*.85);at(spot,bx-tx,by-ty,bw,bh);
    at(prev,bx-tx-bw*.68,by-ty+bh*.2,bw*.62,bh*.6);at(next,bx-tx+bw*1.06,by-ty+bh*.2,bw*.62,bh*.6);
    cards.forEach((c,i)=>{if(!gone[i])put(c,geo.pos[i])});
    pile.forEach((c,n)=>put(c,geo.rest(n+1)));
  };
};
GAMES.cards.lines=CD_SAY;
