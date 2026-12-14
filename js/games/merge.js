// 動物泡泡：露比坐在雲上抱著動物，拖到想要的地方放手，兩隻一樣的碰到就變成下一隻
const MERGE_ORBS=[
  {n:'瓢蟲',c:'#FF5A6E'},{n:'小雞',c:'#FFD34D'},{n:'青蛙',c:'#7FD66B'},{n:'小老鼠',c:'#C9C0E6'},{n:'兔子',c:'#FFE3EE'},{n:'小貓',c:'#FFB062'},
  {n:'小鳥',c:'#6FB9F7'},{n:'小豬',c:'#FF93B8'},{n:'熊貓',c:'#F3F3F8'},{n:'獅子',c:'#F5B93D'},{n:'露比',c:'#FF86AE'}
];
// 每一關從不同的動物開始（from），所以目標動物會換；第一關固定瓢蟲→小老鼠
function mergeLevel(L){
  const lv=bubbleLevel(L),kinds=12-lv.n;
  return {...lv,from:L<=2?1:1+(L*5+3)%kinds};
}
// 罐子的顏色：每關輪流（外層左、中、亮、右；裡面上中下；罐口、罐口裡面；小愛心）
const MERGE_JARS=[
  ['#FF8FB9','#FFB2CF','#FFC3DA','#F77FAE','#FFF6FA','#FFEAF2','#FFD3E3','#F58DB5','#FFDCE9','#FF9EC038'],
  ['#B497F2','#CDB8FB','#DFD0FF','#A585E8','#FBF8FF','#F2EBFF','#E1D4FF','#B99DF3','#EADFFF','#B497F238'],
  ['#79CFAE','#A9E8CD','#C4F2DF','#67C29E','#F7FFFB','#E8FAF2','#CFF3E3','#83D6B6','#D8F8EA','#6CC7A338'],
  ['#FFAB78','#FFC9A4','#FFDBC2','#F4975F','#FFFCF7','#FFF3E6','#FFE2CB','#FBAA7B','#FFE6D3','#FFAB7838'],
  ['#74BDF2','#A6D6FA','#C5E6FF','#5FADE6','#F8FCFF','#E9F5FF','#D0E9FF','#80C3F4','#DAEFFF','#74BDF238']
];
// 每種動物自己的叫聲：[起始頻率, 結束頻率, 秒, 波形, 音量]，一段接一段
const MERGE_CALLS=[
  [[980,1120,.06,'square',.03],[980,1120,.06,'square',.03],[1120,1300,.08,'square',.03]],
  [[2100,2900,.07,'sine',.12],[2200,3100,.09,'sine',.12]],
  [[170,290,.09,'sawtooth',.07],[160,320,.14,'sawtooth',.07]],
  [[2500,3200,.05,'sine',.1],[2700,3400,.05,'sine',.1],[2600,3300,.06,'sine',.1]],
  [[620,1150,.1,'triangle',.16],[760,1280,.1,'triangle',.14]],
  [[620,980,.12,'triangle',.18],[980,560,.22,'triangle',.18]],
  [[1700,2500,.07,'sine',.12],[2500,1900,.07,'sine',.12],[1900,2800,.1,'sine',.12]],
  [[230,150,.09,'sawtooth',.08],[210,130,.13,'sawtooth',.08]],
  [[330,420,.12,'triangle',.18],[400,300,.16,'triangle',.18]],
  [[130,190,.12,'sawtooth',.09],[190,90,.32,'sawtooth',.1]],
  [[700,1180,.12,'triangle',.2],[1180,820,.26,'triangle',.2]]
];
function mergeCall(i){
  if(!soundOn)return;
  try{
    if(!audioSlot(MERGE_CALLS[i].reduce((s,c)=>s+c[2]+.02,0)))return;
    const a=getAudioContext();let t=a.currentTime;
    for(const [f0,f1,dur,type,vol] of MERGE_CALLS[i]){
      const o=a.createOscillator(),k=a.createGain();
      o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);
      k.gain.setValueAtTime(.0001,t);k.gain.exponentialRampToValueAtTime(vol,t+dur*.25);k.gain.exponentialRampToValueAtTime(.0001,t+dur);
      o.connect(k).connect(audioOut());o.start(t);o.stop(t+dur+.02);t+=dur+.02;
    }
  }catch(e){}
}
GAMES.merge = function(stage,L,done){
  const lv=mergeLevel(L),kind=l=>lv.from+l-1,orbId=l=>'orb_'+kind(l),INK='#2F3A68';
  const charm=['ribbon','blossom','heart','butterfly','clover','cherries','crown','rainbow'][L%8];
  const jar=MERGE_JARS[(L+3)%5],wide=(w,h)=>w>h*1.25,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  let side=1;
  const skin={
    cls:'g-merge',lv,hang:1.75,spin:360,
    area(w,h){
      const base=18,wall=24;
      if(wide(w,h)){const top=h*.37;return {x:132+wall,y:top,w:w-132-2*wall-8,h:h-top-base}}
      const hud=clamp(h*.1,46,84),top=hud+clamp(h*.27,112,250);
      return {x:wall,y:top,w:w-2*wall,h:h-top-base};
    },
    dot(l){
      const d=div('g-merge-orb');d.style.setProperty('--c',MERGE_ORBS[kind(l)-1].c);d.innerHTML=art(orbId(l));return d;
    },
    sparks:l=>[MERGE_ORBS[kind(l)-1].c,'#FFD35C','#fff'],
    ball(c,l,r){
      const id=orbId(l),s=FX.sprite(id),d=Math.ceil(skin.v.world.radii[l]*skin.v.s*2);
      const pic=skin.v.cache(id+(s.ready?'':'?'),d,d,x=>orb(x,d,l,s));
      c.drawImage(pic,-r-.5,-r-.5,r*2+1,r*2+1);
    },
    back(v){
      skin.v=v;
      const {c,world:w}=v,W=w.W*v.s,H=w.H*v.s;
      v.blit(v.cache('jar',W+80,H+90,x=>jarBack(x,W,H,v.s)),v.x-40,v.y-40);
      c.fillStyle='#8A2E5F22';
      for(const b of w.bodies)if(!b.fly){c.beginPath();c.arc(v.X(b.x),v.Y(b.y)+b.r*v.s*.14,b.r*v.s,0,7);c.fill()}
    },
    front(v){
      const {world:w}=v,W=w.W*v.s,H=w.H*v.s;
      v.blit(v.cache('glass',W+80,H+90,x=>jarFront(x,W,H,v.s)),v.x-40,v.y-40);
      const z=clamp(W*.13,34,62);
      v.pic(charm,Math.min(v.x+W-2,v.w-z*.56),v.y+12,z,Math.sin(v.t*1.7)*.12);
    },
    // 露比坐在雲上：球在雲前面，兩隻小手抱著；下一隻坐在雲的旁邊等
    holder(v,y,body){
      const {c,world:w}=v,bx=v.X(v.hx),top=v.Y(-v.hang);
      const R=clamp((top-(wide(v.w,v.h)?4:clamp(v.h*.1,46,84)))*1.14,46,w.W*v.s*.62),bob=reduceMotion?0:Math.sin(v.t*2.2)*2.5,hop=reduceMotion?0:Math.abs(Math.sin(v.joy*6.3))*v.joy*R*.11;
      const cx=clamp(bx,R*.8,v.w-R*.8),cy=top+6+bob-v.squash*7,tilt=clamp(v.vx*.0007,-.22,.22);
      side+=((bx>v.w*.62?-1:bx<v.w*.38?1:Math.sign(side)||1)-side)*.14;
      c.save();c.translate(cx,cy);c.rotate(tilt);
      c.save();c.scale(1+v.squash*.1,1-v.squash*.1);
      v.pic(v.win||v.joy>.1?'ruby_cheer':'ruby',0,-R*.36-hop,R);c.restore();
      const puff=v.cache('cloud',R*1.6,R*.8,x=>cloud(x,R));
      c.drawImage(puff,-R*.8,-R*.38,R*1.6,R*.8);
      c.restore();
      if(y===null)return;
      const k=FX.ease.back(v.heldK),sx=(cx-v.x)/v.s+side*R*.52/v.s,sy=(cy-v.y-R*.02)/v.s;
      const l=v.held,r=w.radii[l],gy=y-v.squash*4,nr=Math.min(w.radii[v.next],R*.2/v.s);
      body(v.next,sx,sy,nr*FX.ease.out(v.heldK),Math.sin(v.t*2)*.1);
      const px=sx+(v.hx-sx)*k,py=sy+(gy-sy)*k,pr=nr+(r-nr)*k;
      body(l,px,py,pr,tilt*.6,reduceMotion?0:Math.sin(v.t*3.4)*.02,Math.PI/2);
      if(v.heldK>=1)for(const s of [-1,1])paw(c,v.X(px)+s*pr*v.s*.84,v.Y(py)-pr*v.s*.56,Math.min(R*.125,pr*v.s*.4),s*.5);
    },
    drop(l){sfx.whoosh();tone(660-l*30,.09,'sine',0,.12)},
    land(b,speed){
      const k=clamp(speed/1100,.2,1);
      tone(330-b.l*18,.1,'sine',0,.16*k);tone(660-b.l*30,.06,'triangle',.03,.07*k);noise(.06,{from:700,to:160,vol:.08*k});
    },
    merge(n,chain,fresh){
      sfx.merge(n.l-2+chain);sfx.bubble();
      if(fresh)say(MERGE_ORBS[kind(n.l)-1].n);
      FX.after(90,()=>mergeCall(kind(n.l)-1));
      if(chain>1)sfx.sparkle();
    },
    poke(b){mergeCall(kind(b.l)-1)},
    help(){sfx.whoosh();sfx.chime(2)},
    win(){sfx.chime(4);FX.after(260,()=>say(MERGE_ORBS[kind(lv.n)-1].n))}
  };
  // 一顆動物球：有圖就直接畫圖；圖還沒好就畫彩色球＋emoji
  function orb(x,d,l,s){
    const r=d/2;
    if(ASSETS[orbId(l)].img&&s.ready){x.drawImage(s.img,0,0,d,d);return}
    const c=MERGE_ORBS[kind(l)-1].c,g=x.createRadialGradient(r*.7,r*.55,r*.1,r,r,r);
    g.addColorStop(0,'#fff');g.addColorStop(.35,c);g.addColorStop(1,c);
    x.fillStyle=g;x.beginPath();x.arc(r,r,r*.95,0,7);x.fill();
    x.strokeStyle=INK;x.lineWidth=Math.max(2,r*.08);x.stroke();
    x.drawImage(s.img,r*.36,r*.36,r*1.28,r*1.28);
  }
  const jarPath=(x,W,H,k,pad)=>{
    const R=36*k+pad,l=-pad,t=-4,b=H+pad,rr=W+pad;
    x.beginPath();x.moveTo(l,t);x.lineTo(l,b-R);x.arcTo(l,b,l+R,b,R);x.lineTo(rr-R,b);x.arcTo(rr,b,rr,b-R,R);x.lineTo(rr,t);
  };
  function jarBack(x,W,H,k){
    x.translate(40,40);
    x.fillStyle='#7A3B6A30';x.beginPath();x.ellipse(W/2,H+16,W*.53,14,0,0,7);x.fill();
    // 外層玻璃
    let g=x.createLinearGradient(-12,0,W+12,0);
    g.addColorStop(0,jar[0]);g.addColorStop(.06,jar[2]);g.addColorStop(.5,jar[1]);g.addColorStop(.94,jar[2]);g.addColorStop(1,jar[3]);
    jarPath(x,W,H,k,12);x.fillStyle=g;x.fill();x.strokeStyle=INK;x.lineWidth=4;x.lineJoin='round';x.stroke();
    // 裡面
    g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,jar[4]);g.addColorStop(.55,jar[5]);g.addColorStop(1,jar[6]);
    jarPath(x,W,H,k,0);x.fillStyle=g;x.fill();x.strokeStyle='#fff';x.lineWidth=3;x.stroke();
    // 背面的斜光和小愛心
    x.save();jarPath(x,W,H,k,0);x.clip();
    x.fillStyle='#ffffff5c';
    for(const [a,b] of [[.1,.3],[.36,.43]]){x.beginPath();x.moveTo(W*a+H*.3,0);x.lineTo(W*b+H*.3,0);x.lineTo(W*b-H*.12,H);x.lineTo(W*a-H*.12,H);x.fill()}
    x.fillStyle=jar[9];
    for(const [px,py,r] of [[.2,.24,.045],[.78,.17,.035],[.5,.42,.05],[.86,.55,.04],[.15,.63,.035],[.62,.76,.045],[.34,.88,.035]]){
      const q=W*r,hx=W*px,hy=H*py;
      x.beginPath();x.moveTo(hx,hy+q*.8);x.bezierCurveTo(hx-q*1.3,hy-q*.1,hx-q*.6,hy-q,hx,hy-q*.35);x.bezierCurveTo(hx+q*.6,hy-q,hx+q*1.3,hy-q*.1,hx,hy+q*.8);x.fill();
    }
    x.restore();
    // 罐口後緣
    x.fillStyle=jar[7];x.strokeStyle=INK;x.lineWidth=4;
    x.beginPath();x.ellipse(W/2,-4,W/2+17,11,0,0,7);x.fill();x.stroke();
    x.fillStyle=jar[8];x.beginPath();x.ellipse(W/2,-3,W/2+6,6,0,0,7);x.fill();
  }
  function jarFront(x,W,H,k){
    x.translate(40,40);
    // 玻璃反光
    x.lineCap='round';x.strokeStyle='#ffffffb0';x.lineWidth=Math.max(7,W*.028);
    x.beginPath();x.moveTo(W*.045,H*.14);x.lineTo(W*.045,H*.52);x.stroke();
    x.beginPath();x.moveTo(W*.045,H*.6);x.lineTo(W*.045,H*.63);x.stroke();
    x.strokeStyle='#ffffff66';x.lineWidth=Math.max(4,W*.014);
    x.beginPath();x.moveTo(W*.965,H*.3);x.lineTo(W*.965,H-40*k);x.stroke();
    x.strokeStyle='#ffffff90';x.beginPath();x.arc(36*k,H-36*k,30*k,Math.PI*.62,Math.PI*.85);x.stroke();
    // 罐口前緣：下半圈的厚邊
    x.beginPath();x.ellipse(W/2,-4,W/2+17,11,0,0,Math.PI);x.lineTo(-17,6);x.ellipse(W/2,6,W/2+17,11,0,Math.PI,0,true);x.closePath();
    const g=x.createLinearGradient(-17,0,W+17,0);g.addColorStop(0,jar[0]);g.addColorStop(.2,jar[2]);g.addColorStop(.35,jar[1]);g.addColorStop(1,jar[3]);
    x.fillStyle=g;x.fill();x.strokeStyle=INK;x.lineWidth=4;x.lineJoin='round';x.stroke();
    x.strokeStyle='#ffffffa0';x.lineWidth=3;x.beginPath();x.ellipse(W/2,1,W/2+14,11,0,Math.PI*.12,Math.PI*.88);x.stroke();
  }
  function cloud(x,R){
    const w=R*1.6,h=R*.8,puffs=[[.18,.57,.13],[.35,.39,.165],[.57,.37,.18],[.82,.57,.14],[.35,.62,.145],[.5,.63,.16],[.66,.62,.15]];
    const all=()=>{x.beginPath();for(const [a,b,r] of puffs){x.moveTo(w*(a+r),h*b);x.arc(w*a,h*b,w*r,0,7)}};
    x.strokeStyle=INK;x.lineWidth=Math.max(5,R*.065);all();x.stroke();
    const g=x.createLinearGradient(0,h*.1,0,h*.95);g.addColorStop(0,'#fff');g.addColorStop(.6,'#FFF3F8');g.addColorStop(1,'#FFC7DD');
    x.fillStyle=g;all();x.fill();
  }
  function paw(c,x,y,r,rot){
    c.save();c.translate(x,y);c.rotate(rot);
    c.fillStyle='#FFF1DC';c.strokeStyle=INK;c.lineWidth=Math.max(2.5,r*.24);
    c.beginPath();c.ellipse(0,0,r*.82,r,0,0,7);c.fill();c.stroke();
    c.lineWidth=Math.max(1.5,r*.15);c.lineCap='round';
    for(const k of [-.28,.28]){c.beginPath();c.moveTo(r*k,r*.35);c.lineTo(r*k,r*.75);c.stroke()}
    c.restore();
  }
  // 先把會用到的圖載好，合成的瞬間才不會閃一下
  for(let l=1;l<=lv.n;l++)FX.sprite(orbId(l));
  FX.sprite('ruby_cheer');
  return bubbleGame(stage,done,skin);
};
GAMES.merge.lines=['瓢蟲','小老鼠','小鳥','露比'];
