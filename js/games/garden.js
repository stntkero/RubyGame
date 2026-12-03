// 拍拍軟糖怪：軟糖怪蹦蹦跳跳來偷餅乾，拍扁牠就變成一朵花；走到籬笆也只是偷一片餅乾害羞跑掉，不會輸
const GARDEN_GOOS=[
  {id:'goo_green',c:['#6FE04A','#B4FF8E','#3FB53A']},{id:'goo_purple',c:['#B455FF','#DDB0FF','#8A2BE0']},
  {id:'goo_orange',c:['#FF8A2B','#FFC48A','#F0600F']},{id:'goo_blue',c:['#3DB8FF','#A8E1FF','#1C8CE0']}
];
const GARDEN_FLOWERS=['flower_tulip','flower_daisy','flower_rose'];
// 每一關換一個季節；深色模式是月光下的花園。sun：太陽亮面、暗面、光芒（夜晚是月亮）
const GARDEN_SCENES=[
  {sky:['#78CBFF','#C6ECFF','#FFF6DC'],hill:['#BFE9C6','#A2DFA0'],grass:['#B5EA7E','#97DC66','#79CB57'],blade:'#5FB04C',road:['#F7E2AF','#CFAE6A'],hedge:['#7CD076','#4FAE57','#A2E39480'],bloom:['#FF9EC0','#FFF3B0','#FFFFFF'],sun:['#FFFBD6','#FFD046','#FFE08A']},
  {sky:['#9CC9FF','#FFDCEC','#FFF7FB'],hill:['#FFD6E7','#FABFDA'],grass:['#C6F1AA','#A9E693','#89D67F'],blade:'#62B65C',road:['#FCEBF2','#E3B9CC'],hedge:['#FFBFDA','#F28BB9','#FFE2EEa0'],bloom:['#FFFFFF','#FFF3B0','#FF5F9C'],sun:['#FFF8EA','#FFCF92','#FFE3BC']},
  {sky:['#FF9EAC','#FFCBA0','#FFF2C6'],hill:['#F5BFC9','#E6A6BC'],grass:['#E4EB8E','#CCDE76','#ADCF66'],blade:'#88B04A',road:['#FFE8C8','#D9AB7C'],hedge:['#BBD973','#84B654','#DAEEA090'],bloom:['#FF8A5C','#FFE27A','#FFFFFF'],sun:['#FFF6CE','#FF9F60','#FFC486']},
  {sky:['#7ACBEE','#D1F0F2','#FFF4D9'],hill:['#F8D998','#F1BE76'],grass:['#EADF90','#DACD76','#C2B662'],blade:'#A89644',road:['#F8E6C9','#CBA06E'],hedge:['#FFC06E','#EC8C44','#FFE0A890'],bloom:['#F0584A','#FFE98A','#FFF8E8'],sun:['#FFFBD6','#FFC93C','#FFE08A']}
];
const GARDEN_NIGHT=[
  {sky:['#1D1F68','#4744A0','#9384D2'],hill:['#4465AC','#385899'],grass:['#62AC9C','#4D968C','#3B8180'],blade:'#2F6E62',road:['#C0B6E0','#8277B4'],hedge:['#469A8B','#2E7371','#78C8B560'],bloom:['#FF9EC0','#FFE27A','#BFD9FF'],sun:['#FFFDE8','#FFE39A','#FFF0B8'],night:true},
  {sky:['#241A62','#693F98','#DE98B8'],hill:['#6C5BAC','#5A4B98'],grass:['#80C2A2','#63A88E','#4B8C7B'],blade:'#3F6E5E',road:['#DCC6E0','#9A80B2'],hedge:['#8472CA','#5B4EA2','#BCACEE60'],bloom:['#FF9EC0','#FFE27A','#BFF0D8'],sun:['#FFF6EE','#FFC6B4','#FFDCD0'],night:true}
];
// n：幾朵花；max：同時最多幾隻；cross：走到籬笆要幾秒；gap：隔幾秒來一隻；big／hole／brolly：大隻、躲洞裡、撐傘的各幾隻
function gardenLevel(L){
  const k=Math.max(0,Math.min(10,L-2));
  return {n:[8,8,9,10,11,11,12,13,14,15,16][k],max:[2,2,3,3,3,4,4,4,5,5,5][k],cross:12-k*.6,gap:1.6-k*.11,peek:1-k*.05,grow:1.2-k*.02,
    big:[0,1,1,2,2,3,3,4,4,5,6][k],hole:[0,0,1,1,2,2,2,3,3,3,4][k],brolly:[0,0,0,1,1,1,2,2,3,3,3][k]};
}
// 這一關的軟糖怪名單：顏色、要拍幾下、怎麼來；最後一隻一定是大隻的
function gardenPlan(lv,rand=Math.random){
  const mix=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
  const ways=mix([...Array(lv.hole).fill('hole'),...Array(lv.brolly).fill('brolly'),...Array(lv.n-1-lv.hole-lv.brolly).fill('walk')]);
  const hps=mix([...Array(lv.big).fill(0).map((_,i)=>i%2?3:2),...Array(lv.n-1-lv.big).fill(1)]);
  let c=Math.floor(rand()*4);
  return Array.from({length:lv.n},(_,i)=>{
    c=(c+1+Math.floor(rand()*3))%4;
    return i===lv.n-1?{c,hp:3,way:'walk'}:{c,hp:hps[i],way:ways[i]};
  });
}
// 花種在哪裡：離別的花太近就往旁邊找最近的空位（單位：遊戲區的寬高）
function gardenSpot(flowers,u,d,ratio,min=.15){
  const ok=(a,b)=>flowers.every(f=>Math.hypot(f.u-a,(f.d-b)*ratio)>=min),fix=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  for(let r=0;r<40;r++)for(let i=0;i<(r?12:1);i++){
    const a=fix(u+Math.cos(i*Math.PI/6)*r*.025,.09,.91),b=fix(d+Math.sin(i*Math.PI/6)*r*.025/ratio,.12,.9);
    if(ok(a,b))return {u:a,d:b};
  }
  return {u:fix(u,.09,.91),d:fix(d,.12,.9)};
}
GAMES.garden = function(stage,L,done){
  const lv=gardenLevel(L),plan=gardenPlan(lv),INK='#2F3A68',clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rnd=(a,b)=>a+Math.random()*(b-a);
  const root=div('g-garden'),view=div('g-garden-view'),cv=FX.canvas(view),c=cv.ctx;
  root.append(view);stage.append(root);
  const isDark=()=>{const t=document.documentElement.dataset.theme;return t==='dark'||(t!=='light'&&matchMedia('(prefers-color-scheme:dark)').matches)};
  let sc=GARDEN_SCENES[0];
  // 版面：草地從 top 到 low；B 軟糖怪大小、F 籬笆高、S 露比大小
  let box={x:0,y:0,w:1,h:1},top=0,low=1,B=1,F=1,S=1,bushR=1,hud={x:0,y:0,h:1,slot:1},ruby={x:0,y:0},dish={x:0,y:0,r:1};
  const X=u=>box.x+u*box.w,Y=d=>top+(low-top)*d,Z=d=>.74+.36*clamp(d,-.2,1.1),ratio=()=>(low-top)/box.w;
  const goos=[],flowers=[],tufts=[],splats=[],paws=[],order=[],bugs=[],beds=Array(lv.n).fill(null),palette=shuffle(GARDEN_FLOWERS);
  let t=0,made=0,wait=.5,planted=0,combo=0,lastHit=-9,cheer=0,oops=0,cookies=3,refill=0,finished=false,winT=-1,landed=0;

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
  const blob=(x,list)=>{x.beginPath();for(const [a,b,r] of list){x.moveTo(a+r,b);x.arc(a,b,r,0,7)}};
  // 天空、太陽、山丘、樹叢、草地
  const scenePic=()=>pic('scene',cv.w,cv.h,x=>{
    const W=cv.w,H=cv.h,sky=x.createLinearGradient(0,0,0,top);
    sky.addColorStop(0,sc.sky[0]);sky.addColorStop(.7,sc.sky[1]);sky.addColorStop(1,sc.sky[2]);x.fillStyle=sky;x.fillRect(0,0,W,top+4);
    const hill=(y,a,col,f)=>{x.fillStyle=col;x.beginPath();x.moveTo(0,top+6);x.lineTo(0,y);for(let px=0;px<=W;px+=6)x.lineTo(px,y-a*Math.sin(px/W*Math.PI*f+f));x.lineTo(W,top+6);x.fill()};
    const u=top-box.y,sr=u*.34,sx=W*.8,sy=top-u*.3;
    if(sc.night){
      x.fillStyle='#FFF7D0';for(let i=0;i<44;i++){x.globalAlpha=.35+(i%4)*.2;x.beginPath();x.arc(W*((i*.61803)%1),top*((i*.75488)%1),.8+(i%5)*.32,0,7);x.fill()}
      x.globalAlpha=.25;x.fillStyle=sc.sun[2];x.beginPath();x.arc(sx,sy,sr*1.5,0,7);x.fill();x.globalAlpha=1;
    }else{x.fillStyle=sc.sun[2];for(let i=0;i<14;i++){x.save();x.translate(sx,sy);x.rotate(i*Math.PI/7);x.beginPath();x.moveTo(-sr*.2,-sr*1.16);x.lineTo(0,-sr*1.55);x.lineTo(sr*.2,-sr*1.16);x.fill();x.restore()}}
    const sun=x.createRadialGradient(sx-sr*.3,sy-sr*.3,sr*.1,sx,sy,sr);sun.addColorStop(0,sc.sun[0]);sun.addColorStop(1,sc.sun[1]);x.fillStyle=sun;x.beginPath();x.arc(sx,sy,sr,0,7);x.fill();
    if(sc.night){x.fillStyle='#EFC97A70';for(const [a,b,k] of [[.35,-.3,.2],[-.4,.2,.14],[.2,.45,.12]]){x.beginPath();x.arc(sx+a*sr,sy+b*sr,k*sr,0,7);x.fill()}}
    hill(top-u*.2,u*.16,sc.hill[0],2.3);hill(top-u*.1,u*.13,sc.hill[1],3.1);
    const g=x.createLinearGradient(0,top,0,H);sc.grass.forEach((v,i)=>g.addColorStop(i/2,v));x.fillStyle=g;x.fillRect(0,top,W,H-top);
    // 割草的條紋，越近越寬
    x.fillStyle='#ffffff24';
    for(let i=0;i<6;i++){const a=Math.pow(i/6,1.35),b=Math.pow((i+.5)/6,1.35);x.fillRect(0,top+(H-top)*a,W,(H-top)*(b-a))}
    // 彎彎的小路和踏腳石
    const turn=L%2?-1:1,road=k=>[W*(.5+turn*(.1-.2*Math.sin(k*3.4))),top+(H-top)*k,14+W*.11*k];
    const edge=d=>{for(let i=0;i<=80;i++){const k=(d>0?i:80-i)/80,[px,py,w]=road(k);x.lineTo(px+d*w*(1+.05*Math.sin(k*34)),py)}};
    x.beginPath();edge(1);edge(-1);x.closePath();x.lineWidth=7;x.strokeStyle=sc.road[1];x.stroke();x.fillStyle=sc.road[0];x.fill();
    for(let i=0;i<9;i++){
      const k=.08+i*.115,[px,py,w]=road(k),r=w*.46,q=i%2?.3:-.3;
      x.fillStyle='#00000018';x.beginPath();x.ellipse(px+w*q,py+r*.12,r,r*.4,0,0,7);x.fill();
      x.fillStyle=['#E9DFF5','#F6D3DF','#D6E8F5'][i%3];x.beginPath();x.ellipse(px+w*q,py,r,r*.38,0,0,7);x.fill();x.lineWidth=2;x.strokeStyle='#2f3a6855';x.stroke();
    }
    x.strokeStyle=INK;
    x.fillStyle='#2f3a6828';x.beginPath();x.ellipse(W/2,top+bushR*.8,W*.7,bushR*.5,0,0,7);x.fill();
    // 小草和小花點綴
    let seed=L*97+7;const rand=()=>(seed=seed*16807%2147483647)/2147483647;
    for(let i=0;i<46;i++){
      const px=W*rand(),d=rand(),py=top+18+(low-top-18)*d,s=(5+6*d);
      if(i%5){x.strokeStyle=sc.blade;x.lineWidth=2.2;for(const q of [-1,0,1]){x.beginPath();x.moveTo(px+q*2,py);x.quadraticCurveTo(px+q*s*.5,py-s*.6,px+q*s*.8,py-s*(q?.9:1.25));x.stroke()}}
      else{for(let q=0;q<5;q++){const a=q*1.2566;x.fillStyle=['#FFFFFF','#FFD0E2','#FFF3B0'][i%3];x.beginPath();x.arc(px+Math.cos(a)*s*.35,py+Math.sin(a)*s*.35,s*.3,0,7);x.fill()}x.fillStyle='#FFC93C';x.beginPath();x.arc(px,py,s*.24,0,7);x.fill()}
    }
  });
  const hedgePic=()=>pic('hedge',cv.w,bushR*3.4,x=>{
    const W=cv.w,n=Math.ceil(W/(bushR*1.7)),y=bushR*1.9,each=fn=>{for(let i=0;i<=n;i++){const r=bushR*(1+((i*7)%5)*.1);fn(i*W/n,r,i)}};
    each((px,r)=>{blob(x,[[px,y-r*.3,r],[px+r*.8,y+r*.1,r*.7],[px-r*.8,y+r*.1,r*.7]]);x.lineWidth=6;x.stroke()});
    each((px,r)=>{const g=x.createLinearGradient(0,y-r*1.3,0,y+r*.8);g.addColorStop(0,sc.hedge[0]);g.addColorStop(1,sc.hedge[1]);x.fillStyle=g;blob(x,[[px,y-r*.3,r],[px+r*.8,y+r*.1,r*.7],[px-r*.8,y+r*.1,r*.7]]);x.fill()});
    each((px,r,i)=>{
      blob(x,[[px-r*.2,y-r*.6,r*.5]]);x.fillStyle=sc.hedge[2];x.fill();
      for(const [a,b] of [[-.45,-.15],[.35,-.5],[.15,.15]]){x.fillStyle=sc.bloom[i%3];for(let q=0;q<5;q++){const k=q*1.2566;blob(x,[[px+a*r+Math.cos(k)*r*.1,y+b*r+Math.sin(k)*r*.1,r*.085]]);x.fill()}x.fillStyle='#FFB52E';blob(x,[[px+a*r,y+b*r,r*.07]]);x.fill()}
    });
  });
  const cloudPic=w=>pic('cloud'+w,w,w*.56,x=>{const g=x.createLinearGradient(0,0,0,w*.5);g.addColorStop(0,sc.night?'#B9B4EE':'#fff');g.addColorStop(1,sc.night?'#8681CC':'#DDF1FF');x.fillStyle=g;blob(x,[[w*.2,w*.36,w*.13],[w*.38,w*.25,w*.2],[w*.6,w*.24,w*.18],[w*.79,w*.36,w*.13],[w*.5,w*.36,w*.17]]);x.fill()});
  const fencePic=()=>pic('fence',cv.w,F+cv.h-box.y-box.h+10,x=>{
    const n=Math.max(7,Math.round(cv.w/58)),q=cv.w/n,w=q*.62,H=F+cv.h-box.y-box.h+10,y0=6;
    const rail=y=>{FX.round(x,-12,y,cv.w+24,F*.13,F*.06);x.fillStyle='#F3DFF0';x.fill();x.lineWidth=3;x.stroke()};
    rail(F*.4);rail(F*.82);
    for(let i=0;i<n;i++){
      const px=q*(i+.5),g=x.createLinearGradient(px-w/2,0,px+w/2,0);g.addColorStop(0,'#FFFFFF');g.addColorStop(.6,'#FFF7FB');g.addColorStop(1,'#F0D8EA');
      x.beginPath();x.moveTo(px-w/2,H);x.lineTo(px-w/2,y0+w*.45);x.quadraticCurveTo(px-w*.4,y0+w*.1,px,y0);x.quadraticCurveTo(px+w*.4,y0+w*.1,px+w/2,y0+w*.45);x.lineTo(px+w/2,H);x.closePath();
      x.fillStyle=g;x.fill();x.lineWidth=3;x.stroke();
      x.fillStyle='#FF9EC0';x.beginPath();const r=w*.16,hy=y0+w*.62;x.moveTo(px,hy+r*.85);x.bezierCurveTo(px-r*1.4,hy-r*.1,px-r*.6,hy-r*1.1,px,hy-r*.35);x.bezierCurveTo(px+r*.6,hy-r*1.1,px+r*1.4,hy-r*.1,px,hy+r*.85);x.fill();
    }
    if(sc.night){x.globalCompositeOperation='source-atop';x.fillStyle='#5a4fa84d';x.fillRect(0,0,cv.w,H)}
  });
  // 放餅乾的小桌子
  const tablePic=()=>pic('table',dish.r*2.8,dish.r*2.6,x=>{
    const r=dish.r;x.translate(r*1.4,r*.5);x.lineWidth=3;
    x.beginPath();x.moveTo(-r*1.2,0);x.lineTo(-r*1.05,r*2);x.lineTo(r*1.05,r*2);x.lineTo(r*1.2,0);x.closePath();x.fillStyle='#FF9EC0';x.fill();x.save();x.clip();
    x.fillStyle='#FFC4DA';for(let i=-3;i<=3;i+=2){x.beginPath();x.moveTo(i*r*.36-r*.18,0);x.lineTo(i*r*.36+r*.18,0);x.lineTo(i*r*.32+r*.16,r*2);x.lineTo(i*r*.32-r*.16,r*2);x.fill()}x.restore();x.stroke();
    for(let i=0;i<8;i++){x.beginPath();x.arc(-r*1.05+i*r*.3,r*.16+Math.sin(i/7*Math.PI)*r*.2,r*.17,0,Math.PI);x.fillStyle='#FFFFFF';x.fill();x.stroke()}
    x.beginPath();x.ellipse(0,0,r*1.22,r*.4,0,0,7);x.fillStyle='#FFF4F8';x.fill();x.stroke();
    x.beginPath();x.ellipse(0,-r*.04,r*.86,r*.26,0,0,7);x.fillStyle='#CDEBFF';x.fill();x.stroke();
    x.beginPath();x.ellipse(0,-r*.06,r*.62,r*.17,0,0,7);x.fillStyle='#EAF7FF';x.fill();
  });
  // 上方花圃：一格一個小土堆
  const bedPic=()=>pic('bed',hud.slot*lv.n+44,hud.h+16,x=>{
    const w=hud.slot*lv.n+28,h=hud.h*.32,y=hud.h*.66;x.translate(8,4);x.lineWidth=3;
    FX.round(x,0,y-h*.3,w,h*.8,h*.3);x.fillStyle='#A5693F';x.fill();x.stroke();
    x.fillStyle='#8A5230';for(let i=0;i<lv.n;i++){x.beginPath();x.ellipse(14+hud.slot*(i+.5),y-h*.12,hud.slot*.36,h*.2,0,0,7);x.fill()}
    FX.round(x,-5,y+h*.06,w+10,h,h*.36);const g=x.createLinearGradient(0,y,0,y+h);g.addColorStop(0,'#FFB8D2');g.addColorStop(1,'#FF8DB6');x.fillStyle=g;x.fill();x.stroke();
    x.fillStyle='#ffffff90';FX.round(x,4,y+h*.2,w-8,h*.14,h*.07);x.fill();
    x.fillStyle='#FFE3EE';for(let i=0;i<lv.n;i++){x.beginPath();x.arc(14+hud.slot*(i+.5),y+h*.68,h*.13,0,7);x.fill()}
  });

  /* ---------- 軟糖怪 ---------- */
  const fullSize=hp=>1+.3*(Math.max(1,hp)-1);
  function spawn(){
    const p=plan[made],g={...p,kind:GARDEN_GOOS[p.c],i:made,u:0,d:0,x0:rnd(.16,.84),ph:0,wob:rnd(0,6),big:fullSize(p.hp),sq:0,sqT:0,age:0,mode:'walk',rise:1,leap:0,drop:0,hold:0,times:0,dead:0,cookie:false,sx:0,sy:0,size:B,lift:0};
    made++;
    const far=u=>goos.every(o=>Math.abs(o.u-u)>.28);
    for(let i=0;i<8&&!far(g.x0);i++)g.x0=rnd(.16,.84);
    g.u=g.x0;
    if(p.way==='hole')burrow(g);
    else if(p.way==='brolly'){g.mode='float';g.d=rnd(.2,.45);g.drop=1;g.brolly=true}
    else peek(g);
    goos.push(g);sfx.bubble();
  }
  function peek(g){g.mode='peek';g.age=0;g.d=.02;g.lift=g.pose=0;g.u=g.x0;g.to=rnd(.16,.4);g.x1=clamp(g.x0+rnd(-.3,.3),.16,.84);g.rise=0}
  function burrow(g){g.mode='hole';g.rise=0;g.hold=0;g.times++;g.d=rnd(.14,.62);g.u=g.x0=rnd(.16,.84)}
  // 拍得到的：不是躲著的，也不是還在上排按鈕後面的
  const heart=g=>g.sy-g.size*(g.brolly?.6:.36);
  const tappable=g=>!g.dead&&g.mode!=='peek'&&!(g.mode==='hole'&&g.rise<.35)&&heart(g)>box.y+12;
  // 落地開始走：從現在的位置接下去，不會瞬間跳走
  function settle(g){g.mode='walk';g.ph=.62;g.lift=0;const q=.5*g.d*g.d;g.x0=(g.u-.5*q)/(1-q)-Math.sin(g.d*5+g.wob)*.07}
  // 從洞裡爬出來：留下一圈慢慢消失的土
  function climb(g){splats.push({u:g.u,d:g.d,c:['#8A5230','#A5693F'],s:g.size,k:0});g.rise=1;settle(g)}
  // 走路：在空中才前進，落地壓扁一下
  function walk(g,dt,dir,speed){
    const before=g.ph;g.ph+=dt/.58;
    const k=g.ph%1;
    if(k<.62){g.d+=dir*dt/(speed*.62);g.lift=reduceMotion?0:Math.sin(Math.PI*k/.62);g.pose=0}
    else{g.lift=0;g.pose=Math.sin(Math.PI*(k-.62)/.38)}
    if(Math.floor(before)!==Math.floor(g.ph)&&dir<0)tone(700,.05,'sine',0,.04);
    const u=g.x0+Math.sin(g.d*5+g.wob)*.07;
    g.u=clamp(u+(.5-u)*.5*g.d*g.d,.1,.9);
  }
  function stepGoo(g,dt){
    g.age+=dt;g.sqT+=dt;g.sq*=Math.exp(-dt*6);g.big+=(fullSize(g.hp)-g.big)*(1-Math.exp(-dt*12));
    if(g.dead){g.dead+=dt;return}
    if(g.mode==='peek'){
      g.rise=FX.ease.back(Math.min(1,g.age/.35));
      if(g.age>lv.peek){g.mode='leap';g.leap=0;g.rise=1;g.from=g.x0;sfx.whoosh()}
    }else if(g.mode==='leap'){
      g.leap=Math.min(1,g.leap+dt/.55);g.u=g.from+(g.x1-g.from)*g.leap;g.d=.02+(g.to-.02)*g.leap;g.lift=reduceMotion?0:Math.sin(Math.PI*g.leap)*4;g.pose=0;
      if(g.leap>=1){settle(g);g.sq=.9;g.sqT=0;tone(150,.12,'sine',0,.18);FX.burst([g.sx,Y(g.d)],{n:6,shape:'dot',colors:['#8FD56A','#C9F0A4'],speed:140,size:5,life:.4})}
    }
    else if(g.mode==='walk'){
      walk(g,dt,1,lv.cross);
      if(g.d>=.93){g.mode='steal';g.hold=0;g.lift=0}
    }else if(g.mode==='steal'){
      g.hold+=dt;g.pose=reduceMotion?0:Math.abs(Math.sin(g.hold*9))*.5;
      if(!g.cookie&&g.hold>.7)bite(g);
      if(g.hold>1.5){g.mode='flee';g.ph=0}
    }else if(g.mode==='flee'){
      walk(g,dt,-1,2.6);
      if(g.d<=.06){g.cookie=false;g.x0=rnd(.16,.84);peek(g)}
    }else if(g.mode==='hole'){
      g.hold+=dt;
      const stay=3.2;
      g.rise=g.hold<.35?FX.ease.back(g.hold/.35):g.hold<stay?1:Math.max(0,1-(g.hold-stay)/.25);
      g.lift=0;g.pose=reduceMotion?0:Math.abs(Math.sin(g.hold*3.4))*.3;
      if(g.hold>stay+.9)g.times<2?burrow(g):climb(g);
    }else if(g.mode==='float'){
      g.drop=Math.max(0,g.drop-dt/(lv.cross*.42));g.lift=0;g.pose=0;g.u=clamp(g.x0+Math.sin(t*1.5+g.wob)*.06,.12,.88);
      if(!g.drop){g.brolly=false;settle(g);g.sq=.8;g.sqT=0;sfx.thud()}
    }else{ // fall：傘被拍掉，咚一聲掉到草地上
      g.v+=6*dt;g.drop=Math.max(0,g.drop-g.v*dt);
      if(!g.drop){settle(g);g.sq=1;g.sqT=0;sfx.thud();buzz(15);FX.burst([X(g.u),Y(g.d)],{n:8,shape:'dot',colors:['#8FD56A','#C9F0A4'],speed:160,size:5,life:.45})}
    }
  }
  function bite(g){
    g.cookie=true;cookies=Math.max(0,cookies-1);oops=1.2;
    noise(.09,{type:'highpass',from:3200,to:1800,vol:.12});noise(.09,{type:'highpass',from:2800,to:1500,vol:.1,delay:.14});tone(520,.1,'sine',.3,.1);tone(780,.14,'sine',.38,.1);
    FX.burst([dish.x,dish.y],{n:10,shape:'dot',colors:['#D9964B','#8A5230','#F2C088'],speed:170,size:5,life:.6});
    FX.burst([g.sx,g.sy-g.size*.6],{n:4,shape:'heart',colors:['#FF9EC0'],speed:90,size:8,life:1,g:-60});
    if(cookies===0)FX.after(900,()=>{cookies=3;refill=1;sfx.coin();FX.burst([dish.x,dish.y],{n:10,shape:'star',speed:200,size:7})});
  }
  function whack(g){
    combo=t-lastHit<1.8?combo+1:0;lastHit=t;cheer=.7;
    const at=[g.sx,g.sy-g.size*.36],col=g.kind.c;
    paws.push({x:at[0],y:at[1]-g.size*.1,s:clamp(g.size*.85,56,170),k:0});
    g.sq=1;g.sqT=0;
    sfx.note(Math.min(11,combo),.18);tone(210,.09,'sine',0,.2);noise(.13,{type:'lowpass',from:1500,to:200,vol:.16});buzz(20);
    FX.ring(at,{color:col[1],r:g.size*.75,w:9,life:.4});
    if(g.brolly){
      g.brolly=false;g.mode='fall';g.v=0;sfx.whoosh();
      const [p,q]=[cv.client(...at),cv.client(box.x+(g.u>.5?box.w*.96:box.w*.04),box.y+box.h*.12)];
      FX.fly(art('umbrella'),p,q,{size:g.size*.8,arc:60,ms:700,spin:g.u>.5?560:-560,toScale:.3});
      return;
    }
    g.hp--;
    FX.burst(at,{n:g.hp?14:24,shape:'dot',colors:col,speed:g.hp?260:360,size:g.hp?8:10,life:.75,g:900,up:120});
    if(g.hp>0){sfx.bubble();g.d=clamp(g.d-.05,.04,.93);if(g.mode==='hole')climb(g);if(g.mode==='steal'&&!g.cookie)g.hold=0;return}
    if(g.mode==='hole')climb(g);
    g.dead=.001;splats.push({u:g.u,d:g.d,c:col,s:g.size,k:0});
    FX.after(130,()=>plant(g));
  }
  function plant(g){
    const at=gardenSpot(flowers,g.u,g.d,ratio(),Math.min(.17,B*.62/box.w)),id=palette[planted%palette.length],i=planted++;
    const f={...at,id,age:0,wig:1,i,nap:rnd(0,6)};flowers.push(f);
    const p=[X(f.u),Y(f.d)-B*.4*Z(f.d)];
    sfx.snap();sfx.merge(Math.min(9,combo+2));
    FX.burst(p,{n:12,shape:'star',colors:['#FFD35C','#FFF3B0','#FF9EC0'],speed:240,size:7});
    FX.after(260,()=>{
      FX.fly(art(id),cv.client(...p),cv.client(...slotAt(i)),{size:B*.5,arc:50,ms:620,toScale:clamp(hud.h*.8/(B*.5),.3,1.2),then:()=>{
        beds[i]={id,k:0};sfx.coin();FX.burst(cv.client(...slotAt(i)),{n:6,shape:'star',speed:130,size:5,life:.5});
        if(++landed===lv.n)finish();
      }});
    });
  }
  // 收尾：花一朵一朵跳起來、蝴蝶飛來、露比歡呼
  function finish(){
    finished=true;winT=0;cheer=3;
    say('花園好漂亮！');
    flowers.forEach((f,i)=>FX.after(i*Math.min(70,700/lv.n),()=>{f.wig=1;f.jump=1;sfx.note(i%12,.2);FX.burst([X(f.u),Y(f.d)-B*.5],{n:6,shape:'heart',colors:['#FF9EC0','#FFD35C','#fff'],speed:190,size:8})}));
    for(let i=0;i<4;i++)bugs.push({id:['butterfly','bee','butterfly','ladybug'][i],u:i%2?1.2:-.2,d:.1+i*.2,tu:.2+i*.2,td:.15+i*.17,ph:i});
    FX.after(900,()=>{sfx.chime(3);sfx.sparkle()});
    FX.after(reduceMotion?900:1500,done);
  }
  // 花很多的時候前後兩排交錯，每一朵才夠大
  const slotAt=i=>[hud.x+22+hud.slot*(i+.5),hud.y+hud.h*.4-hud.back*(i%2)];

  function tap(x,y){
    let best=null,bd=1e9;
    for(const g of goos){
      if(!tappable(g))continue;
      const h=g.size*(g.brolly?.75:.38),dist=Math.hypot(x-g.sx,(y-(g.sy-h))*.85);
      if(dist<g.size*(g.brolly?.8:.55)+20&&dist<bd){bd=dist;best=g}
    }
    if(best){whack(best);return}
    // 還躲在樹叢後面的：被發現了，嚇得馬上跳出來
    const shy=goos.find(g=>g.mode==='peek'&&Math.hypot(x-g.sx,y-top+bushR+g.size*.2)<g.size*.6+16);
    if(shy){shy.age=lv.peek;sfx.bubble();buzz(15);FX.ring([shy.sx,shy.sy-shy.size*.3],{color:shy.kind.c[1],r:shy.size*.6});return}
    if(Math.hypot(x-ruby.x,y-ruby.y)<S*.5){cheer=.9;tone(700,.12,'triangle',0,.18);tone(1180,.2,'triangle',.1,.16);FX.burst([x,y],{n:6,shape:'heart',colors:['#FF9EC0','#FF5A8A'],speed:150});buzz(15);return}
    const f=flowers.find(q=>Math.hypot(x-X(q.u),y-(Y(q.d)-B*.3))<B*.4);
    if(f){f.wig=1;sfx.note(f.i%8+2);sfx.sparkle();buzz(15);FX.burst([X(f.u),Y(f.d)-B*.45],{n:8,shape:'heart',colors:['#FF9EC0','#FFD35C','#fff'],speed:160,size:6});return}
    buzz(15);
    if(y>top&&y<low){
      // 空地冒出小草，有時候是蘑菇或幸運草
      const r=Math.random();
      tufts.push({u:(x-box.x)/box.w,d:(y-top)/(low-top),age:0,id:r<.12?'mushroom':r<.24?'clover':r<.32?'ladybug':'',s:rnd(.8,1.2)});
      if(tufts.length>26)tufts.shift();
      sfx.snap();FX.burst([x,y],{n:6,shape:'dot',colors:['#8FD56A','#C9F0A4','#6CBF4E'],speed:130,size:5,life:.4});FX.ring([x,y],{color:'#E6FFC9',r:30,w:5,life:.3});
    }else{sfx.bubble();FX.burst([x,y],{n:6,shape:'star',colors:['#fff','#FFF3B0'],speed:130,size:6,life:.6});FX.ring([x,y],{color:'#FFFFFF',r:34,w:5,life:.35})}
  }
  function step(dt){
    t+=dt;cheer=Math.max(0,cheer-dt);oops=Math.max(0,oops-dt);refill=Math.max(0,refill-dt*2);
    if(winT>=0)winT+=dt;
    wait-=dt;
    if(made<lv.n&&wait<=0&&goos.length<lv.max){spawn();wait=lv.gap}
    if(!goos.length)wait=Math.min(wait,.3);
    for(const g of goos){
      stepGoo(g,dt);
      g.size=B*Z(g.d)*g.big;g.sx=X(g.u);g.sy=Y(g.d)-g.drop*(Y(g.d)-box.y+B*.4)-g.lift*B*.26+(g.mode==='steal'?B*.1:0);
    }
    for(let i=goos.length-1;i>=0;i--)if(goos[i].dead>.24)goos.splice(i,1);
    for(const f of flowers){f.age+=dt;f.wig*=Math.exp(-dt*2.6);f.jump=Math.max(0,(f.jump||0)-dt*1.4)}
    for(const o of tufts)o.age+=dt;
    while(tufts[0]?.age>9)tufts.shift();
    for(const s of splats)s.k+=dt/1.1;
    while(splats[0]?.k>1)splats.shift();
    for(const p of paws)p.k+=dt/.26;
    while(paws[0]?.k>1)paws.shift();
    for(const b of beds)if(b)b.k=Math.min(1,b.k+dt/.4);
    for(const b of bugs){b.u+=(b.tu-b.u)*(1-Math.exp(-dt*2));b.d+=(b.td-b.d)*(1-Math.exp(-dt*2))}
  }

  /* ---------- 畫 ---------- */
  const shade=(x,y,rx,k=.22)=>{c.globalAlpha=k;c.fillStyle=INK;c.beginPath();c.ellipse(x,y,rx,rx*.28,0,0,7);c.fill();c.globalAlpha=1};
  function drawGoo(g){
    const x=g.sx,y=g.sy,s=g.size,gy=Y(g.d);
    let sx=1,sy=1;
    if(g.dead){
      // 在地上是被拍扁，在半空中是像泡泡一樣啵掉
      const k=Math.min(1,g.dead/.16);
      if(g.drop>.04||g.lift>1){sx=sy=1.1-k*.9}
      else{sx=1.25+k*.5;sy=.6-k*.36}
    }
    else{
      const q=reduceMotion?0:g.sq*Math.cos(g.sqT*24),idle=reduceMotion?0:Math.sin(t*3.2+g.wob)*.025;
      sx=1+q*.36+g.pose*.12-Math.min(1,g.lift)*.06+idle;sy=1-q*.42-g.pose*.16+Math.min(1,g.lift)*.1-idle;
    }
    if(g.mode==='hole'&&!g.dead){
      c.fillStyle='#8A5230';c.strokeStyle=INK;c.lineWidth=3;c.beginPath();c.ellipse(x,gy,s*.54,s*.19,0,0,7);c.fill();c.stroke();
      c.fillStyle='#4A2A24';c.beginPath();c.ellipse(x,gy+1,s*.42,s*.12,0,0,7);c.fill();
      c.save();c.beginPath();c.rect(x-s,gy-s*2,s*2,s*2);c.ellipse(x,gy,s*.42,s*.12,0,0,Math.PI);c.clip();
      c.translate(x,gy+s*.06+(1-g.rise)*s*.95);c.scale(sx,sy);FX.draw(c,g.kind.id,0,-s*.38,s);c.restore();
      c.fillStyle='#A5693F';c.beginPath();for(let i=0;i<7;i++){const a=Math.PI*(.08+i*.14);c.moveTo(x+Math.cos(a)*s*.5+s*.07,gy+Math.sin(a)*s*.16);c.arc(x+Math.cos(a)*s*.5,gy+Math.sin(a)*s*.16,s*.07,0,7)}c.fill();
      return;
    }
    if(g.mode!=='peek')shade(x,gy+s*.01,s*.42*(1-.25*Math.min(1.6,g.lift))*(1-g.drop*.6),.24);
    c.save();
    if(g.mode==='peek'){c.beginPath();c.rect(0,0,cv.w,top);c.clip();c.translate(x,top-bushR*.2+(1-g.rise)*s*.8);c.rotate(reduceMotion?0:Math.sin(g.age*9)*.07)}
    else c.translate(x,y);
    if(g.mode==='float'&&!reduceMotion)c.rotate(Math.sin(t*1.9+g.wob)*.1);
    if(g.mode==='flee')c.rotate(Math.sin(t*22)*.06);
    c.scale(sx,sy);
    if(g.brolly)FX.draw(c,'umbrella',s*.02,-s*1.04,s*.98,1.27);
    FX.draw(c,g.kind.id,0,-s*.38,s);
    if(g.cookie){FX.draw(c,'cookie',s*.34,-s*.26,s*.34);c.globalAlpha=.55;c.fillStyle='#FF5A8A';for(const d of [-1,1]){c.beginPath();c.ellipse(d*s*.22,-s*.36,s*.09,s*.055,0,0,7);c.fill()}c.globalAlpha=1}
    c.restore();
  }
  function drawFlower(f){
    const z=Z(f.d),s=B*.74*z,k=f.age<.5?FX.ease.back(clamp(f.age/.42,0,1)):1,x=X(f.u),y=Y(f.d),jump=f.jump&&!reduceMotion?Math.sin(f.jump*Math.PI)*B*.3:0;
    shade(x,y,s*.28*k,.2);
    c.fillStyle='#7A4A2C';c.beginPath();c.ellipse(x,y,s*.22*k,s*.075*k,0,0,7);c.fill();
    c.save();c.translate(x,y-jump);c.rotate(reduceMotion?0:Math.sin(t*1.8+f.nap)*.05+f.wig*Math.sin(t*20)*.2);c.scale(k*(2-Math.min(1.15,k)),k);FX.draw(c,f.id,0,-s*.46,s);c.restore();
  }
  function drawTuft(o){
    const k=FX.ease.back(clamp(o.age/.25,0,1))*(o.age>8?Math.max(0,9-o.age):1),s=B*.2*o.s*Z(o.d)*k,x=X(o.u),y=Y(o.d);
    if(s<1)return;
    if(o.id){FX.draw(c,o.id,x,y-s*.9,s*2.2,reduceMotion?0:Math.sin(t*3+x)*.08);return}
    c.lineCap='round';
    for(const [w,col] of [[7,INK],[4,'#6CC94A']]){
      c.strokeStyle=col;c.lineWidth=w*o.s;
      for(let i=-2;i<=2;i++){const b=reduceMotion?0:Math.sin(t*2.6+o.u*20+i)*s*.08;c.beginPath();c.moveTo(x+i*s*.22,y);c.quadraticCurveTo(x+i*s*.4,y-s*.8,x+i*s*.62+b,y-s*(1.5-Math.abs(i)*.28));c.stroke()}
    }
  }
  const hudOrder=[...beds.keys()].sort((a,b)=>b%2-a%2||a-b);
  function drawHud(){
    const p=bedPic();c.drawImage(p,hud.x,hud.y,p.w,p.h);
    for(const i of hudOrder){
      const x=slotAt(i)[0],b=beds[i],base=hud.y+4+hud.h*.66-hud.back*(i%2);
      if(b){
        const s=Math.min(hud.slot*(hud.back?2.1:1.3),hud.h*.72)*FX.ease.back(b.k),hopK=winT>0&&!reduceMotion?Math.max(0,Math.sin(winT*9-i*.7))*hud.h*.16:0;
        FX.draw(c,b.id,x,base-s*.42-hopK,s,reduceMotion?0:Math.sin(t*2+i)*.06);
      }else{
        const s=Math.min(hud.slot*(hud.back?.6:.4),hud.h*.22);
        c.strokeStyle=INK;c.lineCap='round';c.lineWidth=2;c.fillStyle='#7FD05A';
        c.beginPath();c.moveTo(x,base);c.lineTo(x,base-s*.8);c.stroke();
        for(const d of [-1,1]){c.beginPath();c.ellipse(x+d*s*.46,base-s*1,s*.5,s*.28,d*-.5,0,7);c.fill();c.stroke()}
      }
    }
  }
  function drawFront(){
    const fp=fencePic();c.drawImage(fp,0,box.y+box.h-F,fp.w,fp.h);
    const tp=tablePic(),r=dish.r;c.drawImage(tp,dish.x-tp.w/2,dish.y-r*.5,tp.w,tp.h);
    const bump=refill*Math.abs(Math.sin(refill*9))*r*.2;
    for(let i=0;i<cookies;i++){const [dx,dy]=[[-.3,-.22],[.32,-.2],[0,-.5]][i];FX.draw(c,'cookie',dish.x+dx*r,dish.y+dy*r-bump,r*.82,[-.2,.3,0][i])}
    const jump=reduceMotion?0:cheer>0?Math.abs(Math.sin(t*11))*S*.12:Math.sin(t*2.2)*2;
    shade(ruby.x,ruby.y+S*.47,S*.32);
    FX.draw(c,cheer>0?'ruby_cheer':oops>0?'ruby_comfort':'ruby',ruby.x,ruby.y-jump,S);
  }
  function draw(){
    c.drawImage(scenePic(),0,0,cv.w,cv.h);
    for(let i=0;i<3;i++){const w=Math.round(clamp(cv.w*.28,90,190)*[1,.7,.85][i]),q=cloudPic(w),span=cv.w+w*2,x=((i*.39*span+(reduceMotion?0:t*(5+i*2)))%span)-w;c.drawImage(q,x,[.16,.62,.36][i]*top-w*.3,w,q.h)}
    drawHud();
    for(const s of splats){const k=s.k,r=s.s*(.5+.25*FX.ease.out(Math.min(1,k*5)));c.globalAlpha=.75*(1-k);c.fillStyle=s.c[0];c.beginPath();c.ellipse(X(s.u),Y(s.d),r,r*.32,0,0,7);c.fill();c.fillStyle=s.c[1];c.beginPath();c.ellipse(X(s.u)-r*.3,Y(s.d)-r*.07,r*.22,r*.07,0,0,7);c.fill();c.globalAlpha=1}
    for(const g of goos)if(g.mode==='peek')drawGoo(g);
    const hp=hedgePic();c.drawImage(hp,0,top-bushR*2.1,hp.w,hp.h);
    order.length=0;
    for(const o of tufts)order.push(o);for(const f of flowers)order.push(f);for(const g of goos)if(g.mode!=='peek')order.push(g);
    order.sort((a,b)=>a.d-b.d);
    for(const o of order)o.kind?drawGoo(o):o.nap===undefined?drawTuft(o):drawFlower(o);
    drawFront();
    for(const b of bugs)FX.draw(c,b.id,X(b.u)+Math.sin(t*2+b.ph)*14,Y(b.d)+Math.sin(t*3.1+b.ph*2)*12,B*.5,Math.sin(t*2+b.ph)*.15);
    for(const p of paws){
      const k=p.k,y=p.y-(k<.25?(.25-k)*p.s*.5:FX.ease.in(k)*p.s*.5);
      c.globalAlpha=k<.55?1:(1-k)/.45;c.save();c.translate(p.x,y);c.scale(1+.15*(1-k),1-.1*Math.max(0,.3-k));FX.draw(c,'hint_paw',0,-p.s*.36,p.s);c.restore();c.globalAlpha=1;
    }
  }

  /* ---------- 輸入、提示 ---------- */
  root.addEventListener('pointerdown',e=>{e.preventDefault();tap(e.clientX,e.clientY)});
  let aim=null;
  const here=pointTarget(()=>cv.client(aim.sx,heart(aim)));
  idleHint(()=>{
    if(finished)return;
    aim=goos.filter(g=>tappable(g)&&g.mode!=='leap').sort((a,b)=>b.d-a.d)[0];
    return aim&&{tap:here};
  });
  FX.loop(dt=>{if(!root.isConnected)return false;step(dt);draw()});
  return ()=>{
    cv.fit();cache.clear();{const list=isDark()?GARDEN_NIGHT:GARDEN_SCENES;sc=list[Math.max(0,L-2)%list.length]}
    const a=view.getBoundingClientRect(),b=root.getBoundingClientRect();
    box={x:b.left-a.left,y:b.top-a.top,w:b.width,h:b.height};
    const hh=clamp(box.h*.11,46,96);
    F=clamp(box.h*.13,46,120);S=clamp(box.h*.2,72,180);
    bushR=clamp(box.h*.042,13,40);top=box.y+hh+bushR*2+clamp(box.h*.055,6,50);low=box.y+box.h-F*.86;
    B=clamp(Math.min(box.w*.28,(low-top)*.34)*lv.grow,70,200);
    hud={h:hh,slot:clamp((box.w-76)/lv.n,16,hh*.72)};hud.back=hud.slot<hh*.42?hh*.13:0;
    hud.x=box.x+box.w/2-(hud.slot*lv.n+44)/2;hud.y=box.y+2;
    ruby={x:box.x+S*.5+4,y:box.y+box.h-S*.5-10};
    dish={r:clamp(F*.5,26,56)};dish.x=box.x+box.w-dish.r*1.4-16;dish.y=box.y+box.h-F*.72;
  };
};
GAMES.garden.lines=['花園好漂亮！'];
