// 太空露比：手指到哪火箭就滑到哪，把星星收集滿，飛到星球找朋友。撞到石頭只會「咚」轉一圈，不會輸
// 每個題材：目的地星球、星雲的顏色、背景飄過的星球；top 是星球頂端的位置（朋友站的地方，以星球大小為 1）
const ROCKET_THEMES=[
  {planet:'planet_pink',top:.35,tint:['#FF6FB5','#7A4DFF','#FFB0E0'],far:['planet_blue','planet_blue']},
  {planet:'planet_blue',top:.47,tint:['#39D0E8','#4C63FF','#A8F0E0'],far:['planet_pink','planet_pink']},
  {planet:'donut',top:.42,tint:['#FF8FC8','#B45BFF','#FFD9A0'],far:['planet_pink','planet_blue']},
  {planet:'space_rock',top:.44,tint:['#8E7BFF','#3E4FD8','#FFE08A'],far:['planet_blue','planet_pink']},
  {planet:'cookie',top:.46,tint:['#FF8A6B','#C04FC0','#FFE7A8'],far:['planet_pink','planet_blue']}
];
const ROCKET_FRIENDS=['rabbit','panda','chick','cat','dog','bear','unicorn','frog','lion','pig','monkey','turtle'];
const ROCKET_POWERS=['magnet','bubble','rainbow'];
// 一波星星的排法：[左右, 往上]，以火箭的高為 1
const ROCKET_SHAPES={
  dot:[[0,0]],
  pair:[[-.45,0],[.45,.35]],
  column:[[0,0],[0,.6],[0,1.2]],
  slash:[[-.6,0],[0,.5],[.6,1]],
  arc:[[-.8,0],[-.42,.42],[0,.56],[.42,.42],[.8,0]],
  snake:[[0,0],[.5,.5],[0,1],[-.5,1.5],[0,2]]
};
function rocketLevel(L){
  const k=Math.max(0,Math.min(10,L-2)),mix=(a,b)=>a+(b-a)*k/10;
  return {
    goal:[10,11,12,13,14,15,16,17,18,19,20][k],
    speed:mix(.17,.36),                         // 星星每秒落下幾個畫面高
    pull:mix(.78,.52),                            // 多近會被吸過來（火箭高的倍數）
    assist:mix(.32,0),                           // 星星會自己往火箭靠一點
    gap:mix(.38,.95),                           // 兩波之間隔幾個畫面高
    shapes:L<4?['dot','dot','pair']:L<7?['dot','pair','dot','slash','column']:['dot','pair','dot','slash','arc','dot','snake'],
    rockEvery:9*Math.pow(.18,k/10),rocks:Math.round(mix(1,5)),rockSize:mix(.42,.74),rockSpeed:mix(.65,1.1),
    rockDrift:L<4?0:mix(.03,.2),                // 石頭斜飛
    ufoEvery:L<3?0:13,                          // 飛碟多久來送一次寶石
    drop:L<7?2:1                                // 撞到石頭會掉出幾顆可以再撿的星星
  };
}
// 第 i 波要出現什麼：cx 是畫面寬的比例，dx、dy 以火箭的高為 1。第一波固定是正上方一顆星星
function rocketWave(i,L,rand=Math.random){
  if(i===0)return [{k:'star',cx:.5,dx:0,dy:0}];
  const lv=rocketLevel(L),cx=.2+rand()*.6;
  if(i%5===3)return [{k:ROCKET_POWERS[((i-3)/5+L+1)%3],cx,dx:0,dy:0}];
  const shape=ROCKET_SHAPES[lv.shapes[Math.floor(rand()*lv.shapes.length)]],flip=rand()<.5?-1:1;
  return shape.map(([x,y])=>({k:'star',cx,dx:x*flip,dy:y}));
}
GAMES.rocket = function(stage,L,done){
  const lv=rocketLevel(L),th=ROCKET_THEMES[L%ROCKET_THEMES.length],friend=pick(ROCKET_FRIENDS,1)[0];
  const INK='#2F3A68',TAU=Math.PI*2,dpr=Math.min(2,devicePixelRatio||1);
  const rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const PEARL=['#FF9ED0','#8FE0FF','#FFE27A','#C9B0FF'];
  const SIZE={star:.56,gem:.56,magnet:.56,bubble:.56,rainbow:.56,ufo:.95,pearl:.18};
  const root=div('g-rocket'),cv=FX.canvas(root),c=cv.ctx,hud=div('g-rocket-hud');
  hud.style.setProperty('--n',lv.goal);hud.style.setProperty('--top',th.top);
  hud.innerHTML=`<div class="g-rocket-bar"><i></i></div><div class="g-rocket-head">${art('star')}</div><div class="g-rocket-goal">${art(friend,'g-rocket-friend')}${art(th.planet,'g-rocket-planet')}</div>`;
  const head=hud.querySelector('.g-rocket-head');
  root.append(hud);
  const ship={x:0,y:0,vx:0,vy:0,tx:0,ty:0,rot:0,spin:0,side:1,dizzy:0,safe:0,shield:0,magnet:0,boost:0,ribbon:0,pop:0};
  const items=[],puffs=Array.from({length:70},()=>({x:0,y:0,vx:0,vy:0,r:0,t:1,life:1,c:''})),trail=Array.from({length:24},()=>({x:0,y:0}));
  const sky=Array.from({length:74},(_,i)=>({x:Math.random(),y:Math.random(),near:i<44?0:i<66?1:2,ph:Math.random()*6}));
  const far=th.far.map((id,i)=>({id,x:i?.84:.16,y:i?.2:.75,z:i?.62:1}));
  const comet={x:0,y:0,t:9,wait:2};
  let w=0,h=0,S=0,back=null,finger=null,got=0,shown=0,wave=0,scroll=0,nextAt=0,combo=0,comboT=0,rockT=lv.rockEvery*.4,ufoT=lv.ufoEvery*.45,puffI=0,puffT=0,trailT=0,pearls=0,lastX=.5,phase='play',endT=0,warp=0;

  /* ---------- 圖：先縮到要用的大小，畫起來才順又清楚 ---------- */
  const cache=new Map();
  function pic(key,size,paint){
    const k=key+'|'+Math.round(size);let el=cache.get(k);
    if(!el){
      el=document.createElement('canvas');el.width=el.height=Math.ceil(size*dpr);
      const x=el.getContext('2d');x.imageSmoothingQuality='high';x.scale(el.width/size,el.width/size);paint(x,size);cache.set(k,el);
    }
    return el;
  }
  function img(id,size){const s=FX.sprite(id);return pic(id+(s.ready?'':'?'),size,x=>x.drawImage(s.img,0,0,size,size))}
  function put(p,x,y,size,rot=0,sx=1,sy=sx){c.save();c.translate(x,y);if(rot)c.rotate(rot);c.scale(sx,sy);c.drawImage(p,-size/2,-size/2,size,size);c.restore()}
  const glow=(x,z,color)=>{const g=x.createRadialGradient(z/2,z/2,0,z/2,z/2,z/2);g.addColorStop(0,color+'D0');g.addColorStop(.45,color+'55');g.addColorStop(1,color+'00');x.fillStyle=g;x.fillRect(0,0,z,z)};
  function starPath(x,cx,cy,r,inner=.5){
    x.beginPath();
    for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,k=i%2?r*inner:r;x.lineTo(cx+Math.cos(a)*k,cy+Math.sin(a)*k)}
    x.closePath();
  }
  const paintMini=(x,z)=>{starPath(x,z/2,z/2,z*.42);x.lineJoin='round';x.lineWidth=z*.16;x.strokeStyle=INK;x.stroke();x.fillStyle='#FFD93C';x.fill()};
  const paintPearl=color=>(x,z)=>{
    const q=z/2,g=x.createRadialGradient(q*.75,q*.65,0,q,q,q*.8);g.addColorStop(0,'#fff');g.addColorStop(.55,color);g.addColorStop(1,color);
    x.fillStyle=g;x.beginPath();x.arc(q,q,q*.78,0,TAU);x.fill();x.lineWidth=z*.11;x.strokeStyle=INK;x.stroke();
  };
  // 四角閃光
  const paintSpark=(x,z)=>{
    glow(x,z,'#FFFFFF');const q=z/2;x.fillStyle='#fff';x.beginPath();x.moveTo(q,0);x.quadraticCurveTo(q,q,z,q);x.quadraticCurveTo(q,q,q,z);x.quadraticCurveTo(q,q,0,q);x.quadraticCurveTo(q,q,q,0);x.fill();
  };
  // 道具外面的玻璃球
  const paintCapsule=(x,z)=>{
    const q=z/2,g=x.createRadialGradient(q*.8,q*.7,q*.1,q,q,q*.9);g.addColorStop(0,'#FFFFFF');g.addColorStop(.6,'#E3F4FF');g.addColorStop(1,'#8FC6FF');
    x.fillStyle=g;x.beginPath();x.arc(q,q,q*.9,0,TAU);x.fill();x.lineWidth=z*.055;x.strokeStyle=INK;x.stroke();
    x.lineWidth=z*.05;x.lineCap='round';x.strokeStyle='#fff';x.beginPath();x.arc(q,q,q*.72,Math.PI*1.1,Math.PI*1.45);x.stroke();
  };
  const paintMagnet=(x,z)=>{
    const q=z/2,r=z*.2,t=z*.16,top=z*.42,end=z*.74;
    const u=(to,from=top)=>{x.beginPath();x.moveTo(q-r,to);x.lineTo(q-r,from);if(from===top)x.arc(q,top,r,Math.PI,0);else x.moveTo(q+r,from);x.lineTo(q+r,to);x.stroke()};
    x.lineCap='butt';x.strokeStyle=INK;x.lineWidth=t+z*.08;u(end+z*.035);
    x.strokeStyle='#FF4F86';x.lineWidth=t;u(end);x.strokeStyle='#fff';u(end,end-z*.1);
  };
  // 火箭外面的泡泡護罩
  const paintShield=(x,z)=>{
    const q=z/2,g=x.createRadialGradient(q,q,q*.55,q,q,q*.95);g.addColorStop(0,'#A8F0FF00');g.addColorStop(.7,'#A8E4FF3A');g.addColorStop(1,'#FFB6EEA8');
    x.fillStyle=g;x.beginPath();x.arc(q,q,q*.94,0,TAU);x.fill();x.lineWidth=z*.014;x.strokeStyle='#E9FBFF';x.stroke();
    x.lineCap='round';x.strokeStyle='#ffffffd8';x.lineWidth=z*.035;x.beginPath();x.arc(q,q,q*.78,Math.PI*1.08,Math.PI*1.38);x.stroke();
    x.beginPath();x.arc(q,q,q*.78,Math.PI*1.46,Math.PI*1.5);x.stroke();
  };
  // 星雲：上面淡出，接到遊戲背景
  function paintBack(){
    back=document.createElement('canvas');back.width=Math.max(1,w);back.height=Math.max(1,h);
    const x=back.getContext('2d'),m=Math.max(w,h);
    const blob=(px,py,r,color)=>{const g=x.createRadialGradient(px*w,py*h,0,px*w,py*h,r*m);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');x.fillStyle=g;x.fillRect(0,0,w,h)};
    blob(.1,.36,.42,th.tint[0]+'66');blob(.95,.62,.46,th.tint[1]+'88');blob(.35,.98,.5,th.tint[0]+'77');blob(.78,.22,.26,th.tint[2]+'2c');blob(.2,.72,.22,th.tint[2]+'1e');
    x.globalCompositeOperation='destination-in';
    const g=x.createLinearGradient(0,0,0,Math.min(h,140));g.addColorStop(0,'#0000');g.addColorStop(1,'#000');x.fillStyle=g;x.fillRect(0,0,w,h);
  }

  /* ---------- 東西 ---------- */
  const fall=()=>lv.speed*h;
  function add(k,x,y,o){items.push(Object.assign({k,x,y,vx:0,vy:fall(),z:S*(SIZE[k]||1),rot:0,vr:0,age:0,wait:0,st:'fall',suck:0,pop:0,ph:Math.random()*6},o))}
  const good=it=>!['rock','ufo','pearl'].includes(it.k);
  const minY=()=>Math.max(64+S*.42,h*.42),maxY=()=>h-S*.58;
  const aim=(x,y)=>{ship.tx=clamp(x,S*.38,w-S*.38);ship.ty=clamp(y,minY(),maxY())};
  // 火箭飛在手指上面一點，露比的臉才不會被手指蓋住
  const follow=e=>{const p=cv.local(e);aim(p.x,p.y-S*.28)};
  const at=(x,y)=>cv.client(x,y);
  // 放一波，最下面那顆在 y；回傳下一波要往上隔多遠。波和波之間有一串小珠子帶路（撿了會叮叮響，不算分）
  function addWave(y,o){
    const list=rocketWave(wave++,L),x=list[0].cx,gap=lv.gap*h;
    let top=0;
    for(const p of list){top=Math.max(top,p.dy);add(p.k,clamp(p.cx*w+p.dx*S,S*.34,w-S*.34),y-p.dy*S,o)}
    const n=Math.round(gap/(S*.42));
    if(wave>1)for(let i=1;i<n;i++){
      const k=i/n,e=k*k*(3-2*k);
      add('pearl',clamp((lastX+(x-lastX)*e)*w+Math.sin(k*TAU)*S*.25,S*.3,w-S*.3),y+gap*.86*(1-k)+S*.1,{...o,ph:i});
    }
    lastX=x;
    return top*S+gap;
  }
  function spawn(dt){
    scroll+=fall()*dt*(1+warp*5);
    if(phase!=='play')return;
    if(scroll>=nextAt)nextAt=scroll+addWave(-S*.35);
    if((rockT-=dt)<=0&&items.reduce((n,it)=>n+(it.k==='rock'&&it.st==='fall'),0)<lv.rocks){
      rockT=lv.rockEvery*rnd(.8,1.3);
      const z=S*lv.rockSize*rnd(.85,1.15);
      add('rock',rnd(.15,.85)*w,-z*.6,{id:Math.random()<.6?'space_rock':'space_rock2',z,vy:fall()*lv.rockSpeed*rnd(.85,1.15),vx:(Math.random()<.5?-1:1)*lv.rockDrift*w*rnd(.4,1),vr:rnd(-.8,.8)});
    }
    if(lv.ufoEvery&&(ufoT-=dt)<=0){
      ufoT=lv.ufoEvery*rnd(.9,1.2);const d=Math.random()<.5?1:-1;
      add('ufo',d>0?-S*.5:w+S*.5,72+S*.36,{vx:d*w*.24,vy:0,gems:[.3,.68]});
      [0,1,2].forEach(i=>tone(520+i*120,.12,'sine',i*.09,.07));
    }
  }
  function puff(x,y,vx,vy,r,life,color){const p=puffs[puffI=(puffI+1)%puffs.length];p.x=x;p.y=y;p.vx=vx;p.vy=vy;p.r=r;p.t=0;p.life=life;p.c=color}
  function take(it){
    it.st='gone';
    const p=at(it.x,it.y);
    if(it.k==='pearl'){
      pearls=(pearls+1)%8;tone(988+pearls*88,.07,'sine',0,.07);buzz(6);ship.pop=Math.max(ship.pop,.35);
      FX.burst(p,{n:3,speed:90,size:4,g:0,up:10,life:.4,colors:[PEARL[it.ph%4],'#fff']});
      return;
    }
    ship.pop=1;buzz(18);
    if(ROCKET_POWERS.includes(it.k)){
      FX.ring(p,{color:'#FF9ED0',r:S*.9,w:12});FX.burst(p,{n:18,shape:'heart',colors:['#FF9ED0','#FFD35C','#fff'],speed:300});sfx.chime(4);
      if(it.k==='magnet'){ship.magnet=7;say('吸星星！')}
      else if(it.k==='bubble'){ship.shield=10;sfx.bubble();say('泡泡保護你！')}
      else{
        ship.boost=4;say('星星雨！');
        for(let i=0;i<4;i++)add('star',w/2+Math.sin(i*1.2)*Math.min(w*.32,S*1.6),-S*.35-i*S*.42,{vy:fall()*1.15});
      }
      return;
    }
    combo=comboT>0?combo+1:0;comboT=2.4;
    sfx.note(combo);
    if(combo>=4)ship.boost=Math.max(ship.boost,1.6);
    const gem=it.k==='gem',n=Math.min(gem?2:1,lv.goal-got);
    if(gem)sfx.sparkle();
    FX.ring(p,{color:gem?'#FF8FD8':'#FFE58A',r:S*.55,w:9});
    FX.burst(p,{n:gem?16:9,colors:gem?['#FF8FD8','#fff','#C9B5FF']:['#FFD93C','#FFF3B0','#fff'],speed:210,size:6,g:200});
    got+=n;
    for(let i=0;i<n;i++)FX.after(i*110,()=>FX.fly(art('star'),p,head,{size:S*.3,arc:30,ms:420,spin:200,toScale:.9,then:lightHud}));
    if(got>=lv.goal)finish();
  }
  function lightHud(){
    shown++;hud.style.setProperty('--k',shown/lv.goal);
    FX.pop(head,1.5,300);tone(1568,.07,'sine',0,.07);
  }
  // 咚！石頭彈開、火箭轉一圈，旁邊掉出星星可以撿
  function bump(it){
    const dx=it.x-ship.x,dy=it.y-ship.y,d=Math.hypot(dx,dy)||1,nx=dx/d,ny=dy/d,p=at(it.x-nx*it.z*.4,it.y-ny*it.z*.4);
    it.st='out';it.pop=1;it.vx=nx*S*2.6;it.vy=ny*S*2.6-S;it.vr=(nx<0?-1:1)*7;
    ship.vx-=nx*S*5;ship.vy-=ny*S*5;ship.side=nx<0?1:-1;
    sfx.thud();buzz(30);FX.ring(p,{color:'#fff',r:S*.6,w:10});
    if(ship.shield>0){
      // 泡泡破掉，石頭變成星星
      it.st='gone';ship.shield=0;ship.safe=.8;sfx.bubble();sfx.sparkle();
      FX.burst(p,{n:22,shape:'dot',colors:['#BFF2FF','#FFC9F0','#fff'],speed:320,g:60});
      scatter(3,it.x,it.y);
      return;
    }
    ship.spin=1;ship.dizzy=1.3;ship.safe=1.9;
    [660,560,470,400].forEach((f,i)=>tone(f,.1,'triangle',.06+i*.07,.12));
    FX.burst(p,{n:12,colors:['#FFD93C','#fff','#C9B5FF'],speed:260});
    scatter(lv.drop,ship.x,ship.y);
  }
  // 往左右兩邊跳出來的星星，等一下才吸得到，小孩才看得到它們
  function scatter(n,x,y){
    for(let i=0;i<n;i++){
      const s=n===1?ship.side:i-(n-1)/2;
      add('star',x,y,{vx:Math.sign(s||1)*S*rnd(1.8,2.6)*(s?1:.2),vy:-S*rnd(1.6,2.4),wait:.65,drop:true});
    }
  }
  function finish(){
    phase='fly';endT=0;ship.boost=3;ship.spin=0;ship.dizzy=0;
    for(const it of items)if(it.st!=='gone')it.st='poof';
    sfx.whoosh();sfx.chime(5);
    say(THINGS.find(t=>t.id===friend).n);
  }
  // 終點星球：朋友的頭要在進度條下面；畫面矮的時候火箭停在星球旁邊，不會擋住它
  const planet=()=>{
    const z=Math.min(S*1.35,h*.42,(h-96)/(th.top+1.3)),y=Math.max(h*.34,82+z*(th.top+.72)),side=h<420;
    return {z,x:w/2,y,sx:side?w/2-z*.6-S*.5:w/2,sy:side?y:Math.min(maxY()+S*.1,y+z*.42+S*.3)};
  };

  /* ---------- 每一格 ---------- */
  function moveShip(dt,now){
    let gx=ship.tx,gy=ship.ty;
    if(phase!=='play'){const p=planet();gx=p.sx;gy=p.sy}
    else if(finger===null&&!reduceMotion){gx+=Math.sin(now*1.1)*S*.09;gy+=Math.sin(now*1.9)*S*.06}
    ship.vx+=((gx-ship.x)*95-ship.vx*17)*dt;ship.vy+=((gy-ship.y)*95-ship.vy*17)*dt;
    const v=Math.hypot(ship.vx,ship.vy),max=S*10;
    if(v>max){ship.vx*=max/v;ship.vy*=max/v}
    ship.x+=ship.vx*dt;ship.y+=ship.vy*dt;
    ship.rot+=(clamp(ship.vx/(S*6),-1,1)*.5-ship.rot)*Math.min(1,dt*11);
    for(const k of ['dizzy','safe','shield','magnet','boost'])ship[k]=Math.max(0,ship[k]-dt);
    ship.spin=Math.max(0,ship.spin-dt/.8);ship.pop=Math.max(0,ship.pop-dt/.32);
    ship.ribbon+=((ship.boost>0?1:0)-ship.ribbon)*Math.min(1,dt*5);
    comboT-=dt;
    // 尾巴的煙和彩虹
    const tx=ship.x-Math.sin(ship.rot)*S*.42,ty=ship.y+Math.cos(ship.rot)*S*.42;
    if((puffT-=dt)<=0&&!reduceMotion){
      puffT=.04;
      puff(tx+rnd(-.05,.05)*S,ty+S*.1,rnd(-.3,.3)*S,fall()*1.2+S*rnd(.6,1.4),S*rnd(.03,.075),rnd(.5,.9),['#FFB84C','#FF6FA8','#FFE9B0','#B57BFF'][puffI%4]);
    }
    for(trailT+=dt;trailT>1/60;trailT-=1/60)for(let i=trail.length-1;i>0;i--){trail[i].x=trail[i-1].x;trail[i].y=trail[i-1].y+S*.05}
    trail[0].x=tx;trail[0].y=ty-S*.1;
  }
  function moveItems(dt){
    const pull=S*(ship.magnet>0?2.4:lv.pull);
    for(const it of items){
      it.age+=dt;it.pop=Math.max(0,it.pop-dt/.35);
      if(it.st==='poof'){it.suck+=dt*3.5;if(it.suck>=1)it.st='gone';continue}
      if(it.st==='suck'){
        it.suck+=dt;const k=Math.min(1,dt*(5+it.suck*30));
        it.x+=(ship.x-it.x)*k;it.y+=(ship.y-S*.12-it.y)*k;
        if(Math.hypot(ship.x-it.x,ship.y-S*.12-it.y)<S*.2||it.suck>.6)take(it);
        continue;
      }
      if(it.drop){it.vy+=(fall()*.5-it.vy)*Math.min(1,dt*2.4);it.vx*=1-Math.min(1,dt*2.6)}
      it.x+=it.vx*dt;it.y+=it.vy*dt;it.rot+=it.vr*dt;
      if(it.k==='ufo'){
        const p=it.vx>0?it.x/w:1-it.x/w;
        if(it.gems.length&&p>it.gems[0]){it.gems.shift();it.pop=1;sfx.sparkle();add('gem',it.x,it.y+S*.25,{vy:fall()*.85})}
        if(p>1.3)it.st='gone';
        continue;
      }
      const dx=ship.x-it.x,dy=ship.y-it.y,d=Math.hypot(dx,dy);
      if(it.k==='rock'){
        if(it.st==='fall'&&(it.x<it.z*.4&&it.vx<0||it.x>w-it.z*.4&&it.vx>0))it.vx*=-1;
        if(it.st==='fall'&&ship.safe<=0&&d<S*.26+it.z*.42)bump(it);
      }else{
        it.x=clamp(it.x,S*.28,w-S*.28);
        if(it.k!=='pearl'&&Math.abs(dy)<S*2&&Math.abs(dx)>4)it.x+=Math.sign(dx)*lv.assist*S*dt;
        if(it.age>it.wait&&d<(it.k==='pearl'?Math.max(pull*.7,S*.5):pull)&&it.y>S*.1){it.st='suck';if(it.k!=='pearl')sfx.slide()}
      }
      if(it.y>h+it.z||it.y<-h||it.x<-w||it.x>w*2)it.st='gone';
    }
    let n=0;for(const it of items)if(it.st!=='gone')items[n++]=it;
    items.length=n;
  }
  function step(dt,now){
    moveShip(dt,now);spawn(dt);
    if(phase==='play')moveItems(dt);
    else{
      moveItems(dt);endT+=dt;warp=endT<.5?endT/.5:Math.max(0,warp-dt*2.2);
      if(phase==='fly'&&endT>=.85){
        phase='home';
        const p=planet(),q=at(p.x,p.y-p.z*.4);
        FX.burst(q,{n:26,shape:'heart',colors:['#FF7AA8','#FFB3CF','#fff'],speed:340});FX.burst(q,{n:18,speed:380});FX.ring(q,{color:'#FFD35C',r:p.z,w:14,life:.6});
        sfx.fanfare();buzz(40);ship.pop=1;
        FX.after(450,done);
      }
    }
    for(const p of puffs)if(p.t<p.life){p.t+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt}
    for(const f of far){f.y+=dt*lv.speed*.22*f.z;if(f.y>1.3){f.y=-.3;f.x=rnd(.05,.95)}}
    comet.t+=dt*1.1;if(comet.t>1&&(comet.wait-=dt)<=0){comet.t=0;comet.wait=rnd(3,6);comet.x=rnd(.3,1.1);comet.y=rnd(.05,.4)}
  }

  /* ---------- 畫 ---------- */
  function paintSky(now){
    c.drawImage(back,0,0,w,h);
    for(const f of far){const z=S*f.z;c.globalAlpha=.4*clamp((f.y*h+z*.5)/60,0,1);put(img(f.id,z),f.x*w,f.y*h,z,.15)}
    c.fillStyle='#fff';
    for(const s of sky){
      const y=(s.y*h+scroll*(.25+s.near*.3))%h,tw=reduceMotion?.8:.55+.45*Math.sin(now*(1.4+s.near)+s.ph);
      c.globalAlpha=tw*clamp(y/40,0,1)*(.5+s.near*.22);
      if(s.near===2)put(pic('spark',18,paintSpark),s.x*w,y,18,0,1,1+warp*5);
      else{const r=s.near?1.9:1.1;c.fillRect(s.x*w-r/2,y-r/2,r,r*(1+warp*(s.near?26:14)))}
    }
    if(comet.t<1){
      const x=comet.x*w-comet.t*w*.6,y=comet.y*h+comet.t*h*.3;
      c.globalAlpha=Math.sin(comet.t*Math.PI)*.9;c.strokeStyle='#fff';c.lineWidth=2.5;c.lineCap='round';c.beginPath();c.moveTo(x,y);c.lineTo(x+w*.13,y-h*.055);c.stroke();
    }
    c.globalAlpha=1;
  }
  function paintPlanet(now){
    // 從遠遠的小點變成大星球
    const p=planet(),k=Math.max(.02,FX.ease.back(Math.min(1,endT/.75))),f=p.z*.62;
    const hop=phase==='home'&&!reduceMotion?Math.abs(Math.sin((endT-.85)*7))*f*.3:0;
    c.save();c.translate(p.x,64+(p.y-64)*k);c.scale(k,k);
    put(pic('halo',p.z*2,(x,z)=>glow(x,z,th.tint[2])),0,0,p.z*2);
    put(img(friend,f),0,-p.z*th.top-f*.4-hop,f,phase==='home'?Math.sin(now*9)*.12:0);
    put(img(th.planet,p.z),0,0,p.z);
    c.restore();
  }
  function paintItems(now){
    for(const it of items){
      const z=it.z,bob=reduceMotion?0:Math.sin(now*3+it.ph);
      const born=it.drop||it.start?FX.ease.back(Math.min(1,.3+it.age*2.5)):1,shrink=it.st==='suck'?Math.max(.5,1-it.suck*1.4):it.st==='poof'?1-it.suck:1,k=born*shrink;
      c.globalAlpha=it.k==='ufo'?1:clamp((it.y-z*.3)/50,0,1);
      if(it.k==='rock')put(img(it.id,z),it.x,it.y,z,it.rot,k*(1+it.pop*.18),k*(1-it.pop*.18));
      else if(it.k==='ufo')put(img('space_ufo',z),it.x,it.y+bob*S*.06,z,bob*.09,k*(1+it.pop*.15),k*(1-it.pop*.15));
      else if(it.k==='pearl')put(pic('pearl'+it.ph%4,z,paintPearl(PEARL[it.ph%4])),it.x,it.y,z,0,k*(1+bob*.1));
      else{
        const gem=it.k==='gem',power=!gem&&it.k!=='star';
        c.globalCompositeOperation='lighter';
        put(pic(gem||power?'glowP':'glowY',z*1.7,(x,q)=>glow(x,q,gem||power?'#E85BC8':'#E8A23C')),it.x,it.y,z*1.7,0,k*(1+bob*.1));
        c.globalCompositeOperation='source-over';
        if(it.k==='bubble')put(img('sea_bubble',z),it.x,it.y,z,bob*.12,k*(1+bob*.04));
        else if(power){
          put(pic('capsule',z,paintCapsule),it.x,it.y,z,0,k*(1+bob*.04));
          if(it.k==='magnet')put(pic('magnet',z,paintMagnet),it.x,it.y,z,bob*.25,k);
          else put(img('rainbow',z*.62),it.x,it.y,z*.62,bob*.15,k);
        }else put(img(gem?'space_gem':'glowingstar',z),it.x,it.y,z,bob*.2+(it.st==='suck'?it.suck*7:0),k*(1+bob*.05));
      }
    }
    c.globalAlpha=1;
  }
  function paintTail(now){
    c.globalCompositeOperation='lighter';
    for(const p of puffs)if(p.t<p.life){const k=p.t/p.life;c.globalAlpha=.8*(1-k);c.fillStyle=p.c;c.beginPath();c.arc(p.x,p.y,p.r*(1-k*.6),0,TAU);c.fill()}
    c.globalCompositeOperation='source-over';
    if(ship.ribbon>.02){
      c.globalAlpha=ship.ribbon;c.lineCap='round';c.lineJoin='round';c.lineWidth=S*.075;
      ['#FF6F8E','#FFB24C','#FFE65C','#6FDD9A','#6FB9FF'].forEach((col,i)=>{
        const off=(i-2)*S*.068,g=c.createLinearGradient(0,trail[0].y,0,trail[0].y+S*1.25);g.addColorStop(0,col);g.addColorStop(1,col+'00');
        c.strokeStyle=g;c.beginPath();for(const p of trail)c.lineTo(p.x+off,p.y);c.stroke();
      });
    }
    c.globalAlpha=1;
  }
  function paintFlame(now){
    const push=clamp(1-ship.vy/(S*3.5),.55,1.9)+ship.ribbon*.4,len=S*(.3+.05*Math.sin(now*31)+.035*Math.sin(now*47))*push,y0=S*.33;
    [[1,'#FF7A59'],[.7,'#FFC93C'],[.4,'#FFF6D0']].forEach(([k,col],i)=>{
      const a=S*.105*(.45+.55*k),b=y0+len*k;
      c.beginPath();c.moveTo(-a,y0);c.bezierCurveTo(-a*1.6,y0+len*k*.45,-a*.3,y0+len*k*.8,0,b);c.bezierCurveTo(a*.3,y0+len*k*.8,a*1.6,y0+len*k*.45,a,y0);
      if(!i){c.strokeStyle=INK;c.lineWidth=S*.03;c.lineJoin='round';c.stroke()}
      c.fillStyle=col;c.fill();
    });
  }
  function paintShip(now){
    const squash=Math.sin(ship.pop*Math.PI*2.2)*ship.pop*.16,turn=ship.spin?FX.ease.out(1-ship.spin)*TAU*ship.side:0,s=FX.sprite('ruby_rocket');
    const still=finger===null&&phase==='play'&&!reduceMotion?Math.sin(now*2.4)*.018:0;
    if(ship.magnet>0&&(ship.magnet>1.5||Math.sin(now*22)>0)){
      c.save();c.translate(ship.x,ship.y);c.strokeStyle='#FF9ED0';c.lineWidth=S*.045;c.lineCap='round';
      [1.1,.78].forEach((r,i)=>{c.globalAlpha=.5+.35*i;c.setLineDash([S*.16,S*.16]);c.lineDashOffset=now*S*(i%2?1:-1);c.beginPath();c.arc(0,0,S*(r-.12*((now*1.4)%1)),0,TAU);c.stroke()});
      c.restore();
    }
    c.save();c.translate(ship.x,ship.y);c.rotate(ship.rot+turn);c.scale(1+squash+still,1-squash-still);
    paintFlame(now);
    c.drawImage(img('ruby_rocket',S),-S/2,-S/2,S,S);
    if(ship.dizzy>.05&&s.ready)for(const e of [-.082,.08]){
      starPath(c,e*S,-.2*S,S*.062*(1+.15*Math.sin(now*14)),.5);c.lineJoin='round';c.lineWidth=S*.035;c.strokeStyle=INK;c.stroke();c.fillStyle='#FFD93C';c.fill();
    }
    c.restore();
    if(ship.shield>0&&(ship.shield>1.5||Math.sin(now*22)>-.3)){const z=S*1.34;put(pic('shield',z,paintShield),ship.x,ship.y,z,Math.sin(now*1.3)*.2,1+Math.sin(now*3)*.025,1-Math.sin(now*3)*.025)}
    if(ship.dizzy>0)for(let i=0;i<4;i++){
      const a=now*5+i*TAU/4,z=S*.17;
      c.globalAlpha=Math.min(1,ship.dizzy*3);put(pic('mini',z,paintMini),ship.x+Math.cos(a)*S*.36,ship.y-S*.4+Math.sin(a)*S*.1,z,a,.8+.25*Math.sin(a));
    }
    c.globalAlpha=1;
  }
  FX.loop((dt,now)=>{
    if(!w)return;
    step(dt,now);
    c.clearRect(0,0,w,h);
    paintSky(now);
    if(phase!=='play')paintPlanet(now);
    paintTail(now);paintItems(now);paintShip(now);
  });

  /* ---------- 手指 ---------- */
  let fingerAt=0;
  root.addEventListener('pointerdown',e=>{
    e.preventDefault();
    try{root.setPointerCapture(e.pointerId)}catch(_){}
    FX.ring([e.clientX,e.clientY],{color:'#fff',r:44,w:5});FX.burst([e.clientX,e.clientY],{n:5,speed:120,size:5,g:60,up:20,colors:['#FFE58A','#FFB3E0','#fff']});
    buzz(12);
    if(phase!=='play'){sfx.pop();return}
    finger=e.pointerId;fingerAt=performance.now();ship.pop=Math.max(ship.pop,.6);sfx.slide();tone(440,.1,'sine',0,.08);
    follow(e);
  });
  // 兩隻手都在畫面上時，聽有在動的那一隻
  root.addEventListener('pointermove',e=>{
    if(phase!=='play')return;
    if(e.pointerId!==finger){if(!e.buttons||finger!==null&&performance.now()-fingerAt<250)return;finger=e.pointerId}
    fingerAt=performance.now();follow(e);
  });
  const release=e=>{if(e.pointerId===finger)finger=null};
  root.addEventListener('pointerup',release);root.addEventListener('pointercancel',release);

  stage.append(root);
  ['ruby_rocket','glowingstar','space_gem','space_ufo','space_rock','space_rock2','sea_bubble','rainbow',th.planet,friend].forEach(FX.sprite);
  // 下一顆最近、拿得到的星星；ahead 秒之後會在哪裡
  function next(ahead){
    if(phase!=='play'||!w)return;
    let best=null,cost=1e9;
    for(const it of items){
      if(!good(it)||it.st!=='fall'||it.y<0||it.y>h-S*.1)continue;
      const d=Math.hypot(it.x-ship.x,it.y+it.vy*ahead-ship.y);
      if(d<cost){cost=d;best=it}
    }
    if(!best)return;
    const x=clamp(best.x+best.vx*ahead,8,w-8),y=clamp(best.y+best.vy*ahead,minY(),h-12);
    return {from:pointTarget(()=>at(ship.x,ship.y)),to:pointTarget(()=>at(x,y)),hold:16};
  }
  const getPair=()=>next(1.1);
  getPair.auto=()=>next(.25);
  idleHint(getPair);
  return ()=>{
    const ow=w,oh=h,oS=S;
    cv.fit();w=cv.w;h=cv.h;S=clamp(Math.min(h*.27,w*.4),96,240);
    cache.clear();paintBack();
    if(!ow){
      ship.x=ship.tx=w/2;ship.y=ship.ty=Math.min(maxY(),h*.76);
      for(const p of trail){p.x=ship.x;p.y=ship.y}
      // 一開始畫面上就有星星
      let y=Math.max(h*.42,64+S*.3);
      while(y>-S*.35)y-=addWave(y,{start:true});
      nextAt=-S*.35-y;
      return;
    }
    const kx=w/ow,ky=h/oh;
    for(const o of [...items,...trail,...puffs,ship]){o.x*=kx;o.y*=ky}
    for(const it of items){it.z*=S/oS;it.vx*=kx;it.vy*=ky}
    scroll*=ky;nextAt*=ky;
    aim(ship.tx*kx,ship.ty*ky);
  };
};
GAMES.rocket.lines=['吸星星！','泡泡保護你！','星星雨！'];
