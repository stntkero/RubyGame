// 插蠟燭：點一下，杯子蛋糕把蠟燭彈到慢慢轉的大蛋糕上；撞到別根就彈開再來一次，全部插好就一根一根點亮、露比吹熄
const CANDLE_CAKES=[
  {cloth:['#FFF4F8','#FFC4DA'],side:'#F27FA9',top:'#FFF4E2',drip:'#FFC2D9',rose:'#FFFFFF',plate:['#BFE9FF','#FFFFFF'],mid:'strawberry'},
  {cloth:['#F1FBF6','#B5EBD2'],side:'#8A5638',top:'#B97A52',drip:'#FFF4E6',rose:'#FFD0E2',plate:['#FFD98A','#FFFDF2'],mid:'cherries'},
  {cloth:['#F2F7FF','#BFDDFF'],side:'#F2B93B',top:'#FFE78F',drip:'#FFFDF4',rose:'#FFFFFF',plate:['#FFB7D2','#FFFFFF'],mid:'blossom'},
  {cloth:['#FFF8EA','#FFDDA6'],side:'#8F78E0',top:'#E5DBFF',drip:'#B9A2FF',rose:'#FFFFFF',plate:['#A9E7C6','#FFFFFF'],mid:'donut'},
  {cloth:['#F7F2FF','#DACBFF'],side:'#76B84C',top:'#E6F6C9',drip:'#A8DC78',rose:'#FFFFFF',plate:['#FFC4DA','#FFFFFF'],mid:'sunflower'},
  {cloth:['#EFFBFF','#B4E9F5'],side:'#E2546F',top:'#FFC2CC',drip:'#FFFAF2',rose:'#FFE3A0',plate:['#D7C4FF','#FFFFFF'],mid:'cookie'}
];
const CANDLE_COLORS=['#FF7AA8','#4FB4FF','#FFC93C','#5FCF96','#A982FF','#FF9A4D'];
const CANDLE_TAU=Math.PI*2;
// n：要插幾根；pre：先插好幾根；speed：轉速（弧度／秒）；wave：忽快忽慢的程度，超過 1 會倒轉；snap／perfect：離奶油花多近會吸上去／算完美
function candleLevel(L){
  const k=Math.max(0,Math.min(10,L-2));
  return {n:[5,6,6,7,7,8,8,9,9,10,10][k],pre:[0,0,0,1,1,2,2,3,3,4,4][k],speed:.5+k*.06,wave:[0,0,0,.45,.5,.8,.9,1.3,1.4,1.5,1.6][k],freq:.8+k*.05,
    snap:[.8,.66,.55,.34,.3,.26,.24,.22,.2,.18,.16][k],perfect:.2-k*.009,guide:k<5};
}
// 蛋糕在 t 秒時轉了多少
function candleAngle(lv,t){return lv.speed*t+lv.wave*lv.speed/lv.freq*Math.sin(lv.freq*t)}
function candleDiff(a,b){return Math.abs((((a-b)%CANDLE_TAU)+CANDLE_TAU*1.5)%CANDLE_TAU-CANDLE_TAU/2)}
function candleNear(list,a){return list.reduce((m,x)=>Math.min(m,candleDiff(x,a)),Infinity)}
// 兩根至少隔多遠；快插滿的時候允許近一點，所以一定還有地方可以插
function candleGap(list){
  const s=list.map(a=>((a%CANDLE_TAU)+CANDLE_TAU)%CANDLE_TAU).sort((a,b)=>a-b);
  const room=s.reduce((m,a,i)=>Math.max(m,(i?a-s[i-1]:a+CANDLE_TAU-s.at(-1))),s.length?0:CANDLE_TAU);
  return Math.min(.26,room*.36);
}
// 奶油花（要插的位置）和先插好的位置，平均排一圈
function candleSlots(lv){
  const m=lv.n+lv.pre,pre=new Set(Array.from({length:lv.pre},(_,j)=>Math.round(j*m/lv.pre)%m)),at=i=>i*CANDLE_TAU/m;
  const all=Array.from({length:m},(_,i)=>i);
  return {pre:all.filter(i=>pre.has(i)).map(at),roses:all.filter(i=>!pre.has(i)).map(at)};
}
// 打中角度 a（蛋糕上的角度）：撞到、吸到奶油花、或插在打中的地方
function candleHit(stuck,roses,a,lv){
  const gap=candleGap(stuck),near=candleNear(stuck,a);
  if(near<gap)return {kind:'bump',i:stuck.findIndex(x=>candleDiff(x,a)===near)};
  const free=roses.filter(r=>candleNear(stuck,r)>=gap).sort((x,y)=>candleDiff(x,a)-candleDiff(y,a))[0];
  if(free===undefined||candleDiff(free,a)>lv.snap)return {kind:'plain',a};
  return {kind:candleDiff(free,a)<=lv.perfect?'perfect':'good',a:free};
}
// 要插的東西：大部分是蠟燭（最後要點亮），後面的關卡夾幾顆草莓和棒棒糖
function candleKinds(n,L){return Array.from({length:n},(_,i)=>L>3&&i%4===1?'strawberry':L>4&&i%4===3?'lollipop':'candle')}
GAMES.candle = function(stage,L,done){
  const lv=candleLevel(L),INK='#2F3A68',TAU=CANDLE_TAU,FLY=.17,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const skin=CANDLE_CAKES[(L-2+(diff-1)*2)%CANDLE_CAKES.length],spinDir=Math.random()<.5?1:-1,{pre,roses}=candleSlots(lv);
  const root=div('g-candle'),view=div('g-candle-view'),cv=FX.canvas(view),c=cv.ctx;
  root.append(view);stage.append(root);
  const isDark=()=>{const t=document.documentElement.dataset.theme;return t==='dark'||(t!=='light'&&matchMedia('(prefers-color-scheme:dark)').matches)};
  const kinds=shuffle(candleKinds(lv.n,L));
  const colors=shuffle(CANDLE_COLORS);
  const make=(i,kind)=>({kind,col:colors[i%colors.length]});
  // 版面：R 蛋糕半徑、phi 蠟燭從哪個方向飛過來、gun 杯子蛋糕的位置
  let box={x:0,y:0,w:1,h:1},R=1,cx=0,cy=0,phi=Math.PI/2,gun={x:0,y:0},G=1,S=1,ruby={x:0,y:0},mug={x:0,y:0,s:1};
  let t=0,shots=0,combo=0,state='ready',loadK=0,recoil=0,cheer=0,oops=0,kick=0,kickV=0,shot=null,finished=false,blow=0,hop=0,dim=0,idle=0,wish=null;
  const stuck=pre.map((a,i)=>({...make(i+3,'candle'),a,from:a,age:9,wob:0,lit:0,smoke:0}));
  const bounced=[],sparks=[],treats=shuffle(['cupcake','donut','candy','icecream','cookie','cherries','balloon']).slice(0,4),bloom=clamp(TAU*2/(lv.n+lv.pre),.72,1);
  const turn=(ahead=0)=>spinDir*candleAngle(lv,t+ahead);
  const angles=()=>stuck.map(s=>s.a);
  const item=()=>make(shots,kinds[shots]);

  /* ---------- 畫好存起來的圖 ---------- */
  const cache=new Map();
  function pic(key,w,h,paint){
    let p=cache.get(key);
    if(!p){
      p=document.createElement('canvas');p.w=Math.ceil(w);p.h=Math.ceil(h);p.width=p.w*2;p.height=p.h*2;
      const x=p.getContext('2d');x.scale(2,2);x.lineJoin=x.lineCap='round';x.strokeStyle=INK;paint(x);cache.set(key,p);
    }
    return p;
  }
  const disc=(x,r,fill,line)=>{x.beginPath();x.arc(0,0,r,0,7);x.fillStyle=fill;x.fill();if(line){x.lineWidth=line;x.strokeStyle=INK;x.stroke()}};
  // 桌布：格子＋散落的彩紙
  const clothPic=()=>pic('cloth',cv.w,cv.h,x=>{
    const [a,b]=skin.cloth,q=clamp(cv.w*.1,34,64),dots=['#FF7AA8','#FFC93C','#4FB4FF','#5FCF96','#A982FF'];
    x.fillStyle=a;x.fillRect(0,0,cv.w,cv.h);x.globalAlpha=.55;x.fillStyle=b;
    for(let i=-1;i*q*2<cv.w;i++)x.fillRect(i*q*2+q*.4,0,q,cv.h);
    for(let i=-1;i*q*2<cv.h;i++)x.fillRect(0,i*q*2+q*.2,cv.w,q);
    x.globalAlpha=.8;
    for(let i=0;i<34;i++){
      const px=cv.w*((i*.61803+.13)%1),py=cv.h*((i*.75488+.07)%1);
      x.save();x.translate(px,py);x.rotate(i);x.fillStyle=dots[i%5];i%3?FX.round(x,-6,-2.5,12,5,2.5):(x.beginPath(),x.arc(0,0,3.6,0,7));x.fill();x.restore();
    }
    x.globalAlpha=1;
    const g=x.createRadialGradient(cx,cy,R,cx,cy,Math.max(cv.w,cv.h)*.8);g.addColorStop(0,'#ffffff70');g.addColorStop(.5,'#ffffff00');g.addColorStop(1,'#8a2e5f2e');
    x.fillStyle=g;x.fillRect(0,0,cv.w,cv.h);
    if(isDark()){x.globalCompositeOperation='multiply';x.fillStyle='#5A4A9C';x.fillRect(0,0,cv.w,cv.h)}
  });
  // 跟著轉的盤子
  const platePic=()=>pic('plate',R*2.9,R*2.9,x=>{
    x.translate(R*1.45,R*1.45);
    const n=24;x.lineWidth=3;
    for(let i=0;i<n;i++){const a=i*TAU/n;x.save();x.rotate(a);x.translate(R*1.25,0);disc(x,R*.15,skin.plate[i%2],3);x.restore()}
    disc(x,R*1.27,skin.plate[1]);
    for(let i=0;i<n;i++){const a=(i+.5)*TAU/n;x.save();x.rotate(a);x.translate(R*1.17,0);disc(x,R*.035,skin.plate[0]);x.restore()}
    x.beginPath();x.arc(0,0,R*1.1,0,7);x.lineWidth=R*.03;x.strokeStyle=skin.plate[0];x.stroke();
  });
  // 一朵擠花；hole：還沒插東西，中間留一個洞
  const rosePic=hole=>pic('rose'+hole,R*.5,R*.5,x=>{
    const r=R*.17;x.translate(R*.25,R*.25);
    x.lineWidth=2.5;x.fillStyle=skin.rose;
    x.beginPath();for(let i=0;i<7;i++){const a=i*TAU/7;x.moveTo(Math.cos(a)*r*.72+r*.42,Math.sin(a)*r*.72);x.arc(Math.cos(a)*r*.72,Math.sin(a)*r*.72,r*.42,0,7)}x.stroke();x.fill();
    disc(x,r*.8,skin.rose);
    x.strokeStyle='#2f3a6838';x.lineWidth=2;for(let i=0;i<7;i++){const a=i*TAU/7+.3;x.beginPath();x.moveTo(Math.cos(a)*r*.4,Math.sin(a)*r*.4);x.quadraticCurveTo(Math.cos(a+.5)*r*.7,Math.sin(a+.5)*r*.7,Math.cos(a+.45)*r*.98,Math.sin(a+.45)*r*.98);x.stroke()}
    x.fillStyle='#ffffffcc';x.beginPath();x.ellipse(-r*.4,-r*.5,r*.26,r*.15,-.7,0,7);x.fill();
    if(hole){disc(x,r*.44,'#8A4B5E');x.beginPath();x.arc(0,r*.06,r*.36,0,7);x.fillStyle='#5E2C46';x.fill()}
    else{x.beginPath();x.arc(0,0,r*.34,.4,5.4);x.strokeStyle='#2f3a6838';x.stroke()}
  });
  // 蛋糕正面：側邊、滴下來的奶油、一圈珍珠、彩糖、中間的擠花
  const cakePic=()=>pic('cake',R*2.2,R*2.2,x=>{
    x.translate(R*1.1,R*1.1);
    disc(x,R,skin.side,3.5);
    x.save();x.globalAlpha=.25;x.strokeStyle='#fff';x.lineWidth=R*.03;x.beginPath();x.arc(0,0,R*.955,0,7);x.stroke();x.restore();
    const n=18,wave=()=>{x.beginPath();for(let i=0;i<=240;i++){const a=i/240*TAU,u=Math.sin(a*n/2),k=.885+.065*Math.pow(Math.abs(u),.6)*(1+.35*Math.sin(a*5));x.lineTo(Math.cos(a)*R*k,Math.sin(a)*R*k)}x.closePath()};
    wave();x.fillStyle=skin.drip;x.fill();x.lineWidth=2.5;x.strokeStyle=INK;x.stroke();
    disc(x,R*.69,skin.top,2.5);
    x.save();x.globalAlpha=.5;x.strokeStyle='#fff';x.lineWidth=R*.025;x.beginPath();x.arc(0,0,R*.655,0,7);x.stroke();x.restore();
    const cols=CANDLE_COLORS;
    for(let i=0;i<30;i++){
      const a=i*2.39996,r=R*(.36+.27*((i*.618)%1));x.save();x.translate(Math.cos(a)*r,Math.sin(a)*r);x.rotate(i*1.3);
      x.fillStyle=cols[i%cols.length];FX.round(x,-R*.042,-R*.017,R*.084,R*.034,R*.017);x.fill();x.lineWidth=1.2;x.strokeStyle='#2f3a6870';x.stroke();x.restore();
    }
    for(let i=0;i<8;i++){const a=i*TAU/8;x.save();x.rotate(a);x.translate(R*.27,0);disc(x,R*.1,skin.rose,2.2);x.fillStyle='#ffffffb0';x.beginPath();x.arc(-R*.03,-R*.03,R*.03,0,7);x.fill();x.beginPath();x.arc(0,0,R*.05,.5,4.6);x.lineWidth=1.6;x.strokeStyle='#2f3a6840';x.stroke();x.restore()}
    disc(x,R*.24,skin.rose);
  });
  // 不跟著轉的光影，蓋在蛋糕上面
  const shinePic=()=>pic('shine',R*2.2,R*2.2,x=>{
    x.translate(R*1.1,R*1.1);x.beginPath();x.arc(0,0,R*.98,0,7);x.clip();
    const g=x.createRadialGradient(-R*.4,-R*.45,R*.1,0,0,R*1.05);g.addColorStop(0,'#ffffff80');g.addColorStop(.45,'#ffffff00');g.addColorStop(.8,'#7a2e5f0c');g.addColorStop(1,'#7a2e5f4d');
    x.fillStyle=g;x.fillRect(-R,-R,R*2,R*2);
    x.strokeStyle='#ffffff90';x.lineWidth=R*.05;x.lineCap='round';x.beginPath();x.arc(0,0,R*.8,-2.6,-1.9);x.stroke();x.beginPath();x.arc(0,0,R*.8,-1.72,-1.62);x.stroke();
  });
  const LEN=.56;
  const candlePic=col=>pic('candle'+col,R*.3,R*LEN+12,x=>{
    const w=R*.15,h=R*LEN;x.translate(R*.15,h+6);
    const stick=()=>FX.round(x,-w/2,-h,w,h,w*.4);
    x.lineWidth=2.5;x.beginPath();x.moveTo(0,-h);x.lineTo(0,-h-5);x.stroke();
    stick();x.fillStyle=col;x.fill();x.save();x.clip();x.fillStyle='#ffffffd9';
    for(let i=-1;i<5;i++){const y=-h+i*w*1.15;x.beginPath();x.moveTo(-w/2,y+w*.8);x.lineTo(w/2,y);x.lineTo(w/2,y+w*.5);x.lineTo(-w/2,y+w*1.3);x.fill()}
    x.fillStyle='#2f3a6826';x.fillRect(w*.18,-h,w*.4,h);x.fillStyle='#ffffff80';x.fillRect(-w*.38,-h,w*.16,h);x.restore();
    stick();x.lineWidth=2.5;x.strokeStyle=INK;x.stroke();
  });
  const cupPic=()=>pic('cup',G*1.3,G*1.5,x=>{
    x.translate(G*.65,G*.62);x.lineWidth=3;
    const cup=()=>{x.beginPath();x.moveTo(-G*.46,0);x.lineTo(G*.46,0);x.lineTo(G*.33,G*.62);x.quadraticCurveTo(0,G*.72,-G*.33,G*.62);x.closePath()};
    cup();x.fillStyle='#FF9EC0';x.fill();x.save();x.clip();x.fillStyle='#FFE3EE';for(let i=-3;i<=3;i+=2){x.beginPath();x.moveTo(i*G*.14-G*.07,0);x.lineTo(i*G*.14+G*.07,0);x.lineTo(i*G*.1+G*.05,G*.75);x.lineTo(i*G*.1-G*.05,G*.75);x.fill()}x.fillStyle='#7a2e5f22';x.fillRect(G*.16,0,G*.4,G*.75);x.restore();
    cup();x.strokeStyle=INK;x.stroke();
    const roll=(y,w,h,m)=>{x.beginPath();for(let i=0;i<m;i++){const a=-w+w*2*(i+.5)/m;x.moveTo(a+h,y);x.arc(a,y,h,0,7)}x.lineWidth=6;x.stroke();x.fillStyle='#FFF3F8';x.fill();x.fillStyle='#FFD3E4';for(let i=0;i<m;i++){const a=-w+w*2*(i+.5)/m;x.beginPath();x.ellipse(a+h*.12,y+h*.42,h*.62,h*.34,0,0,7);x.fill()}x.fillStyle='#fff';for(let i=0;i<m;i++){const a=-w+w*2*(i+.5)/m;x.beginPath();x.ellipse(a-h*.3,y-h*.35,h*.28,h*.2,-.5,0,7);x.fill()}};
    roll(-G*.02,G*.5,G*.15,5);roll(-G*.2,G*.32,G*.13,3);
    x.lineCap='round';x.lineWidth=2.5;
    for(const d of [-1,1]){x.fillStyle=INK;x.beginPath();x.arc(d*G*.15,G*.24,G*.042,0,7);x.fill();x.fillStyle='#FF5A8A90';x.beginPath();x.ellipse(d*G*.26,G*.33,G*.06,G*.035,0,0,7);x.fill()}
    x.beginPath();x.arc(0,G*.27,G*.07,.2,Math.PI-.2);x.stroke();
  });
  const mugPic=()=>pic('mug',mug.s*1.6,mug.s*1.1,x=>{
    const w=mug.s*.5,h=mug.s*.82;x.translate(mug.s*.8,4);x.lineWidth=3;
    x.beginPath();x.moveTo(w,h*.22);x.bezierCurveTo(w*1.6,h*.2,w*1.6,h*.8,w*.94,h*.74);x.lineWidth=9;x.strokeStyle=INK;x.stroke();x.lineWidth=4;x.strokeStyle='#9FD8FF';x.stroke();
    const body=()=>{x.beginPath();x.moveTo(-w,0);x.lineTo(w,0);x.lineTo(w*.88,h*.9);x.quadraticCurveTo(w*.86,h,w*.7,h);x.lineTo(-w*.7,h);x.quadraticCurveTo(-w*.86,h,-w*.88,h*.9);x.closePath()};
    body();const g=x.createLinearGradient(-w,0,w,0);g.addColorStop(0,'#8FD0FF');g.addColorStop(.3,'#CDEBFF');g.addColorStop(1,'#74BDF5');x.fillStyle=g;x.fill();x.lineWidth=3;x.strokeStyle=INK;x.stroke();
    x.save();x.translate(0,h*.55);x.fillStyle='#FF7AA8';const r=w*.34;x.beginPath();x.moveTo(0,r*.85);x.bezierCurveTo(-r*1.4,-r*.1,-r*.6,-r*1.1,0,-r*.35);x.bezierCurveTo(r*.6,-r*1.1,r*1.4,-r*.1,0,r*.85);x.fill();x.lineWidth=2.5;x.stroke();x.restore();
  });
  function flame(r,f,lean){
    c.save();c.rotate(lean);c.scale(1,f);
    const g=pic('halo',r*9,r*9,x=>{const q=x.createRadialGradient(r*4.5,r*4.5,r*.5,r*4.5,r*4.5,r*4.5);q.addColorStop(0,'#FFE9A0e0');q.addColorStop(.4,'#FFD06A60');q.addColorStop(1,'#FFD06A00');x.fillStyle=q;x.fillRect(0,0,r*9,r*9)});
    c.drawImage(g,-r*4.5,-r*5.6,r*9,r*9);
    const drop=(k,col)=>{c.fillStyle=col;c.beginPath();c.moveTo(0,-r*2.5*k);c.bezierCurveTo(r*1.25*k,-r*1.1*k,r*k,0,0,0);c.bezierCurveTo(-r*k,0,-r*1.25*k,-r*1.1*k,0,-r*2.5*k);c.fill()};
    drop(1.15,INK);drop(1,'#FF9D3C');drop(.6,'#FFE36B');c.restore();
  }
  // 一根蠟燭／草莓／棒棒糖：原點是插進去的那一端，往上（-y）長
  function drawItem(o,k=1){
    if(o.kind==='candle'){const p=candlePic(o.col);c.drawImage(p,-p.w/2*k,-(p.h-6)*k,p.w*k,p.h*k)}
    else if(o.kind==='strawberry')FX.draw(c,'strawberry',0,-R*.24*k,R*.5*k);
    else FX.draw(c,'lollipop',0,-R*.3*k,R*.62*k,-.4);
  }

  /* ---------- 玩 ---------- */
  const aim=()=>[cx+Math.cos(phi)*R*.9,cy+Math.sin(phi)*R*.9];
  function tap(x,y){
    FX.ring([x,y],{color:'#FFFFFF',r:34,w:5,life:.3});
    if(state==='light'){strike(x,y);return}
    if(state!=='ready'){sfx.pop();return}
    shot={...item(),k:0};state='fly';recoil=1;
    sfx.whoosh();tone(520,.1,'triangle',0,.16);tone(980,.12,'sine',.04,.12);buzz(15);
    FX.burst([gun.x-Math.cos(phi)*G*.25,gun.y-Math.sin(phi)*G*.25],{n:8,shape:'dot',colors:['#fff','#FFE3EE'],speed:170,size:6,life:.45});
  }
  function arrive(){
    const a=phi-turn(),r=candleHit(angles(),roses,a,lv),at=aim();
    kickV-=r.kind==='bump'?240:520;
    if(r.kind==='bump'){
      const hit=stuck[r.i];hit.wob=1;combo=0;oops=1;
      bounced.push({...shot,x:at[0]+Math.cos(phi)*R*.4,y:at[1]+Math.sin(phi)*R*.4,vx:Math.cos(phi)*260+(Math.random()<.5?-1:1)*(120+Math.random()*120),vy:-420,rot:phi-Math.PI/2,vr:(Math.random()<.5?-1:1)*13});
      sfx.bonk();tone(1250,.09,'triangle',.02,.12);tone(1660,.12,'triangle',.08,.1);buzz(25);
      FX.ring(at,{color:'#FFFFFF',r:R*.5,w:7,life:.35});FX.burst(at,{n:10,shape:'star',colors:['#fff','#FFE36B'],speed:260,size:7,life:.5});
    }else{
      const s={...shot,a:r.a,from:a,age:0,wob:1,lit:0,smoke:0};
      stuck.push(s);shots++;combo=r.kind==='perfect'?combo+1:0;cheer=1;
      sfx.thud();noise(.14,{type:'bandpass',from:900,to:300,q:1,vol:.12});sfx.note(Math.min(11,shots-1),.24);buzz(r.kind==='perfect'?30:22);
      FX.burst(at,{n:16,shape:'dot',colors:[skin.rose,skin.drip,'#FFFFFF'],speed:300,size:8,life:.7,up:60});
      FX.ring(at,{color:r.kind==='plain'?'#FFFFFF':'#FFD35C',r:R*.6,w:r.kind==='perfect'?12:7,life:.45});
      if(r.kind==='perfect'){sfx.sparkle();FX.burst(at,{n:Math.min(24,8+combo*4),shape:'star',colors:['#FFD35C','#FFF3B0','#FF9EC0'],speed:340,size:8,life:.9})}
      for(const q of stuck)if(q!==s&&candleDiff(q.a,s.a)<.9)q.wob=Math.max(q.wob,.45);
    }
    shot=null;
    if(shots===lv.n){finish();return}
    state='load';loadK=0;FX.after(120,()=>sfx.bubble());
  }
  // 點火：點一下，小火苗從杯子蛋糕飛去點亮一根（點在哪根旁邊就點哪根）；不點也會自己慢慢亮起來
  const tip=s=>{const a=turn()+s.a;return [cx+Math.cos(a)*R*(.83+LEN),cy+Math.sin(a)*R*(.83+LEN)]};
  const unlit=()=>stuck.filter(s=>s.kind==='candle'&&!s.lit&&!s.spark);
  const closest=(list,x,y)=>list.reduce((m,s)=>{const [a,b]=tip(s),d=Math.hypot(a-x,b-y);return d<m.d?{s,d}:m},{s:null,d:1e9});
  function finish(){state='light';idle=3;cheer=1;sfx.chime(1)}
  function strike(x,y){
    const list=unlit();
    idle=2.6;
    if(!list.length){sfx.pop();return}
    let best=closest(list,x,y);
    if(best.d>R*.45)best=closest(list,...aim());
    best.s.spark=true;sparks.push({s:best.s,k:0});recoil=.7;
    noise(.16,{type:'highpass',from:2400,to:5200,vol:.06});tone(660,.08,'triangle',0,.1);buzz(15);
  }
  function ignite(s){
    const n=stuck.filter(q=>q.lit).length;
    s.lit=1;s.wob=.6;sfx.note(Math.min(11,n),.28);tone(1800,.05,'sine',0,.06);buzz(18);
    FX.burst(tip(s),{n:9,shape:'star',colors:['#FFD35C','#FFF3B0','#FF9EC0'],speed:190,size:6,life:.6});
    if(state==='light'&&!unlit().length&&!sparks.length){state='end';FX.after(380,blowOut)}
  }
  // 收尾：露比呼一口氣吹熄 → 大家跳起來
  function blowOut(){
    finished=true;say('吹蠟燭囉！');
    const list=stuck.filter(s=>s.lit).sort((a,b)=>((a.a%TAU)+TAU)%TAU-((b.a%TAU)+TAU)%TAU),t1=450;
    FX.after(t1,()=>{blow=1;noise(.6,{type:'bandpass',from:700,to:1900,q:.8,vol:.2});buzz(30)});
    list.forEach((s,i)=>FX.after(t1+140+i*350/list.length,()=>{s.lit=0;s.smoke=1;s.wob=1;tone(420-i*12,.08,'sine',0,.08)}));
    FX.after(t1+620,()=>{
      blow=0;hop=1;cheer=1.6;sfx.chime(3);sfx.sparkle();
      for(const s of stuck)s.wob=1;
      for(let i=0;i<5;i++){const a=i*TAU/5;FX.burst([cx+Math.cos(a)*R,cy+Math.sin(a)*R],{n:12,shape:i%2?'heart':'star',speed:340,size:9,life:1})}
      FX.ring([cx,cy],{color:'#FFD35C',r:R*1.7,w:14,life:.7});
    });
    FX.after(t1+1150,done);
  }
  function step(dt){
    const damp=r=>Math.exp(-dt*r);
    t+=dt*(state==='light'||state==='end'?.5:1);
    kickV+=(-340*kick-15*kickV)*dt;kick+=kickV*dt;
    recoil*=damp(7);cheer=Math.max(0,cheer-dt);oops=Math.max(0,oops-dt*1.5);blow*=damp(1.9);hop=Math.max(0,hop-dt*.8);
    dim+=((stuck.some(s=>s.lit)?1:0)-dim)*(1-damp(5));
    for(const s of stuck){s.age+=dt;s.wob*=damp(3.2);if(s.smoke>0)s.smoke=Math.max(0,s.smoke-dt*1.1)}
    for(const b of bounced){b.vy+=1500*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.rot+=b.vr*dt}
    while(bounced[0]&&bounced[0].y>cv.h+R)bounced.shift();
    if(state==='fly'){shot.k=Math.min(1,shot.k+dt/FLY);if(shot.k>=1)arrive()}
    if(state==='light'&&(idle-=dt)<=0&&unlit().length){strike(...aim());idle=.6}
    for(const p of sparks)p.k+=dt/.24;
    while(sparks[0]?.k>=1)ignite(sparks.shift().s);
    if(state==='load'){loadK=Math.min(1,loadK+dt/.2);if(loadK>=1)state='ready'}
  }

  /* ---------- 畫 ---------- */
  const wobble=s=>reduceMotion?0:s.wob*Math.sin(s.age*26+s.a*3)*.16;
  function drawCake(){
    const th=turn(),squash=clamp(kick*.004,-.06,.06),jump=hop&&!reduceMotion?Math.abs(Math.sin(hop*12))*R*.1:0;
    c.save();c.translate(cx+Math.cos(phi)*kick,cy+Math.sin(phi)*kick-jump);
    c.fillStyle='#2f3a6830';c.beginPath();c.ellipse(0,R*.12+jump,R*1.36,R*1.36,0,0,7);c.fill();
    c.rotate(phi);c.scale(1+squash,1-squash);c.rotate(-phi);
    c.save();c.rotate(th);
    const pl=platePic();c.drawImage(pl,-pl.w/2,-pl.h/2,pl.w,pl.h);
    c.restore();
    c.fillStyle='#2f3a6838';c.beginPath();c.arc(0,R*.07,R*1.02,0,7);c.fill();
    c.save();c.rotate(th);
    const ck=cakePic();c.drawImage(ck,-ck.w/2,-ck.h/2,ck.w,ck.h);
    FX.draw(c,skin.mid,0,0,R*.5);
    c.restore();
    const sh=shinePic();c.drawImage(sh,-sh.w/2,-sh.h/2,sh.w,sh.h);
    c.save();c.rotate(th);
    const used=angles(),rest=state==='light'||state==='end',puls=reduceMotion||rest?1:1+Math.sin(t*5)*.06,rf=rosePic(false),rh=rest?rf:rosePic(true);
    for(const a of roses){
      if(candleNear(used,a)<.02)continue;
      c.save();c.rotate(a);c.translate(R*.84,0);c.scale(puls*bloom,puls*bloom);c.drawImage(rh,-rh.w/2,-rh.h/2,rh.w,rh.h);c.restore();
    }
    for(const s of stuck){
      const k=FX.ease.back(clamp(s.age/.16,0,1)),d=((s.a-s.from+Math.PI*3)%TAU+TAU)%TAU-Math.PI,a=s.from+d*k;
      c.save();c.rotate(a);c.translate(R*.83,0);c.rotate(Math.PI/2+wobble(s));
      drawItem(s);
      if(s.kind==='candle'){
        c.translate(0,-R*LEN-5);
        if(s.lit){flame(R*.1,1+Math.sin(t*19+s.a*7)*.1,blow>.4?Math.sin(t*60)*.4:0)}
        if(s.smoke>0){c.globalAlpha=s.smoke*.7;c.fillStyle='#FFFFFF';for(let i=0;i<3;i++){c.beginPath();c.arc(Math.sin(i*2+s.smoke*6)*R*.05,-(1-s.smoke)*R*(.3+i*.14),R*(.04+.05*(1-s.smoke)),0,7);c.fill()}c.globalAlpha=1}
      }
      c.restore();
      const pop=1+Math.max(0,.5-s.age)*.9*Math.abs(Math.cos(s.age*18));
      c.save();c.rotate(a);c.translate(R*.84,0);c.scale(pop*bloom*.85,pop*bloom*.85);c.drawImage(rf,-rf.w/2,-rf.h/2,rf.w,rf.h);c.restore();
    }
    c.restore();c.restore();
  }
  // 四個角落的小點心，蠟燭插中的時候跟著跳一下
  function drawTreats(){
    const z=clamp(R*.56,40,120);
    treats.forEach((id,i)=>{
      const dx=i%2?1:-1,dy=i<2?-1:1,q=reduceMotion?0:Math.abs(kick)*.35+(hop?Math.abs(Math.sin(hop*12+i))*z*.2:0);
      const x=clamp(cx+dx*R*1.32,box.x+z*.6,box.x+box.w-z*.6),y=clamp(cy+dy*R*1.42,box.y+z*.62,box.y+box.h-z*.6);
      if(Math.hypot(x-cx,y-cy)<R*1.56+z*.36||Math.hypot(x-gun.x,y-gun.y)<G*.9)return;
      c.fillStyle='#2f3a6826';c.beginPath();c.ellipse(x,y+z*.44,z*.36,z*.1,0,0,7);c.fill();
      FX.draw(c,id,x,y-q,z,dx*.1);
    });
  }
  // 瞄準的小點點，一直往蛋糕跑；奶油花剛好轉到面前就變金色
  function drawAim(){
    if(!lv.guide||state!=='ready')return;
    const [ax,ay]=aim(),sx=gun.x-Math.cos(phi)*G*.9,sy=gun.y-Math.sin(phi)*G*.9,hot=good(FLY);
    for(let i=0;i<5;i++){
      const k=((reduceMotion?0:t*.9)+i/5)%1,x=sx+(ax-sx)*(.12+k*.62),y=sy+(ay-sy)*(.12+k*.62);
      c.globalAlpha=Math.sin(k*Math.PI);c.fillStyle=hot?'#FFC72E':'#FF7AA8';c.strokeStyle='#fff';c.lineWidth=3;
      c.save();c.translate(x,y);c.rotate(phi-Math.PI/2);c.beginPath();c.moveTo(0,-R*.075);c.lineTo(R*.085,R*.06);c.lineTo(-R*.085,R*.06);c.closePath();c.lineJoin='round';c.stroke();c.fill();c.restore();
    }
    c.globalAlpha=1;
  }
  function drawGun(){
    const sq=reduceMotion?0:recoil*Math.cos(recoil*9)*.2,back=recoil*G*.12;
    c.save();c.translate(gun.x+Math.cos(phi)*back,gun.y+Math.sin(phi)*back);c.rotate(phi-Math.PI/2);
    c.fillStyle='#2f3a6830';c.beginPath();c.ellipse(0,G*.66,G*.5,G*.12,0,0,7);c.fill();
    c.scale(1+sq,1-sq);
    if(state==='ready'||state==='load'){
      const k=state==='load'?FX.ease.back(loadK):1,bob=reduceMotion?0:Math.sin(t*4)*G*.025,hot=state==='ready'&&lv.guide&&good(FLY);
      c.save();c.translate(0,-G*.2+bob+(1-k)*G*.4);if(hot)c.scale(1.08,1.08);drawItem(item(),k);c.restore();
    }else if(state==='light'){
      // 大火柴
      const bob=reduceMotion?0:Math.sin(t*6)*G*.03,h=G*.5;
      c.save();c.translate(0,-G*.2+bob);c.lineCap='round';
      c.strokeStyle=INK;c.lineWidth=G*.15;c.beginPath();c.moveTo(0,0);c.lineTo(0,-h);c.stroke();
      c.strokeStyle='#F0C48A';c.lineWidth=G*.09;c.stroke();
      c.fillStyle='#FF5A6E';c.strokeStyle=INK;c.lineWidth=2.5;c.beginPath();c.ellipse(0,-h,G*.1,G*.13,0,0,7);c.fill();c.stroke();
      c.translate(0,-h-G*.05);flame(G*.17,1+Math.sin(t*34)*.1,reduceMotion?0:Math.sin(t*9)*.08);c.restore();
    }
    const p=cupPic();c.drawImage(p,-p.w/2,-G*.62,p.w,p.h);
    c.restore();
  }
  function drawShot(){
    if(shot){
      const k=shot.k,[ax,ay]=aim(),sx=gun.x-Math.cos(phi)*G*.2,sy=gun.y-Math.sin(phi)*G*.2;
      // 起飛時尖端朝蛋糕，飛的時候翻半圈，插進去時燭芯朝外
      for(let i=2;i>=0;i--){
        const q=clamp(k-i*.12,0,1);
        c.save();c.globalAlpha=i?.22:1;c.translate(sx+(ax-sx)*q,sy+(ay-sy)*q);c.rotate(phi-Math.PI/2+Math.PI*FX.ease.inOut(q));drawItem(shot);c.restore();
      }
    }
    for(const p of sparks){
      const k=FX.ease.inOut(Math.min(1,p.k)),[ax,ay]=tip(p.s),sx=gun.x-Math.cos(phi)*G*.8,sy=gun.y-Math.sin(phi)*G*.8;
      c.save();c.translate(sx+(ax-sx)*k,sy+(ay-sy)*k-Math.sin(k*Math.PI)*R*.3);flame(R*.12,1,0);c.restore();
    }
    for(const b of bounced){c.save();c.translate(b.x,b.y);c.rotate(b.rot);c.translate(0,R*.28);drawItem(b);c.restore()}
  }
  // 杯子裡剩幾根
  function drawMug(){
    const left=Math.max(0,lv.n-shots-1),s=mug.s;
    c.save();c.translate(mug.x,mug.y);
    c.fillStyle='#2f3a6830';c.beginPath();c.ellipse(0,s*.82,s*.55,s*.1,0,0,7);c.fill();
    for(let i=0;i<left;i++){
      const n=Math.max(1,left-1),u=left===1?0:i/n*2-1,o=make(shots+1+i,kinds[shots+1+i]);
      c.save();c.translate(u*s*.27,s*.4);c.rotate(u*.24);const q=s*.9/(R*LEN);
      if(o.kind==='candle'){const p=candlePic(o.col);c.drawImage(p,-p.w/2*q,-p.h*q,p.w*q,p.h*q)}
      else FX.draw(c,o.kind,0,-s*.5,s*.44,o.kind==='lollipop'?-.4:0);
      c.restore();
    }
    const p=mugPic();c.drawImage(p,-p.w/2,-4,p.w,p.h);c.restore();
  }
  function drawRuby(){
    const jump=reduceMotion?0:cheer>0?Math.abs(Math.sin(t*(finished?14:10)))*S*.12*Math.min(1,cheer):Math.sin(t*2.4)*2,puff=blow>.15?1+blow*.12:1;
    c.save();c.translate(ruby.x,ruby.y);
    c.fillStyle='#2f3a6830';c.beginPath();c.ellipse(0,S*.48,S*.34,S*.07,0,0,7);c.fill();
    c.translate(0,-jump);c.scale(puff,puff);FX.draw(c,blow>.15?'ruby_eat':cheer>0?'ruby_cheer':oops>0?'ruby_comfort':'ruby',0,0,S);c.restore();
    if(blow>.15){
      c.save();c.globalAlpha=Math.min(1,blow*1.6);c.strokeStyle='#FFFFFF';c.lineCap='round';c.lineWidth=S*.06;
      const sx=ruby.x+S*.2,sy=ruby.y-S*.12,dx=cx-sx,dy=cy+R*.4-sy,n=Math.hypot(dx,dy),k=(1-blow)*1.3;
      for(let i=-2;i<=2;i++){const q0=clamp(k+Math.abs(i)*.06,0,1),q1=clamp(q0+.28,0,1),ox=-dy/n*i*S*.26,oy=dx/n*i*S*.26;c.beginPath();c.moveTo(sx+dx*q0+ox*(.4+q0),sy+dy*q0+oy*(.4+q0));c.quadraticCurveTo(sx+dx*(q0+q1)/2+ox,sy+dy*(q0+q1)/2+oy-S*.08,sx+dx*q1+ox*(.4+q1),sy+dy*q1+oy*(.4+q1));c.stroke()}
      c.restore();
    }
  }
  function draw(){
    c.drawImage(clothPic(),0,0,cv.w,cv.h);
    if(dim>.01){c.globalAlpha=dim*.62;c.fillStyle='#2A1E5C';c.fillRect(0,0,cv.w,cv.h);c.globalAlpha=1}
    drawTreats();drawAim();drawCake();drawRuby();drawMug();drawGun();drawShot();
  }

  /* ---------- 輸入、提示 ---------- */
  root.addEventListener('pointerdown',e=>{e.preventDefault();tap(e.clientX,e.clientY)});
  // 現在射出去會不會插到奶油花上
  const good=(ahead,tol=lv.perfect)=>{const a=phi-turn(ahead),list=angles();return candleHit(list,roses,a,lv).kind!=='bump'&&roses.some(r=>candleDiff(r,a)<=tol&&candleNear(list,r)>=candleGap(list))};
  const here=pointTarget(()=>cv.client(gun.x-Math.cos(phi)*G*.3,gun.y-Math.sin(phi)*G*.3));
  const wick=pointTarget(()=>cv.client(...tip(wish)));
  const light=()=>{if(state!=='light')return;wish=closest(unlit(),...aim()).s;return wish?{tap:wick}:undefined};
  const next=()=>state==='ready'?{tap:here}:light();
  let waited=0;
  next.auto=()=>{
    if(state!=='ready'){waited=t;return light()}
    const ok=good(FLY+.035,Math.max(lv.perfect,lv.snap*.8))||(t-waited>4&&candleHit(angles(),roses,phi-turn(FLY+.035),lv).kind!=='bump');
    return ok?{tap:here}:undefined;
  };
  FX.loop(dt=>{if(!root.isConnected)return false;step(dt);draw()});
  idleHint(next);
  return ()=>{
    cv.fit();cache.clear();
    const a=view.getBoundingClientRect(),b=root.getBoundingClientRect();
    box={x:b.left-a.left,y:b.top-a.top,w:b.width,h:b.height};
    const wide=box.w>box.h*1.1;
    phi=wide?0:Math.PI/2;
    if(wide){
      R=Math.min((box.h/2-8)/1.6,box.w*.2);G=R*.72;S=clamp(box.h*.42,90,220);
      cx=box.x+Math.max(box.w*.46,R*1.6+S*.75);cy=box.y+box.h/2;
      gun={x:Math.min(cx+R*1.6+G*1.5,box.x+box.w-G*.85),y:cy};
      ruby={x:box.x+S*.5+8,y:box.y+box.h-S*.5-14};mug={x:box.x+S*.5,y:box.y+box.h*.34,s:clamp(box.h*.2,48,96)};
    }else{
      R=Math.min((box.w/2-6)/1.48,box.h*.205);G=clamp(R*.78,62,150);
      const low=box.y+box.h-16;
      cx=box.x+box.w/2;gun={x:cx,y:low-G*.72};
      cy=box.y+Math.max(R*1.5+4,(gun.y-G*.95-box.y)/2);
      const sideW=(box.w-G*1.2)/2;S=Math.min(clamp(box.h*.2,84,210),sideW*1.06);
      ruby={x:box.x+sideW*.52,y:low-S*.52};mug={x:box.x+box.w-sideW*.5,y:low-clamp(sideW*.62,44,96)*.95,s:clamp(sideW*.62,44,96)};
    }
  };
};
GAMES.candle.lines=['吹蠟燭囉！'];
