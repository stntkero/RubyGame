/* 讓網頁在 Android／iPhone 上像 App：擋掉縮放、長按選單、誤觸返回，玩的時候螢幕不會變暗 */
(()=>{
  const stop=e=>{if(e.cancelable)e.preventDefault()};
  // iOS 兩指縮放、長按圖片選單、拖出圖片
  ['gesturestart','gesturechange','gestureend','contextmenu','dragstart','selectstart'].forEach(t=>document.addEventListener(t,stop,{passive:false}));
  // 小孩常常整隻手放上去：兩指以上不要縮放或捲動頁面
  document.addEventListener('touchmove',e=>{if(e.touches.length>1)stop(e)},{passive:false});
  // iPhone：第一根手指在滑的時候，touchmove 已經擋不住了，所以第二根手指一放上去就先擋
  document.addEventListener('touchstart',e=>{if(e.touches.length>1)stop(e)},{passive:false});
  // 萬一還是被放大了（iPhone 不一定聽話）：手指都放開後自己縮回來，不用大人來救
  const vv=window.visualViewport,meta=document.querySelector('meta[name=viewport]');
  if(!vv||!meta)return;
  const normal=meta.getAttribute('content');
  let fingers=0,timer=0,tries=0; // 縮不回來（例如系統的放大鏡）就試 3 次後放棄，等下次再碰
  const zoomed=()=>vv.scale>1.02;
  const unzoom=()=>{
    timer=0;
    if(fingers||!zoomed()||tries>=3)return;
    tries++;
    meta.setAttribute('content',normal+', minimum-scale=1, maximum-scale=1');
    setTimeout(()=>{meta.setAttribute('content',normal);if(zoomed())later()},300);
  };
  const later=()=>{clearTimeout(timer);timer=setTimeout(unzoom,400)};
  const count=e=>{fingers=e.touches.length;if(e.type==='touchstart')tries=0;if(!fingers&&zoomed())later()};
  ['touchstart','touchend','touchcancel'].forEach(t=>document.addEventListener(t,count,{capture:true,passive:true}));
  vv.addEventListener('resize',()=>{if(zoomed())later()});
})();

/* 小孩的手指：一隻手壓著螢幕、兩隻手指一起按，手機都不會送出 click，這裡幫忙補按一次（只管外殼的按鈕，不管遊戲裡的）。
   大廳還在滑動時按下去只是「停住」，不會開遊戲 */
(()=>{
  const downs=new Map(),SLOP=14,WAIT=90;
  let scrolledAt=-1e9,eatUntil=0;
  const shellButton=e=>{const b=e.target instanceof Element&&e.target.closest('button');return b&&!b.closest('#stage')&&!b.matches('.room-object')?b:null};
  document.addEventListener('scroll',()=>{scrolledAt=performance.now()},{capture:true,passive:true});
  document.addEventListener('pointerdown',e=>{
    eatUntil=0;
    const b=shellButton(e);if(!b||e.pointerType==='mouse')return;
    const now=performance.now();
    downs.set(e.pointerId,{b,x:e.clientX,y:e.clientY,at:now,rolling:now-scrolledAt<120&&!!b.closest('#menu')});
  },{capture:true,passive:true});
  document.addEventListener('pointermove',e=>{
    const d=downs.get(e.pointerId);
    if(d&&Math.hypot(e.clientX-d.x,e.clientY-d.y)>SLOP)downs.delete(e.pointerId);
  },{capture:true,passive:true});
  document.addEventListener('pointercancel',e=>downs.delete(e.pointerId),{capture:true,passive:true});
  let last=null;
  document.addEventListener('pointerup',e=>{
    const d=last=downs.get(e.pointerId)||null;downs.delete(e.pointerId);
    if(!d||d.rolling||scrolledAt>d.at)return;
    setTimeout(()=>{
      if(d.clicked||document.elementFromPoint(e.clientX,e.clientY)?.closest('button')!==d.b||d.b.closest('[inert]'))return;
      eatUntil=performance.now()+400;d.b.click();
    },WAIT);
  },{capture:true,passive:true});
  document.addEventListener('click',e=>{
    if(!e.isTrusted)return;
    // 已經補按過，或只是要停住滑動：這一下不算
    if(performance.now()<eatUntil||(last?.rolling&&last.b.contains(e.target))){eatUntil=0;e.preventDefault();e.stopPropagation();return}
    if(last&&last.b.contains(e.target))last.clicked=true;
    last=null;
  },true);
})();

// 返回手勢／返回鍵：在遊戲或露比的家裡按返回＝回首頁，不會直接跳出 App；商店開著時先關商店
function trapBack(){
  try{if(!history.state?.inside)history.pushState({inside:true},'')}catch(e){}
}
// 首頁也墊一層：小孩連滑兩次返回，第二次只會停在首頁，不會直接跳出 App（要有手指碰過才有效，所以放在 click）
document.addEventListener('click',()=>{try{if(!history.state)history.pushState({home:true},'')}catch(e){}},{capture:true,passive:true});
addEventListener('popstate',()=>{
  if(!$('#home').hidden)return;
  if(!$('#houseShop').hidden){closeHomeShop();trapBack();return}
  if(albumOpen()){closeAlbum();trapBack();return}
  goHome();
});

// 玩的時候螢幕不要自己變暗
let wakeLock=null;
async function keepAwake(on){
  try{
    if(!on){const l=wakeLock;wakeLock=null;await l?.release();return}
    if(wakeLock||document.hidden||!navigator.wakeLock)return;
    const l=await navigator.wakeLock.request('screen');
    if(!$('#home').hidden){l.release();return} // 等的時候已經回首頁
    wakeLock=l;l.addEventListener('release',()=>{wakeLock=null});
  }catch(e){wakeLock=null}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&$('#home').hidden)keepAwake(true)});

// 換畫面時由 show() 呼叫
function deviceScreen(id){
  const inside=id!=='home';
  if(inside)trapBack();
  keepAwake(inside);
}
