// 扭蛋機＋貼紙簿（露比的家「貼紙」分頁）：三顆星星轉一次，掉出一顆扭蛋，打開是一張貼紙，收進貼紙簿。
// 先出還沒有的（不會一直重複），全部集滿以後再出「閃亮亮」版本；存檔在 store 'album'（id → 拿到幾次，2 以上就是閃亮亮）。
// 舊版的貼紙（store 'stickers'）不動，貼紙簿最後一頁還看得到。
/* ---------- 貼紙和規則（純函式，scripts/gacha-test.mjs 會測） ---------- */
const STICKER_PAGES=[
  {id:'cats',list:['stk_cat_wave','stk_cat_sleep','stk_cat_yarn','stk_cat_box','stk_cat_fish','stk_cat_ballet','stk_cat_bath','stk_cat_wand']},
  {id:'sweets',list:['stk_cake','stk_macaron','stk_pudding','stk_donut','stk_icecream','stk_bubbletea','stk_pancake','stk_lollipop']},
  {id:'cars',list:['stk_firetruck','stk_ambulance','stk_policecar','stk_helicopter','stk_bus','stk_digger','stk_train','stk_towtruck']},
  {id:'sea',list:['stk_whale','stk_octopus','stk_turtle','stk_clownfish','stk_puffer','stk_seal','stk_jelly','stk_crab']},
  {id:'space',list:['stk_rocket','stk_planet','stk_moon','stk_astro','stk_ufo','stk_star','stk_comet','stk_telescope']},
  {id:'garden',list:['stk_butterfly','stk_ladybug','stk_bee','stk_snail','stk_caterpillar','stk_rainbow','stk_sunflower','stk_mushroom']}
];
const STICKERS=STICKER_PAGES.flatMap(p=>p.list);
const GACHA_PRICE=3,GACHA_COLORS=[['#FF8FB9','#FFC3DA'],['#79CFAE','#C4F2DF'],['#FFD35C','#FFF0B8'],['#B497F2','#DFD0FF'],['#74BDF2','#C5E6FF'],['#FFAB78','#FFDBC2']];
// 存檔清乾淨：只留認得的貼紙、正整數
function gachaClean(raw){
  const out={};
  if(raw&&typeof raw==='object')for(const id of STICKERS){const n=Math.floor(Number(raw[id]));if(n>0)out[id]=Math.min(n,999)}
  return out;
}
const gachaPage=id=>STICKER_PAGES.find(p=>p.list.includes(id));
// 這一輪要集的「等級」：1 先集普通的，全部有了以後 2 集閃亮亮
function gachaTier(album){return STICKERS.every(id=>album[id]>=1)?2:1}
// 挑下一張：還沒集到的優先；已經開始集的那一頁比較容易出（一頁一頁集滿比較有成就感）
function gachaPick(album,rand=Math.random){
  const tier=gachaTier(album),want=STICKERS.filter(id=>(album[id]||0)<tier);
  if(!want.length)return STICKERS[Math.floor(rand()*STICKERS.length)];
  const pages=STICKER_PAGES.map(p=>({p,left:p.list.filter(id=>want.includes(id))})).filter(x=>x.left.length);
  const weight=x=>{const have=x.p.list.length-x.left.length;return (have+1)*(have+1)};
  let r=rand()*pages.reduce((s,x)=>s+weight(x),0),page=pages.at(-1);
  for(const x of pages){r-=weight(x);if(r<0){page=x;break}}
  return page.left[Math.floor(rand()*page.left.length)];
}
// 轉一次：扣星星、記下貼紙。星星不夠回傳 null
function gachaSpin(state,rand=Math.random){
  if(!(state.stars>=GACHA_PRICE))return null;
  const id=gachaPick(state.album,rand),tier=gachaTier(state.album);
  state.stars-=GACHA_PRICE;state.album[id]=(state.album[id]||0)+1;
  const n=state.album[id],fresh=n===tier,page=gachaPage(id);
  return {id,fresh,shiny:n>=2,
    pageDone:fresh&&page.list.every(k=>state.album[k]>=tier),
    allDone:fresh&&STICKERS.every(k=>state.album[k]>=tier),
    color:GACHA_COLORS[Math.floor(rand()*GACHA_COLORS.length)]};
}
function gachaCount(album,page,tier=1){return (page?page.list:STICKERS).filter(id=>album[id]>=tier).length}

/* ---------- 畫面 ---------- */
let gachaAlbum=null,gachaBusy=false,gachaPending=null,gachaBookPage=0;
const gachaState=()=>gachaAlbum||(gachaAlbum=gachaClean(store.get('album',{})));
function gachaSave(){store.set('album',gachaState())}
function gachaReset(){
  gachaBusy=false;
  document.querySelectorAll('#house .gacha-reveal,#house .album-sheet').forEach(e=>e.remove());
  for(const k of ['#houseContent','.house-tabs','#house .bar'])if($(k))$(k).inert=false;
}
const albumOpen=()=>!!$('#house .album-sheet');
function renderStickers(content){
  gachaReset();
  const wrap=div('gacha'),stage=div('gacha-stage'),machine=document.createElement('button'),crank=div('gacha-crank'),price=div('gacha-price'),chute=div('gacha-chute');
  machine.className='gacha-machine';machine.setAttribute('aria-label',`扭蛋機，${GACHA_PRICE}顆星星轉一次`);
  machine.innerHTML=art('gacha_machine','gacha-body');crank.innerHTML=art('gacha_crank');
  price.innerHTML=art('star').repeat(GACHA_PRICE);price.setAttribute('aria-hidden','true');
  machine.append(price,crank,chute);stage.append(machine);
  const book=document.createElement('button');book.className='gacha-book';book.setAttribute('aria-label','貼紙簿');
  const paintBook=()=>{
    const album=gachaState(),tier=gachaTier(album);
    book.innerHTML=art('gacha_book','gacha-book-art')+`<span class="gacha-bar${tier>1?' shiny':''}" aria-hidden="true">${STICKER_PAGES.map(p=>`<i style="--p:${gachaCount(album,p,tier)/p.list.length}"></i>`).join('')}</span>`;
  };
  paintBook();book.onclick=()=>{sfx.pop();openAlbum()};
  wrap.append(stage,book);content.append(wrap);
  const ready=()=>wrap.classList.toggle('can-spin',homeState.stars>=GACHA_PRICE&&!gachaPending&&!gachaBusy);ready();
  // 搖桿：可以用手指轉（轉快一圈就出來），點一下也會自己轉
  let turn=0,start=null,last=0,moved=false,pid=null,tick=0;
  const centre=()=>FX.center(crank),angle=e=>{const c=centre();return Math.atan2(e.clientY-c.y,e.clientX-c.x)*180/Math.PI};
  const setTurn=a=>{turn=a;crank.style.transform=`rotate(${a}deg)`;const t=Math.floor(Math.abs(a)/45);if(t!==tick){tick=t;sfx.click()}};
  const notEnough=()=>{wrong(machine);FX.shake($('#houseStars').parentElement,6);FX.wobble(price);say('星星不夠，再去玩遊戲吧')};
  const blocked=()=>{
    if(gachaBusy)return true;
    if(gachaPending){FX.pop(gachaPending,1.2,360);sfx.pop();return true}
    if(homeState.stars<GACHA_PRICE){notEnough();return true}
    return false;
  };
  machine.addEventListener('pointerdown',e=>{
    if(pid!==null||blocked())return;
    pid=e.pointerId;moved=false;start={x:e.clientX,y:e.clientY,a:angle(e),turn};last=start.a;
    machine.setPointerCapture?.(pid);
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
      if(!crank.isConnected){gachaBusy=false;return}
      const k=Math.min(1,(now-t0)/ms),ease=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
      setTurn(from+(to-from)*ease);
      if(k<1)requestAnimationFrame(step);else finish();
    };
    // 畫面在背景時動畫會暫停：計時器保底，一定會出扭蛋
    let over=false;const finish=()=>{if(over)return;over=true;if(!crank.isConnected){gachaBusy=false;return}setTurn(to);gachaBusy=false;spin()};
    requestAnimationFrame(step);setTimeout(finish,ms+200);
  }
  function spin(){
    const state={stars:homeState.stars,album:gachaState()},got=gachaSpin(state);
    if(!got){notEnough();return}
    gachaBusy=true;homeState.stars=state.stars;gachaSave();saveHome();buzz(30);
    // 星星從上面飛進投幣口
    const pill=$('#houseStars').parentElement;
    for(let i=0;i<GACHA_PRICE;i++)setTimeout(()=>{if(price.isConnected){FX.fly(art('star'),pill,price,{size:30,ms:360,arc:50,toScale:.5});sfx.coin?.()}},i*90);
    setTimeout(()=>{
      if(!machine.isConnected){gachaBusy=false;return}
      FX.squash(machine);sfx.thud?.();
      const cap=document.createElement('button');cap.className='gacha-capsule';cap.setAttribute('aria-label','扭蛋，點一下打開');
      cap.style.setProperty('--c1',got.color[0]);cap.style.setProperty('--c2',got.color[1]);
      cap.innerHTML='<i class="cap-top"></i><i class="cap-bot"></i>';
      stage.append(cap);gachaPending=cap;gachaBusy=false;ready();
      // 從出口滾出來
      const m=machine.getBoundingClientRect(),s=stage.getBoundingClientRect(),c=chute.getBoundingClientRect();
      const x=c.left+c.width/2-s.left,y=c.top+c.height/2-s.top,land=Math.min(s.height-40,m.bottom-s.top-20),dx=m.width*.34*(Math.random()<.5?-1:1);
      cap.style.left=x+dx+'px';cap.style.top=land+'px';
      if(!reduceMotion)cap.animate([{transform:`translate(${-dx}px,${y-land}px) scale(.4)`},{transform:`translate(${-dx*.4}px,0) scale(1)`,offset:.55},{transform:`translate(${-dx*.15}px,-28px) scale(1)`,offset:.75},{transform:'translate(0,0) scale(1)'}],{duration:760,easing:'ease-in'});
      cap.onclick=()=>{if(gachaPending===cap)openCapsule(cap,got)};
    },reduceMotion?150:GACHA_PRICE*90+260);
  }
  function openCapsule(cap,got){
    gachaPending=null;gachaBusy=true;sfx.bubble?.();buzz(20);
    const c=FX.center(cap);cap.classList.add('open');FX.burst([c.x,c.y],{n:14,size:7,speed:260});
    setTimeout(()=>{cap.remove();reveal(got,c)},reduceMotion?60:320);
  }
  function reveal(got,from){
    const house=$('#house'),box=div('gacha-reveal'+(got.shiny?' shiny':'')),card=div('gacha-sticker');
    card.innerHTML=art(got.id);box.append(div('gacha-rays'),card);house.append(box);
    for(const k of ['#houseContent','.house-tabs','#house .bar'])$(k).inert=true;
    if(!reduceMotion){const r=card.getBoundingClientRect();card.animate([{transform:`translate(${from.x-r.left-r.width/2}px,${from.y-r.top-r.height/2}px) scale(.15) rotate(-30deg)`},{transform:'scale(1.12) rotate(6deg)',offset:.7},{transform:'none'}],{duration:620,easing:'cubic-bezier(.2,.9,.3,1.2)'})}
    sfx.sparkle?.();if(got.shiny)sfx.chime?.();
    setTimeout(()=>{if(card.isConnected)FX.burst(card,{n:got.shiny?28:18,colors:got.shiny?['#FFD35C','#FFF3B0','#fff']:undefined,size:8,speed:320})},200);
    say(got.shiny&&got.fresh?'閃亮亮的貼紙！':got.fresh?'哇！新的貼紙！':'又一張！');
    let done=false;
    const close=()=>{
      if(done)return;done=true;
      const to=book.isConnected?book:null;
      if(to&&!reduceMotion)FX.fly(art(got.id),card,to,{size:card.getBoundingClientRect().width,ms:520,arc:90,toScale:.18});
      box.remove();for(const k of ['#houseContent','.house-tabs','#house .bar'])$(k).inert=false;
      // 收起來的那一下手指還在：等一下才接受下一次轉
      setTimeout(()=>{gachaBusy=false;ready()},reduceMotion?0:600);
      setTimeout(()=>{
        if(!book.isConnected)return;
        paintBook();FX.pop(book,1.25,420);sfx.pop();ready();
        if(got.allDone){sfx.fanfare?.();if(!reduceMotion)confetti(60);say('貼紙簿全部集滿了！')}
        else if(got.pageDone){sfx.fanfare?.();if(!reduceMotion)confetti(30);say('這一頁集滿了！')}
        gachaBookPage=STICKER_PAGES.indexOf(gachaPage(got.id));
      },reduceMotion?0:540);
    };
    // 一定要點一下才收（不自己收：小孩接著點下去會不小心又轉一次）
    box.onclick=close;
  }
}
/* ---------- 貼紙簿 ---------- */
function openAlbum(){
  gachaReset();
  const house=$('#house'),sheet=div('album-sheet'),head=div('album-head'),tabs=div('album-tabs'),page=div('album-page'),close=document.createElement('button');
  sheet.setAttribute('role','dialog');sheet.setAttribute('aria-modal','true');sheet.setAttribute('aria-label','貼紙簿');
  close.className='icon-btn shop-close';close.setAttribute('aria-label','關上貼紙簿');close.onclick=()=>{sfx.pop();closeAlbum()};
  const old=store.get('stickers',[]),pages=STICKER_PAGES.map(p=>({...p,icon:p.list[0]})).concat(Array.isArray(old)&&old.length?[{id:'old',icon:'sticker_album',old}]:[]);
  gachaBookPage=Math.max(0,Math.min(pages.length-1,gachaBookPage));
  const paint=()=>{
    const album=gachaState(),tier=gachaTier(album),p=pages[gachaBookPage];
    tabs.replaceChildren(...pages.map((q,i)=>{
      const b=document.createElement('button');b.className='album-tab';b.setAttribute('aria-pressed',String(i===gachaBookPage));
      const full=q.list&&gachaCount(album,q,1)===q.list.length,shiny=q.list&&gachaCount(album,q,2)===q.list.length;
      b.classList.toggle('full',!!full);b.classList.toggle('shiny',!!shiny);
      if(q.list)b.style.setProperty('--p',gachaCount(album,q,tier)/q.list.length);
      b.innerHTML=art(q.icon);b.setAttribute('aria-label',q.list?`第${i+1}頁`:'以前的貼紙');
      b.onclick=()=>{sfx.pop();gachaBookPage=i;paint()};return b;
    }));
    page.replaceChildren();page.className='album-page'+(p.old?' old':'');
    if(p.old){
      p.old.slice().reverse().forEach(st=>{const id=EMOJI_IDS[st.e],s=div('album-slot have');if(id)s.innerHTML=art(id);else{const e=document.createElement('span');e.className='emoji';e.textContent=st.e;s.append(e)}page.append(s)});
    }else p.list.forEach((id,i)=>{
      const n=album[id]||0,s=document.createElement('button');
      s.className='album-slot'+(n?' have':'')+(n>=2?' shiny':'');s.setAttribute('aria-label',n?'貼紙':'還沒有的貼紙');
      s.innerHTML=art(id);
      s.onclick=()=>{if(n){sfx.note(i);buzz(10);FX.pop(s.firstElementChild,1.3,420);FX.burst(s,{n:n>=2?12:6,size:6,speed:170,colors:n>=2?['#FFD35C','#fff']:undefined})}else{sfx.pop();FX.wobble(s.firstElementChild)}};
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
