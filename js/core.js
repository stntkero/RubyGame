const $=s=>document.querySelector(s);
const div=(cls)=>{const d=document.createElement('div');d.className=cls;return d};
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const pick=(a,n)=>shuffle(a).slice(0,n);
const store={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},
             set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;

let stars=store.get('stars',0),soundOn=store.get('sound',true),diff=store.get('diff',1);
// 難度只剩 普通1／挑戰2／超級挑戰3；舊存檔的「簡單」0 改成普通
if(![1,2,3].includes(diff)){diff=1;store.set('diff',diff)}

/* ---------- 聲音 ---------- */
let ac,audioBus=null;
function getAudioContext(){
  if(!ac){
    const a=ac=new (window.AudioContext||window.webkitAudioContext)();
    // 來電或切 App 之後恢復：音樂接著放
    a.onstatechange=()=>{if(a===ac&&a.state==='running'&&!audioAway&&typeof bgmStart==='function'&&bgmWanted)bgmStart()};
  }
  return ac;
}
/* iPhone 離開再回來（或鬧鐘、來電之後）聲音常常壞掉：顯示 running，時間卻不走，也沒有聲音，這時只叫 resume() 沒有用。
   所以不看 state，看時間有沒有在走；壞了就先 suspend()、等它停好再 resume()；一直救不回來，才在點擊時整個換新的。
   不要每次回來都換新的：新的在 iPhone 上要「點一下」才准出聲，用拖的不算 */
let audioRan=false;                       // 現在這個真的響過（時間走過）
let audioAway=document.hidden===true;     // 頁面在背景：不出聲，也不叫醒
let audioFrozen=false,clockAt=-1,clockSeen=0; // 時間停住了；上次看到的時間、什麼時候看的
let brokenAt=0,replaceWait=2500;          // 從什麼時候開始救；多久救不回來就換新的（每換一次等兩倍久）
let reopening=0,reopenId=0;
const audioOk=()=>ac.state==='running'&&!(audioFrozen&&ac.currentTime===clockAt);
function watchAudio(){
  if(!ac||audioAway||ac.state!=='running'){audioFrozen=false;clockAt=-1;return}
  const t=ac.currentTime,now=performance.now();
  if(t===clockAt){if(now-clockSeen>=700)audioFrozen=true;return}
  if(clockAt>=0){brokenAt=0;replaceWait=2500}
  if(t>0)audioRan=true;
  audioFrozen=false;clockAt=t;clockSeen=now;
}
setInterval(watchAudio,1000);
// 停好再重開。iOS 有時永遠不回答，最多等 1 秒就直接叫醒，之後也准許再試
function reopenAudio(){
  if(reopening)return;
  const a=ac,id=++reopenId,done=()=>{if(id===reopenId){clearTimeout(reopening);reopening=0}};
  const go=()=>{if(a===ac&&!audioAway)return a.resume()};
  reopening=setTimeout(()=>{done();try{go()?.catch?.(()=>{})}catch(e){}},1000);
  try{Promise.resolve(a.suspend()).then(go,go).catch(()=>{}).then(done)}catch(e){done()}
}
function repairAudio(){
  const a=getAudioContext();
  if(audioAway||a.state==='closed'||audioOk())return;
  // 還沒響過、或正被系統打斷：suspend() 會一直不回答，只能 resume()
  if(a.state==='interrupted'||!audioRan&&a.state!=='running')a.resume()?.catch?.(()=>{});
  else reopenAudio();
}
// 整個換新的：一定要在點擊當下呼叫，而且先關舊的再開新的
function replaceAudio(){
  const old=ac;
  stopVoice();if(typeof bgmReset==='function')bgmReset();
  ac=audioBus=null;audioMuted=false;audioEnds=[];voiceBuf.clear();
  reopenId++;clearTimeout(reopening);reopening=0;audioRan=audioFrozen=false;clockAt=-1;
  if(old){old.onstatechange=null;try{old.close()?.catch?.(()=>{})}catch(e){}}
  getAudioContext().resume()?.catch?.(()=>{});
}
// 這個動作 iOS 准不准解鎖聲音（手指放開才算，拖曳不算）
const canUnlock=e=>e.isTrusted!==false&&e.type!=='pointerdown'&&(navigator.userActivation?navigator.userActivation.isActive:true);
function audioGesture(e){
  if(!soundOn||audioAway)return;
  const a=getAudioContext(),now=performance.now();
  if(a.state==='running'&&!audioFrozen&&a.currentTime>0)audioRan=true;
  if(audioOk())return;
  const unlock=canUnlock(e);
  if(unlock&&brokenAt&&now-brokenAt>=replaceWait){brokenAt=now;replaceWait=Math.min(20000,replaceWait*2);replaceAudio();return}
  if(!brokenAt&&(unlock||audioRan))brokenAt=now;
  repairAudio();
}
// 音效和配音的總出口：平常原音原量，很多聲音疊在一起才壓住，不會爆音（背景音樂走自己的路）
function audioOut(){
  const a=getAudioContext();
  if(!audioBus){
    if(!a.createDynamicsCompressor)return a.destination;
    const limit=a.createDynamicsCompressor(),trim=a.createGain();
    audioBus=a.createGain();
    limit.threshold.value=-3;limit.knee.value=0;limit.ratio.value=20;limit.attack.value=.001;limit.release.value=.1;
    trim.gain.value=.822; // 抵銷壓縮器自動補的音量
    audioBus.connect(limit).connect(trim).connect(a.destination);
  }
  return audioBus;
}
// 靜音：正在響的音效也馬上停
let audioMuted=false;
function audioMute(on){if(!audioBus||on===audioMuted)return;audioMuted=on;audioBus.gain.setTargetAtTime(on?0:1,ac.currentTime,.01)}
// 同時最多幾個聲音；聲音還沒解鎖時只留最前面幾個，不會解鎖後一口氣全部響
let audioEnds=[];
function audioSlot(sec){
  if(audioAway)return false;
  const a=getAudioContext(),now=a.currentTime;
  audioEnds=audioEnds.filter(t=>t>now);
  if(audioEnds.length>=(audioOk()?40:3))return false;
  audioEnds.push(now+sec);return true;
}
function tone(freq,dur=.15,type='sine',delay=0,vol=.2){
  if(!soundOn){audioMute(true);return}
  try{
    if(!audioSlot(delay+dur))return;
    const out=audioOut();audioMute(false);
    const t=ac.currentTime+delay,o=ac.createOscillator(),g=ac.createGain();
    o.type=type;o.frequency.setValueAtTime(freq,t);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
    o.connect(g).connect(out);o.onended=()=>g.disconnect();o.start(t);o.stop(t+dur+.05);
  }catch(e){}
}
const sfx={
  pop(){tone(660,.1,'triangle')},
  ok(){tone(784,.12,'triangle');tone(1047,.2,'triangle',.09)},
  no(){tone(320,.18,'sine',0,.1)},
  win(){[523,659,784,1047].forEach((f,i)=>tone(f,.28,'triangle',i*.12))}
};
/* 配音：有預先產生的 mp3（js/voice-map.js）就用 Web Audio 播，沒有或失敗才用手機語音；說話時背景音樂自動變小聲 */
const getAC=getAudioContext;
// 解壓縮後的聲音很占記憶體（400 句會超過 100MB），只留最近用過的幾句
const voiceBuf=new Map(),VOICE_KEEP=24;let voiceSrc=null,sayId=0;
const duck=on=>{if(typeof bgmDuck==='function')bgmDuck(on)};
const fetchVoice=f=>fetch('assets/voice/'+f+'.mp3').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()});
function loadVoice(f){
  let p=voiceBuf.get(f);
  if(p)voiceBuf.delete(f);
  else p=fetchVoice(f).then(b=>new Promise((ok,no)=>getAC().decodeAudioData(b,ok,no))).catch(e=>{voiceBuf.delete(f);throw e});
  voiceBuf.set(f,p);
  if(voiceBuf.size>VOICE_KEEP)voiceBuf.delete(voiceBuf.keys().next().value);
  return p;
}
function stopVoice(){
  sayId++;
  if(voiceSrc){try{voiceSrc.onended=null;voiceSrc.stop()}catch(e){}voiceSrc=null}
  try{'speechSynthesis' in window&&speechSynthesis.cancel()}catch(e){}
  duck(false);
}
const cancelSpeech=stopVoice;
function speak(text,id){
  if(!('speechSynthesis' in window))return;
  try{
    const u=new SpeechSynthesisUtterance(text);u.lang='zh-TW';u.rate=.9;u.pitch=1.3;
    u.onstart=()=>{if(id===sayId)duck(true)};u.onend=u.onerror=()=>{if(id===sayId)duck(false)};
    speechSynthesis.speak(u);
  }catch(e){duck(false)}
}
// 回首頁後短時間內，遊戲裡排程中的語音不要再冒出來
let sayMutedUntil=0;
function hushVoice(ms=1500){sayMutedUntil=Date.now()+ms;stopVoice()}
function say(text){
  if(!soundOn||audioAway||Date.now()<sayMutedUntil)return;
  stopVoice();
  const id=sayId,f=typeof VOICE_FILES!=='undefined'&&VOICE_FILES[text];
  if(!f){speak(text,id);return}
  try{getAudioContext()}catch(e){speak(text,id);return}
  loadVoice(f).then(buf=>{
    if(id!==sayId||!soundOn)return;
    const s=ac.createBufferSource();s.buffer=buf;s.connect(audioOut());audioMute(false);s.start();voiceSrc=s;duck(true);
    s.onended=()=>{if(voiceSrc===s){voiceSrc=null;duck(false)}};
  }).catch(()=>{if(id===sayId)speak(text,id)});
}
// 每次碰畫面都確認聲音是好的（iOS 要在手指放開時才准解鎖）。配音檔由 main.js 在閒下來時存好
['pointerdown','pointerup','touchend','click','keydown'].forEach(t=>document.addEventListener(t,e=>{try{audioGesture(e)}catch(_){}},{capture:true,passive:true}));
// 切到背景：聲音整個停下來，省電也不會一直念
let backTimers=[];
function audioLeave(){
  audioAway=true;backTimers.forEach(clearTimeout);backTimers=[];
  audioFrozen=false;clockAt=-1;brokenAt=0;replaceWait=2500;reopenId++;clearTimeout(reopening);reopening=0;
  if(!ac)return;
  stopVoice();try{ac.suspend()?.catch?.(()=>{})}catch(e){}
}
// 回來：第一次不管顯示什麼都重開（切得很快時，剛才的 suspend 可能還沒生效）；後面兩次只在還沒好時再救
function audioBack(){
  if(!audioAway||document.hidden)return;
  audioAway=false;
  backTimers=[100,700,2000].map((ms,i)=>setTimeout(()=>{
    if(!soundOn||!ac)return;
    try{if(!i&&audioRan&&ac.state!=='interrupted')reopenAudio();else repairAudio()}catch(e){}
  },ms));
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)audioLeave();else audioBack()});
window.addEventListener?.('pagehide',audioLeave);window.addEventListener?.('pageshow',audioBack);
const buzz=ms=>{try{navigator.vibrate&&navigator.vibrate(ms)}catch(e){}};
// 拖曳時 東西浮在手指上方，才不會被手指蓋住；移動不到 TAP_SLOP 算「點一下」
const TAP_SLOP=10,DRAG_LIFT=22;
// over(x,y)：回傳手指底下的放置目標（拖曳時亮起來）
// tap(el)：點一下要做什麼，回傳 true 表示東西已經放好；沒有給就跳一下並示範怎麼拖
function makeDraggable(el,onDrop,{over,tap}={}){
  el.addEventListener('pointerdown',e=>{
    if(el.classList.contains('placed'))return;
    e.preventDefault();
    try{el.setPointerCapture(e.pointerId)}catch(_){}
    el.classList.remove('wiggle');
    const sx=e.clientX,sy=e.clientY;
    let moved=false,hot=null;
    el.classList.add('dragging');sfx.pop();
    const setHot=t=>{if(t===hot)return;hot?.classList.remove('drop-over');hot=t||null;hot?.classList.add('drop-over')};
    const center=()=>{const r=el.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]};
    const place=(dx,dy)=>{el.style.transform=`translate(${dx}px,${dy-DRAG_LIFT}px) scale(1.15)`};
    const move=ev=>{
      const dx=ev.clientX-sx,dy=ev.clientY-sy;
      if(Math.hypot(dx,dy)>=TAP_SLOP)moved=true;
      place(dx,dy);
      if(over&&moved)setHot(over(...center()));
    };
    const up=ev=>{
      el.removeEventListener('pointermove',move);el.removeEventListener('pointerup',up);el.removeEventListener('pointercancel',up);
      el.classList.remove('dragging');setHot(null);
      let ok=false;
      if(ev.type==='pointerup'){
        if(moved)ok=onDrop(el,...center());
        else if(tap)ok=tap(el);
        else nudge(el);
      }
      el.style.transform='';
      if(ok)el.classList.add('placed');
    };
    place(0,0);
    el.addEventListener('pointermove',move);el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
  });
}
// 小孩常常只點一下而不是拖：跳一下表示「可以拿起來」，普通難度再示範拖到哪裡
function nudge(el){
  el.classList.remove('hop');void el.offsetWidth;el.classList.add('hop');
  if(diff===1)hintNow(el);
}
function hitTarget(targets,x,y,pad=24){
  return targets.find(t=>{const r=t.getBoundingClientRect();return x>r.left-pad&&x<r.right+pad&&y>r.top-pad&&y<r.bottom+pad});
}
// Hints demonstrate a move without changing game state.
const hintStops=new Set();
let hintNow=()=>{};
function stopHints(){for(const stop of [...hintStops])stop()}
function hintDrag(fromEl,toEl){
  if(!fromEl?.isConnected||!toEl?.isConnected)return ()=>{};
  const a=fromEl.getBoundingClientRect(),b=toEl.getBoundingClientRect();
  const paw=div('hint-paw'+(reduceMotion?' hint-still':''));
  paw.setAttribute('aria-hidden','true');paw.innerHTML=art('hint_paw');
  paw.style.setProperty('--hx',a.left+a.width/2+'px');
  paw.style.setProperty('--hy',a.top+a.height/2+'px');
  paw.style.setProperty('--tx',b.left+b.width/2+'px');
  paw.style.setProperty('--ty',b.top+b.height/2+'px');
  document.body.append(paw);
  let frame=0,timer=0,stopped=false;
  const stop=()=>{
    if(stopped)return;stopped=true;
    clearTimeout(timer);cancelAnimationFrame(frame);paw.remove();hintStops.delete(stop);
  };
  const check=()=>{
    if(!fromEl.isConnected||!toEl.isConnected){stop();return}
    frame=requestAnimationFrame(check);
  };
  hintStops.add(stop);frame=requestAnimationFrame(check);timer=setTimeout(stop,2200);
  return stop;
}
function hintTap(el){return hintDrag(el,el)}
// 畫布遊戲用：沒有 DOM 元素的提示目標，fn 回傳螢幕座標 [x,y]
function pointTarget(fn){
  const g=gen;
  return {get isConnected(){return g===gen},getBoundingClientRect(){const [x,y]=fn();return {left:x-1,right:x+1,top:y-1,bottom:y+1,width:2,height:2}}};
}
// 沿著好幾個點示範（連線類遊戲）
function hintPath(list){
  if(!list.length||list.some(t=>!t?.isConnected))return ()=>{};
  const pts=list.map(t=>{const r=t.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]});
  const paw=div('hint-paw hint-path');paw.setAttribute('aria-hidden','true');paw.innerHTML=art('hint_paw');document.body.append(paw);
  const at=([x,y],o,s=1)=>({opacity:o,transform:`translate(${x}px,${y}px) translate(-50%,-15%) scale(${s})`});
  const ms=900+pts.length*320;
  if(paw.animate)paw.animate([at(pts[0],0),at(pts[0],.7,.9),...pts.slice(1).map(p=>at(p,.7,.9)),at(pts.at(-1),0)],{duration:ms,fill:'forwards'});
  let off=false;const stop=()=>{if(off)return;off=true;clearTimeout(timer);paw.remove();hintStops.delete(stop)};
  const timer=setTimeout(stop,ms);hintStops.add(stop);return stop;
}
// 普通很快就示範；挑戰、超級挑戰讓小孩先自己想，但卡很久還是會幫忙，不會一直卡住
const HINT_DELAY={2:20000,3:30000};
function idleHint(getPair,{first,every=8000}={}){
  const wait=HINT_DELAY[diff];
  if(wait){first=wait;every=wait}
  else if(first===undefined)first=typeof round==='number'&&round===0?5000:8000;
  const g=gen,anchor=stage.firstElementChild;
  // 自動試玩工具（tools/e2e）用同一份「下一步」來玩；計時遊戲可以另外給 getPair.auto
  if(typeof window!=='undefined')window.__hint={gen:g,next:getPair.auto||getPair};
  let timer=0,animation=()=>{},stopped=false;
  const valid=()=>g===gen&&stage.isConnected&&anchor?.isConnected;
  const stop=()=>{
    if(stopped)return;stopped=true;clearTimeout(timer);animation();
    stage.removeEventListener('pointerdown',reset,true);observer.disconnect();hintStops.delete(stop);
    if(hintNow===playNow)hintNow=()=>{};
  };
  const play=prefer=>{
    if(!valid()){stop();return}
    clearTimeout(timer);
    const pair=getPair(prefer);animation();
    if(pair)animation=pair.path?hintPath(pair.path):pair.tap?hintTap(pair.tap):hintDrag(pair.from,pair.to);
    timer=setTimeout(play,every);
  };
  const playNow=el=>play(el);
  hintNow=playNow;
  const reset=()=>{clearTimeout(timer);animation();if(valid())timer=setTimeout(play,first);else stop()};
  const observer=new MutationObserver(()=>{if(!valid())stop()});
  observer.observe(stage,{childList:true});
  stage.addEventListener('pointerdown',reset,true);hintStops.add(stop);reset();
  return stop;
}
let comfortPeek=null,comfortTimer=0;
function peekRubyComfort(){
  if(comfortTimer)return;
  if(!comfortPeek){
    comfortPeek=div('ruby-comfort-peek');comfortPeek.setAttribute('aria-hidden','true');
    comfortPeek.innerHTML=art('ruby_comfort');document.body.append(comfortPeek);
  }
  comfortPeek.hidden=false;
  comfortTimer=setTimeout(()=>{comfortPeek.hidden=true;comfortTimer=0},reduceMotion?1200:1600);
}
function wrong(t){sfx.no();t.classList.remove('shake');void t.offsetWidth;t.classList.add('shake');peekRubyComfort()}
function sizeFor(stage,cols,rowsTotal){
  const W=stage.clientWidth-24,H=stage.clientHeight-24;
  return Math.max(56,Math.min(130,(W-14*(cols-1))/cols,H/rowsTotal));
}
const cv=$('#confetti'),cx=cv.getContext('2d');let parts=[],raf=0;
function confetti(n){
  const dpr=Math.min(2,devicePixelRatio||1);cv.width=innerWidth*dpr;cv.height=innerHeight*dpr;cx.setTransform(dpr,0,0,dpr,0,0);
  const cs=['#FF5A5F','#FFC93C','#3FA7F5','#4CC38A','#9B6BFF','#FF7AA8'];
  for(let i=0;i<n;i++)parts.push({x:innerWidth/2,y:innerHeight*.45,vx:(Math.random()-.5)*15,vy:-Math.random()*15-4,
    r:Math.random()*7+6,c:cs[i%6],a:Math.random()*6,life:0});
  if(!raf){confettiAt=0;raf=requestAnimationFrame(tick)}
}
let confettiAt=0;
function tick(now){
  // 以 60 格為準：螢幕是 120 格不會變兩倍快，慢手機也不會變慢動作
  const k=confettiAt?Math.min(3,(now-confettiAt)/16.67):1;confettiAt=now;
  cx.clearRect(0,0,innerWidth,innerHeight);
  parts.forEach(p=>{p.vy+=.35*k;p.x+=p.vx*k;p.y+=p.vy*k;p.a+=.2*k;p.life+=k;
    cx.save();cx.translate(p.x,p.y);cx.rotate(p.a);cx.fillStyle=p.c;cx.fillRect(-p.r/2,-p.r/4,p.r,p.r/2);cx.restore()});
  parts=parts.filter(p=>p.y<innerHeight+40&&p.life<240);
  raf=parts.length?requestAnimationFrame(tick):0;
  if(!raf)cv.width=cv.height=1; // 放完就把整張畫布的記憶體還回去
}

const GAMES={};
