// 找影子：貓耳朵影子戲台。把地板上的東西拖到布幕上一樣的影子，影子就變成彩色、表演牠的拿手動作
/* ---------- 題庫 ---------- */
// [圖, 名字, 小動作, 家族（同一家的影子比較像）, 圖下面留白]
const SHADOW_THINGS=[
  ['car','汽車','drive','veh',.2],['police_car','警車','siren','veh',.19],['ambulance','救護車','siren','veh',.16],['fire_truck','消防車','siren','veh',.13],
  ['dog','小狗','hop','pet',0],['cat','小貓','hop','pet',0],['rabbit','兔子','hop','pet',0],['bear','小熊','hop','pet',0],['lion','獅子','hop','pet',0],['monkey','猴子','swing','pet',0],['panda','熊貓','swing','pet',0],['frog','青蛙','leap','pet',.1],
  ['pig','小豬','hop','farm',0],['unicorn','獨角獸','leap','farm',0],['elephant','大象','stomp','farm',.06],['giraffe','長頸鹿','swing','farm',0],['turtle','烏龜','walk','farm',.15],
  ['chick','小雞','hop','bird',0],['chain_b4','母雞','hop','bird',0],
  ['whale','鯨魚','splash','sea',.08],['sea_dolphin','海豚','splash','sea',0],['sea_octopus','章魚','swing','sea',.01],['sea_crab','螃蟹','walk','sea',.12],['sea_seahorse','海馬','float','sea',0],['sea_jelly','水母','float','sea',0],['sea_starfish','海星','spin','star',.02],
  ['apple','蘋果','bounce','fruit',0],['strawberry','草莓','bounce','fruit',0],['banana','香蕉','swing','fruit',.07],['watermelon','西瓜','swing','fruit',.02],['cherries','櫻桃','bounce','fruit',.02],
  ['sunflower','向日葵','bloom','flower',0],['flower_daisy','小花','bloom','flower',0],['flower_tulip','鬱金香','bloom','flower',0],['flower_rose','玫瑰花','bloom','flower',0],
  ['butterfly','蝴蝶','flutter','bug',.1],['bee','蜜蜂','flutter','bug',.03],['ladybug','瓢蟲','walk','bug',.05],
  ['cupcake','杯子蛋糕','bounce','sweet',0],['icecream','冰淇淋','swing','sweet',0],['lollipop','棒棒糖','spin','sweet',0],['donut','甜甜圈','roll','sweet',.04],
  ['rocket','火箭','launch','space',.15],['ruby_rocket','露比','lift','space',0],['space_ufo','飛碟','hover','space',.12],
  ['helicopter','直升機','hover','sky',.2],['balloon','氣球','float','sky',0],
  ['star','星星','spin','star',.03],['heart','愛心','beat','love',.09],['crown','皇冠','shine','love',.11],['castle','城堡','shine','home',0],['rainbow','彩虹','shine','home',.16],
  ['soccer','足球','roll','toy',.01],['teddy','玩具熊','hop','toy',0],['umbrella','雨傘','swing','toy',.05],['chain_d2','手套','swing','toy',0],['mushroom','香菇','bounce','toy',.02]
].map(([id,n,kind,fam,foot])=>({id,n,kind,fam,foot}));
// 影子幾乎一模一樣的，不會同一關出現
const SHADOW_ALIKE=[['sea_starfish','star'],['donut','soccer'],['bear','teddy']];
// 五種布幕，輪流出現；fam 是這個布幕優先出場的家族
const SHADOW_SCENES=[
  {id:'puppet',fam:['pet','toy','love']},
  {id:'sunset',fam:['veh','farm','sky']},
  {id:'garden',fam:['flower','bug','fruit']},
  {id:'moon',fam:['space','star','pet']},
  {id:'sea',fam:['sea','star','sky']}
];
let shadowTurn=Math.floor(Math.random()*SHADOW_SCENES.length);
/* ---------- 關卡表 ---------- */
// n 要放的東西、decoys 多出來的影子、cousins 幾家出兩隻（影子比較像）、flips 左右相反、turns 轉過來的影子和最多轉幾度
function shadowLevel(L){
  return {
    n:[2,3,3,4,4,5,5,6,6,7,7,8][Math.max(0,Math.min(L,11))],
    decoys:L>=10?3:L>=6?2:L>=4?1:0,
    cousins:L>=12?4:L>=10?3:L>=8?2:L>=6?1:0,
    flips:L>=9?3:L>=7?2:L>=5?1:0,
    turns:L>=12?5:L>=11?4:L>=10?3:L>=8?2:L>=7?1:0,
    deg:L>=11?180:L>=9?90:L>=7?35:0
  };
}
// 發牌：回傳全部影子 [{…thing,decoy,flip,rot}]，decoy 是沒有主人的影子
function shadowDeal(L,fam=[],rand=Math.random){
  const lv=shadowLevel(L),total=lv.n+lv.decoys;
  const mix=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
  const by=new Map();
  const skip=SHADOW_ALIKE.map(p=>p[rand()<.5?0:1]);
  for(const t of mix(SHADOW_THINGS))if(!skip.includes(t.id))by.set(t.fam,(by.get(t.fam)||[]).concat([t]));
  // 布幕的家族先出場
  const fams=mix(fam.filter(f=>by.has(f))).concat(mix([...by.keys()].filter(f=>!fam.includes(f))));
  const need=total-lv.cousins,chosen=fams.slice(0,need);
  const big=chosen.filter(f=>by.get(f).length>1).slice(0,lv.cousins);
  const out=chosen.map(f=>by.get(f)[0]),twins=big.map(f=>by.get(f)[1]);
  // 多出來的影子優先用「雙胞胎」，才要仔細看
  const extra=twins.slice(0,lv.decoys),rest=mix(out.concat(twins.slice(lv.decoys)));
  const cards=rest.slice(0,total-extra.length).map(t=>({...t,decoy:false})).concat(extra.map(t=>({...t,decoy:true})));
  let more=lv.decoys-extra.length;
  for(const c of cards)if(more>0&&!c.decoy){c.decoy=true;more--}
  const own=mix(cards.filter(c=>!c.decoy));
  cards.forEach(c=>{c.flip=false;c.rot=0});
  own.slice(0,lv.flips).forEach(c=>c.flip=true);
  mix(own).slice(0,lv.turns).forEach(c=>{
    const a=lv.deg>=180?[90,135,180,60]:lv.deg>=90?[45,60,90]:[25,35];
    c.rot=a[Math.floor(rand()*a.length)]*(rand()<.5?-1:1);
  });
  return mix(cards);
}
/* ---------- 排版 ---------- */
// n 個東西放進 w×h，怎麼排最大
function shadowGrid(n,w,h){
  let best=null;
  for(let cols=1;cols<=n;cols++){
    const rows=Math.ceil(n/cols),s=Math.min(w/cols,h/rows);
    if(!best||s>best.s+.5||s>best.s-.5&&cols*rows<best.cols*best.rows)best={cols,rows,s};
  }
  return best;
}
// 每一格的中心點（最後一排置中）
function shadowSpots(n,g,x,y,w,h){
  return Array.from({length:n},(_,i)=>{
    const r=Math.floor(i/g.cols),cols=Math.min(g.cols,n-r*g.cols);
    return [x+w*(i-r*g.cols+.5)/cols,y+h*(r+.5)/g.rows];
  });
}
// 整個舞台：布幕（shadows 個影子）在上面、地板（n 個東西）在下面；橫的手機改成左右
function shadowLayout(W,H,shadows,n){
  const land=W>H*1.15,small=Math.min(W,H)<330||H<430;
  const ears=land&&small?20:Math.max(20,Math.min(44,H*.052)),pelmet=small?24:Math.max(28,Math.min(52,H*.058)),sill=small?26:34,frame=small?6:9,drape=small?9:18;
  let best=null;
  for(let f=.44;f<=.74;f+=.01){
    const hw=land?Math.round(W*f):Math.min(W,820),hh=land?H-ears:Math.round(H*f);
    const sw=hw-8-frame*2,sh=hh-8-pelmet-sill;
    const fw=land?W-hw-12:Math.min(W,820),fh=land?H-4:H-ears-hh-10;
    // 影子可以用的地方：扣掉兩邊的布簾和上面的垂布
    const g=shadowGrid(shadows,sw-drape*2-12,sh-18),t=shadowGrid(n,fw-16,fh-26);
    const cs=Math.min(250,g.s*.94),is=Math.min(200,t.s*.94),score=Math.min(cs,is*1.1)+.36*cs+.26*is;
    if(!best||score>best.score)best={score,W,H,land,ears,pelmet,sill,frame,drape,hw,hh,sw,sh,fw,fh,g,t,cs,is};
  }
  const b=best,hx=land?0:(W-b.hw)/2,hy=ears;
  return {...b,house:{x:hx,y:hy,w:b.hw,h:b.hh},screen:{x:b.frame,y:pelmet-6,w:b.sw,h:b.sh+6},floor:land?{x:b.hw+12,y:4,w:b.fw,h:b.fh}:{x:(W-b.fw)/2,y:ears+b.hh+10,w:b.fw,h:b.fh}};
}
// 放在 (x,y) 算碰到哪個影子：最近的；如果對的那個也差不多近，就算對的
function shadowAim(spots,x,y,right,radius){
  let best=-1,bd=radius;
  spots.forEach((p,i)=>{if(!p)return;const d=Math.hypot(p[0]-x,p[1]-y);if(d<bd){bd=d;best=i}});
  if(best>=0&&best!==right&&spots[right]){
    const d=Math.hypot(spots[right][0]-x,spots[right][1]-y);
    if(d<radius&&d<bd*1.35)return right;
  }
  return best;
}
/* ---------- 布景（淡淡的，影子才清楚） ---------- */
const SHADOW_ART={
  puppet:'<g fill="none" stroke="#E8A13F" stroke-opacity=".34" stroke-width="5" stroke-linecap="round"><path d="M22 46c0-14 20-14 20 0s-22 20-30 4 12-34 34-26 24 26 46 22"/><path d="M378 46c0-14-20-14-20 0s22 20 30 4-12-34-34-26-24 26-46 22"/><path d="M14 268c20-18 44-12 46 4s-20 18-22 4"/><path d="M386 268c-20-18-44-12-46 4s20 18 22 4"/></g>',
  sunset:'<circle cx="200" cy="196" r="104" fill="#FFF3C4" opacity=".9"/><circle cx="200" cy="196" r="132" fill="#FFF3C4" opacity=".3"/><path d="M0 236c70-40 120-22 170-6s90 26 230-22v92H0z" fill="#F5A07A" opacity=".5"/><path d="M0 262c90-26 190-18 400 6v40H0z" fill="#E98A72" opacity=".5"/><path d="M60 58q10-9 18 0 8-9 18 0M300 40q8-7 14 0 6-7 14 0" fill="none" stroke="#D9775F" stroke-opacity=".55" stroke-width="4" stroke-linecap="round"/>',
  moon:'<circle cx="316" cy="66" r="78" fill="#fff" opacity=".28"/><circle cx="316" cy="66" r="50" fill="#FFF6C9"/><circle cx="304" cy="56" r="9" fill="#F3E3A0" opacity=".7"/><circle cx="332" cy="78" r="6" fill="#F3E3A0" opacity=".7"/><g fill="#fff"><path d="M60 40l5 12 12 5-12 5-5 12-5-12-12-5 12-5z"/><path d="M150 92l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"/><path d="M352 190l4 9 9 4-9 4-4 9-4-9-9-4 9-4z"/><circle cx="36" cy="150" r="4"/><circle cx="220" cy="36" r="4"/><circle cx="256" cy="150" r="3"/></g><path d="M-10 300c10-50 60-52 78-26 18-34 76-30 84 4 20-20 60-14 66 22z" fill="#fff" opacity=".5"/><path d="M220 300c8-40 50-40 64-18 20-30 66-22 74 4 18-14 50-6 54 14z" fill="#fff" opacity=".5"/>',
  garden:'<g fill="#fff" opacity=".34"><path d="M-20-20L120 320H40z"/><path d="M30-20L250 320H160z"/><path d="M90-20L380 320H300z"/></g><g fill="#8FD6A0" opacity=".75"><path d="M-6 306c-4-60 20-92 46-100 4 46-10 80-30 100z"/><path d="M20 306c10-50 44-70 74-70-8 38-30 62-56 70z"/><path d="M406 306c4-60-20-92-46-100-4 46 10 80 30 100z"/><path d="M380 306c-10-50-44-70-74-70 8 38 30 62 56 70z"/></g><path d="M0 284c90-18 260-18 400 0v20H0z" fill="#A9E3A6" opacity=".8"/>',
  sea:'<g fill="#fff" opacity=".26"><path d="M60-10h50L70 310H-20z"/><path d="M170-10h36l10 320h-80z"/><path d="M290-10h44l90 320h-90z"/></g><path d="M0 270c60-22 110 8 190-6s130-14 210 4v40H0z" fill="#FCE9B8" opacity=".85"/><g fill="none" stroke="#fff" stroke-width="4" opacity=".75"><circle cx="46" cy="90" r="12"/><circle cx="74" cy="48" r="7"/><circle cx="352" cy="110" r="14"/><circle cx="330" cy="62" r="8"/><circle cx="366" cy="190" r="7"/></g><g fill="none" stroke="#63C9A8" stroke-width="11" stroke-linecap="round" opacity=".7"><path d="M24 290c-14-30 14-44 2-76"/><path d="M50 292c-10-20 10-32 4-54"/><path d="M378 290c14-30-14-44-2-76"/><path d="M352 292c10-20-10-32-4-54"/></g>'
};
GAMES.shadow=function(stage,L,done){
  const root=div('g-shadow'),floor=div('shadow-floor'),house=div('shadow-house'),screen=div('shadow-screen'),sill=div('shadow-sill'),pelmet=div('shadow-pelmet');
  const scene=SHADOW_SCENES[shadowTurn++%SHADOW_SCENES.length];
  root.classList.add('sc-'+scene.id);
  const bg=div('shadow-bg');bg.innerHTML=`<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${SHADOW_ART[scene.id]}</svg>`;
  const beams=div('shadow-beams');beams.innerHTML='<i></i><i></i>';
  const drapes=['l','r'].map(s=>div('shadow-drape '+s));
  const ear='<svg viewBox="0 0 80 60" aria-hidden="true"><path d="M6 58C10 30 24 8 34 4c8-3 34 24 42 54z" fill="#FFB3CF" stroke="#2F3A68" stroke-width="5" stroke-linejoin="round"/><path d="M22 58c2-16 8-28 15-34 8 5 18 18 23 34z" fill="#FF7AA8"/></svg>';
  const ears=['l','r'].map(s=>{const e=div('shadow-ear '+s);e.innerHTML=ear;return e});
  const deal=shadowDeal(L,scene.fam);
  let geo=null,ready=false,finished=false,combo=0,missRow=0;
  /* ---------- 布幕上的影子 ---------- */
  const cells=deal.map(card=>{
    const el=div('shadow-cell'),halo=div('shadow-halo'),turn=div('shadow-turn'),dark=div('shadow-dark'),act=div('shadow-act');
    dark.innerHTML=art(card.id);act.innerHTML=art(card.id);
    el.style.setProperty('--d',-(Math.random()*4).toFixed(2)+'s');
    turn.style.transform=`rotate(${card.rot}deg) scaleX(${card.flip?-1:1})`;
    turn.append(dark,act);el.append(halo,turn);screen.append(el);
    const c={card,el,turn,dark,act,lit:false,busy:false,x:0,y:0};
    el.addEventListener('pointerdown',e=>{e.preventDefault();poke(c)});
    return c;
  });
  screen.prepend(bg,beams);screen.append(...drapes);
  const bulbs=deal.filter(c=>!c.decoy).map(()=>{const b=div('shadow-bulb');sill.append(b);return b});
  house.append(...ears,screen,pelmet,sill);root.append(floor,house);stage.append(root);
  /* ---------- 地板上的東西 ---------- */
  const items=shuffle(cells.filter(c=>!c.card.decoy)).map(c=>{
    const el=div('shadow-item'),pic=div('shadow-pic');el.dataset.tap='1';
    pic.innerHTML=art(c.card.id);pic.style.setProperty('--d',-(Math.random()*3).toFixed(2)+'s');el.style.setProperty('--foot',c.card.foot);
    el.append(div('shadow-shade'),pic);root.append(el);
    const it={el,pic,c,card:c.card,x:0,y:0,rot:0,scale:1,flip:1,home:[0,0],miss:0,done:false,drag:null,stop:null};
    grab(it);return it;
  });
  const mix=(a,b,k)=>a+(b-a)*k;
  const client=(x,y)=>{const r=root.getBoundingClientRect();return [r.left+x,r.top+y]};
  const put=it=>{
    it.el.style.transform=`translate(${(it.x-geo.is/2).toFixed(1)}px,${(it.y-geo.is/2).toFixed(1)}px)`;
    it.pic.style.transform=`rotate(${it.rot.toFixed(2)}deg) scale(${(it.scale*it.flip).toFixed(3)},${it.scale.toFixed(3)})`;
  };
  function goTo(it,fn,ms,{ease='inOut',arc=0,rot=0,scale=1,flip=1,then}={}){
    it.stop?.();
    const x0=it.x,y0=it.y,r0=it.rot,s0=it.scale,f0=it.flip;
    it.el.classList.add('fly');
    it.stop=FX.tween(ms,k=>{
      const [x,y]=fn();
      it.x=mix(x0,x,k);it.y=mix(y0,y,k)-arc*4*k*(1-k);it.rot=mix(r0,rot,k);it.scale=mix(s0,scale,k);it.flip=mix(f0,flip,k);put(it);
    },{ease,then(){it.stop=null;it.el.classList.remove('fly');then&&then()}});
  }
  function hop(it,h=.26){
    if(it.drag||it.stop||it.done||reduceMotion||!it.pic.animate)return;
    it.pic.animate([{translate:'0 0',scale:'1.1 .88'},{translate:`0 ${-h*100}%`,scale:'.94 1.08',offset:.42},{translate:'0 0',scale:'1.12 .86',offset:.8},{translate:'0 0',scale:'1 1'}],{duration:400,easing:'ease-out'});
  }
  function land(it,loud){
    FX.squash(it.pic,300);tone(150,.1,'sine',0,loud?.2:.12);
    FX.burst(client(it.x,it.y+geo.is*.42),{n:5,shape:'smoke',colors:['#FFF6E0','#FFE3B8'],speed:80,size:5,g:0,up:12,life:.35});
  }
  /* ---------- 拖 ---------- */
  function grab(it){
    it.el.addEventListener('pointerdown',e=>{
      e.preventDefault();
      if(finished||!ready||it.done||it.drag)return;
      try{it.el.setPointerCapture(e.pointerId)}catch(_){}
      it.stop?.();it.stop=null;it.el.classList.remove('fly');
      const id=e.pointerId,sx=e.clientX,sy=e.clientY,ox=it.x,oy=it.y;
      let moved=false,hot=null,tx=ox,ty=oy-8,want=1.1;
      it.el.classList.add('drag');sfx.pop();buzz(12);
      FX.ring([sx,sy],{r:46,color:'#fff',w:6});
      const heat=c=>{if(c===hot)return;hot?.el.classList.remove('hot');hot=c;if(hot){hot.el.classList.add('hot');sfx.slide()}};
      const unloop=FX.loop(dt=>{
        const k=Math.min(1,dt*28);
        it.rot=mix(it.rot,Math.max(-18,Math.min(18,(tx-it.x)*.6)),Math.min(1,dt*14));
        it.x=mix(it.x,tx,k);it.y=mix(it.y,ty,k);it.scale=mix(it.scale,want,Math.min(1,dt*12));put(it);
      });
      const aim=()=>{const i=shadowAim(cells.map(c=>c.lit||c.taken?null:[c.x,c.y]),tx,ty,cells.indexOf(it.c),geo.cs*.72);return i<0?null:cells[i]};
      const move=ev=>{
        if(ev.pointerId!==id)return;
        const dx=ev.clientX-sx,dy=ev.clientY-sy;
        if(Math.hypot(dx,dy)>=TAP_SLOP)moved=true;
        if(!moved)return;
        tx=ox+dx;ty=oy+dy-DRAG_LIFT;want=Math.max(1,Math.min(1.6,geo.cs/geo.is));
        heat(aim());
      };
      const end=ev=>{
        if(ev&&ev.pointerId!==id)return;
        it.el.removeEventListener('pointermove',move);it.el.removeEventListener('pointerup',end);it.el.removeEventListener('pointercancel',end);
        unloop();heat(null);it.drag=null;it.el.classList.remove('drag');
        const c=ev&&ev.type==='pointerup'&&moved?aim():null;
        if(c===it.c)match(it);
        else if(c)oops(it,c);
        else{
          const tap=ev&&ev.type==='pointerup'&&!moved;
          goTo(it,()=>it.home,tap?160:300,{arc:tap?0:16,then(){land(it);if(tap)nudge(it.el)}});
          if(!tap)sfx.slide();
        }
      };
      it.drag=end;
      it.el.addEventListener('pointermove',move);it.el.addEventListener('pointerup',end);it.el.addEventListener('pointercancel',end);
    });
  }
  // 不是這個影子：影子搖搖頭，東西跳回地板
  function oops(it,c){
    sfx.bonk();buzz(15);FX.wobble(c.el,9);FX.burst(client(c.x,c.y),{n:6,shape:'smoke',colors:['#fff','#D8CFF5'],speed:110,size:6,g:0,up:10,life:.4});
    goTo(it,()=>it.home,420,{arc:geo.is*.5,then(){land(it)}});
    if(++missRow%2===0)peekRubyComfort();
    if(++it.miss>=3){it.miss=0;const h=it.c.el;h.classList.add('help');FX.after(2200,()=>h.classList.remove('help'))}
  }
  // 對了：疊上去 → 亮起來 → 轉正 → 表演
  function match(it){
    const c=it.c,no=combo++;
    it.done=c.taken=true;missRow=0;
    goTo(it,()=>[c.x,c.y],reduceMotion?60:190,{ease:'out',rot:c.card.rot,flip:c.card.flip?-1:1,scale:geo.cs/geo.is,then(){
      it.el.remove();c.lit=true;c.el.classList.add('lit');
      const p=client(c.x,c.y);
      sfx.snap();sfx.merge(Math.min(9,no+1));buzz(30);say(c.card.n);
      FX.ring(p,{r:geo.cs*.75,color:'#fff',w:12});FX.after(90,()=>FX.ring(p,{r:geo.cs*1.05,color:'#FFD35C',w:8}));
      FX.burst(p,{n:18,speed:300,size:8});
      FX.squash(c.act,360);
      bulbs[no].classList.add('on');FX.burst(bulbs[no],{n:6,speed:110,size:4,colors:['#FFF3B0','#FFC93C']});
      const turned=c.card.rot||c.card.flip;
      if(turned)FX.after(260,()=>{c.turn.classList.add('spin');c.turn.style.transform='rotate(0deg) scaleX(1)';sfx.whoosh()});
      FX.after(turned?640:340,()=>act(c));
      if(items.every(i=>i.done))finale(turned?1150:850);
    }});
  }
  /* ---------- 表演 ---------- */
  function act(c,quick){
    if(c.busy||finished==='end')return;
    const el=c.act,s=geo.cs,p=()=>client(c.x,c.y),foot=()=>client(c.x,c.y+s*(.46-c.card.foot)),kind=c.card.kind;
    const play=(frames,duration,easing='ease-in-out')=>{
      c.busy=true;FX.after(duration,()=>{c.busy=false;c.el.classList.remove('front')});
      // 轉圈、打滾要繞著正中間，其他動作踩著地板
      const mid=['spin','roll','shine','beat','launch','lift','hover','flutter','float','splash'].includes(kind);
      if(!reduceMotion&&el.animate)el.animate(mid?frames.map(f=>({...f,transformOrigin:'50% 50%'})):frames,{duration,easing});
    };
    const smoke=(n=6)=>FX.burst(foot(),{n,shape:'smoke',colors:['#fff','#E6DFF5'],speed:90,size:6,g:-30,up:10,life:.6});
    const drops=n=>FX.burst(p(),{n,shape:'dot',colors:['#7FD0FF','#B5E9FF','#fff'],speed:260,size:6,up:160});
    const boing=(f,ms)=>FX.after(ms,()=>{tone(f,.1,'triangle');tone(f*1.35,.1,'triangle',.06,.14)});
    if(kind==='drive'||kind==='siren'){
      const right=geo.screen.w-c.sx+s*.65,left=c.sx+s*.65;
      c.el.classList.add('front');smoke(8);
      if(kind==='drive'){tone(466,.1,'square',0,.05);tone(466,.2,'square',.15,.05)}
      else for(let i=0;i<4;i++)FX.after(i*190,()=>tone(i%2?622:830,.17,'triangle',0,.13));
      FX.after(140,()=>noise(.5,{from:260,to:900,vol:.08}));
      play([{transform:'none'},{transform:'translateX(-9%) scale(1.1,.9)',offset:.14,easing:'ease-in'},{transform:`translateX(${right}px) scale(1.06,.95)`,offset:.48},{transform:`translateX(${-left}px)`,offset:.48,easing:'ease-out'},{transform:'translateX(6%) scale(.93,1.06)',offset:.88},{transform:'none'}],1350);
    }else if(kind==='launch'||kind==='lift'){
      const up=kind==='lift'?[0,-geo.screen.h*1.1]:[geo.screen.w,-geo.screen.h*.9],r=kind==='lift'?0:-40;
      c.el.classList.add('front');smoke(12);noise(.7,{from:200,to:2200,vol:.13});
      play([{transform:'none'},{transform:`translate(0,5%) rotate(${r*.5}deg) scale(1.08,.94)`,offset:.2,easing:'ease-in'},{transform:`translate(${up[0]}px,${up[1]}px) rotate(${r}deg)`,offset:.52},{transform:`translate(${-up[0]}px,${-up[1]}px) rotate(${r}deg)`,offset:.52,easing:'ease-out'},{transform:'translateY(-7%) scale(.95,1.05)',offset:.88},{transform:'none'}],1400);
      FX.after(1200,()=>{smoke(6);sfx.thud()});
    }else if(kind==='hover'||kind==='flutter'){
      c.el.classList.add('front');
      for(let i=0;i<7;i++)FX.after(i*130,()=>kind==='hover'?noise(.07,{from:520,to:160,vol:.12}):tone(700+(i%2)*220,.07,'sine',0,.1));
      play([{transform:'none'},{transform:'translate(-16%,-20%) rotate(-10deg)',offset:.25},{transform:'translate(14%,-30%) rotate(10deg)',offset:.5},{transform:'translate(18%,-8%) rotate(8deg)',offset:.75},{transform:'none'}],1200);
    }else if(kind==='float'){
      sfx.bubble();FX.after(200,()=>sfx.bubble());FX.after(420,()=>sfx.sparkle());c.el.classList.add('front');
      FX.burst(p(),{n:7,shape:'dot',colors:['#fff','#CFF3FF'],speed:90,size:6,g:-140,life:1});
      play([{transform:'none'},{transform:'translate(-6%,4%) scale(1.06,.94)',offset:.14},{transform:'translate(12%,-34%) rotate(8deg)',offset:.5},{transform:'translate(-8%,-18%) rotate(-7deg)',offset:.75},{transform:'none'}],1400);
    }else if(kind==='splash'){
      noise(.45,{type:'bandpass',from:1900,to:500,q:1,vol:.16});sfx.bubble();drops(14);c.el.classList.add('front');
      FX.after(620,()=>{drops(12);noise(.3,{type:'bandpass',from:1500,to:400,vol:.12})});
      play([{transform:'none'},{transform:'translateY(8%) scale(1.1,.86)',offset:.16},{transform:'translate(6%,-34%) rotate(14deg)',offset:.45},{transform:'translate(2%,4%) rotate(-6deg) scale(1.1,.88)',offset:.78},{transform:'none'}],1050);
    }else if(kind==='bloom'){
      [0,2,4].forEach((n,i)=>FX.after(i*110,()=>sfx.note(n+3)));
      FX.after(260,()=>FX.burst(client(c.x,c.y-s*.15),{n:12,shape:'heart',colors:['#FF9EC0','#FFD35C','#fff'],speed:200,size:7,g:140}));
      play([{transform:'none',transformOrigin:'50% 100%'},{transform:'scale(.55)',transformOrigin:'50% 100%',offset:.22},{transform:'scale(1.22) rotate(9deg)',transformOrigin:'50% 100%',offset:.55},{transform:'scale(.95) rotate(-6deg)',transformOrigin:'50% 100%',offset:.78},{transform:'none',transformOrigin:'50% 100%'}],950);
    }else if(kind==='spin'||kind==='shine'||kind==='beat'){
      sfx.sparkle();FX.after(260,()=>FX.burst(p(),{n:10,shape:kind==='beat'?'heart':'star',colors:kind==='beat'?['#FF7AA8','#FFB3CF']:['#FFF3B0','#FFD35C','#fff'],speed:220,size:7,g:100}));
      if(kind==='beat'){boing(330,0);boing(330,300)}
      play(kind==='spin'?[{transform:'none'},{transform:'rotate(-24deg) scale(.9)',offset:.15},{transform:'rotate(372deg) scale(1.14)',offset:.8},{transform:'rotate(360deg)'}]
        :[{transform:'none'},{transform:'scale(1.2)',offset:.2},{transform:'scale(.96)',offset:.38},{transform:'scale(1.22)',offset:.6},{transform:'none'}],950);
    }else if(kind==='roll'){
      c.el.classList.add('front');sfx.slide();boing(392,120);boing(330,620);
      play([{transform:'none'},{transform:'translate(34%,-26%) rotate(150deg)',offset:.3},{transform:'translate(46%,0) rotate(230deg)',offset:.45},{transform:'translate(-20%,-14%) rotate(-40deg)',offset:.8},{transform:'none'}],1200);
    }else if(kind==='swing'){
      [0,1,2,3].forEach(i=>FX.after(i*200,()=>tone(i%2?392:523,.11,'triangle')));
      play([0,14,-14,12,-10,0].map(a=>({transform:`rotate(${a}deg)`,transformOrigin:'50% 96%'})),1000);
    }else if(kind==='walk'){
      [0,1,2,3].forEach(i=>FX.after(i*200,()=>tone(i%2?250:300,.06,'triangle',0,.16)));c.el.classList.add('front');
      play([{transform:'none'},{transform:'translate(14%,-4%) rotate(-6deg)'},{transform:'translate(26%,0) rotate(5deg)'},{transform:'translate(12%,-4%) rotate(-5deg)'},{transform:'translate(-10%,0) rotate(5deg)'},{transform:'none'}],1150);
    }else if(kind==='stomp'){
      [180,520,860].forEach(ms=>FX.after(ms,()=>{sfx.thud();smoke(5)}));
      const sq={transform:'translateY(0) scale(1.12,.88)',transformOrigin:'50% 94%'},up={transform:'translateY(-14%) rotate(-5deg)',transformOrigin:'50% 94%'};
      play([{transform:'none',transformOrigin:'50% 94%'},up,sq,{...up,transform:'translateY(-14%) rotate(5deg)'},sq,up,sq,{transform:'none',transformOrigin:'50% 94%'}],1080);
    }else{
      // hop、leap、bounce：有重量的跳
      const big=kind==='leap'?.42:kind==='bounce'?.2:.3;
      boing(kind==='leap'?300:370,60);boing(kind==='leap'?360:440,kind==='leap'?520:360);if(kind!=='leap')boing(523,650);
      const T='50% 94%',down={transform:'scale(1.14,.84)',transformOrigin:T},up=k=>({transform:`translateY(${-k*100}%) scale(.95,1.07)`,transformOrigin:T});
      c.el.classList.add('front');
      play(kind==='leap'?[{transform:'none',transformOrigin:T},down,up(big),down,up(big*.6),down,{transform:'none',transformOrigin:T}]
        :[{transform:'none',transformOrigin:T},down,up(big),down,up(big*.8),down,up(big*.5),down,{transform:'none',transformOrigin:T}],1000);
      FX.after(kind==='leap'?520:420,()=>smoke(4));
    }
    if(quick)FX.ring(p(),{r:s*.6,color:'#fff'});
  }
  // 隨便點布幕：影子扭一扭、彩色的再表演一次
  function poke(c){
    if(c.lit){if(!c.busy&&!finished){act(c,true);buzz(12)}return}
    if(!ready||c.taken)return;
    buzz(10);tone(260+cells.indexOf(c)*30,.12,'sine',0,.16);FX.wobble(c.turn.parentNode,7);
    FX.burst(client(c.x,c.y),{n:4,shape:'smoke',colors:['#fff','#D8CFF5'],speed:80,size:5,g:0,up:10,life:.35});
    if(diff===1){const it=items.find(i=>i.c===c);if(it)hop(it,.36)} // 告訴小孩是地板上的哪一個
  }
  /* ---------- 全部找到 ---------- */
  function finale(wait){
    finished=true;
    FX.after(wait,()=>{
      root.classList.add('party');sfx.chime(2);FX.after(260,()=>sfx.sparkle());
      // 沒有主人的影子也亮起來一起跳
      cells.filter(c=>!c.lit).forEach((c,i)=>FX.after(120+i*110,()=>{c.lit=true;c.el.classList.add('lit','guest');c.turn.classList.add('spin');c.turn.style.transform='none';FX.burst(client(c.x,c.y),{n:8,speed:200,size:6});sfx.bubble()}));
      cells.forEach((c,i)=>[0,1].forEach(k=>FX.after(160+i*60+k*480,()=>{
        sfx.note(Math.min(11,2+i+k));
        if(!reduceMotion&&c.act.animate)c.act.animate([{transform:'scale(1.12,.86)',transformOrigin:'50% 94%'},{transform:'translateY(-24%) scale(.94,1.08)',transformOrigin:'50% 94%',offset:.45},{transform:'scale(1.14,.85)',transformOrigin:'50% 94%',offset:.82},{transform:'none',transformOrigin:'50% 94%'}],{duration:460,easing:'ease-out'});
      })));
      const ruby=div('shadow-ruby');ruby.innerHTML=art('ruby');floor.append(ruby);
      if(!reduceMotion&&ruby.animate)ruby.animate([{transform:'translate(-50%,120%) scale(.6)'},{transform:'translate(-50%,-10%) scale(1.06,1.1)',offset:.55},{transform:'translate(-50%,2%) scale(1.08,.92)',offset:.78},{transform:'translate(-50%,0)'}],{duration:620,easing:'ease-out'});
      FX.after(300,()=>{FX.burst(ruby,{n:22,speed:330});FX.burst(ruby,{n:8,shape:'heart',colors:['#FF7AA8','#FFB3CF'],speed:240,g:200})});
      const h=client(geo.house.x+geo.house.w/2,geo.house.y+geo.house.h*.35);
      FX.after(520,()=>FX.burst(h,{n:26,speed:420,shape:'rect',size:7}));
      FX.after(1200,()=>{finished='end';done()});
    });
  }
  /* ---------- 其他可以摸的地方 ---------- */
  root.addEventListener('pointerdown',e=>FX.ring([e.clientX,e.clientY],{r:32,color:'#fff',w:5}));
  floor.addEventListener('pointerdown',e=>{
    e.preventDefault();tone(170,.09,'sine',0,.2);buzz(10);FX.burst([e.clientX,e.clientY],{n:5,shape:'smoke',colors:['#FFF6E0','#FFE3B8'],speed:80,size:5,g:0,up:10,life:.35});
    items.forEach((it,i)=>FX.after(i*50,()=>hop(it,.12)));
  });
  pelmet.addEventListener('pointerdown',e=>{e.preventDefault();sfx.sparkle();buzz(10);FX.wobble(pelmet,1.4);drapes.forEach(d=>FX.wobble(d,2))});
  ears.forEach(x=>x.addEventListener('pointerdown',e=>{e.preventDefault();tone(880,.1,'triangle');tone(1175,.14,'triangle',.08);FX.wobble(x.firstChild,14);FX.burst(x,{n:5,shape:'heart',colors:['#FF7AA8','#FFB3CF'],speed:130})}));
  sill.addEventListener('pointerdown',e=>{e.preventDefault();sfx.click();bulbs.forEach((b,i)=>FX.after(i*60,()=>{FX.pop(b,1.4,220);tone(700+i*60,.05,'sine',0,.08)}))});
  // 進場：布簾拉開，東西一個一個跳到地板上
  function enter(){
    FX.after(90,()=>{sfx.whoosh();root.classList.add('open')});
    items.forEach((it,i)=>{
      [it.x,it.y]=it.home;it.y+=geo.is*.2;it.scale=.01;it.el.classList.add('fly');put(it);
      FX.after(260+i*80,()=>{sfx.bubble();goTo(it,()=>it.home,360,{ease:'back',arc:geo.is*.35,then(){FX.squash(it.pic,260);if(it===items.at(-1))ready=true}})});
    });
  }
  (function fidget(){FX.after(2300,()=>{const it=pick(items.filter(i=>!i.done&&!i.drag&&!i.stop),1)[0];if(it&&!finished){hop(it,.16);fidget()}})})();
  const free=it=>!it.done&&!it.drag&&!it.stop;
  idleHint(el=>{
    if(!ready||finished)return;
    const it=items.find(i=>i.el===el&&free(i))||items.find(free);
    return it?{from:it.el,to:it.c.el}:undefined;
  });
  return ()=>{
    const W=root.clientWidth,H=root.clientHeight;if(!W||!H||geo&&geo.W===W&&geo.H===H)return;
    const first=!geo;
    geo=shadowLayout(W,H,cells.length,items.length);
    const box=(el,b)=>{el.style.left=b.x+'px';el.style.top=b.y+'px';el.style.width=b.w+'px';el.style.height=b.h+'px'};
    root.style.setProperty('--cs',geo.cs+'px');root.style.setProperty('--is',geo.is+'px');root.style.setProperty('--sill',geo.sill+'px');root.style.setProperty('--open',(geo.drape/((geo.screen.w-8)*.51)).toFixed(4));
    root.style.setProperty('--ear',Math.max(44,Math.min(96,geo.house.w*.17))+'px');root.style.setProperty('--earup',geo.ears+'px');
    box(house,geo.house);box(screen,geo.screen);box(floor,geo.floor);
    // 垂布：一片一片的圓弧，跟著寬度重畫
    const pw=geo.house.w+8,ph=geo.pelmet+12,k=Math.max(4,Math.round(pw/62)),u=pw/k;
    let d=`M3 3H${pw-3}V${ph*.55}`;
    for(let i=k;i>0;i--)d+=`Q${(i-.5)*u} ${ph*1.35} ${i===1?3:(i-1)*u} ${ph*.55}`;
    pelmet.style.cssText=`left:-8px;top:-6px;width:${pw}px;height:${ph+6}px`;
    pelmet.innerHTML=`<svg viewBox="0 0 ${pw} ${ph+6}" width="${pw}" height="${ph+6}" aria-hidden="true"><defs><linearGradient id="shadowPel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--drape3)"/><stop offset=".5" stop-color="var(--drape)"/><stop offset="1" stop-color="var(--drape2)"/></linearGradient></defs><path d="${d}Z" fill="url(#shadowPel)" stroke="#2F3A68" stroke-width="4" stroke-linejoin="round"/>${Array.from({length:k},(_,i)=>`<path d="M${i*u+6} ${ph*.64}Q${(i+.5)*u} ${ph*1.14} ${(i+1)*u-6} ${ph*.64}" fill="none" stroke="#FFE08A" stroke-width="5" stroke-linecap="round"/>${i?`<path d="M${i*u} ${ph*.16}V${ph*.55}" stroke="var(--drape2)" stroke-opacity=".75" stroke-width="3" stroke-linecap="round"/>`:''}<path d="M${(i+.3)*u} ${ph*.34}V${ph*.58}" stroke="#fff" stroke-opacity=".28" stroke-width="5" stroke-linecap="round"/>`).join('')}<path d="M8 8H${pw-8}" stroke="#fff" stroke-opacity=".55" stroke-width="4" stroke-linecap="round"/></svg>`;
    const s=geo.screen,spots=shadowSpots(cells.length,geo.g,geo.drape+2,14,s.w-geo.drape*2-12,s.h-24),ox=geo.house.x+4+s.x+4,oy=geo.house.y+4+s.y+4;
    cells.forEach((c,i)=>{
      const [x,y]=spots[i];
      c.x=ox+x;c.y=oy+y;c.sx=x;
      c.el.style.left=x-geo.cs/2+'px';c.el.style.top=y-geo.cs/2+'px';
    });
    const f=geo.floor,tray=shadowSpots(items.length,geo.t,f.x+8,f.y+9,f.w-16,f.h-26);
    items.forEach((it,i)=>{
      it.home=tray[i];
      if(it.done||first)return;
      if(it.drag)it.drag();
      if(!it.stop){[it.x,it.y]=it.home;it.rot=0;it.scale=1;put(it)}
    });
    if(first)enter();
  };
};
GAMES.shadow.lines=[...new Set(SHADOW_THINGS.map(t=>t.n))];
