// 扭蛋機＋貼紙簿（露比的家「貼紙」分頁）：三顆星星轉一次，掉出一顆扭蛋，打開是一張貼紙，收進貼紙簿。
// 第一台扭蛋機出第一本（先出還沒有的，集滿以後出閃亮亮），第二台出第二本（一次 4 張、有稀有度）；存檔在 store 'album'（id → 拿到幾次）。
// 舊版的貼紙（store 'stickers'）不動，貼紙簿最後一頁還看得到。
/* ---------- 貼紙和規則（純函式，scripts/gacha-test.mjs 會測） ---------- */
// 第一本（扭蛋機）：先出還沒有的、不重複，集滿以後每一次都是新的閃亮亮（必出）。
// 第二本（第二台扭蛋機）：一次 4 張像開卡包，有稀有度：普通／金色／彩虹（最稀有，不是一定出），會重複；普通的沒集滿前每顆至少一張新的。
const STICKER_PAGES=[
  {id:'cats',book:1,list:['stk_cat_wave','stk_cat_sleep','stk_cat_yarn','stk_cat_box','stk_cat_fish','stk_cat_ballet','stk_cat_bath','stk_cat_wand']},
  {id:'sweets',book:1,list:['stk_cake','stk_macaron','stk_pudding','stk_donut','stk_icecream','stk_bubbletea','stk_pancake','stk_lollipop']},
  {id:'cars',book:1,list:['stk_firetruck','stk_ambulance','stk_policecar','stk_helicopter','stk_bus','stk_digger','stk_train','stk_towtruck']},
  {id:'sea',book:1,list:['stk_whale','stk_octopus','stk_turtle','stk_clownfish','stk_puffer','stk_seal','stk_jelly','stk_crab']},
  {id:'space',book:1,list:['stk_rocket','stk_planet','stk_moon','stk_astro','stk_ufo','stk_star','stk_comet','stk_telescope']},
  {id:'garden',book:1,list:['stk_butterfly','stk_ladybug','stk_bee','stk_snail','stk_caterpillar','stk_rainbow','stk_sunflower','stk_mushroom']},
  // 2026-12-09 第二本（第二台扭蛋機）：每頁 5 普通、2 金色（gold）、1 彩虹（rainbow，最稀有）
  {id:'dogs',book:2,list:['stk_dog_ball','stk_dog_bone','stk_dog_sleep','stk_dog_puddle','stk_dog_frisbee','stk_dog_house','stk_dog_balloon','stk_dog_flower'],gold:['stk_dog_frisbee','stk_dog_house'],rainbow:'stk_dog_balloon'},
  {id:'fruits',book:2,list:['stk_strawberry','stk_watermelon','stk_banana','stk_grapes','stk_peach','stk_pineapple','stk_cherry','stk_orange'],gold:['stk_strawberry','stk_cherry'],rainbow:'stk_pineapple'},
  {id:'dinos',book:2,list:['stk_dino_trex','stk_dino_long','stk_dino_tri','stk_dino_steg','stk_dino_ptero','stk_dino_egg','stk_dino_ankylo','stk_volcano'],gold:['stk_dino_trex','stk_dino_ptero'],rainbow:'stk_dino_egg'},
  {id:'farm',book:2,list:['stk_cow','stk_pig','stk_sheep','stk_chick','stk_duck','stk_pony','stk_bunny','stk_tractor'],gold:['stk_bunny','stk_tractor'],rainbow:'stk_pony'},
  {id:'toys',book:2,list:['stk_teddy','stk_blocks','stk_kite','stk_drum','stk_top','stk_beachball','stk_pinwheel','stk_xylophone'],gold:['stk_kite','stk_xylophone'],rainbow:'stk_teddy'},
  {id:'magic',book:2,list:['stk_crown','stk_castle','stk_unicorn','stk_dress','stk_mirror','stk_bow','stk_gem','stk_teapot'],gold:['stk_crown','stk_castle'],rainbow:'stk_unicorn'}
];
const STICKERS=STICKER_PAGES.flatMap(p=>p.list);
const BOOK1=STICKER_PAGES.filter(p=>p.book===1),BOOK1_IDS=BOOK1.flatMap(p=>p.list);
const BOOK2=STICKER_PAGES.filter(p=>p.book===2),BOOK2_IDS=BOOK2.flatMap(p=>p.list);
// 稀有度：0 普通、1 金色、2 彩虹；第一本都是 0
const RARITY=Object.fromEntries(STICKERS.map(id=>{const p=STICKER_PAGES.find(q=>q.list.includes(id));return [id,p.rainbow===id?2:p.gold?.includes(id)?1:0]}));
const GACHA_PRICE=3,PACK_PRICE=5,PACK_SIZE=4,PACK_RATE=[.70,.24,.06],GACHA_COLORS=[['#FF8FB9','#FFC3DA'],['#79CFAE','#C4F2DF'],['#FFD35C','#FFF0B8'],['#B497F2','#DFD0FF'],['#74BDF2','#C5E6FF'],['#FFAB78','#FFDBC2']];
// 存檔清乾淨：只留認得的貼紙、正整數（拿到幾次；第一本 2 以上是閃亮亮）
function gachaClean(raw){
  const out={};
  if(raw&&typeof raw==='object')for(const id of STICKERS){const n=Math.floor(Number(raw[id]));if(n>0)out[id]=Math.min(n,999)}
  return out;
}
const gachaPage=id=>STICKER_PAGES.find(p=>p.list.includes(id));
// 第一本這一輪要集的「等級」：1 先集普通的，全部有了以後 2 集閃亮亮
function gachaTier(album){return BOOK1_IDS.every(id=>album[id]>=1)?2:1}
// 扭蛋機挑下一張（第一本）：還沒集到的優先；已經開始集的那一頁比較容易出（一頁一頁集滿比較有成就感）
function gachaPick(album,rand=Math.random){
  const tier=gachaTier(album),want=BOOK1_IDS.filter(id=>(album[id]||0)<tier);
  if(!want.length)return BOOK1_IDS[Math.floor(rand()*BOOK1_IDS.length)];
  const pages=BOOK1.map(p=>({p,left:p.list.filter(id=>want.includes(id))})).filter(x=>x.left.length);
  const weight=x=>{const have=x.p.list.length-x.left.length;return (have+1)*(have+1)};
  let r=rand()*pages.reduce((s,x)=>s+weight(x),0),page=pages.at(-1);
  for(const x of pages){r-=weight(x);if(r<0){page=x;break}}
  return page.left[Math.floor(rand()*page.left.length)];
}
// 轉一次扭蛋：扣星星、記下貼紙。星星不夠回傳 null
function gachaSpin(state,rand=Math.random){
  if(!(state.stars>=GACHA_PRICE))return null;
  const id=gachaPick(state.album,rand),tier=gachaTier(state.album);
  state.stars-=GACHA_PRICE;state.album[id]=(state.album[id]||0)+1;
  const n=state.album[id],fresh=n===tier,page=gachaPage(id);
  return {id,fresh,shiny:n>=2,rarity:0,
    pageDone:fresh&&page.list.every(k=>state.album[k]>=tier),
    allDone:fresh&&BOOK1_IDS.every(k=>state.album[k]>=tier),
    color:GACHA_COLORS[Math.floor(rand()*GACHA_COLORS.length)]};
}
// 第二台扭蛋機（第二本）：5 顆星轉一次，一顆大扭蛋裡有 4 張（像開卡包）。每張先抽稀有度，同稀有度裡平均抽，會重複
function packRoll(rand=Math.random){
  let r=rand(),rarity=0;
  for(let k=PACK_RATE.length-1;k>0;k--){if(r<PACK_RATE[k]){rarity=k;break}r-=PACK_RATE[k]}
  const pool=BOOK2_IDS.filter(id=>RARITY[id]===rarity);
  return pool[Math.floor(rand()*pool.length)];
}
// 開一顆：扣星星、記下 4 張。普通的還沒集滿以前，每一顆至少一張新的（保底只補普通的）。星星不夠回傳 null
function packOpen(state,rand=Math.random){
  if(!(state.stars>=PACK_PRICE))return null;
  const album=state.album,ids=Array.from({length:PACK_SIZE},()=>packRoll(rand));
  const missing=BOOK2_IDS.filter(id=>RARITY[id]===0&&!album[id]);
  if(missing.length&&!ids.some(id=>!album[id])){
    // 保底：換掉一張重複的普通貼紙（沒有普通的就換最後一張）
    let k=ids.findLastIndex(id=>RARITY[id]===0);if(k<0)k=PACK_SIZE-1;
    ids[k]=missing[Math.floor(rand()*missing.length)];
  }
  const fullBefore=new Set(BOOK2.filter(p=>p.list.every(id=>album[id]>=1)));
  state.stars-=PACK_PRICE;
  const cards=ids.map(id=>{album[id]=(album[id]||0)+1;return {id,rarity:RARITY[id],fresh:album[id]===1}});
  // 翻牌順序：稀有的放最後翻（像開卡包）
  cards.sort((x,y)=>x.rarity-y.rarity);
  const top=Math.max(...cards.map(c=>c.rarity));
  return {pack:true,cards,rarity:top,
    pageDone:BOOK2.some(p=>!fullBefore.has(p)&&p.list.every(id=>album[id]>=1)),
    allDone:fullBefore.size<BOOK2.length&&BOOK2_IDS.every(id=>album[id]>=1),
    color:top===2?['#B497F2','#FFD35C']:top===1?['#FFD35C','#FFF0B8']:['#B497F2','#DFD0FF']};
}
function gachaCount(album,page,tier=1){return (page?page.list:STICKERS).filter(id=>album[id]>=tier).length}

/* ---------- 畫面 ---------- */
// gachaMode：'machine' 第一台（粉紅，第一本）、'big' 第二台（紫色，一次 4 張，第二本）。
// gachaHeld：已經扣星星、記進貼紙簿，但還沒打開的扭蛋（離開再回來還在）
// gachaGen：每次重畫／關掉就加一；舊畫面留下的計時器對不上就不能動 gachaBusy（不然會被提早解除、連轉兩次）
let gachaGen=0,gachaAlbum=null,gachaBusy=false,gachaHeld=null,gachaBookPage=0,gachaMode=store.get('gachaMode','machine')==='big'?'big':'machine';
const gachaState=()=>gachaAlbum||(gachaAlbum=gachaClean(store.get('album',{})));
function gachaSave(){store.set('album',gachaState())}
// 離開扭蛋畫面或重畫時用（舊計時器作廢）；只是蓋上貼紙簿用 gachaClear
function gachaReset(){gachaGen++;gachaClear()}
function gachaClear(){
  gachaBusy=false;
  document.querySelectorAll('#house .gacha-reveal,#house .album-sheet').forEach(e=>e.remove());
  for(const k of ['#houseContent','.house-tabs','#house .bar'])if($(k))$(k).inert=false;
}
const albumOpen=()=>!!$('#house .album-sheet');
const gachaPrice=()=>gachaMode==='big'?PACK_PRICE:GACHA_PRICE;
function gachaHello(){say(homeState.stars>=gachaPrice()?'轉轉看！':'星星不夠，再去玩遊戲吧')}
const RAINBOW=['#FF7AA8','#FFD35C','#79CFAE','#74BDF2','#B497F2'],GOLD=['#FFD35C','#FFF3B0','#fff'];
const rarityStars=r=>`<span class="card-stars" aria-hidden="true">${art('star').repeat(r+1)}</span>`;
function renderStickers(content){
  gachaReset();
  const big=gachaMode==='big',price=gachaPrice(),gen=gachaGen;
  const free=()=>{if(gen===gachaGen)gachaBusy=false};
  const wrap=div('gacha'+(big?' big':'')),modes=div('gacha-modes'),stage=div('gacha-stage');
  // 兩台扭蛋機切換
  for(const m of ['machine','big']){
    const b=document.createElement('button');b.className='gacha-mode'+(m==='big'?' big':'');
    b.setAttribute('aria-label',m==='big'?'紫色扭蛋機':'粉紅扭蛋機');b.setAttribute('aria-pressed',String(m===gachaMode));
    b.innerHTML=art('gacha_icon');
    b.onclick=()=>{
      if(m===gachaMode||gachaBusy)return;
      if(gachaHeld){FX.pop(stage.querySelector('.gacha-capsule'),1.2,360);sfx.pop();return}
      sfx.pop();gachaMode=m;store.set('gachaMode',m);content.replaceChildren();renderStickers(content);gachaHello();
    };
    modes.append(b);
  }
  const book=document.createElement('button');book.className='gacha-book';book.setAttribute('aria-label','貼紙簿');
  const paintBook=()=>{
    const album=gachaState(),tier=big?1:gachaTier(album);
    book.innerHTML=art('gacha_book','gacha-book-art')+`<span class="gacha-bar${tier>1?' shiny':''}${big?' big':''}" aria-hidden="true">${(big?BOOK2:BOOK1).map(p=>`<i style="--p:${gachaCount(album,p,tier)/p.list.length}"></i>`).join('')}</span>`;
  };
  paintBook();book.onclick=()=>{sfx.pop();openAlbum()};
  wrap.append(modes,stage,book);content.append(wrap);
  const machine=document.createElement('button'),crank=div('gacha-crank'),tag=div('gacha-price'),chute=div('gacha-chute');
  machine.className='gacha-machine';machine.setAttribute('aria-label',big?`紫色扭蛋機，${PACK_PRICE}顆星星轉一次，一次四張`:`扭蛋機，${GACHA_PRICE}顆星星轉一次`);
  machine.innerHTML=art('gacha_machine','gacha-body');crank.innerHTML=art('gacha_crank');
  tag.innerHTML=art('star').repeat(price);tag.setAttribute('aria-hidden','true');
  machine.append(tag,crank,chute);stage.append(machine);
  const ready=()=>wrap.classList.toggle('can-spin',homeState.stars>=price&&!gachaHeld&&!gachaBusy);ready();
  // 離開再回來：還沒打開的扭蛋還在出口旁邊
  if(gachaHeld)capsule(gachaHeld,false);
  // 搖桿：可以用手指轉（轉快一圈就出來），點一下也會自己轉
  let turn=0,start=null,last=0,moved=false,pid=null,tick=0;
  const centre=()=>FX.center(crank),angle=e=>{const c=centre();return Math.atan2(e.clientY-c.y,e.clientX-c.x)*180/Math.PI};
  const setTurn=a=>{turn=a;crank.style.transform=`rotate(${a}deg)`;const t=Math.floor(Math.abs(a)/45);if(t!==tick){tick=t;sfx.click()}};
  const notEnough=()=>{wrong(machine);FX.shake($('#houseStars').parentElement,6);FX.wobble(tag);say('星星不夠，再去玩遊戲吧')};
  const blocked=()=>{
    if(gachaBusy)return true;
    if(gachaHeld){FX.pop(stage.querySelector('.gacha-capsule'),1.2,360);sfx.pop();return true}
    if(homeState.stars<price){notEnough();return true}
    return false;
  };
  machine.addEventListener('pointerdown',e=>{
    if(pid!==null||blocked())return;
    pid=e.pointerId;moved=false;start={x:e.clientX,y:e.clientY,a:angle(e),turn};last=start.a;
    try{machine.setPointerCapture?.(pid)}catch(err){}
  });
  machine.addEventListener('pointermove',e=>{
    if(e.pointerId!==pid||gachaBusy)return;
    if(!moved&&Math.hypot(e.clientX-start.x,e.clientY-start.y)<12)return;
    moved=true;const a=angle(e);let d=a-last;if(d>180)d-=360;if(d<-180)d+=360;last=a;
    setTurn(turn+d);
    if(Math.abs(turn-start.turn)>=300){pid=null;spin()}
  });
  const lift=e=>{
    if(e.pointerId!==pid)return;pid=null;
    if(gachaBusy)return;
    if(!moved){autoTurn();return}
    // 轉不到一圈就放開：搖桿彈回去，示範再轉一次
    crank.animate?.([{transform:`rotate(${turn}deg)`},{transform:`rotate(${start.turn}deg)`}],{duration:260,easing:'ease-out'});setTurn(start.turn);
  };
  machine.addEventListener('pointerup',lift);machine.addEventListener('pointercancel',lift);
  function autoTurn(){
    if(gachaBusy)return;gachaBusy=true;ready();
    const from=turn,to=from+360,t0=performance.now(),ms=reduceMotion?120:820;
    const step=now=>{
      if(!crank.isConnected){free();return}
      const k=Math.min(1,(now-t0)/ms),ease=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
      setTurn(from+(to-from)*ease);
      if(k<1)requestAnimationFrame(step);else finish();
    };
    // 畫面在背景時動畫會暫停：計時器保底，一定會出扭蛋
    let over=false;const finish=()=>{if(over)return;over=true;if(!crank.isConnected){free();return}setTurn(to);free();spin()};
    requestAnimationFrame(step);setTimeout(finish,ms+200);
  }
  function spin(){
    // 已經有一顆還沒打開，或這個畫面已經不在了：不再扣星星
    if(gachaHeld||gen!==gachaGen||!machine.isConnected)return;
    const state={stars:homeState.stars,album:gachaState()},got=big?packOpen(state):gachaSpin(state);
    if(!got){notEnough();return}
    gachaBusy=true;gachaHeld=got;homeState.stars=state.stars;gachaSave();saveHome();buzz(30);ready();
    // 星星從上面飛進投幣口
    const pill=$('#houseStars').parentElement;
    for(let i=0;i<price;i++)setTimeout(()=>{if(tag.isConnected){FX.fly(art('star'),pill,tag,{size:30,ms:360,arc:50,toScale:.5});sfx.coin?.()}},i*90);
    setTimeout(()=>{
      if(!machine.isConnected){free();return}
      FX.squash(machine);sfx.thud?.();free();capsule(got,true);ready();
    },reduceMotion?150:price*90+260);
  }
  // 扭蛋：第二台的比較大，裡面有金色、彩虹的會先發光
  function capsule(got,roll){
    const cap=document.createElement('button');cap.className='gacha-capsule'+(got.pack?' big rar-'+got.rarity:'');
    cap.setAttribute('aria-label','扭蛋，點一下打開');
    cap.style.setProperty('--c1',got.color[0]);cap.style.setProperty('--c2',got.color[1]);
    cap.innerHTML='<i class="cap-top"></i><i class="cap-bot"></i>';
    stage.append(cap);
    // 從出口滾出來
    const m=machine.getBoundingClientRect(),s=stage.getBoundingClientRect(),c=chute.getBoundingClientRect();
    const x=c.left+c.width/2-s.left,y=c.top+c.height/2-s.top,land=Math.min(s.height-40,m.bottom-s.top-20),dx=m.width*.34*(Math.random()<.5?-1:1);
    cap.style.left=x+dx+'px';cap.style.top=land+'px';
    if(roll&&!reduceMotion)cap.animate([{transform:`translate(${-dx}px,${y-land}px) scale(.4)`},{transform:`translate(${-dx*.4}px,0) scale(1)`,offset:.55},{transform:`translate(${-dx*.15}px,-28px) scale(1)`,offset:.75},{transform:'translate(0,0) scale(1)'}],{duration:760,easing:'ease-in'});
    if(roll&&got.rarity===2)setTimeout(()=>{if(cap.isConnected){sfx.sparkle?.();FX.burst(cap,{n:16,colors:RAINBOW,size:6,speed:220})}},reduceMotion?0:760);
    cap.onclick=()=>{
      if(gachaHeld!==got)return;
      gachaHeld=null;gachaBusy=true;sfx.bubble?.();buzz(20);
      const at=FX.center(cap);cap.classList.add('open');FX.burst([at.x,at.y],{n:14,size:7,speed:260,colors:got.rarity===2?RAINBOW:got.rarity?GOLD:undefined});
      setTimeout(()=>{cap.remove();if(got.pack)revealCards(got);else reveal(got,at)},reduceMotion?60:320);
    };
  }
  const lockHouse=on=>{for(const k of ['#houseContent','.house-tabs','#house .bar'])$(k).inert=on};
  // 收起來：飛進貼紙簿、慶祝集滿；那一下手指還在，等一下才接受下一次轉
  function putAway(got,from){
    const to=book.isConnected?book:null;
    if(to&&!reduceMotion)from.map(([el,id])=>{const r=el.getBoundingClientRect();return [[r.left+r.width/2,r.top+r.height/2],r.width,id]}).forEach(([at,w,id],i)=>setTimeout(()=>FX.fly(art(id),at,to,{size:w,ms:520,arc:90,toScale:.18}),i*70));
    setTimeout(()=>{free();ready()},reduceMotion?0:600);
    setTimeout(()=>{
      if(!book.isConnected)return;
      paintBook();FX.pop(book,1.25,420);sfx.pop();ready();
      if(got.allDone){sfx.fanfare?.();if(!reduceMotion)confetti(60);say('貼紙簿全部集滿了！')}
      else if(got.pageDone){sfx.fanfare?.();if(!reduceMotion)confetti(30);say('這一頁集滿了！')}
      const last=got.pack?got.cards.at(-1).id:got.id;gachaBookPage=STICKER_PAGES.indexOf(gachaPage(last));
    },reduceMotion?0:540+(from.length-1)*70);
  }
  /* ----- 第一台：大大的一張貼紙 ----- */
  function reveal(got,from){
    const box=div('gacha-reveal'+(got.shiny?' shiny':'')),card=div('gacha-sticker');
    card.innerHTML=art(got.id);box.append(div('gacha-rays'),card);$('#house').append(box);lockHouse(true);
    if(!reduceMotion){const r=card.getBoundingClientRect();card.animate([{transform:`translate(${from.x-r.left-r.width/2}px,${from.y-r.top-r.height/2}px) scale(.15) rotate(-30deg)`},{transform:'scale(1.12) rotate(6deg)',offset:.7},{transform:'none'}],{duration:620,easing:'cubic-bezier(.2,.9,.3,1.2)'})}
    sfx.sparkle?.();if(got.shiny)sfx.chime?.();
    setTimeout(()=>{if(card.isConnected)FX.burst(card,{n:got.shiny?28:18,colors:got.shiny?GOLD:undefined,size:8,speed:320})},200);
    say(got.shiny&&got.fresh?'閃亮亮的貼紙！':got.fresh?'哇！新的貼紙！':'又一張！');
    let done=false;
    // 一定要點一下才收（不自己收：小孩接著點下去會不小心又轉一次）
    box.onclick=()=>{if(done)return;done=true;const from=[[card,got.id]];putAway(got,from);box.remove();lockHouse(false)};
  }
  /* ----- 第二台：四張卡背面朝上，一張一張翻（點卡片或點旁邊都會翻下一張），翻完再點一下收進貼紙簿 ----- */
  function revealCards(got){
    const box=div('gacha-reveal cards'),grid=div('pack-cards');let best=0;
    box.append(div('gacha-rays'),grid);$('#house').append(box);lockHouse(true);
    let opened=0,done=false;
    const cards=got.cards.map((c,i)=>{
      const b=document.createElement('button');b.className='flip-card rar-'+c.rarity;b.setAttribute('aria-label','卡片，點一下翻開');
      b.innerHTML=`<span class="flip-inner"><span class="card-back"><b>${art('star')}</b></span><span class="card-front rar-${c.rarity}${c.fresh?' fresh':''}">${art(c.id)}${rarityStars(c.rarity)}</span></span>`;
      if(!reduceMotion)b.animate([{transform:'translateY(60px) scale(.3)',opacity:0},{transform:'none',opacity:1}],{duration:380,delay:i*110,easing:'cubic-bezier(.2,.9,.3,1.2)',fill:'backwards'});
      // 還沒翻的卡：翻這張；已經翻開的卡：當成點背景（翻下一張，或全部翻完就收起來）
      b.onclick=e=>{if(b.classList.contains('open'))return;e.stopPropagation();flip(i)};grid.append(b);return b;
    });
    // 第一張出現後才可以翻
    let canFlip=false;setTimeout(()=>{canFlip=true},reduceMotion?0:450);
    function flip(i){
      const b=cards[i],c=got.cards[i];
      if(!canFlip||b.classList.contains('open'))return;
      b.classList.add('open');opened++;buzz(15);b.setAttribute('aria-label',c.fresh?'新的貼紙':'貼紙');
      setTimeout(()=>{
        if(!b.isConnected)return;
        // 背景光芒：翻到稀有的才變金色／彩虹
        if(c.rarity>best){box.classList.remove('rar-'+best);best=c.rarity;box.classList.add('rar-'+best)}
        if(c.rarity===2){sfx.fanfare?.();FX.burst(b,{n:30,colors:RAINBOW,size:8,speed:360});if(!reduceMotion)confetti(30)}
        else if(c.rarity===1){sfx.chime?.(4);FX.burst(b,{n:20,colors:GOLD,size:7,speed:300})}
        else{(c.fresh?sfx.sparkle:sfx.snap)?.();FX.burst(b,{n:c.fresh?12:5,size:6,speed:220})}
        FX.pop(b,1.12,320);
        say(c.rarity===2?'彩虹貼紙！好厲害！':c.rarity===1?'金色的貼紙！':c.fresh?'哇！新的貼紙！':'又一張！');
      },reduceMotion?0:220);
      if(opened===cards.length)setTimeout(()=>box.classList.add('all-open'),reduceMotion?0:500);
    }
    box.onclick=()=>{
      if(opened<cards.length){const i=cards.findIndex(b=>!b.classList.contains('open'));flip(i);return}
      if(done||!box.classList.contains('all-open'))return;done=true;
      putAway(got,cards.map((b,i)=>[b,got.cards[i].id]));box.remove();lockHouse(false);
    };
  }
}
/* ---------- 貼紙簿 ---------- */
function openAlbum(){
  gachaClear();
  const house=$('#house'),sheet=div('album-sheet'),head=div('album-head'),tabs=div('album-tabs'),page=div('album-page'),close=document.createElement('button');
  sheet.setAttribute('role','dialog');sheet.setAttribute('aria-modal','true');sheet.setAttribute('aria-label','貼紙簿');
  close.className='icon-btn shop-close';close.setAttribute('aria-label','關上貼紙簿');close.onclick=()=>{sfx.pop();closeAlbum()};
  const old=store.get('stickers',[]),pages=STICKER_PAGES.map(p=>({...p,icon:p.list[0]})).concat(Array.isArray(old)&&old.length?[{id:'old',icon:'sticker_album',old}]:[]);
  gachaBookPage=Math.max(0,Math.min(pages.length-1,gachaBookPage));
  const paint=()=>{
    const album=gachaState(),tier=gachaTier(album),p=pages[gachaBookPage];
    tabs.replaceChildren(...pages.map((q,i)=>{
      const b=document.createElement('button');b.className='album-tab';b.setAttribute('aria-pressed',String(i===gachaBookPage));
      const full=q.list&&gachaCount(album,q,1)===q.list.length,shiny=q.book===1&&gachaCount(album,q,2)===q.list.length;
      b.classList.toggle('full',!!full);b.classList.toggle('shiny',!!shiny);b.classList.toggle('book2',q.book===2);b.classList.toggle('book2-first',q===pages.find(x=>x.book===2));
      if(q.list)b.style.setProperty('--p',gachaCount(album,q,q.book===1?tier:1)/q.list.length);
      b.innerHTML=art(q.icon);b.setAttribute('aria-label',q.list?`第${i+1}頁`:'以前的貼紙');
      b.onclick=()=>{sfx.pop();gachaBookPage=i;paint()};return b;
    }));
    page.replaceChildren();page.className='album-page'+(p.old?' old':'');
    if(p.old){
      p.old.slice().reverse().forEach(st=>{const id=EMOJI_IDS[st.e],s=div('album-slot have');if(id)s.innerHTML=art(id);else{const e=document.createElement('span');e.className='emoji';e.textContent=st.e;s.append(e)}page.append(s)});
    }else p.list.forEach((id,i)=>{
      const n=album[id]||0,s=document.createElement('button'),shiny=p.book===1&&n>=2,rar=RARITY[id];
      s.className='album-slot'+(n?' have':'')+(shiny?' shiny':'')+(rar?' rar-'+rar:'');s.setAttribute('aria-label',n?'貼紙':'還沒有的貼紙');
      s.innerHTML=art(id);
      s.onclick=()=>{if(n){sfx.note(i);buzz(10);FX.pop(s.firstElementChild,1.3,420);FX.burst(s,{n:shiny||rar?12:6,size:6,speed:170,colors:rar===2?['#FF7AA8','#FFD35C','#79CFAE','#74BDF2','#B497F2']:shiny||rar?['#FFD35C','#fff']:undefined})}else{sfx.pop();FX.wobble(s.firstElementChild)}};
      page.append(s);
    });
  };
  head.append(tabs,close);sheet.append(head,page);house.append(sheet);paint();
  for(const k of ['#houseContent','.house-tabs','#house .bar'])$(k).inert=true;
  // 左右滑換頁
  let sx=null;
  page.addEventListener('pointerdown',e=>{sx=e.clientX});
  page.addEventListener('pointerup',e=>{if(sx===null)return;const d=e.clientX-sx;sx=null;if(Math.abs(d)<60)return;const k=gachaBookPage+(d<0?1:-1);if(k<0||k>=pages.length)return;gachaBookPage=k;sfx.pop();paint();page.animate?.([{transform:`translateX(${d<0?40:-40}px)`,opacity:.3},{transform:'none',opacity:1}],180)});
  sheet.addEventListener('keydown',e=>{if(e.key==='Escape')closeAlbum()});
  close.focus();
}
function closeAlbum(){
  const sheet=$('#house .album-sheet');if(!sheet)return;
  sheet.remove();for(const k of ['#houseContent','.house-tabs','#house .bar'])$(k).inert=false;
  $('.gacha-book')?.focus();
}
