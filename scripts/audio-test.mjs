// 離開再回來、來電、鬧鐘之後，聲音要自己好或點一下就好。
// 假的 AudioContext 照 WebKit 的行為寫：系統不准啟動音訊時，裝置仍被標成 started，
// 之後 resume() 會「成功」、state 變 running，但時間不走、沒有聲音，只有 suspend()／close() 能清掉。
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8').replace(/\r\n/g,'\n');
const CORE=read('js/core.js').split('const buzz=')[0],BGM=read('js/bgm.js');
const FX='let noiseBuf=null;'+read('js/fx.js').split('let noiseBuf=null;')[1].split('const SCALE=')[0];
const merge=read('js/games/merge.js'),CALLS=merge.slice(merge.indexOf('const MERGE_CALLS'),merge.indexOf('GAMES.merge'));
assert.ok(CALLS.includes('function mergeCall'));

function world({saved={},hidden=false}={}){
  let now=0,ids=0;const queue=new Map(),on={},ctxs=[];
  const dev={started:false,unit:false},env={refuse:false,act:false,audible:0,log:[]};
  const later=(f,ms=0)=>{queue.set(++ids,{f,t:now+ms});return ids};
  const every=(f,ms)=>{const id=++ids,again=()=>queue.set(id,{f:()=>{again();f()},t:now+ms});again();return id};
  const flow=t=>{for(const c of ctxs)if(c.attached&&dev.unit){c.currentTime+=(t-now)/1000;env.audible+=t-now}now=t};
  const settle=async()=>{for(let i=0;i<15;i++)await null};
  const wait=async ms=>{
    const end=now+ms;await settle();
    for(;;){
      let next=null;for(const [id,e] of queue)if(e.t<=end&&(!next||e.t<next[1].t))next=[id,e];
      if(!next)break;
      queue.delete(next[0]);flow(next[1].t);next[1].f();await settle();
    }
    flow(end);await settle();
  };
  class Param{value=1;setValueAtTime(){}exponentialRampToValueAtTime(){}cancelScheduledValues(){}setTargetAtTime(v){this.value=v}}
  class Node{
    constructor(c){this.c=c;for(const k of ['gain','frequency','Q','threshold','knee','ratio','attack','release'])this[k]=new Param()}
    connect(n){assert.equal(n.c,this.c,'節點不能接到別的 context');return n}
    disconnect(){}start(){this.c.notes++}stop(){}
  }
  class AudioContext{
    currentTime=0;state='suspended';sampleRate=100;notes=0;locked=true;attached=false;resumes=0;suspends=0;ops=Promise.resolve();
    constructor(){ctxs.push(this);env.log.push('new');this.destination={c:this}}
    createBuffer(){return {getChannelData:()=>[]}}
    set(s){if(this.state!==s){this.state=s;this.onstatechange?.()}}
    op(work){return new Promise((ok,no)=>{this.ops=this.ops.then(()=>new Promise(next=>later(()=>{if(this.hang)return;work(ok,no);next()},10)))})}
    resume(){
      this.resumes++;const act=env.act;
      return this.op((ok,no)=>{
        if(this.state==='closed')return no(Error('closed'));
        if(this.locked&&!act)return;                    // 沒有點擊：一直不回答
        this.locked=this.stuck=false;this.attached=true;
        if(dev.started){this.set('running');return ok()} // 假的成功
        dev.started=true;
        if(env.refuse)return no(Error('Failed to start the audio device'));
        dev.unit=true;this.set('running');ok();
      });
    }
    suspend(){
      this.suspends++;
      return this.op((ok,no)=>{
        if(this.state==='closed')return no(Error('closed'));
        if(this.state==='interrupted'||this.locked||this.stuck)return;
        this.release();this.set('suspended');ok();
      });
    }
    release(){this.attached=false;if(!ctxs.some(c=>c.attached))dev.started=dev.unit=false}
    close(){env.log.push('close');this.release();this.set('closed');return Promise.resolve()}
  }
  for(const k of ['Gain','Oscillator','BiquadFilter','DynamicsCompressor','BufferSource'])AudioContext.prototype['create'+k]=function(){return new Node(this)};
  const listen=(n,f)=>(on[n]??=[]).push(f),document={hidden,querySelector(){},addEventListener:listen};
  const context=vm.createContext({
    document,navigator:{userActivation:{get isActive(){return env.act}}},performance:{now:()=>now},Date:{now:()=>now},Promise,
    window:{AudioContext,addEventListener:listen},matchMedia:()=>({matches:false}),
    localStorage:{getItem:k=>k in saved?JSON.stringify(saved[k]):null,setItem(){}},
    setTimeout:later,setInterval:every,clearTimeout:id=>queue.delete(id),clearInterval:id=>queue.delete(id)
  });
  for(const code of [CORE,BGM,FX,CALLS])vm.runInContext(code,context);
  const run=code=>vm.runInContext(code,context),fire=type=>(on[type]||[]).forEach(f=>f({type,isTrusted:true}));
  const w={
    run,fire,wait,ctxs,dev,env,
    open:()=>ctxs.filter(c=>c.state!=='closed').length,
    leave(){document.hidden=true;fire('visibilitychange')},
    back(){document.hidden=false;fire('visibilitychange')},
    async tap(){fire('pointerdown');run('sfx.pop()');await wait(80);env.act=true;['pointerup','touchend','click'].forEach(fire);env.act=false},
    async drag(){fire('pointerdown');run('sfx.pop()');await wait(600);['pointerup','touchend'].forEach(fire)},
    async heard(ms=900){const b=env.audible;await wait(ms);return env.audible>b&&run('bgmRunning&&bgmContext===ac')}
  };
  return w;
}
const started=async o=>{const w=world(o);await w.tap();await w.wait(1500);assert.ok(await w.heard(),'第一次點就有聲音');return w};
let w;
// main.js 聲音按鈕「打開」時真正執行的那一段
const ON=/if\(soundOn\)\{(.*?)\}else\{cancelSpeech/.exec(read('js/main.js'))[1],press=w=>w.run('soundOn=true;'+ON);

// 平常：一直點不會亂重開
w=await started();{const n=w.ctxs[0].suspends;for(let i=0;i<60;i++){await w.tap();await w.wait(300)}assert.equal(w.ctxs.length,1);assert.equal(w.ctxs[0].suspends,n)}
// 回來：不用碰就有聲音；只拖曳也有（所以不可以每次都換新的）
w=await started();w.leave();await w.wait(5000);assert.equal(w.dev.unit,false,'背景要安靜');w.back();assert.ok(await w.heard(2500));assert.equal(w.ctxs.length,1);
w=await started();w.leave();await w.wait(5000);w.back();await w.drag();assert.ok(await w.heard());assert.equal(w.ctxs.length,1);
// 家長遇到的：回來時系統不給聲音，之後 state 是假的 running。點一下或拖一下都要好
for(const act of ['tap','drag'])for(const ms of [0,400,900,2500,8000]){
  w=await started();w.leave();await w.wait(5000);w.env.refuse=true;w.back();await w.wait(ms);w.env.refuse=false;await w.wait(500);
  let tries=0;while(tries<3){await w[act]();tries++;if(await w.heard(1200))break}
  assert.ok(await w.heard(),`${act} ${ms}`);assert.ok(tries<=2,`${act} ${ms}：試了 ${tries} 次`);
}
// 一直拒絕，小孩邊等邊點：好了之後馬上恢復
w=await started();w.leave();await w.wait(5000);w.env.refuse=true;w.back();for(let i=0;i<5;i++){await w.tap();await w.wait(400)}w.env.refuse=false;
for(let i=0;i<3;i++){await w.tap();await w.wait(900)}assert.ok(await w.heard());assert.equal(w.open(),1);
// 鬧鐘：畫面沒離開、沒有任何事件，聲音就停了
w=await started();w.dev.unit=false;await w.wait(2500);assert.equal(w.run('audioFrozen'),true);await w.tap();assert.ok(await w.heard());assert.equal(w.ctxs.length,1);
// 舊的完全不回答：點幾下就換新的，先關舊的再開新的，音樂接到新的
w=await started();w.run('audioEnds=Array(40).fill(1e9)');w.ctxs[0].hang=true;w.leave();await w.wait(3000);w.dev.unit=false;w.back();
for(let i=0;i<8&&!await w.heard();i++)await w.tap();
assert.ok(await w.heard());assert.equal(w.open(),1);assert.deepEqual(w.env.log,['new','close','new']);
{const n=w.ctxs[1].notes;w.run('tone(660)');assert.equal(w.ctxs[1].notes,n+1,'舊的名額不可以擋住新的音效')}
// 被系統打斷：只能 resume()，不可以 suspend()
w=await started();w.ctxs[0].release();w.ctxs[0].set('interrupted');{const n=w.ctxs[0].suspends;await w.tap();assert.equal(w.ctxs[0].suspends,n)}assert.ok(await w.heard());
// 顯示 suspended 但 suspend() 不回答（系統的打斷還沒結束）：只拖曳也要好
w=await started();w.leave();await w.wait(3000);w.ctxs[0].stuck=true;w.back();for(let i=0;i<3;i++)await w.drag();assert.ok(await w.heard());assert.equal(w.ctxs.length,1);
// 剛打開就一直拖：不換新的，點一下就有聲音
w=world();for(let i=0;i<4;i++){await w.drag();await w.wait(1500)}assert.equal(w.ctxs.length,1);await w.tap();assert.ok(await w.heard());assert.equal(w.ctxs.length,1);
// 在背景：遊戲計時器發聲不會把它叫醒，也不會開新的
w=await started();w.leave();await w.wait(500);{const n=w.ctxs[0].notes,r=w.ctxs[0].resumes;w.run("var spoke=0;speak=()=>{spoke++};tone(660);noise();say('你好');mergeCall(0)");await w.wait(500);assert.equal(w.run('spoke'),0);assert.equal(w.dev.unit,false);assert.equal(w.ctxs[0].notes,n);assert.equal(w.ctxs[0].resumes,r)}
w=world({hidden:true});w.run('tone(660);noise();mergeCall(0)');assert.equal(w.ctxs.length,0);w.back();await w.tap();assert.ok(await w.heard());
// 一閃就回來；pagehide／pageshow 跟著重複觸發也一樣
w=await started();w.leave();await w.wait(5);w.back();assert.ok(await w.heard(2500));
w=await started();{const n=w.ctxs[0].suspends;w.leave();w.fire('pagehide');await w.wait(3000);w.back();w.fire('pageshow');assert.ok(await w.heard(2500));assert.ok(w.ctxs[0].suspends<=n+3)}
w=await started();w.fire('pagehide');await w.wait(1000);assert.equal(w.dev.unit,false);w.fire('pageshow');assert.ok(await w.heard(2500));
// 講很久的電話一直點：換新的次數有限，同時只開一個，掛掉後恢復
w=await started();w.env.refuse=true;w.dev.unit=false;for(let i=0;i<55;i++){await w.tap();await w.wait(900);assert.ok(w.open()<=1)}assert.ok(w.ctxs.length<=7,`換了 ${w.ctxs.length} 個`);
{const last=w.ctxs.at(-1);w.leave();await w.wait(3000);w.env.refuse=false;last.hang=true;w.back();for(let i=0;i<8&&!await w.heard();i++)await w.tap();assert.ok(await w.heard(),'下次回來要重新算等待時間')}
w=await started();w.env.refuse=true;w.dev.unit=false;for(let i=0;i<9;i++){await w.tap();await w.wait(900)}w.env.refuse=false;for(let i=0;i<4;i++){await w.tap();await w.wait(900)}assert.ok(await w.heard());
// 關聲音、離開、回來、再打開（main.js 的聲音按鈕）
w=await started();w.run('soundOn=false;cancelSpeech();bgmStop()');w.leave();await w.wait(2000);w.back();await w.wait(2500);w.env.act=true;press(w);w.env.act=false;assert.ok(await w.heard());assert.equal(w.open(),1);
// 上次關著聲音，這次打開遊戲第一下就按聲音按鈕
w=world({saved:{sound:false}});w.fire('pointerdown');w.env.act=true;w.fire('pointerup');w.fire('click');press(w);w.env.act=false;assert.ok(await w.heard());assert.equal(w.ctxs.length,1);
console.log('Audio tests passed: return by tap or drag, false running, frozen clock, hung context, interruptions, background silence, backoff, sound toggle.');
