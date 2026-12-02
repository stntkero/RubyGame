/* 讓網頁在 Android／iPhone 上像 App：擋掉縮放、長按選單、誤觸返回，玩的時候螢幕不會變暗 */
(()=>{
  const stop=e=>{if(e.cancelable)e.preventDefault()};
  // iOS 兩指縮放、長按圖片選單、拖出圖片
  ['gesturestart','gesturechange','gestureend','contextmenu','dragstart','selectstart'].forEach(t=>document.addEventListener(t,stop,{passive:false}));
  // 小孩常常整隻手放上去：兩指以上不要縮放或捲動頁面
  document.addEventListener('touchmove',e=>{if(e.touches.length>1)stop(e)},{passive:false});
})();

// 返回手勢／返回鍵：在遊戲或露比的家裡按返回＝回首頁，不會直接跳出 App
function trapBack(){
  try{if(!history.state?.inside)history.pushState({inside:true},'')}catch(e){}
}
addEventListener('popstate',()=>{if(!$('#home').hidden)return;goHome()});

// 玩的時候螢幕不要自己變暗
let wakeLock=null;
async function keepAwake(on){
  try{
    if(!on){const l=wakeLock;wakeLock=null;await l?.release();return}
    if(wakeLock||document.hidden||!navigator.wakeLock)return;
    wakeLock=await navigator.wakeLock.request('screen');
    wakeLock.addEventListener('release',()=>{wakeLock=null});
  }catch(e){wakeLock=null}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&$('#home').hidden)keepAwake(true)});

// 換畫面時由 show() 呼叫
function deviceScreen(id){
  const inside=id!=='home';
  if(inside)trapBack();
  keepAwake(inside);
}
