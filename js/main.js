renderStaticArt();

/* ---------- 流程 ---------- */
const stage=$('#stage');
let current=null,round=0,gen=0,relayout=null;
function show(id){if(id!=='house')stopRoomRuby();['home','game','house'].forEach(x=>$('#'+x).hidden=x!==id);resetHomeRubyIdle();if(typeof deviceScreen==='function')deviceScreen(id)}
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
  stopHints();gen++;FX.sweep();renderProgress();stage.innerHTML='';
  const g=gen,info=gameInfo(current);
  if(round>0&&info?.every)say(info.say);
  relayout=GAMES[current](stage,round+diff*2,()=>{if(g===gen)roundDone()});
  relayout();
}
function roundDone(){
  stopHints();
  const g=gen;
  stars++;store.set('stars',stars);round++;renderProgress(true);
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
  stopHints();gen++;current=name;round=0;
  const info=gameInfo(name);
  if(!inParty)remember(name);
  $('#game').dataset.bg=info?.bg||info?.cat||'';
  show('game');
  if(info?.say)say(info.say);
  const g=gen;requestAnimationFrame(()=>{if(g===gen)nextRound()});
}
var reloadOnHome=false; // 有新版待套用時，回首頁就重新整理
function goHome(){stopHints();gen++;FX.sweep();endParty();hideEnd();hushVoice();current=null;relayout=null;$('#cheer').hidden=true;stage.innerHTML='';$('#starCount').textContent=stars;buildLobby();show('home');paintHomeRuby();if(reloadOnHome)location.reload()}

document.querySelectorAll('.home-btn').forEach(b=>b.addEventListener('click',goHome));
$('#retryBtn').addEventListener('click',()=>{if(!current||!$('#cheer').hidden)return;sfx.whoosh();nextRound()});
$('#partyBtn').addEventListener('click',()=>{sfx.fanfare();startParty()});
buildLobby();
const soundBtn=$('#soundBtn');
const musicBtn=$('#musicBtn');
function paintSound(){soundBtn.innerHTML=art(soundOn?'soundon':'soundoff');soundBtn.setAttribute('aria-pressed',String(soundOn))}
function paintMusic(){musicBtn.innerHTML=art(bgmEnabled?'music':'music_off');musicBtn.setAttribute('aria-pressed',String(bgmEnabled))}
soundBtn.addEventListener('click',()=>{
  soundOn=!soundOn;store.set('sound',soundOn);paintSound();
  if(soundOn)bgmStart();else{cancelSpeech();bgmStop()}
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

// Waiting workers activate after the old app closes; never reload a running game.
// 本機開發（localhost）不啟用離線快取，避免測試時拿到舊檔案
if(location.protocol.startsWith('http')&&location.hostname!=='localhost'&&'serviceWorker' in navigator){
  // 更新策略：有新版時，只要停在首頁就立刻換成新版並重新整理；玩到一半不打斷，回首頁時再換
  let swReload=false;
  const onHome=()=>!$('#home').hidden;
  const activateWaiting=reg=>{if(reg.waiting&&onHome())reg.waiting.postMessage('skipWaiting')};
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(swReload)return;swReload=true;if(onHome())location.reload();else reloadOnHome=true});
  addEventListener('load',()=>{
    navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(reg=>{
      activateWaiting(reg);
      reg.addEventListener('updatefound',()=>{const w=reg.installing;w&&w.addEventListener('statechange',()=>{if(w.state==='installed'&&navigator.serviceWorker.controller)activateWaiting(reg)})});
      document.addEventListener('visibilitychange',()=>{if(!document.hidden)reg.update().catch(()=>{})});
      setInterval(()=>activateWaiting(reg),5000);
    }).catch(error=>console.warn('Offline setup failed:',error));
  },{once:true});
}
// 預先載入露比的表情圖，換表情時不會閃一下
addEventListener('load',()=>['ruby_cheer','ruby_comfort','ruby_eat','ruby_sleep','walk_1','walk_2','walk_3','walk_4'].forEach(id=>{const src=ASSETS[id]&&ASSETS[id].img;if(src)new Image().src=src}),{once:true});
// 其他圖在背景一張一張先載好（離線快取也會存起來），第一次進遊戲才不會空白一下
addEventListener('load',()=>{
  const queue=Object.values(ASSETS).map(a=>a.img).filter(Boolean);
  const next=()=>{const src=queue.shift();if(!src)return;const im=new Image();im.onload=im.onerror=()=>setTimeout(next,30);im.src=src};
  setTimeout(next,1500);
},{once:true});
if(navigator.standalone)document.documentElement.classList.add('standalone');
