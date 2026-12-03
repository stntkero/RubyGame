// 魔法洞洞：拖著貓咪洞洞到處走，比洞小的東西會咻一下掉進去；吃飽了洞就變大，可以吃更大的。全部吃完大家再一起跳出來跳舞
// 每個題材四種大小，從小到大
const HOLE_THEMES=[
  {floor:'picnic',tiers:[['strawberry','cherries','apple','lollipop'],['cupcake','donut','icecream','banana'],['rabbit','cat','panda'],['car','basket']]},
  {floor:'park',tiers:[['ladybug','daisy','mushroom','clover'],['frog','chick','bee'],['dog','monkey','lion'],['elephant','giraffe']]},
  {floor:'playroom',tiers:[['candy','soccer','ribbon','star'],['teddy','balloon','room_ball'],['helicopter','rocket','room_lamp'],['sofa','castle']]},
  {floor:'beach',tiers:[['sea_starfish','sea_clam','sea_crab'],['sea_seahorse','icecream','fish'],['turtle','sea_octopus','sea_jelly'],['whale','sea_dolphin']]},
  {floor:'street',tiers:[['apple','candy','heart','sunflower'],['dog','cat','balloon'],['car','police_car','ambulance'],['fire_truck','bookshelf']]},
  {floor:'kitchen',tiers:[['cookie','candy','cherries','strawberry'],['donut','cupcake','banana','apple'],['watermelon','bowl','flower_pot'],['basket','barrel']]}
];
const HOLE_ANIMALS=new Set(['ladybug','bee','rabbit','cat','panda','frog','chick','dog','monkey','lion','elephant','giraffe','turtle','whale','fish','sea_starfish','sea_clam','sea_crab','sea_seahorse','sea_octopus','sea_jelly','sea_dolphin']);
const HOLE_CARS=new Set(['car','police_car','ambulance','fire_truck','helicopter','rocket']);
// 東西的高、洞的半徑（同一格單位）：洞到了第 n 級才吃得下第 n 種大小
const HOLE_SIZE=[1.25,1.7,2.3,2.95],HOLE_R=[1.08,1.4,1.8,2.2];
const holeTheme=L=>HOLE_THEMES[Math.max(0,L-2)%HOLE_THEMES.length];
function holeLevel(L){
  const k=Math.max(0,Math.min(10,L-2)),mix=(a,b)=>a+(b-a)*k/10;
  const tiers=[[9,4],[9,4],[8,4,1],[8,4,2],[8,4,2],[9,5,2],[9,6,2,1],[10,6,3,1],[11,7,3,1],[12,7,3,2],[14,8,4,2]][k];
  // need[j]：總共吃了幾個，洞就變成第 j+2 級
  const need=[];
  tiers.slice(0,-1).reduce((sum,n,j)=>{need.push(j?sum+Math.ceil(n*.6):Math.ceil(n*.6));return sum+n},0);
  return {tiers,need,movers:[0,0,1,2,2,3,3,4,4,5,6][k],speed:mix(.5,1.15),scale:mix(1.16,.8),each:k<5?3:4};
}
// 這一關有哪些東西（同一種大小分成幾種圖，每種最多 each 個）
function holeItems(L){
  const th=holeTheme(L),lv=holeLevel(L),list=[];
  lv.tiers.forEach((n,tier)=>{
    const kinds=shuffle(th.tiers[tier]).slice(0,Math.ceil(n/lv.each));
    for(let i=0;i<n;i++)list.push({id:kinds[i%kinds.length],tier});
  });
  return list;
}
// 擺東西：大的先放，每次試幾個地方挑最空的；(x,y) 是腳站的位置。top 是上面清單佔的高度，start 是洞的起點要留空
function holeLayout(list,W,H,top,scale,rand=Math.random){
  const start={x:W/2,y:top+(H-top)*.55},out=[];
  for(const i of list.map((_,k)=>k).sort((a,b)=>list[b].tier-list[a].tier)){
    const s=HOLE_SIZE[list[i].tier]*scale;
    let best=null,far=-1;
    for(let k=0;k<70&&far<1.15;k++){
      const x=s*.5+.1+rand()*(W-s-.2),y=top+s+rand()*(H-top-s-.6);
      let d=Math.hypot(x-start.x,(y-s*.35-start.y)*1.25)/(HOLE_R[0]*1.35+s*.5);
      for(const o of out)d=Math.min(d,Math.hypot(x-o.x,y-s/2-(o.y-o.s/2))/((s+o.s)*.5));
      if(d>far){far=d;best={i,x,y,s}}
    }
    out.push(best);
  }
  return {start,spots:out.sort((a,b)=>a.i-b.i)};
}
/* ---------- 地板 ---------- */
function holeGrass(x,w,h,u,rand,light,dark){
  x.fillStyle=light;x.fillRect(0,0,w,h);
  x.fillStyle=dark;for(let i=-h;i<w+h;i+=u*2.4){x.beginPath();x.moveTo(i,0);x.lineTo(i+u*1.2,0);x.lineTo(i+u*1.2-h*.35,h);x.lineTo(i-h*.35,h);x.fill()}
  x.lineCap='round';x.lineWidth=u*.06;x.strokeStyle='#7FC46A';
  for(let i=0;i<w*h/(u*u)*.5;i++){const a=rand()*w,b=rand()*h,z=u*.16;x.beginPath();x.moveTo(a-z,b-z);x.lineTo(a,b);x.lineTo(a+z*.2,b-z*1.3);x.moveTo(a,b);x.lineTo(a+z*1.1,b-z*.8);x.stroke()}
}
function holeFlower(x,a,b,r,color){
  x.fillStyle=color;for(let k=0;k<5;k++){x.beginPath();x.arc(a+Math.cos(k*1.257)*r,b+Math.sin(k*1.257)*r,r*.72,0,7);x.fill()}
  x.fillStyle='#FFE27A';x.beginPath();x.arc(a,b,r*.62,0,7);x.fill();
}
const HOLE_FLOOR={
  // 粉紅格子野餐墊
  picnic(x,w,h,u,rand){
    holeGrass(x,w,h,u,rand,'#C4EBA4','#B8E396');
    for(let i=0;i<26;i++)holeFlower(x,rand()*w,rand()*h,u*.1,['#fff','#FFC2DC','#FFE9A8'][i%3]);
    const m=u*.34,q=Math.min((w-m*2)/7,(h-m*2)/7),r=u*.5;
    x.fillStyle='#4f7a3a40';FX.round(x,m+u*.06,m+u*.14,w-m*2,h-m*2,r);x.fill();
    x.save();FX.round(x,m,m,w-m*2,h-m*2,r);x.fillStyle='#FFF8FB';x.fill();x.clip();
    x.fillStyle='#FF9EC455';
    for(let a=m;a<w;a+=q*2)x.fillRect(a,0,q,h);
    for(let b=m;b<h;b+=q*2)x.fillRect(0,b,w,q);
    x.restore();
    x.lineWidth=u*.14;x.strokeStyle='#FF86B4';FX.round(x,m,m,w-m*2,h-m*2,r);x.stroke();
    x.lineWidth=u*.045;x.strokeStyle='#fff';x.setLineDash([u*.18,u*.16]);FX.round(x,m,m,w-m*2,h-m*2,r);x.stroke();x.setLineDash([]);
  },
  // 有小路和池塘的草地
  park(x,w,h,u,rand){
    holeGrass(x,w,h,u,rand,'#BFE99B','#B1E08B');
    const path=()=>{x.beginPath();x.moveTo(w*.1,h*1.05);x.bezierCurveTo(w*.15,h*.72,w*.95,h*.7,w*.72,h*.42);x.bezierCurveTo(w*.6,h*.28,w*.1,h*.36,w*.16,-h*.05)};
    x.lineCap='round';x.lineWidth=u*1.75;x.strokeStyle='#D9B987';path();x.stroke();
    x.lineWidth=u*1.5;x.strokeStyle='#F6E3BD';path();x.stroke();
    x.lineWidth=u*.06;x.strokeStyle='#E7CF9F';x.setLineDash([u*.1,u*.7]);path();x.stroke();x.setLineDash([]);
    const px=w*.8,py=h*.78,pw=Math.min(w*.2,u*2.4);
    x.fillStyle='#8FCF74';x.beginPath();x.ellipse(px,py,pw*1.12,pw*.72,0,0,7);x.fill();
    x.fillStyle='#8FDDF5';x.beginPath();x.ellipse(px,py,pw,pw*.6,0,0,7);x.fill();
    x.lineWidth=u*.06;x.strokeStyle='#ffffffb0';for(const [a,b,k] of [[-.3,-.2,.3],[.25,.15,.36],[-.1,.32,.22]]){x.beginPath();x.ellipse(px+pw*a,py+pw*b,pw*k,pw*k*.3,0,Math.PI*1.1,Math.PI*1.9);x.stroke()}
    for(let i=0;i<30;i++)holeFlower(x,rand()*w,rand()*h,u*.1,['#fff','#FFB7D5','#FFE08A','#D7C4FF'][i%4]);
  },
  // 木地板和彩虹圓地毯
  playroom(x,w,h,u,rand){
    x.fillStyle='#F7DDB4';x.fillRect(0,0,w,h);
    const b=u*1.15;
    for(let i=0,y=0;y<h;y+=b,i++){
      x.fillStyle=i%2?'#F3D4A6':'#F9E2BE';x.fillRect(0,y,w,b);
      x.fillStyle='#DDB57C';x.fillRect(0,y,w,2);
      for(let k=0,a=(i%3)*u*1.3-u;a<w;a+=u*3.6,k++)x.fillRect(a,y,2,b);
      x.strokeStyle='#E7C590';x.lineWidth=1.5;for(let k=0;k<3;k++){const a=rand()*w,q=u*(.4+rand());x.beginPath();x.moveTo(a,y+b*(.25+rand()*.5));x.lineTo(a+q,y+b*(.25+rand()*.5));x.stroke()}
    }
    const cx=w/2,cy=h*.56,rx=w*.43,ry=Math.min(h*.36,rx*1.15);
    x.fillStyle='#8a5a2033';x.beginPath();x.ellipse(cx,cy+u*.14,rx,ry,0,0,7);x.fill();
    ['#FF9EC0','#FFD08A','#FFF0A8','#B8E8B0','#AEDCFF','#D5C4FF','#FFF8FB'].forEach((color,i)=>{x.fillStyle=color;x.beginPath();x.ellipse(cx,cy,rx*(1-i*.11),ry*(1-i*.11),0,0,7);x.fill()});
    x.strokeStyle='#ffffffa0';x.lineWidth=2;x.setLineDash([u*.16,u*.14]);x.beginPath();x.ellipse(cx,cy,rx*.955,ry*.955,0,0,7);x.stroke();x.setLineDash([]);
  },
  // 沙灘和海浪
  beach(x,w,h,u,rand){
    const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#FFE9BE');g.addColorStop(1,'#FFDDA6');x.fillStyle=g;x.fillRect(0,0,w,h);
    x.fillStyle='#EBC88C';for(let i=0;i<w*h/(u*u)*1.6;i++){x.beginPath();x.arc(rand()*w,rand()*h,1+rand()*1.6,0,7);x.fill()}
    x.strokeStyle='#F3D295';x.lineWidth=u*.08;x.lineCap='round';
    for(let i=0;i<9;i++){const a=rand()*w,b=h*.35+rand()*h*.65,q=u*(.7+rand()*.6);x.beginPath();x.moveTo(a-q,b);x.quadraticCurveTo(a-q*.5,b-u*.2,a,b);x.quadraticCurveTo(a+q*.5,b+u*.2,a+q,b);x.stroke()}
    const wave=(y,color)=>{x.fillStyle=color;x.beginPath();x.moveTo(0,0);x.lineTo(0,y);const n=Math.max(3,Math.round(w/(u*2.2))),q=w/n;for(let i=0;i<n;i++)x.quadraticCurveTo(q*(i+.5),y+u*(i%2?.1:.75),q*(i+1),y+u*(i%2?-.1:.15)*(i===n-1?0:1));x.lineTo(w,0);x.fill()};
    const sea=Math.max(u*3.2,h*.25);
    wave(sea+u*.34,'#FFF3D2');wave(sea+u*.16,'#FFFFFF');wave(sea,'#A8EAF2');wave(sea-u*.5,'#7FDBEC');wave(sea-u*1.1,'#5FCBE6');
  },
  // 馬路、斑馬線、草皮
  street(x,w,h,u,rand){
    x.fillStyle='#C9CCE0';x.fillRect(0,0,w,h);
    const r=Math.max(u*2.6,Math.min(w,h)*.3),cx=w*.5,cy=h*.56,e=u*.5;
    for(const [a,b,c,d] of [[-e*2,-e*2,cx-r/2,cy-r/2],[cx+r/2,-e*2,w+e*2,cy-r/2],[-e*2,cy+r/2,cx-r/2,h+e*2],[cx+r/2,cy+r/2,w+e*2,h+e*2]]){
      x.fillStyle='#9BA0C4';FX.round(x,a,b+u*.08,c-a,d-b,u*.8);x.fill();
      x.fillStyle='#F4EEDF';FX.round(x,a,b,c-a,d-b,u*.8);x.fill();
      x.save();FX.round(x,a+e*.6,b+e*.6,c-a-e*1.2,d-b-e*1.2,u*.6);x.clip();
      x.translate(a,b);holeGrass(x,c-a,d-b,u,rand,'#C2EAA2','#B5E293');
      for(let i=0;i<5;i++)holeFlower(x,rand()*(c-a),rand()*(d-b),u*.11,['#fff','#FFB7D5','#FFE08A'][i%3]);
      x.restore();
    }
    x.strokeStyle='#FFF7D8';x.lineWidth=u*.14;x.setLineDash([u*.6,u*.5]);x.lineCap='butt';
    for(const [a,b,c,d] of [[cx,0,cx,cy-r*.95],[cx,cy+r*.95,cx,h],[0,cy,cx-r*.95,cy],[cx+r*.95,cy,w,cy]]){x.beginPath();x.moveTo(a,b);x.lineTo(c,d);x.stroke()}
    x.setLineDash([]);x.fillStyle='#FFFFFFD8';
    for(let k=-2;k<=2;k++){const q=r*.11;for(const s of [-1,1]){x.fillRect(cx+k*r*.18-q/2,cy+s*r*.72-r*.14,q,r*.28);x.fillRect(cx+s*r*.72-r*.14,cy+k*r*.18-q/2,r*.28,q)}}
  },
  // 廚房磁磚和圓地墊
  kitchen(x,w,h,u){
    const n=Math.max(4,Math.round(w/(u*1.5))),q=w/n;
    for(let j=0;j*q<h;j++)for(let i=0;i<n;i++){
      x.fillStyle=(i+j)%2?'#FFF9EE':'#CDEFE3';x.fillRect(i*q,j*q,q,q);
      x.fillStyle='#ffffff90';FX.round(x,i*q+q*.1,j*q+q*.1,q*.36,q*.12,q*.06);x.fill();
    }
    x.strokeStyle='#B9DDD0';x.lineWidth=2;for(let i=0;i<=n;i++){x.beginPath();x.moveTo(i*q,0);x.lineTo(i*q,h);x.stroke()}
    for(let y=0;y<h;y+=q){x.beginPath();x.moveTo(0,y);x.lineTo(w,y);x.stroke()}
    const cx=w/2,cy=h*.56,r=Math.min(w*.36,h*.3);
    x.fillStyle='#5a8f7c33';x.beginPath();x.ellipse(cx,cy+u*.14,r,r*.8,0,0,7);x.fill();
    x.fillStyle='#FF9EC0';x.beginPath();x.ellipse(cx,cy,r,r*.8,0,0,7);x.fill();
    x.fillStyle='#FFD3E4';x.beginPath();x.ellipse(cx,cy,r*.86,r*.68,0,0,7);x.fill();
    x.strokeStyle='#fff';x.lineWidth=u*.05;x.setLineDash([u*.18,u*.14]);x.beginPath();x.ellipse(cx,cy,r*.93,r*.74,0,0,7);x.stroke();x.setLineDash([]);
  }
};
GAMES.hole = function(stage,L,done){
  const lv=holeLevel(L),list=holeItems(L),INK='#2F3A68',TAU=Math.PI*2,FLAT=.66,dpr=Math.min(2,devicePixelRatio||1);
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const root=div('g-hole'),cv=FX.canvas(root),c=cv.ctx,hud=div('g-hole-hud');
  const items=list.map((it,i)=>({...it,x:0,y:0,s:0,vx:0,vy:0,tilt:0,wob:0,flip:1,hop:0,born:-.15-i*.03,mode:'in',t:0,ox:0,oy:0,dir:1,ph:Math.random()*6,home:[0,0],walk:false,turn:0}));
  shuffle(items.filter(it=>HOLE_ANIMALS.has(it.id)||HOLE_CARS.has(it.id))).slice(0,lv.movers).forEach(it=>{it.walk=true;it.turn=Math.random()*3});
  const hole={x:0,y:0,vx:0,vy:0,tx:0,ty:0,r:0,rv:0,sq:0,sv:0,level:0,eaten:0,happy:0,oops:0,near:0,lx:0,ly:0,fill:0};
  // 上面的清單：每種東西一格，底下的小點是要吃幾個
  const chips=new Map();
  for(const it of list){
    let chip=chips.get(it.id);
    if(!chip){
      const el=div('g-hole-chip');el.innerHTML=art(it.id)+'<span class="g-hole-pips"></span><span class="g-hole-ok"></span>';
      hud.append(el);chip={el,pips:el.querySelector('.g-hole-pips'),n:0,got:0};chips.set(it.id,chip);
    }
    chip.n++;chip.pips.append(document.createElement('i'));
  }
  hud.style.setProperty('--n',chips.size);
  root.append(hud);
  let w=0,h=0,u=0,top=0,ground=null,finger=null,fingerAt=0,grab=[0,0],combo=0,comboT=0,bonkT=0,talkT=0,won=false,winT=0,spin=0;
  const nameOf=id=>(THINGS.find(t=>t.id===id)||SHOP.find(t=>t.id===id))?.n,said=new Set();

  /* ---------- 圖 ---------- */
  const cache=new Map();
  function img(id,size){
    const s=FX.sprite(id),k=id+(s.ready?'|':'?')+Math.round(size);let el=cache.get(k);
    if(!el){el=document.createElement('canvas');el.width=el.height=Math.ceil(size*dpr);const x=el.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(s.img,0,0,el.width,el.height);cache.set(k,el)}
    return el;
  }
  // 圖裡真正有東西的範圍，腳才會剛好站在影子上
  const boxes=new Map();
  function box(id){
    const s=FX.sprite(id);let b=boxes.get(s.img);
    if(!b){
      b={x0:.06,x1:.94,y1:.98};
      try{
        const z=48,el=document.createElement('canvas');el.width=el.height=z;const x=el.getContext('2d');x.drawImage(s.img,0,0,z,z);
        const d=x.getImageData(0,0,z,z).data;let x0=z,x1=0,y1=0;
        for(let i=0;i<z*z;i++)if(d[i*4+3]>90){x0=Math.min(x0,i%z);x1=Math.max(x1,i%z+1);y1=Math.max(y1,Math.floor(i/z)+1)}
        if(x1>x0)b={x0:x0/z,x1:x1/z,y1:y1/z};
      }catch(e){}
      boxes.set(s.img,b);
    }
    return b;
  }
  function paintGround(){
    ground=document.createElement('canvas');ground.width=Math.max(1,Math.round(w*dpr));ground.height=Math.max(1,Math.round(h*dpr));
    let s=7+L*31;const x=ground.getContext('2d');x.scale(dpr,dpr);
    HOLE_FLOOR[holeTheme(L).floor](x,w,h,u,()=>((s=s*16807%2147483647)/2147483647));
  }

  /* ---------- 玩法 ---------- */
  const radius=()=>HOLE_R[hole.level]*u*lv.scale;
  const edible=it=>it.tier<=hole.level;
  const inside=it=>{it.x=clamp(it.x,it.s*.42,w-it.s*.42);it.y=clamp(it.y,top+it.s*.8,h-u*.5)};
  const aim=(x,y)=>{const R=radius();hole.tx=clamp(x,R*.95,w-R*.95);hole.ty=clamp(y,top+R*.3,h-R*1.1)};
  function startFall(it){
    it.mode='fall';it.t=0;it.ox=it.x-hole.x;it.oy=it.y-hole.y;it.dir=it.ox<0?1:-1;buzz(15);
    if(HOLE_ANIMALS.has(it.id))[620,740,880,1040].forEach((f,i)=>tone(f,.07,'triangle',i*.05,.1));   // 咿～溜滑梯
    else if(HOLE_CARS.has(it.id))[0,.12].forEach(d=>tone(520,.08,'square',d,.05));                    // 叭叭
    else [760,610,480].forEach((f,i)=>tone(f,.07,'sine',i*.05,.12));                                  // 咻
  }
  function swallow(it){
    it.mode='gone';hole.eaten++;hole.sv+=2.6;hole.happy=.75;
    combo=comboT>0?combo+1:0;comboT=2.2;
    const p=cv.client(hole.x,hole.y),animal=HOLE_ANIMALS.has(it.id),chip=chips.get(it.id);
    sfx.bubble();sfx.note(Math.min(11,combo+it.tier));tone(150,.12,'sine',.02,.2);buzz(22);
    FX.ring(p,{color:'#FFD6FF',r:hole.r*1.5,w:9});
    FX.burst(p,{n:8+it.tier*4,shape:animal?'heart':'star',colors:animal?['#FF7AA8','#FFB3CF','#fff']:['#FFD35C','#E6B8FF','#fff','#9FE8FF'],speed:200+it.tier*50,up:150,size:6});
    const left=--chip.n;
    FX.fly(art(it.id),p,chip.el,{size:Math.min(it.s*.7,48),arc:40,ms:430,toScale:.55,then(){
      chip.pips.children[chip.got++]?.classList.add('on');FX.pop(chip.el,1.2);sfx.click();
      if(!left){chip.el.classList.add('ok');sfx.sparkle();FX.burst(chip.el,{n:8,speed:130,size:5,g:100})}
    }});
    const word=nameOf(it.id);
    if(word&&!said.has(it.id)&&talkT<=0){said.add(it.id);talkT=1.8;say(word)}
    if(hole.eaten>=items.length)win();
    else if(hole.level<lv.need.length&&hole.eaten>=lv.need[hole.level])grow();
  }
  function grow(){
    hole.level++;hole.fill=0;hole.happy=1.4;hole.rv+=u*9;
    const p=cv.client(hole.x,hole.y);
    sfx.chime(3);FX.after(180,()=>sfx.sparkle());buzz(40);
    say('洞洞變大了！');talkT=2.2;
    FX.ring(p,{color:'#FFD35C',r:radius()*2.2,w:16,life:.6});FX.burst(p,{n:26,speed:380,up:140});
    // 現在吃得下的大家一起跳一下
    items.forEach(it=>{if(it.tier===hole.level)it.hop=1});
  }
  function win(){
    won=true;winT=0;finger=null;hole.happy=9;
    aim(w/2,top+(h-top)*.55);
    sfx.whoosh();FX.after(150,()=>sfx.fanfare());say('大家都出來玩囉！');
    const order=shuffle(items),gap=Math.min(.06,.5/order.length);
    order.forEach((it,i)=>{it.mode='back';it.t=-.18-i*gap;it.tilt=0;it.walk=false});
    FX.after(1250,done);
  }
  function moveHole(dt){
    hole.vx+=((hole.tx-hole.x)*120-hole.vx*19)*dt;hole.vy+=((hole.ty-hole.y)*120-hole.vy*19)*dt;
    const v=Math.hypot(hole.vx,hole.vy),max=u*24;
    if(v>max){hole.vx*=max/v;hole.vy*=max/v}
    hole.x+=hole.vx*dt;hole.y+=hole.vy*dt;
    // 大家跳出來以後，洞洞縮小讓出位置
    const goal=won?(winT>.45?HOLE_R[0]*u*lv.scale:radius()*1.15):radius();
    hole.rv+=((goal-hole.r)*170-hole.rv*13)*dt;hole.r+=hole.rv*dt;
    hole.sv+=(-hole.sq*260-hole.sv*13)*dt;hole.sq=clamp(hole.sq+hole.sv*dt,-.22,.22);
    hole.happy=Math.max(0,hole.happy-dt);hole.oops=Math.max(0,hole.oops-dt);
    const from=hole.level?lv.need[hole.level-1]:0,to=hole.level<lv.need.length?lv.need[hole.level]:items.length;
    hole.fill+=((won?1:(hole.eaten-from)/(to-from))-hole.fill)*Math.min(1,dt*7);
    comboT-=dt;bonkT-=dt;talkT-=dt;spin+=dt*(won?9:2.2+Math.min(4,v/u*.4));
  }
  // 動物散步、車子開來開去
  function stroll(it,dt){
    if((it.turn-=dt)<=0){
      it.turn=1.5+Math.random()*2;const a=Math.random()*TAU,v=lv.speed*u,car=HOLE_CARS.has(it.id);
      it.vx=car?(Math.random()<.5?-1:1)*v*1.2:Math.cos(a)*v;it.vy=car?0:Math.sin(a)*v*.7;
    }
    const x=it.x,y=it.y;it.x+=it.vx*dt;it.y+=it.vy*dt;inside(it);
    if(it.x!==x+it.vx*dt)it.vx*=-1;
    if(it.y!==y+it.vy*dt)it.vy*=-1;
    if(Math.abs(it.vx)>4&&HOLE_CARS.has(it.id))it.flip=it.vx<0?-1:1;
  }
  // 站得太近的慢慢讓開，小東西才不會一直躲在大車子後面；正在被吸的不管
  function spread(dt){
    const near=it=>Math.hypot((it.x-hole.x)/hole.r,(it.y-hole.y)/(hole.r*FLAT))<1.7;
    const list=items.filter(it=>it.mode==='stand'&&!near(it)),k=Math.min(1,dt*2.5);
    for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
      const a=list[i],b=list[j],r=(a.s+b.s)*.36,dx=b.x-a.x,dy=b.y-b.s*.4-a.y+a.s*.4,d=Math.hypot(dx,dy)||1;
      if(d>=r)continue;
      const q=(r-d)/d*k,m=b.s/(a.s+b.s);
      a.x-=dx*q*m;a.y-=dy*q*m;b.x+=dx*q*(1-m);b.y+=dy*q*(1-m);inside(a);inside(b);
    }
  }
  function moveItems(dt){
    const R=hole.r,ry=R*FLAT;hole.near=0;let best=1e9;
    if(!won)spread(dt);
    for(const it of items){
      it.wob=Math.max(0,it.wob-dt*1.9);it.hop=Math.max(0,it.hop-dt*1.5);
      if(it.mode==='in'){it.born+=dt*2;if(it.born>=1){it.mode='stand';it.wob=.35}continue}
      if(it.mode==='fall'){it.t+=dt/(HOLE_ANIMALS.has(it.id)?.62:.46);if(it.t>=1)swallow(it);continue}
      if(it.mode==='back'){it.t+=dt/.55;if(it.t>=1){it.mode='dance';it.x=it.home[0];it.y=it.home[1];it.wob=.6;tone(420+Math.random()*300,.06,'triangle',0,.06)}continue}
      if(it.mode!=='stand')continue;
      if(it.walk)stroll(it,dt);
      const dx=it.x-hole.x,dy=it.y-hole.y,d=Math.hypot(dx/R,dy/ry);
      let lean=0;
      if(edible(it)){
        if(d<best){best=d;hole.lx=dx;hole.ly=dy}
        if(d<.84){startFall(it);continue}
        if(d<1.65){
          // 吸過去：越近越快，身體往洞裡歪
          const p=(1.65-d)/.81;hole.near=Math.max(hole.near,p);lean=-Math.sign(dx)*.55*p;
          it.x-=dx*Math.min(1,dt*7*p*(.25+.75*p));it.y-=dy*Math.min(1,dt*7*p*(.25+.75*p));
        }
      }else{
        const bw=it.s*.3,q=Math.hypot(dx/(R*.86+bw),dy/(ry*.86+bw*.6));
        if(q<1){
          // 太大了：推開、搖一搖
          const n=Math.hypot(dx,dy)||1;it.x+=dx/n*(1-q)*R*9*dt;it.y+=dy/n*(1-q)*R*6*dt;inside(it);
          it.wob=Math.max(it.wob,.7);hole.oops=.45;
          if(bonkT<=0){bonkT=.55;sfx.bonk();buzz(12);hole.sv-=1.6;it.wob=1;FX.burst(cv.client(it.x,it.y),{n:5,shape:'smoke',colors:['#fff','#F0E6FF'],speed:90,size:6,g:-30,up:20,life:.5})}
        }
      }
      it.tilt+=(lean-it.tilt)*Math.min(1,dt*12);
    }
    if(best>1e8){hole.lx=hole.vx;hole.ly=hole.vy}
  }

  /* ---------- 畫東西 ---------- */
  function shadow(x,y,rx,a){c.fillStyle=`rgba(47,58,104,${a})`;c.beginPath();c.ellipse(x,y,rx,rx*.36,0,0,TAU);c.fill()}
  // 站在 (x,y) 上面：腳是轉動和壓扁的中心
  function stand(it,x,y,lift,rot,sx,sy){
    const b=box(it.id),z=it.s;
    c.save();c.translate(x,y-lift);c.rotate(rot);c.scale(sx*it.flip,sy);c.drawImage(img(it.id,z),-z/2,-z*b.y1,z,z);c.restore();
  }
  function paintStanding(now){
    const R=hole.r;
    items.sort((a,b)=>a.y-b.y);
    // 腳底的光圈：吃得下的才有
    for(const it of items){
      if(it.mode!=='stand'&&it.mode!=='dance'&&it.mode!=='in')continue;
      const b=box(it.id),rx=it.s*(b.x1-b.x0)*.44,k=it.mode==='in'?clamp(it.born,0,1):1;
      if(it.mode==='stand'&&edible(it)&&!won){
        c.fillStyle=`rgba(255,255,255,${reduceMotion?.6:.5+.2*Math.sin(now*4+it.ph)})`;
        c.beginPath();c.ellipse(it.x,it.y-it.s*.02,rx*1.28,rx*.56,0,0,TAU);c.fill();
        c.lineWidth=2.5;c.strokeStyle='#FFC93C';c.stroke();
      }
      shadow(it.x,it.y-it.s*.02,rx*k,.24*k);
    }
    for(const it of items){
      if(it.mode!=='stand'&&it.mode!=='dance'&&it.mode!=='in')continue;
      if(it.mode==='in'){if(it.born>0)stand(it,it.x,it.y,(1-FX.ease.bounce(it.born))*h*.35,0,1,1);continue}
      const eat=edible(it)&&!reduceMotion,walk=it.walk&&it.mode==='stand'?Math.abs(Math.sin(now*9+it.ph)):0;
      const beat=it.mode==='dance'?Math.abs(Math.sin(now*7+it.ph)):0;
      const pulse=eat&&it.mode==='stand'?Math.sin(now*4+it.ph)*.03:0;
      const lift=it.s*(walk*.08+beat*.22+Math.sin(it.hop*Math.PI)*.45),wob=Math.sin(now*26)*it.wob*.16;
      stand(it,it.x,it.y,lift,it.tilt+wob+(walk?Math.sin(now*9+it.ph)*.06:0)+(beat?Math.sin(now*7+it.ph)*.14:0),1-pulse,1+pulse);
    }
    // 從洞裡跳出來的
    for(const it of items)if(it.mode==='back'&&it.t>0){
      const k=it.t,e=FX.ease.out(k),x=hole.x+(it.home[0]-hole.x)*e,y=hole.y+(it.home[1]-hole.y)*e,z=.35+.65*Math.min(1,k*1.8);
      stand(it,x,y,Math.sin(k*Math.PI)*(u*2.2+R*.4),(1-k)*5*it.dir,z,z);
    }
  }
  // 正在掉進洞的：先滑到中間，再沉下去；前面的洞口邊會擋住它
  function paintFalling(){
    const R=hole.r,ry=R*FLAT;
    c.save();c.beginPath();c.moveTo(hole.x-w*2,hole.y-h*2);c.lineTo(hole.x+w*2,hole.y-h*2);c.lineTo(hole.x+w*2,hole.y);c.lineTo(hole.x+R,hole.y);
    c.ellipse(hole.x,hole.y,R,ry,0,0,Math.PI);c.lineTo(hole.x-w*2,hole.y);c.closePath();c.clip();
    for(const it of items){
      if(it.mode!=='fall')continue;
      const animal=HOLE_ANIMALS.has(it.id),b=box(it.id),k=it.t,slide=1-FX.ease.out(Math.min(1,k*1.9)),drop=Math.max(0,(k-(animal?.42:.18))/(animal?.58:.82));
      const jump=animal?Math.sin(Math.min(1,k/.5)*Math.PI)*it.s*.38:0,z=it.s*(1-.5*drop*drop);
      const x=hole.x+it.ox*slide,y=hole.y+it.oy*slide+R*.1*(1-slide)+drop*drop*(it.s*1.1+R*.35)-jump;
      const rot=it.tilt*slide+it.dir*drop*(animal?.7:2.1);
      c.globalAlpha=1-Math.max(0,(drop-.8)/.2);
      c.save();c.translate(x,y-z*(b.y1-.5));c.rotate(rot);c.scale(it.flip,1);c.drawImage(img(it.id,it.s),-z/2,-z/2,z,z);c.restore();
    }
    c.restore();c.globalAlpha=1;
  }
  // 洞本體：以半徑為 1 畫，外圈是一隻紫色貓咪的臉
  const OX=1.22,OY=1.02,OC=.2;
  function holeSpace(){c.save();c.translate(hole.x,hole.y);c.scale(hole.r*(1+hole.sq),hole.r*(1-hole.sq))}
  function rimFill(){const g=c.createLinearGradient(-.4,-.8,.4,1.1);g.addColorStop(0,'#F9C6FF');g.addColorStop(.45,'#CF8BFF');g.addColorStop(1,'#8F52E6');return g}
  function paintBack(now){
    holeSpace();
    c.fillStyle='#3b1c6b38';c.beginPath();c.ellipse(0,OC+.14,OX*1.08,OY*1.04,0,0,TAU);c.fill();
    // 再吃多少會變大：外面一圈金色
    c.lineCap='round';c.lineWidth=.17;c.strokeStyle='#2F3A6855';c.beginPath();c.ellipse(0,OC,OX*1.17,OY*1.2,0,0,TAU);c.stroke();
    c.lineWidth=.11;c.strokeStyle='#FFFFFF';c.stroke();
    if(hole.fill>.01){c.strokeStyle='#FFC21F';c.beginPath();c.ellipse(0,OC,OX*1.17,OY*1.2,0,-Math.PI/2,-Math.PI/2+TAU*Math.min(1,hole.fill));c.stroke()}
    // 耳朵
    const ear=hole.near*.12+(reduceMotion?0:Math.max(0,Math.sin(now*1.7)-.93)*2.2);
    for(const s of [-1,1]){
      c.save();c.translate(s*.72,-.58);c.rotate(s*(.5+ear));
      c.lineJoin='round';c.lineWidth=.09;c.strokeStyle=INK;c.fillStyle='#DDA2FF';
      c.beginPath();c.moveTo(-.34,.2);c.quadraticCurveTo(-.2,-.34,0,-.52);c.quadraticCurveTo(.2,-.34,.34,.2);c.closePath();c.fill();c.stroke();
      c.fillStyle='#FF9ED0';c.beginPath();c.moveTo(-.17,.14);c.quadraticCurveTo(-.1,-.16,0,-.28);c.quadraticCurveTo(.1,-.16,.17,.14);c.fill();
      c.restore();
    }
    c.fillStyle=rimFill();c.beginPath();c.ellipse(0,OC,OX,OY,0,0,TAU);c.fill();c.lineWidth=.08;c.strokeStyle=INK;c.stroke();
    c.strokeStyle='#ffffffb0';c.lineWidth=.07;c.lineCap='round';c.beginPath();c.ellipse(0,OC,OX*.91,OY*.87,0,Math.PI*1.06,Math.PI*1.36);c.stroke();
    // 裡面：一圈一圈往下變深
    c.save();c.beginPath();c.ellipse(0,0,1,FLAT,0,0,TAU);c.clip();
    ['#6A37B8','#532A9C','#3E1E7E','#2A1260','#190945'].forEach((color,i)=>{const k=1-i*.17;c.fillStyle=color;c.beginPath();c.ellipse(0,i*.075,k,FLAT*k,0,0,TAU);c.fill()});
    c.scale(1,FLAT);c.lineCap='round';
    for(let a=0;a<3;a++){
      c.strokeStyle=['#FF9EE055','#9FD8FF50','#E6C2FF55'][a];c.lineWidth=.085;c.beginPath();
      for(let i=0;i<=14;i++){const r=.95-i*.06,t=spin+a*TAU/3+i*.22;c.lineTo(Math.cos(t)*r,Math.sin(t)*r+i*.012)}
      c.stroke();
    }
    c.fillStyle='#fff';
    for(let i=0;i<6;i++){const q=(spin*.12+i/6)%1,r=.95*(1-q),t=spin*.9+i*2.3;c.globalAlpha=Math.sin(q*Math.PI)*.9;c.beginPath();c.arc(Math.cos(t)*r,Math.sin(t)*r+q*.15,.035,0,TAU);c.fill()}
    c.globalAlpha=1;c.restore();
    c.lineWidth=.06;c.strokeStyle=INK;c.beginPath();c.ellipse(0,0,1,FLAT,0,Math.PI,TAU);c.stroke();
    c.restore();
  }
  function paintFront(now){
    holeSpace();
    c.beginPath();c.ellipse(0,OC,OX,OY,0,0,Math.PI);c.lineTo(-1,0);c.ellipse(0,0,1,FLAT,0,Math.PI,0,true);c.closePath();c.fillStyle=rimFill();c.fill();
    c.strokeStyle=INK;c.lineCap='round';c.lineWidth=.08;c.beginPath();c.ellipse(0,OC,OX,OY,0,0,Math.PI);c.stroke();
    c.lineWidth=.06;c.beginPath();c.ellipse(0,0,1,FLAT,0,0,Math.PI);c.stroke();
    c.strokeStyle='#ffffff80';c.lineWidth=.05;c.beginPath();c.ellipse(0,.04,1.02,FLAT*1.04,0,Math.PI*.12,Math.PI*.88);c.stroke();
    // 臉
    const happy=hole.happy>0,oops=!happy&&hole.oops>0,blink=!reduceMotion&&Math.sin(now*1.3)>.985,l=Math.hypot(hole.lx,hole.ly)||1,gx=hole.lx/l*.035,gy=hole.ly/l*.03;
    c.strokeStyle=INK;c.fillStyle=INK;c.lineWidth=.055;c.lineJoin='round';
    for(const s of [-1,1]){
      const x=s*.36,y=.85;
      if(happy||blink){c.beginPath();c.arc(x,y+.06,.11,Math.PI*1.12,Math.PI*1.88);c.stroke()}
      else if(oops){c.beginPath();c.moveTo(x+s*.1,y-.08);c.lineTo(x-s*.08,y);c.lineTo(x+s*.1,y+.08);c.stroke()}
      else{
        c.beginPath();c.ellipse(x,y,.105,.125,0,0,TAU);c.fill();
        c.fillStyle='#fff';c.beginPath();c.arc(x+gx-.025,y+gy-.04,.045,0,TAU);c.arc(x+gx+.035,y+gy+.04,.022,0,TAU);c.fill();c.fillStyle=INK;
      }
      c.fillStyle='#FF8FC4';c.beginPath();c.ellipse(s*.6,.83,.1,.065,0,0,TAU);c.fill();c.fillStyle=INK;
      c.lineWidth=.035;for(const q of [0,1]){c.beginPath();c.moveTo(s*.84,.64+q*.12);c.lineTo(s*1.2,.56+q*.2);c.stroke()}c.lineWidth=.055;
    }
    const open=happy?.13:oops?.05:.04+hole.near*.1;
    if(open>.06){
      c.fillStyle='#B2306F';c.beginPath();c.moveTo(-.12,.88);c.quadraticCurveTo(0,.84,.12,.88);c.quadraticCurveTo(.1,.88+open*1.5,0,.88+open*1.5);c.quadraticCurveTo(-.1,.88+open*1.5,-.12,.88);c.fill();c.lineWidth=.04;c.stroke();
    }else{c.lineWidth=.045;c.beginPath();c.arc(-.06,.88,.06,0,Math.PI*.95);c.stroke();c.beginPath();c.arc(.06,.88,.06,Math.PI*.05,Math.PI);c.stroke()}
    c.restore();
  }
  FX.loop((dt,now)=>{
    if(!w)return;
    if(won)winT+=dt;
    moveHole(dt);moveItems(dt);
    c.drawImage(ground,0,0,w,h);
    paintBack(now);paintFalling();paintFront(now);paintStanding(now);
  });

  /* ---------- 手指 ---------- */
  root.addEventListener('pointerdown',e=>{
    e.preventDefault();
    try{root.setPointerCapture(e.pointerId)}catch(_){}
    if(won)return;
    const p=cv.local(e),on=Math.hypot(p.x-hole.x,p.y-hole.y)<hole.r*1.3;
    finger=e.pointerId;
    // 抓到洞就照著原來的位置拖；點別的地方洞就滑過去
    grab=on?[hole.x-p.x,hole.y-p.y]:[0,0];fingerAt=performance.now();
    if(on){hole.sv+=1.5;hole.happy=Math.max(hole.happy,.2);sfx.pop()}
    else{sfx.slide();FX.ring([e.clientX,e.clientY],{color:'#E9C8FF',r:46,w:7});aim(p.x,p.y)}
    buzz(12);
  });
  // 兩隻手都在畫面上時，聽有在動的那一隻
  root.addEventListener('pointermove',e=>{
    if(won)return;
    if(e.pointerId!==finger){if(!e.buttons||finger!==null&&performance.now()-fingerAt<250)return;finger=e.pointerId;grab=[0,0]}
    fingerAt=performance.now();
    const p=cv.local(e);aim(p.x+grab[0],p.y+grab[1]);
  });
  const release=e=>{if(e.pointerId===finger)finger=null};
  root.addEventListener('pointerup',release);root.addEventListener('pointercancel',release);

  stage.append(root);
  idleHint(()=>{
    if(won||!w)return;
    let best=null,near=1e9;
    for(const it of items){
      if(it.mode!=='stand'||!edible(it))continue;
      const d=Math.hypot(it.x-hole.x,(it.y-hole.y)/FLAT);
      if(d<near){near=d;best=it}
    }
    if(!best)return;
    const x=best.x+best.vx*.2,y=best.y+best.vy*.2;
    return {from:pointTarget(()=>cv.client(hole.x,hole.y)),to:pointTarget(()=>cv.client(x,y)),hold:16};
  });
  return ()=>{
    const ow=w,oh=h;
    cv.fit();w=cv.w;h=cv.h;u=Math.sqrt(w*h)/10;top=hud.offsetTop+hud.offsetHeight+4;
    cache.clear();paintGround();
    for(const it of items)it.s=HOLE_SIZE[it.tier]*u*lv.scale;
    if(!ow){
      const {start,spots}=holeLayout(list,w/u,h/u,top/u,lv.scale);
      items.forEach((it,i)=>{it.x=spots[i].x*u;it.y=spots[i].y*u;it.home=[it.x,it.y]});
      hole.x=hole.tx=start.x*u;hole.y=hole.ty=start.y*u;hole.r=radius();
      return;
    }
    const kx=w/ow,ky=h/oh;
    for(const it of items){
      it.x*=kx;it.y*=ky;inside(it);
      it.home=[clamp(it.home[0]*kx,it.s*.42,w-it.s*.42),clamp(it.home[1]*ky,top+it.s*.8,h-u*.5)];
    }
    hole.x*=kx;hole.y*=ky;aim(hole.tx*kx,hole.ty*ky);
  };
};
GAMES.hole.lines=['洞洞變大了！','大家都出來玩囉！'];
