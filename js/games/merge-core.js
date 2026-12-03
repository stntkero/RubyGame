// 動物泡泡／數字泡泡共用：關卡表、圓形物理、落點搜尋、遊戲流程（外觀和聲音由各遊戲的 skin 決定）
// 世界座標：x 0～W、y 往「底」增加（0 是罐口、H 是底），大小跟螢幕無關；數字泡泡只是畫的時候上下顛倒
const bubbleLen=(x,y)=>Math.sqrt(x*x+y*y);
const BUBBLE_DT=1/120,BUBBLE_AREA=144000,BUBBLE_STEPS=10;
// n：要合到第幾級；spawn：掉下來的前幾級的比例；start：一開始就在裡面的；base：第一級的半徑；help：給「剛好缺的那一顆」的機率（後面的關卡要合很多，給多一點才不會拖太久）
const BUBBLE_LEVELS=[
  {n:4,spawn:[1],start:[1],base:42,help:0},
  {n:5,spawn:[.6,.4],start:[1,2],base:36,help:.4},
  {n:5,spawn:[.6,.4],start:[1],base:36,help:.35},
  {n:6,spawn:[.4,.4,.2],start:[3],base:31,help:.35},
  {n:6,spawn:[.4,.4,.2],start:[],base:31,help:.3},
  {n:7,spawn:[.3,.3,.25,.15],start:[4],base:26,help:.3},
  {n:7,spawn:[.3,.3,.25,.15],start:[],base:26,help:.25},
  {n:8,spawn:[.1,.2,.3,.4],start:[5],base:23,help:.5},
  {n:8,spawn:[.1,.2,.3,.4],start:[4],base:23,help:.48},
  {n:8,spawn:[.1,.2,.3,.4],start:[3],base:23,help:.46},
  {n:8,spawn:[.1,.2,.3,.4],start:[],base:23,help:.44}
];
function bubbleLevel(L){return BUBBLE_LEVELS[Math.max(0,Math.min(BUBBLE_LEVELS.length-1,L-2))]}
function bubbleRadii(base,n){return Array.from({length:n+1},(_,l)=>base*Math.pow(1.215,l-1))}
// 把畫面上放得下的框換成世界大小：面積固定，所以直的橫的難度都一樣
function bubbleSize(w,h){
  const k=Math.max(.6,Math.min(2.9,w/h));
  return {W:Math.sqrt(BUBBLE_AREA*k),H:Math.sqrt(BUBBLE_AREA/k)};
}

// 手上最大的球放不下去之前，就要算「滿了」
function bubbleLine(H,r,hang){return Math.max(H*.07,r*(2.1-hang))}

/* ---------- 物理：位置修正＋速度重算（PBD），固定 1/120 秒 ---------- */
// top：n 級就是最高，不再合
function bubbleWorld({W,H,radii,top,g=2300,drag=.12,bounce=.18,friction=.3,corner=36,upright=2.2,line=H*.07,rand=Math.random}){
  const bodies=[],pool=[],on={};
  let count=0,seq=0;
  const contact=(a,b,nx,ny,vn)=>{
    const c=pool[count]||(pool[count]={});count++;
    c.a=a;c.b=b;c.nx=nx;c.ny=ny;c.vn=vn;c.push=0;
  };
  // 修正一個接觸：b 是 null 代表牆（用 kind 決定是哪一面）
  const solve=c=>{
    const {a,b}=c;let nx,ny,over;
    if(b){
      const dx=b.x-a.x,dy=b.y-a.y,d=bubbleLen(dx,dy)||.001;
      nx=dx/d;ny=dy/d;over=a.r+b.r-d;
    }else if(c.kind==='corner'){
      const cx=a.x<W/2?corner:W-corner,cy=H-corner,dx=a.x-cx,dy=a.y-cy,d=bubbleLen(dx,dy)||.001;
      nx=dx/d;ny=dy/d;over=d+a.r-corner;
    }else{
      nx=c.nx;ny=c.ny;over=c.kind==='floor'?a.y+a.r-H:c.kind==='left'?a.r-a.x:a.x+a.r-W;
    }
    if(over<=0)return;
    const wb=b?b.w:0,k=(b?Math.min(over,3):over)/(a.w+wb);
    c.push+=k;c.nx=nx;c.ny=ny;
    a.x-=nx*k*a.w;a.y-=ny*k*a.w;
    if(b){b.x+=nx*k*wb;b.y+=ny*k*wb}
  };
  const wall=(a,kind,nx,ny)=>{contact(a,null,nx,ny,-(a.vx*nx+a.vy*ny));pool[count-1].kind=kind};
  const collect=()=>{
    count=0;
    for(let i=0;i<bodies.length;i++){
      const a=bodies[i];if(a.fly)continue;
      if(a.x-a.r<1)wall(a,'left',-1,0);
      if(a.x+a.r>W-1)wall(a,'right',1,0);
      if(a.y+a.r>H-1)wall(a,'floor',0,1);
      if(a.r<corner&&a.y>H-corner&&(a.x<corner||a.x>W-corner))wall(a,'corner',0,1);
      for(let j=i+1;j<bodies.length;j++){
        const b=bodies[j];if(b.fly)continue;
        const dx=b.x-a.x,dy=b.y-a.y,R=a.r+b.r+1.5;
        if(dx*dx+dy*dy<R*R){
          const d=bubbleLen(dx,dy)||.001,nx=dx/d,ny=dy/d;
          contact(a,b,nx,ny,(b.vx-a.vx)*nx+(b.vy-a.vy)*ny);
        }
      }
    }
  };
  // 一樣的兩顆靠得很近就互相吸過去
  const magnet=()=>{
    for(let i=0;i<bodies.length;i++)for(let j=i+1;j<bodies.length;j++){
      const a=bodies[i],b=bodies[j];
      if(a.l!==b.l||a.l>=top||a.fly||b.fly)continue;
      const dx=b.x-a.x,dy=b.y-a.y,d=bubbleLen(dx,dy),gap=d-a.r-b.r;
      if(gap>0&&gap<24){const f=700*BUBBLE_DT/d;a.still=b.still=0;a.vx+=dx*f;a.vy+=dy*f;b.vx-=dx*f;b.vy-=dy*f}
    }
  };
  const rub=c=>{
    if(c.push<=0)return;
    const {a,b,nx,ny}=c,wb=b?b.w:0,bx=b?b.vx:0,by=b?b.vy:0;
    const vt=(bx-a.vx)*-ny+(by-a.vy)*nx-a.spin*a.r-(b?b.spin*b.r:0);
    const most=friction*c.push/BUBBLE_DT,j=Math.max(-most,Math.min(most,-vt/(3*(a.w+wb))));
    a.vx+=ny*j*a.w;a.vy-=nx*j*a.w;a.spin-=2*j*a.w/a.r;
    if(b){b.vx-=ny*j*wb;b.vy+=nx*j*wb;b.spin-=2*j*wb/b.r}
  };
  const restitution=c=>{
    if(c.push<=0||c.vn>-70)return;
    const {a,b,nx,ny}=c,wb=b?b.w:0;
    const now=((b?b.vx:0)-a.vx)*nx+((b?b.vy:0)-a.vy)*ny,j=(-bounce*c.vn-now)/(a.w+wb);
    if(j>0){a.vx-=nx*j*a.w;a.vy-=ny*j*a.w;if(b){b.vx+=nx*j*wb;b.vy+=ny*j*wb}}
    if(on.hit)on.hit(a,b,-c.vn,nx,ny);
  };
  // 兩顆合成下一級；附近的被輕輕推開
  const join=(a,b,x=(a.x+b.x)/2,y=(a.y+b.y)/2)=>{
    bodies.splice(bodies.indexOf(a),1);bodies.splice(bodies.indexOf(b),1);
    const n=add(a.l+1,x,y,(a.vx+b.vx)/2,(a.vy+b.vy)/2-90);
    n.r=Math.max(a.r,b.r);
    for(const o of bodies){
      if(o===n||o.fly)continue;
      const dx=o.x-x,dy=o.y-y,d=bubbleLen(dx,dy)||1,near=1-(d-o.r-n.goal)/(n.goal*.6);
      if(near>0){const k=95*Math.min(1,near)/d;o.vx+=dx*k;o.vy+=dy*k}
    }
    if(on.merge)on.merge(n,a,b);
    return n;
  };
  const mergeAll=()=>{
    if(self.closed)return;
    for(let i=0;i<bodies.length;i++)for(let j=i+1;j<bodies.length;j++){
      const a=bodies[i],b=bodies[j];
      if(a.l!==b.l||a.l>=top||a.fly||b.fly)continue;
      if(bubbleLen(b.x-a.x,b.y-a.y)<a.r+b.r+.8){join(a,b);return mergeAll()}
    }
  };
  // 救援：泡泡帶著兩顆一樣的飄到上面碰在一起（沒有一樣的就把最小的帶走）
  const flying=()=>{
    for(const b of bodies.filter(b=>b.fly)){
      if(!bodies.includes(b))continue;
      const f=b.fly;
      f.t=Math.min(1,f.t+BUBBLE_DT/f.s);
      const k=f.t<.5?2*f.t*f.t:1-Math.pow(-2*f.t+2,2)/2;
      b.x=f.x0+(f.x1-f.x0)*k+Math.sin(f.t*9+f.x0)*5*(1-f.t);b.y=f.y0+(f.y1-f.y0)*k;
      b.vx=b.vy=b.spin=0;
      if(f.t<1)continue;
      if(!f.mate){bodies.splice(bodies.indexOf(b),1);if(on.gone)on.gone(b)}
      else if(f.mate.fly.t>=1)join(b,f.mate,f.mx,f.y1);
    }
  };
  const slow=b=>{const v=bubbleLen(b.vx,b.vy);if(v>1500){b.vx*=1500/v;b.vy*=1500/v}};
  function add(l,x,y,vx=0,vy=0){
    const goal=radii[l],b={id:++seq,l,x,y,ox:x,oy:y,vx,vy,r:goal,goal,w:1/goal,spin:0,angle:0,age:0,still:0,fly:null};
    bodies.push(b);return b;
  }
  function step(){
    for(const b of bodies){
      b.age+=BUBBLE_DT;
      if(b.fly)continue;
      if(b.r<b.goal)b.r=Math.min(b.goal,b.r+Math.max((b.goal-b.r)*13*BUBBLE_DT,.02));
      b.vy+=g*BUBBLE_DT;
      const k=1-drag*BUBBLE_DT;
      b.vx*=k;b.vy*=k;slow(b);
      b.ox=b.x;b.oy=b.y;
    }
    magnet();
    for(const b of bodies)if(!b.fly){b.x+=b.vx*BUBBLE_DT;b.y+=b.vy*BUBBLE_DT}
    collect();
    for(let k=0;k<BUBBLE_STEPS;k++){
      if(k%2)for(let i=count-1;i>=0;i--)solve(pool[i]);else for(let i=0;i<count;i++)solve(pool[i]);
    }
    for(const b of bodies){
      if(b.fly)continue;
      b.x=Math.max(b.r,Math.min(W-b.r,b.x));b.y=Math.min(H-b.r,b.y);
      b.vx=(b.x-b.ox)/BUBBLE_DT;b.vy=(b.y-b.oy)/BUBBLE_DT;b.touch=false;slow(b);
    }
    for(let i=0;i<count;i++){
      const c=pool[i];if(c.push<=0)continue;
      c.a.touch=true;if(c.b)c.b.touch=true;
    }
    for(let i=0;i<count;i++)restitution(pool[i]);
    for(let i=0;i<count;i++)rub(pool[i]);
    for(const b of bodies){
      if(b.fly)continue;
      if(b.touch)b.spin*=1-2*BUBBLE_DT;
      // 幾乎不動就定住：疊起來不會抖、不會慢慢滑
      const speed=bubbleLen(b.vx,b.vy);
      b.still=b.touch&&speed<9&&b.r>=b.goal?b.still+1:0;
      if(b.still>10){b.x=b.ox;b.y=b.oy;b.vx=b.vy=b.spin=0}
      b.angle+=b.spin*BUBBLE_DT;
      // 慢下來就像不倒翁轉正（只影響畫面，不影響物理）
      b.angle=Math.atan2(Math.sin(b.angle),Math.cos(b.angle))*(1-upright*BUBBLE_DT*Math.max(0,1-speed/120));
    }
    mergeAll();
    if(self.flying)flying();
  }
  const self={
    W,H,radii,bodies,on,add,step,closed:false, // closed：過關之後不再合
    get flying(){return bodies.some(b=>b.fly)},
    // 第 l 級的球從 x 掉下去會停在哪裡（y）、碰到誰；rest：還在半空中掉的不算
    land(l,x,rest=false){
      const r=radii[l];let y=H-r,hit=null;
      for(const b of bodies){
        const dx=x-b.x,R=r+b.r;
        if(b.fly||rest&&b.dropped||Math.abs(dx)>=R)continue;
        const t=b.y-Math.sqrt(R*R-dx*dx);
        if(t<y){y=t;hit=b}
      }
      return {y,hit};
    },
    clampX:(l,x)=>Math.max(radii[l]+.5,Math.min(W-radii[l]-.5,x)),
    drop(l,x,y=0){
      const b=add(l,self.clampX(l,x+(rand()-.5)),y,0,60);b.dropped=true;return b;
    },
    // 快滿出來：有東西停在最上面一小段（line 以上）
    full(){return bodies.some(b=>!b.fly&&b.age>.7&&b.y-b.r<line&&bubbleLen(b.vx,b.vy)<140)},
    // 把最小（big：最大）的幾對一樣的送作堆；滿出來的時候一定找得到，萬一找不到就帶走最小的三顆
    rescue(max=3,big=false){
      const free=bodies.filter(b=>!b.fly).sort((a,b)=>(big?b.l-a.l:a.l-b.l)||a.x-b.x),pairs=[];
      for(let i=0;i+1<free.length&&pairs.length<max;i++)if(free[i].l===free[i+1].l&&free[i].l<top){pairs.push([free[i],free[i+1]]);i++}
      const lift=(b,mate,x1,y1,mx)=>{b.fly={t:0,s:.85,x0:b.x,y0:b.y,x1,y1,mx,mate}};
      pairs.forEach(([a,b],i)=>{
        const r=radii[a.l],mx=Math.max(r*2,Math.min(W-r*2,W*(i+1)/(pairs.length+1)));
        lift(a,b,mx-r*.8,-r*.3,mx);lift(b,a,mx+r*.8,-r*.3,mx);
      });
      if(!pairs.length&&!big)free.slice(0,3).forEach(b=>lift(b,null,b.x,-b.r*4,b.x));
      return pairs.length>0||!big;
    },
    // 點一下：往上跳
    poke(b,v=330){b.still=0;b.vy-=v;b.vx+=(rand()-.5)*120;b.spin+=(rand()-.5)*8},
    at(x,y,pad=6){return bodies.find(b=>!b.fly&&bubbleLen(b.x-x,b.y-y)<b.r+pad)},
    // 手機轉方向：世界換成新的長寬（面積一樣），大家照比例搬過去，物理自己擠開
    resize(w,h,l){
      const kx=w/W,ky=h/H;W=self.W=w;H=self.H=h;line=l;
      for(const b of bodies){
        b.still=0;b.x=Math.max(b.r,Math.min(W-b.r,b.x*kx));b.y=Math.min(H-b.r,b.y*ky);b.ox=b.x;b.oy=b.y;
        if(b.fly){b.fly.x0*=kx;b.fly.x1*=kx;b.fly.y0*=ky;if(b.fly.mx)b.fly.mx*=kx}
      }
    },
    calm:()=>bodies.every(b=>!b.fly&&bubbleLen(b.vx,b.vy)<45),
    copy(){
      const c=bubbleWorld({W,H,radii,top,g,drag,bounce,friction,corner,upright,line,rand:()=>.5});
      for(const b of bodies)if(!b.fly)c.bodies.push({...b});
      return c;
    }
  };
  return self;
}

/* ---------- 落點搜尋（示範與自動試玩）：每個位置都先在複製的世界裡試掉一次，挑最好的 ---------- */
function bubbleScore(w){
  let s=0,high=w.H;
  const B=w.bodies;
  for(let i=0;i<B.length;i++){
    const a=B[i],v=Math.pow(2.6,a.l);s+=v*1.2;high=Math.min(high,a.y-a.r);
    for(let j=i+1;j<B.length;j++){
      const b=B[j],gap=Math.max(0,bubbleLen(a.x-b.x,a.y-b.y)-a.r-b.r);
      // 一樣的離越近越好，差一級的放旁邊也好
      if(a.l===b.l)s+=v*.35*Math.max(0,1-gap/(w.W*.5));
      else if(Math.abs(a.l-b.l)===1)s+=Math.min(v,Math.pow(2.6,b.l))*.12*Math.max(0,1-gap/(w.W*.25));
    }
  }
  return s+Math.max(0,high)*.02-Math.max(0,w.H*.2-high)*.6;
}
// 一次試一個位置（每一格只算一點點，不會卡住畫面）；done 之後 x 就是答案
function bubbleSearch(w,l){
  const xs=[];
  for(const b of w.bodies)if(b.l===l)xs.push(b.x,b.x-b.r*.7,b.x+b.r*.7);
  for(let k=0;k<8;k++)xs.push(w.radii[l]+(w.W-2*w.radii[l])*k/7);
  let i=0,top=-Infinity;
  const self={l,x:w.W/2,done:false,next(){
    const x=w.clampX(l,xs[i]),c=w.copy(),{hit}=w.land(l,x);
    c.drop(l,x);
    for(let k=0;k<130&&!(k>50&&c.calm());k++)c.step();
    // 一樣好的話，選正對著掉上去的：小孩一看就懂
    const s=bubbleScore(c)+(hit&&hit.l===l?Math.pow(2.6,l)*(1-Math.abs(x-hit.x)/(w.radii[l]*2)):0);
    if(s>top+1e-6){top=s;self.x=x}
    self.done=++i>=xs.length;
  }};
  return self;
}
function bubbleBest(w,l){const s=bubbleSearch(w,l);while(!s.done)s.next();return s.x}
// 小幫手：太滿（停住半秒）就騰出空間；丟了很多顆都沒有進步，就幫忙把最大的一對送作堆，所以一定會過關
function bubbleNanny(w,lv){
  let full=0,lazy=0,best=0;
  return {
    dropped(){lazy++},
    // 回傳 true＝這一格叫泡泡來了
    tick(dt){
      if(w.flying||w.closed){full=0;return false}
      const top=w.bodies.reduce((m,b)=>Math.max(m,b.l),0);
      if(top>best){best=top;lazy=0}
      full=w.full()?full+dt:0;
      if(full>.5){full=0;return w.rescue()}
      if(lazy>=lv.n+6&&w.calm()&&w.rescue(1,true)){lazy=0;return true}
      return false;
    }
  };
}
// 下一顆：有時候給「裡面剛好缺一顆就能合」的，其他照比例抽
function bubblePick(lv,bodies,rand=Math.random){
  if(rand()<lv.help){
    const odd=lv.spawn.map((_,i)=>i+1).filter(l=>bodies.filter(b=>b.l===l).length%2);
    if(odd.length)return odd[Math.floor(rand()*odd.length)];
  }
  let r=rand();
  for(let i=0;i<lv.spawn.length;i++){r-=lv.spawn[i];if(r<0)return i+1}
  return 1;
}
// 一開始就在裡面的：分開放在底下
function bubbleStart(w,lv,rand=Math.random){
  lv.start.forEach((l,i)=>w.add(l,w.clampX(l,w.W*(i+1)/(lv.start.length+1)+(rand()-.5)*w.W*.2),w.H-w.radii[l]));
}

/* ---------- 遊戲流程 ---------- */
// 畫在小畫布上存起來重複用（key 相同、大小沒變就不重畫）
function bubbleCache(){
  const map=new Map();
  return (key,w,h,draw)=>{
    const dpr=Math.min(2,devicePixelRatio||1),pw=Math.max(1,Math.ceil(w*dpr)),ph=Math.max(1,Math.ceil(h*dpr));
    let c=map.get(key);
    if(!c||c.width!==pw||c.height!==ph){
      c=document.createElement('canvas');c.width=pw;c.height=ph;map.set(key,c);
      const x=c.getContext('2d');x.imageSmoothingQuality='high';x.scale(dpr,dpr);draw(x,w,h);
    }
    return c;
  };
}
/* skin：
   cls, lv(關卡), physics(物理參數), up(往上飄), hang(手離罐口多遠，單位是最大那顆的半徑)
   area(w,h)→放得下的框 {x,y,w,h}   dot(l)→HUD 裡第 l 級的元素
   back(v) ball(c,l,r) holder(v) front(v) drop(l) land(b,speed) merge(n,chain,fresh) poke(b) help() win()
   jelly damp：擠壓彈簧的硬度和阻尼；spin：過關飛上去時轉幾度 */
function bubbleGame(stage,done,skin){
  const g=gen,lv=skin.lv,root=div(skin.cls),hud=div('bb-hud');
  hud.style.setProperty('--n',lv.n);
  const dots=Array.from({length:lv.n},(_,i)=>{
    const d=div('bb-dot');d.append(skin.dot(i+1));hud.append(d);return d;
  });
  dots[lv.n-1].classList.add('goal');
  stage.append(root);
  const cv=FX.canvas(root),c=cv.ctx;
  root.append(hud);
  cv.fit();
  const box=skin.area(cv.w,cv.h),size=bubbleSize(box.w,box.h),radii=bubbleRadii(lv.base,lv.n);
  const world=bubbleWorld({...size,radii,top:lv.n,line:bubbleLine(size.H,radii[lv.spawn.length],skin.hang),...skin.physics});
  bubbleStart(world,lv);
  const nanny=bubbleNanny(world,lv);
  // v：skin 畫圖要用的所有東西
  const v={c,cv,root,world,lv,w:0,h:0,x:0,y:0,s:1,t:0,cache:null,
    X:x=>v.x+x*v.s,Y:y=>skin.up?v.y+(world.H-y)*v.s:v.y+y*v.s,
    // 整張的底圖：對齊螢幕像素、不縮放，畫起來最快
    blit(pic,x,y){const k=Math.min(2,devicePixelRatio||1);c.imageSmoothingEnabled=false;c.drawImage(pic,Math.round(x*k)/k,Math.round(y*k)/k,pic.width/k,pic.height/k);c.imageSmoothingEnabled=true},
    // 一張圖（露比、鯨魚…）先縮到要用的大小再重複畫
    pic(id,x,y,size,rot=0){
      const p=v.cache(id+(FX.sprite(id).ready?'':'?'),size,size,q=>FX.draw(q,id,size/2,size/2,size));
      c.save();c.translate(x,y);if(rot)c.rotate(rot);c.drawImage(p,-size/2,-size/2,size,size);c.restore();
    },
    hang:radii[lv.spawn.length]*skin.hang,hx:world.W/2,aim:world.W/2,vx:0,squash:0,joy:0,held:1,heldK:0,next:1,holding:true,win:null};
  v.held=bubblePick(lv,world.bodies);v.next=bubblePick(lv,world.bodies);
  const ghosts=[];
  let pointer=null,pending=false,cool=0,since=9,chain=0,chainT=0,won=false,acc=0,hitT=0,idleT=1.5,quiet=0,search=null,wanted=false,reached=0;
  const unX=px=>(px-v.x)/v.s,unY=py=>skin.up?world.H-(py-v.y)/v.s:(py-v.y)/v.s;
  // 手上的球：外緣固定貼著露比的手（鯨魚的水柱），所以大小球都掛得剛剛好
  const spawnY=l=>radii[l]-v.hang;
  // 泡泡在螢幕上的位置（粒子、提示用）
  const spot=(x,y)=>cv.client(v.X(x),v.Y(y));
  const squeeze=(b,k)=>{b.sq=k;b.sv=0;b.sa=Math.PI/2};
  const reach=l=>{
    const fresh=l>reached;
    for(let i=0;i<l;i++)dots[i].classList.add('on');
    if(fresh){reached=l;FX.pop(dots[l-1],1.4,420)}
    dots[lv.n-1].classList.toggle('near',reached===lv.n-1);
    return fresh;
  };
  reach(Math.max(1,...lv.start));

  world.on.hit=(a,b,speed,nx,ny)=>{
    for(const o of [a,b])if(o){
      const k=Math.min(.24,speed/3200);
      if(k>Math.abs(o.sq||0)){o.sq=k;o.sv=0;o.sa=Math.atan2(skin.up?-ny:ny,nx)}
    }
    const who=a.dropped?a:b&&b.dropped?b:null;
    if(who){
      who.dropped=false;
      skin.land(who,speed);buzz(12);
      FX.burst(spot(who.x+nx*who.r*(who===a?1:-1),who.y+ny*who.r*(who===a?1:-1)),{n:5,shape:'smoke',colors:['#ffffffcc'],speed:90,size:5,life:.4,g:0,up:10});
    }else if(speed>260&&v.t-hitT>.09){hitT=v.t;skin.land(b&&b.l<a.l?b:a,speed*.45)}
  };
  world.on.merge=(n,a,b)=>{
    chain=chainT>0?chain+1:0;chainT=1.1;search=null;v.joy=1;
    for(const o of [a,b])ghosts.push({l:o.l,x:o.x,y:o.y,r:o.r,to:n,t:0});
    squeeze(n,-.34);
    const fresh=reach(n.l),at=spot(n.x,n.y),px=n.goal*v.s;
    FX.ring(at,{color:'#fff',r:px*1.7,w:7,life:.4});
    FX.burst(at,{n:8+n.l*2,speed:150+px*2.6,size:5+n.l*.5,colors:skin.sparks(n.l),shape:fresh?'star':chain%2?'heart':'star',up:60});
    if(chain>0)FX.ring(at,{color:'#FFD35C',r:px*2.2,w:5,life:.55});
    buzz(15+n.l*3);
    skin.merge(n,chain,fresh&&n.l<lv.n);
    if(n.l===lv.n&&!won)celebrate(n);
  };
  world.on.gone=b=>{FX.burst(spot(b.x,b.y),{n:8,shape:'dot',colors:['#fff','#BFE8FF']});sfx.bubble()};

  // 做出目標：發光、大家一起跳、飛進上面的目標格，然後過關
  function celebrate(n){
    won=world.closed=true;v.win=n;pointer=null;pending=false;v.holding=false;
    skin.win();
    FX.burst(spot(n.x,n.y),{n:26,speed:420,size:9,up:140});buzz(40);
    FX.after(320,()=>world.bodies.forEach((b,i)=>FX.after(i*45%400,()=>{world.poke(b,300);sfx.note(i%8,.08)})));
    FX.after(380,()=>FX.fly(dots[lv.n-1].firstElementChild,spot(n.x,n.y),dots[lv.n-1],{size:n.goal*v.s*1.4,toScale:.6,arc:60,ms:460,spin:skin.spin,then:()=>{
      dots[lv.n-1].classList.add('won');FX.pop(dots[lv.n-1],1.5,420);
      FX.burst(dots[lv.n-1],{n:18,shape:'star',colors:['#FFD35C','#FFF3B0','#FF9EC0']});sfx.sparkle();
    }}));
    FX.after(1200,done);
  }

  /* ---- 手 ---- */
  const free=l=>world.land(l,v.hx).y>spawnY(l);
  const ready=()=>!won&&v.holding&&cool<=0&&!world.flying;
  function release(){
    const l=v.held;
    world.drop(l,v.hx,spawnY(l));
    nanny.dropped();skin.drop(l);buzz(10);
    v.squash=1;v.holding=false;cool=.36;since=0;pending=false;wanted=false;search=null;
  }
  function refill(){
    v.held=v.next;v.next=bubblePick(lv,[...world.bodies,{l:v.held}]);v.holding=true;v.heldK=0;
    // 跟手上一樣的，在裡面抖一下：「我也是！」
    for(const b of world.bodies)if(b.l===v.held&&!b.fly)squeeze(b,.13);
  }
  const el=cv.el;
  el.addEventListener('pointerdown',e=>{
    if(won)return;
    e.preventDefault();
    const p=cv.local(e),b=world.at(unX(p.x),unY(p.y),8/v.s);
    // 點到裡面的就跳一下叫一聲；不管點哪裡，手上那一顆都會過來
    if(b){search=null;world.poke(b);squeeze(b,.2);skin.poke(b);buzz(12);FX.ring([e.clientX,e.clientY],{color:'#fff',r:34,w:5,life:.3})}
    if(pointer!==null)return;
    pointer=e.pointerId;
    try{el.setPointerCapture(e.pointerId)}catch(_){}
    if(!b){sfx.pop();FX.ring([e.clientX,e.clientY],{color:'#FFD35C',r:30,w:5,life:.3})}
    v.aim=unX(p.x);v.squash=Math.max(v.squash,.4);
  });
  el.addEventListener('pointermove',e=>{
    if(e.pointerId!==pointer)return;
    v.aim=unX(cv.local(e).x);
  });
  el.addEventListener('pointerup',e=>{
    if(e.pointerId!==pointer)return;
    v.aim=unX(cv.local(e).x);pointer=null;pending=!won;
  });
  // 被系統中斷：不丟，手上那一顆還在
  for(const type of ['pointercancel','lostpointercapture'])el.addEventListener(type,e=>{if(e.pointerId===pointer)pointer=null});

  /* ---- 每一格 ---- */
  // 安靜下來（或等夠久）才算提示
  const settled=()=>ready()&&v.heldK>=1&&since>.5&&(since>.95||world.calm());
  function think(){
    search=search||bubbleSearch(world,v.held);
    const t0=performance.now(),budget=wanted?20:4;
    while(!search.done&&performance.now()-t0<budget)search.next();
  }
  function update(dt){
    v.t+=dt;acc+=dt;since+=dt;cool-=dt;chainT-=dt;quiet=pointer===null&&!pending?quiet+dt:0;
    while(acc>=BUBBLE_DT){acc-=BUBBLE_DT;world.step();spring()}
    const hx=world.clampX(v.held,v.aim),prev=v.hx;
    v.hx+=(hx-v.hx)*(1-Math.exp(-dt*26));
    v.vx+=((v.hx-prev)/Math.max(dt,.001)-v.vx)*(1-Math.exp(-dt*12));
    v.squash*=Math.exp(-dt*7);v.joy=Math.max(0,v.joy-dt/.9);v.heldK=Math.min(1,v.heldK+dt*4.5);
    if(!v.holding&&cool<=0&&!won)refill();
    if(pending&&ready()&&v.heldK>.6&&Math.abs(hx-v.hx)<3&&free(v.held))release();
    if(nanny.tick(dt))helped();
    if((quiet>1.2||wanted)&&settled())think();
    // 沒事的時候，偶爾有一顆自己抖一下
    if((idleT-=dt)<0&&!reduceMotion){
      idleT=1.2+Math.random()*1.6;
      const b=world.bodies[Math.random()*world.bodies.length|0];
      if(b&&!b.fly&&Math.abs(b.sq||0)<.02)squeeze(b,.07)
    }
    for(const o of ghosts)o.t+=dt/.13;
    while(ghosts.length&&ghosts[0].t>=1)ghosts.shift();
  }
  function spring(){
    for(const b of world.bodies)if(b.sq!==undefined){
      b.sv+=(-b.sq*(skin.jelly||620)-b.sv*(skin.damp||13))*BUBBLE_DT;b.sq+=b.sv*BUBBLE_DT;
    }
  }
  function helped(){
    skin.help();search=null;
    for(const b of world.bodies)if(b.fly)FX.ring(spot(b.x,b.y),{color:'#fff',r:b.r*v.s*1.5,w:6});
  }
  function body(l,x,y,r,angle,sq=0,sa=0){
    c.save();c.translate(v.X(x),v.Y(y));
    if(sq){c.rotate(sa);c.scale(1-sq,1+sq*.8);c.rotate(-sa)}
    c.rotate(skin.up?-angle:angle);
    skin.ball(c,l,r*v.s);c.restore();
  }
  function soap(b){
    const x=v.X(b.x),y=v.Y(b.y),r=b.r*v.s*1.16,wob=1+Math.sin(v.t*8+b.id)*.025;
    c.save();c.translate(x,y);c.scale(wob,2-wob);
    const gr=c.createRadialGradient(-r*.3,-r*.4,r*.1,0,0,r);
    gr.addColorStop(0,'#ffffff10');gr.addColorStop(.75,'#ffffff30');gr.addColorStop(1,'#CFF1FFcc');
    c.fillStyle=gr;c.beginPath();c.arc(0,0,r,0,7);c.fill();
    c.strokeStyle='#fff';c.lineWidth=2.5;c.stroke();
    c.lineWidth=r*.1;c.lineCap='round';c.beginPath();c.arc(0,0,r*.78,3.5,4.5);c.stroke();
    c.restore();
  }
  // 落點虛線＋淡淡的落點分身；會碰到一樣的就把那一顆圈起來
  function guide(){
    const l=v.held,{y,hit}=world.land(l,v.hx,true);
    if(y<=spawnY(l))return;
    const x=v.X(v.hx),y0=v.Y(spawnY(l)+radii[l]),y1=v.Y(y),same=hit&&hit.l===l,k=Math.max(1,v.s);
    c.save();c.globalAlpha=pointer!==null?.95:.62;
    c.lineCap='round';c.setLineDash([.1,13*k]);c.lineDashOffset=-v.t*36*k;
    for(const [w,color] of [[8.5,'#2F3A6838'],[5.5,same?'#FFD35C':'#fff']]){c.lineWidth=w*k;c.strokeStyle=color;c.beginPath();c.moveTo(x,y0);c.lineTo(x,y1);c.stroke()}
    c.restore();
    c.globalAlpha=pointer!==null?.45:.26;body(l,v.hx,y,radii[l],0);c.globalAlpha=1;
    if(same){
      const R=hit.r*v.s+4+Math.sin(v.t*7)*2.5;
      c.lineWidth=5*k;c.strokeStyle='#FFD35C';c.beginPath();c.arc(v.X(hit.x),v.Y(hit.y),R,0,7);c.stroke();
    }
  }
  function rays(b){
    const x=v.X(b.x),y=v.Y(b.y),R=b.goal*v.s*2.1;
    c.save();c.translate(x,y);c.rotate(v.t*.9);
    const fade=['#FFD35C','#FFF3B0'].map(col=>{const gr=c.createRadialGradient(0,0,R*.4,0,0,R);gr.addColorStop(0,col);gr.addColorStop(1,col+'00');return gr});
    for(let i=0;i<12;i++){c.rotate(Math.PI/6);c.fillStyle=fade[i%2];c.beginPath();c.moveTo(0,0);c.lineTo(R,-R*.15);c.lineTo(R,R*.15);c.fill()}
    c.restore();
  }
  function paint(){
    c.clearRect(0,0,v.w,v.h);
    skin.back(v);
    if(v.holding&&!won)guide();
    if(v.win)rays(v.win);
    for(const b of world.bodies)if(!b.fly&&b!==v.win)body(b.l,b.x,b.y,b.r,b.angle,b.sq,b.sa);
    for(const o of ghosts){const k=o.t*o.t,x=o.x+(o.to.x-o.x)*k,y=o.y+(o.to.y-o.y)*k;c.globalAlpha=1-k*.7;body(o.l,x,y,o.r*(1-k*.25),0);c.globalAlpha=1}
    if(v.win)body(v.win.l,v.win.x,v.win.y,v.win.r*(1+.06*Math.sin(v.t*9)),0,v.win.sq,v.win.sa);
    skin.holder(v,v.holding&&!won?spawnY(v.held):null,body);
    skin.front(v);
    for(const b of world.bodies)if(b.fly){body(b.l,b.x,b.y,b.r,b.angle);soap(b)}
  }
  function relayout(){
    cv.fit();v.w=cv.w;v.h=cv.h;v.cache=bubbleCache();
    const a=skin.area(v.w,v.h),z=bubbleSize(a.w,a.h);
    if(Math.abs(z.W/world.W-1)>.12){
      v.aim*=z.W/world.W;v.hx=v.aim;search=null;
      world.resize(z.W,z.H,bubbleLine(z.H,radii[lv.spawn.length],skin.hang));
    }
    v.s=Math.min(a.w/world.W,a.h/world.H);
    v.x=a.x+(a.w-world.W*v.s)/2;v.y=skin.up?a.y:a.y+a.h-world.H*v.s;
  }
  relayout();
  // 用真正經過的時間：手機慢的時候會掉格，但不會變成慢動作
  let last=0;
  FX.loop((_,now)=>{
    if(!root.isConnected)return false;
    const dt=last?Math.min(.2,now-last):.016;last=now;
    update(dt);paint();
  });
  // 示範是「拖過去放手」（還沒全部想完就先用目前最好的）；自動試玩等想完，直接點想放的地方
  const next=()=>{
    if(g!==gen||!settled()||pointer!==null||pending)return;
    wanted=true;think();
    const {x,l}=search;
    return {from:pointTarget(()=>spot(v.hx,spawnY(l))),to:pointTarget(()=>spot(x,world.land(l,x).y))};
  };
  next.auto=()=>{const p=next();return p&&search.done?{tap:p.to}:undefined};
  idleHint(next);
  return relayout;
}
