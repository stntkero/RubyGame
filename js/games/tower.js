// 疊蛋糕：露比坐著氣球籃子左右飄，點一下就放下蛋糕；歪掉的切下來，完全沒對到就彈回來再試一次，疊到星空裡
const TOWER_CAKES=[
  {cap:'#FF8DB6',sponge:'#FFDC97',fill:'#FFF8EF',fruit:'#FF4D6A',deco:'sprinkle'},
  {cap:'#7FE3C2',sponge:'#CB8E5C',fill:'#FFF6E6',fruit:'#6B3F2A',deco:'chip'},
  {cap:'#BBA2FF',sponge:'#FFE9BA',fill:'#F1EAFF',fruit:'#6C5CE7',deco:'dot'},
  {cap:'#9C5F3F',sponge:'#E6AE72',fill:'#FFF6EE',fruit:'#FF4D6A',deco:'star'},
  {cap:'#FFD34D',sponge:'#FFF2CB',fill:'#FFFDF2',fruit:'#FF9A1F',deco:'dot'},
  {cap:'#83CDFF',sponge:'#FFDFA8',fill:'#FFFFFF',fruit:'#2F95F0',deco:'star'},
  {cap:'#FFF4EA',sponge:'#F07C8A',fill:'#FFF6EE',fruit:'#D93F60',deco:'heart'},
  {cap:'#A9DE6A',sponge:'#FFEEC0',fill:'#FFE3EE',fruit:'#FF6FA3',deco:'dot'},
  {cap:'#FFA45C',sponge:'#FFE7BA',fill:'#FFF9F0',fruit:'#FF6A2C',deco:'chip'},
  {cap:'#FFFDF7',sponge:'#FFC4DE',fill:'#D3F1FF',fruit:'#8B5BF5',deco:'sprinkle'}
];
// 每一關的天空、山丘、桌布、最後放上去的東西；深色模式天空和山丘換成夜晚的
const TOWER_SCENES=[
  {sky:[['#6FC6FF','#B9E5FF','#F2FBFF'],['#7C86EE','#F2A2CF','#FFDDB0']],hill:['#BDEBB0','#A4E09A','#8FD588'],cloth:'#FF9EC0',top:'strawberry'},
  {sky:[['#FFA8C8','#FFD3C2','#FFF7E2'],['#B28AE6','#F9A9C3','#FFE3B4']],hill:['#E6EDA6','#D3E38E','#BFD97B'],cloth:'#8FD0FF',top:'cherries'},
  {sky:[['#58CFDD','#B2EEEA','#F3FFF6'],['#6C8DEE','#C6A4EE','#FFD6E2']],hill:['#A9EACB','#8CDFB8','#73D2A4'],cloth:'#C3A8FF',top:'heart'},
  {sky:[['#8CA6FF','#D3C7FF','#FFF1F9'],['#8A6CE0','#F39EC9','#FFDCB2']],hill:['#D5C4F3','#C0ACEB','#AC98E2'],cloth:'#FFC964',top:'crown'}
];
const TOWER_NIGHT={sky:[['#1C2766','#3E529E','#8E97D8'],['#2B2569','#6C4C9F','#C98BB8']],hill:['#3F6F8C','#33607F','#295271']};
// n：疊幾層；period：來回一趟幾秒；perfect／snap：偏多少以內算完美／自動吸正（以蛋糕寬為 1）；floor：再怎麼切都不會比這個窄；guide：有落點光圈
function towerLevel(L){
  const k=Math.max(0,Math.min(10,L-2));
  return {n:[6,7,7,8,8,9,9,10,10,11,12][k],period:4.6-k*.25,perfect:.12-k*.006,snap:.26-k*.017,floor:.72-k*.037,guide:k<5};
}
// 左右擺動 -1～1：中間等速、兩端放慢
function towerSwing(lv,t){return Math.asin(.97*Math.sin(t*2*Math.PI/lv.period))/Math.asin(.97)}
// 放下的結果：dx 是和下面那層差多少，w 是現在的寬。回傳新的寬 w 和中心位移 x
function towerDrop(dx,w,lv){
  const off=Math.abs(dx);
  if(off<=lv.perfect)return {kind:'perfect',x:0,w:Math.min(1,w+.08)};
  if(off<=lv.snap)return {kind:'good',x:0,w};
  if(off>w*.82)return {kind:'miss',x:0,w};
  const nw=Math.max(lv.floor,w-off);
  return w-nw<.02?{kind:'good',x:0,w}:{kind:'cut',x:Math.sign(dx)*(w-nw)/2,w:nw};
}
function towerMix(a,b,k){
  const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),x=p(a),y=p(b);
  return '#'+x.map((v,i)=>Math.round(v+(y[i]-v)*k).toString(16).padStart(2,'0')).join('');
}
GAMES.tower = function(stage,L,done){
  const lv=towerLevel(L),INK='#2F3A68',PAD=8,GLOW=14,GRAV=2900,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),smooth=(v,a,b)=>{const k=clamp((v-a)/(b-a),0,1);return k*k*(3-2*k)};
  const root=div('g-tower'),view=div('g-tower-view'),cv=FX.canvas(view),c=cv.ctx,kinds=shuffle(TOWER_CAKES),scene=TOWER_SCENES[Math.max(0,L-2)%TOWER_SCENES.length];
  root.append(view);stage.append(root);
  const isDark=()=>{const t=document.documentElement.dataset.theme;return t==='dark'||(t!=='light'&&matchMedia('(prefers-color-scheme:dark)').matches)};
  let dark=isDark();
  const rand=seed=>()=>(seed=seed*16807%2147483647)/2147483647;
  // 版面：box 遊戲區、U 蛋糕寬、H 一層高、E 橢圓的厚度、S 露比大小
  let box={x:0,y:0,w:1,h:1},U=1,H=1,E=1,S=1,mid=0,baseY=0,hangY=0,reach=0,camMax=1;
  let t=0,swing=lv.period*.2,state='in',cam=0,zoom=1,combo=0,sway=0,swayV=0,hop=0,cheer=0,flash=0,nope=0,winT=-1,finished=false,praised=false;
  const layers=[],crumbs=[],pops=[];
  let cur=null;
  const topOf=()=>layers.at(-1)||{x:0,w:1};
  const rigX=(ahead=0)=>reach*towerSwing(lv,swing+ahead);

  /* ---------- 畫好存起來的圖 ---------- */
  const cache=new Map();
  function pic(key,w,h,paint){
    let p=cache.get(key);
    if(!p){p=canvas(w,h);paint(p.getContext('2d'));cache.set(key,p)}
    return p;
  }
  function canvas(w,h){
    const p=document.createElement('canvas');p.w=Math.ceil(w);p.h=Math.ceil(h);p.width=p.w*2;p.height=p.h*2;p.getContext('2d').scale(2,2);return p;
  }
  // 圓柱側面的光影
  function sideLight(x,rx,col){
    const g=x.createLinearGradient(-rx,0,rx,0);
    g.addColorStop(0,towerMix(col,'#C0507A',.16));g.addColorStop(.12,col);g.addColorStop(.3,towerMix(col,'#FFFFFF',.4));g.addColorStop(.55,col);g.addColorStop(1,towerMix(col,'#B0507A',.24));
    return g;
  }
  function starPath(x,px,py,r){x.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,k=i%2?r*.45:r;x.lineTo(px+Math.cos(a)*k,py+Math.sin(a)*k)}x.closePath()}
  function heartPath(x,px,py,r){x.beginPath();x.moveTo(px,py+r*.85);x.bezierCurveTo(px-r*1.4,py-r*.1,px-r*.6,py-r*1.1,px,py-r*.35);x.bezierCurveTo(px+r*.6,py-r*1.1,px+r*1.4,py-r*.1,px,py+r*.85)}
  // 一層完整的蛋糕（w 像素寬）：海綿體、水果餡、奶油滴、上面的裝飾、下緣一圈奶油球
  function bake(kind,w,seed){
    const rx=w/2,ro=rx+3,r=rand(seed),arc=(px,e=E)=>e*Math.sqrt(Math.max(0,1-(px/rx)**2));
    const p=canvas(w+PAD*2,H+E*2+PAD*2),x=p.getContext('2d');
    x.translate(rx+PAD,E+PAD);x.lineJoin=x.lineCap='round';
    const tube=(y0,y1)=>{x.beginPath();x.moveTo(-rx,y0);x.ellipse(0,y0,rx,E,0,Math.PI,0,true);x.lineTo(rx,y1);x.ellipse(0,y1,rx,E,0,0,Math.PI);x.closePath()};
    const body=()=>{x.beginPath();x.moveTo(-rx,0);x.lineTo(-rx,H);x.ellipse(0,H,rx,E,0,Math.PI,0,true);x.lineTo(rx,0);x.closePath()};
    body();x.fillStyle=sideLight(x,rx,kind.sponge);x.fill();
    x.save();x.clip();
    for(let i=0;i<w/5;i++){
      const px=(r()*2-1)*rx,py=r()*H+arc(px);
      x.fillStyle=i%2?'#ffffff70':'#8a4b2b24';x.beginPath();x.arc(px,py,.8+r(),0,7);x.fill();
    }
    tube(H*.63,H*.8);x.fillStyle=sideLight(x,rx,kind.fill);x.fill();x.strokeStyle='#2f3a6833';x.lineWidth=1.5;x.stroke();
    for(let px=-rx*.94;px<rx*.96;px+=H*.26){
      const py=H*.715+arc(px),s=H*.078;
      x.fillStyle=kind.fruit;x.beginPath();x.ellipse(px,py,s*1.15,s,0,0,7);x.fill();
      x.fillStyle='#ffffff99';x.beginPath();x.arc(px-s*.35,py-s*.35,s*.3,0,7);x.fill();
    }
    x.restore();
    body();x.strokeStyle=INK;x.lineWidth=3;x.stroke();
    // 下緣的奶油球
    for(let px=-rx+H*.07;px<=rx-H*.05;px+=H*.2){
      const py=H-1+arc(px);
      x.fillStyle=towerMix(kind.cap,'#FFFFFF',.45);x.strokeStyle=INK;x.lineWidth=1.8;
      x.beginPath();x.arc(px,py,H*.1,0,7);x.fill();x.stroke();
      x.fillStyle='#ffffffcc';x.beginPath();x.arc(px-H*.03,py-H*.035,H*.03,0,7);x.fill();
    }
    // 奶油：一滴一滴垂下來，中間留短一點放臉
    const m=Math.max(4,Math.round(w/H/.42)),cell=ro*2/m,drips=Array.from({length:m},(_,i)=>{
      const cxx=-ro+cell*(i+.5),near=Math.abs(cxx)<rx*.36;return H*(near?.05+r()*.06:.14+r()*.2);
    });
    const low=px=>{const i=clamp(Math.floor((px+ro)/cell),0,m-1),u=(px+ro)/cell-i;return arc(px*rx/ro)+H*.09+drips[i]*Math.pow(Math.max(0,Math.sin(Math.PI*u)),.55)};
    const cream=()=>{
      x.beginPath();x.moveTo(-ro,0);
      for(let px=-ro;px<ro;px+=1.5)x.lineTo(px,low(px));
      x.lineTo(ro,0);x.ellipse(0,0,ro,E+2,0,0,Math.PI,true);x.closePath();
    };
    cream();x.fillStyle=sideLight(x,ro,kind.cap);x.fill();
    x.fillStyle=towerMix(kind.cap,'#FFFFFF',.5);x.beginPath();x.ellipse(0,-1,ro-4,E-1,0,0,7);x.fill();
    x.strokeStyle='#ffffffb0';x.lineWidth=2.5;x.beginPath();x.ellipse(0,0,ro*.8,E*.72,0,Math.PI*1.05,Math.PI*1.6);x.stroke();
    cream();x.strokeStyle=INK;x.lineWidth=3;x.stroke();
    // 每滴奶油的高光
    x.fillStyle='#ffffffb0';
    drips.forEach((d,i)=>{const px=-ro+cell*(i+.34);if(d>H*.14){x.beginPath();x.ellipse(px,arc(px)+H*.09+d*.42,cell*.07,d*.24,0,0,7);x.fill()}});
    // 裝飾
    const cols=['#FF5A8A','#FFC93C','#3FA7F5','#4CC38A','#9B6BFF','#FFFFFF'].filter(v=>v!==kind.cap);
    const deco=(px,py,s,i)=>{
      x.fillStyle=cols[i%cols.length];
      if(kind.deco==='sprinkle'){x.save();x.translate(px,py);x.rotate(r()*3);FX.round(x,-s,-s*.42,s*2,s*.84,s*.42);x.fill();x.restore()}
      else if(kind.deco==='star'){starPath(x,px,py,s*1.25);x.fill()}
      else if(kind.deco==='heart'){x.fillStyle=i%2?'#FF5A8A':'#FF9EC0';heartPath(x,px,py,s*1.05);x.fill()}
      else if(kind.deco==='chip'){x.fillStyle='#6B3F2A';x.beginPath();x.ellipse(px,py,s*.95,s*.75,r()*3,0,7);x.fill()}
      else{x.beginPath();x.arc(px,py,s*.72,0,7);x.fill()}
    };
    const s=H*.075;
    for(let i=0;i<m+2;i++){const a=i/(m+2)*Math.PI*2+r(),k=.35+r()*.5;deco(Math.cos(a)*ro*k,Math.sin(a)*E*k-1,s*.8,i)}
    drips.forEach((d,i)=>{const px=-ro+cell*(i+.55);if(Math.abs(px)>rx*.3)deco(px,arc(px*rx/ro)+H*(.06+r()*.05),s,i+1)});
    return p;
  }
  // 從整層切出 x0～x1（像素，中心為 0），切面畫一道刀痕
  function slice(p,w,x0,x1){
    const out=canvas(x1-x0+PAD*2,p.h),x=out.getContext('2d'),left=x0<=-w/2+.5,right=x1>=w/2-.5;
    x.translate((x1-x0)/2+PAD-(x0+x1)/2,0);
    x.save();x.beginPath();x.rect(left?x0-PAD:x0,0,(right?x1+PAD:x1)-(left?x0-PAD:x0),p.h);x.clip();
    x.drawImage(p,-w/2-PAD,0,p.w,p.h);x.restore();
    const edge=(px,d)=>{
      const e=E*Math.sqrt(Math.max(0,1-(px/(w/2))**2)),y0=E+PAD-e+1,y1=E+PAD+H+e+1;
      x.fillStyle='#FFF3D6';x.fillRect(d>0?px:px-4,y0+H*.2,4,y1-y0-H*.2);
      x.strokeStyle=INK;x.lineWidth=3;x.lineCap='round';x.beginPath();x.moveTo(px,y0);x.lineTo(px,y1);x.stroke();
    };
    if(!left)edge(x0,1);if(!right)edge(x1,-1);
    return out;
  }
  const layerPic=l=>l.pic=l.pic||(l.cut?slice(bake(l.kind,l.cut[2]*U,l.seed),l.cut[2]*U,l.cut[0]*U,l.cut[1]*U):bake(l.kind,l.w*U,l.seed));
  // 對準時的金色光暈：把蛋糕的剪影染成金色再暈開
  function glowPic(l){
    if(l.glow)return l.glow;
    const p=layerPic(l),q=canvas(p.w+GLOW*2,p.h+GLOW*2),x=q.getContext('2d');
    x.shadowColor='#FFC72E';x.shadowBlur=GLOW*2;for(let i=0;i<3;i++)x.drawImage(p,GLOW,GLOW,p.w,p.h);
    return l.glow=q;
  }
  // 蛋糕的臉
  function face(l,y,mood){
    const s=H*.085,dx=Math.min(U*.15,l.w*U*.2),blink=mood==='smile'&&(t*1000+l.seed*37)%3400<130;
    c.strokeStyle=c.fillStyle=INK;c.lineWidth=Math.max(1.8,H*.045);c.lineCap='round';
    for(const d of [-1,1]){
      const px=d*dx;
      c.beginPath();
      if(mood==='ouch'){c.moveTo(px-d*s*.9,y-s*.8);c.lineTo(px+d*s*.5,y);c.lineTo(px-d*s*.9,y+s*.8);c.stroke()}
      else if(mood==='joy'||blink){c.arc(px,y+s*.5,s*.9,Math.PI*1.1,Math.PI*1.9);c.stroke()}
      else{c.ellipse(px,y,s*.8,s,0,0,7);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(px-s*.25,y-s*.35,s*.32,0,7);c.fill();c.fillStyle=INK}
      c.save();c.globalAlpha*=.6;c.fillStyle='#FF7AA8';c.beginPath();c.ellipse(px+d*s*1.9,y+s*1.1,s*.85,s*.5,0,0,7);c.fill();c.restore();
    }
    c.beginPath();
    if(mood==='wow'){c.ellipse(0,y+s*1.4,s*.6,s*.8,0,0,7);c.fill()}
    else if(mood==='joy'){c.arc(0,y+s*.7,s*1.05,.1,Math.PI-.1);c.closePath();c.fillStyle='#C23B5E';c.fill();c.stroke()}
    else{c.arc(0,y+s*.6,s*.8,.25,Math.PI-.25);c.stroke()}
  }
  const cloudPic=(w,tint)=>pic('cloud'+w+tint,w,w*.6,x=>{
    const g=x.createLinearGradient(0,0,0,w*.56);g.addColorStop(0,'#FFFFFF');g.addColorStop(1,tint);x.fillStyle=g;
    x.beginPath();for(const [a,b,r] of [[.2,.38,.13],[.38,.26,.2],[.6,.24,.19],[.78,.38,.14],[.5,.4,.17]]){x.moveTo(w*(a+r),w*b);x.arc(w*a,w*b,w*r,0,7)}x.fill();
  });
  const balloonPic=col=>pic('balloon'+col,S*.56,S*.72,x=>{
    const r=S*.24,g=x.createRadialGradient(S*.2,S*.18,r*.1,S*.28,S*.28,r*1.15);
    g.addColorStop(0,'#fff');g.addColorStop(.35,col);g.addColorStop(1,towerMix(col,'#7A3F6E',.22));
    x.lineWidth=2.5;x.strokeStyle=INK;x.lineJoin='round';
    x.fillStyle=col;x.beginPath();x.moveTo(S*.28,S*.55);x.lineTo(S*.23,S*.63);x.lineTo(S*.33,S*.63);x.closePath();x.fill();x.stroke();
    x.fillStyle=g;x.beginPath();x.ellipse(S*.28,S*.29,r,r*1.12,0,0,7);x.fill();x.stroke();
    x.fillStyle='#ffffffcc';x.beginPath();x.ellipse(S*.19,S*.18,r*.16,r*.3,.6,0,7);x.fill();
  });
  const basketPic=()=>pic('basket',S*.86,S*.48,x=>{
    x.translate(S*.43,4);x.lineWidth=3;x.strokeStyle=INK;x.lineJoin='round';
    const w=S*.36,h=S*.36,shape=()=>{x.beginPath();x.moveTo(-w,h*.2);x.quadraticCurveTo(-w*.9,h*1.02,-w*.5,h);x.lineTo(w*.5,h);x.quadraticCurveTo(w*.9,h*1.02,w,h*.2);x.closePath()};
    shape();x.fillStyle='#F2B872';x.fill();x.save();x.clip();
    x.strokeStyle='#C98243';x.lineWidth=2;
    for(let i=0;i<4;i++){const y=h*(.36+i*.18);x.beginPath();for(let px=-w;px<=w;px+=S*.06)x.lineTo(px,y+Math.sin((px/S*52)+i*Math.PI)*2.2);x.stroke()}
    x.fillStyle='#FFE0AE80';x.fillRect(-w,0,w*.5,h);x.restore();
    shape();x.strokeStyle=INK;x.lineWidth=3;x.stroke();
    FX.round(x,-w-S*.04,0,w*2+S*.08,h*.28,h*.14);x.fillStyle='#FF9EC0';x.fill();x.stroke();
    x.fillStyle='#ffffffa0';FX.round(x,-w,h*.05,w*1.2,h*.07,h*.035);x.fill();
    heartPath(x,0,h*.64,S*.07);x.fillStyle='#FF5A8A';x.fill();x.lineWidth=2;x.stroke();
  });
  // 野餐桌布和蛋糕盤
  const tablePic=()=>pic('table',box.w*1.8,cv.h-baseY+H*1.6,x=>{
    const w=box.w*1.8,h=cv.h-baseY+H*1.6,ry=H*.75,q=Math.max(26,H*.62);
    x.translate(w/2,ry+4);
    x.beginPath();x.moveTo(-w*.5,0);x.ellipse(0,0,w*.5,ry,0,Math.PI,0);x.lineTo(w*.5,h);x.lineTo(-w*.5,h);x.closePath();
    x.fillStyle=dark?'#D8CCE8':'#FFF8FA';x.fill();x.save();x.clip();
    x.fillStyle=scene.cloth+(dark?'80':'59');for(let px=-w/2;px<w/2;px+=q*2)x.fillRect(px,-ry-4,q,h+ry);
    for(let py=-ry;py<h;py+=q*2)x.fillRect(-w/2,py,w,q);
    const g=x.createLinearGradient(0,-ry,0,h);g.addColorStop(0,dark?'#ffffff30':'#ffffff80');g.addColorStop(.35,'#ffffff00');g.addColorStop(1,dark?'#3a1e6a70':'#c04a8040');x.fillStyle=g;x.fillRect(-w/2,-ry-4,w,h+ry);
    x.restore();
    x.strokeStyle=INK;x.lineWidth=3;x.beginPath();x.ellipse(0,0,w*.5,ry,0,Math.PI,0);x.stroke();
  });
  const standPic=()=>pic('stand',U*1.7,H*2,x=>{
    const w=U*.62,e=E*1.5;
    x.translate(U*.85,e+4);x.strokeStyle=INK;x.lineWidth=3;x.lineJoin='round';
    x.fillStyle='#2f3a6833';x.beginPath();x.ellipse(0,H*1.08,w*.62,E*1.2,0,0,7);x.fill();
    x.fillStyle=sideLight(x,w*.4,'#FFFFFF');x.beginPath();x.moveTo(-w*.16,E);x.quadraticCurveTo(-w*.1,H*.7,-w*.4,H*.95);x.ellipse(0,H*.95,w*.4,E*.9,0,Math.PI,0,true);x.quadraticCurveTo(w*.1,H*.7,w*.16,E);x.closePath();x.fill();x.stroke();
    // 盤緣的蕾絲
    x.fillStyle='#FFE3EE';
    for(let i=0;i<=22;i++){const a=Math.PI*i/22;x.beginPath();x.arc(Math.cos(a)*w,H*.1+Math.sin(a)*e,H*.11,0,7);x.fill();x.stroke()}
    x.fillStyle=sideLight(x,w,'#FFD3E4');x.beginPath();x.ellipse(0,H*.08,w,e,0,0,7);x.fill();x.stroke();
    x.fillStyle='#FFF6FA';x.beginPath();x.ellipse(0,0,w,e,0,0,7);x.fill();x.stroke();
    x.strokeStyle='#FF9EC0';x.lineWidth=2;x.beginPath();x.ellipse(0,0,w*.86,e*.82,0,0,7);x.stroke();
  });
  // 天空：白天→黃昏→星空（各畫一條漸層，依高度疊起來）
  const skyPic=i=>pic('sky'+i,4,256,x=>{const g=x.createLinearGradient(0,0,0,256);(i>1?['#161447','#3D2C82','#9A68C2']:(dark?TOWER_NIGHT:scene).sky[i]).forEach((v,k)=>g.addColorStop(k/2,v));x.fillStyle=g;x.fillRect(0,0,4,256)});
  const hillPic=()=>pic('hill',cv.w,box.h*.42,x=>{
    const w=cv.w,h=box.h*.42,hill=(y,a,col)=>{x.fillStyle=col;x.beginPath();x.moveTo(0,h);x.lineTo(0,y);x.bezierCurveTo(w*.25,y-a,w*.35,y-a,w*.55,y);x.bezierCurveTo(w*.75,y+a*.6,w*.85,y-a*.9,w,y-a*.3);x.lineTo(w,h);x.fill()};
    const [a,b,d]=(dark?TOWER_NIGHT:scene).hill;hill(h*.36,h*.3,a);hill(h*.55,-h*.2,b);hill(h*.72,h*.16,d);
    for(let i=0;i<16;i++){const px=w*((i*.61803)%1),py=h*(.8+.18*((i*.37)%1));x.fillStyle=['#fff','#FFD35C','#FF9EC0'][i%3];x.globalAlpha=dark?.6:1;x.beginPath();x.arc(px,py,3,0,7);x.fill()}
  });
  const moonPic=()=>pic('moon',S*1.1,S*1.1,x=>{
    const m=S*.55,r=S*.44,g=x.createRadialGradient(m*.75,m*.7,r*.1,m,m,r);
    g.addColorStop(0,'#FFFBE0');g.addColorStop(1,'#FFD976');x.shadowColor='#FFE9A0';x.shadowBlur=14;x.fillStyle=g;x.beginPath();x.arc(m,m,r,0,7);x.fill();x.shadowBlur=0;
    x.strokeStyle=INK;x.lineWidth=2.5;x.stroke();
    x.fillStyle='#EFC05A80';for(const [a,b,k] of [[.4,-.35,.16],[-.45,.4,.12],[.2,.55,.1]]){x.beginPath();x.arc(m+a*r,m+b*r,k*r,0,7);x.fill()}
    x.lineWidth=2.5;x.lineCap='round';for(const d of [-1,1]){x.beginPath();x.arc(m+d*r*.35,m,r*.13,Math.PI,0,true);x.stroke()}
    x.beginPath();x.arc(m,m+r*.18,r*.16,.2,Math.PI-.2);x.stroke();
  });
  // 沿路的風景：p 是高度（0 桌面～1 星空），d 是遠近（越大動得越快）
  const decor=[
    {id:'butterfly',p:.02,x:.16,s:.36,d:1,fly:.06},{cloud:1.1,p:.2,x:.12,d:1.1},{cloud:.8,p:.3,x:.86,d:.9},{id:'helicopter',p:.36,x:.5,s:.62,d:1,fly:.5},
    {cloud:1.5,p:.5,x:.8,d:1.3},{cloud:1.2,p:.6,x:.14,d:1.1},{cloud:.7,p:.72,x:.6,d:.8},{id:'rocket',p:.86,x:.14,s:.5,d:.9,fly:.03,tilt:.2},
    {id:'planet_pink',p:.97,x:.86,s:.5,d:.7,fly:.01},{id:'planet_blue',p:1.02,x:.13,s:.36,d:.6,fly:.01}
  ];
  const starDots=Array.from({length:70},(_,i)=>[(i*.61803)%1,(i*.75488)%1,.7+(i%5)*.32,i]);

  /* ---------- 玩 ---------- */
  function spawn(){
    const w=topOf().w;
    cur={kind:kinds[layers.length%kinds.length],w,seed:1+Math.floor(Math.random()*1e6),cut:null,pic:null,glow:null,x:rigX(),z:0,v:0,k:0,rot:0,mode:'hang'};
    state='in';sfx.bubble();
  }
  const hangZ=()=>baseY+cam-hangY-H;
  function tap(x,y){
    FX.ring([x,y],{color:'#FFFFFF',r:34,w:5,life:.3});
    if(state!=='hang'){sfx.pop();return}
    cur.x=rigX();
    const top=topOf(),r=towerDrop(cur.x/U-top.x,cur.w,lv);
    cur.result=r;cur.mode='fall';cur.v=60;state='fall';hop=1;
    sfx.whoosh();tone(880,.08,'triangle',0,.12);tone(560,.14,'sine',.05,.1);buzz(15);
  }
  function land(){
    const top=topOf(),r=cur.result,dx=cur.x/U-top.x,at=[mid+cur.x,screenY(layers.length*H)-H*.4];
    const l={kind:cur.kind,seed:cur.seed,x:top.x+r.x,w:r.w,cut:null,pic:null,hit:0,off:cur.x/U-top.x-r.x,mood:r.kind==='cut'?'ouch':'joy'};
    if(r.kind==='cut'){
      const w=cur.w,s=Math.sign(dx);
      const s0=s>0?Math.max(-w/2,r.x-r.w/2-dx):Math.min(w/2,r.x+r.w/2-dx)-r.w;
      l.cut=[s0,s0+r.w,w];l.off=dx+s0+r.w/2-r.x;   // 切太多會保留一大塊，滑回塔上
      const out=s>0?[s0+r.w,w/2]:[-w/2,s0];
      if(out[1]-out[0]>.015){
        const whole=layerPic(cur);
        l.pic=slice(whole,w*U,s0*U,(s0+r.w)*U);
        crumbs.push({pic:slice(whole,w*U,out[0]*U,out[1]*U),x:cur.x+(out[0]+out[1])/2*U,z:layers.length*H,vx:s*(90+Math.random()*60),vz:130,rot:0,vr:s*3.2});
      }
    }else if(r.w===cur.w)l.pic=cur.pic;
    layers.push(l);cur=null;state='settle';
    swayV+=clamp(dx*4,-1.6,1.6)+(r.kind==='cut'?Math.sign(dx)*.8:0);
    for(const q of layers){q.hit=0;if(q!==l)q.mood='joy'}
    sfx.thud();buzz(r.kind==='perfect'?30:22);
    for(const d of [-1,1])FX.burst([at[0]+d*U*l.w*.5,at[1]+H*.4],{n:6,shape:'dot',colors:['#FFFFFF','#FFE3EE'],speed:130,size:6,life:.5,g:200,up:20});
    if(r.kind==='perfect'){
      sfx.note(Math.min(11,combo+3),.3);tone(1568+combo*60,.22,'sine',.07,.1);sfx.sparkle();
      flash=1;cheer=1;combo++;pops.push({x:l.x*U,z:layers.length*H+H*.5,k:0});
      FX.ring(at,{color:'#FFD35C',r:U*.75,w:12,life:.55});FX.burst(at,{n:16,shape:'star',colors:['#FFD35C','#FFF3B0','#FF9EC0'],speed:330,size:8,life:.9});
      if(combo===4||!praised){praised=true;say('完美！');}
    }else if(r.kind==='good'){
      sfx.note(2);sfx.note(4);combo=0;cheer=.6;
      FX.ring(at,{color:'#FFFFFF',r:U*.6,w:8});FX.burst(at,{n:9,shape:'heart',colors:['#FF9EC0','#FFC2D9'],speed:230,size:8});
    }else{
      combo=0;sfx.snap();noise(.16,{type:'highpass',from:2600,to:900,vol:.08});
      FX.burst([mid+(top.x+Math.sign(dx)*top.w/2)*U,at[1]],{n:12,shape:'rect',colors:[l.kind.sponge,l.kind.cap,'#fff'],speed:240,size:6});
    }
    if(layers.length===lv.n){FX.after(360,finish);return}
    FX.after(reduceMotion?120:300,spawn);
  }
  function bounceBack(){
    state='boing';cur.mode='boing';cur.from=[cur.x,cur.z];cur.k2=0;nope=1;combo=0;
    sfx.bonk();[300,420,560,760].forEach((f,i)=>tone(f,.1,'sine',.1+i*.07,.12));buzz(20);
    FX.burst([mid+cur.x,screenY(cur.z)],{n:8,shape:'dot',colors:['#fff','#FFE3EE'],speed:180,size:6,life:.5});
  }
  // 收尾：鏡頭拉遠看整座塔，放草莓、點蠟燭、放煙火
  function finish(){
    state='end';finished=true;winT=0;cheer=1;hop=1;
    sfx.chime(2);
    FX.after(620,()=>{sfx.thud();sfx.note(6,.3);buzz(30);for(const q of layers)q.hit=0;FX.burst([mid+topOf().x*U*zoom,screenY(lv.n*H+H)],{n:14,shape:'heart',colors:['#FF5A6E','#FFC2D9','#fff'],speed:260})});
    [0,1].forEach(i=>FX.after(900+i*170,()=>{sfx.note(7+i*2,.3);sfx.snap()}));
    FX.after(1250,()=>{sfx.sparkle();say('疊好了！')});
    for(let i=0;i<6;i++)FX.after(1000+i*150,()=>{
      const p=[box.x+box.w*(.14+.72*((i*.618)%1)),box.y+box.h*(.12+.3*((i*.37)%1))];
      FX.burst(p,{n:16,shape:i%2?'star':'heart',speed:300,size:8,life:1});FX.ring(p,{color:FX_COLORS[i],r:80,w:8,life:.6});noise(.18,{from:900,to:120,vol:.07});
    });
    FX.after(1900,done);
  }
  const screenY=z=>baseY+cam-z*zoom;

  function step(dt){
    t+=dt;swing+=dt;
    const damp=r=>Math.exp(-dt*r);
    swayV+=(-130*sway-5.5*swayV)*dt;sway+=swayV*dt;
    hop*=damp(5);cheer=Math.max(0,cheer-dt*1.1);flash=Math.max(0,flash-dt*2.2);nope=Math.max(0,nope-dt*1.6);
    for(const l of layers){l.hit+=dt;l.off*=damp(18)}
    for(const p of pops)p.k+=dt/.8;
    while(pops[0]?.k>1)pops.shift();
    for(const p of crumbs){p.vz-=1500*dt;p.x+=p.vx*dt;p.z+=p.vz*dt;p.rot+=p.vr*dt}
    while(crumbs[0]&&screenY(crumbs[0].z)>cv.h+U)crumbs.shift();
    if(winT>=0){
      winT+=dt;
      const k=FX.ease.inOut(clamp((winT-.15)/.7,0,1)),fit=Math.min(1,(baseY-box.y-18)/((lv.n+1.7)*H));
      zoom=1+(fit-1)*k;cam=Math.max(0,cam*(1-k));
    }else{
      const want=Math.max(0,layers.length*H-(baseY-box.y-box.h*.7));
      cam+=(want-cam)*(1-damp(reduceMotion?30:6));
    }
    if(!cur)return;
    const vx=(rigX(.02)-rigX(-.02))/.04;
    if(cur.mode==='hang'){
      cur.k=Math.min(1,cur.k+dt/.32);cur.x=rigX();cur.z=hangZ();cur.rot=reduceMotion?0:clamp(-vx*.0005,-.1,.1);
      if(state==='in'&&cur.k>=1)state='hang';
    }else if(cur.mode==='fall'){
      cur.v+=GRAV*(H/58)*dt;cur.z-=cur.v*dt;cur.rot*=damp(16);
      const floor=layers.length*H-(cur.result.kind==='miss'?H*.8:0);
      if(cur.z<=floor){cur.z=floor;cur.result.kind==='miss'?bounceBack():land()}
    }else{
      cur.k2=Math.min(1,cur.k2+dt/.62);
      const k=FX.ease.back(cur.k2);
      cur.x=cur.from[0]+(rigX()-cur.from[0])*k;cur.z=cur.from[1]+(hangZ()-cur.from[1])*k;cur.rot=Math.sin(cur.k2*18)*.12*(1-cur.k2);
      if(cur.k2>=1){cur.mode='hang';state='hang';cur.k=1}
    }
  }

  /* ---------- 畫 ---------- */
  const aligned=()=>state==='hang'&&Math.abs(cur.x/U-topOf().x)<=lv.snap;
  function drawBack(p){
    const W=cv.w,Hh=cv.h,nightK=smooth(p,.5,.88);
    const dusk=smooth(p,.14,.5),shine=Math.max(nightK,dark?.75:0);
    if(dusk<1&&nightK<1)c.drawImage(skyPic(0),0,0,W,Hh);
    if(dusk&&nightK<1){c.globalAlpha=dusk;c.drawImage(skyPic(1),0,0,W,Hh)}
    if(nightK){c.globalAlpha=nightK;c.drawImage(skyPic(2),0,0,W,Hh)}
    c.globalAlpha=1;
    if(shine>.02){
      c.fillStyle='#FFF7D0';
      for(const [x,y,r,i] of starDots){c.globalAlpha=shine*(reduceMotion?.8:.55+.45*Math.sin(t*2.4+i*1.7));c.beginPath();c.arc(x*W,((y+p*.15)%1)*Hh,r,0,7);c.fill()}
      c.globalAlpha=1;
    }
    if(nightK>.02){
      const m=moonPic();c.drawImage(m,W*.79-m.w/2,box.y+box.h*(.2+(1-nightK)*-.5)+Math.sin(t*.8)*3,m.w,m.h);
    }
    const hill=hillPic(),hy=Hh-hill.h+p*box.h*.62;
    if(hy<Hh)c.drawImage(hill,0,hy,W,hill.h);
    for(const o of decor){
      const y=box.y+box.h*.32+(p-o.p)*box.h*1.7*o.d;
      if(y<-S||y>Hh+S)continue;
      if(o.cloud){const w=Math.round(clamp(box.w*.4,120,260)*o.cloud),q=cloudPic(w,p>.62||dark?'#B9A2E8':'#DDF0FF');c.globalAlpha=dark?.7:.92;c.drawImage(q,o.x*W-w/2+Math.sin(t*.25+o.p*9)*14,y-w*.3,w,q.h);c.globalAlpha=1}
      else{const k=reduceMotion?0:t;FX.draw(c,o.id,(o.x+Math.sin(k*.45+o.p*8)*o.fly)*W,y+Math.sin(k*1.8+o.p*5)*7,S*o.s,o.tilt||0)}
    }
  }
  // 一層蛋糕：(x,y) 是下緣的中心
  function drawLayer(l,x,y,sx,sy,rot,mood){
    const p=layerPic(l);
    c.save();c.translate(x,y);if(rot)c.rotate(rot);c.scale(sx,sy);
    c.drawImage(p,-p.w/2,-H-E-PAD,p.w,p.h);
    if(mood)face(l,-H+E+H*.36,mood);
    c.restore();
  }
  const wave=(l,delay,amp)=>{const k=l.hit-delay;return k<0||k>.9||reduceMotion?0:amp*Math.exp(-k*6)*Math.cos(k*19)};
  function drawTower(){
    c.save();c.translate(mid,baseY+cam);c.scale(zoom,zoom);
    const tb=tablePic();c.drawImage(tb,-tb.w/2/zoom,H*.35,tb.w/zoom,tb.h/zoom);   // 鏡頭拉遠時桌子不跟著縮小，才不會露出桌邊
    const st=standPic();c.drawImage(st,-st.w/2,-E*1.5-4,st.w,st.h);
    let z=0;const n=layers.length;
    layers.forEach((l,i)=>{
      const q=wave(l,(n-1-i)*.045,.2*Math.pow(.8,n-1-i)),lean=sway*Math.pow((i+1)/9,1.3)*U*.6;
      const jump=winT>1&&!reduceMotion?Math.max(0,Math.sin((winT-1)*9-i*.5))*H*.06:0;
      drawLayer(l,(l.x+l.off)*U+lean,-z-jump,1+q*.55,1-q,lean*.0012,winT>=0?'joy':l.hit<.55?l.mood:'smile');
      z+=H*(1-q)+jump*.4;
    });
    const top=topOf(),tx=top.x*U+sway*Math.pow((n+1)/9,1.3)*U*.6;
    if(state==='hang'||state==='in')guide(top,tx,z);
    if(flash>0){
      c.save();c.globalAlpha=flash;c.strokeStyle='#FFD35C';c.lineWidth=10*flash;c.beginPath();c.ellipse(tx,-z+H,top.w*U*(.55+(1-flash)*.5),E+(1-flash)*H*.5,0,0,7);c.stroke();c.restore();
    }
    for(const p of pops){
      const k=p.k,s=H*1.25*(k<.25?FX.ease.back(k/.25):1);c.globalAlpha=k>.7?(1-k)/.3:1;
      FX.draw(c,'glowingstar',p.x,-p.z-H*.5-k*H*.9,s,Math.sin(k*9)*.25);c.globalAlpha=1;
    }
    if(winT>=0)topping(tx,-z);
    for(const p of crumbs){c.save();c.translate(p.x,-p.z-H/2);c.rotate(p.rot);c.drawImage(p.pic,-p.pic.w/2,-p.pic.h/2,p.pic.w,p.pic.h);c.restore()}
    c.restore();
  }
  // 落點光圈：對準的時候變金色
  function guide(top,x,z){
    if(!lv.guide)return;
    const on=aligned(),k=reduceMotion?.5:.5+.5*Math.sin(t*5);
    c.save();c.translate(x,-z);
    c.globalAlpha=on?.55:.22+.14*k;c.fillStyle=on?'#FFD35C':'#FF7AA8';c.beginPath();c.ellipse(0,0,top.w*U*.48,E*.95,0,0,7);c.fill();
    c.globalAlpha=on?1:.8;c.strokeStyle=on?'#FFB100':'#FF5A96';c.lineWidth=4;c.setLineDash([10,9]);c.lineDashOffset=-t*26;c.beginPath();c.ellipse(0,0,top.w*U*.5,E+1,0,0,7);c.stroke();
    c.setLineDash([]);
    const hh=H*.9*(1+k*.1);
    c.globalAlpha=1;c.lineCap=c.lineJoin='round';c.beginPath();c.moveTo(-H*.24,-hh-H*.12);c.lineTo(0,-hh+H*.14);c.lineTo(H*.24,-hh-H*.12);
    c.lineWidth=H*.24;c.strokeStyle=INK;c.stroke();c.lineWidth=H*.13;c.strokeStyle=on?'#FFD35C':'#FFFFFF';c.stroke();
    c.restore();
  }
  // 塔頂：草莓落下、兩根蠟燭長出來點亮
  function topping(x,y){
    const k=clamp((winT-.35)/.27,0,1),s=H*1.15;
    if(winT>.35){
      const b=winT>.62&&!reduceMotion?Math.exp(-(winT-.62)*7)*Math.cos((winT-.62)*20)*.22:0;
      c.save();c.translate(x,y+E*.2-(1-k*k)*box.h*.5);c.scale(1+b,1-b);FX.draw(c,scene.top,0,-s*.46,s);c.restore();
    }
    [-1,1].forEach((d,i)=>{
      const a=clamp((winT-.9-i*.17)/.25,0,1);if(!a)return;
      const g=FX.ease.back(a),w=H*.17,h=H*.8*g,px=x+d*Math.min(topOf().w*U*.33,H*.95);
      c.save();c.translate(px,y+E*.25);c.lineWidth=2.5;c.strokeStyle=INK;c.fillStyle=i?'#9FD8FF':'#FFE07A';
      const stick=()=>FX.round(c,-w/2,-h,w,h,w*.35);
      stick();c.fill();c.save();c.clip();c.fillStyle='#FFFFFF';
      for(let q=0;q<4;q++){const sy=-h+q*w*1.5;c.beginPath();c.moveTo(-w,sy+w);c.lineTo(w,sy);c.lineTo(w,sy+w*.6);c.lineTo(-w,sy+w*1.6);c.fill()}
      c.restore();stick();c.stroke();
      if(a>=1){const f=1+Math.sin(t*17+i*2)*.1;flame(0,-h-H*.02,H*.16,f)}
      c.restore();
    });
  }
  function flame(x,y,r,f){
    c.save();c.translate(x,y);c.scale(1,f);
    c.globalAlpha=.35;c.fillStyle='#FFE9A0';c.beginPath();c.arc(0,-r*1.1,r*2,0,7);c.fill();c.globalAlpha=1;
    const drop=(k,col)=>{c.fillStyle=col;c.beginPath();c.moveTo(0,-r*2.4*k);c.bezierCurveTo(r*1.2*k,-r*1.1*k,r*k,0,0,0);c.bezierCurveTo(-r*k,0,-r*1.2*k,-r*1.1*k,0,-r*2.4*k);c.fill()};
    drop(1.1,INK);drop(1,'#FF9D3C');drop(.6,'#FFE36B');c.restore();
  }
  // 露比坐在氣球籃子裡，下面用緞帶吊著蛋糕
  function drawRig(){
    const bob=reduceMotion?0:Math.sin(t*2.3)*3,lift=hop*S*.16,away=winT<0?0:smooth(winT,.1,1),small=1-.38*away,x=mid+rigX()*(1-away)+(box.x+S*.5+6-mid)*away,by=hangY-E-S*.2-S*.3*away+bob-lift;
    const vx=reduceMotion?0:(rigX(.02)-rigX(-.02))/.04,tilt=clamp(vx*.0005,-.12,.12)*(1-away);
    if(cur&&cur.mode!=='fall'){
      const k=FX.ease.back(cur.k),ly=cur.mode==='hang'?hangY+H+bob*.6:screenY(cur.z),lx=mid+cur.x;
      c.strokeStyle=INK;c.lineCap='round';
      const half=cur.w*U*.3;
      for(const [w,col] of [[6,INK],[3,'#FF9EC0']]){
        c.strokeStyle=col;c.lineWidth=w;
        for(const d of [-1,1]){c.beginPath();c.moveTo(x+d*S*.16,by);c.quadraticCurveTo((x+lx)/2+d*S*.3,(by+ly-H)/2,lx+d*half*k,ly-H*k+E*.2);c.stroke()}
      }
      const glow=aligned()&&lv.guide;
      if(glow){
        const q=glowPic(cur);c.save();c.translate(lx,ly);c.rotate(cur.rot);c.globalAlpha=.75+.25*Math.sin(t*14);c.drawImage(q,-q.w/2,-H-E-PAD-GLOW,q.w,q.h);c.restore();
      }
      drawLayer(cur,lx,ly,k,k,cur.rot,cur.mode==='boing'?'ouch':glow?'joy':'smile');
      c.strokeStyle=INK;c.fillStyle='#FF7AA8';c.lineWidth=2;
      if(k>.9)for(const d of [-1,1]){const px=lx+d*half,py=ly-H+E*.15;for(const q of [-1,1]){c.beginPath();c.ellipse(px+q*6,py-1,6,4,q*.5,0,7);c.fill();c.stroke()}c.beginPath();c.arc(px,py,3,0,7);c.fill();c.stroke()}
    }else if(cur)drawLayer(cur,mid+cur.x,screenY(cur.z),.97,1.05,cur.rot,'wow');
    if(!cur||cur.mode==='fall'){
      const len=S*.22*small*(1-hop*.75),q=reduceMotion?0:Math.sin(t*9)*S*.05*(.4+hop);
      c.lineCap='round';
      for(const [w,col] of [[6,INK],[3,'#FF9EC0']])for(const d of [-1,1]){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x+d*S*.16*small,by);c.quadraticCurveTo(x+d*S*.2*small+q,by+len*.5,x+d*S*.14*small-q,by+len);c.stroke()}
    }
    c.save();c.translate(x,by);c.scale(small,small);c.rotate(tilt-(nope?Math.sin(nope*30)*.06*nope:0));
    c.strokeStyle=INK;c.lineWidth=2;
    [[-.5,-.74,'#FF9EC0'],[.5,-.78,'#9FD8FF'],[-.3,-.98,'#FFD35C'],[.32,-1.02,'#C9B5FF']].forEach(([dx,dy,col],i)=>{
      const wx=reduceMotion?0:Math.sin(t*1.9+i*1.7)*S*.02-tilt*S*.3,px=dx*S+wx,py=dy*S,q=balloonPic(col);
      c.beginPath();c.moveTo(Math.sign(dx)*S*.34,-S*.3);c.quadraticCurveTo(px*.9,-S*.4,px,py+S*.22);c.stroke();
      c.drawImage(q,px-q.w/2,py-S*.3,q.w,q.h);
    });
    const q=1+hop*.12,jump=cheer*Math.abs(Math.sin(t*11))*S*.07;
    c.save();c.translate(0,-S*.06-jump);c.scale(2-q,q);FX.draw(c,cheer>.05||winT>=0?'ruby_cheer':nope?'ruby_comfort':'ruby',0,-S*.46,S*.98);c.restore();
    const b=basketPic();c.drawImage(b,-b.w/2,-S*.38,b.w,b.h);
    c.restore();
  }
  // 左邊的小塔：疊幾層了
  function drawHud(){
    const h=clamp(box.h*.46/(lv.n+1.4),11,26),w=clamp(h*2,26,40),pad=6,x=box.x+10,hh=h*(lv.n+1.5)+pad*2,y=box.y+box.h-18-hh;
    c.save();c.globalAlpha=.92;FX.round(c,x,y,w+pad*2,hh,16);c.fillStyle='#FFFDF7';c.fill();c.strokeStyle=INK;c.lineWidth=3;c.stroke();c.globalAlpha=1;
    const cx0=x+pad+w/2;
    for(let i=0;i<lv.n;i++){
      const yy=y+hh-pad-(i+1)*h,l=layers[i],k=l?1+(l.hit<.4&&i===layers.length-1?Math.sin(l.hit*8)*.2:0):1;
      c.save();c.translate(cx0,yy+h/2);c.scale(k,k);
      FX.round(c,-w/2,-h/2+1,w,h-2,Math.min(6,h*.36));
      if(l){c.fillStyle=l.kind.sponge;c.fill();c.save();c.clip();c.fillStyle=l.kind.cap;c.fillRect(-w/2,-h/2,w,h*.5);c.restore();c.strokeStyle=INK;c.lineWidth=2;c.stroke()}
      else{c.fillStyle='#2f3a6814';c.fill();c.strokeStyle='#2f3a6840';c.lineWidth=1.5;c.setLineDash([4,3]);c.stroke();c.setLineDash([])}
      c.restore();
    }
    c.globalAlpha=winT>.6?1:.4;FX.draw(c,scene.top,cx0,y+pad+h*.62,h*1.5);c.restore();
  }
  function draw(){
    const p=winT>=0?1:clamp(cam/camMax,0,1);
    drawBack(p);drawTower();drawRig();drawHud();
  }

  /* ---------- 輸入、提示 ---------- */
  root.addEventListener('pointerdown',e=>{e.preventDefault();tap(e.clientX,e.clientY)});
  const here=pointTarget(()=>cv.client(mid+rigX(),hangY+H*.6));
  const next=()=>finished||state!=='hang'?undefined:{tap:here};
  next.auto=()=>{
    if(finished||state!=='hang')return;
    return Math.abs(rigX(.03)/U-topOf().x)<lv.perfect*.75?{tap:here}:undefined;
  };
  spawn();
  FX.loop(dt=>{if(!root.isConnected)return false;step(dt);draw()});
  idleHint(next);
  return ()=>{
    cv.fit();cache.clear();dark=isDark();
    const a=view.getBoundingClientRect(),b=root.getBoundingClientRect(),oldH=H,oldU=U;
    box={x:b.left-a.left,y:b.top-a.top,w:b.width,h:b.height};
    U=Math.min(box.w*.47,box.h*.4,330);H=U*.34;E=H*.18;S=clamp(box.h*.19,64,150);
    mid=box.x+box.w/2;baseY=box.y+box.h*.87;hangY=box.y+S*1.48+E;
    reach=Math.min((box.w-U)/2-10,U*.85);
    camMax=Math.max(1,(lv.n-1)*H-(baseY-box.y-box.h*.7));
    for(const l of layers)l.pic=null;
    if(cur){cur.pic=cur.glow=null;cur.x*=U/oldU;cur.z*=H/oldH;if(cur.from){cur.from[0]*=U/oldU;cur.from[1]*=H/oldH}}
    crumbs.length=0;
  };
};
GAMES.tower.lines=['完美！','疊好了！'];
