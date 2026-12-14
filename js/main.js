renderStaticArt();

/* ---------- 流程 ---------- */
const stage=$('#stage');
let current=null,round=0,gen=0,relayout=null,won=false;
function show(id){if(id!=='house')stopRoomRuby();if(id!=='home')lobbyLeave();['home','game','house'].forEach(x=>$('#'+x).hidden=x!==id);resetHomeRubyIdle();if(typeof deviceScreen==='function')deviceScreen(id)}
// 進度用星星表示：過一關亮一顆，也就是真的賺到一顆可以去露比的家用的星星；派對模式改成五款遊戲的圖
function renderProgress(earned=false){
  const p=$('#progress');p.innerHTML='';
  if(party){
    party.list.forEach((id,i)=>{
      const d=document.createElement('i');d.className='party-dot'+(i<party.i||(earned&&i===party.i)?' on':i===party.i?' now':'');
      d.innerHTML=art(gameInfo(id).icon);p.append(d);
    });
    return;
  }
  const lit=earned&&round%5===0?5:round%5;
  for(let i=0;i<5;i++){
    const d=document.createElement('i');d.innerHTML=art('star');
    if(i<lit)d.className='on'+(earned&&i===lit-1?' new':'');
    p.append(d);
  }
}
function nextRound(){
  stopHints();gen++;won=false;relayout=null;FX.sweep();renderProgress();stage.innerHTML='';
  const g=gen,info=gameInfo(current);
  if(round>0&&info?.every)say(info.say);
  relayout=GAMES[current](stage,gameLevel(round,diff),()=>{if(g===gen)roundDone()});
  relayout();
  // 只淡入（不能縮放或移動：遊戲一開始就要量位置）
  if(!reduceMotion)stage.animate?.([{opacity:0},{opacity:1}],240);
}
function roundDone(){
  stopHints();
  const g=gen;won=true;
  stars++;store.set('stars',stars);round++;renderProgress(true);flyProgress();
  const big=!party&&round%5===0;
  setTimeout(()=>{
    if(g!==gen)return;
    sfx.win();say(pick(PRAISE,1)[0]);
    cheer(big);
    setTimeout(()=>{
      if(g!==gen)return;$('#cheer').hidden=true;
      if(party)partyNext();else if(big)showEnd();else nextRound();
    },big?2200:1500);
  },500);
}
function cheer(big){
  const el=$('#cheerEmoji');el.innerHTML=art('ruby_cheer')+(big?art('trophy','cheer-trophy'):'');
  $('#cheer').hidden=false;el.style.animation='none';void el.offsetWidth;el.style.animation='';
  if(!reduceMotion)confetti(big?160:70);
}
function startGame(name,inParty=false){
  stopHints();gen++;current=name;round=0;relayout=null;sayMutedUntil=0;
  const info=gameInfo(name);
  if(!inParty){remember(name);endParty()}
  $('#game').dataset.bg=info?.bg||info?.cat||'';
  show('game');
  if(info?.say)say(info.say);
  const g=gen;requestAnimationFrame(()=>{if(g===gen)nextRound()});
}
var reloadOnHome=false; // 有新版待套用時，回首頁就重新整理
function goHome(){
  stopHints();gen++;FX.sweep();endParty();hideEnd();endLaunch();closeHomeShop();gachaReset();hushVoice();hidePeek();
  current=null;relayout=null;$('#cheer').hidden=true;stage.innerHTML='';
  buildLobby();show('home');paintHomeRuby();lobbyEnter();
  if(reloadOnHome)location.reload();
}
// 露比安慰的小臉不要留到下一個畫面
function hidePeek(){if(comfortPeek)comfortPeek.hidden=true}

document.querySelectorAll('.home-btn').forEach(b=>b.addEventListener('click',goHome));
// 已經過關（歡呼、獎勵、派對卡片）時不能重來，不然會跳過獎勵或卡在同一款
$('#retryBtn').addEventListener('click',()=>{if(!current||won||!$('#endPanel').hidden||!$('#partyCard').hidden)return;sfx.whoosh();nextRound()});
$('#partyBtn').addEventListener('click',()=>launch($('#partyBtn'),{c:'#FF9EC0',icon:'party_gift'},()=>{sfx.fanfare();startParty()}));
buildLobby();
const soundBtn=$('#soundBtn');
const musicBtn=$('#musicBtn');
function paintSound(){soundBtn.innerHTML=art(soundOn?'soundon':'soundoff');soundBtn.setAttribute('aria-pressed',String(soundOn))}
function paintMusic(){musicBtn.innerHTML=art(bgmEnabled?'music':'music_off');musicBtn.setAttribute('aria-pressed',String(bgmEnabled))}
soundBtn.addEventListener('click',()=>{
  soundOn=!soundOn;store.set('sound',soundOn);paintSound();
  // 重新打開聲音時整個換新的：萬一手機怪怪的沒聲音，關掉再打開就會好
  if(soundOn){try{replaceAudio()}catch(e){}bgmStart()}else{cancelSpeech();bgmStop()}
  sfx.pop();
});
musicBtn.addEventListener('click',()=>{bgmSetEnabled(!bgmEnabled);paintMusic()});
addEventListener('resize',()=>relayout&&relayout());
$('#starCount').textContent=stars;paintSound();paintMusic();
const diffBtns=document.querySelectorAll('.diff button');
function paintDiff(){diffBtns.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.diff===diff)))}
diffBtns.forEach(b=>b.addEventListener('click',()=>{diff=+b.dataset.diff;store.set('diff',diff);paintDiff();sfx.pop()}));
paintDiff();
initRubyHome();
resetHomeRubyIdle();

/* ---------- 離線包：閒下來時一小批一小批把圖、配音、字型存好（斷網也有圖有聲） ---------- */
const idleTime=()=>new Promise(ok=>window.requestIdleCallback?requestIdleCallback(ok,{timeout:4000}):setTimeout(ok,400));
// 省流量模式或很慢的網路不預先下載
const thrifty=()=>{const n=navigator.connection;return !!n&&(n.saveData||/2g/.test(n.effectiveType||''))};
// 字型樣式表在別的網站，瀏覽器不說用了哪些檔：自己讀一次樣式表，用「已載入的字元範圍」對出來
async function fontFiles(){
  const link=document.querySelector('link[href*="fonts.googleapis.com/css"]');if(!link)return [];
  const norm=range=>range.toUpperCase().replace(/\s/g,'').replace(/(U\+|-)0+(?=[\dA-F])/g,'$1'),list=[link.href];
  try{
    const used=new Set([...document.fonts].filter(f=>f.status==='loaded').map(f=>norm(f.unicodeRange)));
    const css=await(await fetch(link.href)).text();
    for(const [,block] of css.matchAll(/@font-face\s*{([^}]*)}/g)){
      const url=/url\(["']?([^"')]+)/.exec(block),range=/unicode-range:([^;}]+)/.exec(block);
      if(url&&(!range||used.has(norm(range[1]))))list.push(url[1]);
    }
  }catch(e){}
  return list;
}
async function offlineList(){
  const list=new Set(),add=(url,base=document.baseURI)=>{if(url)list.add(new URL(url,base).href)};
  // 順序：這次畫面用過的 → 背景圖 → 其他圖 → 配音
  performance.getEntriesByType('resource').forEach(e=>{if(/\.(webp|png)$/.test(e.name))add(e.name)});
  (await fontFiles()).forEach(u=>add(u));
  for(const sheet of [...document.styleSheets]){
    if(!sheet.href||new URL(sheet.href).origin!==location.origin)continue;
    await idleTime();
    try{for(const rule of sheet.cssRules)for(const m of rule.cssText.matchAll(/url\(["']?([^"')]+\.(?:webp|png))/g))add(m[1],sheet.href)}catch(e){}
  }
  Object.values(ASSETS).forEach(a=>add(a.img));Object.values(WEAR_FIT).forEach(u=>add(u));
  if(typeof VOICE_FILES!=='undefined')Object.values(VOICE_FILES).forEach(f=>add('assets/voice/'+f+'.mp3'));
  return [...list];
}
// 請 service worker 做事並等它回答；沒有回答就是 null
function askSW(type,urls){
  return new Promise(ok=>{
    const sw=navigator.serviceWorker.controller;if(!sw){ok(null);return}
    const ch=new MessageChannel(),timer=setTimeout(()=>ok(null),60000);
    ch.port1.onmessage=e=>{clearTimeout(timer);ch.port1.close();ok(e.data)};
    sw.postMessage({type,urls},[ch.port2]);
  });
}
let filling=false;
async function fillOffline(){
  if(filling||!navigator.serviceWorker?.controller||thrifty()||document.hidden)return;
  filling=true;
  try{
    const left=await askSW('missing',await offlineList());
    // 連續兩批都存不進去（斷線、空間滿）就先停，之後再試
    for(let fails=0;left?.length&&fails<2&&!document.hidden&&!thrifty();){
      await idleTime();
      const saved=await askSW('fill',left.splice(0,8));
      fails=saved?0:fails+1;
    }
  }catch(e){}
  filling=false;
}

// Waiting workers activate after the old app closes; never reload a running game.
// 本機開發（localhost）不啟用離線快取，避免測試時拿到舊檔案
if(location.protocol.startsWith('http')&&location.hostname!=='localhost'&&'serviceWorker' in navigator){
  // 更新策略：有新版時，只要停在首頁就立刻換成新版並重新整理；玩到一半不打斷，回首頁時再換
  let swReload=false,hadSW=!!navigator.serviceWorker.controller,touchedAt=-1e9;
  ['pointerdown','pointerup'].forEach(t=>addEventListener(t,()=>{touchedAt=performance.now()},{capture:true,passive:true}));
  const onHome=()=>!$('#home').hidden;
  // 手指剛碰過先不換，小孩正要點的時候畫面才不會突然重來
  const activateWaiting=reg=>{if(reg.waiting&&onHome()&&performance.now()-touchedAt>2500)reg.waiting.postMessage('skipWaiting')};
  navigator.serviceWorker.addEventListener('controllerchange',()=>{
    // 第一次安裝：這一頁本來就是最新的，不用重新整理，開始存離線包就好
    if(!hadSW){hadSW=true;fillOffline();return}
    if(swReload)return;swReload=true;if(onHome())location.reload();else reloadOnHome=true;
  });
  addEventListener('load',()=>{
    navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(reg=>{
      activateWaiting(reg);
      reg.addEventListener('updatefound',()=>{const w=reg.installing;w&&w.addEventListener('statechange',()=>{if(w.state==='installed'&&navigator.serviceWorker.controller)activateWaiting(reg)})});
      document.addEventListener('visibilitychange',()=>{if(!document.hidden){reg.update().catch(()=>{});fillOffline()}});
      setInterval(()=>activateWaiting(reg),5000);
      setTimeout(fillOffline,2500);
      addEventListener('online',fillOffline);
      // 已加入主畫面的 App：請系統不要自動清掉存好的檔案
      if(navigator.standalone||matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches)navigator.storage?.persist?.().catch(()=>{});
    }).catch(error=>console.warn('Offline setup failed:',error));
  },{once:true});
}else addEventListener('load',async()=>{
  // 沒有離線快取的環境：閒下來時一張一張先載圖，第一次進遊戲才不會空白一下
  for(const a of Object.values(ASSETS)){
    if(thrifty())return;
    await idleTime();
    if(a.img)await new Promise(ok=>{const im=new Image();im.onload=im.onerror=ok;im.src=a.img});
  }
},{once:true});
// 預先載入露比的表情圖，換表情時不會閃一下
addEventListener('load',async()=>{await idleTime();['ruby_cheer','ruby_comfort','ruby_eat','ruby_sleep','walk_1','walk_2','walk_3','walk_4'].forEach(id=>{const src=ASSETS[id]&&ASSETS[id].img;if(src)new Image().src=src})},{once:true});
if(navigator.standalone)document.documentElement.classList.add('standalone');
