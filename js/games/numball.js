// 數字泡泡：魚缸裡的小鯨魚吐出數字泡泡，泡泡往上飄；一樣的數字碰在一起變成下一個數字
const NUM_JELLY=[['#FFB3D1','#F0609C'],['#FFE57A','#F2A81D'],['#9EDCFF','#2F93E0'],['#A9EDB4','#35B066'],['#D9C2FF','#8F62E0'],
  ['#FFCB9A','#F2833A'],['#95EDE6','#1FAFA8'],['#FFB0A8','#E8574F'],['#DDF08A','#8FB320'],['#FFE7A8','#E3A92B']];
// 圓胖數字：100×140 的框裡的筆畫，用粗圓頭線條描出來（不靠字型，到哪裡都長一樣）
const NUM_STROKES=['M50 20C16 20 16 120 50 120C84 120 84 20 50 20Z','M30 42L54 22V118M30 118H78','M22 46C24 8 82 12 79 48C77 76 34 92 24 118H82','M24 30C42 8 84 20 78 48C74 64 58 66 48 66C62 66 86 72 82 96C76 128 36 126 20 106',
  'M66 120V22L20 90H86','M78 22H36L30 66C48 52 84 58 82 90C78 126 36 126 22 108','M70 22C40 34 22 68 24 92C28 128 80 126 80 92C78 60 36 58 25 88','M20 22H80C64 52 50 84 44 120',
  'M50 66C18 62 22 20 50 20C78 20 82 62 50 66C14 70 14 120 50 120C86 120 86 70 50 66Z','M76 52C72 84 26 84 24 50C24 14 78 12 78 50C78 84 62 110 40 120'];
// 泡泡比較輕、有水的阻力、彈一點，也比較快轉正（數字才好讀）
const NUM_PHYSICS={g:1150,drag:1.1,bounce:.34,friction:.12,corner:8,upright:5};
const numWord=n=>n===2?'二':NUMS[n-1];
function numballLevel(L){return {...bubbleLevel(L),water:(L-2)%4}}
// 數量點點：五個一排（單位是半徑）
function numDots(n){
  const rows=n>5?[5,n-5]:[n];
  return rows.flatMap((k,i)=>Array.from({length:k},(_,j)=>[(j-(k-1)/2)*.25,(rows.length>1?.44:.53)+i*.245]));
}
// 一顆果凍數字泡泡，畫滿 d×d
function drawNumBall(x,d,n){
  const r=d/2,[c,edge]=NUM_JELLY[n-1],INK='#2F3A68';
  x.save();x.translate(r,r);x.scale(r,r);
  const g=x.createRadialGradient(-.25,-.35,.05,0,0,.96);
  g.addColorStop(0,'#fff');g.addColorStop(.3,c);g.addColorStop(.72,c);g.addColorStop(1,edge);
  x.fillStyle=g;x.beginPath();x.arc(0,0,.95,0,7);x.fill();
  x.strokeStyle=INK;x.lineWidth=.075;x.stroke();
  // 果凍邊緣的亮圈、底下的反光
  x.strokeStyle='#ffffff80';x.lineWidth=.05;x.beginPath();x.arc(0,0,.86,0,7);x.stroke();
  x.lineCap='round';x.strokeStyle='#ffffffb0';x.lineWidth=.09;x.beginPath();x.arc(0,0,.75,.35,1.05);x.stroke();
  x.fillStyle='#fff';x.beginPath();x.ellipse(-.47,-.58,.23,.12,-.75,0,7);x.fill();
  x.beginPath();x.arc(-.71,-.27,.065,0,7);x.fill();
  // 點點
  for(const [px,py] of numDots(n)){x.fillStyle=INK;x.beginPath();x.arc(px,py,.118,0,7);x.fill();x.fillStyle='#FFE27A';x.beginPath();x.arc(px,py,.078,0,7);x.fill()}
  // 數字
  const digits=String(n).split('').map(Number),k=n>5?.0066:.0074,sx=digits.length>1?.7:1;
  x.lineJoin='round';
  for(const [w,color] of [[46,INK],[27,'#fff']])digits.forEach((q,i)=>{
    x.save();x.translate((i-(digits.length-1)/2)*.5,n>5?-.27:-.2);x.scale(k*sx,k);x.translate(-50,-70);
    x.strokeStyle=color;x.lineWidth=w;x.stroke(new Path2D(NUM_STROKES[q]));x.restore();
  });
  x.restore();
}
GAMES.numball = function(stage,L,done){
  const lv=numballLevel(L),INK='#2F3A68',clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),wide=(w,h)=>w>h*1.25;
  const water=[['#E4FBFF','#8ADDF5','#4FB4E6'],['#F4EBFF','#C5B4FA','#8F86E8'],['#E9FFF2','#93E6CB','#3FB8B0'],['#FFF1E6','#FFC3CF','#E48BC0']][lv.water];
  const friends=pick(['sea_starfish','sea_clam','sea_crab'],2);
  let face=1,turn=1,word=0;
  // 只念最後合成的那一個，連續合的時候才不會打架
  const speakNum=(n,ms)=>{const id=++word;FX.after(ms,()=>{if(id===word)say(numWord(n))})};
  const skin={
    cls:'g-numball',lv,up:true,hang:1.35,spin:0,jelly:420,damp:8,
    physics:NUM_PHYSICS,
    area(w,h){
      const wall=22,left=wide(w,h)?132:0,hud=wide(w,h)?4:clamp(h*.1,46,84)+8,lid=clamp(h*.05,18,40);
      return {x:left+wall,y:hud+lid,w:w-left-2*wall-(left?8:0),h:h-hud-lid-clamp(h*(wide(w,h)?.38:.27),88,250)};
    },
    dot(l){
      const cv=document.createElement('canvas');cv.width=cv.height=132;drawNumBall(cv.getContext('2d'),132,l);
      const im=new Image();im.src=cv.toDataURL();im.alt='';im.draggable=false;im.className='g-numball-dot';return im;
    },
    sparks:l=>[...NUM_JELLY[l-1],'#fff'],
    ball(c,l,r){
      const d=Math.ceil(skin.v.world.radii[l]*skin.v.s*2);
      c.drawImage(skin.v.cache('n'+l,d,d,x=>drawNumBall(x,d,l)),-r,-r,r*2,r*2);
    },
    back(v){
      skin.v=v;
      const {c,h,t}=v,tank=box(v);
      v.blit(v.cache('tank'+friends.map(id=>FX.sprite(id).ready),v.w,h,x=>tankBack(x,tank)),0,0);
      // 光線、小泡泡、水草、小魚：一直輕輕動
      c.save();c.beginPath();c.rect(tank.x,tank.y,tank.w,tank.h);c.clip();
      const inX=x=>clamp(x,tank.x+tank.r*.6,tank.x+tank.w-tank.r*.6);
      for(let i=0;i<3;i++){
        const bx=tank.x+tank.w*(.18+.3*i),sway=Math.sin(t*.6+i*2)*16;
        c.fillStyle='#ffffff1c';c.beginPath();c.moveTo(bx,tank.y);c.lineTo(bx+34,tank.y);c.lineTo(inX(bx+78+sway),tank.y+tank.h);c.lineTo(inX(bx-44+sway),tank.y+tank.h);c.fill();
      }
      for(let i=0;i<11;i++){
        const k=(t*(.05+i%4*.018)+i*.137)%1,r=2+i%4*1.6;
        c.strokeStyle='#ffffff90';c.lineWidth=1.6;c.beginPath();c.arc(tank.x+tank.w*((i*.23+.07)%1)+Math.sin(t*1.6+i)*7,tank.y+tank.h*(1-k),r,0,7);c.stroke();
      }
      weeds(c,tank,t);
      const fz=clamp(tank.w*.11,30,64),fk=(t*.045)%1,go=fk<.5?fk*2:2-fk*2;
      c.save();c.globalAlpha=.55;c.translate(tank.x+tank.w*(.12+.76*go),tank.y+tank.h*(.42+.05*Math.sin(t)));c.scale(fk<.5?1:-1,1);v.pic('fish',0,0,fz);c.restore();
      c.restore();
    },
    front(v){
      const tank=box(v);
      v.blit(v.cache('glass',v.w,v.h,x=>tankFront(x,tank)),0,0);
    },
    // 小鯨魚頂著泡泡，會轉頭、會跟著手游
    holder(v,y,body){
      const {c,world:w}=v,tank=box(v),edge=v.Y(-v.hang);
      const R=clamp((tank.y+tank.h-edge)*1.2,56,tank.w*.42),bx=v.X(v.hx),bob=reduceMotion?0:Math.sin(v.t*2)*3,hop=reduceMotion?0:Math.sin(v.joy*6.3)*v.joy;
      if(Math.abs(v.vx)>60)face=v.vx<0?1:-1;
      turn+=(face-turn)*.25;
      const cx=clamp(bx,tank.x+R*.42,tank.x+tank.w-R*.42),cy=edge+R*.35+bob+v.squash*8;
      c.save();c.beginPath();c.rect(tank.x,tank.y,tank.w,tank.h);c.clip();
      c.translate(cx,cy);c.rotate(clamp(v.vx*.0006,-.2,.2)+hop*.13);
      c.scale((turn<0?-1:1)*Math.max(.5,Math.abs(turn))*(1+v.squash*.12-hop*.06),1-v.squash*.14+hop*.08);
      v.pic('whale',R*.04,0,R);c.restore();
      if(y===null)return;
      const k=FX.ease.back(v.heldK),sx=(cx-v.x+turn*R*.43)/v.s,sy=-((cy-(v.y+w.H*v.s))-R*.02)/v.s,l=v.held,r=w.radii[l];
      const nr=Math.min(w.radii[v.next],R*.17/v.s),pr=nr+(r-nr)*k;
      body(v.next,sx,sy+(reduceMotion?0:Math.sin(v.t*2.6)*2),nr*FX.ease.out(v.heldK),0);
      body(l,sx+(v.hx-sx)*k,sy+(y+v.squash*3-sy)*k-bob/v.s*k,pr,0,reduceMotion?0:Math.sin(v.t*4)*.035,Math.PI/2);
    },
    drop(l){
      sfx.bubble();tone(420+l*40,.16,'sine',.02,.12);noise(.16,{type:'bandpass',from:500,to:1500,q:2,vol:.08});
      const v=skin.v;FX.burst(v.cv.client(v.X(v.hx),v.Y(-v.world.radii[l]*.6)),{n:7,shape:'dot',colors:['#fff','#BFEFFF','#8ADDF5'],speed:140,size:4,life:.5,g:-200,up:60});
    },
    land(b,speed){
      const k=clamp(speed/700,.2,1);
      tone(520-b.l*22,.09,'sine',0,.15*k);tone(900-b.l*30,.07,'sine',.05,.09*k);
    },
    merge(n,chain,fresh){
      sfx.note(n.l+chain,.2);sfx.bubble();tone(1500,.12,'sine',.1,.06);
      if(chain>1)sfx.sparkle();
      if(n.l<lv.n)speakNum(n.l,fresh?120:260);
    },
    poke(b){sfx.drip();tone(440+b.l*45,.12,'triangle',.04,.12);speakNum(b.l,60)},
    help(){sfx.pour(400);sfx.chime(2)},
    win(){sfx.chime(4);speakNum(lv.n,200)}
  };
  // 魚缸外框（包住泡泡區、鯨魚和沙子）
  function box(v){
    const top=wide(v.w,v.h)?4:clamp(v.h*.1,46,84)+8,lid=clamp(v.h*.05,18,40),W=v.world.W*v.s;
    return {x:v.x,y:top+lid,w:W,h:v.h-top-lid-8,r:Math.min(44*v.s,46),lid};
  }
  // 上面接蓋子所以是直角，只有下面兩個角是圓的
  function glass(x,b,pad,top=-4){
    const l=b.x-pad,t=b.y+top,r=b.x+b.w+pad,m=b.y+b.h+pad*.55,q=b.r+pad;
    x.beginPath();x.moveTo(l,t);x.lineTo(l,m-q);x.arcTo(l,m,l+q,m,q);x.lineTo(r-q,m);x.arcTo(r,m,r,m-q,q);x.lineTo(r,t);
  }
  function tankBack(x,b){
    // 底座影子
    x.fillStyle='#2F3A6828';x.beginPath();x.ellipse(b.x+b.w/2,b.y+b.h+2,b.w*.5,7,0,0,7);x.fill();
    // 厚玻璃
    glass(x,b,9);
    let g=x.createLinearGradient(b.x-9,0,b.x+b.w+9,0);g.addColorStop(0,'#BFEFFF');g.addColorStop(.08,'#fff');g.addColorStop(.92,'#E3F8FF');g.addColorStop(1,'#A9DDF2');
    x.fillStyle=g;x.fill();x.strokeStyle=INK;x.lineWidth=4;x.stroke();
    // 水
    x.save();glass(x,b,0);x.clip();
    g=x.createLinearGradient(0,b.y,0,b.y+b.h);g.addColorStop(0,water[0]);g.addColorStop(.5,water[1]);g.addColorStop(1,water[2]);
    x.fillStyle=g;x.fillRect(b.x,b.y,b.w,b.h);
    // 沙子和石頭
    const s=b.y+b.h,hh=clamp(b.h*.055,18,38);
    x.fillStyle='#FFE3B0';x.strokeStyle='#D9A866';x.lineWidth=3;
    x.beginPath();x.moveTo(b.x-6,s+6);x.lineTo(b.x-6,s-hh*.8);x.quadraticCurveTo(b.x+b.w*.25,s-hh*1.5,b.x+b.w*.5,s-hh*.7);x.quadraticCurveTo(b.x+b.w*.78,s-hh*.1,b.x+b.w+6,s-hh*1.1);x.lineTo(b.x+b.w+6,s+6);x.fill();x.stroke();
    for(const [px,py,r,c] of [[.1,.35,.5,'#FFB3CF'],[.2,.2,.32,'#C9B5FF'],[.88,.5,.55,'#9FD8FF'],[.78,.22,.34,'#FFD9A8'],[.5,.2,.3,'#A8E6B8']]){
      const q=hh*r;x.fillStyle=c;x.strokeStyle=INK;x.lineWidth=2.5;x.beginPath();x.ellipse(b.x+b.w*px,s-hh*py,q*1.25,q,0,0,7);x.fill();x.stroke();
      x.fillStyle='#ffffff90';x.beginPath();x.ellipse(b.x+b.w*px-q*.4,s-hh*py-q*.4,q*.4,q*.22,-.4,0,7);x.fill();
    }
    x.restore();
    friends.forEach((id,i)=>FX.draw(x,id,b.x+b.w*(i?.67:.33),s-hh*.95,hh*1.35));
    // 上面的蓋子
    const ly=b.y-b.lid;
    FX.round(x,b.x-16,ly,b.w+32,b.lid,Math.min(16,b.lid*.5));
    g=x.createLinearGradient(0,ly,0,b.y+4);g.addColorStop(0,'#FFF0A8');g.addColorStop(.5,'#FFD35C');g.addColorStop(1,'#F2A93C');
    x.fillStyle=g;x.fill();x.strokeStyle=INK;x.lineWidth=4;x.stroke();
    x.strokeStyle='#ffffffb0';x.lineWidth=Math.max(3,b.lid*.12);x.lineCap='round';x.beginPath();x.moveTo(b.x,ly+b.lid*.28);x.lineTo(b.x+b.w*.6,ly+b.lid*.28);x.stroke();
    for(let i=0;i<7;i++){x.fillStyle=i%2?'#FFF0B9':'#F59B4A';x.beginPath();x.arc(b.x+b.w*(.08+.14*i),ly+b.lid*.64,b.lid*.12,0,7);x.fill()}
    // 蓋子上的小燈光
    g=x.createLinearGradient(0,b.y,0,b.y+46);g.addColorStop(0,'#FFFBE0c0');g.addColorStop(1,'#FFFBE000');
    x.save();FX.round(x,b.x,b.y+4,b.w,60,8);x.clip();x.fillStyle=g;x.fillRect(b.x,b.y,b.w,64);x.restore();
  }
  function weeds(c,b,t){
    const s=b.y+b.h-6;
    c.lineCap='round';
    for(const [px,hh,col,n] of [[.04,.2,'#4CC38A',0],[.1,.13,'#7FDDA0',1],[.9,.15,'#4CC38A',2],[.955,.22,'#7FDDA0',3]]){
      const x=b.x+b.w*px,H=b.h*hh;
      for(const [w,color] of [[1,INK],[.6,col]]){
        c.strokeStyle=color;c.lineWidth=w*clamp(b.w*.034,10,20);c.beginPath();c.moveTo(x,s);
        for(let i=1;i<=3;i++){const y=s-H*i/3,o=Math.sin(t*1.5+n+i*.9)*5*i;c.quadraticCurveTo(x+(i%2?1:-1)*H*.1+o*.6,y+H/6,x+o,y)}
        c.stroke();
      }
    }
  }
  function tankFront(x,b){
    x.lineCap='round';x.strokeStyle='#ffffffa8';x.lineWidth=Math.max(6,b.w*.022);
    x.beginPath();x.moveTo(b.x+10,b.y+b.h*.12);x.lineTo(b.x+10,b.y+b.h*.46);x.stroke();
    x.beginPath();x.moveTo(b.x+10,b.y+b.h*.52);x.lineTo(b.x+10,b.y+b.h*.55);x.stroke();
    x.strokeStyle='#ffffff60';x.lineWidth=4;x.beginPath();x.moveTo(b.x+b.w-9,b.y+b.h*.3);x.lineTo(b.x+b.w-9,b.y+b.h*.8);x.stroke();
    glass(x,b,0,6);x.strokeStyle='#ffffff90';x.lineWidth=3;x.stroke();
  }
  if(round>0)say(`做出${numWord(lv.n)}！`);
  return bubbleGame(stage,done,skin);
};
GAMES.numball.lines=['做出四！','做出五！','做出六！','做出七！','做出八！'];
