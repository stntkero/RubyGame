// 拼圖：真正的凹凸拼片。先看一眼完整的圖，拼片散到下面的盤子，再一片一片拖回去；拼好了整張圖會活起來
/* ---------- 關卡表 ---------- */
// 一列一列數的格子；aspect 是整張圖的寬高比
function puzzleLayout(L){
  const cols=L<2?2:L<4?3:L<8?2:3,rows=L<4?1:L<6?2:L<10?3:4;
  return {cols,rows,count:cols*rows,ghost:L<6};
}
// 圖的寬高比：橫的三片用寬圖（手機越瘦高、圖就越方，拼片才大），直的多片用高一點的圖，拼片才接近正方形
function puzzleAspect({cols,rows},W,H){const a=cols/rows;return a>=2?Math.max(1,Math.min(1.45,1.9*W/H)):a<1?.86:1}
// 手指放在第幾格（外面多給 pad 的寬容），-1 表示不在圖上
function puzzleCell(layout,rect,x,y,pad=24){
  if(x<rect.left-pad||x>rect.right+pad||y<rect.top-pad||y>rect.bottom+pad)return -1;
  const col=Math.max(0,Math.min(layout.cols-1,Math.floor((x-rect.left)/rect.width*layout.cols)));
  const row=Math.max(0,Math.min(layout.rows-1,Math.floor((y-rect.top)/rect.height*layout.rows)));
  return row*layout.cols+col;
}
// 拼片的中心離自己的家夠近就算對（不用剛好在格子裡）
function puzzleNear(layout,rect,x,y,index,k=.62){
  const cw=rect.width/layout.cols,ch=rect.height/layout.rows,col=index%layout.cols,row=Math.floor(index/layout.cols);
  return Math.abs(x-rect.left-(col+.5)*cw)<cw*k&&Math.abs(y-rect.top-(row+.5)*ch)<ch*k;
}
/* ---------- 凹凸形狀 ---------- */
// 每一條內部的邊：凸出去的方向（1 往右／往下，-1 往左／往上）和位置偏一點點
function puzzleEdges({cols,rows},rand=Math.random){
  const one=()=>({s:rand()<.5?1:-1,o:(rand()-.5)*.1});
  return {
    v:Array.from({length:rows},()=>Array.from({length:cols-1},one)),
    h:Array.from({length:rows-1},()=>Array.from({length:cols},one))
  };
}
// 一條邊：從 (0,0) 到 (len,0)，中間凸出 t（正的往 -y 凸）。回傳三次貝茲 [[c1x,c1y,c2x,c2y,x,y]…]
function puzzleTab(len,t,o){
  const m=len*(.5+o),n=Math.abs(t)*.36,y=k=>-t*k;
  return [
    [m*.5,y(-.04),m-n*.45,y(-.16),m-n*.95,y(.14)],
    [m-n*1.15,y(.3),m-n*2.1,y(.42),m-n*2,y(.66)],
    [m-n*1.9,y(.98),m-n*.8,y(1.04),m,y(1.04)],
    [m+n*.8,y(1.04),m+n*1.9,y(.98),m+n*2,y(.66)],
    [m+n*2.1,y(.42),m+n*1.15,y(.3),m+n*.95,y(.14)],
    [m+n*.45,y(-.16),len-(len-m)*.5,y(-.04),len,0]
  ];
}
// 反過來走同一條線，兩片才會剛好合在一起
function puzzleReverse(curves,len){
  const ends=[[0,0],...curves.map(c=>[c[4],c[5]])];
  return curves.map((c,i)=>[c[2],c[3],c[0],c[1],ends[i][0],ends[i][1]]).reverse();
}
// 第 i 片的外框：{start:[x,y],curves:[[6 個數]…]}，座標以那一格的左上角為原點，順時針
function puzzleOutline({cols,rows},edges,i,cw,ch,t){
  const c=i%cols,r=Math.floor(i/cols),out=[],line=(x,y,px,py)=>out.push([px+(x-px)/3,py+(y-py)/3,px+(x-px)*2/3,py+(y-py)*2/3,x,y]);
  // 上：左到右
  const top=r>0&&edges.h[r-1][c],right=c<cols-1&&edges.v[r][c],bottom=r<rows-1&&edges.h[r][c],left=c>0&&edges.v[r][c-1];
  const add=(curves,map)=>curves.forEach(k=>{const a=map(k[0],k[1]),b=map(k[2],k[3]),e=map(k[4],k[5]);out.push([...a,...b,...e])});
  if(top)add(puzzleTab(cw,-top.s*t,top.o),(x,y)=>[x,y]);else line(cw,0,0,0);
  if(right)add(puzzleTab(ch,right.s*t,right.o),(x,y)=>[cw-y,x]);else line(cw,ch,cw,0);
  if(bottom)add(puzzleReverse(puzzleTab(cw,-bottom.s*t,bottom.o),cw),(x,y)=>[x,ch+y]);else line(0,ch,cw,ch);
  if(left)add(puzzleReverse(puzzleTab(ch,left.s*t,left.o),ch),(x,y)=>[-y,x]);else line(0,0,0,ch);
  return {start:[0,0],curves:out};
}
// 全部內部接縫（每條只有一次）
function puzzleSeams(ctx,{cols,rows},edges,cw,ch,t){
  ctx.beginPath();
  edges.v.forEach((row,r)=>row.forEach((e,c)=>{
    const x=(c+1)*cw,y=r*ch;ctx.moveTo(x,y);
    puzzleTab(ch,e.s*t,e.o).forEach(k=>ctx.bezierCurveTo(x-k[1],y+k[0],x-k[3],y+k[2],x-k[5],y+k[4]));
  }));
  edges.h.forEach((row,r)=>row.forEach((e,c)=>{
    const x=c*cw,y=(r+1)*ch;ctx.moveTo(x,y);
    puzzleTab(cw,-e.s*t,e.o).forEach(k=>ctx.bezierCurveTo(x+k[0],y+k[1],x+k[2],y+k[3],x+k[4],y+k[5]));
  }));
}
function puzzleTrace(ctx,o,dx=0,dy=0){
  ctx.beginPath();ctx.moveTo(o.start[0]+dx,o.start[1]+dy);
  for(const c of o.curves)ctx.bezierCurveTo(c[0]+dx,c[1]+dy,c[2]+dx,c[3]+dy,c[4]+dx,c[5]+dy);
  ctx.closePath();
}
function puzzlePath(o,dx=0,dy=0){
  const f=v=>v.toFixed(1);
  return `M${f(o.start[0]+dx)} ${f(o.start[1]+dy)}`+o.curves.map(c=>'C'+c.map((v,i)=>f(v+(i%2?dy:dx))).join(' ')).join('')+'Z';
}
/* ---------- 題目 ---------- */
// main：主角；side：[左下,右下,左上,右上] 的配角；more：九片以上再加 [左,右,上]，每一片都有東西可以認；bg：場景
const PUZZLE_SCENES=[
  {main:'ruby',n:'露比',bg:'meadow',side:['flower_tulip','mushroom','butterfly','bee'],more:['ladybug','hatchingchick','rainbow']},
  {main:'ruby_cheer',n:'露比',bg:'party',side:['chain_c5','party_gift','balloon','glowingstar'],more:['cupcake','lollipop','party']},
  {main:'ruby_eat',n:'露比',bg:'room',side:['bowl','fish','heart','fish_tank'],more:['room_plant','room_lamp','star_mobile']},
  {main:'panda',n:'熊貓',bg:'forest',side:['chain_a2','mushroom','butterfly','ladybug'],more:['frog','monkey','bee']},
  {main:'lion',n:'獅子',bg:'savanna',side:['turtle','chick','bee','butterfly'],more:['giraffe','elephant','sunflower']},
  {main:'unicorn',n:'獨角獸',bg:'rainbow',side:['heart','star','crown','glowingstar'],more:['lollipop','cupcake','diamond']},
  {main:'elephant',n:'大象',bg:'savanna',side:['soccer','watermelon','balloon','butterfly'],more:['giraffe','monkey','bee']},
  {main:'fire_truck',n:'消防車',bg:'city',side:['dog','cat','helicopter','balloon'],more:['police_car','ambulance','star']},
  {main:'helicopter',n:'直升機',bg:'sky',side:['castle','fire_house','balloon','bee'],more:['butterfly','ladybug','rainbow']},
  {main:'whale',n:'鯨魚',bg:'sea',side:['sea_crab','sea_clam','sea_seahorse','sea_jelly'],more:['sea_octopus','fish','sea_bubble']},
  {main:'turtle',n:'烏龜',bg:'beach',side:['sea_starfish','sea_clam','umbrella','butterfly'],more:['sea_crab','soccer','balloon']},
  {main:'strawberry',n:'草莓',bg:'candy',side:['cupcake','donut','lollipop','icecream'],more:['cherries','candy','heart']},
  {main:'ruby_rocket',n:'露比',bg:'space',side:['space_rock','planet_blue','space_ufo','planet_pink'],more:['space_rock2','space_gem','star']},
  {main:'sea_octopus',n:'章魚',bg:'sea',side:['sea_chest','sea_starfish','fish','sea_bubble'],more:['sea_seahorse','sea_crab','sea_jelly']},
  {main:'sea_dolphin',n:'海豚',bg:'sea',side:['sea_clam','sea_crab','sea_jelly','sea_bubble'],more:['sea_octopus','sea_starfish','fish']},
  {main:'sleep_orange',n:'小貓',bg:'night',bed:1,side:['sleep_pink','sleep_gray','star','star_mobile'],more:['sleep_white','sleep_black','glowingstar']},
  {main:'patient_rabbit_happy',n:'兔子',bg:'meadow',side:['patient_bear_happy','patient_dog_happy','happy_heart','butterfly'],more:['flower_tulip','mushroom','bee']},
  {main:'patient_cat_happy',n:'小貓',bg:'room',side:['chain_d1','patient_panda_happy','ribbon','heart'],more:['patient_bear_happy','teddy','star_mobile']},
  {main:'chain_a6',n:'花車',bg:'meadow',side:['flower_rose','flower_daisy','butterfly','bee'],more:['ladybug','flower_tulip','heart']},
  {main:'chain_b6',n:'雞舍',bg:'farm',side:['chain_b4','chain_b3','sunflower','ladybug'],more:['pig','chain_b2','butterfly']},
  {main:'chain_c6',n:'城堡蛋糕',bg:'candy',side:['chain_c4','cupcake','heart','balloon'],more:['donut','icecream','star']},
  {main:'chain_d6',n:'小熊籃子',bg:'room',side:['chain_d1','chain_d2','ribbon','star_mobile'],more:['chain_d4','chain_d3','heart']},
  {main:'castle',n:'城堡',bg:'rainbow',side:['unicorn','dragon','fairy','butterfly'],more:['crown','diamond','star']},
  {main:'teddy',n:'玩具熊',bg:'party',side:['chain_c5','soccer','balloon','party'],more:['car','lollipop','glowingstar']}
];
let puzzleRecent=[],puzzleQueued=-1; // puzzleQueued：下一張先偷偷載好，換關不用等
// 最近玩過的先不要再出現
function puzzleNext(rand=Math.random){
  const left=PUZZLE_SCENES.map((_,i)=>i).filter(i=>!puzzleRecent.includes(i)),i=left[Math.floor(rand()*left.length)];
  puzzleRecent.push(i);if(puzzleRecent.length>PUZZLE_SCENES.length/2)puzzleRecent.shift();
  return i;
}
// 主角和配角的位置：{id,x,y（佔寬高的比例）,s（佔短邊的比例）,move（拼好以後的動作）}，照前後順序
function puzzleActors(scene,aspect,many){
  const wide=aspect>1.2,tall=aspect<.95,out=[];
  const S=wide?[[.13,.76,.4],[.87,.76,.4],[.16,.25,.36],[.84,.25,.36]]:tall?[[.17,.86,.31],[.83,.86,.31],[.18,.15,.29],[.82,.15,.29]]:[[.16,.82,.3],[.84,.82,.3],[.17,.18,.28],[.83,.18,.28]];
  const [mx,my,ms]=many?tall?[.5,.55,.7]:[.5,.57,.6]:wide?[.5,.54,.84]:tall?[.5,.53,.8]:[.5,.53,.68];
  if(many)scene.more.forEach((id,i)=>out.push({id,x:[.1,.9,.5][i],y:[.5,.5,tall?.1:.11][i],s:tall?.24:.22,move:i<2?'hop':'float'}));
  scene.side.forEach((id,i)=>{if(i>1)out.push({id,x:S[i][0],y:S[i][1],s:S[i][2],move:'float'})});
  if(scene.bed)out.push({id:'cat_bed',x:mx,y:my+.04,s:ms*1.12,move:'still'});
  out.push({id:scene.main,x:mx,y:my,s:scene.bed?ms*.86:ms,move:['sea','sky','space'].includes(scene.bg)?'swim':scene.bed?'breathe':'jump',main:true});
  scene.side.forEach((id,i)=>{if(i<2)out.push({id,x:S[i][0],y:S[i][1],s:S[i][2],move:'hop'})});
  return out;
}
/* ---------- 場景（畫在畫布上，柔和不搶戲） ---------- */
function puzzleScenery(c,bg,w,h){
  const u=Math.min(w,h)/100;
  const sky=(...cs)=>{const g=c.createLinearGradient(0,0,0,h);cs.forEach((k,i)=>g.addColorStop(i/(cs.length-1),k));c.fillStyle=g;c.fillRect(0,0,w,h)};
  const dot=(x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x*w,y*h,r*u,0,7);c.fill()};
  const hill=(y,amp,col,ph=0)=>{c.fillStyle=col;c.beginPath();c.moveTo(0,h);for(let i=0;i<=24;i++)c.lineTo(i/24*w,h*y-Math.sin(i/24*6.3+ph)*amp*u);c.lineTo(w,h);c.fill()};
  const cloud=(x,y,r,col='#ffffffd9')=>{for(const [dx,dy,k] of [[0,0,1],[-1,.25,.7],[1,.25,.75],[.3,-.4,.7]]){c.fillStyle=col;c.beginPath();c.arc(x*w+dx*r*u,y*h+dy*r*u,r*k*u,0,7);c.fill()}};
  const sun=(x,y,r)=>{dot(x,y,r*1.7,'#FFF6C455');dot(x,y,r*1.32,'#FFF1A688');dot(x,y,r,'#FFE27A')};
  const star=(x,y,r,col='#FFF6C9')=>{c.fillStyle=col;c.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,k=i%2?.34:1;c.lineTo(x*w+Math.cos(a)*r*k*u,y*h+Math.sin(a)*r*k*u)}c.fill()};
  const flower=(x,y,r,col)=>{for(let i=0;i<5;i++){const a=i*1.2566;c.fillStyle=col;c.beginPath();c.arc(x*w+Math.cos(a)*r*u,y*h+Math.sin(a)*r*u,r*.72*u,0,7);c.fill()}dot(x,y,r*.6,'#FFE27A')};
  const box=(x,y,bw,bh,r,col)=>{c.fillStyle=col;FX.round(c,x*w,y*h,bw*w,bh*h,r*u);c.fill()};
  const curve=(pts,lw,col)=>{c.strokeStyle=col;c.lineWidth=lw*u;c.lineCap='round';c.beginPath();c.moveTo(pts[0]*w,pts[1]*h);c.bezierCurveTo(pts[2]*w,pts[3]*h,pts[4]*w,pts[5]*h,pts[6]*w,pts[7]*h);c.stroke()};
  const bow=(y,r,lw=5)=>['#FF9EB5','#FFC98F','#FFF09A','#A9E8AE','#9FD8FF','#C9B5FF'].forEach((col,i)=>{c.strokeStyle=col;c.lineWidth=lw*u+1;c.beginPath();c.arc(w/2,h*y,Math.max(1,(r-i*lw)*u),Math.PI,0);c.stroke()});
  const bunting=()=>{curve([0,.03,.3,.17,.7,.17,1,.03],1,'#8E6BBF');for(let i=0;i<9;i++){const k=(i+.5)/9,y=.035+.105*4*k*(1-k)*.98;c.fillStyle=['#FF8FB3','#FFD35C','#7FD0F5','#8FDDA0','#C3A2F5'][i%5];c.beginPath();c.moveTo(k*w-4.4*u,y*h);c.lineTo(k*w+4.4*u,y*h);c.lineTo(k*w,y*h+9*u);c.fill()}};
  if(bg==='meadow'){
    sky('#9FDBFF','#D8F2FF','#FDFBE4');sun(.5,.14,11);cloud(.3,.12,6);cloud(.7,.3,7);cloud(.05,.42,7);cloud(.95,.46,6);
    hill(.6,5,'#BDEBA9');hill(.7,4,'#9FDF93',2);hill(.82,3,'#83D08A',4);
    [[.3,.9,'#FF9EC0'],[.42,.95,'#fff'],[.6,.93,'#FFD35C'],[.72,.88,'#C9B5FF'],[.06,.66,'#fff'],[.93,.65,'#FF9EC0']].forEach(f=>flower(f[0],f[1],2.2,f[2]));
  }else if(bg==='forest'){
    sky('#C8F3E2','#E6FBE0','#D6F2BF');sun(.5,.12,9);
    [.04,.13,.24,.36,.64,.76,.87,.96].forEach((x,i)=>{const b=.017*(1+i%2*.3);box(x-b,-.05,b*2,.95,2,i%2?'#8FD39A':'#A7E0A6');for(let k=0;k<5;k++){c.fillStyle='#6DBB83';c.fillRect((x-b)*w,h*(.1+k*.19+i%3*.05),b*2*w,1.1*u)}});
    [[.1,.1],[.3,.08],[.7,.07],[.9,.12]].forEach(([x,y],i)=>[-.9,-.3,.3,.9].forEach(a=>{c.save();c.translate(x*w,y*h);c.rotate(a+i);c.fillStyle='#7CC98A';c.beginPath();c.ellipse(7*u,0,8*u,2.4*u,0,0,7);c.fill();c.restore()}));
    hill(.78,3,'#9ADB92');hill(.88,3,'#7CC98A',3);
  }else if(bg==='savanna'){
    sky('#FFCF8F','#FFE4AE','#FFF5D6');sun(.5,.3,20);cloud(.1,.36,6,'#ffffffa8');cloud(.9,.34,7,'#ffffffa8');
    hill(.62,4,'#F6D68A');hill(.74,3,'#EBC46F',2);
    [[.04,.6],[.97,.6]].forEach(([x,y],i)=>{curve([x,y+.16,x,y+.05,x+.02,y,x+(i?-.03:.03),y-.07],3,'#A9764A');c.fillStyle='#8CC46E';c.beginPath();c.ellipse(x*w,(y-.09)*h,15*u,6*u,0,0,7);c.fill()});
    hill(.87,2,'#DDB05C',4);[.2,.34,.66,.8].forEach(x=>{for(let k=-2;k<3;k++)curve([x+k*.008,.95,x+k*.01,.92,x+k*.014,.9,x+k*.02,.885],.9,'#B98E42')});
  }else if(bg==='city'){
    sky('#AEE0FF','#DDF2FF','#FFF6E6');sun(.5,.13,9);cloud(.28,.1,5);cloud(.7,.14,6);
    [[0,.34,.15,'#FFB3CF'],[.14,.24,.14,'#A9D8FF'],[.27,.4,.13,'#FFE08A'],[.62,.36,.13,'#B9E8C0'],[.74,.22,.14,'#D5C2FF'],[.87,.36,.14,'#FFC9A3']].forEach(([x,y,bw,col])=>{box(x,y,bw,.6,2,col);for(let r=0;r<4;r++)for(let k=0;k<2;k++)box(x+bw*(.18+k*.38),y+.05+r*.11,bw*.24,.055,1,r%2===k?'#FFF9D6':'#ffffff9c')});
    c.fillStyle='#A8E0A0';c.fillRect(0,h*.74,w,h*.06);c.fillStyle='#8C93B8';c.fillRect(0,h*.79,w,h*.21);c.fillStyle='#FFF3C4';for(let i=0;i<6;i++)c.fillRect(w*(i/6+.03),h*.885,w*.09,1.8*u);
  }else if(bg==='sky'){
    sky('#8FD2FF','#C6EBFF','#F4FBFF');bow(1.02,96);cloud(.34,.22,6);cloud(.68,.2,5);cloud(.06,.36,7);cloud(.95,.38,7);hill(.8,5,'#BDEBA9');hill(.88,4,'#8FD98C',2);[[.36,.88,'#FF9EC0'],[.5,.94,'#FFD35C'],[.62,.89,'#fff']].forEach(f=>flower(f[0],f[1],2.2,f[2]));
  }else if(bg==='sea'){
    sky('#9FF0EE','#6FD6EA','#4FB5E0');c.fillStyle='#ffffff30';[[.1,.02],[.42,.05],[.74,.02]].forEach(([x,k])=>{c.beginPath();c.moveTo(w*x,0);c.lineTo(w*(x+.14),0);c.lineTo(w*(x+.22+k),h);c.lineTo(w*(x-.08),h);c.fill()});
    [[.06,.6],[.12,.66],[.95,.58],[.89,.66]].forEach(([x,y],i)=>curve([x,.96,x+(i%2?.05:-.05),.86,x+(i%2?-.05:.05),.76,x,y],3.4,i%2?'#5FC79B':'#7BD6A4'));
    [[.36,.12,2.4],[.4,.2,1.5],[.64,.1,1.9],[.62,.22,2.8],[.08,.44,2],[.93,.42,2.4]].forEach(([x,y,r])=>{c.strokeStyle='#ffffffc0';c.lineWidth=.8*u;c.beginPath();c.arc(x*w,y*h,r*u,0,7);c.stroke()});
    hill(.88,2,'#FBE3A8');hill(.94,2,'#F3D28A',2);[[.32,.93,'#FF9EB5'],[.68,.94,'#C9B5FF'],[.5,.965,'#fff']].forEach(([x,y,k])=>dot(x,y,1.8,k));
  }else if(bg==='beach'){
    sky('#9FDBFF','#D6F3FF','#FFF7DE');sun(.5,.2,11);cloud(.2,.4,5);cloud(.76,.42,6);c.fillStyle='#6FCBE8';c.fillRect(0,h*.5,w,h*.2);c.fillStyle='#8FDDEF';c.fillRect(0,h*.56,w,h*.14);
    hill(.68,2.5,'#FFFFFFCC',1);hill(.7,2.5,'#FCE6B0',1);hill(.86,2,'#F5D38E',3);[[.32,.94,'#FF9EB5'],[.7,.92,'#9FD8FF'],[.5,.95,'#fff']].forEach(([x,y,k])=>dot(x,y,1.8,k));
  }else if(bg==='space'){
    sky('#2F2A78','#4B3FA3','#8A5FC4');c.fillStyle='#ffffff1c';c.beginPath();c.ellipse(w*.5,h*.5,w*.62,h*.2,-.5,0,7);c.fill();
    for(let i=0;i<34;i++)dot((i*.381+.05)%1,(i*.617+.04)%1,i%4?.55:1,'#FFF6D6');
    [[.37,.1,4],[.64,.14,3],[.06,.5,4],[.94,.48,5],[.36,.9,4],[.66,.93,3]].forEach(([x,y,r])=>star(x,y,r));
  }else if(bg==='night'){
    sky('#5A5FB8','#8C86D8','#C9B5F0');dot(.5,.16,17,'#ffffff26');dot(.5,.16,12,'#FFF3B8');dot(.545,.145,10,'#6E70C6');
    [[.34,.12,3],[.66,.1,4],[.06,.46,4],[.95,.48,3],[.3,.34,2],[.72,.34,2]].forEach(([x,y,r])=>star(x,y,r));
    c.fillStyle='#E9B7D2';c.fillRect(0,h*.68,w,h*.32);c.fillStyle='#F7CFE1';c.fillRect(0,h*.68,w,1.6*u);c.fillStyle='#D994BC';for(let i=0;i<7;i++)c.fillRect(w*i/7,h*.7,.7*u,h*.3);
    c.fillStyle='#FFE9F3';c.beginPath();c.ellipse(w*.5,h*.86,w*.42,h*.11,0,0,7);c.fill();c.strokeStyle='#FF9EC0';c.lineWidth=1.6*u;c.beginPath();c.ellipse(w*.5,h*.86,w*.38,h*.09,0,0,7);c.stroke();
  }else if(bg==='party'){
    sky('#FFE0EC','#FFEFD6','#FFF8E4');for(let i=0;i<18;i++){c.save();c.translate(((i*.377+.06)%1)*w,(.2+((i*.291)%1)*.5)*h);c.rotate(i);c.fillStyle=['#FF8FB3','#FFD35C','#7FD0F5','#8FDDA0','#C3A2F5'][i%5];c.fillRect(-1.6*u,-.8*u,3.2*u,1.6*u);c.restore()}
    bunting();c.fillStyle='#C9B5FF';c.fillRect(0,h*.76,w,h*.24);c.fillStyle='#E3D8FF';c.fillRect(0,h*.76,w,2*u);for(let i=0;i<9;i++)dot((i+.5)/9,.9+(i%2)*.05,2,'#ffffff80');
  }else if(bg==='room'){
    sky('#FFDDE8','#FFE9EE');c.fillStyle='#ffffff55';for(let i=0;i<8;i++)c.fillRect(w*(i/8),0,w/16,h*.72);
    box(.36,.06,.28,.3,3,'#fff');box(.375,.075,.25,.27,2,'#BCE6FF');dot(.5,.2,5,'#FFF1A6');c.fillStyle='#fff';c.fillRect(w*.493,h*.07,1.6*u,h*.28);c.fillRect(w*.37,h*.2,w*.26,1.6*u);
    c.fillStyle='#E9B98A';c.fillRect(0,h*.72,w,h*.28);c.fillStyle='#FFF6E8';c.fillRect(0,h*.71,w,2.6*u);c.fillStyle='#D59F6D';for(let i=0;i<8;i++)c.fillRect(w*i/8+w*.04,h*.735,.8*u,h*.27);
    c.fillStyle='#BDE9DA';c.beginPath();c.ellipse(w*.5,h*.88,w*.44,h*.1,0,0,7);c.fill();c.strokeStyle='#fff';c.lineWidth=1.4*u;c.beginPath();c.ellipse(w*.5,h*.88,w*.4,h*.085,0,0,7);c.stroke();
  }else if(bg==='candy'){
    sky('#FFC9DF','#FFE3EC','#FFF6E3');cloud(.34,.13,6,'#fff');cloud(.68,.1,5,'#fff');cloud(.5,.3,7,'#ffffffa8');hill(.62,5,'#FFB3CF',1);hill(.72,4,'#C9F0DC',3);hill(.85,3,'#FFE0A3',5);
    [[.05,.5,'#FF8FB3'],[.95,.5,'#9FD8FF'],[.28,.6,'#C3A2F5'],[.73,.58,'#FFD35C']].forEach(([x,y,k])=>{curve([x,y+.2,x,y+.12,x,y+.06,x,y],1.8,'#fff');dot(x,y,6,k);c.strokeStyle='#fff';c.lineWidth=1.3*u;c.beginPath();c.arc(x*w,y*h,3.4*u,.4,5);c.stroke()});
    for(let i=0;i<14;i++)dot((i*.373+.04)%1,.88+(i%4)*.03,1.1,['#FF8FB3','#7FD0F5','#8FDDA0','#fff'][i%4]);
  }else if(bg==='farm'){
    sky('#A5DEFF','#E0F4FF','#FFF8DC');sun(.5,.1,9);cloud(.3,.16,6);cloud(.72,.14,5);hill(.58,4,'#F7E08E',1);hill(.68,3,'#C4E58E',3);
    c.fillStyle='#fff';for(let i=0;i<12;i++)c.fillRect(w*(i/12+.02),h*.62,2.4*u,h*.16);c.fillRect(0,h*.65,w,1.8*u);c.fillRect(0,h*.71,w,1.8*u);
    hill(.78,2,'#9BD888',5);[[.32,.92,'#FFD35C'],[.45,.96,'#fff'],[.62,.94,'#FF9EC0']].forEach(f=>flower(f[0],f[1],2,f[2]));
  }else{ // rainbow：雲上的彩虹國
    sky('#BBD4FF','#E7DBFF','#FFEAF4');bow(.86,86,6);[[.36,.1,3],[.64,.12,3],[.05,.48,4],[.95,.5,4]].forEach(([x,y,r])=>star(x,y,r,'#fff'));
    [[.06,.72,9],[.3,.8,10],[.5,.84,10],[.72,.8,10],[.95,.72,9]].forEach(([x,y,r])=>cloud(x,y,r,'#ffffff'));[[.02,.93,11],[.26,.97,11],[.5,.95,10],[.75,.97,11],[.98,.93,11]].forEach(([x,y,r],i)=>cloud(x,y,r,['#FFDDEB','#E6DCFF','#D8EDFF','#FFE9C9','#D9F5E0'][i]));
  }
}
/* ---------- 排版 ---------- */
// 圖框在上、盤子在下（橫的手機在左右）：挑一個讓圖和拼片都夠大的比例
function puzzleGeo(W,H,layout,aspect){
  const {cols,rows,count}=layout,land=W>H*1.15,edge=Math.min(W,H)<330?11:14,gap=land?14:14,lip=8;
  let best=null;
  for(let f=.36;f<=.8;f+=.01){
    const maxW=(land?W*f:Math.min(W,760))-edge*2,maxH=(land?H-lip:H*f)-edge*2;
    const bw=Math.min(maxW,maxH*aspect),bh=bw/aspect,cw=bw/cols,ch=bh/rows,t=Math.min(cw,ch)*.2;
    const tw=land?W-bw-edge*2-gap:Math.min(W,760),th=land?H-lip:H-bh-edge*2-gap-lip;
    if(tw<90||th<60)continue;
    for(let tc=1;tc<=count;tc++){
      const tr=Math.ceil(count/tc),sw=(tw-14)/tc,sh=(th-14)/tr,k=Math.min(1,(sw-8)/(cw+t*1.25),(sh-8)/(ch+t*1.25));
      // 圖越大越好，但盤子裡的拼片要先夠大才好抓
      const score=bw*bh/(W*H)+1.8*Math.min(1,Math.min(cw,ch)*k/(Math.min(W,H)*(count<9?.26:count<12?.185:.175)));
      if(!best||score>best.score)best={score,W,H,land,edge,bw,bh,cw,ch,t,tw,th,tc,tr,k,sw,sh};
    }
  }
  const b=best;
  // 整組置中；盤子縮到剛好
  const boxH=b.bh+edge*2,boxW=b.bw+edge*2;
  b.th=land?Math.min(b.th,b.tr*(b.ch+b.t*1.25)*b.k+b.tr*22+26):b.th;
  if(land){
    const used=boxW+gap+b.tw;
    b.x=(W-used)/2+edge;b.y=(H-lip-boxH)/2+edge;
    b.tray={x:b.x-edge+boxW+gap,y:(H-lip-b.th)/2,w:b.tw,h:b.th};
  }else{
    const used=boxH+gap+b.th;
    b.x=(W-b.bw)/2;b.y=(H-lip-used)/2+edge;
    b.tray={x:(W-b.tw)/2,y:b.y-edge+boxH+gap,w:b.tw,h:b.th};
  }
  b.sw=(b.tray.w-14)/b.tc;b.sh=(b.tray.h-14)/b.tr;
  b.slots=Array.from({length:count},(_,i)=>{
    const r=Math.floor(i/b.tc),n=Math.min(b.tc,count-r*b.tc);
    return [b.tray.x+7+(b.tray.w-14)*(i-r*b.tc+.5)/n,b.tray.y+7+b.sh*(r+.5)];
  });
  return b;
}
GAMES.puzzle=function(stage,L,done){
  const layout=puzzleLayout(L),{cols,rows,count,ghost}=layout,aspect=puzzleAspect(layout,stage.clientWidth||375,stage.clientHeight||587),edges=puzzleEdges(layout);
  const scene=PUZZLE_SCENES[puzzleQueued>=0?puzzleQueued:puzzleNext()];puzzleQueued=-1;
  const actors=puzzleActors(scene,aspect,count>=9);
  const root=div('g-puzzle'),frame=div('puzzle-frame'),board=div('puzzle-board'),tray=div('puzzle-tray'),live=div('puzzle-live'),shine=div('puzzle-shine');
  const canvas=cls=>{const c=document.createElement('canvas');c.className=cls;return c};
  const base=canvas('puzzle-canvas'),peek=canvas('puzzle-canvas puzzle-peek'),backdrop=canvas('puzzle-canvas'),picture=document.createElement('canvas');
  const holes=document.createElementNS('http://www.w3.org/2000/svg','svg');holes.setAttribute('class','puzzle-holes');holes.setAttribute('aria-hidden','true');
  frame.innerHTML='<i class="puzzle-nail l"></i><i class="puzzle-nail r"></i>';
  const cells=Array.from({length:count},()=>div('puzzle-cell'));
  const paths=cells.map(()=>{const p=document.createElementNS('http://www.w3.org/2000/svg','path');holes.append(p);return p});
  live.append(backdrop);
  const cast=actors.map(a=>{const el=div('puzzle-actor mv-'+a.move);el.innerHTML=art(a.id);el.style.setProperty('--d',-(Math.random()*1.5).toFixed(2)+'s');live.append(el);return {a,el}});
  board.append(base,peek,holes,...cells,live,shine);frame.append(board);root.append(tray,frame);stage.append(root);
  const dpr=Math.min(2,devicePixelRatio||1),mix=(a,b,k)=>a+(b-a)*k;
  let geo=null,ready=false,finished=false,started=false,placed=0,misses=0,painted=false;
  const client=(x,y)=>{const r=root.getBoundingClientRect();return [r.left+x,r.top+y]};
  const loaded=()=>actors.every(a=>FX.sprite(a.id).ready);
  /* ---------- 拼片 ---------- */
  const pieces=shuffle(cells.map((_,i)=>i)).map((index,slot)=>{
    const el=div('puzzle-piece'),cv=canvas('puzzle-face');el.dataset.tap='1';el.append(cv);root.append(el);
    const p={el,cv,index,slot,off:[0,0],pad:[0,0,0,0],x:0,y:0,scale:1,done:false,drag:null,stop:null};
    grab(p);return p;
  });
  const homeOf=p=>{
    const [x,y]=geo.slots[p.slot],[l,r,u,d]=p.pad.map(v=>(v+9)*geo.k),hw=geo.cw/2*geo.k,hh=geo.ch/2*geo.k,fit=(v,a,b)=>Math.max(a,Math.min(b,v));
    return [fit(x-p.off[0]*geo.k,hw+l,geo.W-hw-r),fit(y-p.off[1]*geo.k,hh+u,geo.H-hh-d)]
  },seatOf=p=>[geo.x+(p.index%cols+.5)*geo.cw,geo.y+(Math.floor(p.index/cols)+.5)*geo.ch];
  const put=p=>{p.el.style.transform=`translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) scale(${p.scale.toFixed(3)})`};
  // 畫一片：白邊＋立體光影都畫在同一張圖裡，拖動時不會有殘影
  function drawPiece(p){
    const {cw,ch,t}=geo,[l,rr,u,d]=p.pad.map(v=>Math.ceil(v+8)),c=p.cv.getContext('2d'),w=cw+l+rr,h=ch+u+d;
    p.cv.width=Math.round(w*dpr);p.cv.height=Math.round(h*dpr);
    p.cv.style.cssText=`left:${-l}px;top:${-u}px;width:${w}px;height:${h}px`;
    p.el.style.cssText+=`;width:${cw}px;height:${ch}px;margin:${-ch/2}px 0 0 ${-cw/2}px`;
    const o=puzzleOutline(layout,edges,p.index,cw,ch,t),x=p.index%cols*cw,y=Math.floor(p.index/cols)*ch;
    c.setTransform(dpr,0,0,dpr,l*dpr,u*dpr);c.lineJoin='round';
    c.save();c.shadowColor='rgba(47,58,104,.42)';c.shadowBlur=6*dpr;c.shadowOffsetY=2*dpr;puzzleTrace(c,o);c.fillStyle='#fff';c.fill();c.restore();
    puzzleTrace(c,o);c.strokeStyle='#2F3A68';c.lineWidth=7;c.stroke();c.strokeStyle='#fff';c.lineWidth=4.4;c.stroke();
    c.save();c.clip();c.drawImage(picture,-x,-y,geo.bw,geo.bh);bevel(c,o,0,0,1);c.restore();
    puzzleTrace(c,o);c.strokeStyle='#fff';c.lineWidth=1.6;c.stroke();
  }
  // 左上亮、右下暗，看起來厚厚的（呼叫前要先 clip）
  function bevel(c,o,dx,dy,k){
    puzzleTrace(c,o,dx+1.6,dy+1.8);c.strokeStyle=`rgba(255,255,255,${.85*k})`;c.lineWidth=5;c.stroke();
    puzzleTrace(c,o,dx-1.6,dy-1.8);c.strokeStyle=`rgba(47,58,104,${.3*k})`;c.lineWidth=4.5;c.stroke();
  }
  function drawPicture(){
    const fit=(cv,w,h)=>{cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);const c=cv.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);return c};
    const b=fit(backdrop,geo.bw,geo.bh);puzzleScenery(b,scene.bg,geo.bw,geo.bh);
    const c=fit(picture,geo.bw,geo.bh),u=Math.min(geo.bw,geo.bh);
    c.drawImage(backdrop,0,0,geo.bw,geo.bh);
    actors.forEach(a=>FX.draw(c,a.id,a.x*geo.bw,a.y*geo.bh,a.s*u));
    const k=fit(peek,geo.bw,geo.bh);k.drawImage(picture,0,0,geo.bw,geo.bh);
    painted=loaded();picture.ok=true;
  }
  // 底板：淡淡的底圖（簡單關才有）＋已經放好的拼片
  function drawBase(){
    base.width=Math.round(geo.bw*dpr);base.height=Math.round(geo.bh*dpr);
    const c=base.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);c.lineJoin='round';
    // 每個洞一個淡淡的顏色，上緣有凹下去的陰影
    for(let i=0;i<count;i++){
      const x=i%cols*geo.cw,y=Math.floor(i/cols)*geo.ch,o=puzzleOutline(layout,edges,i,geo.cw,geo.ch,geo.t);
      c.save();puzzleTrace(c,o,x,y);c.clip();c.fillStyle=(i%cols+Math.floor(i/cols))%2?'#FFE4EE':'#FFF3DC';c.fillRect(0,0,geo.bw,geo.bh);
      if(ghost&&picture.ok){c.globalAlpha=.25;c.drawImage(picture,0,0,geo.bw,geo.bh);c.globalAlpha=1}
      puzzleTrace(c,o,x+1.5,y+2);c.strokeStyle='rgba(47,58,104,.2)';c.lineWidth=5;c.stroke();
      puzzleTrace(c,o,x-1.5,y-1.5);c.strokeStyle='rgba(255,255,255,.8)';c.lineWidth=3.5;c.stroke();
      c.restore();
    }
    puzzleSeams(c,layout,edges,geo.cw,geo.ch,geo.t);c.strokeStyle='rgba(47,58,104,.38)';c.lineWidth=1.8;c.stroke();
    for(const p of pieces){
      if(!p.set)continue;
      const x=p.index%cols*geo.cw,y=Math.floor(p.index/cols)*geo.ch,o=puzzleOutline(layout,edges,p.index,geo.cw,geo.ch,geo.t);
      c.save();puzzleTrace(c,o,x,y);c.clip();c.drawImage(picture,0,0,geo.bw,geo.bh);bevel(c,o,x,y,.75);c.restore();
      puzzleTrace(c,o,x,y);c.strokeStyle='rgba(47,58,104,.3)';c.lineWidth=1;c.stroke();
    }
  }
  function goTo(p,fn,ms,{ease='inOut',arc=0,scale=0,then}={}){
    p.stop?.();
    const x0=p.x,y0=p.y,s0=p.scale;
    p.el.classList.add('fly');
    p.stop=FX.tween(ms,k=>{const [x,y]=fn();p.x=mix(x0,x,k);p.y=mix(y0,y,k)-arc*4*k*(1-k);const s=scale||geo.k;p.scale=mix(s0,s,s<s0?Math.min(1,k*1.8):k);put(p)},{ease,then(){p.stop=null;p.el.classList.remove('fly');then&&then()}});
  }
  function hop(p,h=12){
    if(p.drag||p.stop||p.done||reduceMotion||!p.cv.animate)return;
    p.cv.animate([{translate:'0 0',scale:'1.05 .95'},{translate:`0 ${-h}px`,scale:'.98 1.04',offset:.45},{translate:'0 0',scale:'1.06 .94',offset:.8},{translate:'0 0',scale:'1 1'}],{duration:380,easing:'ease-out'});
  }
  function grab(p){
    p.el.addEventListener('pointerdown',e=>{
      e.preventDefault();
      if(!ready||finished||p.done||p.drag)return;
      try{p.el.setPointerCapture(e.pointerId)}catch(_){}
      p.stop?.();p.stop=null;p.el.classList.remove('fly');
      const id=e.pointerId,sx=e.clientX,sy=e.clientY,ox=p.x,oy=p.y;
      let moved=false,hot=-1,tx=ox,ty=oy-8,want=Math.min(1,geo.k*1.08);
      p.el.classList.add('drag');sfx.pop();buzz(12);FX.ring([sx,sy],{r:44,color:'#fff',w:6});
      const heat=i=>{if(i===hot)return;if(hot>=0)paths[hot].classList.remove('hot');hot=i;if(i>=0){paths[i].classList.add('hot');sfx.slide()}};
      const unloop=FX.loop(dt=>{const k=Math.min(1,dt*30);p.x=mix(p.x,tx,k);p.y=mix(p.y,ty,k);p.scale=mix(p.scale,want,Math.min(1,dt*14));put(p)});
      const aim=()=>{
        const b={left:geo.x,top:geo.y,right:geo.x+geo.bw,bottom:geo.y+geo.bh,width:geo.bw,height:geo.bh};
        if(puzzleNear(layout,b,tx,ty,p.index))return p.index;
        const i=puzzleCell(layout,b,tx,ty);
        return i>=0&&cells[i].classList.contains('filled')?-2:i;
      };
      const move=ev=>{
        if(ev.pointerId!==id)return;
        const dx=ev.clientX-sx,dy=ev.clientY-sy;
        if(Math.hypot(dx,dy)>=TAP_SLOP)moved=true;
        if(!moved)return;
        tx=ox+dx;ty=oy+dy-DRAG_LIFT;want=1;heat(Math.max(-1,aim()));
      };
      const end=ev=>{
        if(ev&&ev.pointerId!==id)return;
        p.el.removeEventListener('pointermove',move);p.el.removeEventListener('pointerup',end);p.el.removeEventListener('pointercancel',end);
        unloop();heat(-1);p.drag=null;p.el.classList.remove('drag');
        const up=ev&&ev.type==='pointerup',i=up&&moved?aim():-1;
        if(i===p.index)snap(p);
        else if(i!==-1)oops(p,i);
        else{
          const tap=up&&!moved;if(!tap)sfx.slide();
          goTo(p,()=>homeOf(p),tap?150:300,{arc:tap?0:14,then(){tone(150,.09,'sine',0,.14);hop(p,tap?10:4);if(tap)nudge(p.el)}});
        }
      };
      p.drag=end;
      p.el.addEventListener('pointermove',move);p.el.addEventListener('pointerup',end);p.el.addEventListener('pointercancel',end);
    });
  }
  // 不是這一格：洞搖一搖，拼片跳回盤子
  function oops(p,i){
    sfx.bonk();buzz(15);
    if(i>=0){const c=paths[i];c.classList.remove('no');void c.getBoundingClientRect();c.classList.add('no')}
    FX.burst(client(p.x,p.y),{n:5,shape:'smoke',colors:['#fff','#E6DFF5'],speed:90,size:6,g:0,up:10,life:.4});
    goTo(p,()=>homeOf(p),400,{arc:40,then(){tone(150,.1,'sine',0,.16);hop(p,6)}});
    if(++misses%2===0)peekRubyComfort();
    if(misses>=3){misses=0;const h=paths[p.index];h.classList.add('help');FX.after(2400,()=>h.classList.remove('help'))}
  }
  // 喀！吸進去
  function snap(p){
    const no=placed++;
    p.done=true;misses=0;cells[p.index].classList.add('filled');
    goTo(p,()=>seatOf(p),reduceMotion?50:130,{ease:'out',scale:1,then(){
      p.set=true;drawBase();paths[p.index].classList.add('gone');p.el.remove();
      const [x,y]=seatOf(p),at=client(x,y);
      sfx.click();sfx.snap();tone(120,.09,'sine',0,.22);sfx.note(Math.min(11,no+2));buzz(30);
      wave(x-geo.x,y-geo.y);
      FX.ring(at,{r:Math.max(geo.cw,geo.ch)*.7,color:'#fff',w:9});
      FX.burst(at,{n:12,speed:240,size:6});
      if(!reduceMotion&&frame.animate)frame.animate([{scale:'1'},{scale:'.985',offset:.3},{scale:'1.008',offset:.65},{scale:'1'}],{duration:260});
      pieces.forEach(q=>hop(q,5));
      if(placed===count)finale();
    }});
  }
  // 從放好的地方散開的光波
  function wave(x,y){
    if(reduceMotion)return;
    const w=div('puzzle-wave');w.style.left=x+'px';w.style.top=y+'px';board.append(w);
    const s=Math.max(geo.bw,geo.bh)*1.5;
    FX.tween(620,k=>{w.style.transform=`translate(-50%,-50%) scale(${(s/100*k).toFixed(3)})`;w.style.opacity=(1-k).toFixed(3)},{ease:'out',then(){w.remove()}});
  }
  /* ---------- 拼好了：整張圖活起來 ---------- */
  function finale(){
    finished=true;
    FX.after(260,()=>{
      root.classList.add('done');sfx.chime(2);say(scene.n);
      if(!reduceMotion&&frame.animate)frame.animate([{transform:'none'},{transform:'translateY(6px) scale(1.04,.95)',offset:.16},{transform:'translateY(-16px) scale(.98,1.04)',offset:.42},{transform:'translateY(0) scale(1.03,.97)',offset:.7},{transform:'none'}],{duration:720,easing:'ease-out'});
      const c=client(geo.x+geo.bw/2,geo.y+geo.bh/2);
      FX.burst(c,{n:30,speed:420,size:8});FX.ring(c,{r:geo.bw*.7,color:'#FFD35C',w:14});
      FX.after(160,()=>{shine.classList.add('go');sfx.sparkle()});
      [[0,0],[1,0],[0,1],[1,1]].forEach(([x,y],i)=>FX.after(220+i*110,()=>{sfx.note(5+i);FX.burst(client(geo.x+x*geo.bw,geo.y+y*geo.bh),{n:10,speed:240,size:6,shape:i%2?'heart':'star',colors:i%2?['#FF7AA8','#FFB3CF']:FX_COLORS})}));
      FX.after(640,()=>FX.burst(c,{n:16,speed:360,size:7,shape:'rect'}));
      FX.after(1250,done);
    });
  }
  /* ---------- 摸摸看 ---------- */
  root.addEventListener('pointerdown',e=>FX.ring([e.clientX,e.clientY],{r:32,color:'#fff',w:5}));
  // 點圖框：完整的圖亮一下，告訴小孩要拼什麼
  board.addEventListener('pointerdown',e=>{
    e.preventDefault();if(!ready||finished)return;
    sfx.bubble();buzz(10);const r=board.getBoundingClientRect();wave(e.clientX-r.left,e.clientY-r.top);
    if(peek.animate)peek.animate([{opacity:0},{opacity:ghost?.5:.34,offset:.2},{opacity:ghost?.5:.34,offset:.7},{opacity:0}],{duration:1100});
  });
  tray.addEventListener('pointerdown',e=>{e.preventDefault();tone(170,.09,'sine',0,.18);buzz(10);pieces.forEach((p,i)=>FX.after(i*35,()=>hop(p,6)))});
  // 進場：先看完整的圖，拼片再一片一片跳到盤子裡
  function enter(){
    pieces.forEach(p=>{[p.x,p.y]=seatOf(p);p.scale=1;put(p)});
    sfx.sparkle();FX.pop(root,1.015,320);
    const gap=Math.min(90,620/count);
    FX.after(750,()=>pieces.forEach((p,i)=>FX.after(i*gap,()=>{
      if(i===0)root.classList.add('open');
      sfx.note(Math.min(9,i));goTo(p,()=>homeOf(p),430,{arc:50,then(){
        tone(150,.08,'sine',0,.12);hop(p,5);
        if(i===count-1)ready=true;
      }});
    })));
  }
  // 圖還沒載好就先等一下（最多 1.6 秒），晚到的圖載好再重畫
  function waitArt(ms){
    if(loaded()||ms<=0){if(!started){started=true;if(!painted)render();root.classList.add('show');enter()}if(!loaded())late(20);return}
    FX.after(80,()=>waitArt(ms-80));
  }
  function late(n){if(n>0)FX.after(500,()=>{if(loaded()){if(!finished)render()}else late(n-1)})}
  function render(){if(!started&&!loaded()){drawBase();return}drawPicture();drawBase();pieces.forEach(p=>{if(!p.set)drawPiece(p)})}
  FX.after(3000,()=>{if(puzzleQueued<0)puzzleQueued=puzzleNext();const s=PUZZLE_SCENES[puzzleQueued];[s.main,...s.side,...s.more].forEach(id=>FX.sprite(id))});
  (function fidget(){FX.after(2600,()=>{if(finished)return;const p=pick(pieces.filter(q=>!q.done&&!q.drag&&!q.stop),1)[0];if(ready&&p)hop(p,8);fidget()})})();
  const free=p=>!p.done&&!p.drag&&!p.stop;
  idleHint(el=>{
    if(!ready||finished)return;
    const p=pieces.find(q=>q.el===el&&free(q))||pieces.find(free);
    return p?{from:p.el,to:cells[p.index]}:undefined;
  });
  return ()=>{
    const W=root.clientWidth,H=root.clientHeight;if(!W||!H||geo&&geo.W===W&&geo.H===H)return;
    const first=!geo;
    pieces.forEach(p=>p.drag&&p.drag());
    geo=puzzleGeo(W,H,layout,aspect);
    const box=(el,x,y,w,h)=>{el.style.left=x+'px';el.style.top=y+'px';el.style.width=w+'px';el.style.height=h+'px'};
    box(frame,geo.x-geo.edge,geo.y-geo.edge,geo.bw+geo.edge*2,geo.bh+geo.edge*2);frame.style.setProperty('--edge',geo.edge+'px');
    box(tray,geo.tray.x,geo.tray.y,geo.tray.w,geo.tray.h);
    holes.setAttribute('viewBox',`0 0 ${geo.bw} ${geo.bh}`);
    // 凸出去的地方不一樣，算出每片的重心要移多少
    pieces.forEach(p=>{const c=p.index%cols,r=Math.floor(p.index/cols),at=e=>e?e.s:0,t=geo.t*1.06;
      const l=c>0&&at(edges.v[r][c-1])<0?t:0,rr=c<cols-1&&at(edges.v[r][c])>0?t:0,u=r>0&&at(edges.h[r-1][c])<0?t:0,d=r<rows-1&&at(edges.h[r][c])>0?t:0;
      p.pad=[l,rr,u,d];p.off=[(rr-l)/2,(d-u)/2]});
    cells.forEach((c,i)=>{const x=i%cols*geo.cw,y=Math.floor(i/cols)*geo.ch;box(c,x,y,geo.cw,geo.ch);paths[i].setAttribute('d',puzzlePath(puzzleOutline(layout,edges,i,geo.cw,geo.ch,geo.t),x,y))});
    const u=Math.min(geo.bw,geo.bh);
    cast.forEach(({a,el})=>{box(el,a.x*geo.bw-a.s*u/2,a.y*geo.bh-a.s*u/2,a.s*u,a.s*u);el.style.fontSize=a.s*u+'px'});
    render();
    pieces.forEach(p=>{if(p.done&&p.set||p.stop)return;[p.x,p.y]=started&&ready?homeOf(p):seatOf(p);p.scale=started&&ready?geo.k:1;put(p)});
    if(first)waitArt(1600);
  };
};
GAMES.puzzle.lines=[...new Set(PUZZLE_SCENES.map(s=>s.n))];
