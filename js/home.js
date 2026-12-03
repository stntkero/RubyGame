// Pure state operations are also exercised by scripts/home-test.mjs.
const HOME_PRICES={small:1,medium:3,large:5};
const HOME_ITEMS=[...WEARABLES,...ROOM_ITEMS];
const homeItem=id=>HOME_ITEMS.find(it=>it.id===id);
function homePrice(id){return HOME_PRICES[homeItem(id)?.tier]}
function migrateHome(storage,balance){
  if(storage.get('migratedHome',false))return balance;
  const refund=Number(storage.get('piggy',0));
  balance+=Number.isFinite(refund)?Math.max(0,Math.min(4,Math.floor(refund))):0;
  storage.set('stars',balance);storage.set('piggy',0);storage.set('migratedHome',true);
  return balance;
}
function homeBuy(state,id){
  const price=homePrice(id);
  if(!price||state.owned.includes(id)||state.stars<price)return false;
  state.stars-=price;state.owned.push(id);return true;
}
function homeWear(state,id){
  const it=WEARABLES.find(it=>it.id===id);
  if(!it||!state.owned.includes(id))return false;
  // 配件不限數量：worn 以 id 記錄（舊存檔的 {slot:id} 在讀取時轉換）
  if(state.worn[id])delete state.worn[id];else state.worn[id]=true;
  return true;
}
function homePlace(state,id,x,y){
  if(!ROOM_ITEMS.some(it=>it.id===id)||!state.owned.includes(id)||!Number.isFinite(x)||!Number.isFinite(y))return false;
  state.room=state.room.filter(it=>it.id!==id);
  state.room.push({id,x:Math.max(0,Math.min(100,x)),y:Math.max(0,Math.min(100,y))});return true;
}
function homeStore(state,id){state.room=state.room.filter(it=>it.id!==id)}
let homeState,houseTab='wardrobe',shopOpener=null,roomWalker=null;
// 房間地板從 64% 開始（見 .room-scene 背景），腳至少要在 74% 才會看起來踩在地板上
const ROOM_FLOOR_MIN=74;
// x is Ruby's horizontal centre; y is her feet, measured from the top.
function roomRubyTarget(x,y,width=26,height=40){
  // Leave room for the rotated waddle and accessories above her head.
  const half=Math.min(49,width*.62+1),top=Math.min(98,Math.max(ROOM_FLOOR_MIN,height*1.18+1));
  return {x:Math.max(half,Math.min(100-half,Number.isFinite(x)?x:25)),
    y:Math.max(top,Math.min(98,Number.isFinite(y)?y:92))};
}
function roomRubyDepth(y){return 10+Math.round(y)}
// 預設時鐘要包成箭頭函式：直接傳 setTimeout 當物件方法呼叫，瀏覽器會報 Illegal invocation
function roomIdle(callback,clock={setTimeout:(fn,ms)=>setTimeout(fn,ms),clearTimeout:id=>clearTimeout(id),random:()=>Math.random()}){
  let timer=null,disposed=false;
  const pause=()=>{if(timer!==null)clock.clearTimeout(timer);timer=null};
  const reset=()=>{pause();if(!disposed)timer=clock.setTimeout(()=>{timer=null;if(!disposed)callback()},4000+clock.random()*3000)};
  return {reset,pause,dispose(){pause();disposed=true}};
}
function stopRoomRuby(){
  // 拖到一半離開房間：手上那件不要飄在別的畫面上
  if(roomWalker){roomWalker.dispose();roomWalker=null;document.querySelectorAll('body>.room-dragging').forEach(e=>e.remove())}
}
function saveHome(){
  stars=homeState.stars;
  for(const key of ['stars','owned','worn','room'])store.set(key,homeState[key]);
  $('#houseStars').textContent=stars;$('#starCount').textContent=stars;
}
function homePriceTag(id){return `<span class="home-price" aria-hidden="true">${art('star').repeat(homePrice(id))}</span>`}
function homePurchase(id,button){
  const pill=$('#houseStars').parentElement;
  if(!homeBuy(homeState,id)){wrong(button);FX.shake(pill,6);say('星星不夠，再去玩遊戲吧');return false}
  // 星星從上面的星星數飛到買的東西
  const to=FX.center(button),from=$('#houseShop').hidden?pill:$('.shop-header .stars')||pill;
  for(let i=0;i<homePrice(id);i++)setTimeout(()=>{if(!$('#house').hidden)FX.fly(art('star'),from,[to.x,to.y],{size:34,ms:380,arc:40,toScale:.6})},i*70);
  saveHome();tone(1250,.08,'triangle');tone(1650,.12,'triangle',.06);buzz(25);
  FX.burst([to.x,to.y],{n:14,size:7,speed:260});FX.ring([to.x,to.y],{r:70});
  if(!reduceMotion)confetti(24);say('買到了！');return true;
}
function homeItemButton(it,shop=false){
  const b=document.createElement('button'),owned=homeState.owned.includes(it.id);
  b.className='home-item';b.dataset.item=it.id;
  // 星星不夠的先變淡（還是可以點，會提醒再去玩）
  if(!owned&&homePrice(it.id)>homeState.stars)b.classList.add('too-dear');
  b.setAttribute('aria-label',it.n+(owned?'，已擁有':`，${homePrice(it.id)}顆星星`));
  b.innerHTML=art(it.id)+(owned?'<span class="owned-mark" aria-hidden="true">✓</span>':homePriceTag(it.id));
  if(!shop){b.setAttribute('aria-pressed',String(!!homeState.worn[it.id]))}
  b.addEventListener('click',()=>{
    if(shop){
      if(homeState.owned.includes(it.id)){sfx.pop();FX.wobble(b.firstElementChild);return}
      if(homePurchase(it.id,b)){renderHouse();closeHomeShop();const target=$(`[data-tray-item="${it.id}"]`);if(target){rubyBounce(target);FX.burst(target,{n:10,size:6,speed:200})}}
    }else{
      if(!owned&&!homePurchase(it.id,b))return;
      const on=homeWear(homeState,it.id)&&homeState.worn[it.id];saveHome();sfx.pop();buzz(15);renderHouse();
      const ruby=$('#wardrobeRuby');rubyBounce(ruby);
      if(on){sfx.sparkle();FX.burst(ruby,{n:16,shape:'heart',colors:['#FF7AA8','#FFD35C','#fff'],size:9,speed:300,g:200})}
    }
  });return b;
}
function renderHouse(){
  stopRoomRuby();
  $('#houseStars').textContent=stars;
  document.querySelectorAll('[data-house-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.houseTab===houseTab)));
  const content=$('#houseContent');content.replaceChildren();
  if(houseTab==='wardrobe'){
    const preview=div('wardrobe-preview'),ruby=rubyFigure('wardrobe-ruby');ruby.id='wardrobeRuby';
    // 點露比身上的配件就直接拿下來（小配件點旁邊一點點也算）
    const wearNear=(x,y)=>{for(const r of [0,7,14])for(let k=0;k<(r?8:1);k++){const id=wearAt(ruby,x+Math.cos(k*Math.PI/4)*r,y+Math.sin(k*Math.PI/4)*r);if(id)return id}return null};
    ruby.addEventListener('click',e=>{const id=wearNear(e.clientX,e.clientY);if(!id){sfx.pop();FX.squash(ruby);FX.burst([e.clientX,e.clientY],{n:6,shape:'heart',colors:['#FF7AA8','#FF9EC0'],size:8,speed:160,g:80});return}homeWear(homeState,id);saveHome();sfx.pop();renderHouse();rubyBounce($('#wardrobeRuby'))});preview.append(ruby);content.append(preview);
    const grid=div('wardrobe-grid');WEARABLES.forEach(it=>grid.append(homeItemButton(it)));content.append(grid);
    // 換裝會整個重畫：圖同步解碼才不會閃一下
    content.querySelectorAll('img').forEach(i=>{i.decoding='sync'});
  }else if(houseTab==='room'){renderRoom(content);content.querySelectorAll('img').forEach(i=>{i.decoding='sync'})}
  else{
    const album=div('album');album.setAttribute('aria-label','貼紙簿');
    const stickers=store.get('stickers',[]);
    if(!stickers.length)album.innerHTML=art('sticker_album','empty-album');
    stickers.slice().reverse().forEach(st=>{
      const id=EMOJI_IDS[st.e];
      if(id)album.insertAdjacentHTML('beforeend',art(id,st.big?'big':''));
      else {const e=document.createElement('span');e.className='emoji'+(st.big?' big':'');e.textContent=st.e;album.append(e)}
    });
    // 摸摸貼紙：跳一下、唱一個音
    album.addEventListener('click',e=>{
      const i=[...album.children].findIndex(c=>{const r=c.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom}),el=album.children[i];
      if(!el||!stickers.length)return;
      sfx.note(i%10);buzz(10);FX.pop(el,1.35,420);FX.burst(el,{n:6,size:6,speed:170});
    });
    content.append(album);
  }
}
function renderRoom(content){
  const scene=div('room-scene');scene.id='roomScene';scene.setAttribute('aria-label','露比的房間');
  const ruby=rubyFigure('room-ruby');scene.append(ruby);
  const hasFurniture=ROOM_ITEMS.some(it=>homeState.owned.includes(it.id));
  // 還沒有家具時商店按鈕會晃，引導去買
  const cart=document.createElement('button');cart.className='icon-btn room-cart'+(hasFurniture?'':' wiggle');cart.setAttribute('aria-label','商店');cart.innerHTML=art('cart');cart.onclick=openHomeShop;scene.append(cart);
  const tray=div('room-tray');tray.id='roomTray';tray.setAttribute('aria-label','收納盒，把家具拖進房間');
  // 空的收納盒畫幾個虛線格子，一看就知道是放東西的地方
  tray.innerHTML='<i class="tray-slots" aria-hidden="true"></i>';
  ROOM_ITEMS.filter(it=>homeState.owned.includes(it.id)).forEach(it=>{
    const placement=homeState.room.find(p=>p.id===it.id),b=document.createElement('button');
    b.className='room-object tier-'+it.tier;b.dataset.id=it.id;b.setAttribute('aria-label',it.n+'，拖曳移動');b.innerHTML=art(it.id);
    if(placement){positionRoomObject(b,placement);scene.append(b)}
    else {b.dataset.trayItem=it.id;tray.append(b)}
    roomDraggable(b,it.id,scene,tray);
  });
  content.append(scene,tray);
  // 收納盒裡有家具就示範一次「拖進房間」
  setTimeout(()=>{const first=tray.querySelector('.room-object');if(first&&first.isConnected&&scene.isConnected&&!$('#house').hidden&&$('#houseShop').hidden&&!$('body>.room-object'))hintDrag(first,scene)},1200);
  roomWalker=walkRoomRuby(scene,ruby,content);
}
// 找出手指點到的是哪件配件：「穿在身上」的圖層蓋住整隻露比，所以要看該點的圖片是不是透明的
const wearHitCache=new Map();
function wearAt(figure,x,y){
  const layers=[...figure.querySelectorAll('[data-wear]')].reverse();
  for(const l of layers){
    const img=l.querySelector('img'),r=l.getBoundingClientRect();
    if(x<r.left||x>r.right||y<r.top||y>r.bottom)continue;
    if(!l.classList.contains('ruby-wear-fit')||!img||!img.naturalWidth)return l.dataset.wear;
    let c=wearHitCache.get(img.src);
    if(!c){c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;c.getContext('2d').drawImage(img,0,0);wearHitCache.set(img.src,c)}
    const px=Math.floor((x-r.left)/r.width*c.width),py=Math.floor((y-r.top)/r.height*c.height);
    try{if(c.getContext('2d').getImageData(px,py,1,1).data[3]>40)return l.dataset.wear}catch(_){return l.dataset.wear}
  }
  return null;
}
function walkRoomRuby(scene,ruby,content){
  // The outer figure moves/faces; the inner figure animates all worn layers together.
  const step=div('ruby-figure room-ruby-step');step.append(...ruby.childNodes);ruby.append(step);
  ruby.setAttribute('role','button');ruby.setAttribute('aria-label','和露比打招呼');ruby.tabIndex=0;
  const events=new AbortController(),on=(el,type,fn,options={})=>el.addEventListener(type,fn,{...options,signal:events.signal});
  const saved=store.get('rubyPos',null);
  let pos={x:Number.isFinite(saved?.x)?saved.x:25,y:Number.isFinite(saved?.y)?saved.y:92},size,frame=0,cheerTimer=0,gesture=null,disposed=false;
  const held=new Set();
  const bounds=()=>roomRubyTarget(pos?.x,pos?.y,size.w,size.h);
  const paint=()=>{ruby.style.left=pos.x+'%';ruby.style.bottom=(100-pos.y)+'%';ruby.style.zIndex=roomRubyDepth(pos.y)};
  const save=()=>store.set('rubyPos',{x:pos.x,y:pos.y});
  // 走路分解圖（walk_1～walk_4）：走路時像 GIF 一樣輪流切換，停下來換回站姿
  const WALK=typeof ASSETS==='undefined'?[]:['walk_1','walk_2','walk_3','walk_4'].map(id=>ASSETS[id]&&ASSETS[id].img).filter(Boolean);
  let walkFrame=-1;
  const showWalkFrame=i=>{const img=step.querySelector('img.ruby-base');if(!img||i===walkFrame)return;walkFrame=i;img.src=i<0?ASSETS.ruby.img:WALK[i]};
  const stop=()=>{cancelAnimationFrame(frame);frame=0;ruby.classList.remove('room-walking');step.style.transform='';if(WALK.length)showWalkFrame(-1);save()};
  const clearCheer=()=>{clearTimeout(cheerTimer);cheerTimer=0;step.querySelector('.ruby-base').replaceWith(htmlRuby('ruby'));ruby.classList.remove('room-happy')};
  function htmlRuby(id){const box=div('');box.innerHTML=art(id,'ruby-base');return box.firstElementChild}
  const happy=(cheer=false)=>{
    clearCheer();
    if(cheer){
      // 先把歡呼圖解碼好再換，避免換圖時閃一下空白
      const next=htmlRuby('ruby_cheer');sfx.pop();
      (next.decode?next.decode():Promise.resolve()).catch(()=>{}).then(()=>{if(!disposed&&cheerTimer)step.querySelector('.ruby-base').replaceWith(next)});
    }
    ruby.classList.add('room-happy');cheerTimer=setTimeout(clearCheer,cheer?800:400);
  };
  const walk=(x,y)=>{
    stop();clearCheer();
    const from={...pos},to=roomRubyTarget(x,y,size.w,size.h);
    // 露比的原圖是朝畫面左邊：往左走維持原圖，往右走才左右翻面
    ruby.style.setProperty('--room-facing',to.x<from.x?1:-1);
    const duration=Math.max(400,Math.hypot(to.x-from.x,(to.y-from.y)*size.ratio)/22*1000);
    ruby.classList.add('room-walking');let start=null;
    const tick=now=>{
      if(disposed)return;
      if(start===null)start=now;
      const t=Math.min(1,(now-start)/duration);
      pos={x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t};paint();
      const s=Math.sin((now-start)/175*Math.PI);
      if(WALK.length){showWalkFrame(Math.floor((now-start)/140)%WALK.length);step.style.transform=`translateY(${(-Math.abs(s)*3).toFixed(2)}%)`}
      else step.style.transform=`rotate(${(s*6).toFixed(2)}deg) translateY(${(-Math.abs(s)*6).toFixed(2)}%)`;
      if(t<1)frame=requestAnimationFrame(tick);
      else {stop();happy()}
    };frame=requestAnimationFrame(tick);
  };
  const idle=roomIdle(()=>{
    if(held.size||document.hidden||!$('#houseShop').hidden){idle.reset();return}
    walk(Math.random()*100,ROOM_FLOOR_MIN+Math.random()*(98-ROOM_FLOOR_MIN));idle.reset();
  });
  const resize=()=>{
    stop();const w=scene.clientWidth,h=scene.clientHeight;
    // 家具大小以露比為基準（見 ROOM_ITEMS 的 k）
    scene.style.setProperty('--ruby-w',ruby.offsetWidth+'px');
    size={w:ruby.offsetWidth/w*100,h:ruby.offsetHeight/h*100,ratio:h/w};
    pos=bounds();paint();save();
  };
  // ResizeObserver also covers changes in room height without a window resize.
  const observer=new ResizeObserver(resize);resize();observer.observe(scene);
  on(content,'pointerdown',e=>{held.add(e.pointerId);idle.pause();stop()},{capture:true});
  const release=e=>{if(held.delete(e.pointerId)&&!held.size)idle.reset()};
  on(window,'pointerup',release,{capture:true});on(window,'pointercancel',release,{capture:true});
  on(scene,'pointerdown',e=>{
    if(e.button!==0||e.isPrimary===false||gesture||e.target.closest('.room-object,.room-cart'))return;
    e.preventDefault();gesture={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,ruby:!!e.target.closest('.room-ruby')};
    try{scene.setPointerCapture(e.pointerId)}catch(_){}
  });
  on(scene,'pointermove',e=>{if(gesture?.id===e.pointerId&&Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>=8)gesture.moved=true});
  on(scene,'pointerup',e=>{
    if(gesture?.id!==e.pointerId)return;
    const tap=gesture;gesture=null;
    if(tap.moved||Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>=8)return;
    if(tap.ruby){stop();happy(true)}
    else {const r=scene.getBoundingClientRect();walk((e.clientX-r.left-scene.clientLeft)/scene.clientWidth*100,(e.clientY-r.top-scene.clientTop)/scene.clientHeight*100)}
  });
  const cancel=()=>{gesture=null};on(scene,'pointercancel',cancel);on(scene,'lostpointercapture',cancel);
  on(ruby,'keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();idle.reset();stop();happy(true)}});
  on(document,'visibilitychange',()=>{
    stop();clearCheer();held.clear();gesture=null;
    if(document.hidden)idle.pause();else idle.reset();
  });
  idle.reset();
  return {dispose(){disposed=true;stop();clearCheer();idle.dispose();observer.disconnect();events.abort()}};
}
// Coordinates are percentages of the scene. Visual clamps keep whole targets reachable after resize.
function positionRoomObject(b,p){
  const it=ROOM_ITEMS.find(it=>it.id===b.dataset.id);if(it&&it.k)b.style.setProperty('--k',it.k);
  b.classList.add('in-room');b.style.left=`clamp(var(--half), ${p.x}%, calc(100% - var(--half)))`;
  b.style.top=`clamp(var(--half), ${p.y}%, calc(100% - var(--half)))`;
  // 越下面的東西越靠前（露比站在 y≈80）；地毯永遠貼地在最底層
  b.style.zIndex=b.dataset.id==="room_rug"?2:10+Math.round(p.y);
}
function roomDraggable(b,id,scene,tray){
  b.addEventListener('pointerdown',e=>{
    // 已經有一隻手指拖著它：第二隻手指不算
    if(e.button!==0||b.classList.contains('room-dragging'))return;e.preventDefault();sfx.pop();buzz(12);stopHints();
    const pid=e.pointerId,rect=b.getBoundingClientRect(),sx=e.clientX,sy=e.clientY,wasInRoom=b.classList.contains('in-room');
    b.classList.add('room-dragging');
    // 拖曳時移到最上層，才不會被下方的收納盒蓋住
    document.body.append(b);try{b.setPointerCapture(e.pointerId)}catch(_){}
    // 拖曳中就顯示家具在房間裡的實際大小（以露比為基準），中心對準原本的位置
    const it=ROOM_ITEMS.find(it=>it.id===id),rubyW=parseFloat(scene.style.getPropertyValue('--ruby-w'))||100,S=Math.round(rubyW*(it&&it.k||1));
    const cx=rect.left+rect.width/2,cy=rect.top+rect.height/2;
    b.style.position='fixed';b.style.transform='none';b.style.width=b.style.height=S+'px';b.style.fontSize=Math.round(S*.85)+'px';
    const move=ev=>{if(ev.pointerId!==pid)return;b.style.left=cx-S/2+ev.clientX-sx+'px';b.style.top=cy-S/2+ev.clientY-sy+'px'};move(e);
    const finish=ev=>{
      if(ev.pointerId!==undefined&&ev.pointerId!==pid)return;
      b.removeEventListener('pointermove',move);b.removeEventListener('pointerup',finish);b.removeEventListener('pointercancel',finish);b.removeEventListener('lostpointercapture',cancel);
      b.remove();
      // 拖到一半就離開房間（返回手勢）：放回原位，不動存檔
      if(!scene.isConnected||$('#house').hidden||houseTab!=='room')return;
      // 收納盒裡手抖一下也算點
      const moved=Math.hypot(ev.clientX-sx,ev.clientY-sy),tb=tray.getBoundingClientRect();
      const tap=ev.type!=='pointercancel'&&(moved<8||(!wasInRoom&&moved<26&&ev.clientX>=tb.left&&ev.clientX<=tb.right&&ev.clientY>=tb.top));
      if(tap&&wasInRoom){homeStore(homeState,id);saveHome();sfx.pop();renderHouse();return}
      // 收納盒裡點一下就自己跳進房間（不用會拖）：吊飾、窗簾在牆上，其他在地板
      if(tap){
        const wall=['curtains','star_mobile'].includes(id);
        homePlace(homeState,id,20+Math.random()*55,wall?24:72+Math.random()*16);saveHome();sfx.snap();renderHouse();
        const placed=$(`#roomScene [data-id="${id}"]`);if(placed){FX.squash(placed);FX.burst(placed,{n:10,size:6,speed:200})}
        return;
      }
      if(ev.type!=='pointercancel'){
        const r=scene.getBoundingClientRect(),t=tray.getBoundingClientRect();
        if(ev.clientX>=t.left&&ev.clientX<=t.right&&ev.clientY>=t.top&&ev.clientY<=t.bottom)homeStore(homeState,id);
        else if(ev.clientX>=r.left&&ev.clientX<=r.right&&ev.clientY>=r.top&&ev.clientY<=r.bottom){
          const x=cx+ev.clientX-sx,y=cy+ev.clientY-sy;
          homePlace(homeState,id,(x-r.left)/r.width*100,(y-r.top)/r.height*100);
        }
        saveHome();sfx.pop();
      }
      renderHouse();
      const placed=$(`#roomScene [data-id="${id}"]`);if(placed&&ev.type==='pointerup'){FX.squash(placed);sfx.thud()}
    };
    const cancel=()=>finish({type:'pointercancel'});
    b.addEventListener('pointermove',move);b.addEventListener('pointerup',finish);b.addEventListener('pointercancel',finish);b.addEventListener('lostpointercapture',cancel);
  });
}
function openHomeShop(){
  sfx.pop();shopOpener=$('.room-cart');
  const sheet=$('#houseShop');sheet.replaceChildren();sheet.hidden=false;
  stopHints();
  const header=div('shop-header'),close=document.createElement('button');close.className='icon-btn shop-close';close.setAttribute('aria-label','關閉商店');close.onclick=()=>{sfx.pop();closeHomeShop()};
  // 星星數跟著顯示，小孩才知道還買得起什麼
  header.innerHTML=`<span class="shop-cart">${art('cart')}</span><span class="stars">${art('star')} <b>${stars}</b></span>`;header.append(close);sheet.append(header);
  const grid=div('house-shop-grid');ROOM_ITEMS.forEach(it=>grid.append(homeItemButton(it,true)));sheet.append(grid);
  $('#houseContent').inert=true;$('.house-tabs').inert=true;$('#house .bar').inert=true;close.focus();
}
function closeHomeShop(){
  if($('#houseShop').hidden)return;
  $('#houseShop').hidden=true;$('#houseContent').inert=false;$('.house-tabs').inert=false;$('#house .bar').inert=false;
  if(!shopOpener?.isConnected)shopOpener=$('.room-cart');shopOpener?.focus();
}
function initRubyHome(){
  stars=migrateHome(store,stars);
  const owned=store.get('owned',[]),worn=store.get('worn',{}),room=store.get('room',[]);
  homeState={stars,owned:Array.isArray(owned)?[...new Set(owned.filter(id=>homeItem(id)))]:[],worn:{},room:[]};
  WEARABLES.forEach(it=>{if(worn&&(worn[it.id]===true||worn[it.slot]===it.id)&&homeState.owned.includes(it.id))homeState.worn[it.id]=true});
  if(Array.isArray(room))room.forEach(p=>{if(p)homePlace(homeState,p.id,p.x,p.y)});
  const icons={wardrobe:'pink_bow',room:'room_bed',stickers:'rainbow'},labels={wardrobe:'衣櫃',room:'房間',stickers:'貼紙'};
  document.querySelectorAll('[data-house-tab]').forEach(b=>{
    // 貼紙簿是舊版留下的：現在不再發貼紙，只有舊存檔裡有貼紙才顯示
    if(b.dataset.houseTab==='stickers')b.hidden=!store.get('stickers',[]).length;
    b.innerHTML=art(icons[b.dataset.houseTab]);b.onclick=()=>{
      sfx.pop();houseTab=b.dataset.houseTab;renderHouse();
      if(houseTab==='room')say(ROOM_ITEMS.some(it=>homeState.owned.includes(it.id))?'把家具拖進房間':'去商店買家具吧');
    };
  });
  const open=()=>{homeState.stars=stars;sfx.pop();show('house');renderHouse()};
  $('#houseBtn').onclick=open;$('#starsBtn').onclick=open;
  // 摸摸首頁的露比：開心跳一下、冒愛心，音一次比一次高
  let pets=0;
  $('#homeRuby').onclick=()=>{
    const b=$('#homeRuby');sfx.note(pets++%8+2);buzz(12);FX.burst(b,{n:9,shape:'heart',colors:['#FF7AA8','#FF9EC0','#fff'],size:8,speed:200,g:120});
    if(!homeRubySleeping&&b.firstElementChild&&!b.querySelector('.home-ruby-cheer')){
      b.innerHTML=art('ruby_cheer','home-ruby-cheer');
      setTimeout(()=>{if(b.querySelector('.home-ruby-cheer'))paintHomeRuby()},900);
    }
    rubyBounce(b.firstElementChild);
  };
  $('#houseShop').addEventListener('keydown',e=>{
    if(e.key==='Escape'){closeHomeShop();return}
    if(e.key==='Tab'){
      const buttons=[...$('#houseShop').querySelectorAll('button')],first=buttons[0],last=buttons.at(-1);
      if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
      else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
    }
  });
  paintHomeRuby();$('#starCount').textContent=stars;
}
