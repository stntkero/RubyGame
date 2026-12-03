// 糖果爆爆：點一群黏在一起的糖果，啵啵啵爆開；要收集的糖果會飛進上面的糖果罐
/* ---------- 關卡表 ---------- */
// w×h：格盤（橫的手機會交換）；kinds：幾種顏色；jars：幾個罐子；each：一個罐子收幾顆；help：補糖果時黏著旁邊同色的機會
function popLevel(L){
  if(L<3)return {w:4,h:5,kinds:3,jars:1,each:24,help:.22};
  if(L<4)return {w:4,h:5,kinds:3,jars:1,each:30,help:.22};
  if(L<5)return {w:5,h:6,kinds:3,jars:2,each:22,help:.22};
  if(L<6)return {w:5,h:6,kinds:4,jars:2,each:22,help:.22};
  if(L<7)return {w:5,h:6,kinds:4,jars:2,each:24,help:.22};
  if(L<8)return {w:5,h:7,kinds:4,jars:2,each:27,help:.22};
  if(L<9)return {w:6,h:7,kinds:4,jars:3,each:21,help:.22};
  if(L<10)return {w:6,h:7,kinds:5,jars:3,each:21,help:.22};
  if(L<11)return {w:6,h:7,kinds:5,jars:3,each:22,help:.22};
  if(L<12)return {w:6,h:8,kinds:5,jars:3,each:23,help:.22};
  return {w:6,h:8,kinds:6,jars:3,each:23,help:.22};
}
const POP_BOMB=10,POP_RAINBOW=11;   // 特殊糖果；0～5 是六種顏色，-1 是空格

/* ---------- 規則（純函式）：格盤 g 是 w×h 的陣列，0 在左上角 ---------- */
function popNear(w,h,i){
  const x=i%w,out=[];
  if(x)out.push(i-1);if(x<w-1)out.push(i+1);if(i>=w)out.push(i-w);if(i<w*(h-1))out.push(i+w);
  return out;
}
// 從第 i 格往外找同色的一群：[[格子,離幾步],…]
function popGroup(g,w,h,i){
  if(g[i]<0||g[i]>5)return [];
  const seen=new Map([[i,0]]);
  for(const [p,d] of seen)for(const q of popNear(w,h,p))if(g[q]===g[i]&&!seen.has(q))seen.set(q,d+1);
  return [...seen];
}
// 點特殊糖果會爆到哪些格（碰到別的特殊糖果就接著爆）：[[格子,第幾波],…]
function popBlast(g,w,h,i,want){
  const out=new Map([[i,0]]);
  for(const [p,d] of out){
    if(g[p]===POP_BOMB){
      const x=p%w,y=Math.floor(p/w);
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
        const a=x+dx,b=y+dy,q=a+b*w;
        if(a>=0&&b>=0&&a<w&&b<h&&g[q]>=0&&!out.has(q))out.set(q,d+1+(dx&&dy?1:0));
      }
    }else if(g[p]===POP_RAINBOW){
      const c=popMain(g,want);
      g.forEach((v,q)=>{if(v===c&&!out.has(q))out.set(q,d+1+Math.round(Math.hypot(q%w-p%w,Math.floor(q/w)-Math.floor(p/w))))});
    }
  }
  return [...out];
}
// 彩虹糖吃哪一色：還缺的顏色裡最多的；都不缺就挑最多的
function popMain(g,want){
  const n=Array(6).fill(0);for(const v of g)if(v>=0&&v<6)n[v]++;
  const need=want&&want.some((k,c)=>k>0&&n[c]);
  let best=-1;n.forEach((k,c)=>{if(k&&(!need||want[c]>0)&&(best<0||k>n[best]))best=c});
  return best;
}
// 有沒有可以點的
function popAny(g,w,h){return g.some((v,i)=>v>5||(v>=0&&popNear(w,h,i).some(q=>g[q]===v)))}
// 補滿空格：常常跟旁邊同色，也多給一點還缺的顏色；補完一定有得點
function popFill(g,w,h,lv,colors,want,rand=Math.random){
  const any=a=>a[Math.floor(rand()*a.length)],holes=g.map((v,i)=>v===-1?i:-1).filter(i=>i>=0);
  for(let t=0;t<30;t++){
    const out=g.slice();
    for(const i of holes.slice().reverse()){
      const near=popNear(w,h,i).map(q=>out[q]).filter(v=>v>=0&&v<6),miss=colors.filter(c=>want[c]>0);
      out[i]=near.length&&rand()<lv.help?any(near):miss.length&&rand()<.3?any(miss):any(colors);
    }
    if(popAny(out,w,h))return out;
  }
  return null;
}
// 開場：有一群可以收集的（三顆以上），但不要一開始就大到一下子收滿
function popMake(lv,colors,want,rand=Math.random){
  for(;;){
    const g=popFill(Array(lv.w*lv.h).fill(-1),lv.w,lv.h,lv,colors,want,rand),sizes=g?g.map((v,i)=>popGroup(g,lv.w,lv.h,i).length):[];
    if(g&&Math.max(...sizes)<7&&sizes.some((n,i)=>n>2&&want[g[i]]>0))return g;
  }
}
// 洗牌：回傳每一格換成原本的哪一格，換完一定有得點
function popShuffle(g,w,h,rand=Math.random){
  const at=g.map((_,i)=>i);
  for(let i=at.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[at[i],at[j]]=[at[j],at[i]]}
  if(popAny(at.map(i=>g[i]),w,h))return at;
  // 還是沒有：把兩顆同色的放到最前面兩格
  const c=g.find((v,i)=>g.indexOf(v)!==i);if(c===undefined)return at;
  const pair=at.filter(i=>g[i]===c).slice(0,2),rest=at.filter(i=>!pair.includes(i));
  return [...pair,...rest];
}
// 下一步點哪裡：還缺的顏色裡最大的一群 → 特殊糖果 → 隨便最大的一群
function popBest(g,w,h,want){
  let best=-1,top=0;const seen=new Set();
  g.forEach((v,i)=>{
    if(v<0||seen.has(i))return;
    let score=0;
    if(v>5)score=popBlast(g,w,h,i,want).filter(([q])=>want[g[q]]>0).length*1.2+.5;
    else{
      const group=popGroup(g,w,h,i);group.forEach(([q])=>seen.add(q));
      if(group.length>1)score=want[v]>0?Math.min(group.length,want[v])*2+group.length*.1:group.length*.1;
    }
    if(score>top){top=score;best=i}
  });
  return best;
}

/* ---------- 美術 ---------- */
const POP_KINDS=[
  {id:'candy_red',c:'#FF6B7E',l:'#FFD2D8'},{id:'candy_yellow',c:'#FFC93C',l:'#FFF0B5'},{id:'candy_blue',c:'#4DB5FF',l:'#CDEBFF'},
  {id:'candy_green',c:'#5FD07E',l:'#CFF7D6'},{id:'candy_purple',c:'#A97BFF',l:'#E6D8FF'},{id:'candy_orange',c:'#FF9A4D',l:'#FFDFC2'}
];
const POP_BOMB_ART='<svg class="pp-special" viewBox="0 0 100 100"><g stroke="#2F3A68" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M64 24Q70 8 82 14" fill="none" stroke-width="10"/><path d="M64 24Q70 8 82 14" fill="none" stroke="#FFE1B8" stroke-width="4"/><rect x="49" y="16" width="26" height="18" rx="6" transform="rotate(28 62 25)" fill="#8E9BE6"/><circle cx="48" cy="57" r="39" fill="#FF8FBC"/></g><clipPath id="ppb"><circle cx="48" cy="57" r="36.8"/></clipPath><g clip-path="url(#ppb)"><path d="M0 52Q28 34 48 57T96 62V40Q72 52 52 34T0 30ZM0 92Q28 74 48 92T96 98V80Q72 92 52 74T0 72Z" fill="#FFD3E4"/><path d="M8 57A40 40 0 0 0 88 57 42 42 0 0 1 8 57Z" fill="#D9548C" opacity=".35" transform="translate(0 6)"/></g><path d="M20 46A30 30 0 0 1 38 27" stroke="#fff" stroke-width="8" stroke-linecap="round" fill="none"/><g fill="#2F3A68"><circle cx="37" cy="58" r="5"/><circle cx="60" cy="58" r="5"/><circle cx="35.4" cy="56.2" r="1.8" fill="#fff"/><circle cx="58.4" cy="56.2" r="1.8" fill="#fff"/><path d="M41 66Q48.5 76 56 66Z" fill="#E5486F" stroke="#2F3A68" stroke-width="3.4" stroke-linejoin="round"/></g><g class="pp-spark"><path d="M84 -2L88 9 99 13 88 17 84 28 80 17 69 13 80 9Z" fill="#FFD35C" stroke="#2F3A68" stroke-width="3" stroke-linejoin="round"/></g></svg>';
const POP_RAINBOW_ART='<svg class="pp-special" viewBox="0 0 100 100"><g class="pp-spin" stroke="#2F3A68" stroke-width="3" stroke-linejoin="round">'+
  ['#FF8A98','#FFB26B','#FFE07A','#8EE0A0','#86CBFF','#BFA0FF'].map((c,k)=>`<path transform="rotate(${k*60} 50 50)" d="M50 50Q40 26 50 6A44 44 0 0 1 88 28Q66 34 50 50Z" fill="${c}"/>`).join('')+
  '</g><circle cx="50" cy="50" r="44" fill="none" stroke="#2F3A68" stroke-width="4.5"/><path d="M50 30L56 43 70 44 59 53 63 67 50 59 37 67 41 53 30 44 44 43Z" fill="#FFFDF7" stroke="#2F3A68" stroke-width="4" stroke-linejoin="round"/><path d="M18 40A34 34 0 0 1 38 18" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none"/></svg>';
const POP_LID='<svg class="pp-lid" viewBox="0 0 100 26" preserveAspectRatio="none"><rect x="3" y="3" width="94" height="20" rx="9" fill="#FF9EC0" stroke="#2F3A68" stroke-width="4" vector-effect="non-scaling-stroke"/><path d="M14 9H86" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/></svg>';
const POP_THEMES=[
  {f:'#FFC3DA',l:'#FFE8F2',d:'#E085AD',a:'#FFFBFD',b:'#FFEDF5'},{f:'#C9E3FF',l:'#ECF6FF',d:'#86B7E8',a:'#FAFDFF',b:'#E9F3FF'},
  {f:'#FFDCB0',l:'#FFF3E0',d:'#E0A868',a:'#FFFDF9',b:'#FFF4E6'},{f:'#D8CBFF',l:'#F1ECFF',d:'#A893E0',a:'#FCFAFF',b:'#F1ECFF'}
];
let popTheme=Math.floor(Math.random()*POP_THEMES.length);
const POP_SAY={big:'哇！好大一串！',mix:'換換位置！'};

GAMES.pop=function(stage,L,done){
  const lv=popLevel(L),isWide=()=>stage.clientWidth>stage.clientHeight*1.15;
  let wide=isWide();if(wide)[lv.w,lv.h]=[lv.h,lv.w];
  let {w,h}=lv;
  const theme=POP_THEMES[popTheme=(popTheme+1)%POP_THEMES.length],colors=pick([0,1,2,3,4,5],lv.kinds);
  const want=Array(6).fill(0);colors.slice(0,lv.jars).forEach(c=>{want[c]=lv.each});
  const root=div('g-pop'),shelf=div('pp-shelf'),box=div('pp-board'),field=div('pp-field');
  root.style.cssText=`--f:${theme.f};--fl:${theme.l};--fd:${theme.d};--a:${theme.a};--b:${theme.b};--jars:${lv.jars}`;
  const jars=colors.slice(0,lv.jars).map(c=>{
    const e=div('pp-jar'),k=POP_KINDS[c];
    e.style.cssText=`--c:${k.c};--l:${k.l}`;
    e.innerHTML=`${POP_LID}<div class="pp-glass"><i class="pp-juice"></i><div class="pp-want${c===5?' is-wide':''}">${art(k.id)}</div></div><b class="pp-num">${lv.each}</b>`;
    if(ASSETS[k.id].img)e.querySelector('.pp-juice').style.backgroundImage=`url(${ASSETS[k.id].img})`;
    shelf.append(e);
    return {c,e,left:lv.each,got:0,num:e.querySelector('.pp-num')};
  });
  const tiles=Array.from({length:w*h},()=>{const t=div('pp-tile');field.append(t);return t});
  const checker=()=>{root.style.setProperty('--w',w);tiles.forEach((t,i)=>t.classList.toggle('is-odd',(i%w+Math.floor(i/w))%2>0))};checker();
  const layer=div('pp-layer');field.append(layer);box.append(field);root.append(shelf,box);
  const g=gen,valid=()=>g===gen&&root.isConnected;
  const grid=Array(w*h).fill(null);   // 每格的糖果 {v,el,img,i,x,y,vy,wait,q,vq,pop}
  let cell=0,popping=0,mixing=false,finished=false,saidAt=-9e9,rubbed=null,combo=0,comboAt=0,plan=-1,landAt=0,dingAt=0,turned=false;

  /* ---------- 糖果 ---------- */
  function candy(v,i,y){
    const el=div('pp-candy'),img=div('pp-img');
    img.innerHTML=v===POP_BOMB?POP_BOMB_ART:v===POP_RAINBOW?POP_RAINBOW_ART:art(POP_KINDS[v].id);
    if(v===5)img.classList.add('is-wide');if(v>5)el.classList.add('is-special');
    img.style.setProperty('--dl',-Math.random()*3+'s');
    el.append(img);layer.append(el);
    const c={v,el,img,x:i%w,y,vy:0,wait:0,q:0,vq:0,pop:false};
    put(c,i);draw(c);return c;
  }
  const put=(c,i)=>{c.i=i;grid[i]=c};
  const values=()=>grid.map(c=>c&&!c.pop?c.v:-2);
  const resting=c=>c&&!c.pop&&Math.abs(c.y-Math.floor(c.i/w))<.35&&Math.abs(c.x-c.i%w)<.35;
  // 還停在原位、可以一起爆的格子；其他的當成牆（-2）
  const ready=()=>grid.map(c=>resting(c)?c.v:-2);
  function draw(c){
    const hide=c.y<-.95;
    if(hide!==c.hide){c.hide=hide;c.el.style.visibility=hide?'hidden':''}
    // 移動和壓扁寫在同一層，圖不用重畫
    c.el.style.transform=`translate(${c.x*cell}px,${c.y*cell}px)`+(c.q?` scale(${1+c.q},${1-c.q})`:'');
  }
  // 掉落、回彈、壓扁
  function frame(dt){
    for(const c of grid){
      if(!c||c.pop)continue;
      const tx=c.i%w,ty=Math.floor(c.i/w);
      if(c.x===tx&&c.y===ty&&!c.vy&&!c.q&&!c.vq)continue;
      if((c.wait-=dt)>0)continue;
      c.x=Math.abs(tx-c.x)<.004?tx:c.x+(tx-c.x)*(1-Math.exp(-dt*12));
      if(c.y<ty||c.vy<0){
        c.vy+=62*dt;c.y+=c.vy*dt;
        if(c.y>=ty&&c.vy>0){
          c.y=ty;
          if(c.vy>3){
            c.vq+=Math.min(9,c.vy*.55);
            if(performance.now()-landAt>45){landAt=performance.now();tone(210+ty*-8+Math.random()*30,.06,'triangle',0,Math.min(.13,c.vy*.008))}
          }
          c.vy=c.vy>7?-c.vy*.2:0;
        }
      }else if(c.y>ty){c.y=c.y-ty<.004?ty:c.y+(ty-c.y)*(1-Math.exp(-dt*12));c.vy=0}
      c.vq+=(-c.q*420-c.vq*17)*dt;c.q+=c.vq*dt;
      if(Math.abs(c.q)<.004&&Math.abs(c.vq)<.06){c.q=0;c.vq=0}
      draw(c);
    }
  }
  const calm=()=>!popping&&!mixing&&grid.every(resting);

  /* ---------- 版面 ---------- */
  const px=(el,x,y,a,b)=>{el.style.left=x+'px';el.style.top=y+'px';el.style.width=a+'px';el.style.height=b+'px'};
  function layout(){
    const W=root.clientWidth,H=root.clientHeight;if(!W||!H)return;
    turned=isWide()!==wide;
    const pad=10;let sw,sh;
    if(W>H*1.15){
      // 橫的：罐子直直排一排
      sw=Math.min(W*.2,150);cell=Math.min((H-36-pad*2)/h,(W-sw-50-pad*2)/w,120);
      const bw=w*cell+pad*2,bh=h*cell+pad*2;sh=Math.min(H-24,lv.jars>1?bh-4:sw*1.4);
      const ox=(W-sw-18-bw)/2;px(shelf,ox,(H-sh)/2-4,sw,sh);px(box,ox+sw+18,(H-bh)/2-6,bw,bh);
    }else{
      sh=Math.max(78,Math.min(140,H*.165));sw=Math.min(W-20,520);
      cell=Math.min((W-20-pad*2)/w,(H-sh-46-pad*2)/h,160);
      const bw=w*cell+pad*2,bh=h*cell+pad*2,spare=Math.max(0,H-sh-bh-44),top=8+spare*.3;
      px(shelf,(W-sw)/2,top,sw,sh);px(box,(W-bw)/2,top+sh+12+spare*.15,bw,bh);
    }
    // 數字牌跟著罐子大小，不要蓋住糖果
    const side=W>H*1.15,jw=side?sw:Math.min(150,(sw-(lv.jars-1)*14)/lv.jars),jh=side?(sh-(lv.jars-1)*10)/lv.jars:sh;
    root.classList.toggle('is-side',side);root.classList.toggle('is-tight',jw<125);root.style.setProperty('--nb',Math.max(28,Math.min(40,jw*.31,jh*.44))+'px');
    field.style.inset=pad+'px';root.style.setProperty('--u',cell+'px');
    grid.forEach(c=>c&&draw(c));
  }
  // 手機轉了方向：格盤躺下來（橫的變直的），誰跟誰黏在一起都不變
  function flip(){
    wide=!wide;turned=false;
    const old=grid.slice(),w0=w;
    [w,h]=[h,w];lv.w=w;lv.h=h;
    old.forEach((c,i)=>{put(c,Math.floor(i/w0)+i%w0*w);c.wait=0;c.vy=0});
    checker();layout();plan=-1;sfx.whoosh();
  }
  const client=(x,y)=>{const r=field.getBoundingClientRect();return [r.left+x*cell,r.top+y*cell]};
  const middle=c=>client(c.x+.5,c.y+.5);
  const spot=i=>client(i%w+.5,Math.floor(i/w)+.5);

  /* ---------- 爆開 ---------- */
  function count(c,from){
    const jar=jars.find(j=>j.c===c);if(!jar||jar.left<=0)return;
    jar.left--;want[c]=jar.left;
    FX.fly(art(POP_KINDS[c].id),from,jar.e.querySelector('.pp-want'),{size:cell*.8,arc:50+Math.random()*50,ms:480+Math.random()*120,spin:(Math.random()-.5)*300,toScale:.6,then(){
      // 照飛到的順序數（先出發的不一定先到）
      const n=++jar.got;jar.num.textContent=lv.each-n;
      jar.e.style.setProperty('--fill',n/lv.each);
      // 一大串一起飛到：叮叮聲只響幾下，才不會吵
      if(performance.now()-dingAt>95){dingAt=performance.now();tone(1180+n*14,.07,'triangle',0,.12);FX.pop(jar.e,1.07,180);FX.ring(jar.e,{color:POP_KINDS[c].l,r:38,w:5,life:.3})}
      if(n===lv.each)seal(jar);
    }});
  }
  function seal(jar){
    jar.e.classList.add('is-full');sfx.snap();sfx.merge(jars.indexOf(jar)*2+3);buzz(25);
    FX.burst(jar.e,{n:16,shape:'star',speed:240,size:7});FX.ring(jar.e,{color:'#FFE38A',r:70,w:9});
    if(jars.every(j=>j.e.classList.contains('is-full')))finish();
  }
  // 一波一波往外爆：list＝[[格子,第幾波]…]；make＝爆完在第一格留下的特殊糖果
  function burst(list,make,wave=52){
    popping++;
    const now=performance.now();combo=now-comboAt<2600?combo+1:0;comboAt=now;
    const up=Math.min(4,combo),first=list[0][0];let end=0;
    list.forEach(([i,d],k)=>{
      const c=grid[i],ms=d*wave;c.pop=true;end=Math.max(end,ms);
      FX.after(ms,()=>{
        const at=middle(c),kind=POP_KINDS[c.v]||{c:'#FFD35C',l:'#FFF3B0'};
        sfx.note(Math.min(11,up+Math.min(k,d+Math.floor(k/3))),.13);if(k%2===0)buzz(9);
        FX.burst(at,{n:7,shape:'dot',colors:[kind.c,kind.l,'#FFFFFF'],speed:210,size:6,g:620,life:.6});
        FX.burst(at,{n:2,shape:'star',colors:['#FFE38A','#FFFFFF'],speed:150,size:6,life:.5});
        FX.ring(at,{color:kind.l,r:cell*.62,w:7,life:.3});
        if(c.v<6&&want[c.v]>0)count(c.v,at);
        if(reduceMotion)c.el.remove();
        else{
          c.img.animate([{scale:1},{scale:'1.28',offset:.4},{scale:0,opacity:.5}],{duration:170,easing:'ease-in',fill:'forwards'});
          FX.after(170,()=>c.el.remove());
        }
        // 隔壁的糖果被擠一下
        popNear(w,h,i).forEach(q=>{const o=grid[q];if(o&&!o.pop)o.vq+=2.4});
      });
    });
    FX.after(end+150,()=>{
      list.forEach(([i])=>{grid[i]=null});
      if(make!==undefined&&!finished){
        const c=candy(make,first,Math.floor(first/w));
        c.vq=-7;sfx.chime(4);buzz(25);FX.ring(middle(c),{color:'#FFE38A',r:cell,w:9});FX.burst(middle(c),{n:14,shape:'star',speed:220,size:7});
      }
      popping--;drop();
    });
  }
  // 上面的掉下來，空格補新的（還在爆的格子先當柱子）
  function drop(){
    if(finished)return;
    for(let x=0;x<w;x++){
      let to=h-1;
      for(let y=h-1;y>=0;y--){
        const c=grid[x+y*w];
        if(!c)continue;
        if(c.pop){to=y-1;continue}
        if(y!==to){grid[x+y*w]=null;put(c,x+to*w);c.wait=(h-1-to)*.012}
        to--;
      }
    }
    const open=grid.map((c,i)=>c?(c.pop?-2:c.v):-1);
    // 還在爆的格子下面的空格，等它爆完再補
    for(let x=0;x<w;x++){let shut=false;for(let y=0;y<h;y++){const i=x+y*w;if(open[i]===-2)shut=true;else if(open[i]===-1&&shut)open[i]=-2}}
    if(open.includes(-1)){
      const next=popFill(open,w,h,lv,colors,want)||open.map(v=>v===-1?colors[Math.floor(Math.random()*colors.length)]:v),n=Array(w).fill(0);
      for(let i=w*h-1;i>=0;i--)if(open[i]===-1){
        const x=i%w;n[x]++;
        const c=candy(next[i],i,-n[x]);c.wait=.03+n[x]*.035+Math.random()*.02;
      }
    }
    check();
  }
  // 沒有可以點的了：大家飛起來換位置
  function check(){
    plan=-1;
    if(popping||mixing||finished||popAny(values(),w,h))return;
    mixing=true;say(POP_SAY.mix);sfx.whoosh();
    FX.after(350,()=>{
      const old=grid.slice(),to=popShuffle(values(),w,h);
      old.forEach(c=>{c.vq+=6});sfx.sparkle();
      to.forEach((from,i)=>{put(old[from],i);old[from].wait=.05+Math.random()*.12;old[from].vy=0});
      FX.after(700,()=>{mixing=false;check()});
    });
  }

  /* ---------- 點 ---------- */
  function tap(c){
    if(finished||mixing||!resting(c))return wiggle(c);
    if(c.v===POP_BOMB)return boom(c);
    if(c.v===POP_RAINBOW)return rainbow(c);
    const group=popGroup(ready(),w,h,c.i);
    if(group.length<2)return wiggle(c);
    buzz(20);
    if(group.length>=5){
      wow(group.length);
      FX.after(group.at(-1)[1]*52+80,()=>FX.burst(client(c.i%w+.5,Math.floor(c.i/w)+.5),{n:18,shape:'rect',speed:360,size:7,up:140,g:620,life:1}));
      if(performance.now()-saidAt>9000){saidAt=performance.now();say(POP_SAY.big)}
    }
    burst(group,group.length>=8?POP_RAINBOW:group.length>=5?POP_BOMB:undefined);
  }
  // 落單的：扭一扭，不會怎樣
  function wiggle(c){c.vq+=5;FX.wobble(c.el,12,360);sfx.drip();buzz(8);FX.burst(middle(c),{n:3,shape:'dot',colors:['#FFFFFF',(POP_KINDS[c.v]||{c:'#FFD35C'}).c],speed:100,size:4,life:.4})}
  function boom(c){
    const list=popBlast(ready(),w,h,c.i,want),at=middle(c);
    sfx.thud();noise(.35,{from:1800,to:120,vol:.2});buzz(40);
    FX.ring(at,{color:'#FFE38A',r:cell*2.2,w:14,life:.5});FX.ring(at,{color:'#FF9EC0',r:cell*1.5,w:10,life:.4});
    FX.burst(at,{n:18,shape:'smoke',colors:['#FFFFFF','#FFE0EC','#FFF3C9'],speed:260,size:13,g:-40,life:.7});
    FX.shake(box,6,360);burst(list,undefined,60);
  }
  function rainbow(c){
    const list=popBlast(ready(),w,h,c.i,want),at=middle(c);
    sfx.sparkle();sfx.chime(5);buzz(35);
    FX.ring(at,{color:'#E6D8FF',r:cell*2,w:12,life:.5});
    list.forEach(([i,d])=>{
      if(!d)return;
      const q=spot(i),beam=div('pp-beam'),len=Math.hypot(q[0]-at[0],q[1]-at[1]);
      beam.style.cssText=`left:${(c.x+.5)*cell}px;top:${(c.y+.5)*cell}px;width:${len}px;transform:rotate(${Math.atan2(q[1]-at[1],q[0]-at[0])}rad);animation-delay:${d*40}ms`;
      layer.append(beam);FX.after(d*40+420,()=>beam.remove());
    });
    burst(list,undefined,70);
  }
  function wow(n){
    const el=div('pp-wow');el.innerHTML=art('star').repeat(n>=8?3:n>=6?2:1);
    box.append(el);FX.after(1050,()=>el.remove());
  }
  function finish(){
    if(finished)return;finished=true;
    root.classList.add('is-won');sfx.fanfare();buzz(40);
    // 剩下的糖果從角落一波一波全部啵掉，露比冒出來大吃一口
    const step=Math.min(62,620/(w+h-2));
    grid.forEach(c=>{if(c&&!c.pop)FX.after((c.i%w+Math.floor(c.i/w))*step,()=>{
      if(c.pop)return;c.pop=true;
      const at=middle(c),kind=POP_KINDS[c.v]||{c:'#FFD35C',l:'#FFF3B0'},d=c.i%w+Math.floor(c.i/w);
      if(c.i%w===0||Math.floor(c.i/w)===h-1){sfx.note(Math.min(11,d),.1);buzz(6)}
      FX.burst(at,{n:4,shape:d%2?'dot':'star',colors:[kind.c,kind.l,'#FFFFFF'],speed:200,size:6,g:560,life:.6});
      if(d%2===0)FX.ring(at,{color:kind.l,r:cell*.6,w:6,life:.3});
      if(reduceMotion){c.el.remove();return}
      c.img.animate([{scale:1},{scale:1.28,offset:.4},{scale:0,opacity:.5}],{duration:190,easing:'ease-in',fill:'forwards'});FX.after(190,()=>c.el.remove());
    })});
    FX.after(420,()=>{
      const ruby=div('pp-ruby');ruby.innerHTML=art('ruby_eat');layer.append(ruby);
      FX.after(240,()=>FX.burst(ruby,{n:14,shape:'heart',colors:['#FF8FB8','#FFD0E1','#FFE38A'],speed:260,size:8}));
    });
    jars.forEach((j,i)=>FX.after(i*120,()=>{FX.squash(j.e,420);FX.burst(j.e,{n:10,shape:'heart',colors:['#FF8FB8','#FFD0E1',POP_KINDS[j.c].c],speed:220,size:7})}));
    FX.after(620,()=>FX.burst(box,{n:24,shape:'rect',speed:430,size:8,up:200,g:560,life:1.1}));
    FX.after(1400,done);
  }

  /* ---------- 觸控 ---------- */
  function at(e){
    const r=field.getBoundingClientRect(),x=(e.clientX-r.left)/cell,y=(e.clientY-r.top)/cell;
    let best=null,d=.8;
    for(const c of grid){if(!c||c.pop)continue;const k=Math.max(Math.abs(c.x+.5-x),Math.abs(c.y+.5-y));if(k<d){d=k;best=c}}
    return best;
  }
  root.addEventListener('pointerdown',e=>{
    e.preventDefault();
    if(!valid()||!cell)return;
    const c=at(e);rubbed=c;
    if(c){tap(c);return}
    const jar=e.target.closest?.('.pp-jar');
    if(jar){FX.wobble(jar,8);sfx.coin();FX.burst(jar,{n:5,speed:130,size:5,life:.5});buzz(8);return}
    sfx.drip();FX.burst([e.clientX,e.clientY],{n:4,colors:['#FFD75E','#FFC9DC','#C4E6FF'],speed:110,size:5,life:.5});
  });
  // 手指滑過去：糖果會扭一扭
  root.addEventListener('pointermove',e=>{
    if(!(e.pressure>0||e.buttons)||!cell)return;
    const c=at(e);if(!c||c===rubbed)return;
    rubbed=c;c.vq+=3.5;tone(500+c.v*40,.05,'triangle',0,.06);
  });

  stage.append(root);layout();
  popMake(lv,colors,want).forEach((v,i)=>{
    const c=candy(v,i,-1-Math.floor((h-1-Math.floor(i/w))*.3));
    c.wait=.1+(h-1-Math.floor(i/w))*.07+(i%w)*.03;
  });
  FX.loop(frame);
  // 普通難度：下一群糖果會輕輕呼吸，一眼就知道可以點哪裡
  FX.loop(()=>{
    if(finished){grid.forEach(c=>c&&c.el.classList.remove('is-next'));return false}
    if(!calm())return;
    if(turned)return flip();
    if(plan>=0)return;
    plan=popBest(values(),w,h,want);
    const near=new Set(diff===1&&plan>=0?popGroup(values(),w,h,plan).map(p=>p[0]):[]);
    grid.forEach((c,i)=>c.el.classList.toggle('is-next',near.has(i)));
  });
  idleHint(()=>{
    if(finished||turned||!calm()||plan<0||!valid()||jars.every(j=>j.left<=0))return;
    return {tap:pointTarget(()=>spot(plan))};
  });
  return layout;
};
GAMES.pop.lines=Object.values(POP_SAY);
