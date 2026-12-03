// 警車走迷宮：用手指拖著迷路的小狗，沿著樹叢中間的路走回狗屋，警車閃著燈在後面陪牠
/* ---------- 關卡表 ---------- */
// w×h：直的手機的格數（橫的會轉過來）；len：希望路線大約走幾格；bones：路上的骨頭
function mazeLevel(L){
  if(L<3)return {w:3,h:4,len:7,bones:1};
  if(L<4)return {w:3,h:4,len:8,bones:2};
  if(L<5)return {w:4,h:5,len:11,bones:2};
  if(L<6)return {w:4,h:5,len:13,bones:3};
  if(L<8)return {w:5,h:6,len:16,bones:3};
  if(L<10)return {w:5,h:7,len:20,bones:4};
  if(L<12)return {w:6,h:7,len:24,bones:4};
  return {w:6,h:8,len:28,bones:5};
}
// 橫的手機：最多五排，格子才夠大
function mazeWide(lv){const h=Math.min(5,lv.w);return {...lv,w:Math.round(lv.w*lv.h/h),h}}
/* ---------- 迷宮（純函式）---------- */
// 用「深度優先」挖出一個每格都走得到、只有一條正確路線的迷宮
// walls[i] = {t,r,b,l}：true 代表那一邊有樹叢擋住
function makeMaze(w,h=w,rand=Math.random){
  const walls=Array.from({length:w*h},()=>({t:true,r:true,b:true,l:true})),seen=new Set([0]),stack=[0];
  const dirs=[['t',-w,'b'],['r',1,'l'],['b',w,'t'],['l',-1,'r']];
  while(stack.length){
    const c=stack[stack.length-1],x=c%w,y=Math.floor(c/w);
    const options=dirs.filter(([d,o])=>{
      const nx=x+(d==='r')-(d==='l'),ny=y+(d==='b')-(d==='t');
      return nx>=0&&ny>=0&&nx<w&&ny<h&&!seen.has(c+o);
    });
    if(!options.length){stack.pop();continue}
    const [d,o,back]=options[Math.floor(rand()*options.length)];
    walls[c][d]=false;walls[c+o][back]=false;seen.add(c+o);stack.push(c+o);
  }
  return walls;
}
// 兩格相鄰而且中間沒有牆，才能走過去
function mazeCanMove(walls,w,a,b){
  if(b===a+1&&a%w!==w-1)return !walls[a].r;
  if(b===a-1&&a%w!==0)return !walls[a].l;
  if(b===a+w&&b<walls.length)return !walls[a].b;
  if(b===a-w&&b>=0)return !walls[a].t;
  return false;
}
// 從 a 到 b 的路線
function mazePath(walls,w,a,b){
  const prev=new Map([[a,-1]]),q=[a];
  while(q.length){const c=q.shift();if(c===b)break;for(const d of [1,-1,w,-w]){const x=c+d;if(x>=0&&x<walls.length&&!prev.has(x)&&mazeCanMove(walls,w,c,x)){prev.set(x,c);q.push(x)}}}
  const path=[];for(let c=b;c!==-1&&c!==undefined;c=prev.get(c))path.unshift(c);return path;
}
// 多挖幾個，挑路線長度最接近這一關想要的
function mazePick(lv,rand=Math.random){
  let best=null,bd=1e9;
  for(let k=0;k<24;k++){
    const walls=makeMaze(lv.w,lv.h,rand),d=Math.abs(mazePath(walls,lv.w,0,walls.length-1).length-lv.len);
    if(d<bd){bd=d;best=walls}
    if(!d)break;
  }
  return best;
}
// 骨頭平均放在通往狗屋的路上（不含起點和狗屋）：一定會經過，邊走邊吃，也順便引導方向
function mazeBones(walls,w,count){
  const route=mazePath(walls,w,0,walls.length-1),middle=route.slice(1,-1),out=[];
  for(let k=1;k<=count&&middle.length;k++){
    const c=middle[Math.min(middle.length-1,Math.round(k*(middle.length+1)/(count+1))-1)];
    if(!out.includes(c))out.push(c);
  }
  return out;
}
// 只列格子之間的牆（最外圈另外畫一圈），同一條線只有一次：[x,y,橫或直]
function mazeWalls(walls,w){
  const out=[],h=walls.length/w;
  walls.forEach((c,i)=>{
    const x=i%w,y=Math.floor(i/w);
    if(c.r&&x<w-1)out.push([x+1,y,'V']);
    if(c.b&&y<h-1)out.push([x,y+1,'H']);
  });
  return out;
}

/* ---------- 主題 ---------- */
// wall：樹叢的 [暗、中、亮]；floor：路的兩種顏色；deco：樹叢上的小裝飾
const MAZE_THEMES=[
  {id:'park',sky:['#8FD6FF','#E6F8FF'],hill:['#B5E9BD','#94DA9E'],ground:['#C4ED9F','#A4DB84'],road:['#8E97C0','#FFF3C9'],floor:['#FBFDE9','#EFF8D6'],wall:['#3C9455','#5DBB70','#A3E59B'],deco:'flower',tree:['#7FD08A','#5DB871']},
  {id:'snow',sky:['#A9D8FF','#F2FAFF'],hill:['#E3F0FB','#CFE3F5'],ground:['#F8FCFF','#DFECF9'],road:['#AFC0DC','#FFFFFF'],floor:['#E6F2FF','#D8E9FB'],wall:['#8FB3E0','#CFE3F8','#FFFFFF'],deco:'berry',tree:['#8CC9B0','#67AF95']},
  {id:'beach',sky:['#7CD3FF','#DDF7FF'],hill:['#7FD8EC','#57C2E0'],ground:['#FBEBC0','#F0D698'],road:['#BCAED2','#FFFDF7'],floor:['#FFFCEE','#FFF4D6'],wall:['#D98D48','#F3B877','#FFE0B0'],deco:'shell',tree:['#7FD08A','#4FB06A']},
  {id:'night',sky:['#2E2F78','#9A84D8'],hill:['#5E57B0','#4E489C'],ground:['#6560B4','#524D9E'],road:['#3E3C80','#FFE9A8'],floor:['#A6A1E8','#9892DE'],wall:['#37338A','#544DB6','#8A82EC'],deco:'firefly',tree:['#6E63C4','#5850AC']},
  {id:'candy',sky:['#FFC2DC','#FFF2F7'],hill:['#FFC9DC','#FFB3CF'],ground:['#FFDDE9','#FFC6DA'],road:['#C9A9D8','#FFF6FA'],floor:['#FFFAF3','#FFF0E8'],wall:['#E0608F','#FF93BA','#FFD3E4'],deco:'sprinkle',tree:['#FFB3CF','#F28FB5']},
  {id:'autumn',sky:['#FFD9A8','#FFF6E0'],hill:['#F8D998','#F0C479'],ground:['#F0D29C','#DFBA7C'],road:['#A898BE','#FFF6E0'],floor:['#FFF8E8','#FDEDD0'],wall:['#CC6731','#EE9250','#FFCB8C'],deco:'leaf',tree:['#FFB066','#EE8C46']}
];
const MAZE_INK='stroke="#2F3A68" stroke-linejoin="round" stroke-linecap="round"';
// 樹叢上的小花、莓果、貝殼、螢火蟲、糖珠、落葉（s 是大小）
function mazeDeco(kind,x,y,s,k){
  const t=`<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(s/10).toFixed(2)}) rotate(${k*47%360})" ${MAZE_INK} stroke-width="1.8">`;
  const c=['#FF9EC0','#FFFDF7','#FFD35C','#C9B5FF'][k%4];
  return t+({
    flower:`<g fill="${c}"><circle cy="-6" r="4.400"/><circle cx="5.700" cy="-1.800" r="4.400"/><circle cx="3.500" cy="5" r="4.400"/><circle cx="-3.500" cy="5" r="4.400"/><circle cx="-5.700" cy="-1.800" r="4.400"/></g><circle r="3.600" fill="${c==='#FFD35C'?'#FF8C42':'#FFD35C'}"/>`,
    berry:k%2?'<g fill="#FF6B7A"><circle cx="-4" cy="2" r="4.500"/><circle cx="4" cy="3" r="4.500"/><circle cy="-4" r="4.500"/></g>':'<g stroke="#7FB8F0" stroke-width="2.600"><path d="M0-8V8M-7-4L7 4M-7 4L7-4"/></g>',
    shell:k%2?'<path d="M0-9l2.600 5.600 6.200.8-4.600 4.200 1.200 6.200L0 3.800l-5.400 3 1.200-6.200-4.600-4.200 6.200-.8z" fill="#FF9E86"/>':'<path d="M0 8C-10 8-10-8 0-8S10 8 0 8z" fill="#FFE3EC"/><path d="M0 7V-6M-3 7L-6-4M3 7L6-4" fill="none" stroke-width="1.400"/>',
    firefly:'<circle r="8" fill="#FFE873" stroke="none" opacity=".45"/><circle r="3.800" fill="#FFF6B0"/>',
    sprinkle:`<rect x="-7" y="-2.600" width="14" height="5.200" rx="2.600" fill="${['#8FD0FF','#FFD35C','#8EDDA0','#FFFDF7'][k%4]}"/>`,
    leaf:`<path d="M0 9Q-9 2 0-10 9 2 0 9z" fill="${['#FFD35C','#E24B4B','#FF8C42','#C9D36B'][k%4]}"/><path d="M0 9V-4" stroke-width="1.400"/>`
  })[kind]+'</g>';
}
// 整片樹叢（外圈＋內牆）：一顆一顆圓圓的葉子連成牆，先畫全部的邊、再畫全部的底色，接縫才會融在一起
function mazeHedge(walls,w,g,theme,gate){
  const h=walls.length/w,{cell,th,m}=g,segs=mazeWalls(walls,w).map(([x,y,d])=>[x,y,d==='V'?x:x+1,d==='V'?y+1:y]);
  // 外圈；gate 是入口（起點上面或左邊留一個洞）
  for(let x=0;x<w;x++){if(!(gate==='t'&&x===0))segs.push([x,0,x+1,0]);segs.push([x,h,x+1,h])}
  for(let y=0;y<h;y++){if(!(gate==='l'&&y===0))segs.push([0,y,0,y+1]);segs.push([w,y,w,y+1])}
  const pts=new Map(),n=Math.max(2,Math.round(cell/(th*.6)));
  for(const [x0,y0,x1,y1] of segs)for(let i=0;i<=n;i++){const x=m+(x0+(x1-x0)*i/n)*cell,y=m+(y0+(y1-y0)*i/n)*cell;pts.set(Math.round(x)+','+Math.round(y),[x,y])}
  const list=[...pts.values()],R=i=>th*.5*(.94+((i*37)%7)*.022);
  const dots=(k,dx,dy,step=1)=>list.filter((_,i)=>i%step===0).map(([x,y],i)=>{const r=R(i*step)*k;return `M${(x+dx-r).toFixed(1)} ${(y+dy).toFixed(1)}a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(2*r).toFixed(1)} 0a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(-2*r).toFixed(1)} 0`}).join('');
  const line=segs.map(([a,b,c,d])=>`M${m+a*cell} ${m+b*cell}L${m+c*cell} ${m+d*cell}`).join(''),o=Math.max(2.6,th*.15);
  let deco='';
  list.forEach(([x,y],i)=>{if((i*29+7)%11===0||(i*13)%17===3)deco+=mazeDeco(theme.deco,x+((i*7)%5-2)*th*.06,y-th*.12,th*.42,i)});
  const post=(x,y)=>`<g ${MAZE_INK} stroke-width="3"><rect x="${x-th*.3}" y="${y-th*.9}" width="${th*.6}" height="${th*1.3}" rx="${th*.18}" fill="#FFFDF7"/><circle cx="${x}" cy="${y-th*1.02}" r="${th*.36}" fill="#FF7AA8"/></g>`;
  const posts=gate==='t'?post(m,m)+post(m+cell,m):post(m,m)+post(m,m+cell);
  return `<path d="${dots(1,0,th*.3)}" fill="#2F3A68" opacity=".2"/><path d="${line}" stroke="#2F3A68" stroke-width="${th*.8+o*2}" stroke-linecap="round"/><path d="${dots(1+o*2/th,0,0)}" fill="#2F3A68"/>
    <path d="${line}" stroke="${theme.wall[0]}" stroke-width="${th*.8}" stroke-linecap="round"/><path d="${dots(1,0,0)}" fill="${theme.wall[0]}"/><path d="${dots(.8,-th*.03,-th*.1)}" fill="${theme.wall[1]}"/><path d="${dots(.3,-th*.16,-th*.24,2)}" fill="${theme.wall[2]}"/>${deco}${posts}`;
}
// 棋盤：路面格子、小草花、樹叢
function mazeBoard(walls,w,g,theme,gate){
  const h=walls.length/w,{cell,m}=g,W=w*cell+m*2,H=h*cell+m*2;
  let tiles='',bits='';
  for(let i=0;i<w*h;i++){
    const x=i%w,y=Math.floor(i/w),px=m+x*cell,py=m+y*cell;
    if((x+y)%2)tiles+=`M${px} ${py}h${cell}v${cell}h${-cell}z`;
    const k=(i*31+w*7)%9;
    if(k<3&&i>0&&i<w*h-1)bits+=`<g transform="translate(${px+cell*(.3+k*.18)} ${py+cell*(.66-k*.14)}) scale(${cell/90})" opacity=".5" stroke="${theme.wall[1]}" stroke-width="4" stroke-linecap="round" fill="none">${theme.id==='snow'?'<path d="M-6 0h12M0-6v12"/>':theme.id==='beach'?'<path d="M-12 0q6-6 12 0t12 0"/>':theme.id==='candy'?'<circle r="5"/>':'<path d="M-7 4q1-9 3-10M0 4v-13M7 4q-1-9-3-10"/>'}</g>`;
  }
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"><rect x="${m}" y="${m}" width="${w*cell}" height="${h*cell}" fill="${theme.floor[0]}"/><path d="${tiles}" fill="${theme.floor[1]}"/>${bits}${mazeHedge(walls,w,g,theme,gate)}</svg>`;
}
// 背景：天空、遠山、一條馬路（直的在上面，橫的在左邊）、草地
function mazeScene(t,g){
  const {W,H,wide,hz,road}=g,ink='stroke="#2F3A68" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';
  let sky='';
  if(t.id==='night')for(let i=0;i<24;i++)sky+=`<circle cx="${(i*97.3)%W}" cy="${6+(i*37.7)%Math.max(30,hz-20)}" r="${1.2+i%3*.7}" fill="#FFF6D0" opacity="${.5+i%2*.4}"/>`;
  const tree=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-7 2Q-3-22-6-36h12q-3 14 1 38z" fill="#C08A60" ${ink}/>${t.id==='snow'?`<g fill="${t.tree[0]}" ${ink}><path d="M-30-14L0-54 30-14q-30 12-60 0z"/><path d="M-23-40L0-78 23-40q-23 10-46 0z"/></g><path d="M-23-40L0-78 23-40q-10-2-12-9-5 8-11 0-5 8-12 4z" fill="#fff"/>`:`<path d="M-10-28q-28 2-28-22 0-16 16-20 0-24 22-24t23 22q18 4 17 22-1 24-28 22z" fill="${t.tree[0]}" ${ink}/><path d="M26-44q6 12-8 13-26 2-42-2 14 1 25-4 19 3 25-7z" fill="${t.tree[1]}" opacity=".7"/><path d="M-26-56q2-14 16-16" stroke="#fff" stroke-width="6" fill="none" opacity=".5" stroke-linecap="round"/>`}</g>`;
  const orb=t.id==='night'?`<circle cx="${W*.8}" cy="${hz-34}" r="20" fill="#FFF3C4" ${ink}/>`:'';
  const hills=`<path d="M0 ${hz+14}V${hz-20}q${W*.16}-30 ${W*.34}-6t${W*.36}-6T${W} ${hz-26}V${hz+14}z" fill="${t.hill[0]}"/><path d="M0 ${hz+14}V${hz-6}q${W*.2}-16 ${W*.42} 0t${W*.58}-6V${hz+14}z" fill="${t.hill[1]}"/>`;
  let r='';
  if(wide){
    r=`<rect x="${road.x}" y="${hz}" width="${road.w}" height="${H-hz}" fill="${t.road[0]}"/><path d="M${road.x} ${hz}V${H}M${road.x+road.w} ${hz}V${H}" ${ink}/>`;
    for(let y=hz+16;y<H;y+=54)r+=`<rect x="${road.x+road.w/2-3.5}" y="${y}" width="7" height="30" rx="3.500" fill="${t.road[1]}" opacity=".85"/>`;
    r+=`<path d="M${road.x+road.w-2} ${g.gateY-g.cell*.36}h${g.bx-road.x-road.w+g.m+4}v${g.cell*.72}h${-(g.bx-road.x-road.w+g.m+4)}z" fill="${t.road[0]}"/>`;
  }else{
    r=`<rect x="0" y="${road.y}" width="${W}" height="${road.h}" fill="${t.road[0]}"/><path d="M0 ${road.y}H${W}M0 ${road.y+road.h}H${W}" ${ink}/><path d="M0 ${road.y+6}H${W}" stroke="#2F3A68" stroke-width="6" opacity=".12"/>`;
    for(let x=14;x<W;x+=58)r+=`<rect x="${x}" y="${road.y+road.h/2-3}" width="32" height="6" rx="3" fill="${t.road[1]}" opacity=".85"/>`;
    r+=`<path d="M${g.gateX-g.cell*.36} ${road.y+road.h-2}v${g.by-road.y-road.h+g.m+4}h${g.cell*.72}v${-(g.by-road.y-road.h+g.m+4)}z" fill="${t.road[0]}"/>`;
  }
  let dots='';
  for(let i=0;i<26;i++){const x=(i*83.7+20)%W,y=(wide?hz+20:road.y+road.h+14)+(i*61.3)%Math.max(40,H-hz-60);dots+=`<circle cx="${x}" cy="${y}" r="${4+i%3*2}" fill="${t.ground[1]}" opacity=".7"/>`}
  const bw=g.bw,trees=wide?tree(W*.3,hz+8,.5)+tree(W*.7,hz+8,.5)+(road.x>70?tree(road.x*.5,H*.62,1)+tree(road.x*.4,H*.98,.9):'')+(W-g.bx-bw>70?tree((W+g.bx+bw)/2+6,H*.5,.95)+tree((W+g.bx+bw)/2-8,H*.9,1.1):''):tree(W*.27,road.y+2,.56)+tree(W*.47,road.y,.42)+tree(W*.73,road.y+2,.6);
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"><defs><linearGradient id="g-maze-sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${t.sky[0]}"/><stop offset="1" stop-color="${t.sky[1]}"/></linearGradient><linearGradient id="g-maze-ground" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${t.ground[0]}"/><stop offset="1" stop-color="${t.ground[1]}"/></linearGradient></defs>
    <rect width="${W}" height="${hz+16}" fill="url(#g-maze-sky)"/>${sky+orb+hills}<rect y="${hz+8}" width="${W}" height="${H-hz}" fill="url(#g-maze-ground)"/>${dots}${wide?r+trees:trees+r}</svg>`;
}
const MAZE_PRINT='<svg viewBox="0 0 40 40" aria-hidden="true"><g transform="translate(13 25)"><ellipse rx="6" ry="5" cy="3"/><circle cx="-6" cy="-4" r="2.500"/><circle cx="0" cy="-6.500" r="2.500"/><circle cx="6" cy="-4" r="2.500"/></g><g transform="translate(28 13)"><ellipse rx="6" ry="5" cy="3"/><circle cx="-6" cy="-4" r="2.500"/><circle cx="0" cy="-6.500" r="2.500"/><circle cx="6" cy="-4" r="2.500"/></g></svg>';

let mazeTheme=Math.floor(Math.random()*MAZE_THEMES.length);
GAMES.maze=function(stage,L,done){
  const base=mazeLevel(L),turn=stage.clientWidth>stage.clientHeight*1.15,lv=turn?mazeWide(base):base,w=lv.w,h=lv.h;
  const g=gen,walls=mazePick(lv),goal=w*h-1,theme=MAZE_THEMES[mazeTheme=(mazeTheme+1)%MAZE_THEMES.length],gate=turn?'l':'t';
  const root=div('g-maze'),view=div('g-maze-view'),back=div('g-maze-back'),board=div('g-maze-board'),ground=div('g-maze-ground'),prints=div('g-maze-prints');
  const home=div('g-maze-home'),pup=div('g-maze-pup'),car=div('g-maze-car'),hud=div('g-maze-hud');
  const valid=()=>g===gen&&root.isConnected;
  root.classList.add('is-'+theme.id);
  home.innerHTML=`<i></i>${art('dog_house')}`;
  pup.innerHTML=`<i class="g-maze-shade"></i><div class="g-maze-hop"><div class="g-maze-face">${art('dog')}</div></div>`;
  car.innerHTML=`<i class="g-maze-shade"></i><div class="g-maze-ride"><div class="g-maze-face">${art('police_car')}<b></b><b></b></div></div>`;
  const hop=pup.querySelector('.g-maze-hop'),face=pup.querySelector('.g-maze-face'),carFace=car.querySelector('.g-maze-face'),ride=car.querySelector('.g-maze-ride');
  const bones=new Map(mazeBones(walls,w,lv.bones).map((c,i)=>{const el=div('g-maze-bone');el.style.setProperty('--i',i);el.innerHTML=art('bone');return [c,el]}));
  const slots=[...bones].map(()=>{const s=div('g-maze-slot');s.innerHTML=art('bone');hud.append(s);return s});
  board.append(ground,prints,home,...bones.values(),car,pup);
  view.append(back,hud,board);root.append(view);stage.append(root);

  /* ---------- 狀態 ---------- */
  // 每格離狗屋幾步：越近聲音越高
  const far=walls.map((_,i)=>mazePath(walls,w,i,goal).length-1),most=Math.max(...far);
  let geo=null,at=0,finished=false,eaten=0,seen=new Set([0]);
  // 畫面上的位置（以格為單位）：小狗一格一格跳著走，警車跟在後面一格
  const me={x:0,y:0,q:[],from:0,k:1,dir:1},cop={x:0,y:-1,q:[],k:1,fx:0,fy:0,tx:0,ty:0,dir:1,tilt:0,park:true};
  const xy=c=>({x:c%w,y:Math.floor(c/w)});

  /* ---------- 版面 ---------- */
  function relayout(){
    const b=root.getBoundingClientRect(),W=b.width,top=b.top,bottom=b.bottom,H=innerHeight;
    if(W<10||b.height<10)return;
    const wide=W>b.height*1.15,fit=(aw,ah)=>{let c=Math.min(aw/w,ah/h);for(let i=0;i<3;i++){const t=Math.max(10,Math.min(28,c*.2)),m=t*.5+6;c=Math.min((aw-m*2)/w,(ah-m*2)/h,200)}return Math.floor(c*2)/2};
    let cell,road,bx,by,hz;
    if(wide){
      const s=Math.max(64,Math.min(130,W*.15));
      cell=fit(W-s-20,b.height-16);road={x:8,w:s-14};
      const bw=w*cell,m=Math.max(10,Math.min(28,cell*.2))*.5+6;
      bx=Math.max(s+4,(W+s-bw-m*2)/2);by=top+(b.height-h*cell-m*2)/2-2;hz=top-14;
      // 馬路跟著靠近棋盤
      road.x=Math.max(6,bx-road.w-18);
    }else{
      const s=Math.max(56,Math.min(120,b.height*.145));
      cell=fit(W-10,b.height-s-14);
      const m=Math.max(10,Math.min(28,cell*.2))*.5+6,spare=b.height-s-14-(h*cell+m*2);
      const extra=Math.max(0,Math.min(spare*.55,46));
      road={h:Math.min(78,s*.66),y:0};road.y=top+s+extra*.8-road.h-4;hz=road.y-10;
      bx=(W-w*cell-m*2)/2;by=road.y+road.h+8+Math.max(0,(spare-extra)*.4);
    }
    const th=Math.max(10,Math.min(28,cell*.2)),m=th*.5+6;
    geo={W,H,top,bottom,wide,cell,th,m,bx,by,bw:w*cell+m*2,road,hz,gateX:bx+m+cell/2,gateY:by+m+cell/2};
    back.innerHTML=mazeScene(theme,geo);
    board.style.cssText=`left:${bx}px;top:${by}px;width:${w*cell+m*2}px;height:${h*cell+m*2}px;--cell:${cell}px;--m:${m}px`;
    ground.innerHTML=mazeBoard(walls,w,geo,theme,wide?'l':'t');
    const put=(el,c)=>{const p=xy(c);el.style.left=m+p.x*cell+'px';el.style.top=m+p.y*cell+'px'};
    put(home,goal);bones.forEach((el,c)=>put(el,c));
    [...prints.children].forEach(el=>put(el,el.cell));
    // 警車一開始停在入口外面的馬路上
    cop.hx=wide?(road.x+road.w/2-bx-m)/cell-.5:0;cop.hy=wide?0:(road.y+road.h*.5-by-m)/cell-.5;
    cop.road=Math.min(1,(wide?road.w*.94:road.h*1.55)/cell);
    const bs=Math.min(wide?road.w*.62:road.h*.72,50);
    hud.style.cssText=wide?`left:${road.x+road.w/2-bs*.62}px;top:${bottom-18-slots.length*(bs*.62+4)-10}px;width:${bs*1.24}px;--b:${bs}px`:`right:10px;top:${road.y+road.h/2-bs*.5-5}px;--b:${bs}px`;
    hud.classList.toggle('is-wide',wide);
    draw(0);
  }
  const center=c=>{const p=xy(c);return [geo.bx+geo.m+(p.x+.5)*geo.cell,geo.by+geo.m+(p.y+.5)*geo.cell]};

  /* ---------- 走路 ---------- */
  const step=to=>{
    if(finished||!valid()||!mazeCanMove(walls,w,at,to))return false;
    at=to;me.q.push(to);buzz(9);
    if(at===goal)finished=true;
    return true;
  };
  // 手指到的格子如果沿著路走兩步以內就到得了，小狗就走過去：手指滑太快不會把小狗丟下，
  // 而且被牆隔開的格子至少要繞三步，所以不會穿牆
  const walkTo=c=>{
    const path=mazePath(walls,w,at,c);
    if(path.length<2||path.length>3)return false;
    path.slice(1).forEach(step);
    return true;
  };
  // 小狗（畫面上）剛走到一格
  function landed(c){
    const p=center(c);
    noise(.05,{type:'lowpass',from:700,to:200,vol:.1});sfx.note(Math.round((1-far[c]/most)*11),.1);
    FX.burst([p[0],p[1]+geo.cell*.3],{n:3,shape:'smoke',colors:['#FFFFFF','#F1E8DC'],speed:50,size:geo.cell*.05,g:0,up:10,life:.4});
    const bone=bones.get(c);
    if(bone){
      bones.delete(c);const s=slots[eaten++];
      FX.fly(art('bone'),bone,s,{size:geo.cell*.5,arc:60,ms:480,spin:360,then:()=>{s.classList.add('is-on');FX.pop(s,1.4);sfx.sparkle()}});
      bone.remove();tone(1320,.1,'triangle');tone(1760,.14,'triangle',.08);buzz(22);say('骨頭！');
      FX.ring(p,{color:'#FFD35C',r:geo.cell*.6,w:8});FX.burst(p,{n:12,shape:'star',colors:['#FFD35C','#FFFDF7','#FF9EC0'],speed:200});
      flash();
    }
    if(c===goal)arrive();
  }
  function flash(){if(ride.animate&&!reduceMotion)ride.animate([{translate:'0 0'},{translate:'0 -14%',offset:.35},{translate:'0 0',offset:.7},{translate:'0 -5%',offset:.85},{translate:'0 0'}],{duration:420});tone(784,.1,'square',.1,.05);tone(988,.1,'square',.22,.05)}
  // 腳印：往走的方向
  function print(c,ang){
    if(seen.has(c)||c===0)return;seen.add(c);
    const el=div('g-maze-print'),p=xy(c);el.cell=c;el.innerHTML=MAZE_PRINT;el.style.left=geo.m+p.x*geo.cell+'px';el.style.top=geo.m+p.y*geo.cell+'px';el.style.setProperty('--r',ang+'deg');prints.append(el);
  }
  // 撞到樹叢：葉子沙沙掉、小狗頂一下
  let rustleAt=0;
  function rustle(dx,dy){
    const t=performance.now();if(t-rustleAt<220||!geo)return;rustleAt=t;
    const p=center(at),x=p[0]+dx*geo.cell*.46,y=p[1]+dy*geo.cell*.46;
    FX.burst([x,y],{n:8,shape:theme.deco==='flower'||theme.deco==='leaf'?'rect':'dot',colors:theme.wall,speed:120,size:5,g:300,life:.6});
    noise(.14,{type:'bandpass',from:2600,to:1400,q:.8,vol:.08});sfx.bonk();buzz(14);
    if(hop.animate&&!reduceMotion)hop.animate([{translate:'0 0'},{translate:`${dx*14}% ${dy*14}%`,offset:.35},{translate:`${-dx*4}% ${-dy*4}%`,offset:.7},{translate:'0 0'}],{duration:260,easing:'ease-out'});
    if(ground.animate&&!reduceMotion)ground.animate([0,1,-1,.5,0].map(v=>({translate:`${v*dx*2.5}px ${v*dy*2.5}px`})),{duration:200});
  }
  function bark(){tone(420,.07,'square',0,.07);tone(340,.09,'square',.06,.07);FX.squash(hop,300);const p=center(at);FX.burst([p[0],p[1]-geo.cell*.3],{n:3,shape:'heart',colors:['#FF7AA8'],speed:80,size:7,g:-80})}
  function arrive(){
    sfx.chime(4);buzz(40);pup.classList.add('is-home');home.classList.add('is-full');root.classList.add('is-won');
    const p=center(goal);
    FX.ring(p,{color:'#FFD35C',r:geo.cell*1.1,w:12,life:.6});FX.burst(p,{n:16,shape:'heart',colors:['#FF7AA8','#FF9EC0','#FF5A8C'],speed:220,size:9,g:-60,life:1.1});
    FX.after(300,()=>{say('回到家了！謝謝警車！');sfx.fanfare()});
    // 煙火
    for(let i=0;i<6;i++)FX.after(260+i*230,()=>{
      const x=geo.W*(.16+.68*((i*.37+.2)%1)),y=geo.top+(geo.bottom-geo.top)*(.12+.3*((i*.53+.1)%1)),c=FX_COLORS[i%6];
      noise(.22,{type:'bandpass',from:500,to:2200,q:1.4,vol:.07});
      FX.after(140,()=>{noise(.2,{type:'lowpass',from:1400,to:200,vol:.12});FX.ring([x,y],{color:c,r:70,w:6,life:.5});FX.burst([x,y],{n:18,shape:'dot',colors:[c,'#FFFFFF',FX_COLORS[(i+2)%6]],speed:300,size:6,g:240,up:20,life:1});FX.burst([x,y],{n:6,shape:'star',colors:['#FFE08A'],speed:160,size:7,g:160,up:0,life:.9});sfx.note(i*2,.12)});
    });
    FX.after(500,flash);FX.after(1100,flash);
    FX.after(1950,done);
  }

  /* ---------- 手指 ---------- */
  let pid=null,mode='',lx=0,ly=0,ox=0,oy=0,walked=false,moved=false,hit=-1;
  // 棋盤外面一點點也算最靠邊的那一格
  const cellAt=(x,y)=>{
    const px=x-geo.bx-geo.m,py=y-geo.by-geo.m,W=w*geo.cell,H=h*geo.cell,pad=geo.m+12;
    if(px<-pad||py<-pad||px>W+pad||py>H+pad)return -1;
    return Math.max(0,Math.min(h-1,Math.floor(py/geo.cell)))*w+Math.max(0,Math.min(w-1,Math.floor(px/geo.cell)));
  };
  const look=dx=>{if(dx&&!me.q.length)me.dir=dx>0?1:-1};
  // 手指在小狗旁邊：小狗跟著手指走
  function follow(x,y){
    const c=cellAt(x,y);
    if(c<0||c===at)return c===at;
    const before=at;
    if(walkTo(c)){walked=true;hit=-1;return true}
    // 隔著牆的隔壁格：樹叢晃一下
    const a=xy(before),b=xy(c),dx=b.x-a.x,dy=b.y-a.y;
    if(Math.abs(dx)+Math.abs(dy)===1&&hit!==c){hit=c;rustle(dx,dy)}
    return false;
  }
  root.addEventListener('pointerdown',e=>{
    if(!valid()||finished||!geo)return;
    e.preventDefault();try{root.setPointerCapture(e.pointerId)}catch(_){}
    const x=e.clientX,y=e.clientY;
    FX.ring([x,y],{color:'#FFE08A',r:24,w:5,life:.3});
    if(pid!==null)return;
    pid=e.pointerId;lx=ox=x;ly=oy=y;walked=moved=false;hit=-1;
    const c=cellAt(x,y),p=center(at);
    look(x-p[0]);
    if(c===at){mode='abs';sfx.pop();FX.squash(hop,260);buzz(12);return}
    const path=c>=0?mazePath(walls,w,at,c):[];
    // 手指放在哪裡都可以開始拖：離小狗遠就看手指滑的方向
    if(path.length>1&&path.length<=3){mode='abs';walkTo(c);walked=true}else{mode='rel';sfx.drip()}
  });
  root.addEventListener('pointermove',e=>{
    if(e.pointerId!==pid||finished)return;
    const x=e.clientX,y=e.clientY;
    if(Math.hypot(x-ox,y-oy)>TAP_SLOP)moved=true;
    if(mode==='abs'){
      // 滑很快時把中間經過的點補上
      const n=Math.max(1,Math.ceil(Math.hypot(x-lx,y-ly)/(geo.cell*.3)));
      let ok=true;
      for(let i=1;i<=n&&!finished;i++)ok=follow(lx+(x-lx)*i/n,ly+(y-ly)*i/n);
      const c=cellAt(x,y);
      if(!ok&&(c<0||mazePath(walls,w,at,c).length>3)){mode='rel';ox=x;oy=y}
    }else if(cellAt(x,y)===at)mode='abs';
    else{
      const t=Math.max(20,Math.min(44,geo.cell*.5));
      for(let i=0;i<6&&!finished;i++){
        const dx=x-ox,dy=y-oy,big=Math.max(Math.abs(dx),Math.abs(dy));
        if(big<t)break;
        const sx=Math.abs(dx)>=Math.abs(dy)?Math.sign(dx):0,sy=sx?0:Math.sign(dy),p=xy(at),nx=p.x+sx,ny=p.y+sy,to=ny*w+nx;
        look(sx);
        if(nx>=0&&ny>=0&&nx<w&&ny<h&&step(to)){walked=true;hit=-1}
        else if(hit!==sx*2+sy*7){hit=sx*2+sy*7;rustle(sx,sy)}
        ox+=sx*t;oy+=sy*t;if(sx)oy+=(y-oy)*.5;else ox+=(x-ox)*.5;
      }
    }
    lx=x;ly=y;
  });
  function lift(e){
    if(e.pointerId!==pid)return;pid=null;
    if(e.type!=='pointerup'||walked||moved||finished)return;
    // 只點一下而且走不過去：隔壁有牆就晃一下那邊的樹叢，其他地方小狗汪一聲
    const c=cellAt(e.clientX,e.clientY);
    if(c>=0&&c!==at){
      const a=xy(at),b=xy(c),dx=b.x-a.x,dy=b.y-a.y;
      if(Math.abs(dx)+Math.abs(dy)===1){rustle(dx,dy);return}
      if(c===goal){FX.pop(home,1.15);sfx.bubble()}
    }
    bark();if(diff===1)hintNow(pup);
  }
  root.addEventListener('pointerup',lift);root.addEventListener('pointercancel',lift);

  /* ---------- 每一格 ---------- */
  const set=(el,x,y)=>{el.style.transform=`translate(${geo.m+x*geo.cell}px,${geo.m+y*geo.cell}px)`};
  function draw(now){
    if(!geo)return;
    set(pup,me.x,me.y);
    const air=me.k<1?Math.sin(me.k*Math.PI):0,sq=me.k<1?(me.k<.2?.1-me.k*.5:air*-.06):0;
    hop.style.transform=`translateY(${(-air*26).toFixed(1)}%) rotate(${(me.k<1?Math.sin(me.k*Math.PI*2)*5*me.dir:0).toFixed(1)}deg) scale(${(1+sq).toFixed(3)},${(1-sq).toFixed(3)})`;
    face.style.transform=`scaleX(${me.dir})`;
    const r=cop.park?cop.road:1;
    const cx=cop.park?cop.hx:cop.x,cy=cop.park?cop.hy:cop.y;
    car.style.transform=`translate(${geo.m+cx*geo.cell}px,${geo.m+cy*geo.cell}px)`;
    ride.style.transform=`translateY(${(Math.sin(now*9)*1.2).toFixed(1)}%) scale(${(r*(cop.park?1:.86)).toFixed(3)}) rotate(${cop.tilt||0}deg)`;
    carFace.style.transform=`scaleX(${cop.dir})`;
  }
  let last=0;
  FX.loop((_,now)=>{
    if(!geo)return;
    const dt=last?Math.min(.25,now-last):.016;last=now; // 真正的時間：手機很慢時也不會變慢動作
    // 小狗：一格一格跳；手指走很快時步伐跟著變快
    if(me.k>=1&&me.q.length){
      const c=me.q[0],a=xy(me.from),b=xy(c);
      me.k=0;me.tx=b.x;me.ty=b.y;me.fx=a.x;me.fy=a.y;
      if(b.x!==a.x)me.dir=b.x>a.x?1:-1;
      print(me.from,Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI+90);
      cop.q.push(me.from);
    }
    if(me.k<1){
      const ms=reduceMotion?60:me.q.length>3?80:me.q.length>1?115:165;
      me.k=Math.min(1,me.k+dt*1000/ms);const e=FX.ease.inOut(me.k);
      me.x=me.fx+(me.tx-me.fx)*e;me.y=me.fy+(me.ty-me.fy)*e;
      if(me.k>=1){const c=me.q.shift();me.from=c;landed(c)}
    }
    // 警車：跟在後面
    if(cop.k>=1&&cop.q.length){
      const b=xy(cop.q.shift());
      cop.fx=cop.park?cop.hx:cop.x;cop.fy=cop.park?cop.hy:cop.y;if(cop.park){cop.x=cop.fx;cop.y=cop.fy}cop.park=false;cop.tx=b.x;cop.ty=b.y;cop.k=0;
      if(Math.abs(cop.tx-cop.fx)>.1)cop.dir=cop.tx>cop.fx?1:-1;
      cop.tilt=Math.abs(cop.ty-cop.fy)>.1?(cop.ty>cop.fy?14:-14)*cop.dir:0;
    }
    if(cop.k<1){cop.k=Math.min(1,cop.k+dt*1000/(cop.q.length>2?90:190));const e=FX.ease.inOut(cop.k);cop.x=cop.fx+(cop.tx-cop.fx)*e;cop.y=cop.fy+(cop.ty-cop.fy)*e;if(cop.k>=1)cop.tilt=0}
    draw(now);
  });

  say('小狗迷路了，帶牠回家吧！');
  FX.after(250,()=>{tone(700,.16,'triangle',0,.08);tone(900,.16,'triangle',.18,.08);tone(700,.16,'triangle',.36,.08);tone(900,.16,'triangle',.54,.08)});
  idleHint(()=>{
    if(finished||!valid()||!geo||me.q.length||me.k<1)return;
    const path=mazePath(walls,w,at,goal).slice(1,7);
    return path.length?{path:[pointTarget(()=>center(at)),...path.map(c=>pointTarget(()=>center(c)))]}:undefined;
  });
  return relayout;
};
GAMES.maze.lines=['小狗迷路了，帶牠回家吧！','回到家了！謝謝警車！','骨頭！'];
