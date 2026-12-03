/* 共用特效與音效：粒子、光圈、飛行、震動、動畫迴圈、畫布。所有計時都綁 gen，離開遊戲就自動停 */
const FX_COLORS=['#FF5A5F','#FFC93C','#3FA7F5','#4CC38A','#9B6BFF','#FF7AA8'];
const FX=(()=>{
  let cvs=null,ctx=null,parts=[],raf=0,last=0,W=0,H=0,stale=true;
  const MAX=320;
  function layer(){
    if(cvs)return;
    cvs=document.createElement('canvas');cvs.id='fx';cvs.setAttribute('aria-hidden','true');document.body.append(cvs);
    ctx=cvs.getContext('2d');addEventListener('resize',()=>{stale=true});
  }
  // 有東西要畫時才準備畫布；大小沒變就不重配（每格讀 innerWidth 會逼瀏覽器重排，所以記起來）
  function fit(){
    if(!stale)return;stale=false;
    const dpr=Math.min(2,devicePixelRatio||1);W=innerWidth;H=innerHeight;
    const w=Math.round(W*dpr),h=Math.round(H*dpr);
    if(cvs.width!==w||cvs.height!==h){cvs.width=w;cvs.height=h;ctx.setTransform(dpr,0,0,dpr,0,0)}
  }
  function star(x,y,r){
    ctx.beginPath();
    for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,k=i%2?r*.45:r;ctx.lineTo(x+Math.cos(a)*k,y+Math.sin(a)*k)}
    ctx.closePath();ctx.fill();
  }
  function heart(x,y,r){
    ctx.beginPath();ctx.moveTo(x,y+r*.8);
    ctx.bezierCurveTo(x-r*1.3,y-r*.1,x-r*.6,y-r,x,y-r*.35);ctx.bezierCurveTo(x+r*.6,y-r,x+r*1.3,y-r*.1,x,y+r*.8);ctx.fill();
  }
  function tick(now){
    const dt=Math.min(.033,last?(now-last)/1000:.016);last=now;
    fit();ctx.clearRect(0,0,W,H);
    let n=0;for(const p of parts)if((p.t+=dt)<p.life)parts[n++]=p;
    parts.length=n;
    for(const p of parts){
      const k=p.t/p.life;
      if(p.kind==='ring'){
        ctx.globalAlpha=1-k;ctx.strokeStyle=p.c;ctx.lineWidth=Math.max(1,p.w*(1-k));
        ctx.beginPath();ctx.arc(p.x,p.y,p.r*(.2+.8*Math.sqrt(k)),0,7);ctx.stroke();continue;
      }
      if(p.kind==='text'){
        ctx.globalAlpha=k<.7?1:1-(k-.7)/.3;const s=p.size*(k<.2?.5+k*3:1.1);
        ctx.font=`${s}px Huninn, "PingFang TC", sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';
        ctx.lineWidth=s*.18;ctx.lineJoin='round';ctx.strokeStyle='#2F3A68';ctx.strokeText(p.str,p.x,p.y-50*k);ctx.fillStyle=p.c;ctx.fillText(p.str,p.x,p.y-50*k);continue;
      }
      p.vy+=p.g*dt;p.vx*=1-p.drag*dt;p.vy*=1-p.drag*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.a+=p.va*dt;
      ctx.globalAlpha=k<.6?1:1-(k-.6)/.4;ctx.fillStyle=p.c;
      const r=p.r*(p.shape==='smoke'?1+k:1-.4*k);
      if(p.shape==='star')star(p.x,p.y,r);
      else if(p.shape==='heart')heart(p.x,p.y,r);
      else if(p.shape==='rect'){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.a);ctx.fillRect(-r,-r*.6,r*2,r*1.2);ctx.restore()}
      else{ctx.beginPath();ctx.arc(p.x,p.y,r,0,7);ctx.fill()}
    }
    ctx.globalAlpha=1;
    if(parts.length)raf=requestAnimationFrame(tick);else{raf=0;last=0;cvs.style.visibility='hidden'} // 沒東西就藏起來，不用每格疊一張全螢幕透明圖
  }
  const start=()=>{if(!raf){last=0;cvs.style.visibility='';raf=requestAnimationFrame(tick)}};
  const add=p=>{layer();if(parts.length>=MAX)parts.shift();parts.push(p);start()};
  const xy=o=>{
    if(o&&typeof o.getBoundingClientRect==='function'){const r=o.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height}}
    return Array.isArray(o)?{x:o[0],y:o[1],w:0,h:0}:{x:o.x,y:o.y,w:o.w||0,h:o.h||0};
  };
  const ease={out:t=>1-Math.pow(1-t,3),in:t=>t*t*t,inOut:t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,back:t=>1+2.7*Math.pow(t-1,3)+1.7*Math.pow(t-1,2),bounce:t=>{const n=7.56,d=2.75;if(t<1/d)return n*t*t;if(t<2/d)return n*(t-=1.5/d)*t+.75;if(t<2.5/d)return n*(t-=2.25/d)*t+.9375;return n*(t-=2.625/d)*t+.984}};
  const sprites=new Map();
  return {
    ease,center:xy,
    // 粒子：FX.burst(元素或[x,y],{n,shape:'dot'|'star'|'heart'|'rect'|'smoke',colors,speed,size,life,g})
    burst(at,{n=14,shape='star',colors=FX_COLORS,speed=260,size=7,life=.8,g=500,drag=1.2,up=80}={}){
      if(reduceMotion)n=Math.min(4,n);
      const {x,y}=xy(at);
      for(let i=0;i<n;i++){
        const a=Math.random()*Math.PI*2,v=speed*(.4+Math.random()*.7);
        add({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-up,g,drag,a:Math.random()*6,va:(Math.random()-.5)*12,r:size*(.6+Math.random()*.7),c:colors[i%colors.length],shape,t:0,life:life*(.7+Math.random()*.5)});
      }
    },
    ring(at,{color='#FFD35C',r=60,w=8,life=.45}={}){const {x,y}=xy(at);add({kind:'ring',x,y,r,w,c:color,t:0,life})},
    text(at,str,{color='#FFD35C',size=34,life=.9}={}){const {x,y}=xy(at);add({kind:'text',x,y,str:String(str),c:color,size,t:0,life})},
    // 換關、回首頁時清乾淨
    sweep(){parts=[];document.querySelectorAll('.fx-fly').forEach(e=>e.remove())},
    // 計時（離開遊戲就不會執行）
    after(ms,fn){const g=gen;return setTimeout(()=>{if(g===gen)fn()},ms)},
    wait(ms){const g=gen;return new Promise(ok=>setTimeout(()=>{if(g===gen)ok()},ms))},
    // 每一格執行 fn(dt秒, t秒)；回傳 false 或離開遊戲就停
    loop(fn){
      const g=gen;let id=0,prev=0,off=false;
      const step=now=>{
        if(off||g!==gen)return;
        const dt=prev?Math.min(.05,(now-prev)/1000):.016;prev=now; // 慢手機最低 20fps 才會慢動作
        if(fn(dt,now/1000)===false){off=true;return}
        id=requestAnimationFrame(step);
      };
      id=requestAnimationFrame(step);
      return ()=>{off=true;cancelAnimationFrame(id)};
    },
    // 補間：FX.tween(毫秒, k=>…, {ease:'out',then})
    tween(ms,fn,{ease:e='out',then}={}){
      const f=ease[e]||(t=>t);let t=0;if(reduceMotion)ms=Math.min(ms,60);
      return FX.loop(dt=>{t=Math.min(1,t+dt*1000/ms);fn(f(t));if(t>=1){then&&then();return false}});
    },
    // 複製品從 a 飛到 b（元素或座標）：FX.fly(art('star'),a,b,{size,arc,ms,spin,then})
    fly(html,a,b,{size,ms=430,arc=70,spin=0,toScale=1,then}={}){
      const g=gen,p=xy(a),q=xy(b),s=size||Math.max(28,Math.min(p.w,p.h)||48);
      const el=div('fx-fly');el.setAttribute('aria-hidden','true');
      if(typeof html==='string')el.innerHTML=html;else el.append(html.cloneNode(true));
      el.style.cssText=`width:${s}px;height:${s}px;left:${p.x-s/2}px;top:${p.y-s/2}px;font-size:${s*.9}px`;
      document.body.append(el);
      if(reduceMotion)ms=Math.min(ms,120);
      const frames=[];
      for(let i=0;i<=12;i++){const k=i/12,e2=ease.inOut(k);frames.push({transform:`translate(${(q.x-p.x)*e2}px,${(q.y-p.y)*e2-arc*4*k*(1-k)}px) rotate(${spin*k}deg) scale(${1+(toScale-1)*k})`,offset:k})}
      const done=()=>{el.remove();if(g===gen&&then)then()};
      const an=el.animate?el.animate(frames,{duration:ms,fill:'forwards'}):null;
      setTimeout(done,ms);
      return el;
    },
    // 元素小動畫
    pop(el,k=1.18,ms=260){if(!el||!el.animate||reduceMotion)return;el.animate([{scale:1},{scale:k,offset:.4},{scale:.96,offset:.75},{scale:1}],{duration:ms,easing:'ease-out'})},
    squash(el,ms=320){if(!el||!el.animate||reduceMotion)return;el.animate([{scale:'1 1'},{scale:'1.18 .8',offset:.25},{scale:'.92 1.1',offset:.6},{scale:'1 1'}],{duration:ms,easing:'ease-out'})},
    shake(el,px=8,ms=320){if(!el||!el.animate||reduceMotion)return;el.animate([0,-1,1,-.7,.7,-.3,0].map(v=>({translate:v*px+'px 0'})),{duration:ms})},
    wobble(el,deg=10,ms=420){if(!el||!el.animate||reduceMotion)return;el.animate([0,1,-1,.6,-.4,0].map(v=>({rotate:v*deg+'deg'})),{duration:ms})},
    // 高解析度畫布，鋪滿父元素：const c=FX.canvas(root); c.fit() 要在 relayout 裡呼叫
    canvas(parent,cls='fx-canvas'){
      const el=document.createElement('canvas');el.className=cls;parent.append(el);
      const o={el,ctx:el.getContext('2d'),w:0,h:0,
        fit(){const r=Math.min(2,devicePixelRatio||1);o.w=parent.clientWidth;o.h=parent.clientHeight;el.width=Math.max(1,Math.round(o.w*r));el.height=Math.max(1,Math.round(o.h*r));el.style.width=o.w+'px';el.style.height=o.h+'px';o.ctx.setTransform(r,0,0,r,0,0);return o},
        // 螢幕座標 ⇄ 畫布座標
        local(e){const b=el.getBoundingClientRect();return {x:e.clientX-b.left,y:e.clientY-b.top}},
        client(x,y){const b=el.getBoundingClientRect();return [b.left+x,b.top+y]}};
      return o;
    },
    // 可以畫在畫布上的圖（圖還沒載好或沒有圖就用 emoji）
    sprite(id){
      let s=sprites.get(id);if(s)return s;
      const a=ASSETS[id]||{emoji:'⭐'},c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');
      x.font='104px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(a.emoji,64,70);
      s={img:c,ready:!a.img};sprites.set(id,s);
      // 先在背景解碼好再換上，第一次畫才不會卡一下
      if(a.img){const im=new Image(),ok=()=>{s.img=im;s.ready=true};im.onload=()=>im.decode?im.decode().then(ok,ok):ok();im.src=a.img}
      return s;
    },
    draw(c,id,x,y,size,rot=0,h=size){const im=FX.sprite(id).img;if(rot){c.save();c.translate(x,y);c.rotate(rot);c.drawImage(im,-size/2,-h/2,size,h);c.restore()}else c.drawImage(im,x-size/2,y-h/2,size,h)},
    // 圓角方塊（畫布）
    round(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
  };
})();

/* ---------- 更多音效（都是即時合成，不用下載） ---------- */
let noiseBuf=null;
// 雜訊音：倒水、揮動、落地。from→to 是濾波頻率的變化
function noise(dur=.3,{type='lowpass',from=1200,to=400,q=1,vol=.12,delay=0}={}){
  if(!soundOn){audioMute(true);return}
  try{
    if(!audioSlot(delay+dur))return;
    const a=getAudioContext(),out=audioOut();audioMute(false);
    if(!noiseBuf){noiseBuf=a.createBuffer(1,a.sampleRate,a.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
    const t=a.currentTime+delay,s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();
    s.buffer=noiseBuf;s.loop=true;f.type=type;f.Q.value=q;
    f.frequency.setValueAtTime(from,t);f.frequency.exponentialRampToValueAtTime(Math.max(40,to),t+dur);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+Math.min(.04,dur/3));g.gain.exponentialRampToValueAtTime(.0001,t+dur);
    s.connect(f).connect(g).connect(out);s.onended=()=>g.disconnect();s.start(t);s.stop(t+dur+.05);
  }catch(e){}
}
const SCALE=[523,587,659,698,784,880,988,1047,1175,1319,1397,1568];
Object.assign(sfx,{
  note(n,dur=.16){tone(SCALE[Math.max(0,Math.min(SCALE.length-1,n))],dur,'triangle')},      // 連擊越高音越高
  merge(n=0){const f=SCALE[Math.min(SCALE.length-1,n)];tone(f,.14,'triangle');tone(f*1.5,.2,'sine',.07,.16)},
  pour(ms=500){noise(ms/1000,{type:'bandpass',from:500,to:1500,q:2,vol:.14});for(let i=0;i<ms/90;i++)tone(380+Math.random()*420,.07,'sine',i*.09,.05)},
  drip(){tone(900+Math.random()*300,.08,'sine',0,.12)},
  screw(){for(let i=0;i<5;i++)tone(240+i*40,.04,'square',i*.06,.03)},
  click(){tone(1400,.03,'square',0,.04)},
  thud(){tone(110,.16,'sine',0,.3);noise(.12,{from:500,to:80,vol:.16})},
  whoosh(){noise(.22,{type:'bandpass',from:400,to:2400,q:1.2,vol:.12})},
  slide(){noise(.12,{type:'bandpass',from:900,to:500,q:1.5,vol:.07})},
  bubble(){tone(500,.06,'sine',0,.16);tone(900,.08,'sine',.04,.12)},
  coin(){tone(1250,.08,'triangle');tone(1650,.12,'triangle',.06)},
  sparkle(){[1319,1568,2093].forEach((f,i)=>tone(f,.14,'sine',i*.06,.1))},
  bonk(){tone(220,.12,'square',0,.06);tone(160,.14,'sine',.04,.14)},
  snap(){tone(700,.05,'triangle');tone(1050,.08,'triangle',.03)},
  chime(n=0){[0,2,4].forEach((k,i)=>tone(SCALE[Math.min(11,n+k)],.22,'triangle',i*.07,.14))},
  fanfare(){[523,659,784,1047,784,1047,1319].forEach((f,i)=>tone(f,.24,'triangle',i*.11))}
});
